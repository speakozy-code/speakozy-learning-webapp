// Applies Inter 2 (l5) titles + lesson text for sessions 6-7 from scripts/data/inter2-lessons.mjs.
// Run AFTER scripts/refresh-level-vocab.mjs l5 inter2-vocab.mjs INTER2_VOCAB.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { INTER2_TITLES, INTER2_LESSON_TEXT, INTER2_SECTIONS } from './data/inter2-lessons.mjs';
const file = fileURLToPath(new URL('../src/lib/driveCurriculum.ts', import.meta.url));
const src = fs.readFileSync(file, 'utf8');
const start = src.indexOf('{', src.indexOf('=')); const end = src.lastIndexOf('}') + 1;
const D = JSON.parse(src.slice(start, end));
for (const [id, [title, topic]] of Object.entries(INTER2_TITLES)) {
  const s = D.sessions.find((x) => x.id === id); s.title = title; s.topic = topic;
}
for (const [id, body] of Object.entries(INTER2_LESSON_TEXT)) {
  const s = D.sessions.find((x) => x.id === id);
  const a = s.sections.find((z) => z.id === `${id}-a`); a.body = body;
  for (const [k, text] of Object.entries(INTER2_SECTIONS[id])) {
    const sec = s.sections.find((z) => z.id === `${id}-${k}`); if (sec) sec.body = text;
  }
}
fs.writeFileSync(file, src.slice(0, start) + JSON.stringify(D) + src.slice(end));
console.log('inter2 titles + lesson text applied');
