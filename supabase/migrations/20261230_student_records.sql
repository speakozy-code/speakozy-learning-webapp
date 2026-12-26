-- 2 of 2 — Student records (answers, progress, saved words, tasks, read notices, points) move out of the one big document into their own table,
-- one row per record. Every answer used to rewrite the whole document (about 3.5 MB) while the other students waited; now it writes one row.
-- Run AFTER 20261229_protected_lessons.sql, once the lessons are published and the new app is live.
-- Function names, inputs and results stay the same. A copy of the document is kept first; undo with supabase/rollback/20261230_undo_student_records.sql.
-- Students also stop receiving the full lesson texts, all quiz questions and all lesson words with their account data (they come from load_lessons).

create sequence if not exists public.student_records_seq;
create table if not exists public.student_records (
  kind text not null check (kind in ('attempts','progress','taskCompletions','savedWords','notificationReads','scores')),
  id text not null,
  student_id text not null,
  data jsonb not null,
  seq bigint not null default nextval('public.student_records_seq'),
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);
alter sequence public.student_records_seq owned by public.student_records.seq;
create index if not exists student_records_owner on public.student_records (student_id, kind, seq);
alter table public.student_records enable row level security; -- no policies: only the functions below read and write it
revoke all on public.student_records from public, anon, authenticated;
revoke all on sequence public.student_records_seq from public, anon, authenticated;
grant select, insert, update, delete on public.student_records to service_role;

-- keep a copy, then move every record (everything stops, and nothing changes, if one record is missing)
lock table public.academy_state in access exclusive mode;
insert into public.academy_state_backup(id, data, updated_at)
select 'academy/main@before-records-split', data, now() from public.academy_state where id = 'academy/main' on conflict (id) do nothing;
insert into public.student_records(kind, id, student_id, data)
select k.kind, e.value->>'id', e.value->>'studentId', e.value
from public.academy_state a cross join unnest(array['attempts','progress','taskCompletions','savedWords','notificationReads','scores']) with ordinality k(kind, n)
     cross join lateral jsonb_array_elements(coalesce(a.data->k.kind, '[]'::jsonb)) with ordinality e(value, o)
where a.id = 'academy/main' order by k.n, e.o;
do $check$
declare k text; a bigint; b bigint;
begin
  foreach k in array array['attempts','progress','taskCompletions','savedWords','notificationReads','scores'] loop
    select jsonb_array_length(coalesce(data->k, '[]'::jsonb)) into a from public.academy_state where id = 'academy/main';
    select count(*) into b from public.student_records where kind = k;
    if a is distinct from b then raise exception 'records of % do not match: % in the document, % moved', k, a, b; end if;
  end loop;
end $check$;
update public.academy_state set data = data - array['attempts','progress','taskCompletions','savedWords','notificationReads','scores'], updated_at = now() where id = 'academy/main';

-- helpers (internal: nobody can call them directly)
create or replace function public.record_kinds() returns text[] language sql immutable set search_path to 'pg_catalog' as
$$ select array['attempts','progress','taskCompletions','savedWords','notificationReads','scores'] $$;
create or replace function public.is_record_kind(p_key text) returns boolean language sql immutable set search_path to 'pg_catalog', 'public' as
$$ select p_key = any(public.record_kinds()) $$;
create or replace function public.lock_student(p_student text) returns void language sql set search_path to 'pg_catalog' as
$$ select pg_advisory_xact_lock(hashtextextended('student:' || p_student, 0)) $$;
create or replace function public.records_of(p_kind text, p_student text) returns jsonb language sql stable set search_path to 'pg_catalog', 'public' as
$$ select coalesce(jsonb_agg(data order by seq), '[]'::jsonb) from public.student_records where kind = p_kind and (p_student is null or student_id = p_student) $$;
create or replace function public.all_student_records() returns jsonb language sql stable set search_path to 'pg_catalog', 'public' as
$$ select jsonb_object_agg(k, public.records_of(k, null)) from unnest(public.record_kinds()) k $$;
create or replace function public.add_record(p_kind text, p_student text, p_data jsonb) returns void language sql set search_path to 'pg_catalog', 'public' as
$$ insert into public.student_records(kind, id, student_id, data) values (p_kind, p_data->>'id', p_student, p_data) $$;
create or replace function public.session_in_scope(p_subscribed boolean, p_levels text[], p_session text, p_doc jsonb) returns boolean language sql stable set search_path to 'pg_catalog', 'public' as
$$ select exists (select 1 from jsonb_array_elements(coalesce(p_doc->'sessions', '[]'::jsonb)) s where s->>'id' = p_session
              and ((p_subscribed and s->>'levelId' = any(p_levels)) or (not p_subscribed and s->>'order' = '1')))
   or exists (select 1 from public.lesson_parts l where l.kind = 'lesson' and l.id = p_session
              and ((p_subscribed and l.level_id = any(p_levels)) or (not p_subscribed and l.ord = 1))) $$;
