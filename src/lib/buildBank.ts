/** Builds every quiz of the site from the authored content. Runs when the lessons are packed (scripts/build-lessons.mjs), never in the app. */
import type { AppData } from '../types';
import type { RawQ } from './content/types.ts';
import { GRAMMAR_QUESTIONS } from './content/grammarQuestions.ts';
import { norm, questionKey, GRAMMAR_PRACTICE_SIZE, SESSION_QUIZ_SIZE, SPEAKING_SIZE, WORD_QUIZ_SIZE } from './questionBank.ts';
import type { SessionBank } from './lessons.ts';
import { TASK_QUESTIONS } from './content/taskQuestions.ts';
import { TASK_READINGS, TASK_EXTRA_QUESTIONS } from './content/taskReadings.ts';
import { TALK_QUESTIONS } from './content/talk.ts';
import { grammarFor } from './grammar/index.ts';
import { grammarQuestions, shuffle, type GeneratedQuestion } from './grammarQuiz.ts';
import { wordQuizItems } from './sessionQuizzes.ts';
import { deckQuestions, speakingQuestions } from './lessonBrief.ts';
import { CAPS, fits, tierOfCefr } from './difficulty.ts';

/** `tasks` = the two daily-task questions of the topic. */
export type BuiltBank = SessionBank & { tasks: { text: string; source: 'authored' | 'generated' }[] };

const textKey = (t: string) => 'txt:' + norm(t);

function authored(sessionId: string, raw: RawQ[]): GeneratedQuestion[] {
  return raw.map(([prompt, correct, ...wrong], i) => ({
    id: `ga-${sessionId}-${i + 1}`, scope: 'grammar', type: 'mcq', prompt, correct,
    options: shuffle([correct, ...wrong], `${sessionId}-${i}-${prompt}`), points: 10,
  }));
}

/**
 * One pass over the whole curriculum, in level and session order, with a single "seen" set,
 * so no question (quiz, speaking, daily task, "يلا نتكلم") appears twice anywhere on the site.
 */
export function buildBank(data: Pick<AppData, 'levels' | 'sessions' | 'dictionary'>): Map<string, BuiltBank> {
  const seen = new Set<string>();
  const claim = (key: string) => { if (seen.has(key)) return false; seen.add(key); return true; };
  Object.values(TALK_QUESTIONS).flat().forEach((q) => claim(textKey(q)));

  const bank = new Map<string, BuiltBank>();
  const levels = [...data.levels].sort((a, b) => a.order - b.order);
  for (const level of levels) {
    const tier = tierOfCefr(level.cefr);
    const sessionIds = new Set(data.sessions.filter((x) => x.levelId === level.id).map((x) => x.id));
    // distractors come from the same level only, so a beginner never sees an advanced word as a choice
    const levelPool = data.dictionary.filter((w) => (w.sessionIds || []).some((id) => sessionIds.has(id)));
    const caps = CAPS[tier];
    const sessions = data.sessions.filter((s) => s.levelId === level.id).sort((a, b) => a.order - b.order);
    // daily tasks are claimed first so the speaking practice can never reuse them
    const taskPlan = new Map<string, BuiltBank['tasks']>();
    for (const s of sessions) {
      const mine: BuiltBank['tasks'] = [];
      for (const q of TASK_QUESTIONS[s.id] || []) if (mine.length < 2 && claim(textKey(q))) mine.push({ text: q, source: 'authored' });
      // reading-task questions and the extra questions of single-lesson weeks are reserved too
      for (const q of [...(TASK_EXTRA_QUESTIONS[s.id] || []), ...(TASK_READINGS[s.id] || []).map((r) => r[1])]) claim(textKey(q));
      taskPlan.set(s.id, mine);
    }
    for (const s of sessions) {
      const words = data.dictionary.filter((w) => (w.sessionIds || []).includes(s.id));
      const topics = grammarFor(s.id);
      const pool = authored(s.id, GRAMMAR_QUESTIONS[s.id] || []);
      const take = (list: GeneratedQuestion[], max: number) => {
        const out: GeneratedQuestion[] = [];
        // strict pass first; only if the lesson cannot fill its quota, a slightly looser pass (never beyond the next tier)
        for (const loose of [false, true]) {
          const c = loose ? { ...caps, prompt: caps.prompt + 3, opt: caps.opt + 2 } : caps;
          for (const q of list) { if (out.length >= max) break; if (!out.includes(q) && (/^w-.*?-(emean|eword)-/.test(q.id) /* length already checked */ || fits(q, c)) && claim(questionKey(q))) out.push(q); }
        }
        return out;
      };
      const generated = grammarQuestions(s.id, topics, 60);
      const grammar = take([...pool, ...generated], GRAMMAR_PRACTICE_SIZE);
      const wordA = shuffle(wordQuizItems(words, s.id, levelPool, 'a', tier), s.id + 'wa');
      const wordBq = shuffle(wordQuizItems(words, s.id, levelPool, 'b', tier), s.id + 'wb');
      const wordQs = take([...wordA], Math.min(WORD_QUIZ_SIZE, Math.max(4, Math.ceil(words.length / 2))));
      // lesson quiz: words (second style, then leftovers) first, topped up with the remaining grammar questions
      const fromWords = take([...wordBq, ...wordA], Math.min(10, SESSION_QUIZ_SIZE));
      const rest = take([...pool, ...generated], SESSION_QUIZ_SIZE - fromWords.length);
      const session = shuffle([...fromWords, ...rest], s.id + 'sq');
      if (session.length < SESSION_QUIZ_SIZE) {
        const more = take(grammarQuestions(s.id, topics, 200), SESSION_QUIZ_SIZE - session.length);
        session.push(...more);
      }

      if (session.length < SESSION_QUIZ_SIZE) {
        session.push(...take(shuffle(wordQuizItems(words, s.id, levelPool, 'c', tier), s.id + 'wc'), SESSION_QUIZ_SIZE - session.length));
      }

      const tasks = taskPlan.get(s.id) || [];
      const speakingCandidates = [...deckQuestions(s as any), ...speakingQuestions(s as any, words.map((w) => w.word))];
      const speaking: string[] = [];
      for (const q of speakingCandidates) { if (speaking.length >= SPEAKING_SIZE + 2) break; if (claim(textKey(q))) speaking.push(q); }
      bank.set(s.id, { grammar, words: wordQs, session, speaking, tasks });
    }
  }
  return bank;
}
