-- Lesson score = 100: words 25 + grammar 25 + pronunciation 25 + lesson quiz 25. NOT applied automatically.
-- 1) Score limits in settings (only these four keys are touched).
update public.academy_state
   set data = jsonb_set(data, '{settings,scoreRules}',
       coalesce(data->'settings'->'scoreRules','{}'::jsonb) || '{"wordQuiz":25,"grammarQuiz":25,"sessionQuiz":25,"pronunciation":25}'::jsonb, true),
       updated_at = now()
 where id = 'academy/main';

-- 2) save_student_scores: grants were being rejected because the references the app sends did not match what the
--    function checked (lesson quiz, grammar quiz), and a new "pronunciation" source is added (backed by a progress row).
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
