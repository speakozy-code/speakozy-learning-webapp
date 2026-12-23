# Server-side quiz grading — order of application
1. (done on the live DB) table `answer_key` loaded from `supabase/answer_key.txt` (hashes only; regenerate with `node scripts/build-answer-key.mjs` when quiz content changes).
2. (done on the live DB) `20261224_grade_quiz.sql` — function `grade_quiz` (additive, unused by the old client).
3. WITH THE MERGE: `20261223_lesson_score_100.sql` (score limits = 25 each), then `20261224_server_grading_switch.sql` (browser can no longer write graded attempts or quiz points).
