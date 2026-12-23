-- Security hardening (2026-12-23). NOT applied automatically: review, then run once in the Supabase SQL editor.
-- 1) signup_student trusted the client-supplied p_uid / p_email, so anyone could bind their own account to
--    another student's profile by passing that student's email. It now only works for the signed-in user
--    themself (auth.uid() = p_uid) and takes the email from the verified auth record, not from the caller.
create or replace function public.signup_student(p_name text, p_email text, p_uid uuid)
returns void language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$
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
end; $function$;

-- 2) Signed-out visitors must not be able to call any of these (they already fail inside, this is defence in depth).
revoke execute on function public.signup_student(text,text,uuid), public.delete_student_record(text,text),
  public.load_academy_state(text), public.load_session_state(text), public.my_role(), public.my_student_key(),
  public.save_my_profile(jsonb), public.upsert_student_record(text,jsonb) from public, anon;
grant execute on function public.signup_student(text,text,uuid), public.delete_student_record(text,text),
  public.load_academy_state(text), public.load_session_state(text), public.my_role(), public.my_student_key(),
  public.save_my_profile(jsonb), public.upsert_student_record(text,jsonb) to authenticated;
revoke execute on function public.init_academy_state(text,jsonb) from public, anon, authenticated;
grant execute on function public.init_academy_state(text,jsonb) to service_role;

-- 3) Tables that are only used by the edge functions (service role) should not be granted to the public API roles at all.
revoke all on table public.academy_state_backup, public.dictionary_cache, public.push_subscriptions from anon, authenticated;
