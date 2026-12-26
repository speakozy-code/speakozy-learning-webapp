import type { AppData } from '../types';
import type { GeneratedQuestion } from './grammarQuiz.ts';
import { BANK, lessonsRevision, type SessionBank } from './lessons.ts';

export type { SessionBank } from './lessons.ts';
export const GRAMMAR_PRACTICE_SIZE = 10;
export const SESSION_QUIZ_SIZE = 20;
export const SPEAKING_SIZE = 10;
export const WORD_QUIZ_SIZE = 8;

export const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();
/** Two questions are the same when they ask the same thing with the same choices. */
export const questionKey = (q: { prompt: string; options?: string[]; correct?: any }) =>
  norm(q.prompt) + '||' + (q.options || []).map(norm).sort().join('|');

let cache: { questions: any; revision: number; bank: Map<string, SessionBank> } | null = null;

/**
 * The quizzes of every session. They are built once, when the lessons are packed (buildBank.ts), so the page and the server's answer key
 * always hold the same questions. The admin's own questions come first and the ones he hid are left out.
 */
export function getBank(data: Partial<Pick<AppData, 'questions'>>): Map<string, SessionBank> {
  if (cache && cache.questions === data.questions && cache.revision === lessonsRevision) return cache.bank;
  const own = (data.questions || []).filter((q) => q.admin);
  const hidden = new Set(own.filter((q) => q.hide).map((q) => q.hide as string));
  const bank = new Map<string, SessionBank>();
  for (const [sid, b] of Object.entries(BANK)) {
    const mine = own.filter((q) => !q.hide && q.sessionId === sid && q.type === 'mcq');
    if (!mine.length && !hidden.size) { bank.set(sid, b); continue; }
    const merge = (scope: string, base: GeneratedQuestion[]) => {
      const extra = mine.filter((q) => q.scope === scope).map((q) => ({ id: q.id, scope: scope === 'grammar' ? 'grammar' : 'word', type: 'mcq', prompt: q.prompt, options: q.options, correct: String(Array.isArray(q.correct) ? q.correct[0] : q.correct), points: q.points || 10 }) as GeneratedQuestion);
      return [...extra, ...base.filter((q) => !hidden.has(q.id))].slice(0, Math.max(base.length, extra.length));
    };
    bank.set(sid, { ...b, grammar: merge('grammar', b.grammar), words: merge('word', b.words), session: merge('session', b.session) });
  }
  cache = { questions: data.questions, revision: lessonsRevision, bank };
  return bank;
}
