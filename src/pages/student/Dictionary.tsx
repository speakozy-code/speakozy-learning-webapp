import { PageTour } from '../../components/Tour';
import { useEffect, useState } from 'react';
import { useApp } from '../../lib/store';
import { Card, Button, Badge, SectionTitle, Empty, Field, Modal } from '../../components/UI';
import { today } from '../../lib/domain';
import { go } from '../../App';
import { lookupWord, allCached, isArabicText, normAr, arabicToEnglish, type LookupEntry } from '../../lib/dictionaryProvider';
import { fetchWordInfo, translateText, looksLikeSentence, type WordInfo, type TextTranslation } from '../../lib/dictionaryAi';
import { YOUGLISH_ACCENTS } from '../../lib/youglish';
import { YouGlishDock } from '../../components/YouGlishDock';
import { Volume2 } from 'lucide-react';

import { phon, easyExamples } from './wordHelpers';
import { tr } from '../../lib/i18n';
import { CollectionsPanel } from './Collections';
import { VerbTablePanel } from './VerbTable';
import { isSubscribed } from '../../lib/subscription';

export function DictionaryPage() {
  const { user, data, put, remove } = useApp();
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState<LookupEntry | null>(null);
  const [looking, setLooking] = useState(false);
  const [manual, setManual] = useState<any>(null);
  const [globalHit, setGlobalHit] = useState<LookupEntry | null>(null);
  const [globalTick, setGlobalTick] = useState(0);
  const [arCands, setArCands] = useState<string[]>([]);
  const [yg, setYg] = useState<{ word: string; accent: string } | null>(null);
  const [tab, setTab] = useState<'search' | 'collections' | 'verbs'>('search');
  const [info, setInfo] = useState<WordInfo | null | undefined>(undefined); // undefined = still loading
  const [ghInfo, setGhInfo] = useState<WordInfo | null>(null);
  const [moreEx, setMoreEx] = useState(false);
  const [sentence, setSentence] = useState<TextTranslation | null>(null);
  if (!user) return null;

  const all = data.dictionary;
  const saved = data.savedWords.filter((w) => w.studentId === user.id);
  const globalEntries = allCached();
  const matches = (d: any) => {
    if (!q) return true;
    const term = q.trim();
    if (isArabicText(term)) return normAr(d.arabic + ' ' + d.meaning).includes(normAr(term));
    const hay = (d.word + ' ' + d.meaning + ' ' + d.arabic + ' ' + (d.examples || []).join(' ')).toLowerCase();
    return hay.includes(term.toLowerCase());
  };
  const seen = new Set<string>();
  const localResults = [...all, ...globalEntries].filter((d: any) => {
    const key = d.word.toLowerCase();
    if (seen.has(key) || !matches(d)) return false;
    seen.add(key); return true;
  }).slice(0, 40);
  const suggestions = q.trim().length >= 1
    ? all.filter((d) => d.word.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8)
    : [];
  const wordOfDay = all[(new Date().getDate() * 7) % all.length];

  useEffect(() => {
    let alive = true;
    const term = q.trim();
    setGlobalHit(null); setArCands([]); setSentence(null);
    if (term.length < 2) return;
    if (looksLikeSentence(term)) {
      const t = setTimeout(async () => { const r = await translateText(term); if (alive) setSentence(r); }, 900);
      return () => { alive = false; clearTimeout(t); };
    }
    if (isArabicText(term)) {
      const t = setTimeout(async () => { const c = await arabicToEnglish(term); if (alive) setArCands(c); }, 350);
      return () => { alive = false; clearTimeout(t); };
    }
    const timer = setTimeout(async () => {
      const entry = await lookupWord(term, all);
      if (alive && entry && entry.source !== 'local') setGlobalHit(entry);
    }, 700);
    return () => { alive = false; clearTimeout(timer); };
  }, [q, globalTick]);

  // every word card gets real examples (with Arabic) and a natural Arabic meaning, produced once per word and cached
  useEffect(() => {
    let alive = true;
    setInfo(undefined); setMoreEx(false);
    if (detail) fetchWordInfo(detail.word).then((r) => { if (alive) setInfo(r); });
    return () => { alive = false; };
  }, [detail?.word]);
  useEffect(() => {
    let alive = true;
    setGhInfo(null);
    if (globalHit) fetchWordInfo(globalHit.word).then((r) => { if (alive) setGhInfo(r); });
    return () => { alive = false; };
  }, [globalHit?.word]);
  const arMeaning = detail ? (detail.source === 'global' || !detail.arabic ? (info?.arabic || detail.arabic) : detail.arabic) : '';
  const exampleList = (() => {
    if (!detail) return [] as { en: string; ar: string }[];
    const own = easyExamples(detail).map((en) => ({ en, ar: '' }));
    const seenEx = new Set(own.map((e) => e.en.toLowerCase()));
    return [...own, ...(info?.examples || []).filter((e) => !seenEx.has(e.en.toLowerCase()))];
  })();

  function isSaved(word: string) { return saved.some((w) => w.word.toLowerCase() === word.toLowerCase()); }

  async function showWord(word: string) {
    if (looksLikeSentence(word)) return; // a sentence is translated below, not looked up
    if (isArabicText(word)) {
      // an Arabic query never goes to the English dictionary as-is: translate it, then open the best English word
      setDetail(null); setLooking(true);
      const cands = arCands.length ? arCands : await arabicToEnglish(word);
      setArCands(cands);
      // look the top candidates up in parallel and open the first one that resolves
      const tries = cands.slice(0, 3).map((c) => lookupWord(c, all).then((e) => { if (!e) throw new Error('none'); return e; }));
      const entry = await new Promise<LookupEntry | undefined>((resolve) => {
        let left = tries.length;
        if (!left) resolve(undefined);
        tries.forEach((t) => t.then(resolve, () => { left -= 1; if (left === 0) resolve(undefined); }));
      });
      if (entry) { setLooking(false); setDetail(entry); setGlobalHit(entry.source === 'global' ? entry : null); return; }
      setLooking(false);
      setManual({ word: cands[0] || '', meaning: word.trim(), type: 'noun', examples: '' });
      return;
    }
    setDetail(null); setLooking(true);
    const entry = await lookupWord(word, all);
    setLooking(false);
    if (entry) { setDetail(entry); setGlobalHit(entry.source === 'global' ? entry : null); }
    else setManual({ word, meaning: '', type: 'noun', examples: '' });
  }
  async function toggle(word: LookupEntry | any) {
    if (isSaved(word.word)) {
      const found = saved.find((w) => w.word.toLowerCase() === word.word.toLowerCase());
      if (found) await remove('savedWords', found.id);
    } else {
      await put('dictionary', {
        id: word.id || `saved-${word.word.toLowerCase()}`,
        word: word.word, meaning: word.meaning, type: word.type || 'word',
        examples: word.examples || [], arabic: word.arabic || '',
        phonetic: word.phonetic, audioUrl: word.audioUrl, definitions: word.definitions,
        synonyms: word.synonyms, source: word.source || 'global', sessionIds: word.sessionIds || [],
        addedBy: user!.id,
      });
      await put('savedWords', { studentId: user!.id, word: word.word, meaning: word.meaning, review: false, createdAt: today(), nextReview: today() });
    }
  }
  function pronounce(entry: any) {
    if (entry.audioUrl) { new Audio(entry.audioUrl).play().catch(() => speak(entry.word)); return; }
    speak(entry.word);
  }
  function speak(word: string) {
    try { const u = new SpeechSynthesisUtterance(word); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
  }
  async function saveManual() {
    const entry: any = {
      id: `manual-${manual.word.toLowerCase().replace(/\s+/g, '-')}`,
      word: manual.word.trim(), meaning: manual.meaning.trim(), type: manual.type,
      examples: manual.examples.split('\n').filter((x: string) => x.trim()),
      arabic: manual.meaning.trim(), source: 'manual', sessionIds: [], addedBy: user!.id,
    };
    await put('dictionary', entry);
    await put('savedWords', { studentId: user!.id, word: entry.word, meaning: entry.meaning, review: false, createdAt: today(), nextReview: today() });
    setManual(null); setDetail(null); setGlobalTick((t) => t + 1);
  }

  return <div className="stack">
    <PageTour id="dictionary" />
    <div><h1>{tr('الديكشنري')}</h1><p className="muted">{tr('تقدر تحفظ أي كلمة، أو تسمعها من المتحدثين الأصليين على YouGlish. الديكشنري فيه آلاف الكلمات الجاهزة، ولو مش موجودة بنجيب معناها من المصدر العالمي.')}</p></div>

    <div className="dict-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={tab === 'search'} className={tab === 'search' ? 'on' : ''} onClick={() => setTab('search')}>{tr('بحث في القاموس')}</button>
      <button type="button" role="tab" aria-selected={tab === 'collections'} className={tab === 'collections' ? 'on' : ''} onClick={() => setTab('collections')}>{tr('المجموعات')}</button>
      <button type="button" role="tab" aria-selected={tab === 'verbs'} className={tab === 'verbs' ? 'on' : ''} onClick={() => setTab('verbs')}>{tr('جدول الأفعال')}</button>
    </div>
    {tab === 'collections' && <CollectionsPanel subscribed={isSubscribed(user)} isSaved={isSaved} onSave={(item) => toggle({ word: item.word, meaning: item.meaning, arabic: item.meaning, examples: item.example ? [item.example] : [], type: 'phrase', source: 'manual' })} onYouGlish={(term) => setYg({ word: term, accent: 'us' })} />}
    {tab === 'verbs' && <VerbTablePanel />}
    {tab === 'search' && <>
    <Card className="search-hero">
      <div className="row"><span style={{ fontSize: '1.4rem' }}>🔎</span><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && q.trim() && !looksLikeSentence(q)) { if (isArabicText(q) && arCands[0]) showWord(arCands[0]); else showWord(q); } }} placeholder={tr('اكتب أي كلمة بالإنجليزي أو العربي... مثال: serendipity')} aria-label={tr('دوّر في الديكشنري')} /></div>
      {suggestions.length > 0 && <div className="dict-suggest">{suggestions.map((d) => <button key={d.id} type="button" className="dict-suggest-item en" dir="ltr" onClick={() => { setQ(d.word); showWord(d.word); }}>{d.word}</button>)}</div>}
      <div className="row" style={{ marginTop: '.7rem', justifyContent: 'flex-end' }}>
        <div className="row"><Button size="sm" variant="ghost" onClick={() => setManual(isArabicText(q) ? { word: '', meaning: q.trim(), type: 'noun', examples: '' } : { word: q.trim(), meaning: '', type: 'noun', examples: '' })}>{tr('+ ضيف كلمة')}</Button><Button size="sm" onClick={() => q.trim() && showWord(q)} disabled={!q.trim() || looking}>{looking ? tr('بندوّر...') : tr('دوّر عالميًا')}</Button></div>
      </div>
      {q.trim() && !looking && <div className="muted" style={{ marginTop: '.5rem', fontSize: '.82rem' }}>
        {tr('نتايج محلية:')} {localResults.length} · <button className="icon-btn" onClick={() => showWord(q)}>{tr('دوّر عالميًا عن "')}{q}" ←</button>
      </div>}
      {arCands.length > 0 && <div className="global-hit">
        <small className="muted">{tr('معناها بالإنجليزي')}</small>
        <div className="row" style={{ flexWrap: 'wrap', marginTop: '.4rem' }}>{arCands.map((w) => <button key={w} type="button" className="word-chip en" dir="ltr" onClick={() => showWord(w)}>{w}</button>)}</div>
      </div>}
      {looksLikeSentence(q) && <div className="global-hit">
        <small className="muted">{tr('الترجمة')}</small>
        {sentence ? <>
          <div style={{ marginTop: '.3rem', fontSize: '1.1rem' }} className={sentence.direction === 'ar-en' ? 'en' : ''} dir={sentence.direction === 'ar-en' ? 'ltr' : 'rtl'}>{sentence.translation}</div>
          {sentence.alternatives.length > 0 && <div className="muted" style={{ marginTop: '.4rem', fontSize: '.85rem' }}>{tr('طرق تانية تقولها')}: {sentence.alternatives.map((a, i) => <div key={i} className={sentence.direction === 'ar-en' ? 'en' : ''} dir={sentence.direction === 'ar-en' ? 'ltr' : 'rtl'}>• {a}</div>)}</div>}
          <div className="row" style={{ marginTop: '.5rem' }}><Button size="sm" variant="ghost" onClick={() => speak(sentence.direction === 'ar-en' ? sentence.translation : q.trim())}><Volume2 size={14} /> {tr('استماع')}</Button></div>
        </> : <div className="muted" style={{ marginTop: '.3rem' }}>{tr('بنترجم الجملة…')}</div>}
      </div>}
      {globalHit && <div className="global-hit">
        <div className="row between"><div><small className="muted">{tr('الديكشنري العالمي')}</small>
          <div className="row"><strong className="en" style={{ fontSize: '1.1rem' }}>{globalHit.word}</strong><Badge tone="blue">{globalHit.type}</Badge>{globalHit.phonetic && <span className="en muted" dir="ltr">{phon(globalHit.phonetic)}</span>}</div>
          <div className="en" dir="ltr">{globalHit.meaning}</div>
          {(ghInfo?.arabic || globalHit.arabic) && <div dir="rtl" style={{ marginTop: '.2rem' }}>{ghInfo?.arabic || globalHit.arabic}</div>}
          {ghInfo?.examples?.[0] && <div style={{ marginTop: '.3rem' }}><div className="en" dir="ltr" style={{ textAlign: 'left' }}>“{ghInfo.examples[0].en}”</div><div className="muted" dir="rtl" style={{ fontSize: '.85rem' }}>{ghInfo.examples[0].ar}</div></div>}
          {!!(globalHit.synonyms || []).length && <div className="row" style={{ marginTop: '.4rem' }}>{globalHit.synonyms!.slice(0, 6).map((x) => <span key={x} className="word-chip en">{x}</span>)}</div>}
        </div>
          <div className="row">
            <Button size="sm" variant="ghost" onClick={() => pronounce(globalHit)}>{tr('استماع')}</Button>
            <Button size="sm" variant="ghost" onClick={() => setYg({ word: globalHit.word, accent: 'us' })}>YouGlish</Button>
            <Button size="sm" onClick={() => toggle(globalHit)}>{isSaved(globalHit.word) ? tr('✓ محفوظة') : tr('ضيفها لكلماتي')}</Button>
          </div>
        </div>
      </div>}
    </Card>

    {wordOfDay && <Card className="word-day">
      <div className="between"><div><div className="muted">{tr('كلمة اليوم')}</div><h2 dir="ltr" className="en" style={{ fontSize: '1.7rem' }}>{wordOfDay.word}</h2><div>{wordOfDay.meaning} · {wordOfDay.type}</div></div>
        <div className="row"><Button variant="ghost" onClick={() => speak(wordOfDay.word)}><Volume2 size={16} /></Button><Button onClick={() => showWord(wordOfDay.word)}>{tr('افتح الكارت')}</Button></div>
      </div>
    </Card>}

    {q.trim() && <Card>
      <SectionTitle title={`Results (${localResults.length})`} />
      {localResults.length ? <div className="stack">{localResults.map((d) => <div key={d.id} className="word-row">
        <button className="icon-btn" onClick={() => setDetail({ ...d, source: d.source || 'local' })}><strong className="en" dir="ltr">{d.word}</strong></button>
        <span className="muted" dir="rtl">{d.meaning}</span>
        <div className="row"><Badge>{d.type}</Badge><button className="icon-btn" onClick={() => pronounce(d)}><Volume2 size={16} /></button><Button size="sm" variant={isSaved(d.word) ? 'ghost' : 'primary'} onClick={() => toggle(d)}>{isSaved(d.word) ? '✓' : tr('حفظ')}</Button></div>
      </div>)}</div> : <Empty icon="🔍" title={tr('مفيش نتايج محلية')} hint={tr('هنجرّب المصدر العالمي تلقائيًا، أو تقدر تضيف الكلمة بنفسك.')} />}
    </Card>}

    </>}

    <Modal open={!!detail} title={tr('كارت الكلمة')} onClose={() => setDetail(null)}>
      {detail && <div className="stack">
        <div className="between"><div><h2 dir="ltr" className="en" style={{ fontSize: '1.9rem' }}>{detail.word}</h2>
          <div className="row"><Badge tone="green">{detail.type}</Badge>{detail.phonetic && <span className="muted" dir="ltr">{phon(detail.phonetic)}</span>}<Badge tone={detail.source === 'global' ? 'blue' : 'muted'}>{detail.source === 'global' ? tr('الديكشنري العالمي') : detail.source === 'manual' ? tr('إضافة يدوية') : tr('من المنهج')}</Badge></div></div>
          <Button variant="ghost" onClick={() => pronounce(detail)}><Volume2 size={16} /> {tr('اسمع النطق')}</Button></div>
        {arMeaning && <div className="section-card"><h3>{tr('المعنى بالعربي')}</h3><p dir="rtl" style={{ fontSize: '1.15rem', margin: 0 }}>{arMeaning}</p></div>}
        <div className="section-card"><h3>{tr('التعريف')}</h3><p className="en" dir="ltr" style={{ margin: 0 }}>{detail.definitions?.[0] || detail.meaning}</p></div>
        <div className="section-card"><h3>{tr('أمثلة')}</h3>
          {(moreEx ? exampleList : exampleList.slice(0, 3)).map((ex, i) => <div key={i} style={{ marginBottom: '.5rem' }}>
            <div className="en" dir="ltr" style={{ textAlign: 'left', lineHeight: 1.8 }}>• {ex.en}</div>
            {ex.ar && <div className="muted" dir="rtl" style={{ fontSize: '.9rem' }}>{ex.ar}</div>}
          </div>)}
          {info === undefined && !exampleList.length && <p className="muted">{tr('بنجيب الأمثلة…')}</p>}
          {info !== undefined && !exampleList.length && <p className="muted">{tr('مفيش أمثلة متاحة.')}</p>}
          {!moreEx && exampleList.length > 3 && <Button size="sm" variant="ghost" onClick={() => setMoreEx(true)}>{tr('شوف أمثلة أكتر')} ({exampleList.length - 3})</Button>}
        </div>
        {detail.phonetic && <div className="section-card"><h3>{tr('النطق المكتوب')}</h3><p className="en" dir="ltr">{phon(detail.phonetic)}</p></div>}
        <div className="section-card"><h3>{tr('اسمعها في الاستخدام')}</h3>
          <div className="youglish-btns">{YOUGLISH_ACCENTS.map((a) => <button key={a.code} type="button" className="yg-btn en" onClick={() => setYg({ word: detail.word, accent: a.code })}>{a.label}</button>)}</div>
        </div>
        {detail.synonyms && detail.synonyms.length > 0 && <div className="section-card"><h3>{tr('المرادفات')}</h3><div className="row">{detail.synonyms.map((x) => <span key={x} className="word-chip en">{x}</span>)}</div></div>}
        {(detail.sessionIds || []).length > 0 && <div className="section-card"><h3>{tr('بتظهر في سيشنات')}</h3>{detail.sessionIds!.map((sid) => { const sess = data.sessions.find((x) => x.id === sid); return sess ? <div key={sid}><button className="icon-btn" onClick={() => { setDetail(null); go(`/session/${sid}`); }}>{sess.title} ←</button></div> : null; })}</div>}
        <Button onClick={() => toggle(detail)}>{isSaved(detail.word) ? tr('شيلها من المحفوظات') : tr('ضيفها لكلماتي')}</Button>
      </div>}
    </Modal>
    {yg && <YouGlishDock word={yg.word} accent={yg.accent} onAccent={(accent) => setYg({ word: yg.word, accent })} onClose={() => setYg(null)} />}

    <Modal open={!!manual} title={tr('ضيف كلمة بنفسك')} onClose={() => setManual(null)}>
      <Field label={tr('الكلمة')}><input dir="ltr" value={manual?.word || ''} onChange={(e) => setManual({ ...manual, word: e.target.value })} /></Field>
      <Field label={tr('المعنى بالعربي')}><input value={manual?.meaning || ''} onChange={(e) => setManual({ ...manual, meaning: e.target.value })} /></Field>
      <Field label={tr('النوع')}><select value={manual?.type || 'noun'} onChange={(e) => setManual({ ...manual, type: e.target.value })}>{['noun','verb','adjective','adverb','phrase','preposition'].map((x) => <option key={x}>{x}</option>)}</select></Field>
      <Field label={tr('أمثلة (واحد في كل سطر)')}><textarea dir="ltr" value={manual?.examples || ''} onChange={(e) => setManual({ ...manual, examples: e.target.value })} /></Field>
      <Button onClick={saveManual} disabled={!manual?.word?.trim() || !manual?.meaning?.trim()}>{tr('احفظ الكلمة')}</Button>
    </Modal>
  </div>;
}
