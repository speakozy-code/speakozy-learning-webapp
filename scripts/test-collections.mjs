// Dictionary collections: every listed collection has data, every item is complete, and the data matches its .txt source.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1']);
const index = readFileSync(new URL('../src/lib/collections/index.ts', import.meta.url), 'utf8');
const ids = [...index.matchAll(/\{ id: '([A-Za-z]+)'/g)].map((m) => m[1]);
assert.ok(ids.length >= 14, 'collections are listed');
let total = 0;
for (const id of ids) {
  const src = readFileSync(new URL(`./collections/${id}.txt`, import.meta.url), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const ts = readFileSync(new URL(`../src/lib/collections/data/${id}.ts`, import.meta.url), 'utf8');
  const items = JSON.parse(ts.slice(ts.indexOf('= [') + 2, ts.lastIndexOf('];') + 1));
  assert.equal(items.length, src.length, `${id}: generated file is in sync with the .txt (run node scripts/build-collections.mjs)`);
  for (const [term, ar, , lv] of items) {
    assert.ok(term && ar, `${id}: "${term}" has a term and an Arabic meaning`);
    assert.ok(LEVELS.has(lv), `${id}: "${term}" has a valid level (${lv})`);
  }
  total += items.length;
}
for (const big of ['idioms', 'slang', 'phrasal', 'business']) {
  const ts = readFileSync(new URL(`../src/lib/collections/data/${big}.ts`, import.meta.url), 'utf8');
  assert.ok((ts.match(/^\s*\[/gm) || []).length >= 490, `${big} has about 500 items`);
}
assert.deepEqual(readdirSync(new URL('./collections/', import.meta.url)).filter((f) => f.endsWith('.txt')).map((f) => f.slice(0, -4)).sort(), [...ids].sort(), 'every .txt is listed and every listed collection has a .txt');
console.log(`collections checks passed (${ids.length} collections, ${total} items)`);
