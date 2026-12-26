// Runs after every build: the published files must not contain lesson content (it is sent by the server to the accounts that may open it).
import { readdirSync, readFileSync } from 'node:fs';
import { packLessons } from './lessons-lib.mjs';
const dir = new URL('../dist/', import.meta.url);
const files = readdirSync(dir, { recursive: true }).map(String);
// the text of every published script, with escapes undone so a quote or an Arabic letter cannot hide a match
const plain = (t) => t.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(['"`])/g, '$1').replace(/\\n/g, '\n');
const text = files.filter((f) => /\.(js|html|json|css|txt)$/.test(f)).map((f) => plain(readFileSync(new URL(f, dir), 'utf8'))).join('\n');
const { parts } = await packLessons();
const strings = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []);
const closed = parts.filter((p) => ['lesson', 'task', 'level', 'pdf', 'talk', 'col', 'words'].includes(p.kind));
// general word definitions shown to everybody are fine
const general = plain(readFileSync(new URL('../src/lib/wordMeanings.ts', import.meta.url), 'utf8'));
const leaks = new Map();
let checked = 0;
for (const p of closed) for (const s of new Set(strings(p.data))) {
  // sentences long enough to be lesson text, the video ids and the PDF links
  const video = p.data.video?.youtubeId === s;
  if (!(s.length >= 40 || video) || /^https:\/\/www\.youtube\.com\/(results|@)/.test(s)) continue;
  if (general.includes(s)) continue;
  checked++;
  if (text.includes(s)) leaks.set(s, `${p.kind} ${p.id}`);
}
const pdfs = files.filter((f) => /\.pdf$/i.test(f));
if (leaks.size || pdfs.length) {
  console.error(`✗ ${leaks.size} lesson texts and ${pdfs.length} PDF files would be published:`);
  for (const [s, where] of [...leaks].slice(0, 15)) console.error(`  ${where}: ${s.slice(0, 90)}`);
  process.exit(1);
}
console.log(`✓ no lesson content in the published files (${checked} texts checked)`);
