-- =====================================================================
-- Scola Step 8: Telegram notification log (de-duplication for the cron job)
-- Run ONCE in the Supabase SQL editor (after schema.sql and step7.sql).
-- =====================================================================
begin;

create table notification_log (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  kind       text not null check (kind in ('lesson_1h','reschedule','hw_new','hw_submitted','hw_graded','low_balance')),
  ref_id     text not null,                        -- lesson id, submission id, "student:balance:month", …
  sent_at    timestamptz not null default now(),
  unique (profile_id, kind, ref_id)                -- the unique key makes "send once" race-safe
);
create index notification_log_sent_idx on notification_log (sent_at);

-- Server-only: RLS on and NO policies, so only the service-role key (cron route) can touch it.
alter table notification_log enable row level security;
revoke all on notification_log from anon, authenticated;

commit;
