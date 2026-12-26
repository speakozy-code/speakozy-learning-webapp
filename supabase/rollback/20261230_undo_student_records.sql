-- Undo of 20261230_student_records.sql: puts every record (also the ones added since) back into the document and restores the functions as they were.
begin;
lock table public.academy_state in access exclusive mode;
update public.academy_state set data = data || public.all_student_records(), updated_at = now() where id = 'academy/main';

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
  update public.academy_state set data = p_data, updated_at = now() where id = p_doc_id;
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
  return result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_student_record(p_key text, p_id text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare student_key text; doc jsonb; rows jsonb;
begin
  if p_key not in ('progress','attempts','taskCompletions','savedWords','notificationReads') then raise exception 'unsupported collection'; end if;
  select student_id into student_key from public.user_roles where user_id=auth.uid() and role='student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  select data into doc from public.academy_state where id='academy/main' for update;
  rows := coalesce(doc->p_key,'[]'::jsonb);
  select coalesce(jsonb_agg(x.value),'[]'::jsonb) into rows from jsonb_array_elements(rows) x(value) where not (x.value->>'id' = p_id and x.value->>'studentId' = student_key);
  update public.academy_state set data=jsonb_set(doc,array[p_key],rows,true), updated_at=now() where id='academy/main';
end;
$function$;

CREATE OR REPLACE FUNCTION public.upsert_student_record(p_key text, p_record jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare student_key text; doc jsonb; rows jsonb; item jsonb;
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
  student_key text; data_key text; doc jsonb; incoming jsonb; current_rows jsonb; retained jsonb; normalized jsonb; item jsonb;
begin
  if p_doc_id is distinct from 'academy/main' or jsonb_typeof(p_data) is distinct from 'object' then raise exception 'invalid student data'; end if;
  select student_id into student_key from public.user_roles where user_id = auth.uid() and role = 'student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if exists (select 1 from jsonb_object_keys(p_data) as k(value)
             where k.value not in ('progress','attempts','taskCompletions','savedWords','notificationReads')) then raise exception 'unsupported student data'; end if;
  select data into doc from public.academy_state where id = p_doc_id for update;
  if doc is null then raise exception 'academy data is not initialized'; end if;
  for data_key in select jsonb_object_keys(p_data) loop
    incoming := p_data->data_key;
    if jsonb_typeof(incoming) is distinct from 'array' or jsonb_array_length(incoming) > 2000 then raise exception 'invalid student data array'; end if;
    current_rows := coalesce(doc->data_key, '[]'::jsonb);
    if jsonb_typeof(current_rows) is distinct from 'array' then raise exception 'invalid existing student data'; end if;
    normalized := '[]'::jsonb;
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
      normalized := normalized || jsonb_build_array(item);
    end loop;
    select coalesce(jsonb_agg(x.value), '[]'::jsonb) into retained
    from jsonb_array_elements(current_rows) as x(value)
    where x.value->>'studentId' is distinct from student_key
       or (data_key = 'attempts' and public.is_graded_attempt(x.value));
    doc := jsonb_set(doc, array[data_key], retained || normalized, true);
  end loop;
  update public.academy_state set data = doc, updated_at = now() where id = p_doc_id;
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
  score_points numeric; score_limit numeric; eligible boolean; scores jsonb;
begin
  if p_doc_id is distinct from 'academy/main' then raise exception 'invalid academy document'; end if;
  select student_id into student_key from public.user_roles where user_id = auth.uid() and role = 'student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if jsonb_typeof(coalesce(p_records, 'null'::jsonb)) is distinct from 'array' or jsonb_array_length(p_records) > 100 then
    raise exception 'scores must be an array of at most 100 records';
  end if;
  select data into doc from public.academy_state where id = p_doc_id for update;
  if doc is null then raise exception 'academy data is not initialized'; end if;
  scores := coalesce(doc->'scores', '[]'::jsonb);
  if jsonb_typeof(scores) is distinct from 'array' then raise exception 'invalid score store'; end if;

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
        select 1 from jsonb_array_elements(coalesce(doc->'progress', '[]'::jsonb)) x
        where x->>'studentId' = student_key and 'section-' || (x->>'sectionId') = ref_id)
      when 'word' then exists (
        select 1 from jsonb_array_elements(coalesce(doc->'progress', '[]'::jsonb)) x
        where x->>'studentId' = student_key and x->>'sectionId' like 'word:%'
          and 'word-' || (x->>'sessionId') || '-' || lower(substring(x->>'sectionId' from 6)) = ref_id
      ) or exists (
        select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) x
        where x->>'studentId' = student_key and x->>'questionId' like 'wordquiz:%'
          and ref_id = 'wordquiz-' || (x->>'sessionId') || '-' || student_key)
      when 'grammar' then exists (
        select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) x
        where x->>'studentId' = student_key and (x->>'questionId' like 'gq:%' or x->>'questionId' like 'grammar:%')
          and ref_id = 'grammar-' || (x->>'sessionId') || '-' || student_key)
      when 'pronunciation' then exists (
        select 1 from jsonb_array_elements(coalesce(doc->'progress', '[]'::jsonb)) x
        where x->>'studentId' = student_key and x->>'sectionId' = 'pron:' || (x->>'sessionId')
          and ref_id = 'pron-' || (x->>'sessionId') || '-' || student_key)
      when 'exercise' then exists (
        select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) x
        where x->>'studentId' = student_key
          and x->>'questionId' like any (array['speaking:%', 'writing:%', 'listening:%'])
          and ref_id = 'practice-' || (x->>'questionId') || '-' || student_key)
      when 'quiz' then exists (
        select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) x
        where x->>'studentId' = student_key
          and x->>'questionId' not like all (array['exam:%', 'wordquiz:%', 'gq:%', 'grammar:%', 'speaking:%', 'writing:%', 'listening:%'])
          and ref_id = 'sessionquiz-' || (x->>'sessionId') || '-' || student_key)
      when 'levelQuiz' then exists (
        select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) x
        where x->>'studentId' = student_key and x->>'questionId' like 'exam:%'
          and ref_id = 'exam-' || split_part(x->>'questionId', ':', 2) || '-' || student_key)
      else false end;
    if not eligible then raise exception 'score reference is not backed by a student activity'; end if;

    if not exists (select 1 from jsonb_array_elements(scores) existing
                   where existing->>'studentId' = student_key and existing->>'refId' = ref_id) then
      scores := scores || jsonb_build_array(jsonb_build_object(
        'id', 'score-' || gen_random_uuid()::text, 'studentId', student_key, 'source', source_key,
        'points', score_points, 'refId', ref_id, 'createdAt', now()));
    end if;
  end loop;
  update public.academy_state set data = jsonb_set(doc, '{scores}', scores, true), updated_at = now() where id = p_doc_id;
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
  attempts jsonb; scores jsonb; pts numeric; first_time boolean; qid_stored text;
