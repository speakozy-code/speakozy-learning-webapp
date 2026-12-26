import type { AppData } from '../types';

/** Structure only: these levels have no sessions yet (content will be added later). */
export const PLANNED_LEVELS: AppData['levels'] = [
  { id: 'l12', title: 'Upper 3', cefr: 'B2++', order: 12, description: 'Upper Intermediate 3 · content coming soon', active: true },
  { id: 'l13', title: 'Advanced 1', cefr: 'C1', order: 13, description: 'Advanced 1 · content coming soon', active: true },
  { id: 'l14', title: 'Advanced 2', cefr: 'C1+', order: 14, description: 'Advanced 2 · content coming soon', active: true },
  { id: 'l15', title: 'Advanced 3', cefr: 'C1++', order: 15, description: 'Advanced 3 · content coming soon', active: true },
];
export const DEFAULT_SETTINGS: AppData['settings'] = {
  scoreRules: { wordQuiz: 25, grammarQuiz: 25, sessionQuiz: 25, pronunciation: 25, levelQuiz: 50, taskPending: 1, taskApproved: 5, speakingExercise: 5, writingExercise: 5, shadowLine: 1, shadowDone: 10 },
  leaderboard: { enabled: true, nameMode: 'first', period: 'weekly', hidden: [] },
  quizDefaults: { attempts: 2, passScore: 70, durationMin: 10 },
  reminders: { inactivityDays: 3, reminderHours: 24 },
};
