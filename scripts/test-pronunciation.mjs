// Pronunciation Labs: 12 complete labs, valid practice answers, and every level title in the curriculum finds its lab.
import assert from 'node:assert/strict';
import { PRONUNCIATION_LABS, labForLevel, labPartsForSession, LAB_ARABIC } from '../src/lib/pronunciationLabs.ts';
assert.equal(PRONUNCIATION_LABS.length, 12, '12 labs');
for (const lab of PRONUNCIATION_LABS) {
  assert.equal(lab.rules.length, 4, `lab ${lab.n} has 4 rules`);
  for (const rule of lab.rules) assert.ok(rule.items.length >= 3 && rule.points.length >= 3 && rule.tip, `lab ${lab.n} "${rule.title}" is complete`);
  assert.equal(lab.practice.length, 12, `lab ${lab.n} has 12 practice questions`);
  for (const item of lab.practice) assert.ok(item.answer >= 0 && item.answer < item.options.length, `lab ${lab.n}: "${item.q}" has a valid answer`);
  assert.ok(lab.readAloud.length && lab.homework.length && lab.game.steps.length, `lab ${lab.n} has reading, game and homework`);
}
for (const title of ['E1', 'E2', 'E3', 'Pre 1', 'Pre 2', 'Pre 3', 'Inter 1', 'Inter 2', 'Inter 3', 'Upper 1', 'Upper 2', 'Upper 3']) assert.ok(labForLevel(title), `${title} has a lab`);
assert.equal(labForLevel('pre1')?.n, 4, 'titles match without spaces or case');
assert.equal(labForLevel('Advanced'), undefined, 'unknown level has no lab');
// every level's sessions together cover the whole lab, in order, and every session gets something
const key = (p) => p.kind === 'rule' ? `rule${p.rule}` : p.kind;
for (let total = 1; total <= 12; total++) {
  const seen = [];
  for (let i = 0; i < total; i++) { const parts = labPartsForSession(i, total); assert.ok(parts.length > 0, `session ${i + 1}/${total} has a lab part`); seen.push(...parts.map(key)); }
  const unique = [...new Set(seen)];
  assert.deepEqual(unique, ['rule0', 'rule1', 'rule2', 'rule3', 'read', 'discuss', 'homework'], `${total} sessions cover the lab in order`);
}
assert.deepEqual(labPartsForSession(0, 7).map(key), ['rule0']);
assert.deepEqual(labPartsForSession(6, 7).map(key), ['homework']);
assert.deepEqual(labPartsForSession(5, 6).map(key), ['discuss', 'homework']);
assert.deepEqual(labPartsForSession(9, 7), [], 'out of range');
for (const lab of PRONUNCIATION_LABS) {
  const ar = LAB_ARABIC[lab.n];
  assert.ok(ar && ar.intro && ar.rules.length === lab.rules.length, `lab ${lab.n} has an Arabic intro and one Arabic explanation per rule`);
  for (const [idea, trick] of ar.rules) assert.ok(/[\u0600-\u06FF]/.test(idea) && /[\u0600-\u06FF]/.test(trick), `lab ${lab.n} Arabic text is Arabic`);
}
console.log('pronunciation lab checks passed');
