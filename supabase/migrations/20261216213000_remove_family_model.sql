-- Move from family-scoped model to personal single-user model.

alter table bumplog.appointments
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.tests_scans
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.prescriptions
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.documents
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.reminders
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.timeline_entries
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.notes
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.expenses
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table bumplog.monthly_budgets
add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;

update bumplog.appointments a
set owner_user_id = f.created_by
from bumplog.families f
where a.owner_user_id is null
  and a.family_id = f.id;
update bumplog.tests_scans t
set owner_user_id = f.created_by
from bumplog.families f
where t.owner_user_id is null
  and t.family_id = f.id;
update bumplog.prescriptions p
set owner_user_id = f.created_by
from bumplog.families f
where p.owner_user_id is null
  and p.family_id = f.id;
update bumplog.documents d
set owner_user_id = f.created_by
from bumplog.families f
where d.owner_user_id is null
  and d.family_id = f.id;
update bumplog.reminders r
set owner_user_id = f.created_by
from bumplog.families f
where r.owner_user_id is null
  and r.family_id = f.id;
update bumplog.timeline_entries t
set owner_user_id = f.created_by
from bumplog.families f
where t.owner_user_id is null
  and t.family_id = f.id;
update bumplog.notes n
set owner_user_id = f.created_by
from bumplog.families f
where n.owner_user_id is null
  and n.family_id = f.id;
update bumplog.expenses e
set owner_user_id = f.created_by
from bumplog.families f
where e.owner_user_id is null
  and e.family_id = f.id;
update bumplog.monthly_budgets mb
set owner_user_id = f.created_by
from bumplog.families f
where mb.owner_user_id is null
  and mb.family_id = f.id;

alter table bumplog.appointments alter column owner_user_id set not null;
alter table bumplog.tests_scans alter column owner_user_id set not null;
alter table bumplog.prescriptions alter column owner_user_id set not null;
alter table bumplog.documents alter column owner_user_id set not null;
alter table bumplog.reminders alter column owner_user_id set not null;
alter table bumplog.timeline_entries alter column owner_user_id set not null;
alter table bumplog.notes alter column owner_user_id set not null;
alter table bumplog.expenses alter column owner_user_id set not null;
alter table bumplog.monthly_budgets alter column owner_user_id set not null;

drop policy if exists "Members can view families" on bumplog.families;
drop policy if exists "Users can create families" on bumplog.families;
drop policy if exists "Owners can update families" on bumplog.families;
drop policy if exists "Owners can delete families" on bumplog.families;
drop policy if exists "Members can view family members" on bumplog.family_members;
drop policy if exists "Owners can add family members" on bumplog.family_members;
drop policy if exists "Owners can update family members" on bumplog.family_members;
drop policy if exists "Owners can remove family members" on bumplog.family_members;

drop policy if exists "Members can view appointments" on bumplog.appointments;
drop policy if exists "Editors can manage appointments" on bumplog.appointments;
drop policy if exists "Members can view tests scans" on bumplog.tests_scans;
drop policy if exists "Editors can manage tests scans" on bumplog.tests_scans;
drop policy if exists "Members can view prescriptions" on bumplog.prescriptions;
drop policy if exists "Editors can manage prescriptions" on bumplog.prescriptions;
drop policy if exists "Members can view documents" on bumplog.documents;
drop policy if exists "Editors can manage documents" on bumplog.documents;
drop policy if exists "Members can view reminders" on bumplog.reminders;
drop policy if exists "Editors can manage reminders" on bumplog.reminders;
drop policy if exists "Members can view timeline entries" on bumplog.timeline_entries;
drop policy if exists "Editors can manage timeline entries" on bumplog.timeline_entries;
drop policy if exists "Members can view notes" on bumplog.notes;
drop policy if exists "Editors can manage notes" on bumplog.notes;
drop policy if exists "Members can view expenses" on bumplog.expenses;
drop policy if exists "Editors can manage expenses" on bumplog.expenses;
drop policy if exists "Members can view monthly budgets" on bumplog.monthly_budgets;
drop policy if exists "Editors can manage monthly budgets" on bumplog.monthly_budgets;

