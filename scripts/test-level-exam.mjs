// Session 8 (level assessment): content rules, when it opens, and the generated server key.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { DRIVE_CURRICULUM as C } from '../src/lib/driveCurriculum.ts';
import { LEVEL_EXAMS } from '../src/lib/content/levelExams.ts';
import { examQuestions, examAttemptId, examResult, examWhy, taughtWord } from '../src/lib/levelExam.ts';
import { continueSession, examStatus, finishedCount, levelSize } from '../src/lib/sessionDone.ts';
import { getBank, questionKey } from '../src/lib/questionBank.ts';
import { LEVEL_EXAM_WHY } from '../src/lib/content/levelExamWhy.ts';
import { mergeWords } from '../src/lib/wordFixes.ts';
import { UNIT_WORDS } from '../src/lib/unitWords.ts';
import { wordProgressId } from '../src/lib/domain.ts';

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
const bank = getBank(C);
const levels = C.levels.filter((l) => C.sessions.some((s) => s.levelId === l.id));

t('every level with sessions has 15 grammar + 15 word questions covering all its sessions', () => {
  assert.deepEqual(Object.keys(LEVEL_EXAMS).sort(), levels.map((l) => l.id).sort());
  for (const [id, e] of Object.entries(LEVEL_EXAMS)) {
    const count = C.sessions.filter((s) => s.levelId === id).length;
    for (const kind of ['grammar', 'words']) {
      assert.equal(e[kind].length, 15, `${id} ${kind}`);
      assert.deepEqual([...new Set(e[kind].map((r) => r[0]))].sort((a, b) => a - b), Array.from({ length: count }, (_, i) => i + 1), `${id} ${kind} sessions`);
    }
  }
});
t('one blank, four different choices, English only, no repeat with any quiz on the site', () => {
  const seen = new Set();
  for (const s of C.sessions) for (const k of ['grammar', 'words', 'session']) for (const q of bank.get(s.id)[k]) seen.add(questionKey(q));
  const prompts = new Set();
  for (const id of Object.keys(LEVEL_EXAMS)) for (const q of examQuestions(id)) {
    assert.equal(q.prompt.split('___').length, 2, `${q.id} blank`);
    assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4, `${q.id} options`);
    assert.ok(q.options.includes(q.correct), q.id);
    assert.ok(!/[\u0600-\u06FF]/.test(q.prompt + q.options.join('')), `${q.id} Arabic`);
    assert.ok(!seen.has(questionKey(q)) && !prompts.has(q.prompt), `${q.id} repeats "${q.prompt}"`);
    prompts.add(q.prompt);
  }
});
t('the right word of every word question is taught in the session it reviews', () => {
  const norm = (x) => x.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  const stem = (x) => norm(x).split(' ').map((w) => w.slice(0, 4));
  const missing = [];
  for (const id of Object.keys(LEVEL_EXAMS)) for (const q of examQuestions(id).filter((x) => x.scope === 'word')) {
    const taught = C.dictionary.filter((w) => (w.sessionIds || []).includes(q.sid)).flatMap((w) => stem(w.word));
    if (!stem(q.correct).some((w) => taught.includes(w))) missing.push(`${q.sid}: ${q.correct}`);
  }
  assert.deepEqual(missing, []);
});
t('every mistake is explained: a written reason for grammar, the taught meaning for words', () => {
  const dict = mergeWords(UNIT_WORDS, C.dictionary);
  for (const id of Object.keys(LEVEL_EXAMS)) {
    assert.equal(LEVEL_EXAM_WHY[id].length, 15, id);
    for (const q of examQuestions(id)) {
      const text = examWhy(q, q.options.find((o) => o !== q.correct), dict);
      assert.ok(text.includes(q.correct) && !text.includes('undefined'), q.id);
      if (q.scope === 'word') assert.ok(taughtWord(q.correct, q.sid, dict)?.arabic, `${q.id} has no meaning`);
    }
  }
});
t('closed until every session is complete, or opened by the admin; taken once', () => {
  const user = { id: 'u1', role: 'student', levelId: 'l1', maxLevelId: 'l1', subscribed: true };
  const data = { ...C, attempts: [], progress: [], scores: [] };
  const finish = (s) => {
    data.progress.push(...C.dictionary.filter((w) => (w.sessionIds || []).includes(s.id)).map((w) => ({ studentId: 'u1', sessionId: s.id, sectionId: wordProgressId(w.word), completedAt: '' })));
    const b = bank.get(s.id);
    for (const [k, p] of [['words', `wordquiz:${s.id}:`], ['grammar', `gq:${s.id}:`], ['session', '']]) data.attempts.push({ studentId: 'u1', sessionId: s.id, questionId: p + b[k][0].id, answer: '', autoScore: 0, status: 'rejected', createdAt: '' });
  };
  assert.equal(levelSize(data, 'l1'), 8);
  assert.equal(examStatus(data, user, 'l1'), 'sessions');
  assert.equal(examStatus(data, { ...user, examOpenLevelIds: ['l1'] }, 'l1'), 'open');
  assert.equal(examStatus(data, user, 'l2'), 'closed');
  assert.equal(examStatus(data, { ...user, subscribed: false }, 'l1'), 'closed');
  const all = C.sessions.filter((s) => s.levelId === 'l1').sort((a, b) => a.order - b.order);
  all.slice(0, 6).forEach(finish);
  assert.equal(examStatus(data, user, 'l1'), 'sessions');
  assert.equal(continueSession(data, user, 'l1').id, 'l1-s7');
  finish(all[6]);
  assert.equal(examStatus(data, user, 'l1'), 'open');
  assert.equal(finishedCount(data, 'l1', 'u1'), 7);
  examQuestions('l1').forEach((q, i) => data.attempts.push({ studentId: 'u1', sessionId: '', questionId: examAttemptId('l1', q.id), answer: '', autoScore: i < 24 ? 1 : 0 }));
  assert.equal(examStatus(data, user, 'l1'), 'done');
  assert.deepEqual(examResult(data, 'l1', 'u1'), { score: 24, max: 30 });
  assert.equal(finishedCount(data, 'l1', 'u1'), 8);
});
t('the migration holds the current answer key', () => {
  const sql = execFileSync('node', ['scripts/build-exam-key.mjs'], { encoding: 'utf8' }).trim();
  assert.ok(fs.readdirSync('supabase/migrations').some((f) => fs.readFileSync(`supabase/migrations/${f}`, 'utf8').includes(sql)), 'questions changed: add a migration with the new key');
});
console.log(`${n} level exam checks passed`);
