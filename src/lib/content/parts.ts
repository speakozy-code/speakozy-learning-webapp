/**
 * Packs the authored lessons into parts. Each part has a kind, and the server decides per kind who may read it
 * (supabase/migrations/20261229_protected_lessons.sql). Source only: the app never imports this file in production.
 */
import type { AppData, DictionaryEntry } from '../../types';
import { DRIVE_CURRICULUM } from '../driveCurriculum.ts';
import { GRAMMAR as SOURCE_GRAMMAR } from '../grammar/source.ts';
import { GRAMMAR } from '../lessons.ts';
import type { LessonPart, LevelPart, Outline, TaskPart } from '../lessons.ts';
import { buildBank } from '../buildBank.ts';
import { mergeWords } from '../wordFixes.ts';
import { UNIT_WORDS } from '../unitWords.ts';
import { TASK_QUESTIONS } from './taskQuestions.ts';
import { TASK_READINGS, TASK_EXTRA_QUESTIONS } from './taskReadings.ts';
import { TASK_LISTENING } from './taskListening.ts';
import { TALK_QUESTIONS } from './talk.ts';
import { MORE } from './more.ts';
import { STORIES } from './stories.ts';
import { WRITING, SITUATIONS } from './writing.ts';
import { PRON_LESSONS } from './pronLessons.ts';
import { LEVEL_EXAMS } from './levelExams.ts';
import { LEVEL_EXAM_WHY } from './levelExamWhy.ts';
import { SESSION_VIDEOS, LEVEL_VIDEOS } from './videos.ts';
import { PDF_LINKS, PDF_FOLDER } from './pdfLinks.ts';
import { FREE_YALLA_PER_LEVEL } from '../subscription.ts';
import { FREE_COLLECTION_ITEMS, type CollectionItem } from '../collections/index.ts';
import live from './liveSessions.json';

/** outline, words: any signed-in account · lesson: the sessions opened for him · task: the same, plus the free first week · level: his levels ·
 *  pdf: subscribers, their levels · talk / col: subscribers (talkfree / colfree for the others) · admin: the administration */
export type PartKind = 'outline' | 'words' | 'lesson' | 'task' | 'level' | 'pdf' | 'talk' | 'talkfree' | 'col' | 'colfree' | 'admin';
export interface Part { kind: PartKind; id: string; level_id: string; ord: number; data: any }

const C = DRIVE_CURRICULUM as unknown as Pick<AppData, 'levels' | 'sessions' | 'questions' | 'dictionary'>;
const L = live as unknown as { sessions: Record<string, { was: string; title: string; topic: string; speaking: string[] }>; wotd: [string, string][] };
/** Lessons whose stored text is older than the deck: E1, the renamed ones and the ones the document never had. */
const REPLACED = (id: string) => /^l1-/.test(id) || ['l3-s1', 'l5-s6', 'l5-s7', 'l6-s5', 'l6-s7'].includes(id) || !L.sessions[id]?.was;

export function buildParts(version: string, collections: Record<string, CollectionItem[]>): Part[] {
  for (const k of Object.keys(GRAMMAR)) delete GRAMMAR[k];
  Object.assign(GRAMMAR, SOURCE_GRAMMAR); // the generators read the rules from the registry
  const words: DictionaryEntry[] = mergeWords(UNIT_WORDS, C.dictionary);
  const bank = buildBank({ ...C, dictionary: words });
  const ids = (list: { id: string }[]) => list.map((q) => q.id);
  const out: Part[] = [];
  const add = (kind: PartKind, id: string, data: any, level_id = '', ord = 0) => out.push({ kind, id, level_id, ord, data });

  const outline: Outline = { version, sessions: [], levels: {}, wotd: L.wotd };
  for (const s of C.sessions) {
    const b = bank.get(s.id)!, name = L.sessions[s.id];
    outline.sessions.push({
      id: s.id, levelId: s.levelId, order: s.order, title: name?.title || s.title, topic: name?.topic ?? s.topic, dueAt: name?.was ? undefined : s.dueAt, was: name?.was || '',
      grammar: SOURCE_GRAMMAR[s.id]?.[0]?.title || '', reading: MORE[s.id]?.reading.title || '', writing: !!WRITING[s.id], pron: !!PRON_LESSONS[s.id], pdf: !!PDF_LINKS[s.id],
      ids: { grammar: ids(b.grammar), words: ids(b.words), session: ids(b.session) },
    });
    const lesson: LessonPart = {
      grammar: SOURCE_GRAMMAR[s.id] || [], pron: PRON_LESSONS[s.id], more: MORE[s.id], writing: WRITING[s.id], video: SESSION_VIDEOS[s.id],
      bank: { grammar: b.grammar, words: b.words, session: b.session, speaking: name?.speaking || b.speaking },
    };
    add('lesson', s.id, lesson, s.levelId, s.order);
    const task: TaskPart = { questions: TASK_QUESTIONS[s.id] || [], extra: TASK_EXTRA_QUESTIONS[s.id] || [], readings: TASK_READINGS[s.id] || [], listening: TASK_LISTENING[s.id] || [] };
    add('task', s.id, task, s.levelId, s.order);
    if (PDF_LINKS[s.id]) add('pdf', s.id, PDF_LINKS[s.id], s.levelId, s.order);
  }
  for (const l of C.levels) {
    const exam = LEVEL_EXAMS[l.id];
    if (!exam) continue;
    outline.levels[l.id] = { story: STORIES[l.id].title, situations: SITUATIONS[l.id].map(({ kind, title }) => ({ kind, title })), exam: [exam.grammar.length, exam.words.length], video: LEVEL_VIDEOS[l.id] };
    const level: LevelPart = { exam, why: LEVEL_EXAM_WHY[l.id], story: STORIES[l.id], situations: SITUATIONS[l.id] };
    add('level', l.id, level, l.id);
  }
  add('outline', 'all', outline);
  add('words', 'all', words);
  add('talk', 'all', TALK_QUESTIONS);
  add('talkfree', 'all', Object.fromEntries(Object.entries(TALK_QUESTIONS).map(([k, v]) => [k, v.slice(0, FREE_YALLA_PER_LEVEL)])));
  for (const [id, items] of Object.entries(collections)) {
    add('col', id, items);
    add('colfree', id, items.map((x, i) => (i < FREE_COLLECTION_ITEMS ? x : [x[0], '', '', x[3]]))); // a closed item shows its name only
  }
  add('admin', 'all', {
    sections: Object.fromEntries(C.sessions.filter((s) => REPLACED(s.id)).map((s) => [s.id, s.sections])),
    vocab: Object.fromEntries(C.sessions.flatMap((s) => { const v = s.sections.find((x) => x.id === `${s.id}-c`); return v ? [[s.id, v.body]] : []; })),
    questions: C.questions,
    pdfFolder: PDF_FOLDER,
  });
  return out;
}
