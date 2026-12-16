update storage.buckets
set public = false
where id = 'bumplog-files';

drop policy if exists "BumpLog read own files" on storage.objects;

create policy "BumpLog read own files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'bumplog-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);
