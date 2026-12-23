-- Session 8 of every level: the level assessment (30 questions, graded on the server, one attempt).
-- No table is dropped and no student data is changed. Existing functions keep their behaviour, except the three marked lines below.

-- 1) answer key: a new kind next to the four existing ones
alter table public.answer_key drop constraint if exists answer_key_kind_check;
alter table public.answer_key add constraint answer_key_kind_check check (kind in ('word','grammar','quiz','pron','exam'));

delete from public.answer_key where kind = 'exam';
insert into public.answer_key(session_id, kind, qh, ah)
select split_part(l,'|',1), 'exam', left(e,8), substr(e,9,8)
from unnest(string_to_array($k$
l1|ad9ab4d9c04cd38a,39acbc385759b7c5,8c5621f3c04cd38a,a391cdbd9eb0d040,6bc057b84de65819,6ac678eb4015e9ce,a90ddda28175469f,2af0737f18b049cc,38f814d23309a7a7,7b4e479465b50b04,9a18725688523b0f,d15feea9e886b5e8,769112ddab86a1e1,13c0e02ed2974c96,49d66b77d4579b26,ef96c34303f00e8e,6572aba1b1b9a972,d7e676dfa7a29fa4,a27ad39bab5b0381,bfa38e70ab389eda,7d1bbcdce165d4f2,87aa2ddfb74012a0,ed0808af3c6e0b8a,0700a2aa18486728,ea8d92b98e36e100,5fc52a54d861877d,3ccb182d49f0bad2,561a09faf962bed5,754447544e604e90,7369fb386b1628b0
l2|ab6ed917b5eda0a7,6ee72bf86e5180e0,ed28fba5369b4a93,c43a567e59a7709f,5a692333c7561db7,9bf789e57ed501a9,ff6984a143a0a1e8,1126c8692942c466,f026463b38c6861b,86cc4285cc70865f,4bd66ebb01b6e203,11787d334015e9ce,f622d55ddd5c8bf5,edb2da9e2b016d90,0a19c49fa77b3598,8c6a598857a8b03d,108a70d88e36131b,9047f29ddaf3ae81,c9a25bf32c6ac00b,cbfeb79464458382,ef93c6c24870f9d3,1d098582bf4e2878,1f8fbc963bee639c,d0565caa2be977f3,021bcbb3fbe322a8,ee0d62110423fa42,b6eea042ebd3e097,c3aa07d786ff54c0,6a0b9e33f384d48e,53c8c927556966c7
l3|d206aea3dd22b709,ae5ca9b1de13fc44,34c0071cee85b622,3bf52add37598dad,84a6a212e81c4e4f,1782c5da7d0db380,c866d043ed2b5c01,910d2182ed2b5c01,d88ed4e455f19581,0abfa9f14a1a2729,009f6d89f0441366,422568972c61ebff,bfdb4898100b8cad,d6c511b1ec121ff8,1efa25c3f5f6bb1f,33f9a1125c629738,047f4fe2a99ab562,c712cbb783e30f61,5a125b233d9e67f8,79829945b19a25c6,96979e776d33298f,940bf774e54f0f6c,be0e193c5a032d8c,cf23a5891a67b54d,d7ee1615db6682e1,bf9d26493c6ae4c1,b7d126aceabbf14c,e5a2fa466a213936,7ca25c9bf6fee22e,2a5038de88dbda62
l8|47df355f920c646e,e158518b4015e9ce,d55d9b7edc3a388c,d2231e4fa2fcec1e,490410020db8ff6e,ca4f88f1bee1c945,bf10550e8c32b1f7,8bf3e3e27b849a50,0ad9d15b080f1029,71ed782589f8aa05,641a26ac4b017226,8d4a7e40ede3c306,bde78991f5f46a62,ecf9b8d150d3bf6c,a217e72041b01315,420ba1c31de28512,d9aa0cd75b498457,0def23d32c0d8205,03a802745767e107,f2375fc027cf1e36,c290eabbafefca85,d6a474ccb39024ef,3ea5ee2c1a7f2a5a,e44485d6e2fae53e,9c913c1a079a1011,75fe32d78adaadf9,741cf32d7fbf8a8b,19f9b9fc73415497,76b6a1a9c483e1c9,42f6cb0fa9d1cbf7
l9|9a5ce02b6f72dde5,e6ad6735676b7712,587628eaee85b622,078824bb2b016d90,43bebb24b5eda0a7,dbefd7e235adae9a,1fbbacebd63b6b58,06d0b8c5e0b67897,7e05ecc46c90a385,6d32341a8997a694,3b33fc64b42dad54,2f01fbe5a1e6cd7f,ef992ab050324905,7c55ea47d5566982,1791b199b8284650,cd1931d2b71b6d7f,a86d70db2bc669c6,e7c9ce081339103d,2c96b2b5bff2be32,f39864b7f03d4854,7f9d4bb0c79bdf42,2ba371639673c0d2,fdb4b3bcb70d2d62,63bb4e7f73b7e372,f86f485ef6b21b6f,e0c121d6c047bc59,79ea4e2a78056ebb,c1fc84cac2868173,a023d92880ea3d44,10e379b41e11b989
l10|15628ca497c4e814,7df394b7918b81db,d1b7be4ded847449,b89507211648e1f2,d559fec0ef56b0b0,105208b5225ca0b4,e56d8de5f9323f5b,b38274fa53d670af,358c804a567904ef,e32651bf8b7af514,c2adf9fcad88adbd,9f4536bc733e053a,4e113362f0441366,628a5fd6edab6496,64c8c05b1852fbae,cb59594828a39c5d,34cb4e3a43a229d5,1fc37d8d078da1f9,017c476f9d5bad81,4552380c90d6709d,72cac7e2484b2e35,eb0bdcc52133fd71,f113417269bf140d,8bb83fea418dc785,313d9036cc93ba29,b60af84617356f96,7bfff6ae65437511,4e486b0f449614e2,e617014ed5500b23,e6fd64c260b36cd3
l4|94c814931f2bf2e0,0eb74584419107f1,29ab1c115ae8055c,e9d01830a8af6a2a,43291f14eef628e5,843ed82712fe8cb5,447d14505f50a4e2,3af20045d6f437ad,2cf2eb7a78edcffd,34703d525237bba5,90246ce28cb8285b,5604344ef3d925e6,17e4577e03b1e824,25dd32f75c3f1828,8bd2aa706c6f2c81,e499bf179aeaed51,d8b0ddad162a0865,015c0e15b98ac704,d2edf142780ae42a,9bcad51b2aa795a3,8630066ec84baebe,32c9507c65362fe2,b7c59576d7b3cece,919bcfbc3d4e992d,1f951a8ab14bbaa0,9798b642d2377569,171e09ec2c5caf6b,67afd48c785c3410,3c576738e9f9d161,4620231c132cc95e
l5|c93d89e634d4b8ac,2e6815533e87979d,014decc1b12f70f4,d7fdc1372fe90b15,184e31805cc22410,bea6772db2cfb82b,71cfb75f4fa3eade,50f3c032f1bf71c0,1e3d616da3138ab4,c89438cb104fb92b,90186c02419b6111,f3ceee07df216938,b3a196ab4a2ce239,71d7899f8a8d26b1,a98313d9ef56b0b0,e261069953b7499c,56bc70f19d721d9a,0d8ee1a753499669,b66c53b202c29c25,752daf3f10328f98,69294e15287c2bb7,718d8deec5e3b967,2ab258d513298151,6809654e2886388c,d497bc9bdf06c599,27d19c55ffa14f57,46d16026b9abae54,403ef066ca3d7aec,7ee6d800158cbad3,63ff8ea314e10d57
l6|5b5a38a8a77b3598,4cd1e1c1a336b5d4,5509fb105cdbd2ec,eaa8f0a670a91044,39aaba42d4579b26,c5a6ef0a58d973ab,baae351c53d670af,ae681fdd92f921cc,f68ae4ba0010c6d8,27f3871f3bd0fe41,910d6a80df6b149a,68ca156e29a26c41,9a785d4bb5eda0a7,9e65e0cccc32ac19,c145ed6dd63b6b58,1ea634a081b55d57,92a36472cc6850cf,551c50199a0d734a,a981dae8a1e0badf,01717d05560c14f8,d1ace2c6aeadcb08,465d11f6689bbf57,4691ddf51f2a1ba9,f412506686b1d005,a97fbc3c610d44f7,236d277e9c4425ef,a33989129ff71a32,4538fbd0256f446b,12fe55abbbd15950,e1c4777b90709b48
l7|7c4542262b016d90,7364193ac26334a1,910071aa6e8f8a0a,beeff012d8930f88,9a465e8ad4579b26,64701d0dee85b622,e5031635a1e6cd7f,fe75d2b72ff6f817,204c17f6050c2400,5b29f6ea7d15d1f8,1be8a4450bf1ab90,fd2ce195ccf6f09c,95fd7d9adee0f415,cb6283a80f5afcd1,b786355f149f28a7,179e72817f662005,7fef1b0f10c8278b,d4bda6d3c5cbc6ff,941b7231184fd9a2,f275a4213e75cd68,978a320b4731be60,fdbddc1b3d3c4394,d209ad28bd8c9c3d,fa1170da24e3e3c6,049ab2346fb9d7d8,901409c30b5932c3,ae227c4788f315c8,566cd30d90c1e23c,8fc0df3b68b354e1,9982d64466853b32
l11|5d757c934a2028ec,b461167c53d670af,cdf918b099be1ee6,4f7d664498cb43a5,4bf6dce146e67345,5dafde221ceeb2e9,af2c0bc622387e73,882cf4c3008c5926,335a36a13e63afd0,c7c0efddc26334a1,3aee8fcaaa6c7d40,e33b715c4bc27e8b,c32171e9b61801f6,d5f21335e610d13e,85cda053c2eb4749,a63408e945ea01ad,c60a753419d728ab,9220e1132549ad43,cf189fa8806ac50d,5bf5d4e7294d016a,2a72d25e274cce74,94cc37352014e8cd,84d616a2d62fde8e,b25a10791ab797e4,ff39b8f7dcb82774,81fca680b39ecd65,b88d90a42dc0c2c6,cb188d01947d7dcb,3063e696901695fb,7792318ab2b33504
$k$, E'\n')) as l, unnest(string_to_array(split_part(l,'|',2), ',')) as e where l <> '';

