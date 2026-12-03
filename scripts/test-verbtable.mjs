// Verb table in the dictionary: complete rows, no duplicates, search works on every column.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ts = readFileSync(new URL('../src/lib/verbTable.ts', import.meta.url), 'utf8');
const a = ts.indexOf('VERB_TABLE: VerbRow[] = [') + 'VERB_TABLE: VerbRow[] = '.length;
const rows = JSON.parse(ts.slice(a, ts.indexOf('\n];', a) + 2).replace(/,\s*\]$/, ']'));
assert.ok(rows.length >= 180, 'table has all verbs');
assert.equal(new Set(rows.map((r) => r[0].toLowerCase())).size, rows.length, 'no duplicate verbs');
for (const r of rows) { assert.equal(r.length, 6); assert.ok(r.every((c) => String(c).trim()), `${r[0]} has every column`); assert.match(r[3], /ing$/, `${r[0]} -ing form`); }
const find = (q) => rows.filter((r) => r.join(' ').toLowerCase().includes(q));
assert.ok(find('went').some((r) => r[0] === 'go'), 'search by V2');
assert.ok(find('gone').some((r) => r[0] === 'go'), 'search by V3');
assert.ok(find('يشتري').some((r) => r[0] === 'buy'), 'search by Arabic meaning');
assert.ok(find('running').some((r) => r[0] === 'run'), 'search by -ing');
console.log('verb table checks passed (' + rows.length + ' verbs)');
