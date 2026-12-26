-- 1 of 2 — Lessons live on the server and are sent only to the accounts that may open them.
-- Additive: one new table and four new functions. No existing table, function, permission or student record changes, and the current app keeps working.
-- The table is filled once by publish_lessons (admin page "ملف الدروس", file made by scripts/build-lessons.mjs).

create table if not exists public.lesson_parts (
  kind text not null check (kind in ('outline','words','lesson','task','level','pdf','talk','talkfree','col','colfree','admin')),
  id text not null,
  level_id text not null default '',
  ord integer not null default 0,
  data jsonb not null,
  version text not null,
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);
alter table public.lesson_parts enable row level security; -- no policies: read only through the functions below
revoke all on public.lesson_parts from public, anon, authenticated;

-- What the signed-in account may open. The same rules as src/lib/domain.ts (sessionOpen, levelFullyOpen, pdfAllowed). Internal: nobody can call it directly.
create or replace function public.lesson_scope()
returns table (is_admin boolean, student_key text, subscribed boolean, levels text[], exams text[])
language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $function$
declare doc jsonb; me jsonb; first_ord int; last_ord int;
begin
  if exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin' and r.active) then
    is_admin := true; subscribed := true; levels := '{}'; exams := '{}'; return next; return;
  end if;
  is_admin := false;
  select r.student_id into student_key from public.user_roles r where r.user_id = auth.uid() and r.role = 'student' and r.active;
  if student_key is null then raise exception 'not authorized'; end if;
  select a.data into doc from public.academy_state a where a.id = 'academy/main';
  select u into me from jsonb_array_elements(coalesce(doc->'users', '[]'::jsonb)) u where u->>'id' = student_key and coalesce((u->>'active')::boolean, false);
  if me is null then raise exception 'student account disabled'; end if;

  subscribed := coalesce(me->'subscribed', 'true'::jsonb) <> 'false'::jsonb
    and not (coalesce(me->>'subscriptionEnd', '') ~ '^\d{4}-\d{2}-\d{2}$' and (me->>'subscriptionEnd')::date < (now() at time zone 'Africa/Cairo')::date);
  select (l->>'order')::int into first_ord from jsonb_array_elements(coalesce(doc->'levels', '[]'::jsonb)) l where l->>'id' = me->>'levelId';
  first_ord := coalesce(first_ord, 1);
  select (l->>'order')::int into last_ord from jsonb_array_elements(coalesce(doc->'levels', '[]'::jsonb)) l where l->>'id' = me->>'maxLevelId';
  last_ord := coalesce(last_ord, first_ord);
  -- his own level(s), the extra ones the admin added and the ones he studied before
  select coalesce(array_agg(l->>'id'), '{}') into levels from jsonb_array_elements(coalesce(doc->'levels', '[]'::jsonb)) l
   where (l->>'order')::int between least(first_ord, last_ord) and greatest(first_ord, last_ord)
      or (jsonb_typeof(me->'extraLevelIds') = 'array' and me->'extraLevelIds' ? (l->>'id'))
      or (jsonb_typeof(me->'pastLevelIds') = 'array' and me->'pastLevelIds' ? (l->>'id'));
  -- assessments the admin opened for him, or that he already took (he can still review his answers)
  select coalesce(array_agg(distinct x), '{}') into exams from (
    select jsonb_array_elements_text(case when jsonb_typeof(me->'examOpenLevelIds') = 'array' then me->'examOpenLevelIds' else '[]'::jsonb end) x
    union all select unnest(public.exam_levels_taken(student_key))) t;
  return next;
end; $function$;

create or replace function public.exam_levels_taken(p_student text)
returns text[] language sql stable security definer set search_path to 'pg_catalog', 'public' as $function$
  select coalesce(array_agg(distinct split_part(x->>'questionId', ':', 2)), '{}')
  from public.academy_state a, jsonb_array_elements(coalesce(a.data->'attempts', '[]'::jsonb)) x
  where a.id = 'academy/main' and x->>'studentId' = p_student and x->>'questionId' like 'exam:%';
