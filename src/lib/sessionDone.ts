import type { AppData, Session, User } from '../types';
import { placeTime } from './lessonPlace.ts';
import { getBank } from './questionBank.ts';
import { examState, examTaken, hasExam } from './levelExam.ts';
import { priorFor } from './review.ts';
import { sessionOpen, sessionStatus, wordProgressId, practiceId, COMPLETE_LABEL } from './domain.ts';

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

/** The earlier session of the same level that must be finished first, if any. A session the student already started is never closed again. */
export function blockedBy(data: AppData, s: Session, user: { id: string; role?: string }): Session | null {
  if (user.role === 'admin') return null;
  if (data.progress.some((p) => p.studentId === user.id && p.sessionId === s.id) || data.attempts.some((a) => a.studentId === user.id && a.sessionId === s.id)) return null;
  const bank = getBank(data);
  const before = data.sessions.filter((x) => x.levelId === s.levelId && x.order < s.order).sort((a, b) => b.order - a.order);
  const prev = before.find((x) => (bank.get(x.id)?.session || []).length); // sessions without a quiz cannot hold anyone back
  return prev && !sessionComplete(data, prev, user.id) ? prev : null;
}
/** Where every "continue" button goes: the unfinished session the student was in last, else the first unfinished one he can open. */
export function continueSession(data: AppData, user: User, levelId?: string): Session | undefined {
  const open = data.sessions.filter((s) => s.levelId === levelId).sort((a, b) => a.order - b.order)
    .filter((s) => sessionOpen(user, s, data.levels) && !sessionComplete(data, s, user.id) && !blockedBy(data, s, user));
  const last = (s: Session) => Math.max(placeTime(user.id, s.id),
    ...data.progress.filter((p) => p.studentId === user.id && p.sessionId === s.id).map((p) => Date.parse(p.completedAt) || 0),
    ...data.attempts.filter((a) => a.studentId === user.id && a.sessionId === s.id).map((a) => Date.parse(a.createdAt) || 0));
  return open.map((s) => ({ s, t: last(s) })).reduce<{ s: Session; t: number } | undefined>((best, x) => (!best || x.t > best.t ? x : best), undefined)?.s;
}
/** Sessions of a level, the assessment (its last session) included. */
export const levelSize = (data: AppData, levelId: string) => { const n = data.sessions.filter((s) => s.levelId === levelId).length; return n && hasExam(levelId) ? n + 1 : n; };
export const finishedCount = (data: AppData, levelId: string, studentId: string) => data.sessions.filter((s) => s.levelId === levelId && sessionComplete(data, s, studentId)).length + (hasExam(levelId) && examTaken(data, levelId, studentId) ? 1 : 0);
/** Can the student take the level's assessment now? Every session must be complete, unless the admin opened it for him. */
export function examStatus(data: AppData, user: User, levelId: string) {
  const all = data.sessions.filter((s) => s.levelId === levelId);
  return examState(data, user, levelId, all.length > 0 && all.every((s) => sessionComplete(data, s, user.id)));
}

/** Same as sessionStatus, but a fully finished session reads "مكتمل". */
export function sessionView(data: AppData, s: Session, studentId: string) {
  return sessionComplete(data, s, studentId) ? { key: 'complete', label: COMPLETE_LABEL } : sessionStatus(data, s, studentId);
}
