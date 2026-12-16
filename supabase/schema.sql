create extension if not exists "pgcrypto";
create schema if not exists bumplog;

do $$
begin
  create type bumplog.family_member_role as enum ('owner', 'editor', 'viewer');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type bumplog.appointment_status as enum ('scheduled', 'completed', 'cancelled');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type bumplog.test_scan_status as enum ('scheduled', 'completed', 'cancelled', 'pending_report');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type bumplog.reminder_channel as enum ('in_app', 'email', 'push');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type bumplog.reminder_status as enum ('pending', 'sent', 'completed', 'dismissed');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type bumplog.expense_category as enum (
    'consultation',
    'tests_scans',
    'medicines',
    'supplements',
    'hospital',
    'travel',
    'other'
  );
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type bumplog.linked_record_type as enum (
    'appointment',
    'test_scan',
    'prescription',
    'document',
    'note',
    'none'
  );
exception
  when duplicate_object then null;
end
$$;

create table if not exists bumplog.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bumplog.app_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (username = lower(username)),
  check (username ~ '^[a-z0-9._-]{3,64}$')
);

create table if not exists bumplog.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pregnancy_start_date date,
  due_date date,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (pregnancy_start_date is null or due_date is null or pregnancy_start_date <= due_date)
);

create table if not exists bumplog.family_members (
  family_id uuid not null references bumplog.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role bumplog.family_member_role not null default 'viewer',
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create table if not exists bumplog.appointments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  title text not null,
  doctor_name text,
  hospital_name text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  status bumplog.appointment_status not null default 'scheduled',
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);

create table if not exists bumplog.tests_scans (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  title text not null,
  test_type text,
  lab_name text,
  due_on date,
  completed_on date,
  status bumplog.test_scan_status not null default 'scheduled',
  result_summary text,
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (completed_on is null or due_on is null or completed_on >= due_on)
);

create table if not exists bumplog.prescriptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  medicine_name text not null,
  image_path text,
  appointment_id uuid references bumplog.appointments(id) on delete set null,
  dosage text,
  frequency text,
  route text,
  start_on date,
  end_on date,
  instructions text,
  prescribed_by text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_on is null or start_on is null or end_on >= start_on)
);

create table if not exists bumplog.documents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  title text not null,
  category text not null,
  storage_path text not null,
  mime_type text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  linked_type bumplog.linked_record_type not null default 'none',
  linked_id uuid,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bumplog.reminders (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  title text not null,
  message text,
  reminder_at timestamptz not null,
  channel bumplog.reminder_channel not null default 'in_app',
  status bumplog.reminder_status not null default 'pending',
  linked_type bumplog.linked_record_type not null default 'none',
  linked_id uuid,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bumplog.timeline_entries (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  week_number integer not null check (week_number between 1 and 42),
  title text not null,
  details text,
  is_default boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, week_number, title)
);

create table if not exists bumplog.notes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  note_date date not null default current_date,
  symptoms text,
  mood text,
  note text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bumplog.expenses (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  spent_on date not null,
  amount numeric(12, 2) not null check (amount > 0),
  currency char(3) not null default 'INR' check (currency = upper(currency)),
  category bumplog.expense_category not null,
  note text,
  linked_type bumplog.linked_record_type not null default 'none',
  linked_id uuid,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bumplog.monthly_budgets (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references bumplog.families(id) on delete cascade,
  budget_month date not null,
  amount numeric(12, 2) not null check (amount > 0),
  currency char(3) not null default 'INR' check (currency = upper(currency)),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, budget_month),
  check (budget_month = date_trunc('month', budget_month)::date)
);

create or replace function bumplog.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function bumplog.add_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = bumplog
as $$
begin
  insert into bumplog.family_members (family_id, user_id, role, invited_by)
  values (new.id, new.created_by, 'owner', new.created_by)
  on conflict (family_id, user_id) do update
  set role = 'owner';
  return new;
end;
$$;