$function$;

-- Everything the app needs for this account, in one call.
create or replace function public.load_lessons()
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $function$
declare s record;
begin
  select * into s from public.lesson_scope();
  if not exists (select 1 from public.lesson_parts where kind = 'outline') then raise exception 'lessons are not published'; end if;
  return jsonb_strip_nulls(jsonb_build_object(
    'outline', (select data from public.lesson_parts where kind = 'outline' and id = 'all'),
    'words', (select data from public.lesson_parts where kind = 'words' and id = 'all'),
    'talk', (select data from public.lesson_parts where kind = case when s.subscribed then 'talk' else 'talkfree' end and id = 'all'),
    'admin', (select data from public.lesson_parts where kind = 'admin' and id = 'all' and s.is_admin)))
  || jsonb_build_object(
    -- subscribed: every lesson of his levels · not subscribed: the first lesson of every level
    'lesson', (select coalesce(jsonb_object_agg(id, data), '{}'::jsonb) from public.lesson_parts
               where kind = 'lesson' and (s.is_admin or (s.subscribed and level_id = any(s.levels)) or (not s.subscribed and ord = 1))),
    -- daily tasks: the same, and the first week (two lessons) of his own level is free
    'task', (select coalesce(jsonb_object_agg(id, data), '{}'::jsonb) from public.lesson_parts
             where kind = 'task' and (s.is_admin or (level_id = any(s.levels) and (s.subscribed or ord <= 2)))),
    'level', (select coalesce(jsonb_object_agg(id, data), '{}'::jsonb) from public.lesson_parts
              where kind = 'level' and (s.is_admin or (s.subscribed and level_id = any(s.levels)) or level_id = any(s.exams))),
    'pdf', (select coalesce(jsonb_object_agg(id, data), '{}'::jsonb) from public.lesson_parts
            where kind = 'pdf' and (s.is_admin or (s.subscribed and level_id = any(s.levels)))));
end; $function$;

create or replace function public.load_collection(p_id text)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $function$
declare s record; result jsonb;
begin
  select * into s from public.lesson_scope();
  select data into result from public.lesson_parts where kind = case when s.subscribed then 'col' else 'colfree' end and id = p_id;
  return coalesce(result, '[]'::jsonb);
end; $function$;

-- Replaces all the lessons at once (the administration only). Nothing is replaced when the file is incomplete.
create or replace function public.publish_lessons(p_version text, p_parts jsonb)
returns integer language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$
declare n integer;
begin
  if auth.role() is distinct from 'service_role'
     and not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin' and active) then
    raise exception 'not authorized';
  end if;
  if coalesce(btrim(p_version), '') = '' or jsonb_typeof(coalesce(p_parts, 'null'::jsonb)) is distinct from 'array' then raise exception 'invalid lessons file'; end if;
  if (select count(*) from jsonb_array_elements(p_parts) p where p->>'kind' in ('outline', 'words', 'talk', 'talkfree', 'admin')) <> 5
     or (select count(*) from jsonb_array_elements(p_parts) p where p->>'kind' = 'lesson') < 70 then
    raise exception 'incomplete lessons file';
  end if;
  delete from public.lesson_parts where true;
  insert into public.lesson_parts(kind, id, level_id, ord, data, version)
  select p->>'kind', p->>'id', coalesce(p->>'level_id', ''), coalesce((p->>'ord')::int, 0), p->'data', p_version from jsonb_array_elements(p_parts) p;
  get diagnostics n = row_count;
  return n;
end; $function$;

revoke all on function public.lesson_scope(), public.exam_levels_taken(text), public.load_lessons(), public.load_collection(text), public.publish_lessons(text, jsonb) from public, anon, authenticated;
grant execute on function public.load_lessons(), public.load_collection(text), public.publish_lessons(text, jsonb) to authenticated;
grant execute on function public.load_lessons(), public.load_collection(text), public.publish_lessons(text, jsonb), public.lesson_scope(), public.exam_levels_taken(text) to service_role;
