insert into storage.buckets (id, name, public)
values ('bumplog-files', 'bumplog-files', false)
on conflict (id) do update
set public = excluded.public;

drop policy if exists "BumpLog upload own files" on storage.objects;
drop policy if exists "BumpLog update own files" on storage.objects;
drop policy if exists "BumpLog delete own files" on storage.objects;

create policy "BumpLog upload own files"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'bumplog-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "BumpLog update own files"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'bumplog-files'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'bumplog-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "BumpLog delete own files"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'bumplog-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);
