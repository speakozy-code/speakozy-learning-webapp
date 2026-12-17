// Re-imports the E3 (l3) vocabulary, titles and PDF names from the Drive decks of Dec 2026. Safe to re-run. Usage: node scripts/refresh-e3.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { E3_VOCAB } from './data/e3-vocab.mjs';
import { wordQuizItems } from '../src/lib/sessionQuizzes.ts';

const file = fileURLToPath(new URL('../src/lib/driveCurriculum.ts', import.meta.url));
const src = fs.readFileSync(file, 'utf8');
const start = src.indexOf('{', src.indexOf('=')); const end = src.lastIndexOf('}') + 1;
const D = JSON.parse(src.slice(start, end));
const slug = (w) => w.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// optional first argument limits the refresh to one session, e.g. `node scripts/refresh-e3.mjs l3-s1`
const ONLY = process.argv[2];
const IDS = ONLY ? [ONLY] : ['l3'].flatMap((l) => [1, 2, 3, 4, 5, 6, 7].map((n) => `${l}-s${n}`));
const lvl = (sid) => sid.split('-')[0];

// keep pronunciation data of the old cards
const oldByWord = new Map();
for (const w of D.dictionary) if ((w.sessionIds || []).some((i) => IDS.includes(i))) oldByWord.set(`${lvl((w.sessionIds || [])[0])}|${w.word.toLowerCase().replace(/[^a-z]/g, '')}`, w);

D.dictionary = D.dictionary.filter((w) => !(w.sessionIds || []).every((id) => IDS.includes(id)));
for (const w of D.dictionary) w.sessionIds = (w.sessionIds || []).filter((id) => !IDS.includes(id));
const added = new Map();
for (const line of E3_VOCAB.split('\n')) {
  const [sid, word, type, arabic, def, ex] = line.split('|');
  if (!IDS.includes(sid)) continue;
  const key = `${lvl(sid)}|${word.toLowerCase()}`;
  if (added.has(key)) { added.get(key).sessionIds.push(sid); continue; }
  const old = oldByWord.get(`${lvl(sid)}|${word.toLowerCase().replace(/[^a-z]/g, '')}`);
  const entry = { id: `dict-${sid}-${slug(word)}`, word, meaning: arabic, type, examples: [ex], arabic, ...(old?.phonetic ? { phonetic: old.phonetic } : {}), ...(old?.audioUrl ? { audioUrl: old.audioUrl } : {}), definitions: [def], source: 'manual', sessionIds: [sid] };
  added.set(key, entry); D.dictionary.push(entry);
}

for (const s of D.sessions.filter((x) => IDS.includes(x.id))) {
  const words = [...added.values()].filter((w) => w.sessionIds.includes(s.id));
  const c = s.sections.find((z) => z.id === `${s.id}-c`);
  const body = words.map((w) => `${w.word} — ${w.arabic}`).join('\n');
  if (c) c.body = body; else s.sections.push({ id: `${s.id}-c`, title: 'Vocabulary', body });
}

// word questions: same number per session as before, rebuilt from the new words
const levelOf = Object.fromEntries(D.sessions.map((x) => [x.id, x.levelId]));
const count = {};
for (const q of D.questions) if (IDS.includes(q.sessionId) && q.scope === 'word') count[q.sessionId] = (count[q.sessionId] || 0) + 1;
D.questions = D.questions.filter((q) => !(IDS.includes(q.sessionId) && q.scope === 'word'));
for (const s of D.sessions.filter((x) => IDS.includes(x.id))) {
  const words = D.dictionary.filter((w) => (w.sessionIds || []).includes(s.id));
  wordQuizItems(words, s.id, D.dictionary).slice(0, count[s.id] || 5).forEach((q) => D.questions.push({ id: q.id, sessionId: s.id, levelId: levelOf[s.id], scope: 'word', type: 'mcq', prompt: q.prompt, options: q.options, correct: q.correct, points: 10 }));
}
fs.writeFileSync(file, src.slice(0, start) + JSON.stringify(D) + src.slice(end));
const per = {}; D.dictionary.forEach((w) => (w.sessionIds || []).forEach((i) => (per[i] = (per[i] || 0) + 1)));
console.log(IDS.map((i) => `${i}:${per[i]}w/${D.questions.filter((q) => q.sessionId === i && q.scope === 'word').length}q`).join(' '));
