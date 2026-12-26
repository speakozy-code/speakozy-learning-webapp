/**
 * The lesson content, as the server sent it to this account.
 * Nothing here is part of the public bundle: the maps start empty and `applyLessons` fills them after sign-in with the lessons the
 * account is entitled to. For every other lesson only its outline is known (title, number of questions), so lists and progress still work.
 * The authored source lives in src/lib/content, src/lib/grammar, … and is packed by scripts/build-lessons.mjs.
 */
import type { DictionaryEntry, Question, Section } from '../types';
import type { GeneratedQuestion } from './grammarQuiz.ts';
import type { GrammarTopic } from './grammar/types.ts';
import type { MoreContent } from './content/more.ts';
import type { Story } from './content/stories.ts';
import type { WritingTask, Situation } from './content/writing.ts';
import type { PronLesson } from './content/pronLessons.ts';
import type { ExamRow } from './content/levelExams.ts';
import type { TaskReading } from './content/taskReadings.ts';
import type { TaskListening } from './content/taskListening.ts';
import type { LessonVideo } from './videoSlots.ts';

export interface SessionBank {
  /** Grammar practice: exactly the first 10 authored grammar questions of the lesson. */
  grammar: GeneratedQuestion[];
  /** Vocabulary quiz (after the word list). */
  words: GeneratedQuestion[];
  /** Whole-lesson quiz: up to 20 words + grammar questions, none used anywhere else. */
  session: GeneratedQuestion[];
  /** Open speaking questions for the practice tab (not homework). */
  speaking: string[];
}
export interface SessionOutline {
  id: string; levelId: string; order: number; title: string; topic: string; dueAt?: string;
  /** the name stored in the live document when the lessons were packed: while it is still there, `title` replaces it (an admin edit wins) */
  was: string;
  /** title of the lesson's first grammar rule, title of its reading */
  grammar: string; reading: string; writing: boolean; pron: boolean; pdf: boolean;
  /** question ids only, so a finished lesson is still recognised when its questions are not here */
  ids: { grammar: string[]; words: string[]; session: string[] };
}
export interface LevelOutline { story: string; situations: Pick<Situation, 'kind' | 'title'>[]; exam: [grammar: number, words: number]; video?: LessonVideo }
export interface Outline { version: string; sessions: SessionOutline[]; levels: Record<string, LevelOutline>; /** the word-of-the-day list, in the order the daily push uses */ wotd: [string, string][] }
export interface LessonPart { grammar: GrammarTopic[]; pron?: PronLesson; more?: MoreContent; writing?: WritingTask; video?: LessonVideo; bank: SessionBank }
export interface TaskPart { questions: string[]; extra: string[]; readings: TaskReading[]; listening: TaskListening[] }
export interface LevelPart { exam: { grammar: ExamRow[]; words: ExamRow[] }; why: string[]; story: Story; situations: Situation[] }
/** What load_lessons() returns. */
export interface LessonPayload {
  outline?: Outline; words?: DictionaryEntry[]; talk?: Record<string, string[]>;
  lesson?: Record<string, LessonPart>; task?: Record<string, TaskPart>; level?: Record<string, LevelPart>; pdf?: Record<string, string>;
  /** admin only: the full lesson texts and the stored questions */
  admin?: { sections: Record<string, Section[]>; vocab: Record<string, string>; questions: Question[]; pdfFolder: string };
}

export let OUTLINE: Outline = { version: '', sessions: [], levels: {}, wotd: [] };
export let WORDS: DictionaryEntry[] = [];
export let ADMIN_LESSONS: LessonPayload['admin'];
export const GRAMMAR: Record<string, GrammarTopic[]> = {};
export const PRON_LESSONS: Record<string, PronLesson> = {};
export const MORE: Record<string, MoreContent> = {};
export const WRITING: Record<string, WritingTask> = {};
export const SITUATIONS: Record<string, Situation[]> = {};
export const STORIES: Record<string, Story> = {};
export const LEVEL_EXAMS: Record<string, { grammar: ExamRow[]; words: ExamRow[] }> = {};
export const LEVEL_EXAM_WHY: Record<string, string[]> = {};
export const TALK_QUESTIONS: Record<string, string[]> = {};
export const TASK_QUESTIONS: Record<string, string[]> = {};
export const TASK_EXTRA_QUESTIONS: Record<string, string[]> = {};
export const TASK_READINGS: Record<string, TaskReading[]> = {};
export const TASK_LISTENING: Record<string, TaskListening[]> = {};
export const SESSION_VIDEOS: Record<string, LessonVideo> = {};
export const LEVEL_VIDEOS: Record<string, LessonVideo> = {};
export const PDF_LINKS: Record<string, string> = {};
export const BANK: Record<string, SessionBank> = {};

