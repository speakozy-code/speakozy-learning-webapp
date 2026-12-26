import type { AppData, Question, User } from '../types';
import type { ExamRow } from './content/levelExams.ts';
import { LEVEL_EXAMS, LEVEL_EXAM_WHY, lessonsRevision } from './lessons.ts';
import { tr } from './i18n/index.ts';
import { englishMeaning } from './reasons.ts';
import { shuffle } from './grammarQuiz.ts';
import { levelFullyOpen } from './domain.ts';

/** `sid` = the session the question reviews (its rule is shown next to a mistake). */
export type ExamQuestion = Question & { sid: string };
export const examPlaceId = (levelId: string) => `exam-${levelId}`;
export const examAttemptId = (levelId: string, questionId: string) => `exam:${levelId}:${questionId}`;
export const hasExam = (levelId?: string) => !!levelId && !!LEVEL_EXAMS[levelId];

const cache = new Map<string, ExamQuestion[]>();
let cacheOf = -1;
/** The 30 questions of a level: 15 grammar, then 15 words. Same questions for every student; the choices are shuffled once. */
export function examQuestions(levelId: string): ExamQuestion[] {
  const exam = LEVEL_EXAMS[levelId];
  if (!exam) return [];
  if (cacheOf !== lessonsRevision) { cache.clear(); cacheOf = lessonsRevision; }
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
type Word = { word: string; arabic?: string; meaning?: string; definitions?: string[]; examples?: string[]; sessionIds?: string[] };
const clean = (t: string) => t.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z' ]+/g, ' ').replace(/\b(a|an|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
const stem = (t: string) => clean(t).split(' ').map((w) => w.replace(/'s$/, '').replace(/(ing|ed|es|s|d|e)$/, '')).join(' ');
/** The taught entry behind an answer: the reviewed session first; "takes after" finds "Take after", "France" finds "France / French". */
export function taughtWord(text: string, sid: string, dictionary: Word[]): Word | undefined {
  const own = dictionary.filter((d) => (d.sessionIds || []).includes(sid));
  const parts = (d: Word) => [d.word, ...d.word.split(/[/,]/)];
  for (const list of [own, dictionary]) for (const f of [clean, stem]) { const hit = list.find((d) => parts(d).some((p) => f(p) === f(text))); if (hit) return hit; }
  const t = stem(text);
  return own.find((d) => parts(d).some((p) => ` ${stem(p)} `.includes(` ${t} `) || ` ${t} `.includes(` ${stem(p)} `)));
}
/** Explanation shown under a mistake: the full sentence, then the rule (grammar) or the meanings of the right and the chosen word. */
export function examWhy(q: ExamQuestion, answer: string, dictionary: Word[]): string {
  const right = String(q.correct);
  const full = q.prompt.replace('___', right);
  if (q.scope === 'grammar') return [tr('📝 الجملة كاملة:'), full, tr('السبب:'), LEVEL_EXAM_WHY[q.levelId][Number(q.id.split('-g')[1]) - 1]].join('\n');
  const mean = (d?: Word) => d?.arabic || d?.meaning || '';
  const a = taughtWord(right, q.sid, dictionary), b = taughtWord(answer, q.sid, dictionary);
  if (q.levelId !== 'l1') return [tr('📝 الجملة كاملة:'), full, englishMeaning(a)[0], b !== a && englishMeaning(b)[0]].filter(Boolean).join('\n');
  return [tr('📝 الجملة كاملة:'), full, mean(a) && [tr('معنى الكلمة:'), a!.word, mean(a)].join('\n'), mean(b) && b !== a && [tr('أما الكلمة اللي اخترتها فمعناها:'), b!.word, mean(b)].join('\n')].filter(Boolean).join('\n');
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
