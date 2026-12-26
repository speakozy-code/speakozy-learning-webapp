/** Simple checks the app can make by itself on a student's writing. They point at things to look at; they never give points. */
const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** Common irregular forms of the verbs used in the tasks. */
const IRREGULAR: Record<string, string[]> = { forget: ['forgot', 'forgotten'], break: ['broke', 'broken'], wake: ['woke', 'woken'], get: ['got', 'gotten'], go: ['went', 'gone', 'goes'], fall: ['fell', 'fallen'], give: ['gave', 'given'], win: ['won'], take: ['took', 'taken'], overcome: ['overcame'], meet: ['met'], hang: ['hung'], deal: ['dealt'], cut: ['cut'], phase: ['phased'], dwell: ['dwelt'] };
const LOOSE = new Set(['my', 'your', 'his', 'her', 'our', 'their', 'a', 'an', 'the']);

const tokenIs = (token: string, word: string): boolean => {
  if (token === word || IRREGULAR[word]?.includes(token)) return true;
  const stem = word.length > 4 ? word.replace(/(e|y)$/, '') : word;
  return token.startsWith(stem) && token.length - stem.length <= 5;
};
/** True when the word or phrase (in any common form) appears in the text. "up / down" words of a phrase may be apart: "cheer me up". */
export function usesWord(text: string, phrase: string): boolean {
  const tokens = norm(text).split(' ');
  const parts = norm(phrase).split(' ').filter((p) => !LOOSE.has(p));
  return tokens.some((t, i) => tokenIs(t, parts[0]) && parts.slice(1).every((p) => tokens.slice(i + 1, i + 6).some((x) => tokenIs(x, p))));
}

export function sentences(text: string): string[] {
  return text.split(/\n+/).flatMap((l) => l.replace(/\b(Mr|Mrs|Ms|Dr)\./g, '$1').replace(/(\d)\.(\d)/g, '$1,$2').split(/(?<=[.!?])["'”]?\s+/)).map((s) => s.trim()).filter((s) => /[A-Za-z]{2}/.test(s));
}

export interface WritingCheck { id: 'length' | 'words' | 'capital' | 'end' | 'i' | 'arabic'; ok: boolean; items: string[] }
export function checkWriting(text: string, min: number, words: string[]): WritingCheck[] {
  const list = sentences(text);
  const lines = text.split(/\n+/).map((l) => l.trim()).filter((l) => /[A-Za-z]{2}/.test(l));
  const missing = words.filter((w) => !usesWord(text, w));
  const small = list.filter((s) => /^["'“]?[a-z]/.test(s));
  const open = lines.filter((l) => l.split(/\s+/).length > 3 && !/^subject:/i.test(l) && !/[.!?:,]["'”)]?$/.test(l));
  return [
    { id: 'length', ok: list.length >= min, items: [] },
    ...(words.length ? [{ id: 'words' as const, ok: !missing.length, items: missing }] : []),
    { id: 'capital', ok: !small.length, items: small.map((s) => s.slice(0, 40)) },
    { id: 'end', ok: !open.length, items: open.map((l) => '…' + l.slice(-40)) },
    { id: 'i', ok: !/(^|[\s"'“(])i(?=[\s'’.,!?]|$)/.test(text), items: [] },
    ...(/[\u0600-\u06FF]/.test(text) ? [{ id: 'arabic' as const, ok: false, items: [] }] : []),
  ];
}

/** What is saved for one piece of writing. */
export interface WritingEntry { draft: string; final?: string }
export const writingQuestionId = (key: string) => `writing:${key}`;
export function parseEntry(answer?: string): WritingEntry | null {
  try { const e = JSON.parse(answer || ''); return e && typeof e.draft === 'string' ? e : null; } catch { return null; }
}
