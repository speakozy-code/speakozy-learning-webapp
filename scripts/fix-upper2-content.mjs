// Builds/updates Upper 2 (l11) sessions 1-7 from scripts/data/upper2-lessons.mjs + upper2-vocab.mjs (Drive decks).
// Run AFTER the grammar files were updated and (once) BEFORE scripts/refresh-level-vocab.mjs l11 upper2-vocab.mjs UPPER2_VOCAB
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { UPPER2 } from './data/upper2-lessons.mjs';
import { UPPER2_VOCAB } from './data/upper2-vocab.mjs';
import { GRAMMAR } from '../src/lib/grammar/index.ts';
import { grammarQuestions } from '../src/lib/grammarQuiz.ts';

const file = fileURLToPath(new URL('../src/lib/driveCurriculum.ts', import.meta.url));
const src = fs.readFileSync(file, 'utf8');
const start = src.indexOf('{', src.indexOf('=')); const end = src.lastIndexOf('}') + 1;
const D = JSON.parse(src.slice(start, end));
const vocab = {};
for (const line of UPPER2_VOCAB.split('\n')) { const [sid, word, type, ar, def, ex] = line.split('|'); (vocab[sid] ||= []).push({ word, type, ar, ex }); }

for (const u of UPPER2) {
  const id = `l11-s${u.n}`; const topic = `SESSION ${u.n} | ${u.title}`;
  const slides = [
    `${topic} | Level 11 | Let's speak English`,
    `Warm Up | ${u.warm.join(' | ')}`,
    `${u.title} | ${u.gram}`,
    `Today's Objectives | 01 Vocabulary: 12 essential words about ${u.ax}. | 02 Grammar: ${u.gram}. | 03 Speaking: talk about ${u.ax}. | 04 Activity: ${u.task.split(' ').slice(0, 3).join(' ')}…`,
    ...vocab[id].map((v) => `${v.word} | Type: ${v.type} | ${v.ex}`),
    `Practice: Vocabulary | ${u.pv.join(' | ')}`,
    `Grammar | ${u.gram}`,
    ...u.rules.map((r, i) => `Rule ${i + 1}: ${r[0]} | ${r[1]} | ${r[2].join(' | ')}`),
    `Practice: Grammar | ${u.pg.join(' | ')}`,
    `Useful Phrases | ${u.useful.join(' | ')}`,
    `Let's Talk | ${u.talk.join(' | ')}`,
    `The Task | ${u.task}`,
    `Game Time | ${u.game}`,
    `Homework | ${u.hw.join(' | ')}`,
  ].map((l, i) => `Slide ${i + 1}: ${l}`).join('\n');
  const gramBody = `${u.gram}.\n${u.rules.map((r) => `${r[0]}: ${r[1]}\n${r[2].map((e) => '• ' + e).join('\n')}`).join('\n')}\nMistakes: ${u.mistakes.map((m) => `${m[0]} → ${m[1]}`).join(' · ')}`;
  const bodies = {
    a: slides,
    b: `${topic}\nWarm-up: ${u.warm.join(' ')}\nObjectives: 12 essential words about ${u.ax} · ${u.gram} · speaking about ${u.ax} · ${u.task.split('.')[0]}.`,
    d: gramBody,
    e: u.useful.concat(u.talk.slice(0, 4)).join('\n'),
    f: u.pv.concat(u.pg).map((l) => `• ${l.replace(/\s*\(([^)]*)\)\s*$/, '')}`).join('\n') + '\nAnswers: ' + u.pv.concat(u.pg).map((l) => (l.match(/\(([^)]*)\)\s*$/) || [])[1]).join(' · '),
    g: u.hw.join('\n'),
    h: `Today we studied ${topic}: 12 essential words about ${u.ax}, ${u.gram}, and a speaking task.`,
  };
  const titles = { a: 'Lesson material (text)', b: 'Warm-up & objectives', c: 'Vocabulary', d: 'Grammar', e: 'Useful language', f: 'Practice exercises', g: 'Homework', h: 'Summary' };
  let s = D.sessions.find((x) => x.id === id);
  if (!s) { s = { id, levelId: 'l11', order: u.n, title: u.title, topic, dueAt: `2026-12-${String(4 + u.n).padStart(2, '0')}T18:00:00.000Z`, sections: [] }; D.sessions.push(s); }
  s.title = u.title; s.topic = topic;
  for (const k of 'abcdefgh') {
    let sec = s.sections.find((z) => z.id === `${id}-${k}`);
    if (!sec) { sec = { id: `${id}-${k}`, title: titles[k], body: '' }; s.sections.push(sec); }
    if (k !== 'c') sec.body = bodies[k];
  }
  s.sections.sort((p, q) => p.id.localeCompare(q.id));
  // questions: keep one short question + regenerate grammar questions from the new grammar
  D.questions = D.questions.filter((q) => !(q.sessionId === id && (q.scope === 'grammar' || q.scope === 'session')));
  D.questions.push({ id: `q-${id}-4`, sessionId: id, levelId: 'l11', scope: 'session', type: 'short', prompt: `Write three sentences about ${u.title} using the new words.`, options: [], correct: '', points: 20 });
  for (const q of grammarQuestions(id, GRAMMAR[id] || [], 4)) D.questions.push({ id: q.id, sessionId: id, levelId: 'l11', scope: 'grammar', type: 'mcq', prompt: q.prompt, options: q.options, correct: q.correct, points: 10 });
}
D.sessions.sort((a, b) => (a.levelId === b.levelId ? a.order - b.order : 0));
const lv = D.levels.find((l) => l.id === 'l11'); if (lv) lv.description = 'Upper Intermediate 2 · happiness, motivation, culture, humour, heroes, drugs & medicine, fashion';
fs.writeFileSync(file, src.slice(0, start) + JSON.stringify(D) + src.slice(end));
console.log('upper2 sessions built:', D.sessions.filter((s) => s.levelId === 'l11').length);
