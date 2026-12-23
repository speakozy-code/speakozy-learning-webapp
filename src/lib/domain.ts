import { TRIAL_DAYS, TRIAL_FROM } from './offer.ts';
import type { AppData, Attempt, Question, Session, User } from '../types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const today = () => new Date().toISOString();

export function gradeQuestion(q: Question, answer: string): { score: number; auto: boolean } {
  const a = (answer || '').trim().toLowerCase();
  // written answers are scored automatically now (no teacher review): any real answer earns the points
  if (q.type === 'short') return { score: a.length >= 2 ? q.points : 0, auto: true };
  if (q.type === 'match' || q.type === 'order') {
    const expected = Array.isArray(q.correct) ? q.correct.join('|') : String(q.correct);
    const got = a.split(/[|،,]/).map((s) => s.trim()).filter(Boolean).join('|');
    return { score: got === expected.toLowerCase() ? q.points : 0, auto: true };
  }
  const correct = Array.isArray(q.correct) ? q.correct[0] : q.correct;
  return { score: a === String(correct).trim().toLowerCase() ? q.points : 0, auto: true };
}

export function sessionStatus(data: AppData, session: Session, studentId: string) {
  const prog = data.progress.filter((p) => p.studentId === studentId && p.sessionId === session.id && !p.sectionId.startsWith(SPEAK_PREFIX)); // speaking self-check ticks never count
  const attempts = data.attempts.filter((a) => a.studentId === studentId && a.sessionId === session.id);
  if (!prog.length && !attempts.length) return { key: 'locked', label: 'لسه ما بدأتش' };
  if (prog.length < session.sections.length && !attempts.length) return { key: 'progress', label: 'جاري المذاكرة' };
  if (attempts.some((a) => a.status === 'approved')) return { key: 'approved', label: 'معتمد' };
  // quizzes are graded automatically: nothing waits on the teacher at session level (only daily tasks do)
  if (attempts.length) return { key: 'done', label: 'الكويز خلص' };
  return { key: 'available', label: 'متاح' };
}

/** A session date is only shown while it is still ahead (today or later) — old seeded dates are never shown as "upcoming". */
export function upcomingDate(d?: string, now: number = Date.now()): string {
  if (!d) return '';
  const t = Date.parse(d);
  if (Number.isNaN(t)) return '';
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  return t >= today.getTime() ? d : '';
}

/** Sessions of a level the student has finished (approved quiz or finished quiz) / all sessions of that level — one source for every screen. */
export function sessionsDone(data: AppData, levelId: string, studentId: string) {
  const sessions = data.sessions.filter((s) => s.levelId === levelId);
  const done = sessions.filter((s) => ['approved', 'done', 'complete'].includes(sessionStatus(data, s, studentId).key)).length;
  return { done, total: sessions.length };
}

export function levelProgress(data: AppData, levelId: string, studentId: string) {
  const sessions = data.sessions.filter((s) => s.levelId === levelId);
  if (!sessions.length) return 0;
  const approved = sessions.filter((s) => sessionStatus(data, s, studentId).key === 'approved').length;
  return Math.round((approved / sessions.length) * 100);
}

export const PLANS: Record<string, { label: string; levels: number }> = {
  starter: { label: 'Starter', levels: 3 },
  growth: { label: 'Growth', levels: 7 },
  pro: { label: 'Pro', levels: 15 },
};

export function allowedLevelCount(user: User) {
  return PLANS[user.plan || 'starter']?.levels || 1;
}

// نطاق المستويات المفتوحة بالكامل: من أول مستوى (levelId) لآخر مستوى (maxLevelId) شاملًا.
export function levelRange(user: User, levels: { id: string; order: number }[]) {
  const first = levels.find((l) => l.id === (user.rangeStartId || user.levelId))?.order ?? 1;
  const last = levels.find((l) => l.id === user.maxLevelId)?.order ?? first;
  return { first: Math.min(first, last), last: Math.max(first, last) };
}

