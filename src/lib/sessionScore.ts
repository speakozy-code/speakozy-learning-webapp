import type { AppData, Session } from '../types';
import { lessonScore } from './domain.ts';
import { labForLevel, labPartsForSession } from './pronunciationLabs.ts';

/** The /100 lesson score of a session (sessions without a pronunciation part have a lower maximum). Read-only. */
export function sessionScore(data: AppData, s: Session, studentId: string) {
  const lab = labForLevel(data.levels.find((l) => l.id === s.levelId)?.title);
  const siblings = data.sessions.filter((x) => x.levelId === s.levelId).sort((a, b) => a.order - b.order);
  const parts = lab ? labPartsForSession(siblings.findIndex((x) => x.id === s.id), siblings.length) : [];
  return lessonScore(data, studentId, s.id, undefined, parts.some((p) => p.kind === 'rule'));
}

export const WEEK_GOAL = 3;
/** Lessons whose session quiz was graded in the last 7 days. */
export function lessonsThisWeek(data: AppData, studentId: string) {
  const from = Date.now() - 7 * 864e5;
  return new Set(data.scores.filter((x) => x.studentId === studentId && String(x.refId || '').startsWith('sessionquiz-') && new Date(x.createdAt).getTime() >= from).map((x) => x.refId)).size;
}
