-- App round 2: gender + extra / past levels.
-- 1) save_my_profile: students may set their gender; they can no longer choose their own level (the admin does).
-- 2) load_session_state: a student also receives his own gender, extraLevelIds and pastLevelIds.
-- No data is changed or deleted. Safe to run before the new app version is published.

do $mig$
declare src text; out text;
begin
  -- save_my_profile -----------------------------------------------------------
  src := pg_get_functiondef('public.save_my_profile(jsonb)'::regprocedure);
  out := replace(src, $a$('avatar','name','phone','currentLevelId')$a$, $a$('avatar','name','phone','gender')$a$);
  if out = src then raise exception 'save_my_profile: field list not found'; end if;
  src := out;
  out := replace(src, $a$  select data into doc from public.academy_state where id='academy/main' for update;$a$,
    $a$  if p_updates ? 'gender' and coalesce(p_updates->>'gender','') not in ('male','female') then raise exception 'invalid gender'; end if;
  select data into doc from public.academy_state where id='academy/main' for update;$a$);
  if out = src then raise exception 'save_my_profile: insertion point not found'; end if;
  execute out;

  -- load_session_state --------------------------------------------------------
  src := pg_get_functiondef('public.load_session_state(text)'::regprocedure);
  out := replace(src, $a$        'plan', u.value->>'plan',$a$,
    $a$        'gender', case when u.value->>'id' = student_key then u.value->>'gender' else null end,
        'extraLevelIds', case when u.value->>'id' = student_key then u.value->'extraLevelIds' else null end,
        'pastLevelIds', case when u.value->>'id' = student_key then u.value->'pastLevelIds' else null end,
        'plan', u.value->>'plan',$a$);
  if out = src then raise exception 'load_session_state: insertion point not found'; end if;
  execute out;
end
$mig$;
