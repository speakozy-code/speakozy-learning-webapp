import type { AppData, Question, User } from '../types';
import { LEVEL_EXAMS, type ExamRow } from './content/levelExams.ts';
import { shuffle } from './grammarQuiz.ts';
import { levelFullyOpen } from './domain.ts';

/** `sid` = the session the question reviews (its rule is shown next to a mistake). */
export type ExamQuestion = Question & { sid: string };
export const examPlaceId = (levelId: string) => `exam-${levelId}`;
export const examAttemptId = (levelId: string, questionId: string) => `exam:${levelId}:${questionId}`;
export const hasExam = (levelId?: string) => !!levelId && !!LEVEL_EXAMS[levelId];

const cache = new Map<string, ExamQuestion[]>();
/** The 30 questions of a level: 15 grammar, then 15 words. Same questions for every student; the choices are shuffled once. */
export function examQuestions(levelId: string): ExamQuestion[] {
  const exam = LEVEL_EXAMS[levelId];
  if (!exam) return [];
  if (!cache.has(levelId)) {
    const build = (rows: ExamRow[], kind: 'g' | 'w') => rows.map(([n, prompt, correct, ...wrong], i): ExamQuestion => ({
      id: `ex-${levelId}-${kind}${i + 1}`, sessionId: '', levelId, sid: `${levelId}-s${n}`, scope: kind === 'g' ? 'grammar' : 'word', type: 'mcq',
      prompt, correct, options: shuffle([correct, ...wrong], `ex-${levelId}-${kind}${i}`), points: 1,
    }));
    cache.set(levelId, [...build(exam.grammar, 'g'), ...build(exam.words, 'w')]);
  }
  return cache.get(levelId)!;
}

export const examTaken = (data: Pick<AppData, 'attempts'>, levelId: string, studentId: string) =>
  data.attempts.some((a) => a.studentId === studentId && a.questionId.startsWith(`exam:${levelId}:`));
/** Right answers of a finished assessment, or null when it was not taken. */
export function examResult(data: Pick<AppData, 'attempts'>, levelId: string, studentId: string) {
  if (!examTaken(data, levelId, studentId)) return null;
  const right = new Set(data.attempts.filter((a) => a.studentId === studentId && a.autoScore > 0).map((a) => a.questionId));
  const qs = examQuestions(levelId);
  return { score: qs.filter((q) => right.has(examAttemptId(levelId, q.id))).length, max: qs.length };
}
/** The admin opened this level's assessment for the student although his sessions are not finished. */
export const examException = (user: Pick<User, 'examOpenLevelIds'>, levelId: string) => (user.examOpenLevelIds || []).includes(levelId);

/** done = already taken (review only) · closed = not his level / no subscription · sessions = sessions still missing · open */
export function examState(data: AppData, user: User, levelId: string, sessionsFinished: boolean): 'done' | 'closed' | 'sessions' | 'open' {
  if (examTaken(data, levelId, user.id)) return 'done';
  if (user.role === 'admin' || examException(user, levelId)) return 'open';
  const level = data.levels.find((l) => l.id === levelId);
  if (!level || !levelFullyOpen(user, level, data.levels)) return 'closed';
  return sessionsFinished ? 'open' : 'sessions';
}
