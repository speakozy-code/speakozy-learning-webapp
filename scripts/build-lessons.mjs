// Packs all lessons into one file for the server: node scripts/build-lessons.mjs [out.json]
// Publish it from the admin page "ملف الدروس" (it is never part of the public site).
import { writeFileSync } from 'node:fs';
import { packLessons } from './lessons-lib.mjs';
const out = process.argv[2] || 'lessons.json';
const pack = await packLessons();
const text = JSON.stringify(pack);
writeFileSync(out, text);
const by = {};
for (const p of pack.parts) (by[p.kind] ||= [0, 0]), by[p.kind][0]++, (by[p.kind][1] += JSON.stringify(p.data).length);
console.log(`${out}: version ${pack.version}, ${pack.parts.length} parts, ${(text.length / 1e6).toFixed(2)} MB`);
console.table(Object.fromEntries(Object.entries(by).map(([k, [n, c]]) => [k, { parts: n, KB: Math.round(c / 1024) }])));
