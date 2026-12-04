// =====================================================================
// Stripe → Supabase: give access when someone pays.
// Stripe sends "checkout.session.completed" here. We add the buyer's email
// to enrollments (which creates their €50 code) and email them a sign-in link.
//
// Deploy:  supabase functions deploy stripe-webhook --no-verify-jwt
// Secrets: supabase secrets set STRIPE_SECRET_KEY=sk_live_... STRIPE_WEBHOOK_SECRET=whsec_... SITE_URL=https://barcelonafreedivers.com
// =====================================================================
import Stripe from "npm:stripe@14.25.0";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2023-10-16" });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SITE = Deno.env.get("SITE_URL") ?? "https://barcelonafreedivers.com";

Deno.serve(async (req) => {
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig!, Deno.env.get("STRIPE_WEBHOOK_SECRET")!);
  } catch (e) {
    return new Response(`Bad signature: ${(e as Error).message}`, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.payment_status !== "paid") return new Response("not paid yet", { status: 200 });
    const email = (s.customer_details?.email ?? s.customer_email ?? "").trim().toLowerCase();
    if (!email) return new Response("no email", { status: 200 });

    // A gift purchase can carry the recipient's email in a custom field named "gift_email".
    const gift = s.custom_fields?.find((f) => f.key === "gift_email")?.text?.value?.trim().toLowerCase();
    const student = gift || email;

    const { error } = await db.from("enrollments").upsert(
      { email: student, product: "breath-hold-7", source: gift ? "gift" : "online", stripe_session: s.id },
      { onConflict: "email,product", ignoreDuplicates: true },
    );
    if (error) return new Response(error.message, { status: 500 }); // Stripe retries

    // Welcome email with a sign-in link (Supabase "Invite user" template).
    // If they already have an account this fails quietly; they sign in with a code.
    await db.auth.admin.inviteUserByEmail(student, { redirectTo: `${SITE}/my-course/` }).catch(() => {});
  }

  return new Response("ok", { status: 200 });
});
