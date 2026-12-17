// Applies the new E3 session 1 ("A Bad Day") title and lesson text from scripts/data/e3-s1-lessons.mjs.
// Run AFTER `node scripts/refresh-e3.mjs l3-s1` (which rebuilds the vocabulary and word questions).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { E3_S1_TITLE, E3_S1_TEXT, E3_S1_SECTIONS } from './data/e3-s1-lessons.mjs';
const file = fileURLToPath(new URL('../src/lib/driveCurriculum.ts', import.meta.url));
const src = fs.readFileSync(file, 'utf8');
const start = src.indexOf('{', src.indexOf('=')); const end = src.lastIndexOf('}') + 1;
const D = JSON.parse(src.slice(start, end));
const id = 'l3-s1';
const s = D.sessions.find((x) => x.id === id);
[s.title, s.topic] = E3_S1_TITLE;
s.sections.find((z) => z.id === `${id}-a`).body = E3_S1_TEXT;
for (const [k, text] of Object.entries(E3_S1_SECTIONS)) {
  const sec = s.sections.find((z) => z.id === `${id}-${k}`); if (sec) sec.body = text;
}
for (const q of D.questions) if (q.sessionId === id && q.scope === 'session') q.prompt = q.prompt.replace(/Weekend break/i, 'A bad day');
fs.writeFileSync(file, src.slice(0, start) + JSON.stringify(D) + src.slice(end));
console.log('E3 session 1 applied:', s.title, '|', D.questions.filter((q) => q.sessionId === id).map((q) => q.scope).join(','));