/** The in-app view of a student: levelId becomes the level he picked as current (when it is inside his opened range). */
export function withCurrentLevel(u: User, levels: { id: string; order: number }[]): User {
  if (u.role !== 'student' || !u.currentLevelId || u.currentLevelId === u.levelId) return u;
  const { first, last } = levelRange(u, levels);
  const cur = levels.find((l) => l.id === u.currentLevelId);
  if (!cur || cur.order < first || cur.order > last) return u;
  return { ...u, levelId: cur.id, rangeStartId: u.levelId };
}

/** Levels opened for the student: his level (older accounts: a first → last range), the extra ones the admin added and the ones he studied before. */
export function pickableLevels<T extends { id: string; order: number }>(u: User, levels: T[]): T[] {
  const { first, last } = levelRange(u, levels);
  const more = new Set([...(u.extraLevelIds || []), ...(u.pastLevelIds || [])]);
  return [...levels].sort((a, b) => a.order - b.order).filter((l) => (l.order >= first && l.order <= last) || more.has(l.id));
}

export function levelFullyOpen(user: User, level: { id: string; order: number }, levels: { id: string; order: number }[]) {
  if (user.role === 'admin') return true;
  // غير المشترك: مفيش ليفل مفتوح كامل — أول سيشن بس من مستواه.
  if (user.subscribed === false) return false;
  return pickableLevels(user, levels).some((l) => l.id === level.id);
}

// كل المستويات ظاهرة بعناوين سيشناتها؛ السيشنات نفسها بتفتح للمستوى المفتوح بس.
export function canOpenLevel(_user: User, _level: { id: string; order: number }, _levels: { id: string; order: number }[]) {
  return true;
}

export function sessionOpen(user: User, session: { levelId: string; order: number }, levels: { id: string; order: number }[]) {
  const level = levels.find((l) => l.id === session.levelId);
  if (!level) return false;
  if (user.role === 'admin') return true;
  if (levelFullyOpen(user, level, levels)) return true;
  return user.subscribed === false && session.levelId === user.levelId && session.order === 1; // free taste of the student's own level
}

/** PDFs: not subscribed → none at all; subscribed → only the levels opened for the student. */
export function pdfAllowed(user: User, session: { levelId: string; order: number }, levels: { id: string; order: number }[]) {
  if (user.role === 'admin') return true;
  if (user.trial) return false;
  const level = levels.find((l) => l.id === session.levelId);
  if (!level) return false;
  if (user.subscribed === false) return false;
  return levelFullyOpen(user, level, levels);
}

/** Speaking-practice self-check ticks: a personal checklist only — no points, never part of session progress. */
export const SPEAK_PREFIX = 'speak:';
/** Shown once a student finished everything in a session (words, grammar and every quiz). */
export const COMPLETE_LABEL = 'مكتمل';
/** A saved "I opened this step" mark (Overview / Practice), kept out of the session-status count like the speaking ticks. */
export const stepSeenId = (sessionId: string, tab: string) => `${SPEAK_PREFIX}${sessionId}:seen-${tab}`;
export const speakProgressId = (sessionId: string, n: number) => `${SPEAK_PREFIX}${sessionId}:${n}`;
export const wordProgressId = (word: string) => `word:${word.toLowerCase()}`;
export const practiceId = (kind: string, sessionId: string, n: number) => `${kind}:${sessionId}:${n}`;

/** Elementary levels have no shadowing. */
export const NO_SHADOWING = ['l1', 'l2', 'l3'];

// Engagement progress covers words, grammar quiz, session quiz, speaking, writing, listening and the level test.
export function engagementProgress(data: AppData, levelId: string, studentId: string) {
  const sessions = data.sessions.filter((s) => s.levelId === levelId);
  const words = [...new Set(data.dictionary
    .filter((d) => (d.sessionIds || []).some((id) => sessions.some((s) => s.id === id)))
    .map((d) => d.word.toLowerCase()))];
  const tasks = levelTasks(data, levelId, studentId);
  const clips = NO_SHADOWING.includes(levelId) ? [] : (data.listenClips || []).filter((c) => c.active && c.levelId === levelId);
  const total = words.length + sessions.length * 5 + 1 + tasks.length + clips.length;
  if (!total) return 0;
  const mine = (p: any) => p.studentId === studentId;
  let done = 0;
  done += words.filter((w) => data.progress.some((p) => mine(p) && p.sectionId === wordProgressId(w))).length;
  for (const s of sessions) {
    if (data.attempts.some((a) => mine(a) && a.questionId.startsWith(`grammar:${s.id}:`) && a.status === 'approved')) done++;
    if (data.attempts.some((a) => mine(a) && a.sessionId === s.id && !a.questionId.includes(':'))) done++;
    for (const kind of ['speaking', 'writing', 'listening']) {
      if (data.attempts.some((a) => mine(a) && a.questionId.startsWith(`${kind}:${s.id}:`))) done++;
    }
  }
  if (data.attempts.some((a) => mine(a) && a.questionId.startsWith(`exam:${levelId}:`))) done++;
  const submitted = (taskId: string) => data.taskCompletions.some((c) => mine(c) && c.taskId === taskId && c.status !== 'rejected');
  done += tasks.filter((t) => submitted(t.id)).length;
  done += clips.filter((c) => submitted(`shadow-${c.id}`)).length;
  return Math.min(100, Math.round((done / total) * 100));
}

