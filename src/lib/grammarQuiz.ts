import type { GrammarTopic } from './grammar/types.ts';

export interface GeneratedQuestion {
  id: string; scope: 'grammar' | 'word'; type: 'mcq'; prompt: string;
  options: string[]; correct: string; points: number;
}

// Words that are unambiguous "slots" in a sentence: swapping one for another in its group is wrong.
const GROUPS: string[][] = [
  ['am', 'is', 'are'], ['was', 'were'], ['do', 'does', 'did'], ['have', 'has', 'had'],
  ["don't", "doesn't", "didn't"], ["can't", "mustn't", "shouldn't"], ['can', 'could', 'must'],
  ['should', 'must', 'might'], ['my', 'your', 'his', 'our', 'their'], ['who', 'which', 'where'],
  ['much', 'many'], ['some', 'any'], ['for', 'since'], ['a', 'an'], ['this', 'these'], ['that', 'those'],
  ['will', 'would'],
];

export function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function shuffle<T>(arr: T[], seed: string): T[] {
  const a = arr.slice(); let h = hash(seed);
  for (let i = a.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Short answers ("Yes, I am.") are never mixed with full sentences as options: that made questions confusing. */
const isShortAnswer = (t: string) => /^(yes|no)\b/i.test(t.trim());
const strip = (t: string) => t.replace(/^[("'“]+|[.,!?;:)"'”]+$/g, '');

/** The same sentence three ways, only one of them right: swaps one grammar word for others from its group. */
function swapOptions(sentence: string, seed: string): { options: string[]; correct: string } | null {
  const tokens = sentence.split(/\s+/);
  if (tokens.length < 4 || /\s→\s|\(/.test(sentence) || isShortAnswer(sentence)) return null;
  for (let i = 0; i < tokens.length; i++) {
    const raw = strip(tokens[i]); const low = raw.toLowerCase();
    if (low === 'her' || low === 'its') continue;
    if (['do', 'does', 'did'].includes(low) && i !== 0) continue;
    const group = GROUPS.find((g) => g.includes(low));
    if (!group) continue;
    const cap = raw[0] === raw[0].toUpperCase();
    const fix = (w: string) => (cap ? w[0].toUpperCase() + w.slice(1) : w);
    const wrong = shuffle(group.filter((g) => g !== low), seed).slice(0, 2);
    if (wrong.length < 2) continue;
    const make = (w: string) => tokens.map((t, k) => (k === i ? t.replace(raw, fix(w)) : t)).join(' ');
    return { options: shuffle([sentence, ...wrong.map(make)], seed + 'o'), correct: sentence };
  }
  return null;
}

function cloze(sentence: string, seed: string): { prompt: string; correct: string; options: string[] } | null {
  const tokens = sentence.split(/\s+/);
  if (tokens.length < 4 || /\s→\s|\(/.test(sentence)) return null;
  for (let i = 0; i < tokens.length; i++) {
    const raw = strip(tokens[i]); const low = raw.toLowerCase();
    if (low === 'her' || low === 'its') continue;
    // "do" as a main verb ("do our homework") is ambiguous, so only question-initial do/does/did
    if (['do', 'does', 'did'].includes(low) && i !== 0) continue;
    const group = GROUPS.find((g) => g.includes(low));
    if (!group) continue;
    const cap = raw[0] === raw[0].toUpperCase();
    const fix = (w: string) => (cap ? w[0].toUpperCase() + w.slice(1) : w);
    const wrong = shuffle(group.filter((g) => g !== low), seed).slice(0, 2);
    if (!wrong.length) continue;
    const out = tokens.map((t, k) => (k === i ? t.replace(raw, '____') : t)).join(' ');
    const options = shuffle([fix(low), ...wrong.map(fix)], seed + 'o');
    return { prompt: `Choose the missing word: ${out}`, correct: fix(low), options };
  }
  return null;
}

/** Up to `n` grammar questions for a session, built only from the hand-written topics. */
export function grammarQuestions(sessionId: string, topics: GrammarTopic[], n = 4): GeneratedQuestion[] {
  // notes like "(as a question)" inside a mistake pair make an unclear option, so those pairs are skipped
  const pairs = topics.flatMap((t) => t.mistakes).filter(([w, r]) => !/[(→]/.test(w + r));
  const picks: GeneratedQuestion[] = [];
  const clozes: GeneratedQuestion[] = [];
  const taken = new Set<string>();
  pairs.forEach(([wrong, right], i) => {
    const others = pairs.filter((_, k) => k !== i).map((p) => p[0]).filter((w) => isShortAnswer(w) === isShortAnswer(right));
    const opts = [right, wrong, ...shuffle(others, sessionId + i).slice(0, 1)];
    picks.push({ id: `gq-${sessionId}-m${i}`, scope: 'grammar', type: 'mcq', prompt: 'Which sentence is correct?', options: shuffle(opts, sessionId + 'm' + i), correct: right, points: 10 });
    taken.add(right);
  });
  for (const t of topics) for (const ex of t.examples) {
    if (taken.has(ex)) continue;
    const c = cloze(ex, sessionId + ex);
    if (!c) continue;
    taken.add(ex);
    clozes.push({ id: `gq-${sessionId}-c${clozes.length}`, scope: 'grammar', type: 'mcq', prompt: c.prompt, options: c.options, correct: c.correct, points: 10 });
  }
  // Extra formats built only from the hand-written examples/mistakes, used to fill up larger quizzes.
  const wrongs = [...new Set(pairs.map((p) => p[0]))];
  const examples = [...new Set(topics.flatMap((t) => t.examples).filter((ex) => ex.split(/\s+/).length >= 3 && !/\s→\s|\(/.test(ex)))];
  // more "choose the missing word" questions, built from the correct sentences of the common-mistake pairs
  const usedCloze = new Set(clozes.map((c) => c.prompt));
  for (const [, right] of pairs) {
    const c = cloze(right, sessionId + right + 'r');
    if (!c || usedCloze.has(c.prompt)) continue;
    usedCloze.add(c.prompt);
    clozes.push({ id: `gq-${sessionId}-c${clozes.length}`, scope: 'grammar', type: 'mcq', prompt: c.prompt, options: c.options, correct: c.correct, points: 10 });
  }
  // "Fix the mistake": the learner sees the common mistake and picks its correct version
  const fixPicks: GeneratedQuestion[] = [];
  pairs.forEach(([wrong, right], i) => {
    if (isShortAnswer(wrong) !== isShortAnswer(right)) return;
    const sw = swapOptions(right, sessionId + right + 'fx');
    const alt = sw ? sw.options.filter((o) => o !== right && o !== wrong) : [];
    const others = shuffle(pairs.filter((_, k) => k !== i).map((p) => p[0]).filter((w) => w !== wrong && isShortAnswer(w) === isShortAnswer(right)), sessionId + 'fx' + i);
    const bad = [...alt, ...others].slice(0, 2);
    if (bad.length === 2) fixPicks.push({ id: `gq-${sessionId}-fx${i}`, scope: 'grammar', type: 'mcq', prompt: `Fix the mistake: “${wrong}”`, options: shuffle([right, ...bad], sessionId + 'fxo' + i), correct: right, points: 10 });
  });
  const swapPicks: GeneratedQuestion[] = [];
  for (const sent of [...new Set([...pairs.map((p) => p[1]), ...topics.flatMap((t) => t.examples)])]) {
    const w = swapOptions(sent, sessionId + sent + 'sw');
    if (w) swapPicks.push({ id: `gq-${sessionId}-sw${swapPicks.length}`, scope: 'grammar', type: 'mcq', prompt: 'Which sentence is correct?', options: w.options, correct: w.correct, points: 10 });
  }
  const examplePicks: GeneratedQuestion[] = [];
  examples.forEach((ex, i) => {
    const bad = shuffle(wrongs.filter((w) => w !== ex && isShortAnswer(w) === isShortAnswer(ex)), sessionId + 'xp' + i).slice(0, 2);
    if (bad.length === 2) examplePicks.push({ id: `gq-${sessionId}-xp${i}`, scope: 'grammar', type: 'mcq', prompt: 'Which sentence is correct?', options: shuffle([ex, ...bad], sessionId + 'xo' + i), correct: ex, points: 10 });
  });
  // interleave the formats so a quiz is never ten of the same kind; the extra formats only fill the gap
  const out: GeneratedQuestion[] = [];
  const lists = [picks, clozes, fixPicks, examplePicks, swapPicks];
  const seen = new Set<string>();
  for (let i = 0; out.length < n && i < Math.max(...lists.map((l) => l.length)); i++) {
    for (const list of lists) {
      const q = list[i];
      if (q && out.length < n && !seen.has(q.prompt + '|' + q.correct)) { seen.add(q.prompt + '|' + q.correct); out.push(q); }
    }
  }
  return out;
}
