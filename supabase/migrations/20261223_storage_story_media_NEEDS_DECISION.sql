-- NEEDS DECISION. Policy "story_media_public" lets ANYONE (no sign-in) upload, overwrite and delete files in bucket "story-media".
-- Nothing in this repo uses that bucket. If another app uploads there with the public key, that app would stop uploading after this.
-- Reading files through their public URL keeps working (the bucket is public).
drop policy if exists story_media_public on storage.objects;
create policy story_media_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'story-media' and public.my_role() = 'admin')
  with check (bucket_id = 'story-media' and public.my_role() = 'admin');
