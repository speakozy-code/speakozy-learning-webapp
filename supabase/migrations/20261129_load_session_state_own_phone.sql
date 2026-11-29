-- The student view of load_session_state hid every user's phone, so a student's own phone
-- never reached the app and the "كمّل بياناتك" gate kept coming back. Return the phone for
-- the student's OWN record only (other students' phones stay hidden). Idempotent.
do $m$
declare d text;
begin
  d := pg_get_functiondef('public.load_session_state(text)'::regprocedure);
  if position('''phone''' in d) > 0 then return; end if;
  d := replace(d,
    E'''name'', u.value->>''name'',',
    E'''name'', u.value->>''name'',\n        ''phone'', case when u.value->>''id'' = student_key then coalesce(u.value->>''phone'', '''') else null end,');
  if position('''phone''' in d) = 0 then raise exception 'patch did not apply'; end if;
  execute d;
end $m$;
