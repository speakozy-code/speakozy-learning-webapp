/** Where the student stopped inside each lesson (kept on the device, with his unsent quiz answers), so a session always reopens at the same slide. */
export type LessonPlace = { step: string; idx: number; answers: Record<string, string> };
const key = (userId: string, sessionId: string) => `speakozy:lesson:${userId}:${sessionId}`;

export function readPlace(userId: string, sessionId: string): LessonPlace | null {
  try {
    const p = JSON.parse(localStorage.getItem(key(userId, sessionId)) || 'null');
    return p && typeof p.step === 'string' ? { step: p.step, idx: Number(p.idx) || 0, answers: p.answers && typeof p.answers === 'object' ? p.answers : {} } : null;
  } catch { return null; }
}
export function savePlace(userId: string, sessionId: string, place: LessonPlace) {
  try { localStorage.setItem(key(userId, sessionId), JSON.stringify({ ...place, at: Date.now() })); } catch { /* storage blocked: the lesson opens at the first unfinished step */ }
}
/** When the student was last inside the session on this device (0 = never). */
export function placeTime(userId: string, sessionId: string): number {
  try { return Number(JSON.parse(localStorage.getItem(key(userId, sessionId)) || 'null')?.at) || 0; } catch { return 0; }
}
export function openLessonAt(userId: string, sessionId: string, step: string) {
  savePlace(userId, sessionId, { step, idx: 0, answers: readPlace(userId, sessionId)?.answers || {} });
}