create or replace function bumplog.is_active_app_user(target_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = bumplog
as $$
  select exists (
    select 1
    from bumplog.app_users au
    where au.user_id = target_user_id
      and au.is_active = true
  );
$$;

create or replace function bumplog.is_family_member(target_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = bumplog
as $$
  select bumplog.is_active_app_user(auth.uid())
    and exists (
      select 1
      from bumplog.family_members fm
      where fm.family_id = target_family_id
        and fm.user_id = auth.uid()
    );
$$;

create or replace function bumplog.has_family_role(target_family_id uuid, allowed_roles bumplog.family_member_role[])
returns boolean
language sql
stable
security definer
set search_path = bumplog
as $$
  select bumplog.is_active_app_user(auth.uid())
    and exists (
      select 1
      from bumplog.family_members fm
      where fm.family_id = target_family_id
        and fm.user_id = auth.uid()
        and fm.role = any (allowed_roles)
    );
$$;

drop trigger if exists set_profiles_updated_at on bumplog.profiles;
create trigger set_profiles_updated_at
before update on bumplog.profiles
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_app_users_updated_at on bumplog.app_users;
create trigger set_app_users_updated_at
before update on bumplog.app_users
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_families_updated_at on bumplog.families;
create trigger set_families_updated_at
before update on bumplog.families
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_appointments_updated_at on bumplog.appointments;
create trigger set_appointments_updated_at
before update on bumplog.appointments
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_tests_scans_updated_at on bumplog.tests_scans;
create trigger set_tests_scans_updated_at
before update on bumplog.tests_scans
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_prescriptions_updated_at on bumplog.prescriptions;
create trigger set_prescriptions_updated_at
before update on bumplog.prescriptions
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_documents_updated_at on bumplog.documents;
create trigger set_documents_updated_at
before update on bumplog.documents
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_reminders_updated_at on bumplog.reminders;
create trigger set_reminders_updated_at
before update on bumplog.reminders
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_timeline_entries_updated_at on bumplog.timeline_entries;
create trigger set_timeline_entries_updated_at
before update on bumplog.timeline_entries
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_notes_updated_at on bumplog.notes;
create trigger set_notes_updated_at
before update on bumplog.notes
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_expenses_updated_at on bumplog.expenses;
create trigger set_expenses_updated_at
before update on bumplog.expenses
for each row execute function bumplog.set_updated_at();

drop trigger if exists set_monthly_budgets_updated_at on bumplog.monthly_budgets;
create trigger set_monthly_budgets_updated_at
before update on bumplog.monthly_budgets
for each row execute function bumplog.set_updated_at();

drop trigger if exists add_owner_membership_after_family_insert on bumplog.families;
create trigger add_owner_membership_after_family_insert
after insert on bumplog.families
for each row execute function bumplog.add_owner_membership();

create index if not exists idx_family_members_user on bumplog.family_members(user_id, family_id);
create index if not exists idx_app_users_username on bumplog.app_users(username);
create index if not exists idx_appointments_family_starts_at on bumplog.appointments(family_id, starts_at desc);
create index if not exists idx_tests_scans_family_due_on on bumplog.tests_scans(family_id, due_on desc);
create index if not exists idx_prescriptions_family_start_on on bumplog.prescriptions(family_id, start_on desc);
create index if not exists idx_prescriptions_family_appointment on bumplog.prescriptions(family_id, appointment_id);
create index if not exists idx_documents_family_created_at on bumplog.documents(family_id, created_at desc);
create index if not exists idx_reminders_family_reminder_at on bumplog.reminders(family_id, reminder_at asc);
create index if not exists idx_timeline_entries_family_week on bumplog.timeline_entries(family_id, week_number);
create index if not exists idx_notes_family_note_date on bumplog.notes(family_id, note_date desc);
create index if not exists idx_expenses_family_spent_on on bumplog.expenses(family_id, spent_on desc);
create index if not exists idx_expenses_family_category on bumplog.expenses(family_id, category);
create index if not exists idx_monthly_budgets_family_month on bumplog.monthly_budgets(family_id, budget_month desc);

alter table bumplog.profiles enable row level security;
alter table bumplog.app_users enable row level security;
alter table bumplog.families enable row level security;
alter table bumplog.family_members enable row level security;
alter table bumplog.appointments enable row level security;
alter table bumplog.tests_scans enable row level security;
alter table bumplog.prescriptions enable row level security;
alter table bumplog.documents enable row level security;
alter table bumplog.reminders enable row level security;
alter table bumplog.timeline_entries enable row level security;
alter table bumplog.notes enable row level security;
alter table bumplog.expenses enable row level security;
alter table bumplog.monthly_budgets enable row level security;

drop policy if exists "Users can view own profile" on bumplog.profiles;
drop policy if exists "Users can insert own profile" on bumplog.profiles;
drop policy if exists "Users can update own profile" on bumplog.profiles;

create policy "Users can view own profile"
on bumplog.profiles
for select
to authenticated
using (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users can insert own profile"
on bumplog.profiles
for insert
to authenticated
with check (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()));

create policy "Users can update own profile"
on bumplog.profiles
for update
to authenticated
using (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()));

drop policy if exists "Users can view own app user" on bumplog.app_users;
drop policy if exists "Users can insert own app user" on bumplog.app_users;
drop policy if exists "Users can update own app user" on bumplog.app_users;

create policy "Users can view own app user"
on bumplog.app_users
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can update own app user"
on bumplog.app_users
for update
to authenticated
using (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()) and is_active = true);

