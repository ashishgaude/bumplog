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

drop trigger if exists set_app_users_updated_at on bumplog.app_users;
create trigger set_app_users_updated_at
before update on bumplog.app_users
for each row execute function bumplog.set_updated_at();

create index if not exists idx_app_users_username on bumplog.app_users(username);

alter table bumplog.app_users enable row level security;

drop policy if exists "Users can view own app user" on bumplog.app_users;
drop policy if exists "Users can insert own app user" on bumplog.app_users;
drop policy if exists "Users can update own app user" on bumplog.app_users;

create policy "Users can view own app user"
on bumplog.app_users
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own app user"
on bumplog.app_users
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own app user"
on bumplog.app_users
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