begin
  select student_id into student_key from public.user_roles where user_id = auth.uid() and role='student' and active;
  if student_key is null then raise exception 'not authorized'; end if;
  if p_kind not in ('word','grammar','quiz','pron') then raise exception 'invalid kind'; end if;
  if p_session !~ '^[a-z0-9-]{1,40}$' then raise exception 'invalid session'; end if;
  if jsonb_typeof(coalesce(p_answers,'null'::jsonb)) is distinct from 'object' or (select count(*) from jsonb_object_keys(p_answers)) > 60 then
    raise exception 'answers must be an object of at most 60 entries';
  end if;
  select data into doc from public.academy_state where id='academy/main' for update;
  if doc is null then raise exception 'academy data is not initialized'; end if;
  rules := coalesce(doc->'settings'->'scoreRules','{}'::jsonb);
  ref_id := case p_kind when 'word' then 'wordquiz-' when 'grammar' then 'grammar-' when 'quiz' then 'sessionquiz-' else 'pron-' end || p_session || '-' || student_key;
  source_key := case p_kind when 'word' then 'word' when 'grammar' then 'grammar' when 'quiz' then 'quiz' else 'pronunciation' end;
  rule_limit := coalesce(nullif(rules->>(case p_kind when 'word' then 'wordQuiz' when 'grammar' then 'grammarQuiz' when 'quiz' then 'sessionQuiz' else 'pronunciation' end),'')::numeric, 25);
  prefix := case p_kind when 'word' then 'wordquiz:'||p_session||':' when 'grammar' then 'gq:'||p_session||':' else '' end;
  attempts := coalesce(doc->'attempts','[]'::jsonb);
  scores := coalesce(doc->'scores','[]'::jsonb);
  first_time := not exists (select 1 from jsonb_array_elements(scores) s where s->>'studentId'=student_key and s->>'refId'=ref_id);

  for k, v in select key, value #>> '{}' from jsonb_each(p_answers) loop
    select (a.ah = left(md5(lower(btrim(coalesce(v,'')))),8)) into ok
      from public.answer_key a where a.session_id=p_session and a.kind=p_kind and a.qh=left(md5(k),8);
    if ok is null then continue; end if;
    n_total := n_total + 1;
    if ok then n_right := n_right + 1; end if;
    marks := marks || jsonb_build_object(k, ok);
    if first_time then
      qid_stored := prefix || k;
      attempts := (select coalesce(jsonb_agg(x),'[]'::jsonb) from jsonb_array_elements(attempts) x
                   where not (x->>'studentId'=student_key and x->>'questionId'=qid_stored)) ||
        jsonb_build_array(jsonb_build_object('id','srv-'||gen_random_uuid()::text,'studentId',student_key,'sessionId',p_session,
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
    scores := scores || jsonb_build_array(jsonb_build_object('id','score-'||gen_random_uuid()::text,'studentId',student_key,
      'source',source_key,'points',pts,'refId',ref_id,'createdAt',now(),'srv',true));
    update public.academy_state set data = jsonb_set(jsonb_set(doc,'{attempts}',attempts,true),'{scores}',scores,true), updated_at=now() where id='academy/main';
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

  select data into doc from public.academy_state where id = 'academy/main' for update;
  if doc is null then raise exception 'academy data is not initialized'; end if;
  select u into me from jsonb_array_elements(coalesce(doc->'users', '[]'::jsonb)) u where u->>'id' = student_key;
  if me is null then raise exception 'student account not found'; end if;

  if not coalesce(jsonb_typeof(me->'examOpenLevelIds') = 'array' and me->'examOpenLevelIds' ? p_level, false) and exists (
    select 1 from (select distinct session_id sid from public.answer_key where kind = 'quiz' and session_id like p_level || '-s%') s
    where not exists (select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) a
                      where a->>'studentId' = student_key and a->>'questionId' like 'wordquiz:' || s.sid || ':%')
       or not exists (select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) a
                      where a->>'studentId' = student_key and (a->>'questionId' like 'gq:' || s.sid || ':%' or a->>'questionId' like 'grammar:' || s.sid || ':%'))
       or not exists (select 1 from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) a
                      where a->>'studentId' = student_key and a->>'sessionId' = s.sid and a->>'questionId' not like '%:%')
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
  first_time := not exists (select 1 from jsonb_array_elements(coalesce(doc->'scores', '[]'::jsonb)) s where s->>'studentId' = student_key and s->>'refId' = ref_id);
  pts := round(n_right::numeric / n_total * coalesce(nullif(doc->'settings'->'scoreRules'->>'levelQuiz', '')::numeric, 50));
  if first_time then
    rows := coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) x
                      where not (x->>'studentId' = student_key and x->>'questionId' like 'exam:' || p_level || ':%')), '[]'::jsonb) || rows;
    doc := jsonb_set(doc, '{attempts}', rows, true);
    doc := jsonb_set(doc, '{scores}', coalesce(doc->'scores', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('id', 'score-' || gen_random_uuid()::text,
      'studentId', student_key, 'source', 'levelQuiz', 'points', pts, 'refId', ref_id, 'createdAt', now(), 'srv', true)), true);
    update public.academy_state set data = doc, updated_at = now() where id = 'academy/main';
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
  select data into d from public.academy_state where id='academy/main';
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
begin
  if p_doc_id is distinct from 'academy/main' then
    raise exception 'invalid academy document';
  end if;
  select data into doc from public.academy_state where id = p_doc_id;
  if doc is null then raise exception 'academy data is not initialized'; end if;

  select (role = 'admin') into admin_access
  from public.user_roles
  where user_id = auth.uid() and active;
  if coalesce(admin_access, false) then return doc; end if;

  select student_id into student_key
  from public.user_roles
  where user_id = auth.uid() and role = 'student' and active;
  if student_key is null then raise exception 'not authorized'; end if;

  select u.value into profile
  from jsonb_array_elements(coalesce(doc->'users', '[]'::jsonb)) as u(value)
  where u.value->>'id' = student_key
    and coalesce((u.value->>'active')::boolean, false);
  if profile is null then raise exception 'student account disabled'; end if;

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
      select jsonb_agg(s.value)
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
      where exists (
        select 1 from jsonb_array_elements(coalesce(doc->'levels', '[]'::jsonb)) as l(value)
        where l.value->>'id' = q.value->>'levelId'
          and coalesce((l.value->>'active')::boolean, false)
      )
    ), '[]'::jsonb),
    'dictionary', coalesce(doc->'dictionary', '[]'::jsonb),
    'grammarNotes', coalesce(doc->'grammarNotes', '[]'::jsonb),
    'attempts', coalesce((
      select jsonb_agg(x.value) from jsonb_array_elements(coalesce(doc->'attempts', '[]'::jsonb)) as x(value)
      where x.value->>'studentId' = student_key
    ), '[]'::jsonb),
    'progress', coalesce((
      select jsonb_agg(x.value) from jsonb_array_elements(coalesce(doc->'progress', '[]'::jsonb)) as x(value)
      where x.value->>'studentId' = student_key
    ), '[]'::jsonb),
    'taskCompletions', coalesce((
      select jsonb_agg(x.value) from jsonb_array_elements(coalesce(doc->'taskCompletions', '[]'::jsonb)) as x(value)
      where x.value->>'studentId' = student_key
    ), '[]'::jsonb),
    'savedWords', coalesce((
      select jsonb_agg(x.value) from jsonb_array_elements(coalesce(doc->'savedWords', '[]'::jsonb)) as x(value)
      where x.value->>'studentId' = student_key
    ), '[]'::jsonb),
    'tasks', coalesce((
      select jsonb_agg(t.value) from jsonb_array_elements(coalesce(doc->'tasks', '[]'::jsonb)) as t(value)
      where coalesce((t.value->>'active')::boolean, false)
        and (t.value->>'targetType' = 'all'
          or (t.value->>'targetType' = 'student' and t.value->>'targetId' = student_key)
          or (t.value->>'targetType' = 'level' and t.value->>'targetId' = profile->>'levelId'))
    ), '[]'::jsonb),
    'notifications', coalesce((
      select jsonb_agg(jsonb_set(n.value, '{read}', to_jsonb(exists (
        select 1 from jsonb_array_elements(coalesce(doc->'notificationReads', '[]'::jsonb)) as r(value)
        where r.value->>'studentId' = student_key
          and r.value->>'notificationId' = n.value->>'id'
          and coalesce((r.value->>'read')::boolean, false)
      )), true))
      from jsonb_array_elements(coalesce(doc->'notifications', '[]'::jsonb)) as n(value)
      where n.value->>'targetId' in ('all', student_key, profile->>'levelId')
    ), '[]'::jsonb),
    'notificationReads', coalesce((
      select jsonb_agg(r.value) from jsonb_array_elements(coalesce(doc->'notificationReads', '[]'::jsonb)) as r(value)
      where r.value->>'studentId' = student_key
    ), '[]'::jsonb),
    'scores', coalesce(doc->'scores', '[]'::jsonb), 'testimonials', coalesce(doc->'testimonials', '[]'::jsonb), 'listenClips', coalesce(doc->'listenClips', '[]'::jsonb),
    'certificates', coalesce((
      select jsonb_agg(c.value) from jsonb_array_elements(coalesce(doc->'certificates', '[]'::jsonb)) as c(value)
      where c.value->>'studentId' = student_key
    ), '[]'::jsonb),
    'logs', '[]'::jsonb,
    'settings', coalesce(doc->'settings', '{}'::jsonb)
  );
end;
$function$;

create or replace function public.exam_levels_taken(p_student text)
returns text[] language sql stable security definer set search_path to 'pg_catalog', 'public' as $function$
  select coalesce(array_agg(distinct split_part(x->>'questionId', ':', 2)), '{}')
  from public.academy_state a, jsonb_array_elements(coalesce(a.data->'attempts', '[]'::jsonb)) x
  where a.id = 'academy/main' and x->>'studentId' = p_student and x->>'questionId' like 'exam:%';
$function$;

drop function if exists public.add_record(text, text, jsonb), public.session_in_scope(boolean, text[], text, jsonb), public.lock_student(text), public.is_record_kind(text), public.all_student_records(), public.records_of(text, text), public.record_kinds();
alter table public.student_records rename to student_records_undone; -- kept, not dropped
commit;
