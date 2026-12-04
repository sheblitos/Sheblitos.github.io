# Student area: how to switch it on

The student area lives at **barcelonafreedivers.com/my-course**. It works right now in **demo mode**: anyone can sign in and progress is saved in their own browser only. These steps turn on real accounts, payments and protected videos. You need about 2 hours, once.

## What does what

| Service | Job | Cost |
|---|---|---|
| **Stripe** | Takes the €29 payment (a Payment Link, no code) | ~1.5% + €0.25 per sale |
| **Supabase** | Student accounts (sign in with an email code), who has paid, progress, saved holds, private PDFs/MP3s | Free plan is enough to start |
| **Bunny Stream** | Hosts the videos. Each student gets a link that expires, so videos can't be shared | ~€1–5 a month |
| **GitHub Pages** | The website itself (as now) | Free |

How a sale works: buyer pays on Stripe → Stripe tells Supabase → the buyer's email gets access and a €50 code → they get a welcome email with a sign-in link → they open /my-course.

## 1. Supabase (accounts + database)

1. Create a project at supabase.com (region: EU, e.g. Frankfurt).
2. **SQL Editor → New query**, paste everything from `supabase/schema.sql`, press **Run**.
3. **Authentication → Providers → Email**: make sure it is switched on.
4. **Authentication → URL configuration**: Site URL `https://barcelonafreedivers.com`, add redirect URL `https://barcelonafreedivers.com/my-course/`.
5. **Authentication → Email templates → Magic link**: make the email show the 6-digit code too. Replace the body with:
   ```
   <h2>Your Barcelona Freedivers sign-in code</h2>
   <p>Your code: <b style="font-size:24px">{{ .Token }}</b></p>
   <p>Or tap here to sign in: <a href="{{ .ConfirmationURL }}">Open my course</a></p>
   ```
6. **Authentication → Email templates → Invite user** (this is the welcome email after buying). Subject: "Your 7-Day Breath-Hold Course is ready". Body: a short welcome + `<a href="{{ .ConfirmationURL }}">Start Day 1</a>`.
7. **Project settings → Authentication → SMTP**: connect your own email (e.g. hello@barcelonafreedivers.com through your email provider). Supabase's built-in email only sends a few emails per hour.
8. **Project settings → API**: copy the **Project URL** and the **anon public** key into `my-course/config.js`. (The anon key is meant to be public. Never put the *service_role* key in the website.)

## 2. Videos (Bunny Stream)

1. bunny.net → **Stream → Add video library** ("Breath-hold course").
2. Upload the 23 videos. Each video gets an ID like `3f2a9c1e-....`.
3. Library → **Security**: turn on **Token authentication** and **Block direct URL access**, add `barcelonafreedivers.com` to allowed referrers.
4. In `my-course/lessons.js`, set each lesson's video: `video: 'bunny:3f2a9c1e-....'`.
5. Install the Supabase command line tool, then:
   ```
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set BUNNY_LIBRARY_ID=123456 BUNNY_TOKEN_KEY=your-token-key
   supabase functions deploy lesson-media
   ```

## 3. PDFs and audio

Supabase → **Storage → course-files** (created by the SQL). Upload with exactly these names:
`safety-card.pdf`, `journal.pdf`, `level-chart.pdf`, `breathe-up.mp3`, `co2-table.pdf`, `stretch-card.pdf`, `body-scan.mp3`, `mental-toolkit.pdf`, `o2-table.pdf`, `4-week-plan.pdf`, `first-course-checklist.pdf`.
Only enrolled students can open them. To add or rename a download, edit `files:` in `lessons.js`.

## 4. Payments (Stripe)

1. Stripe → **Payment Links → New**: product "7-Day Breath-Hold Course", €29. After payment: **redirect** to `https://barcelonafreedivers.com/my-course/`. Turn on promotion codes if you want.
2. Copy the link into `breath-hold-course/index.html` → `var CHECKOUT_URL = 'https://buy.stripe.com/...';`. All Purchase buttons then go to checkout.
3. Deploy the webhook:
   ```
   supabase secrets set STRIPE_SECRET_KEY=sk_live_... SITE_URL=https://barcelonafreedivers.com
   supabase functions deploy stripe-webhook --no-verify-jwt
   ```
4. Stripe → **Developers → Webhooks → Add endpoint**: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/stripe-webhook`, event `checkout.session.completed`. Copy the signing secret and run `supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...`.
5. Test with Stripe's test mode first (test keys + card 4242 4242 4242 4242).

## Everyday admin (Supabase → Table editor → enrollments)

- **Beginner course student (course included):** add a row with their email and source `beginner_course`. They sign in with a code. Bonus lessons are open from Day 1 for them.
- **Someone paid with the wrong email:** edit the email in their row.
- **€50 codes:** every online buyer gets a unique code (`BCN50-XXXXX`), shown in their student area after Day 7. When someone books with a code, check it in this table and fill `code_used_at`.
- **Refund:** delete their row; access stops immediately.

## Settings in `my-course/config.js`

- `DRIP: true` — Day 2 opens the day after Day 1 is finished, and so on. `false` opens everything at once.
- `SUPPORT_EMAIL` — shown to students. Make sure it is an inbox you read.
