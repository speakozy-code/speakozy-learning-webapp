import type { AppData, Session } from '../types';
import { getBank } from './questionBank';
import { priorFor } from './review';
import { sessionStatus, wordProgressId, practiceId, COMPLETE_LABEL } from './domain';

/**
 * A session is complete once the student studied every word and took each of its quizzes
 * (words quiz, grammar practice and the final session quiz). Everything they answered stays saved:
 * a complete session is only reviewed, never redone.
 */
export function sessionComplete(data: AppData, s: Session, studentId: string): boolean {
  const bank = getBank(data).get(s.id);
  const sessionQuiz = bank?.session || [];
  if (!sessionQuiz.length) return false;
  const words = data.dictionary.filter((w) => (w.sessionIds || []).includes(s.id));
  const done = new Set(data.progress.filter((p) => p.studentId === studentId && p.sessionId === s.id).map((p) => p.sectionId));
  if (!words.every((w) => done.has(wordProgressId(w.word)))) return false;
  if (!priorFor(data, studentId, sessionQuiz as any, (q) => [q.id])) return false;
  const wordQs = bank?.words || [];
  if (wordQs.length && !priorFor(data, studentId, wordQs as any, (q) => [`wordquiz:${s.id}:${q.id}`])) return false;
  const grammar = bank?.grammar?.length ? bank.grammar : data.questions.filter((q) => q.sessionId === s.id && !q.admin && q.scope === 'grammar');
  if (grammar.length && !priorFor(data, studentId, grammar as any, (q) => [`gq:${s.id}:${q.id}`, practiceId('grammar', s.id, Number(String(q.id).split('-').pop()) || 1)])) return false;
  return true;
}

/** Same as sessionStatus, but a fully finished session reads "مكتمل". */
export function sessionView(data: AppData, s: Session, studentId: string) {
  return sessionComplete(data, s, studentId) ? { key: 'complete', label: COMPLETE_LABEL } : sessionStatus(data, s, studentId);
}
