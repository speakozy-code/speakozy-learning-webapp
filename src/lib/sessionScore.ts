import type { AppData, Session } from '../types';
import { lessonScore, stepSeenId } from './domain.ts';
import { PRON_LESSONS } from './content/pronLessons.ts';

/** The /100 lesson score of a session (sessions without a pronunciation part have a lower maximum). Read-only. */
export function sessionScore(data: AppData, s: Session, studentId: string) {
  const pron = PRON_LESSONS[s.id];
  const done = (id: string) => data.progress.some((p) => p.studentId === studentId && p.sessionId === s.id && p.sectionId === id);
  // finished when this session had no pronunciation questions yet: they do not lower a score he already has
  const before = s.order >= 5 && !done(`pron:${s.id}`) && (done(stepSeenId(s.id, 'pronunciation')) || data.scores.some((x) => x.studentId === studentId && x.refId === `sessionquiz-${s.id}-${studentId}`));
  return lessonScore(data, studentId, s.id, undefined, !!pron && !before);
}

export const WEEK_GOAL = 3;
/** Lessons whose session quiz was graded in the last 7 days. */
export function lessonsThisWeek(data: AppData, studentId: string) {
  const from = Date.now() - 7 * 864e5;
  return new Set(data.scores.filter((x) => x.studentId === studentId && String(x.refId || '').startsWith('sessionquiz-') && new Date(x.createdAt).getTime() >= from).map((x) => x.refId)).size;
}
