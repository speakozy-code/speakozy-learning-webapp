// Explanations keep Arabic and English on separate lines, everywhere a student reads one.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { biLines, isMixed } from '../src/lib/biLines.ts';
import { DRIVE_CURRICULUM as C } from '../src/lib/driveCurriculum.ts';
import { grammarFor } from '../src/lib/grammar/index.ts';
import { PRON_LESSONS } from '../src/lib/content/pronLessons.ts';
import { LEVEL_EXAM_WHY } from '../src/lib/content/levelExamWhy.ts';
import { CUSTOM_WHY } from '../src/lib/content/gq/why.ts';
import { getBank } from '../src/lib/questionBank.ts';
import { whyWrong } from '../src/lib/reasons.ts';

const clear = (text, where) => { for (const line of String(text).split('\n').map((l) => l.replace(/^(📌|🎯|💡|⚠️)[^:]*:\s*/u, ''))) assert.ok(!isMixed(line), `${where}: Arabic and English on one line: ${line}`); };
for (const s of C.sessions) for (const t of grammarFor(s.id)) { clear(t.ar, `${s.id} ${t.title}`); for (const m of ['📌', '🎯', '💡', '✗', '✓']) assert.ok(t.ar.includes(m), `${s.id} ${t.title} has ${m}`); }
for (const [id, p] of Object.entries(PRON_LESSONS)) for (const k of ['idea', 'how', 'slip']) clear(p[k], `pronunciation ${id} ${k}`);
for (const [id, list] of Object.entries(LEVEL_EXAM_WHY)) list.forEach((x, i) => clear(x, `assessment ${id} question ${i + 1}`));
for (const [q, x] of Object.entries(CUSTOM_WHY)) clear(x, q);
const bank = getBank(C);
for (const s of C.sessions) for (const list of Object.values(bank.get(s.id))) for (const q of list) clear(whyWrong(q, s.id, C.dictionary), `reason for ${q.id}`);
const dir = new URL('../src/lib/collections/data/', import.meta.url);
for (const f of readdirSync(dir)) {
  const ts = readFileSync(new URL(f, dir), 'utf8');
  for (const item of JSON.parse(ts.slice(ts.indexOf('= [') + 2, ts.lastIndexOf('];') + 1))) for (const l of biLines(item[1])) assert.ok(!isMixed(l.text), `${f} ${item[0]}`);
}
// text typed by the admin with both languages on one line is split where the language changes
assert.deepEqual(biLines('make = تصنع، do = تأدي').map((l) => l.text), ['make', 'تصنع', 'do', 'تأدي']);
assert.deepEqual(biLines('✗ She go\n✓ She goes').map((l) => [l.text, l.en]), [['✗ She go', true], ['✓ She goes', true]]);
console.log('clear Arabic checks passed');