drop policy if exists "Members can view families" on bumplog.families;
drop policy if exists "Users can create families" on bumplog.families;
drop policy if exists "Owners can update families" on bumplog.families;
drop policy if exists "Owners can delete families" on bumplog.families;

create policy "Members can view families"
on bumplog.families
for select
to authenticated
using (bumplog.is_family_member(id));

create policy "Users can create families"
on bumplog.families
for insert
to authenticated
with check (auth.uid() = created_by and bumplog.is_active_app_user(auth.uid()));

create policy "Owners can update families"
on bumplog.families
for update
to authenticated
using (bumplog.has_family_role(id, array['owner']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(id, array['owner']::bumplog.family_member_role[]));

create policy "Owners can delete families"
on bumplog.families
for delete
to authenticated
using (bumplog.has_family_role(id, array['owner']::bumplog.family_member_role[]));

drop policy if exists "Members can view family members" on bumplog.family_members;
drop policy if exists "Owners can add family members" on bumplog.family_members;
drop policy if exists "Owners can update family members" on bumplog.family_members;
drop policy if exists "Owners can remove family members" on bumplog.family_members;

create policy "Members can view family members"
on bumplog.family_members
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Owners can add family members"
on bumplog.family_members
for insert
to authenticated
with check (bumplog.has_family_role(family_id, array['owner']::bumplog.family_member_role[]));

create policy "Owners can update family members"
on bumplog.family_members
for update
to authenticated
using (bumplog.has_family_role(family_id, array['owner']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner']::bumplog.family_member_role[]));

create policy "Owners can remove family members"
on bumplog.family_members
for delete
to authenticated
using (bumplog.has_family_role(family_id, array['owner']::bumplog.family_member_role[]));

drop policy if exists "Members can view appointments" on bumplog.appointments;
drop policy if exists "Editors can manage appointments" on bumplog.appointments;

create policy "Members can view appointments"
on bumplog.appointments
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage appointments"
on bumplog.appointments
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view tests scans" on bumplog.tests_scans;
drop policy if exists "Editors can manage tests scans" on bumplog.tests_scans;

create policy "Members can view tests scans"
on bumplog.tests_scans
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage tests scans"
on bumplog.tests_scans
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view prescriptions" on bumplog.prescriptions;
drop policy if exists "Editors can manage prescriptions" on bumplog.prescriptions;

create policy "Members can view prescriptions"
on bumplog.prescriptions
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage prescriptions"
on bumplog.prescriptions
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view documents" on bumplog.documents;
drop policy if exists "Editors can manage documents" on bumplog.documents;

create policy "Members can view documents"
on bumplog.documents
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage documents"
on bumplog.documents
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view reminders" on bumplog.reminders;
drop policy if exists "Editors can manage reminders" on bumplog.reminders;

create policy "Members can view reminders"
on bumplog.reminders
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage reminders"
on bumplog.reminders
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view timeline entries" on bumplog.timeline_entries;
drop policy if exists "Editors can manage timeline entries" on bumplog.timeline_entries;

create policy "Members can view timeline entries"
on bumplog.timeline_entries
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage timeline entries"
on bumplog.timeline_entries
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view notes" on bumplog.notes;
drop policy if exists "Editors can manage notes" on bumplog.notes;

create policy "Members can view notes"
on bumplog.notes
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage notes"
on bumplog.notes
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view expenses" on bumplog.expenses;
drop policy if exists "Editors can manage expenses" on bumplog.expenses;

create policy "Members can view expenses"
on bumplog.expenses
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage expenses"
on bumplog.expenses
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));

drop policy if exists "Members can view monthly budgets" on bumplog.monthly_budgets;
drop policy if exists "Editors can manage monthly budgets" on bumplog.monthly_budgets;

create policy "Members can view monthly budgets"
on bumplog.monthly_budgets
for select
to authenticated
using (bumplog.is_family_member(family_id));

create policy "Editors can manage monthly budgets"
on bumplog.monthly_budgets
for all
to authenticated
using (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]))
with check (bumplog.has_family_role(family_id, array['owner', 'editor']::bumplog.family_member_role[]));