/** The level a task belongs to: its target level, else the level of its first session. */
export function taskLevelId(data: AppData, t: { targetType: string; targetId?: string; sessionIds?: string[] }): string | null {
  if (t.targetType === 'level' && t.targetId) return t.targetId;
  const sid = (t.sessionIds || [])[0];
  return sid ? data.sessions.find((s) => s.id === sid)?.levelId || null : null;
}

/** Active tasks of one level that are meant for this student. */
export function levelTasks(data: AppData, levelId: string, studentId: string) {
  return data.tasks.filter((t) => t.active && taskLevelId(data, t) === levelId && (t.targetType !== 'student' || t.targetId === studentId));
}

/** Which level a score belongs to (from what it was earned for); null when it can't be told. */
export function scoreLevelId(data: AppData, s: { studentId: string; refId: string }): string | null {
  const ref = s.refId.endsWith(`-${s.studentId}`) ? s.refId.slice(0, -(s.studentId.length + 1)) : s.refId;
  const sessionLevel = (id: string) => data.sessions.find((x) => x.id === id)?.levelId || null;
  const clipLevel = (id: string) => (data.listenClips || []).find((c) => c.id === id)?.levelId || null;
  let m: RegExpMatchArray | null;
  if ((m = ref.match(/^(?:grammar|wordquiz|sessionquiz|pron)-(.+)$/))) return sessionLevel(m[1]);
  if ((m = ref.match(/^exam-(.+)$/))) return data.levels.some((l) => l.id === m![1]) ? m[1] : null;
  if ((m = ref.match(/^shadow-line-(.+)-\d+$/))) return clipLevel(m[1]);
  if ((m = ref.match(/^shadow-done-(.+)$/))) return clipLevel(m[1]);
  if ((m = ref.match(/^task-(?:pending|approved)-(.+)$/))) {
    const t = data.tasks.find((x) => x.id === m![1]);
    return t ? taskLevelId(data, t) : null;
  }
  if ((m = s.refId.match(/^approved-([a-z]+):(.+):\d+-/))) return sessionLevel(m[2]);
  return null;
}

/** Points the student earned inside one level (quizzes, approved exercises, tasks, shadowing). */
export function levelScore(data: AppData, studentId: string, levelId: string) {
  return data.scores.filter((s) => s.studentId === studentId && scoreLevelId(data, s) === levelId).reduce((sum, s) => sum + s.points, 0);
}

/** One lesson is worth 100: words 25 + grammar 25 + pronunciation 25 + lesson quiz 25 (the four rules in settings). */
export function lessonScore(data: AppData, studentId: string, sessionId: string, rules?: Record<string, number>, hasPron = true) {
  const r = rules || data.settings.scoreRules;
  const pts = (ref: string) => data.scores.filter((x) => x.studentId === studentId && x.refId === `${ref}-${sessionId}-${studentId}`).reduce((a, x) => a + x.points, 0);
  const parts = [
    { key: 'word', label: 'Words', got: pts('wordquiz'), max: scoreRule(r, 'wordQuiz') },
    { key: 'grammar', label: 'Grammar', got: pts('grammar'), max: scoreRule(r, 'grammarQuiz') },
    { key: 'pron', label: 'Pronunciation', got: pts('pron'), max: hasPron ? scoreRule(r, 'pronunciation') : 0 },
    { key: 'quiz', label: 'Lesson quiz', got: pts('sessionquiz'), max: scoreRule(r, 'sessionQuiz') },
  ];
  return { parts, total: parts.reduce((a, p) => a + p.got, 0), max: parts.reduce((a, p) => a + p.max, 0) };
}

