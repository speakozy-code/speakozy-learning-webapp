import { VideoCard } from '../../components/VideoCard';
import { SESSION_VIDEOS } from '../../lib/videoSlots';
import { MORE } from '../../lib/content/more';
import { MoreTab } from './MoreTab';
import { VoiceRecorder, useRecordings } from './VoiceRecorder';
import { PageTour } from '../../components/Tour';
import { useEffect, useState } from 'react';
import { useApp } from '../../lib/store';
import { Card, Button, Badge, SectionTitle, Empty, fmtDate } from '../../components/UI';
import { isSubscribed } from '../../lib/subscription';
import { upcomingDate, sessionOpen, pdfAllowed, wordProgressId, speakProgressId, practiceId, stepSeenId, gradeQuestion, proportionalScore, scoreRule, lessonScore, uid, today } from '../../lib/domain';
import { go } from '../../App';
import { lookupWord } from '../../lib/dictionaryProvider';
import { WORD_MEANINGS } from '../../lib/wordMeanings';
import { grammarFor } from '../../lib/grammar/index.ts';
import { GrammarExplain, GrammarFormula, InfoBox } from '../../components/GrammarExplain';
import { SESSION_QUIZ_SIZE } from '../../lib/sessionQuizzes';
import { YOUGLISH_ACCENTS } from '../../lib/youglish';
import { YouGlishDock } from '../../components/YouGlishDock';
import { getBank } from '../../lib/questionBank';
import { lessonOverview } from '../../lib/overview';
import { whyWrong } from '../../lib/reasons';
import { priorFor } from '../../lib/review';
import { SubscribeButtons } from '../../components/Upsell';
import { labForLevel, labPartsForSession } from '../../lib/pronunciationLabs';
import { SessionPronunciation } from '../../components/PronunciationLab';
import { Play, Volume2, Star, Check, X } from 'lucide-react';

import { statusTone } from './shared';
import { sessionView as sessionStatus } from '../../lib/sessionDone';

import { materialPdf, PdfActions } from './materialPdf';
import { tr, uiDir } from '../../lib/i18n';

/** colour and label of an objective box, by what it asks the student to do */
const objKind = (t: string): 'rule' | 'use' | 'note' | 'slip' => /^Avoid|mistake/i.test(t) ? 'slip' : /^Learn|new words/i.test(t) ? 'use' : /^Use /i.test(t) ? 'note' : 'rule';
const OBJ_LABEL = { rule: 'Speaking', use: 'Words', note: 'Grammar', slip: 'Check yourself' } as const;

const partLabel = (key: string) => (key === 'word' ? tr('الكلمات') : key === 'grammar' ? tr('الجرامر') : key === 'pron' ? tr('النطق') : tr('الكويز'));

