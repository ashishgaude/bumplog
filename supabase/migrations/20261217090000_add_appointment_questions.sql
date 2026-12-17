create table if not exists bumplog.appointment_questions (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  appointment_id uuid not null references bumplog.appointments(id) on delete cascade,
  question_text text not null check (length(trim(question_text)) > 0),
  answer_text text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointment_questions_owner_appointment
  on bumplog.appointment_questions(owner_user_id, appointment_id, created_at asc);

alter table bumplog.appointment_questions enable row level security;

drop policy if exists "Users manage own appointment questions" on bumplog.appointment_questions;
create policy "Users manage own appointment questions"
on bumplog.appointment_questions
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

drop trigger if exists set_appointment_questions_updated_at on bumplog.appointment_questions;
create trigger set_appointment_questions_updated_at
before update on bumplog.appointment_questions
for each row execute procedure bumplog.set_updated_at();
