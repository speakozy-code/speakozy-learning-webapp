// Dictionary helper for the student app.
//  mode "word": real example sentences (Tatoeba, free, human-translated) + a natural (not word-for-word) Arabic meaning
//               and extra learner-level examples written by Claude when Tatoeba has too few. Cached per word in dictionary_cache.
//  mode "text": natural translation of a whole sentence, Arabic -> English or English -> Arabic.
// Secrets: ANTHROPIC_API_KEY (optional DICTIONARY_AI_MODEL). SUPABASE_URL / SERVICE_ROLE_KEY are provided.
// Without the key the function still answers with Tatoeba examples only.
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const KEY = Deno.env.get('ANTHROPIC_API_KEY') || '';
const MODEL = Deno.env.get('DICTIONARY_AI_MODEL') || 'claude-haiku-5-5';
const ALLOWED = new Set(['https://speakozy.com', 'https://www.speakozy.com', 'https://speakozy-academy.vercel.app', 'https://speakozy-learning.vercel.app', 'http://localhost:5173', 'http://127.0.0.1:4173']);
let CORS: Record<string, string> = {};
const corsFor = (req: Request) => ({
  'Access-Control-Allow-Origin': ALLOWED.has(req.headers.get('origin') || '') ? req.headers.get('origin')! : 'https://speakozy.com',
  'Vary': 'Origin',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Ex = { en: string; ar: string; src: 'tatoeba' | 'ai' };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const hasWord = (sentence: string, word: string) => new RegExp(`(^|[^a-z])${esc(word)}(s|es|ed|d|ing|ly)?([^a-z]|$)`, 'i').test(sentence)
  || (!word.includes(' ') && word.length > 4 && sentence.toLowerCase().includes(word.slice(0, word.length - 2)));

// best-effort limit so one student can't burn the AI budget: 60 AI calls / hour / instance per user
const hits = new Map<string, number[]>();
function allowed(user: string): boolean {
  const now = Date.now();
  const list = (hits.get(user) || []).filter((t) => now - t < 3600_000);
  if (list.length >= 60) { hits.set(user, list); return false; }
  list.push(now); hits.set(user, list); return true;
}

async function tatoeba(word: string): Promise<Ex[]> {
  try {
    const q = word.includes(' ') ? `"${word}"` : word;
    const url = `https://tatoeba.org/en/api_v0/search?from=eng&to=ara&query=${encodeURIComponent(q)}&orphans=no&unapproved=no&sort=relevance`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return [];
    const data = await res.json();
    const out: Ex[] = [];
    for (const r of data?.results || []) {
      const en = String(r?.text || '').trim();
      if (!en || wordCount(en) > 12 || en.length > 90 || !hasWord(en, word)) continue;
      const trs: any[] = (r?.translations || []).flat();
      const ar = String(trs.find((t) => t?.lang === 'ara')?.text || '').trim();
      if (!ar) continue;
      out.push({ en, ar, src: 'tatoeba' });
    }
    out.sort((a, b) => a.en.length - b.en.length);
    const seen = new Set<string>();
    return out.filter((e) => !seen.has(e.en.toLowerCase()) && (seen.add(e.en.toLowerCase()), true)).slice(0, 5);
  } catch { return []; }
}

async function claude(system: string, user: string): Promise<any | null> {
  if (!KEY) return null;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 900, system, messages: [{ role: 'user', content: user }] }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text: string = (data?.content || []).map((c: any) => c?.text || '').join('');
    const m = text.match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch { return null; }
}

const WORD_SYSTEM = `You help Egyptian Arabic speakers (adults, A2-B2 English) learn English words.
Reply with ONE JSON object only, no other text:
{"type":"noun|verb|adjective|adverb|phrase|preposition|...","arabic":"...","examples":[{"en":"...","ar":"..."}]}
Rules:
- "arabic": the natural meaning in simple, clear Arabic (Egyptian-friendly), 1-3 short senses separated by " / ", ordered by how common they are. Explain what the word MEANS in use; never translate word-for-word or give a dictionary-style literal gloss. For phrasal verbs and idioms give the real meaning.
- "examples": exactly the requested number of NEW example sentences. Everyday, natural, 6-12 words, A2-B1 vocabulary, each containing the word (or its normal inflection), each showing a different situation or sense. "ar" is a natural Arabic translation of the whole sentence (meaning, not word-for-word).`;

const TEXT_SYSTEM = `You translate between Arabic and English for English learners.
Reply with ONE JSON object only: {"translation":"...","alternatives":["..."]}
Rules: translate the MEANING naturally, the way a native speaker would say it, never word-for-word. Arabic output should be simple, clear and natural (Egyptian-friendly Modern Arabic). "alternatives": up to 2 other natural ways to say it in the target language (can be empty). Keep the register of the original.`;

async function wordInfo(wordRaw: string) {
  const word = wordRaw.toLowerCase().replace(/\s+/g, ' ').trim();
  const { data: row } = await sb.from('dictionary_cache').select('data').eq('word', word).maybeSingle();
  const cached: any = row?.data;
  if (cached && (cached.ai || !KEY)) return cached;

  const tato = await tatoeba(word);
  const need = Math.max(2, 5 - tato.length);
  const ai = await claude(WORD_SYSTEM, `Word: "${word}"\nNumber of NEW examples to write: ${need}\n${tato.length ? `Real sentences already available (for context, do not repeat): ${tato.map((e) => e.en).join(' | ')}` : ''}`);
  const aiEx: Ex[] = (Array.isArray(ai?.examples) ? ai.examples : [])
    .map((e: any) => ({ en: String(e?.en || '').trim(), ar: String(e?.ar || '').trim(), src: 'ai' as const }))
    .filter((e: Ex) => e.en && e.ar && hasWord(e.en, word));
  const seen = new Set<string>();
  const examples = [...tato, ...aiEx].filter((e) => !seen.has(e.en.toLowerCase()) && (seen.add(e.en.toLowerCase()), true)).slice(0, 7);
  const result = {
    word,
    type: typeof ai?.type === 'string' ? ai.type : '',
    arabic: typeof ai?.arabic === 'string' ? ai.arabic.trim() : '',
    examples,
    ai: !!ai,
  };
  // only keep it when it is complete, so a word that failed once is retried next time
  if (examples.length >= 2) await sb.from('dictionary_cache').upsert({ word, data: result, updated_at: new Date().toISOString() });
  return result;
}

async function translate(textRaw: string) {
  const text = textRaw.trim();
  const toEnglish = /[؀-ۿ]/.test(text);
  const ai = await claude(TEXT_SYSTEM, `Translate this ${toEnglish ? 'Arabic into English' : 'English into Arabic'}:\n${text}`);
  if (!ai || typeof ai.translation !== 'string') return null;
  return { direction: toEnglish ? 'ar-en' : 'en-ar', translation: ai.translation.trim(), alternatives: (Array.isArray(ai.alternatives) ? ai.alternatives : []).map((x: any) => String(x).trim()).filter(Boolean).slice(0, 2) };
}

Deno.serve(async (req) => {
  CORS = corsFor(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await sb.auth.getUser(jwt);
    if (!auth?.user) return json({ error: 'unauthorized' }, 401);
    if (!allowed(auth.user.id)) return json({ error: 'slow down' }, 429);
    const body = await req.json().catch(() => ({}));
    if (body.mode === 'word') {
      const w = String(body.word || '').trim();
      if (!/^[A-Za-z][A-Za-z '’-]{0,38}$/.test(w)) return json({ error: 'bad word' }, 400);
      return json(await wordInfo(w));
    }
    if (body.mode === 'text') {
      const t = String(body.text || '').trim();
      if (t.length < 2 || t.length > 300) return json({ error: 'bad text' }, 400);
      return json(await translate(t));
    }
    return json({ error: 'bad mode' }, 400);
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
