-- =====================================================================
-- Scola Step 7: student chat, default lesson summaries, richer parent view
-- Run ONCE in the Supabase SQL editor (after schema.sql).
-- =====================================================================
begin;

-- 1. Tutor <-> student chat (one thread per student) --------------------
create table chat_messages (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  tutor_id   uuid not null references profiles(id) on delete cascade,
  sender_id  uuid not null references profiles(id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  check (sender_id in (student_id, tutor_id))
);
create index chat_thread_idx on chat_messages (student_id, created_at);
alter table chat_messages enable row level security;

-- Only the two participants can read; admins do NOT read private chats.
create policy chat_select on chat_messages for select to authenticated
  using (student_id = auth.uid() or tutor_id = auth.uid());
create policy chat_insert on chat_messages for insert to authenticated
  with check (sender_id = auth.uid() and (
    (student_id = auth.uid() and is_my_tutor(tutor_id)) or (tutor_id = auth.uid() and tutor_has_student(student_id))));
revoke update, delete on chat_messages from authenticated, anon;   -- messages are immutable

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table chat_messages;
  end if;
end $$;

-- 2. When a lesson is completed, its live notes become the lesson summary
--    (visible to the student and, through the parent link, to parents).
create or replace function lesson_default_summary() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and old.status <> 'completed' and coalesce(btrim(new.summary), '') = '' then
    new.summary := nullif(left(coalesce((select live_notes from lesson_live_state where lesson_id = new.id), ''), 4000), '');
  end if;
  return new;
end $$;
create trigger lesson_default_summary before update of status on lessons for each row execute function lesson_default_summary();

-- 3. Parent view: now also returns the billing ledger and feedback (same signature, grants are kept)
create or replace function parent_summary(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare sid uuid;
begin
  select student_id into sid from parent_links where token = p_token and not revoked and expires_at > now();
  if sid is null then return null; end if;
  return jsonb_build_object(
    'student', (select jsonb_build_object('name', p.full_name, 'timezone', p.timezone, 'level', ts.english_level, 'progress', ts.level_progress)
                  from profiles p join tutor_students ts on ts.student_id = p.id where p.id = sid),
    'payment', (select jsonb_build_object('billing_type', billing_type, 'package_total', package_total, 'package_balance', package_balance,
                  'subscription_until', subscription_until, 'pay_status', pay_status, 'lesson_rate', lesson_rate, 'currency', currency)
                  from tutor_students where student_id = sid),
    'attendance', coalesce((select jsonb_agg(x) from (select jsonb_build_object('start_time', l.start_time, 'status', ar.status, 'summary', l.summary) x
                  from attendance_records ar join lessons l on l.id = ar.lesson_id where ar.student_id = sid order by l.start_time desc limit 20) q), '[]'::jsonb),
    'ledger', coalesce((select jsonb_agg(x) from (select jsonb_build_object('created_at', created_at, 'delta_lessons', delta_lessons, 'amount', amount,
                  'currency', currency, 'description', description) x from billing_ledger where student_id = sid order by created_at desc limit 20) q), '[]'::jsonb),
    'grades', coalesce((select jsonb_agg(x) from (select jsonb_build_object('title', a.title, 'grade', hs.grade, 'feedback', hs.teacher_feedback, 'graded_at', hs.graded_at) x
                  from homework_submissions hs join assignments a on a.id = hs.assignment_id
                 where hs.student_id = sid and hs.status = 'graded' order by hs.graded_at desc limit 10) q), '[]'::jsonb));
end $$;

commit;
