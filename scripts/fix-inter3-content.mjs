// Applies Inter 3 (l6) titles + lesson text from scripts/data/inter3-lessons.mjs.
// Run AFTER scripts/refresh-level-vocab.mjs l6 inter3-vocab.mjs INTER3_VOCAB.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { INTER3_TITLES, INTER3_LESSON_TEXT, INTER3_SECTIONS } from './data/inter3-lessons.mjs';
const file = fileURLToPath(new URL('../src/lib/driveCurriculum.ts', import.meta.url));
const src = fs.readFileSync(file, 'utf8');
const start = src.indexOf('{', src.indexOf('=')); const end = src.lastIndexOf('}') + 1;
const D = JSON.parse(src.slice(start, end));
for (const [id, [title, topic]] of Object.entries(INTER3_TITLES)) {
  const s = D.sessions.find((x) => x.id === id); s.title = title; s.topic = topic;
  const b = s.sections.find((z) => z.id === `${id}-b`); if (b && !INTER3_SECTIONS[id]?.b) b.body = `SESSION ${s.order} | ${title}`;
  const h = s.sections.find((z) => z.id === `${id}-h`); if (h && !INTER3_SECTIONS[id]?.h) h.body = `Today we studied SESSION ${s.order} | ${title}.`;
}
for (const [id, body] of Object.entries(INTER3_LESSON_TEXT)) {
  const s = D.sessions.find((x) => x.id === id);
  s.sections.find((z) => z.id === `${id}-a`).body = body;
}
for (const [id, secs] of Object.entries(INTER3_SECTIONS)) {
  const s = D.sessions.find((x) => x.id === id);
  for (const [k, text] of Object.entries(secs)) { const sec = s.sections.find((z) => z.id === `${id}-${k}`); if (sec) sec.body = text; }
}
fs.writeFileSync(file, src.slice(0, start) + JSON.stringify(D) + src.slice(end));
console.log('inter3 titles + lesson text applied');
