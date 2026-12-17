-- Speaking recordings from the "تطوّر أكتر" tab. Each student sees only their own; admins see all.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('speaking-recordings', 'speaking-recordings', false, 5242880, array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','audio/x-m4a','video/webm','video/mp4'])
on conflict (id) do nothing;

create table if not exists public.speaking_recordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  student_id text default public.my_student_key(),
  session_id text not null,
  question_index int not null,
  question text not null,
  path text not null unique,
  mime text,
  duration_s int,
  created_at timestamptz not null default now()
);
create index if not exists speaking_recordings_user_idx on public.speaking_recordings(user_id, created_at desc);
alter table public.speaking_recordings enable row level security;

create policy sr_select on public.speaking_recordings for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'admin');
create policy sr_insert on public.speaking_recordings for insert to authenticated
  with check (user_id = auth.uid() and public.my_role() is not null and path like auth.uid()::text || '/%');
create policy sr_delete on public.speaking_recordings for delete to authenticated
  using (user_id = auth.uid() or public.my_role() = 'admin');

create policy sr_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'speaking-recordings' and public.my_role() is not null and (storage.foldername(name))[1] = auth.uid()::text);
create policy sr_obj_select on storage.objects for select to authenticated
  using (bucket_id = 'speaking-recordings' and ((storage.foldername(name))[1] = auth.uid()::text or public.my_role() = 'admin'));
create policy sr_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'speaking-recordings' and ((storage.foldername(name))[1] = auth.uid()::text or public.my_role() = 'admin'));