export function SessionPage({ sessionId }: any) {
  const { user, data, put, remove, grantScore, gradeQuiz, log } = useApp();
  const [tab, setTab] = useState('overview');
  const [gSlide, setGSlide] = useState(0);
  const [seen, setSeen] = useState<string[]>(['overview']);
  const [defs, setDefs] = useState<Record<string, string>>({});
  const [grammarAnswers, setGrammarAnswers] = useState<Record<string, string>>({});
  const [grammarResult, setGrammarResult] = useState<{ marks: Record<string, boolean>; score: number; max: number } | null>(null);
  const [card, setCard] = useState(0); // phones show one word card at a time
  const [yg, setYg] = useState<{ word: string; accent: string } | null>(null);
  const [wordAnswers, setWordAnswers] = useState<Record<string, string>>({});
  const [wordResult, setWordResult] = useState<{ marks: Record<string, boolean>; score: number; max: number } | null>(null);
  useEffect(() => { setGrammarResult(null); setGrammarAnswers({}); setWordAnswers({}); setWordResult(null); setYg(null); setSeen(['overview']); setTab('overview'); setGSlide(0); setCard(0); }, [sessionId]);
  useEffect(() => {
    const main = document.getElementById('app-main') || document.querySelector('.main');
    if (main) main.scrollTo({ top: 0, behavior: 'auto' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab, sessionId]);
  useEffect(() => {
    if (tab !== 'vocabulary') return;
    let alive = true;
    (async () => {
      const list = data.dictionary.filter((w: any) => (w.sessionIds || []).includes(sessionId));
      for (const w of list) {
        if (defs[w.word]) continue;
        try {
          const hit = await lookupWord(w.word, data.dictionary);
          if (!alive) return;
          const en = hit?.definitions?.find((d: string) => !/[\u0600-\u06FF]/.test(d))
            || (hit?.meaning && /^[A-Za-z]/.test(hit.meaning) && !/[\u0600-\u06FF]/.test(hit.meaning) ? hit.meaning : '');
          if (en) setDefs((d) => ({ ...d, [w.word]: en }));
        } catch {}
      }
    })();
    return () => { alive = false; };
  }, [tab, sessionId]);
  // opening Overview / Practice is saved, so the finished step stays ticked on the next visit
  useEffect(() => {
    if (!user || (tab !== 'overview' && tab !== 'practice')) return;
    const sess = data.sessions.find((x: any) => x.id === sessionId);
    if (!sess || !sessionOpen(user, sess, data.levels)) return;
    const sid = stepSeenId(sessionId, tab);
    if (data.progress.some((p) => p.studentId === user.id && p.sessionId === sessionId && p.sectionId === sid)) return;
    void put('progress', { studentId: user.id, sessionId, sectionId: sid, completedAt: today() });
  }, [tab, sessionId, user?.id]);
  const practiceRec = useRecordings(`${sessionId}:practice`);
  const s = data.sessions.find((x: any) => x.id === sessionId);
  if (!user) return null;
  if (!s) return <Empty title={tr('السيشن مش موجودة')} hint={tr('يمكن اتشالت أو الرابط غلط.')} />;
  const locked = !sessionOpen(user, s, data.levels);
  const done = data.progress.filter((p) => p.studentId === user.id && p.sessionId === s.id).map((p) => p.sectionId);
  const qs = data.questions.filter((q) => q.sessionId === s.id && !q.admin);
  const grammarQs = qs.filter((q) => q.scope === 'grammar');
  const st = sessionStatus(data, s, user.id);
  const words = data.dictionary.filter((w) => (w.sessionIds || []).includes(s.id));
  const wordDone = (w: string) => done.includes(wordProgressId(w));
  const totalParts = s.sections.length + words.length;
  const pct = totalParts ? Math.round(done.filter((d) => d.startsWith(`${s.id}-`) || d.startsWith('word:')).length / totalParts * 100) : 0;
  const customNotes = (data.grammarNotes || []).filter((n) => n.sessionId === s.id).sort((a, b) => a.order - b.order)
    .map((n) => ({ title: n.title, rule: n.rule, examples: n.examples, detail: n.detail || '' }));
  const topics = grammarFor(s.id);
  // the lesson's own grammar topics only: old imported notes are dropped whenever the lesson has real topics
  const slides: any[] = topics.length ? topics.map((t) => ({ title: t.title, rule: t.formula, detail: t.ar, examples: t.examples, mistakes: t.mistakes })) : customNotes;
  const overview = lessonOverview(s.title, topics, words);
  const bank = getBank(data).get(s.id);
  const talk = bank?.speaking || [];
  const wordQs = bank?.words || [];
  const grammarAll = bank?.grammar?.length ? bank.grammar : grammarQs;
  // one attempt only: when the student comes back, show their saved answers with the mistakes
  const priorWord = priorFor(data, user.id, wordQs as any, (q) => [`wordquiz:${s.id}:${q.id}`]);
  const priorGrammar = priorFor(data, user.id, grammarAll as any, (q) => [`gq:${s.id}:${q.id}`, practiceId('grammar', s.id, Number(String(q.id).split('-').pop()) || 1)]);
  const wordTaken = !!priorWord || !!wordResult;
  const grammarTaken = !!priorGrammar || !!grammarResult;
  const wAns = priorWord && !wordResult ? priorWord.answers : wordAnswers;
  const gAns = priorGrammar && !grammarResult ? priorGrammar.answers : grammarAnswers;
  const wRes = wordResult || (priorWord ? { marks: priorWord.marks, score: priorWord.score, max: priorWord.max } : null);
  const gRes = grammarResult || (priorGrammar ? { marks: priorGrammar.marks, score: priorGrammar.score, max: priorGrammar.max } : null);
  const sessionQuiz = bank?.session || [];
  const sessionQuizTaken = !!priorFor(data, user.id, sessionQuiz as any, (q) => [q.id]);
  const stepSaved = (t: string) => done.includes(stepSeenId(s.id, t));
  const allWordsStudied = words.length > 0 && words.every((w) => wordDone(w.word));
  const levelTitle = data.levels.find((l) => l.id === s.levelId)?.title;
  const lab = labForLevel(levelTitle);
  const levelSessions = data.sessions.filter((x: any) => x.levelId === s.levelId).sort((a: any, b: any) => a.order - b.order);
  const labParts = lab ? labPartsForSession(levelSessions.findIndex((x: any) => x.id === s.id), levelSessions.length) : [];
  const tabs = [
    { id: 'overview', label: tr('الشرح'), done: seen.includes('overview') || stepSaved('overview') },
    { id: 'vocabulary', label: `${tr('الكلمات')}${words.length ? ` (${words.length})` : ''}`, done: allWordsStudied },
    { id: 'grammar', label: tr('الجرامر'), done: grammarAll.length > 0 && grammarTaken },
    ...(lab && labParts.length ? [{ id: 'pronunciation', label: tr('النطق'), done: seen.includes('pronunciation') || stepSaved('pronunciation') }] : []),
    { id: 'practice', label: tr('التدريب'), done: seen.includes('practice') || stepSaved('practice') },
    { id: 'quiz', label: `${tr('الكويز')} (${sessionQuiz.length || SESSION_QUIZ_SIZE})`, done: sessionQuizTaken },
    { id: 'more', label: tr('تطوّر أكتر'), done: false },
  ];
  const tabIdx = tabs.findIndex((t) => t.id === tab);
  const nextTab = tabs[tabIdx + 1];
  const openTab = (id: string) => { setTab(id); setSeen((x) => (x.includes(id) ? x : [...x, id])); };
  const pronDone = done.includes(`pron:${s.id}`);
  async function completePron(correct: number, total: number, answers?: Record<string, string>) {
    if (locked || pronDone) return;
    if (answers && total > 0) {
      try {
        const srv = await gradeQuiz(s!.id, 'pron', answers); // cloud: graded on the server
        if (srv) { await put('progress', { studentId: user!.id, sessionId: s!.id, sectionId: `pron:${s!.id}`, completedAt: today() }); return; }
      } catch (e) { console.error('grade failed', e); return; }
    }
    const pts = total > 0 ? proportionalScore(correct, total, scoreRule(data.settings.scoreRules, 'pronunciation')) : scoreRule(data.settings.scoreRules, 'pronunciation');
    await put('progress', { studentId: user!.id, sessionId: s!.id, sectionId: `pron:${s!.id}`, completedAt: today() });
    if (pts > 0) await grantScore(user!.id, 'pronunciation', pts, `pron-${s!.id}-${user!.id}`).catch(() => {});
  }
  const ls = lessonScore(data, user.id, s.id, undefined, labParts.some((x: any) => x.kind === 'rule'));
  async function markWord(w: string) {
    if (locked || wordDone(w)) return;
    await put('progress', { studentId: user!.id, sessionId: s!.id, sectionId: wordProgressId(w), completedAt: today() });
  }
  function pronounce(w: any) {
    const word = typeof w === 'string' ? w : w.word;
    if (w && w.audioUrl) {
      const audio = new Audio(w.audioUrl);
      audio.play().catch(() => speak(word));
      return;
    }
    speak(word);
  }
  function speak(word: string) {
    try { const u = new SpeechSynthesisUtterance(word); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
  }
  function openYouglish(word: string, accent = 'us') {
    setYg({ word, accent });
  }
  function savedWord(w: string) { return data.savedWords.some((x) => x.studentId === user!.id && x.word.toLowerCase() === w.toLowerCase()); }
  async function toggleSave(w: any) {
    if (locked) return;
    if (savedWord(w.word)) {
      const found = data.savedWords.find((x) => x.studentId === user!.id && x.word.toLowerCase() === w.word.toLowerCase());
      if (found) await put('savedWords', { ...found, review: !found.review });
    } else {
      await put('savedWords', { studentId: user!.id, word: w.word, meaning: w.meaning, review: false, createdAt: today(), nextReview: today() });
    }
  }
  async function submitGrammar() {
    if (locked || !grammarAll.length || grammarTaken) return;
    try {
      const srv = await gradeQuiz(s!.id, 'grammar', Object.fromEntries(grammarAll.map((q) => [q.id, grammarAnswers[q.id] || '']))); // cloud: graded on the server
      if (srv) { setGrammarResult({ marks: srv.marks, score: srv.score, max: srv.max }); await log('grammar-quiz', `${s!.title} · ${srv.score}/${srv.max}`).catch(() => {}); return; }
    } catch (e) { console.error('grade failed', e); try { alert(tr('⚠️ الكويز ماتصحّحش — جرّب تاني')); } catch {} return; }
    let score = 0, max = 0;
    const marks: Record<string, boolean> = {};
    const jobs: Promise<any>[] = [];
    for (const q of grammarAll) {
      const g = gradeQuestion(q as any, grammarAnswers[q.id] || '');
      marks[q.id] = g.score > 0;
      score += g.score; max += q.points;
      jobs.push(put('attempts', { id: uid(), studentId: user!.id, sessionId: s!.id, questionId: `gq:${s!.id}:${q.id}`, answer: grammarAnswers[q.id] || '', autoScore: g.score, maxScore: q.points, status: g.auto ? (g.score > 0 ? 'approved' : 'rejected') : 'pending', createdAt: today() }));
    }
    setGrammarResult({ marks, score, max }); // show the result immediately, save in the background
    const gPts = proportionalScore(score, max, scoreRule(data.settings.scoreRules, 'grammarQuiz'));
    await Promise.allSettled(jobs); // the server only accepts points backed by saved attempts
    if (gPts > 0) await grantScore(user!.id, 'grammar', gPts, `grammar-${s!.id}-${user!.id}`).catch(() => {});
    await log('grammar-quiz', `${s!.title} · ${score}/${max}`).catch(() => {});
  }
  async function submitWordQuiz() {
    if (locked || !wordQs.length || wordTaken) return;
    try {
      const srv = await gradeQuiz(s!.id, 'word', Object.fromEntries(wordQs.map((q) => [q.id, wordAnswers[q.id] || '']))); // cloud: graded on the server
      if (srv) { setWordResult({ marks: srv.marks, score: srv.score, max: srv.max }); await log('word-quiz', `${s!.title} · ${srv.score}/${srv.max}`).catch(() => {}); return; }
    } catch (e) { console.error('grade failed', e); try { alert(tr('⚠️ الكويز ماتصحّحش — جرّب تاني')); } catch {} return; }
    let score = 0, max = 0;
    const marks: Record<string, boolean> = {};
    const jobs: Promise<any>[] = [];
    for (const q of wordQs) {
      const g = gradeQuestion(q as any, wordAnswers[q.id] || '');
      marks[q.id] = g.score > 0;
      score += g.score; max += q.points;
      jobs.push(put('attempts', { id: uid(), studentId: user!.id, sessionId: s!.id, questionId: `wordquiz:${s!.id}:${q.id}`, answer: wordAnswers[q.id] || '', autoScore: g.score, maxScore: q.points, status: g.auto ? (g.score > 0 ? 'approved' : 'rejected') : 'pending', createdAt: today() }));
    }
    setWordResult({ marks, score, max });
    const wPts = proportionalScore(score, max, scoreRule(data.settings.scoreRules, 'wordQuiz'));
    await Promise.allSettled(jobs); // the server only accepts points backed by saved attempts
    if (wPts > 0) await grantScore(user!.id, 'word', wPts, `wordquiz-${s!.id}-${user!.id}`).catch(() => {});
    await log('word-quiz', `${s!.title} · ${score}/${max}`).catch(() => {});
  }
  const doneParts = done.filter((d) => d.startsWith(`${s.id}-`) || d.startsWith('word:')).length;
  const speakRow = (i: number) => data.progress.find((p) => p.studentId === user.id && p.sessionId === s.id && p.sectionId === speakProgressId(s.id, i));
  async function toggleSpeak(i: number) {
    if (locked) return;
    const row: any = speakRow(i);
    if (row) await remove('progress', row.id);
    else await put('progress', { studentId: user!.id, sessionId: s!.id, sectionId: speakProgressId(s!.id, i), completedAt: today() });
  }
  return <div className="stack sess">
    <div className="row"><button className="icon-btn" onClick={() => window.history.length > 1 ? window.history.back() : go('/roadmap')}>{tr('→ السابق')}</button></div>
    <PageTour id={`session-${tab}`} />
    <Card className="session-head between">
      <div><div className="muted session-head-meta">Session {s.order} · {data.levels.find((l) => l.id === s.levelId)?.title}{(() => { const meta = [s.topic, upcomingDate(s.dueAt) ? fmtDate(s.dueAt) : ''].filter(Boolean); return meta.length ? ' · ' + meta.join(' · ') : ''; })()}</div><h1 className="session-head-title">{s.title}</h1></div>
      <Badge tone={locked ? 'muted' : statusTone[st.key]}>{locked ? tr('🔒 مقفول') : tr(st.label)}</Badge>
    </Card>
    {locked && <div className="note">{tr('🔒 تقدر تقرأ كل حاجة في السيشن دي، بس هي مقفولة لحسابك.')}
        {user.subscribed === false && <div className="row" style={{ marginTop: '.6rem' }}><SubscribeButtons size="sm" /></div>}
      </div>}
    <nav className="steps" dir={uiDir()} aria-label={tr('خطوات السيشن')}>{tabs.map((t, i) => <button key={t.id} className={`step ${tab === t.id ? 'active' : ''} ${t.done ? 'is-done' : ''}`} onClick={() => openTab(t.id)}>
      <span className="step-n">{t.done && tab !== t.id ? <Check size={14} strokeWidth={3} /> : i + 1}</span><span className="step-l">{t.label}</span>
    </button>)}</nav>
    <div className="sess-grid">
    <div className="sess-main stack">
    {user.subscribed === false && <Card className="shadow-inline">
      <div className="row between"><span>🎧 {tab === 'vocabulary' ? tr('عرف كلمات أكتر واستخدمها في كلامك.') : tab === 'grammar' ? tr('كمّل وتخلي الجرامر أسهل وميبقاش عقدة.') : tab === 'practice' ? tr('تاسكات يومية هتخليك تتكلم إنجليزي كل يوم وتوصل لهدفك أسرع.') : tab === 'quiz' ? tr('راجع الكلمات والجرامر قبل الكويز.') : tr('اسمع السيشن وردّد ورا المتحدث.')}</span>
        <SubscribeButtons size="sm" /></div>
    </Card>}
    {tab === 'quiz' ? <Card>
      <div className="between"><div><h3>{tr('كويز السيشن')}</h3><small className="muted">{sessionQuiz.length} {tr('سؤال على الكلمات والجرامر · النقاط على قد درجتك')}</small></div>
        <Button onClick={() => go(`/quiz/${s.id}`)} disabled={!sessionQuiz.length || locked}>{!sessionQuiz.length ? tr('مفيش أسئلة لسه') : sessionQuizTaken ? tr('مراجعة الكويز') : tr('ابدأ الكويز')}</Button></div>
    </Card> : <>
      {tab === 'vocabulary' && (words.length > 0 ? <div className="stack">
        <div className="vocab-nav"><button className="btn btn-ghost" onClick={() => setCard(Math.max(0, card - 1))} disabled={card === 0}>{tr('السابق')}</button><b dir="ltr">{Math.min(card + 1, words.length)} / {words.length}</b><button className="btn btn-ghost" onClick={() => setCard(Math.min(words.length - 1, card + 1))} disabled={card >= words.length - 1}>{tr('الكلمة الجاية')}</button></div>
        <div className="vocab-grid">{words.map((w, n) => {
        const def = defs[w.word] || WORD_MEANINGS[w.word?.toLowerCase()?.trim()]?.definition || '';
        const example = (w.examples || [])[0] || '';
        const known = wordDone(w.word);
        return <article key={w.id} dir="ltr" className={`vocab-card ltr-scope ${known ? 'is-done' : ''} ${n === card ? 'is-current' : ''}`}>
          <div className="vocab-top">
            <span className="vocab-index">{String(n + 1).padStart(2, '0')}</span>
            <Badge tone="blue">{w.type || 'word'}</Badge>
            <span className="vocab-tools">
              <button className="icon-btn play-btn" title={tr('اسمع الكلمة دي في كلام حقيقي')} onClick={() => openYouglish(w.word)}><Play size={16} /></button>
              <button className="icon-btn" title={tr('شغّل النطق الأصلي')} onClick={() => pronounce(w)}><Volume2 size={16} /></button>
              <button className="icon-btn" title={savedWord(w.word) ? tr('شيلها من كلماتي') : tr('احفظ الكلمة')} onClick={() => toggleSave(w)} disabled={locked}>{savedWord(w.word) ? <Star size={16} /> : <Star size={16} strokeWidth={1.5} />}</button>
            </span>
          </div>
          <div className="vocab-word en" dir="ltr">{w.word}</div>
          {w.phonetic && <div className="vocab-phonetic en" dir="ltr">/{w.phonetic}/</div>}
          {(w.arabic || w.meaning) && <div className="vocab-meaning" dir="rtl">{w.arabic || w.meaning}</div>}
          {def && <div className="vocab-def en" dir="ltr">{def}</div>}
          {example && <div className="vocab-example en" dir="ltr">“{example}”</div>}
          <div className="youglish-row">
            <span className="youglish-label" dir={uiDir()}>{tr('اسمعها في الاستخدام')}</span>
            <span className="youglish-btns">
              {YOUGLISH_ACCENTS.map((a) => <button key={a.code} type="button" className="yg-btn en"
                onClick={() => openYouglish(w.word, a.code)}
                title={`Hear “${w.word}” in ${a.label} English`}>{a.label}</button>)}
            </span>
          </div>
          <button className={`btn vocab-known ${known ? 'btn-ghost' : 'btn-primary'}`} onClick={() => { void markWord(w.word); if (n < words.length - 1) setCard(n + 1); }} disabled={locked || known}>
            {known ? tr('✓ اتذاكرت') : tr('عارف الكلمة دي')}
          </button>
        </article>;
      })}</div>
        {!allWordsStudied && words.length > 0 && <div className="note">{tr('علّم كل الكلمات إنها اتذاكرت عشان يفتح كويز الكلمات.')}</div>}
        {allWordsStudied && wordQs.length > 0 && <Card className="grammar-training ltr-scope">
          <div className="between"><div><h3 dir="ltr">Words Quiz</h3><small className="muted" dir={uiDir()}>{tr('راجع الكلمات الجديدة بتاعة السيشن دي.')}</small></div><Badge tone="green">{tr('{0} سؤال', [wordQs.length])}</Badge></div>
          {wordTaken && <div className="note" dir={uiDir()} style={{ marginTop: '.6rem' }}>{tr('الكويز ده اتحل قبل كده (محاولة واحدة) — دي إجاباتك والغلطات متعلّم عليها.')}</div>}
          <div className="stack" style={{ marginTop: '.8rem' }}>{wordQs.map((q, i) => <div key={q.id} className="exercise-item">
            <div className="between"><strong>{i + 1}. {q.prompt}</strong>{wRes && <Badge tone={wRes.marks[q.id] ? 'green' : 'red'}>{wRes.marks[q.id] ? tr('✓ صح') : `✗ ${String(q.correct)}`}</Badge>}</div>
            {wRes && !wRes.marks[q.id] && <div className="why-box" dir="rtl">{whyWrong(q as any, s.id, data.dictionary)}</div>}
            {q.options.length ? <div className="row" style={{ flexWrap: 'wrap', marginTop: '.4rem' }}>{q.options.map((o) => <label key={o} className={`quiz-opt ${wAns[q.id] === o ? 'selected' : ''}`}><input type="radio" name={q.id} checked={wAns[q.id] === o} onChange={() => setWordAnswers((a) => ({ ...a, [q.id]: o }))} disabled={locked || wordTaken} style={{ width: 'auto' }} /> <span>{o}</span></label>)}</div>
              : <input value={wAns[q.id] || ''} onChange={(e) => setWordAnswers((a) => ({ ...a, [q.id]: e.target.value }))} placeholder={tr('اكتب الكلمة الناقصة…')} disabled={locked || wordTaken} dir="ltr" />}
          </div>)}</div>
          {!wordTaken && <Button style={{ marginTop: '.8rem' }} onClick={submitWordQuiz} disabled={locked || wordTaken || !wordQs.every((q) => (wAns[q.id] || '').trim())}>{tr('صحح إجابات الكلمات')}</Button>}
          {wRes && <div className="result-good" style={{ marginTop: '.6rem' }}>{tr('درجة الكلمات:')} {wRes.score} / {wRes.max}</div>}
        </Card>}
      </div> : <Empty title={tr('مفيش كلمات في السيشن دي')} hint={tr('الكلمات هتظهر هنا أول ما تتضاف للديكشنري.')} />)}
      {tab === 'grammar' && <>
        {slides.length ? <div className="stack">{slides.map((t: any, i: number) => i === Math.min(gSlide, slides.length - 1) && <Card key={`${s.id}-${i}`} className="grammar-topic">
          <div className="grammar-kicker">GRAMMAR · {i + 1} / {slides.length}</div>
          <h2 className="en" dir="ltr">{t.title}</h2>
          {t.rule && <GrammarFormula rule={t.rule} />}
          {t.detail && <GrammarExplain text={t.detail} />}
          {t.examples?.length > 0 && <div className="grammar-examples">
            <div className="grammar-label" dir="ltr">Examples</div>
            {t.examples.map((ex: string, k: number) => <button key={k} type="button" className="grammar-example en" dir="ltr" onClick={() => speak(ex)} title={tr('استمع')}><Volume2 size={16} aria-hidden="true" /><span>{ex}</span></button>)}
          </div>}
          {t.mistakes?.length > 0 && <div className="grammar-mistakes">
            <div className="grammar-label" dir="ltr">Common Mistakes</div>
            {t.mistakes.map(([wrong, right]: [string, string], k: number) => <div key={k} className="grammar-mistake en" dir="ltr">
              <div className="gm-wrong"><X size={15} aria-hidden="true" /><s>{wrong}</s></div>
              <div className="gm-right"><Check size={15} aria-hidden="true" /><span>{right}</span></div>
            </div>)}
          </div>}
          {slides.length > 1 && <div className="grammar-nav" dir="ltr" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.6rem', marginTop: '1rem' }}>
            <Button variant="ghost" onClick={() => setGSlide(Math.max(0, i - 1))} disabled={i === 0}>{tr('السابق')}</Button>
            <span className="muted">{i + 1} / {slides.length}</span>
            <Button onClick={() => setGSlide(Math.min(slides.length - 1, i + 1))} disabled={i >= slides.length - 1}>{tr('التالي')}</Button>
          </div>}
        </Card>)}</div> : <Empty title={tr('مفيش جرامر لسه')} hint={tr('ملاحظات الجرامر للسيشن دي هتظهر هنا.')} />}
        {grammarAll.length > 0 && <Card className="grammar-training ltr-scope">
          <div className="between"><div><h3 dir="ltr">Grammar Practice</h3><small className="muted" dir={uiDir()}>{tr('الممارسة بعد الشرح.')}</small></div><Badge tone="green">{tr('{0} سؤال', [grammarAll.length])}</Badge></div>
          {grammarTaken && <div className="note" dir={uiDir()} style={{ marginTop: '.6rem' }}>{tr('الكويز ده اتحل قبل كده (محاولة واحدة) — دي إجاباتك والغلطات متعلّم عليها.')}</div>}
          <div className="stack" style={{ marginTop: '.8rem' }}>{grammarAll.map((q, i) => <div key={q.id} className="exercise-item">
            <div className="between"><strong>{i + 1}. {q.prompt}</strong>{gRes && <Badge tone={gRes.marks[q.id] ? 'green' : 'red'}>{gRes.marks[q.id] ? tr('✓ صح') : `✗ ${String(q.correct)}`}</Badge>}</div>
            {gRes && !gRes.marks[q.id] && <div className="why-box" dir="rtl">{whyWrong(q as any, s.id, data.dictionary)}</div>}
            <div className="row" style={{ flexWrap: 'wrap', marginTop: '.4rem' }}>{q.options.map((o) => <label key={o} className={`quiz-opt ${gAns[q.id] === o ? 'selected' : ''}`}><input type="radio" name={q.id} checked={gAns[q.id] === o} onChange={() => setGrammarAnswers((a) => ({ ...a, [q.id]: o }))} disabled={locked || grammarTaken} style={{ width: 'auto' }} /> <span>{o}</span></label>)}</div>
          </div>)}</div>
          {!grammarTaken && <Button style={{ marginTop: '.8rem' }} onClick={submitGrammar} disabled={locked || grammarTaken || !grammarAll.every((q) => gAns[q.id])}>{tr('صحح إجابات الجرامر')}</Button>}
          {gRes && <div className="result-good" style={{ marginTop: '.6rem' }}>{tr('درجة الجرامر:')} {gRes.score} / {gRes.max}</div>}
        </Card>}
      </>}
      {tab === 'pronunciation' && lab && <SessionPronunciation sessionId={s.id} lab={lab} parts={labParts} locked={locked} completed={pronDone} onComplete={completePron} onYouGlish={(word) => openYouglish(word)} />}
      {tab === 'practice' && <div className="stack ltr-scope" dir="ltr">
        <Card className="activity-card">
          <SectionTitle title="Speaking Practice" action={<Badge tone="blue">{tr('{0} سؤال', [talk.length])}</Badge>} />
          <p className="muted" dir={uiDir()}>{tr('أسئلة مفتوحة للتدريب — اتكلم بصوت عالي أو سجّل إجابتك تحت كل سؤال، وعلّم على كل سؤال جاوبت عليه. التعليم ده لمتابعتك إنت بس ومش بيتحسب عليه نقط.')}</p>
          {talk.map((q, i) => { const ticked = !!speakRow(i); return <div key={i} className="stack" style={{ gap: '.4rem' }}>
            <label className={`req-item speak-item${ticked ? ' is-ticked' : ''}`}><input type="checkbox" className="speak-check" checked={ticked} onChange={() => void toggleSpeak(i)} disabled={locked} /><span className="req-check">{i + 1}</span><span dir="ltr" className="en" style={{ flex: 1 }}>{q}</span></label>
            <div dir={uiDir()} style={{ paddingInlineStart: '2.4rem' }}><VoiceRecorder sessionKey={`${sessionId}:practice`} index={i} question={String(q)} saved={practiceRec.saved.filter((r) => r.question_index === i)} onSaved={practiceRec.add} onDeleted={practiceRec.remove} disabled={locked} /></div>
          </div>; })}
        </Card>
      </div>}
      {tab === 'more' && (MORE[s.id] ? <MoreTab more={MORE[s.id]} sessionId={s.id} onYouglish={openYouglish} />
        : <Card className="stack"><h3>{tr('تطوّر أكتر')}</h3><p className="muted">{tr('تدريب إضافي للسيشن دي قريبًا. لحد ما ينزل، كمّل من المصادر والشادوينج.')}</p><div className="row"><Button onClick={() => go('/resources')}>{tr('افتح المصادر')}</Button><Button variant="ghost" onClick={() => go('/shadowing')}>{tr('افتح الشادوينج')}</Button></div></Card>)}
      {tab === 'overview' && <div className="stack" dir="ltr">
        <VideoCard key={s.id} youtubeId={SESSION_VIDEOS[s.id]} title={tr('فيديو شرح السيشن')} />
        <article className="brief-card lesson-score">
          <div className="brief-kicker" dir={uiDir()}>{tr('درجة الدرس')}</div>
          <h3>{ls.total} / {ls.max}</h3>
          <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}>{ls.parts.map((p) => <Badge key={p.key} tone={p.got >= p.max && p.max > 0 ? 'green' : 'blue'}>{partLabel(p.key)} <bdi dir="ltr">{p.got}/{p.max}</bdi></Badge>)}</div>
          <small className="muted" dir={uiDir()}>{tr('خلّص الكلمات والجرامر والنطق وكويز الدرس علشان تاخد 100 من 100.')}</small>
        </article>
        <article className="brief-card">
          <div className="brief-kicker">Objectives</div>
          <h3>Lesson objectives</h3>
          <div className="gx obj-boxes">{overview.objectives.map((item, i) => <InfoBox key={i} kind={objKind(item)} label={`${i + 1} · ${OBJ_LABEL[objKind(item)]}`} dir="ltr"><span className="en">{item}</span></InfoBox>)}</div>
        </article>
        <Card className="brief-card kind-summary">
          <div className="brief-kicker">Summary</div>
          <p className="brief-summary en" dir="ltr">{overview.summary}</p>
        </Card>
      </div>}
    </>}
    </div>
    <aside className="sess-aside">
      <Card className="study-progress">
        <div className="between"><span className="muted">{tr('تقدم السيشن')}</span><strong>{pct}%</strong></div>
        <div className="progress-track"><span style={{ width: `${pct}%` }} /></div>
        <small className="muted">{doneParts} {tr('من')} {totalParts} {tr('جزء خلص')}</small>
      </Card>
      {nextTab && <div className="next-step">
        <small>{tr('الخطوة الجاية')}</small>
        <strong>{nextTab.label}</strong>
        <button className="btn btn-primary" onClick={() => openTab(nextTab.id)}>{tr('كمّل ←')}</button>
      </div>}
      {materialPdf(s) && <Card className="pdf-line">
        <strong>{tr('ملخص العرض للمراجعة')}</strong>
        <div className="row" style={{ marginTop: '.5rem' }}><PdfActions s={s} extra={pdfAllowed(user, s, data.levels) && s.driveUrl ? <a className="btn btn-ghost btn-sm" href={s.driveUrl} target="_blank" rel="noreferrer">{tr('PDF من الدرايف ↗')}</a> : null} /></div>
      </Card>}
      {s.driveUrl && isSubscribed(user) && <Card>
        <strong>{tr('مصدر إضافي للمشاهدة')}</strong>
        <p className="muted" style={{ margin: '.4rem 0 .6rem' }}>{tr('للمشاهدة بس. لو ما فتحش، يمكن صلاحيات الملف غلط — المحتوى المكتوب هنا كامل.')}</p>
        <a className="btn btn-ghost btn-sm" href={s.driveUrl} target="_blank" rel="noreferrer">{tr('افتح الملف ↗')}</a>
      </Card>}
    </aside>
    </div>
    <div className="lesson-bar">
      <button className="btn btn-ghost" onClick={() => openTab(tabs[tabIdx - 1].id)} disabled={tabIdx <= 0}>{tr('السابق')}</button>
      {nextTab ? <button className="btn btn-primary" onClick={() => openTab(nextTab.id)}>{tr('التالي')}: {nextTab.label}</button> : <button className="btn btn-primary" onClick={() => go('/roadmap')}>{tr('خلّصت الدرس')}</button>}
    </div>
    {yg && <YouGlishDock word={yg.word} accent={yg.accent} onAccent={(accent) => setYg({ word: yg.word, accent })} onClose={() => setYg(null)} />}
  </div>;
}
