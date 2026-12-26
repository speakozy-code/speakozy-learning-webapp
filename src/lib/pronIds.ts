/** Question ids of the pronunciation step (the server's answer key uses the same ids). */
export const pronQuestionId = (sessionId: string, i: number) => `pron:${sessionId}:n${i}`;
