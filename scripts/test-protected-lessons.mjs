// Lessons reach only the accounts that may open them, and closed lessons keep their name, their place and the student's progress.
import assert from 'node:assert/strict';
import { packLessons } from './lessons-lib.mjs';
import { applyLessons, BANK, GRAMMAR, hasLesson, LEVEL_EXAMS, MORE, OUTLINE, PDF_LINKS, PRON_LESSONS, SESSION_VIDEOS, STORIES, TALK_QUESTIONS, TASK_QUESTIONS, WORDS, WRITING } from '../src/lib/lessons.ts';
import { pickLessons } from '../src/lib/pickLessons.ts';
import { sessionOpen, levelFullyOpen, pdfAllowed, wordProgressId } from '../src/lib/domain.ts';
import { sessionComplete, finishedCount } from '../src/lib/sessionDone.ts';
import { getBank } from '../src/lib/questionBank.ts';
import { examResult } from '../src/lib/levelExam.ts';
import { DRIVE_CURRICULUM as C } from '../src/lib/driveCurriculum.ts';

const { parts } = await packLessons();
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
const student = (x) => ({ id: 'u', role: 'student', active: true, subscribed: true, levelId: 'l2', maxLevelId: 'l2', ...x });
const USERS = [student({}), student({ subscribed: false }), student({ subscriptionEnd: '2026-01-01' }), student({ levelId: 'l1', maxLevelId: 'l8', extraLevelIds: ['l7'] }), student({ pastLevelIds: ['l1'] }), { id: 'a', role: 'admin', active: true }];

t('a lesson is sent exactly when the app may open it', () => {
  for (const u0 of USERS) {
    const u = u0.subscriptionEnd ? { ...u0, subscribed: false } : u0;
    applyLessons(pickLessons(parts, u0, C.levels));
    for (const s of C.sessions) {
      assert.equal(hasLesson(s.id), sessionOpen(u, s, C.levels), `${s.id} for ${JSON.stringify(u0)}`);
      assert.equal(!!PDF_LINKS[s.id], pdfAllowed(u, s, C.levels) && parts.some((p) => p.kind === 'pdf' && p.id === s.id));
    }
    for (const l of C.levels) assert.equal(!!STORIES[l.id].text, levelFullyOpen(u, l, C.levels), `story of ${l.id}`);
  }
});
t('a closed lesson shows its name and nothing of its content', () => {
  applyLessons(pickLessons(parts, student({ subscribed: false }), C.levels));
  assert.equal(OUTLINE.sessions.length, C.sessions.length);
  const id = 'l2-s3', secret = JSON.stringify([GRAMMAR[id], BANK[id], PRON_LESSONS[id], MORE[id], WRITING[id], SESSION_VIDEOS[id], TASK_QUESTIONS[id], LEVEL_EXAMS.l2, STORIES.l2]);
  const lesson = parts.find((p) => p.kind === 'lesson' && p.id === id).data;
  for (const q of [...lesson.bank.session, ...lesson.bank.grammar]) if (q.prompt.length > 12) assert.ok(!secret.includes(JSON.stringify(q.prompt)), q.prompt);
  assert.ok(MORE[id].reading.title && !MORE[id].reading.text && !SESSION_VIDEOS[id] && !WRITING[id][0]);
  assert.equal(LEVEL_EXAMS.l2.grammar.length, 15);
  assert.ok(TASK_QUESTIONS['l2-s1'].length && !TASK_QUESTIONS[id], 'only the first week of tasks is free');
  assert.ok(Object.values(TALK_QUESTIONS).every((l) => l.length === 20));
  assert.ok(!OUTLINE.sessions.some((s) => s.ids.session.length !== 20));
});
t('finished lessons still count after the subscription ends', () => {
  const s = C.sessions.find((x) => x.id === 'l2-s2');
  applyLessons(pickLessons(parts, student({}), C.levels));
  const data = { levels: C.levels, sessions: C.sessions, dictionary: WORDS, questions: [], attempts: [], progress: [], settings: {} };
  const b = getBank(data).get(s.id);
  const add = (q, key) => data.attempts.push({ id: key, studentId: 'u', sessionId: s.id, questionId: key, answer: '', autoScore: 1, status: 'approved' });
  b.words.forEach((q) => add(q, `wordquiz:${s.id}:${q.id}`)); b.grammar.forEach((q) => add(q, `gq:${s.id}:${q.id}`)); b.session.forEach((q) => add(q, q.id));
  WORDS.filter((w) => (w.sessionIds || []).includes(s.id)).forEach((w) => data.progress.push({ studentId: 'u', sessionId: s.id, sectionId: wordProgressId(w.word) }));
  data.attempts.push({ id: 'e', studentId: 'u', sessionId: '', questionId: 'exam:l2:ex-l2-g1', autoScore: 1 });
  const before = [sessionComplete(data, s, 'u'), finishedCount(data, 'l2', 'u'), examResult(data, 'l2', 'u')];
  assert.deepEqual(before, [true, 2, { score: 1, max: 30 }]);
  applyLessons(pickLessons(parts, student({ subscriptionEnd: '2026-01-01' }), C.levels));
  assert.equal(hasLesson(s.id), false);
  assert.deepEqual([sessionComplete(data, s, 'u'), finishedCount(data, 'l2', 'u'), examResult(data, 'l2', 'u')], before);
});
t("the admin's own questions come first and the ones he hid are left out", () => {
  applyLessons(pickLessons(parts, student({}), C.levels));
  const base = BANK['l2-s1'].grammar;
  const questions = [{ id: 'aq-1', admin: true, sessionId: 'l2-s1', scope: 'grammar', type: 'mcq', prompt: 'Mine?', options: ['a', 'b'], correct: 'a' }, { id: 'h', admin: true, sessionId: 'l2-s1', scope: 'grammar', type: 'mcq', hide: base[1].id }];
  const g = getBank({ questions }).get('l2-s1').grammar;
  assert.equal(g[0].id, 'aq-1'); assert.equal(g.length, base.length); assert.ok(!g.some((q) => q.id === base[1].id));
});
console.log(`${n} protected lessons checks passed`);