/** Grows by one every time the content changes, so cached results can be dropped. */
export let lessonsRevision = 0;

const MAPS = [GRAMMAR, PRON_LESSONS, MORE, WRITING, SITUATIONS, STORIES, LEVEL_EXAMS, LEVEL_EXAM_WHY, TALK_QUESTIONS, TASK_QUESTIONS, TASK_EXTRA_QUESTIONS, TASK_READINGS, TASK_LISTENING, SESSION_VIDEOS, LEVEL_VIDEOS, PDF_LINKS, BANK] as Record<string, any>[];
const blank = (id: string, scope: 'grammar' | 'word'): GeneratedQuestion => ({ id, scope, type: 'mcq', prompt: '', options: [], correct: '', points: 10 }) as GeneratedQuestion;
const blankRows = (n: number): ExamRow[] => Array.from({ length: n }, () => [1, '', '', '', '', ''] as ExamRow);

/** Replaces everything known about the lessons with what the server sent for this account. */
export function applyLessons(p: LessonPayload) {
  for (const m of MAPS) for (const k of Object.keys(m)) delete m[k];
  OUTLINE = p.outline || { version: '', sessions: [], levels: {}, wotd: [] };
  WORDS = p.words || [];
  ADMIN_LESSONS = p.admin;
  // 1) the outline: enough to list a closed lesson, never its content
  for (const s of OUTLINE.sessions) {
    if (s.grammar) GRAMMAR[s.id] = [{ title: s.grammar, formula: '', ar: '', examples: [], mistakes: [] }];
    if (s.reading) MORE[s.id] = { words: [], reading: { title: s.reading, text: '', highlight: [], questions: [] }, questions: [], speaking: [], links: [] };
    if (s.writing) WRITING[s.id] = ['', [], ''];
    if (s.pron) PRON_LESSONS[s.id] = { title: '', sounds: '', idea: '', how: '', slip: '', words: [], say: [], practice: [] };
    BANK[s.id] = { grammar: s.ids.grammar.map((id) => blank(id, 'grammar')), words: s.ids.words.map((id) => blank(id, 'word')), session: s.ids.session.map((id) => blank(id, 'word')), speaking: [] };
  }
  for (const [id, l] of Object.entries(OUTLINE.levels)) {
    STORIES[id] = { title: l.story, text: '', questions: [] };
    SITUATIONS[id] = l.situations.map((x) => ({ ...x, task: '', points: [], model: '' }));
    LEVEL_EXAMS[id] = { grammar: blankRows(l.exam[0]), words: blankRows(l.exam[1]) };
    LEVEL_EXAM_WHY[id] = [];
    if (l.video) LEVEL_VIDEOS[id] = l.video;
  }
  // 2) the lessons this account may open
  for (const [id, l] of Object.entries(p.lesson || {})) {
    GRAMMAR[id] = l.grammar; BANK[id] = l.bank;
    if (l.pron) PRON_LESSONS[id] = l.pron;
    if (l.more) MORE[id] = l.more;
    if (l.writing) WRITING[id] = l.writing;
    if (l.video) SESSION_VIDEOS[id] = l.video;
  }
  for (const [id, t] of Object.entries(p.task || {})) { TASK_QUESTIONS[id] = t.questions; TASK_EXTRA_QUESTIONS[id] = t.extra; TASK_READINGS[id] = t.readings; TASK_LISTENING[id] = t.listening; }
  for (const [id, l] of Object.entries(p.level || {})) { LEVEL_EXAMS[id] = l.exam; LEVEL_EXAM_WHY[id] = l.why; STORIES[id] = l.story; SITUATIONS[id] = l.situations; }
  Object.assign(PDF_LINKS, p.pdf || {});
  Object.assign(TALK_QUESTIONS, p.talk || {});
  lessonsRevision++;
}
/** The lesson has a PDF (the link itself is only sent to accounts that may open it). */
export const hasPdf = (sessionId?: string) => OUTLINE.sessions.some((s) => s.id === sessionId && s.pdf);
/** True when the full lesson is here (false = only its outline). */
export const hasLesson = (sessionId: string) => (BANK[sessionId]?.session || []).some((q) => q.prompt);
