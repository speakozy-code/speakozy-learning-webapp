-- Lesson score = 100: words 25 + grammar 25 + pronunciation 25 + lesson quiz 25. NOT applied automatically.
-- 1) Score limits in settings (only these four keys are touched).
update public.academy_state
   set data = jsonb_set(data, '{settings,scoreRules}',
       coalesce(data->'settings'->'scoreRules','{}'::jsonb) || '{"wordQuiz":25,"grammarQuiz":25,"sessionQuiz":25,"pronunciation":25}'::jsonb, true),
       updated_at = now()
 where id = 'academy/main';
-- (save_student_scores is replaced in 20261224_server_grading_switch.sql)
