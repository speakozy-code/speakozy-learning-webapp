// Pronunciation Labs: 12 complete labs, valid practice answers, and every level title in the curriculum finds its lab.
import assert from 'node:assert/strict';
import { PRONUNCIATION_LABS, labForLevel } from '../src/lib/pronunciationLabs.ts';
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
console.log('pronunciation lab checks passed');
