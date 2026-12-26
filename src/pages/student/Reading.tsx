import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, BookmarkPlus, Check, Lock, PenLine, Square, Volume2, X } from 'lucide-react';
import { useApp } from '../../lib/store';
import { Badge, Button, Card, Empty, Tabs } from '../../components/UI';
import { askSubscribe } from '../../components/Upsell';
import { levelFullyOpen, pickableLevels, sessionOpen, today } from '../../lib/domain';
import { lookupWord } from '../../lib/dictionaryProvider';
import { baseForms, localWord, readId, readingText, readScore, type ReadingText } from '../../lib/reading';
import { STORIES } from '../../lib/content/stories';
import { go } from '../../App';
import { speakWord } from './wordHelpers';
import { tr, uiDir } from '../../lib/i18n';

/** The levels whose lessons can be listed here, and the one shown first. */
export function useSkillLevel(has: (levelId: string) => boolean) {
  const { user, data } = useApp();
  const levels = (!user ? [] : user.role === 'admin' || user.subscribed === false ? [...data.levels].sort((a, b) => a.order - b.order) : pickableLevels(user, data.levels)).filter((l) => has(l.id));
  const [picked, setPicked] = useState('');
  const level = levels.find((l) => l.id === picked) || levels.find((l) => l.id === user?.levelId) || levels[0];
  return { levels, level, setPicked };
}

export function SkillRow({ n, title, sub, open, done, onClick }: { n: React.ReactNode; title: string; sub: string; open: boolean; done?: string | null; onClick: () => void }) {
  return <button type="button" className={`skill-row${open ? '' : ' is-closed'}`} onClick={onClick}>
    <span className="skill-n">{n}</span>
    <span className="skill-text"><strong className="en" dir="ltr">{title}</strong><small className="en" dir="ltr">{sub}</small></span>
    {!open ? <Lock size={17} aria-label={tr('🔒 مقفول')} /> : done ? <Badge tone="green"><Check size={13} aria-hidden="true" /> <span dir="ltr">{done}</span></Badge> : null}
  </button>;
}

/** "القراءة": the list of texts of a level, then one text with its questions. */
export function ReadingPage({ textKey }: { textKey?: string }) {
  const { user, data } = useApp();
  const { levels, level, setPicked } = useSkillLevel((id) => !!STORIES[id]);
  if (!user) return null;
  if (textKey) {
    const text = readingText(textKey);
    const session = data.sessions.find((s) => s.id === textKey);
    const lv = data.levels.find((l) => l.id === (session?.levelId || textKey.replace(/^story-/, '')));
    const open = !!lv && (session ? sessionOpen(user, session, data.levels) : levelFullyOpen(user, lv, data.levels));
    if (!text || !lv) return <Empty title={tr('الفقرة مش موجودة')} hint={tr('يمكن اتشالت أو الرابط غلط.')} />;
    if (!open) return <Card className="gate-card"><Lock size={34} /><h2>{tr('الفقرة دي مش مفتوحة في حسابك')}</h2><div className="row"><Button onClick={() => askSubscribe(lv.id)}>{tr('افتحها')}</Button><Button variant="ghost" onClick={() => go('/reading')}>{tr('رجوع للقراءة')}</Button></div></Card>;
    return <Reader key={textKey} text={text} canWrite={!!session} />;
  }
  if (!level) return <Empty icon="📖" title={tr('مفيش قراءة لمستواك لسه')} hint={tr('هتظهر هنا أول ما تتضاف.')} />;
  const sessions = data.sessions.filter((s) => s.levelId === level.id && readingText(s.id)).sort((a, b) => a.order - b.order);
  const storyOpen = levelFullyOpen(user, level, data.levels);
  return <div className="stack">
    <div><h1>{tr('القراءة')}</h1><p className="muted">{tr('اقرا، ودوس على أي كلمة تعرف معناها وتحفظها، وبعدين جاوب على الأسئلة.')}</p></div>
    {levels.length > 1 && <Tabs tabs={levels.map((l) => ({ id: l.id, label: l.title }))} active={level.id} onChange={setPicked} />}
    <div className="skill-list">
      {sessions.map((s) => { const t = readingText(s.id)!; const open = sessionOpen(user, s, data.levels);
        return <SkillRow key={s.id} n={s.order} title={t.title} sub={s.title} open={open} done={readScore(data, user.id, s.id)} onClick={() => (open ? go(`/reading/${s.id}`) : askSubscribe(level.id))} />; })}
      <SkillRow n={<BookOpen size={17} />} title={STORIES[level.id].title} sub="Story" open={storyOpen} done={readScore(data, user.id, `story-${level.id}`)} onClick={() => (storyOpen ? go(`/reading/story-${level.id}`) : askSubscribe(level.id))} />
    </div>
  </div>;
}

type Meaning = { word: string; ar: string; en: string; state: 'loading' | 'ready' | 'none' };