create or replace function public.exam_levels_taken(p_student text) returns text[] language sql stable security definer set search_path to 'pg_catalog', 'public' as
$function$ select coalesce(array_agg(distinct split_part(data->>'questionId', ':', 2)), '{}') from public.student_records
   where kind = 'attempts' and student_id = p_student and data->>'questionId' like 'exam:%' $function$;
revoke all on function public.record_kinds(), public.is_record_kind(text), public.lock_student(text), public.records_of(text, text), public.all_student_records(),
  public.add_record(text, text, jsonb), public.session_in_scope(boolean, text[], text, jsonb), public.exam_levels_taken(text) from public, anon, authenticated;

-- the same functions as before, now on the new table
CREATE OR REPLACE FUNCTION public.admin_upsert_record(p_key text, p_record jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare cur jsonb;
begin
  if p_key !~ '^[A-Za-z]+$' or jsonb_typeof(p_record) is distinct from 'object' or (p_record->>'id') is null then
    raise exception 'invalid record';
  end if;
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin' and active) then
    raise exception 'not authorized';
  end if;
  if public.is_record_kind(p_key) then
    if nullif(btrim(p_record->>'studentId'), '') is null then raise exception 'invalid record'; end if;
    insert into public.student_records(kind, id, student_id, data) values (p_key, p_record->>'id', p_record->>'studentId', p_record)
    on conflict (kind, id) do update set data = excluded.data, student_id = excluded.student_id, updated_at = now();
    return;
  end if;
  select coalesce(data->p_key, '[]'::jsonb) into cur from public.academy_state where id = 'academy/main' for update;
  if not found then raise exception 'academy data is not initialized'; end if;
  if exists (select 1 from jsonb_array_elements(cur) e where e->>'id' = p_record->>'id') then
    select coalesce(jsonb_agg(case when e->>'id' = p_record->>'id' then p_record else e end order by o), '[]'::jsonb)
      into cur from jsonb_array_elements(cur) with ordinality t(e, o);
  else
    cur := cur || jsonb_build_array(p_record);
  end if;
  update public.academy_state
     set data = jsonb_set(data, array[p_key], cur, true), updated_at = now()
   where id = 'academy/main';
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_delete_record(p_key text, p_id text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare cur jsonb;
begin
  if p_key !~ '^[A-Za-z]+$' then raise exception 'invalid key'; end if;
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin' and active) then
    raise exception 'not authorized';
  end if;
  if public.is_record_kind(p_key) then
    delete from public.student_records where kind = p_key and id = p_id;
    return;
  end if;
  select coalesce(data->p_key, '[]'::jsonb) into cur from public.academy_state where id = 'academy/main' for update;
  if not found then raise exception 'academy data is not initialized'; end if;
  select coalesce(jsonb_agg(e order by o), '[]'::jsonb) into cur
    from jsonb_array_elements(cur) with ordinality t(e, o) where e->>'id' is distinct from p_id;
  update public.academy_state
     set data = jsonb_set(data, array[p_key], cur, true), updated_at = now()
   where id = 'academy/main';
end;
$function$;

CREATE OR REPLACE FUNCTION public.save_academy_state(p_doc_id text, p_data jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
begin
  if p_doc_id is distinct from 'academy/main' or jsonb_typeof(p_data) is distinct from 'object' then
    raise exception 'invalid academy data';
  end if;
  if not exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin' and active
  ) then
    raise exception 'not authorized';
  end if;
  update public.academy_state set data = p_data - public.record_kinds(), updated_at = now() where id = p_doc_id;
  if not found then raise exception 'academy data is not initialized'; end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.load_academy_state(p_doc_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  result jsonb;
begin
  if p_doc_id is distinct from 'academy/main' then
    raise exception 'invalid academy document';
  end if;
  if not exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin' and active
  ) then
    raise exception 'not authorized';
  end if;
  select data into result from public.academy_state where id = p_doc_id;
  if result is null then raise exception 'academy data is not initialized'; end if;
  return result || public.all_student_records();
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_student_record(p_key text, p_id text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare student_key text;
begin
  if p_key not in ('progress','attempts','taskCompletions','savedWords','notificationReads') then raise exception 'unsupported collection'; end if;
  select student_id into student_key from public.user_roles where user_id=auth.uid() and role='student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  delete from public.student_records where kind = p_key and id = p_id and student_id = student_key;
end;
$function$;

CREATE OR REPLACE FUNCTION public.upsert_student_record(p_key text, p_record jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare student_key text; doc jsonb; rows jsonb; item jsonb; n integer;
begin
  if p_key not in ('progress','attempts','taskCompletions','savedWords','notificationReads','testimonials') then raise exception 'unsupported collection'; end if;
  select student_id into student_key from public.user_roles where user_id=auth.uid() and role='student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if jsonb_typeof(p_record) is distinct from 'object' or p_record->>'studentId' is distinct from student_key or nullif(btrim(p_record->>'id'),'') is null then
    raise exception 'student data ownership mismatch';
  end if;
  item := p_record;
  if p_key = 'attempts' then
    if public.is_graded_attempt(item) then return; end if;
    item := jsonb_set(item,'{status}','"pending"'::jsonb,true);
    item := jsonb_set(item,'{autoScore}','0'::jsonb,true);
    item := jsonb_set(item,'{reviewedBy}','null'::jsonb,true);
    item := jsonb_set(item,'{reviewedAt}','null'::jsonb,true);
  end if;
  if public.is_record_kind(p_key) then
    insert into public.student_records(kind, id, student_id, data) values (p_key, item->>'id', student_key, item)
    on conflict (kind, id) do update set data = excluded.data, seq = nextval('public.student_records_seq'), updated_at = now()
      where public.student_records.student_id = excluded.student_id
        and not (public.student_records.kind = 'attempts' and public.is_graded_attempt(public.student_records.data)); -- a graded answer is never rewritten
    get diagnostics n = row_count;
    if n = 0 and not exists (select 1 from public.student_records r where r.kind = p_key and r.id = item->>'id' and r.student_id = student_key) then
      raise exception 'student data ownership mismatch';
    end if;
    return;
  end if;
  select data into doc from public.academy_state where id='academy/main' for update;
  rows := coalesce(doc->p_key,'[]'::jsonb);
  select coalesce(jsonb_agg(x.value),'[]'::jsonb) into rows from jsonb_array_elements(rows) x(value) where x.value->>'id' is distinct from item->>'id';
  rows := rows || jsonb_build_array(item);
  update public.academy_state set data=jsonb_set(doc,array[p_key],rows,true), updated_at=now() where id='academy/main';
end;
$function$;

CREATE OR REPLACE FUNCTION public.save_student_state(p_doc_id text, p_data jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  student_key text; data_key text; incoming jsonb; item jsonb;
begin
  if p_doc_id is distinct from 'academy/main' or jsonb_typeof(p_data) is distinct from 'object' then raise exception 'invalid student data'; end if;
  select student_id into student_key from public.user_roles where user_id = auth.uid() and role = 'student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if exists (select 1 from jsonb_object_keys(p_data) as k(value)
             where k.value not in ('progress','attempts','taskCompletions','savedWords','notificationReads')) then raise exception 'unsupported student data'; end if;
  perform public.lock_student(student_key);
  for data_key in select jsonb_object_keys(p_data) loop
    incoming := p_data->data_key;
    if jsonb_typeof(incoming) is distinct from 'array' or jsonb_array_length(incoming) > 2000 then raise exception 'invalid student data array'; end if;
    -- the list replaces what he had, except the answers the server graded
    delete from public.student_records r where r.kind = data_key and r.student_id = student_key
      and not (data_key = 'attempts' and public.is_graded_attempt(r.data));
    for item in select jsonb_array_elements(incoming) loop
      if jsonb_typeof(item) is distinct from 'object' or item->>'studentId' is distinct from student_key or nullif(btrim(item->>'id'), '') is null then
        raise exception 'student data ownership mismatch';
      end if;
      if data_key = 'attempts' then
        if public.is_graded_attempt(item) then continue; end if;
        item := jsonb_set(item, '{status}', '"pending"'::jsonb, true);
        item := jsonb_set(item, '{autoScore}', '0'::jsonb, true);
        item := jsonb_set(item, '{reviewedBy}', 'null'::jsonb, true);
        item := jsonb_set(item, '{reviewedAt}', 'null'::jsonb, true);
      end if;
      if exists (select 1 from public.student_records r where r.kind = data_key and r.id = item->>'id' and r.student_id <> student_key) then
        raise exception 'student data ownership mismatch';
      end if;
      insert into public.student_records(kind, id, student_id, data) values (data_key, item->>'id', student_key, item)
      on conflict (kind, id) do update set data = excluded.data, updated_at = now()
        where not (public.student_records.kind = 'attempts' and public.is_graded_attempt(public.student_records.data));
    end loop;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.save_student_scores(p_doc_id text, p_records jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  student_key text; doc jsonb; record_item jsonb; source_key text; rule_key text; ref_id text;
  score_points numeric; score_limit numeric; eligible boolean;
begin
  if p_doc_id is distinct from 'academy/main' then raise exception 'invalid academy document'; end if;
  select student_id into student_key from public.user_roles where user_id = auth.uid() and role = 'student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if jsonb_typeof(coalesce(p_records, 'null'::jsonb)) is distinct from 'array' or jsonb_array_length(p_records) > 100 then
    raise exception 'scores must be an array of at most 100 records';
  end if;
  perform public.lock_student(student_key);
  select data into doc from public.academy_state where id = p_doc_id;
  if doc is null then raise exception 'academy data is not initialized'; end if;

  for record_item in select jsonb_array_elements(p_records) loop
    if jsonb_typeof(record_item) is distinct from 'object' or record_item->>'studentId' is distinct from student_key then
      raise exception 'student score ownership mismatch';
    end if;
    source_key := record_item->>'source';
    rule_key := case source_key
      when 'study' then 'study' when 'word' then 'wordQuiz' when 'grammar' then 'grammarQuiz'
      when 'exercise' then 'exercise' when 'quiz' then 'sessionQuiz' when 'levelQuiz' then 'levelQuiz'
      when 'pronunciation' then 'pronunciation' else null end;
    if rule_key is null or jsonb_typeof(record_item->'points') is distinct from 'number' then
      raise exception 'invalid score source or points';
    end if;
    score_points := (record_item->>'points')::numeric;
    if score_points < 0 or score_points <> trunc(score_points) then raise exception 'invalid score value'; end if;
    score_limit := nullif(doc->'settings'->'scoreRules'->>rule_key, '')::numeric;
    if score_limit is null or score_points > score_limit then raise exception 'score exceeds configured limit'; end if;
    ref_id := nullif(btrim(record_item->>'refId'), '');
    if ref_id is null then raise exception 'score reference is required'; end if;
    if ref_id like any (array['wordquiz-%','grammar-%','sessionquiz-%','pron-%','exam-%']) then
      raise exception 'quiz points are graded on the server (grade_quiz)';
    end if;

    eligible := case source_key
      when 'study' then exists (
        select 1 from public.student_records x
        where x.kind = 'progress' and x.student_id = student_key and 'section-' || (x.data->>'sectionId') = ref_id)
      when 'word' then exists (
        select 1 from public.student_records x
        where x.kind = 'progress' and x.student_id = student_key and x.data->>'sectionId' like 'word:%'
          and 'word-' || (x.data->>'sessionId') || '-' || lower(substring(x.data->>'sectionId' from 6)) = ref_id
      ) or exists (
        select 1 from public.student_records x
        where x.kind = 'attempts' and x.student_id = student_key and x.data->>'questionId' like 'wordquiz:%'
          and ref_id = 'wordquiz-' || (x.data->>'sessionId') || '-' || student_key)
      when 'grammar' then exists (
        select 1 from public.student_records x
        where x.kind = 'attempts' and x.student_id = student_key and (x.data->>'questionId' like 'gq:%' or x.data->>'questionId' like 'grammar:%')
          and ref_id = 'grammar-' || (x.data->>'sessionId') || '-' || student_key)
      when 'pronunciation' then exists (
        select 1 from public.student_records x
        where x.kind = 'progress' and x.student_id = student_key and x.data->>'sectionId' = 'pron:' || (x.data->>'sessionId')
          and ref_id = 'pron-' || (x.data->>'sessionId') || '-' || student_key)
      when 'exercise' then exists (
        select 1 from public.student_records x
        where x.kind = 'attempts' and x.student_id = student_key and x.data->>'questionId' like any (array['speaking:%', 'writing:%', 'listening:%'])
          and ref_id = 'practice-' || (x.data->>'questionId') || '-' || student_key)
      when 'quiz' then exists (
        select 1 from public.student_records x
        where x.kind = 'attempts' and x.student_id = student_key and x.data->>'questionId' not like all (array['exam:%', 'wordquiz:%', 'gq:%', 'grammar:%', 'speaking:%', 'writing:%', 'listening:%'])
          and ref_id = 'sessionquiz-' || (x.data->>'sessionId') || '-' || student_key)
      when 'levelQuiz' then exists (
        select 1 from public.student_records x
        where x.kind = 'attempts' and x.student_id = student_key and x.data->>'questionId' like 'exam:%'
          and ref_id = 'exam-' || split_part(x.data->>'questionId', ':', 2) || '-' || student_key)
      else false end;
    if not eligible then raise exception 'score reference is not backed by a student activity'; end if;

    if not exists (select 1 from public.student_records r where r.kind = 'scores' and r.student_id = student_key and r.data->>'refId' = ref_id) then
      perform public.add_record('scores', student_key, jsonb_build_object(
        'id', 'score-' || gen_random_uuid()::text, 'studentId', student_key, 'source', source_key,
        'points', score_points, 'refId', ref_id, 'createdAt', now()));
    end if;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.grade_quiz(p_session text, p_kind text, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  student_key text; doc jsonb; rules jsonb; rule_limit numeric; ref_id text; prefix text; source_key text;
  k text; v text; ok boolean; n_total int := 0; n_right int := 0; marks jsonb := '{}'::jsonb;
  pts numeric; first_time boolean; qid_stored text;
begin
  select student_id into student_key from public.user_roles where user_id = auth.uid() and role='student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if p_kind not in ('word','grammar','quiz','pron') then raise exception 'invalid kind'; end if;
  if p_session !~ '^[a-z0-9-]{1,40}$' then raise exception 'invalid session'; end if;
  if jsonb_typeof(coalesce(p_answers,'null'::jsonb)) is distinct from 'object' or (select count(*) from jsonb_object_keys(p_answers)) > 60 then
    raise exception 'answers must be an object of at most 60 entries';
  end if;
  perform public.lock_student(student_key); -- one submission of the same student at a time; other students never wait
  select data into doc from public.academy_state where id='academy/main';
  if doc is null then raise exception 'academy data is not initialized'; end if;
  rules := coalesce(doc->'settings'->'scoreRules','{}'::jsonb);
  ref_id := case p_kind when 'word' then 'wordquiz-' when 'grammar' then 'grammar-' when 'quiz' then 'sessionquiz-' else 'pron-' end || p_session || '-' || student_key;
  source_key := case p_kind when 'word' then 'word' when 'grammar' then 'grammar' when 'quiz' then 'quiz' else 'pronunciation' end;
  rule_limit := coalesce(nullif(rules->>(case p_kind when 'word' then 'wordQuiz' when 'grammar' then 'grammarQuiz' when 'quiz' then 'sessionQuiz' else 'pronunciation' end),'')::numeric, 25);
  prefix := case p_kind when 'word' then 'wordquiz:'||p_session||':' when 'grammar' then 'gq:'||p_session||':' else '' end;
  first_time := not exists (select 1 from public.student_records r where r.kind='scores' and r.student_id=student_key and r.data->>'refId'=ref_id);

  for k, v in select key, value #>> '{}' from jsonb_each(p_answers) loop
    select (a.ah = left(md5(lower(btrim(coalesce(v,'')))),8)) into ok
      from public.answer_key a where a.session_id=p_session and a.kind=p_kind and a.qh=left(md5(k),8);
    if ok is null then continue; end if;
    n_total := n_total + 1;
    if ok then n_right := n_right + 1; end if;
    marks := marks || jsonb_build_object(k, ok);
    if first_time then
      qid_stored := prefix || k;
      delete from public.student_records r where r.kind='attempts' and r.student_id=student_key and r.data->>'questionId'=qid_stored;
      perform public.add_record('attempts', student_key, jsonb_build_object('id','srv-'||gen_random_uuid()::text,'studentId',student_key,'sessionId',p_session,
          'questionId',qid_stored,'answer',left(coalesce(v,''),300),'autoScore',case when ok then 1 else 0 end,'maxScore',1,
          'status',case when ok then 'approved' else 'rejected' end,'srv',true,'reviewedBy',null,'reviewedAt',null,'createdAt',to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
    end if;
  end loop;
  if n_total = 0 then raise exception 'no gradable answers'; end if;
  if n_total < least(5, (select count(*) from public.answer_key where session_id=p_session and kind=p_kind)) then
    raise exception 'too few answers';
  end if;
  pts := round(n_right::numeric / n_total * rule_limit);
  if first_time then
    perform public.add_record('scores', student_key, jsonb_build_object('id','score-'||gen_random_uuid()::text,'studentId',student_key,
      'source',source_key,'points',pts,'refId',ref_id,'createdAt',now(),'srv',true));
  end if;
  return jsonb_build_object('score',n_right,'max',n_total,'points',case when first_time then pts else 0 end,'firstTime',first_time,'marks',marks);
end;
$function$;

CREATE OR REPLACE FUNCTION public.grade_level_exam(p_level text, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  student_key text; doc jsonb; me jsonb; ref_id text; n_total int; n_right int; n_given int; marks jsonb; rows jsonb; pts numeric; first_time boolean;
begin
  select student_id into student_key from public.user_roles where user_id = auth.uid() and role = 'student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if p_level is null or p_level !~ '^l[0-9]{1,3}$' then raise exception 'invalid level'; end if;
  if jsonb_typeof(coalesce(p_answers, 'null'::jsonb)) is distinct from 'object' then raise exception 'invalid answers'; end if;
  select count(*) into n_total from public.answer_key where session_id = p_level and kind = 'exam';
  if n_total = 0 then raise exception 'no assessment for this level'; end if;
  if (select count(*) from jsonb_object_keys(p_answers)) > n_total then raise exception 'too many answers'; end if;

  perform public.lock_student(student_key);
  select data into doc from public.academy_state where id = 'academy/main';
  if doc is null then raise exception 'academy data is not initialized'; end if;
  select u into me from jsonb_array_elements(coalesce(doc->'users', '[]'::jsonb)) u where u->>'id' = student_key;
  if me is null then raise exception 'student account not found'; end if;

  if not coalesce(jsonb_typeof(me->'examOpenLevelIds') = 'array' and me->'examOpenLevelIds' ? p_level, false) and exists (
    select 1 from (select distinct session_id sid from public.answer_key where kind = 'quiz' and session_id like p_level || '-s%') s
    where not exists (select 1 from public.student_records a
                      where a.kind = 'attempts' and a.student_id = student_key and a.data->>'questionId' like 'wordquiz:' || s.sid || ':%')
       or not exists (select 1 from public.student_records a
                      where a.kind = 'attempts' and a.student_id = student_key and (a.data->>'questionId' like 'gq:' || s.sid || ':%' or a.data->>'questionId' like 'grammar:' || s.sid || ':%'))
       or not exists (select 1 from public.student_records a
                      where a.kind = 'attempts' and a.student_id = student_key and a.data->>'sessionId' = s.sid and a.data->>'questionId' not like '%:%')
  ) then raise exception 'level sessions are not finished'; end if;

  select count(*), count(*) filter (where g.ok), coalesce(jsonb_object_agg(g.k, g.ok), '{}'::jsonb),
         coalesce(jsonb_agg(jsonb_build_object('id', 'srv-' || gen_random_uuid()::text, 'studentId', student_key, 'sessionId', '',
           'questionId', 'exam:' || p_level || ':' || g.k, 'answer', left(g.v, 300), 'autoScore', case when g.ok then 1 else 0 end, 'maxScore', 1,
           'status', case when g.ok then 'approved' else 'rejected' end, 'srv', true, 'reviewedBy', null, 'reviewedAt', null,
           'createdAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))), '[]'::jsonb)
    into n_given, n_right, marks, rows
  from (select e.key k, e.value v, a.ah = left(md5(lower(btrim(e.value))), 8) ok
        from jsonb_each_text(p_answers) e
        join public.answer_key a on a.session_id = p_level and a.kind = 'exam' and a.qh = left(md5(e.key), 8)
        where btrim(coalesce(e.value, '')) <> '') g;
  if n_given <> n_total then raise exception 'answer every question first'; end if;

  ref_id := 'exam-' || p_level || '-' || student_key;
  first_time := not exists (select 1 from public.student_records r where r.kind = 'scores' and r.student_id = student_key and r.data->>'refId' = ref_id);
  pts := round(n_right::numeric / n_total * coalesce(nullif(doc->'settings'->'scoreRules'->>'levelQuiz', '')::numeric, 50));
  if first_time then
    delete from public.student_records r where r.kind = 'attempts' and r.student_id = student_key and r.data->>'questionId' like 'exam:' || p_level || ':%';
    perform public.add_record('attempts', student_key, e.x) from (select x from jsonb_array_elements(rows) with ordinality q(x, o) order by o) e;
    perform public.add_record('scores', student_key, jsonb_build_object('id', 'score-' || gen_random_uuid()::text,
      'studentId', student_key, 'source', 'levelQuiz', 'points', pts, 'refId', ref_id, 'createdAt', now(), 'srv', true));
  end if;
  return jsonb_build_object('score', n_right, 'max', n_total, 'points', case when first_time then pts else 0 end, 'firstTime', first_time, 'marks', marks);
end;
$function$;

CREATE OR REPLACE FUNCTION public.signup_student(p_name text, p_email text, p_uid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare d jsonb; first_id text; newuser jsonb; existing jsonb; v_email text;
begin
  if auth.uid() is null or auth.uid() is distinct from p_uid then raise exception 'not authorized'; end if;
  select lower(email) into v_email from auth.users where id = p_uid and email_confirmed_at is not null;
  if v_email is null then raise exception 'email not confirmed'; end if;
  select data into d from public.academy_state where id='academy/main' for update; -- it rewrites the document: nobody else may write it in between
  select u.value into existing from jsonb_array_elements(coalesce(d->'users','[]'::jsonb)) u(value)
    where lower(coalesce(u.value->>'email',''))=v_email limit 1;
  if existing is not null then
    if coalesce(existing->>'role','student') = 'admin' then
      raise exception 'this email is reserved for the administration';
    end if;
    insert into public.user_roles(user_id,role,student_id,active)
    values (p_uid,'student',existing->>'id',coalesce((existing->>'active')::boolean,true))
    on conflict (user_id) do update set student_id=excluded.student_id, active=excluded.active
    where public.user_roles.role='student';
    return;
  end if;
  if exists (select 1 from jsonb_array_elements(coalesce(d->'users','[]'::jsonb)) u where u->>'id'='auth-'||p_uid::text) then
    insert into public.user_roles(user_id,role,student_id) values (p_uid,'student','auth-'||p_uid::text) on conflict (user_id) do nothing;
    return;
  end if;
  select x->>'id' into first_id from jsonb_array_elements(coalesce(d->'levels','[]'::jsonb)) x order by (x->>'order')::int limit 1;
  first_id := coalesce(first_id,'l1');
  newuser := jsonb_build_object('id','auth-'||p_uid::text,'name',coalesce(nullif(left(btrim(p_name),80),''),'Student'),'email',v_email,'role','student','active',true,'subscribed',false,'plan','starter','levelId',first_id,'maxLevelId',first_id,'createdAt',now());
  d := jsonb_set(d,'{users}',(coalesce(d->'users','[]'::jsonb) || jsonb_build_array(newuser)));
  update public.academy_state set data=d, updated_at=now() where id='academy/main';
  insert into public.user_roles(user_id,role,student_id) values (p_uid,'student',newuser->>'id') on conflict (user_id) do nothing;
end;
$function$;

CREATE OR REPLACE FUNCTION public.load_session_state(p_doc_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  doc jsonb;
  student_key text;
  profile jsonb;
  admin_access boolean;
  scope record;
begin
  if p_doc_id is distinct from 'academy/main' then
    raise exception 'invalid academy document';
  end if;
  select data into doc from public.academy_state where id = p_doc_id;
  if doc is null then raise exception 'academy data is not initialized'; end if;

  select (role = 'admin') into admin_access
  from public.user_roles
  where user_id = auth.uid() and active;
  if coalesce(admin_access, false) then return doc || public.all_student_records(); end if;

  select student_id into student_key
  from public.user_roles
  where user_id = auth.uid() and role = 'student' and active;
  if student_key is null then raise exception 'not authorized'; end if;

  select u.value into profile
  from jsonb_array_elements(coalesce(doc->'users', '[]'::jsonb)) as u(value)
  where u.value->>'id' = student_key
    and coalesce((u.value->>'active')::boolean, false);
  if profile is null then raise exception 'student account disabled'; end if;

  select * into scope from public.lesson_scope();

  return jsonb_build_object(
    'users', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', u.value->>'id',
        'name', u.value->>'name',
        'phone', case when u.value->>'id' = student_key then coalesce(u.value->>'phone', '') else null end,
        'email', case when u.value->>'id' = student_key then coalesce(u.value->>'email', '') else '' end,
        'role', u.value->>'role',
        'active', u.value->'active',
        'levelId', u.value->>'levelId',
        'maxLevelId', u.value->>'maxLevelId',
        'currentLevelId', case when u.value->>'id' = student_key then u.value->>'currentLevelId' else null end,
        'gender', case when u.value->>'id' = student_key then u.value->>'gender' else null end,
        'extraLevelIds', case when u.value->>'id' = student_key then u.value->'extraLevelIds' else null end,
        'pastLevelIds', case when u.value->>'id' = student_key then u.value->'pastLevelIds' else null end,
        'examOpenLevelIds', case when u.value->>'id' = student_key then u.value->'examOpenLevelIds' else null end,
        'plan', u.value->>'plan',
        'subscribed', case when u.value->>'subscriptionEnd' ~ '^\d{4}-\d{2}-\d{2}$'
                             and (u.value->>'subscriptionEnd')::date < (now() at time zone 'Africa/Cairo')::date
                        then to_jsonb(false) else u.value->'subscribed' end,
        'subscriptionEnd', case when u.value->>'id' = student_key then u.value->'subscriptionEnd' else null end,
        'createdAt', u.value->>'createdAt', 'avatar', u.value->'avatar'
      ))
      from jsonb_array_elements(coalesce(doc->'users', '[]'::jsonb)) as u(value)
      where u.value->>'role' = 'student'
        and coalesce((u.value->>'active')::boolean, false)
    ), '[]'::jsonb),
    'levels', coalesce((
      select jsonb_agg(l.value)
      from jsonb_array_elements(coalesce(doc->'levels', '[]'::jsonb)) as l(value)
      where coalesce((l.value->>'active')::boolean, false)
    ), '[]'::jsonb),
    'sessions', coalesce((
      -- names only: the texts come from load_lessons, for the lessons he may open
      select jsonb_agg((s.value - 'pdfUrl' - 'driveUrl' - 'videoUrl') || jsonb_build_object('sections', coalesce((
          select jsonb_agg(jsonb_build_object('id', x->>'id', 'title', x->>'title', 'body', ''))
          from jsonb_array_elements(case when jsonb_typeof(s.value->'sections') = 'array' then s.value->'sections' else '[]'::jsonb end) x), '[]'::jsonb))
        || case when s.value ? 'pdfUrl' and scope.subscribed and s.value->>'levelId' = any(scope.levels) then jsonb_build_object('pdfUrl', s.value->'pdfUrl') else '{}'::jsonb end)
      from jsonb_array_elements(coalesce(doc->'sessions', '[]'::jsonb)) as s(value)
      where exists (
        select 1 from jsonb_array_elements(coalesce(doc->'levels', '[]'::jsonb)) as l(value)
        where l.value->>'id' = s.value->>'levelId'
          and coalesce((l.value->>'active')::boolean, false)
      )
    ), '[]'::jsonb),
    'questions', coalesce((
      select jsonb_agg(q.value)
      from jsonb_array_elements(coalesce(doc->'questions', '[]'::jsonb)) as q(value)
      -- the questions the admin wrote or hid himself, in the lessons he may open (the others come with the lessons)
      where coalesce((q.value->>'admin')::boolean, false) and public.session_in_scope(scope.subscribed, scope.levels, q.value->>'sessionId', doc)
    ), '[]'::jsonb),
    -- the taught words come with the lessons; here only the ones the admin added, edited or hid
    'dictionary', coalesce((select jsonb_agg(w.value) from jsonb_array_elements(coalesce(doc->'dictionary', '[]'::jsonb)) as w(value) where coalesce((w.value->>'admin')::boolean, false)), '[]'::jsonb),
    'grammarNotes', coalesce((select jsonb_agg(g.value) from jsonb_array_elements(coalesce(doc->'grammarNotes', '[]'::jsonb)) as g(value)
      where g.value->>'kind' = 'topic' and public.session_in_scope(scope.subscribed, scope.levels, g.value->>'sessionId', doc)), '[]'::jsonb),
    'attempts', public.records_of('attempts', student_key),
    'progress', public.records_of('progress', student_key),
    'taskCompletions', public.records_of('taskCompletions', student_key),
    'savedWords', public.records_of('savedWords', student_key),
    'tasks', coalesce((
      select jsonb_agg(t.value) from jsonb_array_elements(coalesce(doc->'tasks', '[]'::jsonb)) as t(value)
      where coalesce((t.value->>'active')::boolean, false)
        and (t.value->>'targetType' = 'all'
          or (t.value->>'targetType' = 'student' and t.value->>'targetId' = student_key)
          or (t.value->>'targetType' = 'level' and t.value->>'targetId' = profile->>'levelId'))
    ), '[]'::jsonb),
    'notifications', coalesce((
      select jsonb_agg(jsonb_set(n.value, '{read}', to_jsonb(exists (
        select 1 from public.student_records r
        where r.kind = 'notificationReads' and r.student_id = student_key
          and r.data->>'notificationId' = n.value->>'id'
          and coalesce((r.data->>'read')::boolean, false)
      )), true))
      from jsonb_array_elements(coalesce(doc->'notifications', '[]'::jsonb)) as n(value)
      where n.value->>'targetId' in ('all', student_key, profile->>'levelId')
    ), '[]'::jsonb),
    'notificationReads', public.records_of('notificationReads', student_key),
    'scores', public.records_of('scores', null), 'testimonials', coalesce(doc->'testimonials', '[]'::jsonb), 'listenClips', coalesce((
      -- not subscribed: only the first clip of every level is complete
      select jsonb_agg(case when scope.subscribed or c.n = 1 then c.value else c.value || '{"lines": []}'::jsonb end order by c.o)
      from (select v.value, v.o, row_number() over (partition by v.value->>'levelId' order by v.value->>'createdAt', v.o) n
            from jsonb_array_elements(coalesce(doc->'listenClips', '[]'::jsonb)) with ordinality v(value, o)) c), '[]'::jsonb),
    'certificates', coalesce((
      select jsonb_agg(c.value) from jsonb_array_elements(coalesce(doc->'certificates', '[]'::jsonb)) as c(value)
      where c.value->>'studentId' = student_key
    ), '[]'::jsonb),
    'logs', '[]'::jsonb,
    'settings', coalesce(doc->'settings', '{}'::jsonb)
  );
end;
$function$;
