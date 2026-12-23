-- Server-side quiz grading. The browser sends only its answers; the answer key (hashed) lives in public.answer_key.
-- p_kind: word | grammar | quiz | pron.  p_answers: {"<questionId>": "<answer>"}.
create or replace function public.grade_quiz(p_session text, p_kind text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog','public' as $function$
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
    if ok is null then continue; end if;   -- unknown question (e.g. teacher-added): ignored, no points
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
revoke all on function public.grade_quiz(text,text,jsonb) from public, anon;
grant execute on function public.grade_quiz(text,text,jsonb) to authenticated;
