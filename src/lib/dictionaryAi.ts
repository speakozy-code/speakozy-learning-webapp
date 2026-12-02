import { sb } from './supabase';

export type AiExample = { en: string; ar: string; src?: 'tatoeba' | 'ai' };
export type WordInfo = { word: string; type?: string; arabic?: string; examples: AiExample[] };
export type TextTranslation = { direction: 'ar-en' | 'en-ar'; translation: string; alternatives: string[] };

const KEY = 'speakozy-wordinfo-v1';
const read = (): Record<string, WordInfo> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const inflight = new Map<string, Promise<WordInfo | null>>();

/** A pasted/typed sentence rather than a word or short phrase. */
export function looksLikeSentence(s: string): boolean {
  const t = s.trim();
  const n = t.split(/\s+/).filter(Boolean).length;
  if (/[؀-ۿ]/.test(t)) return n >= 3;
  return n >= 4 || (n >= 3 && /[.?!,]$/.test(t));
}

/** Real examples + a natural Arabic meaning for any word or short phrase (cached here and on the server). */
export function fetchWordInfo(word: string): Promise<WordInfo | null> {
  const w = word.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!sb || !/^[a-z][a-z '’-]{0,38}$/.test(w)) return Promise.resolve(null);
  const hit = read()[w];
  if (hit && hit.examples?.length) return Promise.resolve(hit);
  const running = inflight.get(w);
  if (running) return running;
  const p = (async () => {
    try {
      const { data, error } = await sb!.functions.invoke('dictionary-ai', { body: { mode: 'word', word: w } });
      if (error || !data || !Array.isArray(data.examples)) return null;
      const info = data as WordInfo;
      if (info.examples.length) { try { const c = read(); c[w] = info; localStorage.setItem(KEY, JSON.stringify(c)); } catch {} }
      return info;
    } catch { return null; } finally { inflight.delete(w); }
  })();
  inflight.set(w, p);
  return p;
}

export async function translateText(text: string): Promise<TextTranslation | null> {
  if (!sb) return null;
  try {
    const { data, error } = await sb.functions.invoke('dictionary-ai', { body: { mode: 'text', text: text.trim() } });
    if (error || !data || typeof data.translation !== 'string') return null;
    return data as TextTranslation;
  } catch { return null; }
}
