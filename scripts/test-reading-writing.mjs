// Reading and writing sections: every session has both, and every model answer passes the checks the student gets.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DRIVE_CURRICULUM as C } from '../src/lib/driveCurriculum.ts';
import { WRITING, SITUATIONS, MIN_SENTENCES } from '../src/lib/content/writing.ts';
import { STORIES } from '../src/lib/content/stories.ts';
import { checkWriting, sentences, usesWord, parseEntry } from '../src/lib/writingCheck.ts';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rw-')), 'reading.mjs');
await build({ entryPoints: ['src/lib/reading.ts'], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
const { readingText, baseForms, localWord } = await import(out);

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
const ids = C.sessions.map((s) => s.id).sort();
const levels = [...new Set(C.sessions.map((s) => s.levelId))].sort();
const arabic = /[\u0600-\u06FF]/;

t('every session has a text and a writing task; every level has a story and real situations', () => {
  assert.deepEqual(Object.keys(WRITING).sort(), ids);
  assert.deepEqual(ids.filter((id) => !readingText(id)), []);
  assert.deepEqual(Object.keys(STORIES).sort(), levels);
  assert.deepEqual(Object.keys(SITUATIONS).sort(), levels);
  assert.deepEqual(Object.keys(MIN_SENTENCES).sort(), levels);
});
t('reading questions: four different options, the right one present and not always first', () => {
  let first = 0, all = 0;
  for (const key of [...ids, ...levels.map((l) => `story-${l}`)]) {
    const r = readingText(key);
    assert.ok(r.questions.length >= 4, key);
    for (const q of r.questions) {
      assert.equal(new Set(q.options).size, 4, `${key}: ${q.q}`);
      assert.ok(q.options.includes(q.correct), key);
      assert.ok(!arabic.test(q.q + q.options.join('') + r.text), key);
      all++; if (q.options[0] === q.correct) first++;
    }
  }
  assert.ok(first / all < 0.4, `right answer first in ${first} of ${all}`);
});
t('every model answer passes the same checks as the student', () => {
  for (const [id, [task, words, model]] of Object.entries(WRITING)) {
    assert.ok(task && words.length >= 2 && !arabic.test(task + model), id);
    const bad = checkWriting(model, MIN_SENTENCES[id.split('-')[0]], words).filter((c) => !c.ok);
    assert.deepEqual(bad, [], `${id} (${sentences(model).length} sentences)`);
  }
  for (const [l, list] of Object.entries(SITUATIONS)) for (const s of list) {
    assert.ok(s.points.length >= 3 && !arabic.test(s.task + s.model), s.title);
    assert.deepEqual(checkWriting(s.model, 3, []).filter((c) => !c.ok), [], `${l} ${s.title}`);
  }
});
t('the checks notice real problems', () => {
  const by = (text, words = []) => Object.fromEntries(checkWriting(text, 3, words).map((c) => [c.id, c.ok]));
  assert.deepEqual(by('i am omar. my bag is big'), { length: false, capital: false, end: false, i: false });
  assert.equal(by('I like tea. I am here. We go.', ['laptop']).words, false);
  assert.ok(usesWord('She tried to cheer me up', 'cheer up') && usesWord('My car broke down', 'break down') && usesWord('I forgot it', 'forget'));
  assert.ok(!usesWord('I like cars', 'cheer up'));
  assert.equal(parseEntry('nope'), null);
  assert.equal(sentences('Mr. Adel paid 2.5 pounds. He left.').length, 2);
});
t('a tapped word is found in any form', () => {
  assert.ok(baseForms('stories').includes('story') && baseForms('stopped').includes('stop') && baseForms('making').includes('make') && baseForms("Salma's")[0] === 'salma');
  assert.equal(localWord('Wallets', [{ word: 'Wallet' }]).word, 'Wallet');
});
console.log(`\n${n} reading/writing checks passed`);
