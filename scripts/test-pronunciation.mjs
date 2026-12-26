// The pronunciation step: every session has its own lesson, built on its own words, with three questions the server can grade.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { DRIVE_CURRICULUM as C } from '../src/lib/driveCurriculum.ts';
import { PRON_LESSONS } from '../src/lib/content/pronLessons.ts';
import { pronQuestionId } from '../src/lib/pronIds.ts';
const h8 = (x) => createHash('md5').update(x).digest('hex').slice(0, 8);
const key = new Map(fs.readFileSync(new URL('../supabase/answer_key.txt', import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('|')).filter((l) => l[1] === 'pron').map((l) => [l[0], l[2]]));
assert.deepEqual(Object.keys(PRON_LESSONS).sort(), C.sessions.map((s) => s.id).sort(), 'one lesson per session');
for (const [id, p] of Object.entries(PRON_LESSONS)) {
  assert.ok(p.title && p.sounds && p.idea && p.how && p.slip, `${id} is explained in full`);
  assert.ok(p.words.length >= 3 && p.words.every((w) => w.word && w.label), `${id} has words to repeat`);
  assert.ok(p.say.length >= 2, `${id} has sentences to say`);
  assert.equal(p.practice.length, 3, `${id} has three questions`);
  p.practice.forEach((x, i) => {
    assert.equal(new Set(x.options).size, x.options.length, `${id}: "${x.q}" repeats an option`);
    assert.ok(x.answer >= 0 && x.answer < x.options.length, `${id}: "${x.q}" has a valid answer`);
    assert.ok(!/[\u0600-\u06FF]/.test(x.q + x.options.join('')), `${id}: questions are English only`);
    assert.ok(key.get(id)?.split(',').includes(h8(pronQuestionId(id, i)) + h8(String(x.answer))), `${id} question ${i + 1} is missing from the answer key: run scripts/build-answer-key.mjs`);
  });
}
console.log('pronunciation lesson checks passed');