create policy "Users manage own appointments"
on bumplog.appointments
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own tests scans"
on bumplog.tests_scans
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own prescriptions"
on bumplog.prescriptions
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own documents"
on bumplog.documents
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own reminders"
on bumplog.reminders
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own timeline entries"
on bumplog.timeline_entries
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own notes"
on bumplog.notes
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own expenses"
on bumplog.expenses
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users manage own monthly budgets"
on bumplog.monthly_budgets
for all
to authenticated
using (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = owner_user_id and bumplog.is_active_app_user(auth.uid()));

drop trigger if exists add_owner_membership_after_family_insert on bumplog.families;

drop index if exists idx_family_members_user;
drop index if exists idx_appointments_family_starts_at;
drop index if exists idx_tests_scans_family_due_on;
drop index if exists idx_prescriptions_family_start_on;
drop index if exists idx_prescriptions_family_appointment;
drop index if exists idx_documents_family_created_at;
drop index if exists idx_reminders_family_reminder_at;
drop index if exists idx_timeline_entries_family_week;
drop index if exists idx_notes_family_note_date;
drop index if exists idx_expenses_family_spent_on;
drop index if exists idx_expenses_family_category;
drop index if exists idx_monthly_budgets_family_month;

create index if not exists idx_appointments_owner_starts_at on bumplog.appointments(owner_user_id, starts_at desc);
create index if not exists idx_tests_scans_owner_due_on on bumplog.tests_scans(owner_user_id, due_on desc);
create index if not exists idx_prescriptions_owner_created_at on bumplog.prescriptions(owner_user_id, created_at desc);
create index if not exists idx_prescriptions_owner_appointment on bumplog.prescriptions(owner_user_id, appointment_id);
create index if not exists idx_documents_owner_created_at on bumplog.documents(owner_user_id, created_at desc);
create index if not exists idx_reminders_owner_reminder_at on bumplog.reminders(owner_user_id, reminder_at asc);
create index if not exists idx_timeline_entries_owner_week on bumplog.timeline_entries(owner_user_id, week_number);
create index if not exists idx_notes_owner_note_date on bumplog.notes(owner_user_id, note_date desc);
create index if not exists idx_expenses_owner_spent_on on bumplog.expenses(owner_user_id, spent_on desc);
create index if not exists idx_expenses_owner_category on bumplog.expenses(owner_user_id, category);
create index if not exists idx_monthly_budgets_owner_month on bumplog.monthly_budgets(owner_user_id, budget_month desc);

alter table bumplog.timeline_entries
drop constraint if exists timeline_entries_family_id_week_number_title_key;
alter table bumplog.timeline_entries
add constraint timeline_entries_owner_user_id_week_number_title_key unique (owner_user_id, week_number, title);

alter table bumplog.monthly_budgets
drop constraint if exists monthly_budgets_family_id_budget_month_key;
alter table bumplog.monthly_budgets
add constraint monthly_budgets_owner_user_id_budget_month_key unique (owner_user_id, budget_month);

alter table bumplog.appointments drop column if exists family_id;
alter table bumplog.tests_scans drop column if exists family_id;
alter table bumplog.prescriptions drop column if exists family_id;
alter table bumplog.documents drop column if exists family_id;
alter table bumplog.reminders drop column if exists family_id;
alter table bumplog.timeline_entries drop column if exists family_id;
alter table bumplog.notes drop column if exists family_id;
alter table bumplog.expenses drop column if exists family_id;
alter table bumplog.monthly_budgets drop column if exists family_id;

drop table if exists bumplog.family_members;
drop table if exists bumplog.families;

drop function if exists bumplog.add_owner_membership();
drop function if exists bumplog.has_family_role(uuid, bumplog.family_member_role[]);
drop function if exists bumplog.is_family_member(uuid);
drop type if exists bumplog.family_member_role;
