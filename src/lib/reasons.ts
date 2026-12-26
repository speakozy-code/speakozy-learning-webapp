import { tr } from './i18n/index.ts';
import { grammarFor } from './grammar/index.ts';
import { CUSTOM_WHY } from './content/gq/why.ts';

const STOP = new Set(['the', 'and', 'for', 'with', 'verb', 'form', 'forms', 'questions', 'question', 'negative', 'positive', 'vs', 'simple']);
const tokens = (t: string) => t.toLowerCase().split(/[^a-z']+/).filter((w) => (w.length >= 3 || w === 'an') && !STOP.has(w));

/** The "📌 القاعدة" part of a topic's detailed Arabic explanation (it may run over several lines). */
function ruleLines(ar: string): string {
  const all = ar.split('\n');
  const from = Math.max(0, all.findIndex((l) => l.startsWith('📌')));
  const to = all.findIndex((l, i) => i > from && /^(🎯|💡|⚠)/u.test(l));
  return all.slice(from, to < 0 ? undefined : to).join('\n').replace(/^📌\s*(القاعدة:)?\s*/, '');
}

/** "Drawback" means: a problem or disadvantage + a sentence. */
export function englishMeaning(d?: { word: string; definitions?: string[]; examples?: string[] }): string[] {
  const ar = /[\u0600-\u06FF]/;
  const def = (d?.definitions || []).find((x) => x && !ar.test(x)), ex = (d?.examples || []).find((x) => x && !ar.test(x));
  return [def && `“${d!.word}” means: ${def}`, ex && `Example: ${ex}`].filter(Boolean) as string[];
}

/** Arabic reason shown after a wrong answer: the correct answer + the rule (or the word's meaning). */
export function whyWrong(q: { id: string; prompt: string; correct: any; scope?: string }, sessionId: string, dictionary: { word: string; arabic?: string; meaning?: string; definitions?: string[]; examples?: string[] }[] = []): string {
  const correct = Array.isArray(q.correct) ? q.correct.join(' / ') : String(q.correct);
  if (q.scope === 'word') {
    // the word the question is about: named in its id, else the answer itself, else a whole word of the prompt
    const prompt = ` ${q.prompt.toLowerCase().replace(/[^a-z']+/g, ' ')} `;
    const entry = dictionary.find((d) => d.word && q.id.endsWith('-' + d.word)) || dictionary.find((d) => d.word?.toLowerCase() === correct.toLowerCase())
      || dictionary.find((d) => d.word && prompt.includes(` ${d.word.toLowerCase()} `));
    // only the first level explains words in Arabic; the others use the English definition and an example
    if (!/^l1-/.test(sessionId)) return [tr('✅ الإجابة الصح:'), correct, ...englishMeaning(entry)].join('\n');
    const mean = entry?.arabic || entry?.meaning || '';
    return [tr('✅ الإجابة الصح:'), correct, ...(mean && mean !== correct ? [tr('معنى الكلمة:'), entry!.word, mean] : [])].join('\n');
  }
  const topics = grammarFor(sessionId);
  const hay = (q.prompt + ' ' + correct).toLowerCase();
  const scored = topics.map((t) => ({ t, score: tokens(t.title + ' ' + t.formula).filter((w) => hay.includes(w)).length }));
  const articleQ = /\b(a|an)\s+[a-z]/.test(String(correct).toLowerCase()) && /\b(a|an)\b/.test(String(correct).toLowerCase().split(' ')[0]);
  const article = articleQ ? topics.find((t) => /^a\s*\/\s*an/i.test(t.title)) : undefined;
  const best = article ? { t: article } : scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score)[0];
  // never dump every rule of the session: no clear match means no rule line (unless the session has a single topic)
  const picked = best ? [best.t] : topics.length === 1 ? topics : [];
  const rules = picked.map((t) => ruleLines(t.ar)).join('\n');
  // the full sentence with the right answer in place (only for fill-in-the-blank prompts)
  const full = /_{2,}/.test(q.prompt) ? q.prompt.replace(/\s*\([^)]*\)\s*$/, '').replace(/_{2,}/, correct.split(' / ')[0]).trim() : '';
  const custom = CUSTOM_WHY[q.prompt];
  if (custom) return [tr('✅ الإجابة الصح:'), correct, ...(full ? [tr('📝 الجملة كاملة:'), full] : []), tr('السبب:'), custom].filter(Boolean).join('\n');
  return [
    tr('✅ الإجابة الصح:'), correct,
    ...(full ? [tr('📝 الجملة كاملة:'), full] : []),
    ...(rules ? [tr('السبب:'), rules] : []),
  ].filter(Boolean).join('\n');
}
