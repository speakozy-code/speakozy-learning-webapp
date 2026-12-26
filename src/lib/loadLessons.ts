/** Brings the lessons of the signed-in account: from the server on the live site, from the source files in the local demo. */
import type { User } from '../types';
import type { CollectionItem } from './collections/index.ts';
import type { LessonPayload } from './lessons.ts';
import { sb } from './supabase';

export async function fetchLessons(): Promise<LessonPayload> {
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await sb!.rpc('load_lessons');
    if (!error) return data as LessonPayload;
    if (attempt >= 1 || /not authorized|disabled/.test(error.message || '')) throw error;
    await new Promise((r) => setTimeout(r, 800));
  }
}

/** Local demo only: `import.meta.env.DEV` is false in the published build, so the source files are dropped from it (scripts/check-bundle.mjs checks). */
async function demoParts() {
  if (!import.meta.env.DEV) return [];
  const { buildParts } = await import('./content/parts');
  const files = import.meta.glob<{ default: CollectionItem[] }>('./collections/data/*.ts');
  const cols: Record<string, CollectionItem[]> = {};
  for (const [path, load] of Object.entries(files)) cols[path.split('/').pop()!.replace('.ts', '')] = (await load()).default;
  return buildParts('demo', cols);
}
let demo: ReturnType<typeof demoParts> | null = null;
export async function demoLessons(user: User, levels: { id: string; order: number }[], examsTaken: string[]): Promise<LessonPayload> {
  if (!import.meta.env.DEV) return {};
  const { pickLessons } = await import('./pickLessons');
  return pickLessons(await (demo ||= demoParts()), user, levels, examsTaken);
}

export async function loadCollection(id: string, subscribed: boolean): Promise<CollectionItem[]> {
  if (sb) {
    const { data, error } = await sb.rpc('load_collection', { p_id: id });
    if (error) throw error;
    return (data || []) as CollectionItem[];
  }
  return (await (demo ||= demoParts())).find((p) => p.kind === (subscribed ? 'col' : 'colfree') && p.id === id)?.data || [];
}
