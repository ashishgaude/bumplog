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

drop policy if exists "Users can insert own app user" on bumplog.app_users;
drop policy if exists "Users can update own app user" on bumplog.app_users;

create policy "Users can update own app user"
on bumplog.app_users
for update
to authenticated
using (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()))
with check (auth.uid() = user_id and bumplog.is_active_app_user(auth.uid()) and is_active = true);

drop policy if exists "Users can create families" on bumplog.families;

create policy "Users can create families"
on bumplog.families
for insert
to authenticated
with check (auth.uid() = created_by and bumplog.is_active_app_user(auth.uid()));
