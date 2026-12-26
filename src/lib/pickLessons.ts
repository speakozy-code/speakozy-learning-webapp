/** Which parts an account receives: the same rules as load_lessons() on the server. Used by the demo build and the tests, never by the live app. */
import type { User } from '../types';
import type { Part } from './content/parts.ts';
import type { LessonPayload } from './lessons.ts';
import { levelFullyOpen, pickableLevels, withExpiry } from './domain.ts';

export function pickLessons(parts: Part[], user0: User, levels: { id: string; order: number }[], examsTaken: string[] = []): LessonPayload {
  const user = withExpiry(user0), admin = user.role === 'admin', sub = admin || user.subscribed !== false;
  const open = new Set(levels.filter((l) => levelFullyOpen(user, l, levels)).map((l) => l.id));
  const own = new Set(pickableLevels(user, levels).map((l) => l.id));
  const exams = new Set([...(user.examOpenLevelIds || []), ...examsTaken]);
  const one = (kind: string) => parts.find((p) => p.kind === kind)?.data;
  const many = (kind: string, ok: (p: Part) => boolean) => Object.fromEntries(parts.filter((p) => p.kind === kind && (admin || ok(p))).map((p) => [p.id, p.data]));
  return {
    outline: one('outline'), words: one('words'), talk: one(sub ? 'talk' : 'talkfree'), admin: admin ? one('admin') : undefined,
    lesson: many('lesson', (p) => (sub ? open.has(p.level_id) : p.ord === 1)),
    task: many('task', (p) => own.has(p.level_id) && (sub || p.ord <= 2)),
    level: many('level', (p) => open.has(p.level_id) || exams.has(p.level_id)),
    pdf: many('pdf', (p) => open.has(p.level_id)),
  };
}
