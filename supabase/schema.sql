-- =====================================================================
-- Barcelona Freedivers · student area database
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- =====================================================================

-- Who has access. One row per email per product.
-- Filled automatically by the Stripe webhook, or by hand for Beginner course students.
create table if not exists public.enrollments (
  email          text not null,
  product        text not null default 'breath-hold-7',
  source         text not null default 'online',   -- 'online' (bought) | 'beginner_course' (included) | 'gift' | 'manual'
  discount_code  text unique,                       -- e.g. BCN50-7K2Q, €50 off in Barcelona, valid 6 months
  code_used_at   timestamptz,
  stripe_session text,
  created_at     timestamptz not null default now(),
  primary key (email, product)
);

-- Lessons a student marked as done.
create table if not exists public.progress (
  user_id      uuid not null references auth.users on delete cascade,
  lesson_id    text not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Breath-holds and tables saved from the tools.
create table if not exists public.holds (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users on delete cascade,
  kind       text not null check (kind in ('static','co2','o2')),
  seconds    integer not null check (seconds >= 0 and seconds < 3600),
  meta       jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists holds_user_idx on public.holds (user_id, created_at);

-- Emails are stored lower-case so they match the login email.
create or replace function public.lower_email() returns trigger language plpgsql as $$
begin new.email := lower(trim(new.email)); return new; end $$;
drop trigger if exists enrollments_lower on public.enrollments;
create trigger enrollments_lower before insert or update on public.enrollments
  for each row execute function public.lower_email();

-- Every student gets a unique €50 code when they are enrolled.
create or replace function public.make_code() returns trigger language plpgsql as $$
declare c text;
begin
  if new.discount_code is null and new.source <> 'beginner_course' then
    loop
      c := 'BCN50-' || upper(substr(translate(md5(random()::text || clock_timestamp()::text), '01', ''), 1, 5));
      exit when length(c) = 11 and not exists (select 1 from public.enrollments where discount_code = c);
    end loop;
    new.discount_code := c;
  end if;
  return new;
end $$;
drop trigger if exists enrollments_code on public.enrollments;
create trigger enrollments_code before insert on public.enrollments
  for each row execute function public.make_code();

-- ---------- Row level security: students only see their own rows ----------
alter table public.enrollments enable row level security;
alter table public.progress    enable row level security;
alter table public.holds       enable row level security;

drop policy if exists "read own enrollment" on public.enrollments;
create policy "read own enrollment" on public.enrollments for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));

drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own holds" on public.holds;
create policy "own holds" on public.holds for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Private file bucket for PDFs and MP3s ----------
insert into storage.buckets (id, name, public) values ('course-files', 'course-files', false)
  on conflict (id) do nothing;

drop policy if exists "enrolled students read course files" on storage.objects;
create policy "enrolled students read course files" on storage.objects for select to authenticated
  using (
    bucket_id = 'course-files'
    and exists (select 1 from public.enrollments e where e.email = lower(auth.jwt() ->> 'email'))
  );

-- ---------- Handy admin queries (run by hand) ----------
-- Give a Beginner course student access:
--   insert into public.enrollments (email, source) values ('anna@example.com', 'beginner_course');
-- See all codes and who used them:
--   select email, discount_code, created_at, code_used_at from public.enrollments order by created_at desc;
-- Mark a code as used when someone books with it:
--   update public.enrollments set code_used_at = now() where discount_code = 'BCN50-XXXXX';