export function totalScore(data: AppData, studentId: string) {
  return data.scores.filter((s) => s.studentId === studentId).reduce((sum, s) => sum + s.points, 0);
}

export function leaderboard(data: AppData) {
  if (!data.settings.leaderboard.enabled) return [];
  return data.users
    .filter((u) => u.role === 'student' && u.active && u.subscribed !== false && !data.settings.leaderboard.hidden.includes(u.id))
    .map((u) => {
      const parts = u.name.trim().split(/\s+/);
      const name = data.settings.leaderboard.nameMode === 'first' ? parts[0] : parts[0] + ' ' + (parts[1] || '').charAt(0) + '.';
      return { id: u.id, name, points: totalScore(data, u.id), level: u.levelId, avatar: u.avatar };
    })
    .sort((a, b) => b.points - a.points);
}

/** Points are a real share of the result: Math.round(score / max * base). Never negative, never above base. */
export function proportionalScore(score: number, max: number, base: number) {
  if (!(max > 0) || !(base > 0) || !(score > 0)) return 0;
  return Math.round((Math.min(score, max) / max) * base);
}

/** Score-rule values with safe defaults for settings saved before a key existed. */
export const DEFAULT_SCORE_RULES: Record<string, number> = { study: 0, exercise: 0, wordQuiz: 25, grammarQuiz: 25, sessionQuiz: 25, pronunciation: 25, levelQuiz: 50, taskPending: 1, taskApproved: 5, speakingExercise: 5, writingExercise: 5, shadowLine: 1, shadowDone: 10 };
export const scoreRule = (rules: Record<string, number> | undefined, key: string) => rules?.[key] ?? DEFAULT_SCORE_RULES[key] ?? 0;

export function addScoreOnce(data: AppData, score: { studentId: string; source: string; points: number; refId: string }) {
  if (data.scores.some((s) => s.refId === score.refId && s.studentId === score.studentId)) return false;
  data.scores.push({ ...score, id: uid(), createdAt: today() });
  return true;
}

export function needsReview(attempts: Attempt[]) {
  return attempts.filter((a) => a.status === 'pending').length;
}

export function buildStudentAccount(input: {
  id?: string; name?: string; email?: string; demoPassword?: string;
  role?: User['role']; active?: boolean; plan?: User['plan'];
  levelId: string; maxLevelId: string; createdAt?: string; avatar?: string; subscribed?: boolean; phone?: string; subscriptionEnd?: string;
  gender?: User['gender']; extraLevelIds?: string[]; pastLevelIds?: string[]; examOpenLevelIds?: string[];
}): User {
  const name = String(input.name || '').trim();
  const email = String(input.email || '').trim().toLowerCase();
  const demoPassword = String(input.demoPassword || '').trim();
  if (!name) throw new Error('Name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Valid email is required');
  return {
    id: input.id || uid(),
    name,
    email,
    ...(demoPassword ? { demoPassword } : {}),
    role: input.role === 'admin' ? 'admin' : 'student',
    active: input.active !== false,
    plan: input.plan || 'starter',
    subscribed: input.subscribed ?? false,
    levelId: input.levelId,
    maxLevelId: input.maxLevelId || input.levelId,
    createdAt: input.createdAt || today(),
    avatar: input.avatar,
    ...(input.phone ? { phone: String(input.phone).trim() } : {}),
    ...(input.gender ? { gender: input.gender } : {}),
    ...(input.extraLevelIds?.length ? { extraLevelIds: input.extraLevelIds } : {}),
    ...(input.pastLevelIds?.length ? { pastLevelIds: input.pastLevelIds } : {}),
    ...(input.examOpenLevelIds?.length ? { examOpenLevelIds: input.examOpenLevelIds } : {}),
    ...(input.subscriptionEnd ? { subscriptionEnd: String(input.subscriptionEnd).slice(0, 10) } : {}),
  };
}

