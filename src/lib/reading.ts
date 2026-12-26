/** The reading section: the paragraph every session already has, plus one longer story per level. */
import { MORE } from './content/more';
import { STORIES } from './content/stories.ts';
import { shuffle } from './grammarQuiz.ts';
import type { AppData, DictionaryEntry } from '../types';

export interface ReadingText { key: string; title: string; text: string; highlight: string[]; questions: { q: string; options: string[]; correct: string }[] }

/** key = a session id ("l3-s1") or "story-<level id>". */
export function readingText(key: string): ReadingText | null {
  const story = key.startsWith('story-') ? STORIES[key.slice(6)] : undefined;
  const r = story ? { ...story, highlight: [] as string[] } : MORE[key]?.reading;
  if (!r) return null;
  return { key, title: r.title, text: r.text, highlight: r.highlight, questions: r.questions.map((q, i) => ({ q: q.q, options: shuffle([...q.options], `${key}:${i}`), correct: q.options[q.answer] })) };
}
export const readId = (userId: string, key: string) => `read-${userId}-${key}`;
/** "read:<key>:<right>/<all>" on a progress record without a session, so it never touches lesson progress or points. */
export function readScore(data: AppData, userId: string, key: string): string | null {
  const p = data.progress.find((x) => x.id === readId(userId, key));
  return p ? p.sectionId.split(':').pop() || null : null;
}

/** Forms to try for a tapped word: "stories" → story, "stopped" → stop, "making" → make. */
export function baseForms(raw: string): string[] {
  const w = raw.toLowerCase().replace(/[’‘]/g, "'").replace(/'(s|re|ll|ve|d|m)$/, '').replace(/^'|'$/g, '');
  const out = [w];
  const add = (x: string) => { if (x.length > 1 && !out.includes(x)) out.push(x); };
  if (/ies$/.test(w)) add(w.replace(/ies$/, 'y'));
  if (/(s|x|z|ch|sh|o)es$/.test(w)) add(w.replace(/es$/, ''));
  if (/[^s]s$/.test(w)) add(w.slice(0, -1));
  if (/ied$/.test(w)) add(w.replace(/ied$/, 'y'));
  for (const end of ['ed', 'ing']) if (w.endsWith(end) && w.length > end.length + 2) {
    const b = w.slice(0, -end.length);
    if (/([bdgklmnprt])\1$/.test(b)) add(b.slice(0, -1));
    add(b); add(b + 'e');
  }
  return out;
}
/** The app's own dictionary first, in any form of the word. */
export function localWord(raw: string, dict: DictionaryEntry[]): DictionaryEntry | undefined {
  for (const f of baseForms(raw)) { const hit = dict.find((d) => !d.hidden && d.word.toLowerCase() === f); if (hit) return hit; }
  return undefined;
}
