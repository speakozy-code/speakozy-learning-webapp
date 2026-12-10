import type { AppData, Task } from '../types';
import { TASK_QUESTIONS } from './content/taskQuestions.ts';
import { TASK_READINGS, TASK_EXTRA_QUESTIONS } from './content/taskReadings.ts';
import { TASK_LISTENING } from './content/taskListening.ts';
import { grammarFor } from './grammar/index.ts';

export const TASKS_PER_WEEK = 6;
export const TOPICS_PER_WEEK = 2;
export const QUESTIONS_PER_WEEK = 4;
export const READINGS_PER_WEEK = 2;
/** From this level order on (Pre 3) the 2 weekly reading tasks are listening tasks (a YouTube video to listen to and summarize). */
export const LISTENING_FROM_LEVEL_ORDER = 6;

const cleanTitle = (s: { title?: string; topic?: string; id: string }) =>
  String(s.title || s.topic || s.id).replace(/^\s*session\s+\d+\s*[|—:-]\s*/i, '').replace(/^\d+\.\s*/, '').trim();

/** Used only when the lesson deck has no usable question for a topic. Always flagged as generic in the UI. */
function genericQuestion(topic: string, n: number): string {
  const t = topic.toLowerCase();
  const pool = [
    `Talk about "${t}". What did you learn in this lesson?`,
    `Tell me about a time when "${t}" was part of your day.`,
    `What do you find easy or hard about "${t}" in English? Why?`,
    `Give some advice to a friend about "${t}".`,
  ];
  return pool[n % pool.length];
}

/**
 * Daily tasks, built from the level's own topics (sessions) in their order. Every week = the next 2 topics and has 6 tasks:
 * 4 speaking questions (2 per topic) + 2 reading tasks (1 per topic) — from Pre 3 up the 2 reading tasks are "Listening" tasks (a YouTube
 * video about the topic: listen, then summarize what you heard). A week that has a single topic (the last lesson of a
 * 7-lesson level) gets 4 questions and 2 readings about that one topic.
 * Everything is authored per lesson (content/taskQuestions.ts, content/taskReadings.ts) and never reused in Practice/Quiz;
 * if a topic has fewer questions than needed, the gap is filled with a clearly flagged generic question about that same topic.
 */
export function buildDailyTasks(levels: AppData['levels'], sessions: AppData['sessions']): Task[] {
  const out: Task[] = [];
  for (const level of [...levels].sort((a, b) => a.order - b.order)) {
    const topics = sessions.filter((s) => s.levelId === level.id).sort((a, b) => a.order - b.order);
    for (let w = 0; w * TOPICS_PER_WEEK < topics.length; w++) {
      const week = w + 1;
      const inWeek = topics.slice(w * TOPICS_PER_WEEK, (w + 1) * TOPICS_PER_WEEK);
      const perTopicQ = QUESTIONS_PER_WEEK / inWeek.length;
      const perTopicR = READINGS_PER_WEEK / inWeek.length;
      let pos = 0;
      for (const s of inWeek) {
        const topic = cleanTitle(s);
        const deck = [...(TASK_QUESTIONS[s.id] || []), ...(TASK_EXTRA_QUESTIONS[s.id] || [])];
        const grammar = grammarFor(s.id)[0]?.title || '';
        const base = { kind: 'speaking', dueAt: '', targetType: 'level' as const, targetId: level.id, sessionIds: [s.id], active: true, week, topic, grammar };
        for (let n = 0; n < perTopicQ; n++) {
          const fromDeck = deck[n];
          out.push({
            ...base,
            id: `dt-${s.id}-${n + 1}`,
            title: `${topic} — Question ${n + 1}`,
            badge: fromDeck ? '✍️ Lesson question' : '🧩 General question',
            instructions: [fromDeck || genericQuestion(topic, n)],
            order: (week - 1) * TASKS_PER_WEEK + ++pos,
            source: fromDeck ? 'authored' : 'generated',
          });
        }
        if (level.order >= LISTENING_FROM_LEVEL_ORDER) {
          const clips = TASK_LISTENING[s.id] || [];
          for (let n = 0; n < perTopicR; n++) {
            const v = clips[n];
            out.push({
              ...base,
              kind: 'listening',
              id: `dt-${s.id}-l${n + 1}`,
              title: `${topic} — Listening${perTopicR > 1 ? ` ${n + 1}` : ''}`,
              badge: v ? '🎧 Listening task' : '🧩 General listening',
              instructions: v
                ? [`Open the video and listen: "${v.title}"`, 'Listen (you can replay it), then summarize what you heard: the main idea, three details, and your opinion.']
                : [`Find a short video about "${topic.toLowerCase()}", listen, and summarize what you heard.`, 'Say the main idea, three details, and your opinion.'],
              url: v?.url,
              order: (week - 1) * TASKS_PER_WEEK + ++pos,
              source: v ? 'authored' : 'generated',
            });
          }
          continue;
        }
        const readings = TASK_READINGS[s.id] || [];
        for (let n = 0; n < perTopicR; n++) {
          const r = readings[n];
          out.push({
            ...base,
            kind: 'reading',
            id: `dt-${s.id}-r${n + 1}`,
            title: `${topic} — Reading${perTopicR > 1 ? ` ${n + 1}` : ''}`,
            badge: r ? '📖 Reading task' : '🧩 General reading',
            instructions: r ? [r[0], `Read the passage aloud, then answer: ${r[1]}`] : [`Talk for one minute about "${topic.toLowerCase()}": say what you read or learned, then say your opinion.`],
            order: (week - 1) * TASKS_PER_WEEK + ++pos,
            source: r ? 'authored' : 'generated',
          });
        }
      }
    }
  }
  return out;
}
