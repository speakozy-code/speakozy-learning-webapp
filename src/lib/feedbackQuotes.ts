/** Screenshots of students' real feedback (public/feedback). The app lives in /app/, the pictures next to it. */
export const FEEDBACK_COUNT = 25;
export const FEEDBACK_SHOTS = Array.from({ length: FEEDBACK_COUNT }, (_, i) => `../feedback/f${String(i + 1).padStart(2, '0')}.webp`);