function Reader({ text, canWrite }: { text: ReadingText; canWrite: boolean }) {
  const { user: u, data, put } = useApp();
  const user = u!;
  const [word, setWord] = useState<Meaning | null>(null);
  const [playing, setPlaying] = useState(-1);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const run = useRef(0);
  const paras = useMemo(() => text.text.split(/\n+/).filter(Boolean), [text]);
  const marked = useMemo(() => new Set(text.highlight.flatMap((h) => h.toLowerCase().split(/\s+/)).filter((w) => w.length > 3)), [text]);
  const right = text.questions.filter((q, i) => answers[i] === q.correct).length;
  const saved = !!word && data.savedWords.some((w) => w.studentId === user.id && w.word.toLowerCase() === word.word.toLowerCase());

  function stop() { run.current++; setPlaying(-1); try { speechSynthesis.cancel(); } catch {} }
  useEffect(() => stop, []);
  function play() {
    stop();
    const id = run.current;
    const next = (n: number) => {
      if (run.current !== id) return;
      if (n >= paras.length) { setPlaying(-1); return; }
      setPlaying(n);
      try { const s = new SpeechSynthesisUtterance(paras[n]); s.lang = 'en-US'; s.rate = 0.9; s.onend = () => next(n + 1); s.onerror = () => { if (run.current === id) setPlaying(-1); }; speechSynthesis.speak(s); } catch { setPlaying(-1); }
    };
    next(0);
  }
  const lookup = useRef(0);
  async function tap(raw: string) {
    const n = ++lookup.current;
    stop();
    speakWord(raw);
    const own = localWord(raw, data.dictionary);
    if (own) { setWord({ word: own.word, ar: own.arabic, en: own.meaning, state: 'ready' }); return; }
    const forms = baseForms(raw);
    setWord({ word: forms[0], ar: '', en: '', state: 'loading' });
    for (const f of [forms[0], ...forms.slice(1, 3)]) {
      const hit: any = await lookupWord(f, []).catch(() => undefined);
      if (n !== lookup.current) return;
      if (hit && (hit.arabic || hit.meaning)) { setWord({ word: hit.word || f, ar: hit.arabic || '', en: hit.meaning || '', state: 'ready' }); return; }
    }
    setWord({ word: forms[0], ar: '', en: '', state: 'none' });
  }
  async function keep() {
    if (!word || saved) return;
    await put('savedWords', { studentId: user.id, word: word.word, meaning: word.ar || word.en, review: false, createdAt: today(), nextReview: today() });
  }
  async function check() {
    setChecked(true);
    await put('progress', { id: readId(user.id, text.key), studentId: user.id, sessionId: '', sectionId: `read:${text.key}:${right}/${text.questions.length}`, completedAt: today() });
  }

  return <div className="stack reader">
    <div className="row between"><Button variant="ghost" size="sm" onClick={() => go('/reading')}>{tr('رجوع للقراءة')}</Button>
      {playing >= 0 ? <Button size="sm" onClick={stop}><Square size={15} /> {tr('وقّف')}</Button> : <Button size="sm" onClick={play}><Volume2 size={16} /> {tr('اسمع النص')}</Button>}</div>
    <Card><h1 className="en" dir="ltr">{text.title}</h1>
      <div className="reader-text en" dir="ltr">{paras.map((p, k) => <p key={k} className={k === playing ? 'is-playing' : ''}>
        {p.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/).map((part, i) => (i % 2 ? <button key={i} type="button" className={`rw${marked.has(part.toLowerCase()) ? ' is-key' : ''}`} onClick={() => void tap(part)}>{part}</button> : part))}</p>)}</div>
      <p className="muted reader-hint">{tr('دوس على أي كلمة تشوف معناها.')}</p></Card>

    <Card><h2>{tr('فهمت إيه؟')}</h2>
      {text.questions.map((q, i) => <fieldset key={i} className="reader-q ltr-scope" dir="ltr"><legend className="en">{i + 1}. {q.q}</legend>
        {q.options.map((o) => <button key={o} type="button" disabled={checked} aria-pressed={answers[i] === o} onClick={() => setAnswers((a) => ({ ...a, [i]: o }))}
          className={`quiz-opt en${answers[i] === o ? ' selected' : ''}${checked && o === q.correct ? ' is-right' : ''}${checked && answers[i] === o && o !== q.correct ? ' is-wrong' : ''}`}>
          <span>{o}</span>{checked && o === q.correct && <Check size={16} />}{checked && answers[i] === o && o !== q.correct && <X size={16} />}</button>)}</fieldset>)}
      {!checked ? <Button disabled={Object.keys(answers).length < text.questions.length} onClick={() => void check()}>{tr('صحّح إجاباتي')}</Button>
        : <div className="stack"><p className="reader-result">{tr('جاوبت {0} من {1} صح', [right, text.questions.length])}</p>
          <div className="row"><Button variant="ghost" onClick={() => { setAnswers({}); setChecked(false); }}>{tr('جرّب تاني')}</Button>
            {canWrite && <Button onClick={() => go(`/writing/${text.key}`)}><PenLine size={16} /> {tr('اكتب عن نفس الموضوع')}</Button>}</div></div>}
    </Card>

    {word && <div className="word-sheet" role="dialog" aria-label={word.word} dir={uiDir()}>
      <div className="row between"><strong className="en" dir="ltr">{word.word}</strong><span className="row">
        <button type="button" className="icon-btn" aria-label={tr('استمع')} onClick={() => speakWord(word.word)}><Volume2 size={18} /></button>
        <button type="button" className="icon-btn" aria-label={tr('إغلاق')} onClick={() => setWord(null)}><X size={18} /></button></span></div>
      {word.state === 'loading' && <p className="muted">{tr('بندوّر على المعنى...')}</p>}
      {word.state === 'none' && <p className="muted">{tr('ملقيناش معنى للكلمة دي.')}</p>}
      {word.state === 'ready' && <>{word.ar && <p dir="rtl" className="word-ar">{word.ar}</p>}{word.en && word.en !== word.ar && <p dir="auto" className="en muted">{word.en}</p>}
        <Button size="sm" disabled={saved} onClick={() => void keep()}>{saved ? <Check size={15} /> : <BookmarkPlus size={15} />} {saved ? tr('محفوظة للمراجعة') : tr('احفظها للمراجعة')}</Button></>}
    </div>}
  </div>;
}