-- 2) grading. Opens only when every session of the level has its words quiz, grammar practice and session quiz,
--    or when the admin added the level to the student's examOpenLevelIds.
create or replace function public.grade_level_exam(p_level text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$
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
revoke all on function public.grade_level_exam(text, jsonb) from public, anon;
grant execute on function public.grade_level_exam(text, jsonb) to authenticated;

-- 3) one-line changes to three existing functions (their text is read from the database, so nothing else in them can change):
--    load_session_state   → the student also receives his own examOpenLevelIds
--    save_student_scores  → assessment points can no longer be sent from the browser
--    is_graded_attempt    → assessment answers can no longer be written from the browser
do $do$
declare r record; def text; next_def text;
begin
  for r in select * from (values
    ('public.load_session_state(text)', $a$'plan', u.value->>'plan',$a$,
      $b$'examOpenLevelIds', case when u.value->>'id' = student_key then u.value->'examOpenLevelIds' else null end,
        'plan', u.value->>'plan',$b$),
    ('public.save_student_scores(text,jsonb)', $a$'sessionquiz-%','pron-%'$a$, $b$'sessionquiz-%','pron-%','exam-%'$b$),
    ('public.is_graded_attempt(jsonb)', $a$select coalesce((item->>'srv')::boolean, false)$a$,
      $b$select coalesce((item->>'srv')::boolean, false)
      or coalesce(item->>'questionId', '') like 'exam:%'$b$)
  ) v(fn, old_text, new_text) loop
    def := pg_get_functiondef(r.fn::regprocedure);
    if position(r.new_text in def) > 0 then continue; end if; -- already applied
    next_def := replace(def, r.old_text, r.new_text);
    if length(next_def) <> length(def) + length(r.new_text) - length(r.old_text) then raise exception 'unexpected text in %', r.fn; end if;
    execute next_def;
  end loop;
end $do$;