// التصنيف العالمي (CEFR) بجانب كل مستوى
const CEFR_NAMES: Record<string,string> = {
  l1:'Elementary 1', l2:'Elementary 2', l3:'Elementary 3',
  l8:'Pre-Intermediate 1', l9:'Pre-Intermediate 2', l10:'Pre-Intermediate 3',
  l4:'Intermediate 1', l5:'Intermediate 2', l6:'Intermediate 3',
  l7:'Upper-Intermediate 1', l11:'Upper-Intermediate 2', l12:'Upper-Intermediate 3',
  l13:'Advanced 1', l14:'Advanced 2', l15:'Advanced 3',
};
export function levelLabel(level: { id: string; title: string; cefr?: string }): string {
  const name = CEFR_NAMES[level.id] || level.title;
  return level.cefr ? `${name} (${level.cefr})` : name;
}
export function cefrOf(level: { cefr?: string }): string { return level.cefr || ''; }

// إشعارات يومية تلقائية للطالب: تاسك اليوم، شادوينج، ومراجعة السيشنات.
export function dailyNotifications(studentId: string, studentLevel: string, date = new Date()): any[] {
  const d = date.toISOString().slice(0, 10);
  return [
    { id: `daily-task-${studentId}-${d}`, targetId: studentId, title: 'تاسك اليوم', body: 'سجّل صوتك وابعته على جروب الواتساب — اتكلم كل يوم.', href: '#/tasks', read: false, createdAt: `${d}T08:00:00.000Z` },
    ...(NO_SHADOWING.includes(studentLevel) ? [] : [{ id: `daily-shadow-${studentId}-${d}`, targetId: studentId, title: 'شادوينج اليوم', body: 'اسمع وردّد ورا المتحدث في فيديو الشادوينج.', href: '#/shadowing', read: false, createdAt: `${d}T08:05:00.000Z` }]),
    { id: `daily-review-${studentId}-${d}`, targetId: studentLevel, title: 'ذاكر سيشناتك', body: 'راجع سيشنات مستواك اللي فاتت وكمّل اللي ما خلصتش.', href: '#/roadmap', read: false, createdAt: `${d}T08:10:00.000Z` },
  ];
}

/** Today's date in Egypt (YYYY-MM-DD). */
export const cairoToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(now);

/** The subscription ended: the end date is the last day, so it expires the day after. */
export const subscriptionExpired = (u?: { role?: string; subscriptionEnd?: string } | null, today = cairoToday()) =>
  !!u && u.role !== 'admin' && !!u.subscriptionEnd && u.subscriptionEnd < today;

/** Applies the automatic expiry: an expired student becomes "not subscribed". */
/** Free trial: a brand-new, never-subscribed student has TRIAL_DAYS days of full access (no PDFs). Applied to the signed-in user only, never to the admin's student list. */
export function withTrial<T extends { role?: string; subscribed?: boolean; subscriptionEnd?: string; createdAt?: string; trial?: boolean; trialEnd?: string }>(u: T, now = Date.now()): T {
  if (!u || u.role === 'admin' || u.subscribed !== false || u.subscriptionEnd || !u.createdAt) return u;
  const start = Date.parse(u.createdAt);
  if (!Number.isFinite(start) || start < Date.parse(TRIAL_FROM)) return u;
  const end = start + TRIAL_DAYS * 86400000;
  return now < end ? { ...u, subscribed: true, trial: true, trialEnd: new Date(end).toISOString() } : u;
}

export function withExpiry<T extends { role?: string; subscribed?: boolean; subscriptionEnd?: string }>(u: T): T {
  return subscriptionExpired(u) ? { ...u, subscribed: false } : u;
}

/** New end date when extending: from the current end if it is still in the future, otherwise from today. */
export function extendEnd(current: string | undefined, days: number, today = cairoToday()) {
  const base = current && current >= today ? current : today;
  const d = new Date(base + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Days left until the last subscription day (0 = today is the last day, negative = expired). null when no end date. */
export function subscriptionDaysLeft(end?: string, today = cairoToday()): number | null {
  if (!end || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return null;
  return Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
}
export const arabicDate = (iso: string, locale = 'ar-EG') => new Date(iso + 'T12:00:00Z').toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
