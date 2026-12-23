-- SWITCH to server-side grading. Apply AFTER 20261224_answer_key.sql (data) and 20261224_grade_quiz.sql, together with the new client.
-- 1) quiz attempts are written only by grade_quiz(); the browser can no longer create/alter graded attempts or grant their points.
create or replace function public.is_graded_attempt(item jsonb) returns boolean
language sql stable set search_path to 'pg_catalog','public' as $$
  select coalesce((item->>'srv')::boolean, false)
      or exists (select 1 from public.answer_key a
                 where a.session_id = item->>'sessionId'
                   and a.qh = left(md5(regexp_replace(coalesce(item->>'questionId',''), '^(wordquiz|gq):[^:]*:', '')), 8));
$$;
revoke all on function public.is_graded_attempt(jsonb) from public, anon, authenticated;

create or replace function public.save_student_state(p_doc_id text, p_data jsonb)
returns void language plpgsql security definer set search_path to 'pg_catalog','public' as $function$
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
        if public.is_graded_attempt(item) then continue; end if;   -- graded on the server: never taken from the browser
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
       or (data_key = 'attempts' and public.is_graded_attempt(x.value));   -- keep this student's server-graded attempts untouched
    doc := jsonb_set(doc, array[data_key], retained || normalized, true);
  end loop;
  update public.academy_state set data = doc, updated_at = now() where id = p_doc_id;
end;
$function$;

create or replace function public.upsert_student_record(p_key text, p_record jsonb)
returns void language plpgsql security definer set search_path to 'pg_catalog','public' as $function$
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
    if public.is_graded_attempt(item) then return; end if;   -- graded on the server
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
end; $function$;

-- 2) save_student_scores: same eligibility rules as before (see 20261223 fixes) + quiz refs are refused (granted only by grade_quiz).
create or replace function public.save_student_scores(p_doc_id text, p_records jsonb)
returns void language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$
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
    if ref_id like any (array['wordquiz-%','grammar-%','sessionquiz-%','pron-%']) then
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
