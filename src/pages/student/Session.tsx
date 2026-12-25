import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lock, Play, Star, Volume2, X } from 'lucide-react';
import { useApp } from '../../lib/store';
import { go } from '../../App';
import { PageTour } from '../../components/Tour';
import { VideoCard } from '../../components/VideoCard';
import { LessonSide } from '../../components/LessonSide';
import { Card, Button, Badge, SectionTitle, Empty } from '../../components/UI';
import { GrammarExplain, GrammarFormula, InfoBox } from '../../components/GrammarExplain';
import { PronunciationSlide, pronSlides, type PronSlide } from '../../components/PronunciationLab';
import { LockedNote } from '../../components/Upsell';
import { YouGlishDock } from '../../components/YouGlishDock';
import { SESSION_VIDEOS } from '../../lib/videoSlots';
import { MORE } from '../../lib/content/more';
import { sessionOpen, pdfAllowed, wordProgressId, speakProgressId, practiceId, stepSeenId, gradeQuestion, proportionalScore, scoreRule, uid, today } from '../../lib/domain';
import { blockedBy } from '../../lib/sessionDone';
import { sessionScore } from '../../lib/sessionScore';
import { readPlace, savePlace } from '../../lib/lessonPlace';
import { lookupWord } from '../../lib/dictionaryProvider';
import { WORD_MEANINGS } from '../../lib/wordMeanings';
import { grammarFor } from '../../lib/grammar/index.ts';
import { YOUGLISH_ACCENTS } from '../../lib/youglish';
import { getBank } from '../../lib/questionBank';
import { lessonOverview } from '../../lib/overview';
import { priorFor } from '../../lib/review';
import { labForLevel, labPartsForSession } from '../../lib/pronunciationLabs';
import type { Question } from '../../types';
import { MoreTab } from './MoreTab';
import { QuizReview, QuizSlide, type QuizView } from './Quiz';
import { VoiceRecorder, useRecordings } from './VoiceRecorder';
import { materialPdf, PdfActions } from './materialPdf';
import { tr, uiDir, isEnglish } from '../../lib/i18n';

/** colour and label of an objective box, by what it asks the student to do */
const objKind = (t: string): 'rule' | 'use' | 'note' | 'slip' => /^Avoid|mistake/i.test(t) ? 'slip' : /^Learn|new words/i.test(t) ? 'use' : /^Use /i.test(t) ? 'note' : 'rule';
const OBJ_LABEL = { rule: 'Speaking', use: 'Words', note: 'Grammar', slip: 'Check yourself' } as const;
const partLabel = (key: string) => (key === 'word' ? tr('الكلمات') : key === 'grammar' ? tr('الجرامر') : key === 'pron' ? tr('النطق') : tr('الكويز'));

type QuizKind = 'word' | 'grammar' | 'quiz';
type StepId = 'overview' | 'vocabulary' | 'grammar' | 'pronunciation' | 'practice' | 'quiz' | 'more';
/** YouTube results for one grammar rule, explained in Arabic. */
const ruleOnYoutube = (title: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`شرح قاعدة ${title.replace(/[/·:…?]+/g, ' ').replace(/\s+/g, ' ').trim()} في الانجليزي بالعربي`)}`;
type Slide = { t: 'overview' } | { t: 'word'; n: number } | { t: 'topic'; n: number } | { t: 'q'; kind: QuizKind; n: number } | { t: 'result'; kind: QuizKind } | { t: 'pron'; slide: PronSlide } | { t: 'talk'; n: number } | { t: 'more' } | { t: 'empty'; title: string };

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
}
let playing: HTMLAudioElement | null = null;
function hush() { try { playing?.pause(); speechSynthesis.cancel(); } catch {} playing = null; }
function pronounce(w: any) {
  hush();
  if (!w.audioUrl) return speak(w.word);
  const audio = new Audio(w.audioUrl);
  playing = audio;
  audio.play().catch(() => { if (playing === audio) speak(w.word); });
}

/** Decides whether the session may be opened at all, then shows the lesson player. */
export function SessionPage({ sessionId }: any) {
  const { user, data } = useApp();
  const s = data.sessions.find((x: any) => x.id === sessionId);
  if (!user) return null;
  if (!s) return <Empty title={tr('السيشن مش موجودة')} hint={tr('يمكن اتشالت أو الرابط غلط.')} />;
  const back = <Button variant="ghost" onClick={() => go('/roadmap')}>{tr('رجوع لكورساتي')}</Button>;
  if (!sessionOpen(user, s, data.levels)) return <Card className="gate-card"><Lock size={34} />
    <h2>{tr('السيشن دي مش مفتوحة في حسابك')}</h2>
    <LockedNote levelId={s.levelId} />{back}</Card>;
  const prev = blockedBy(data, s, user);
  if (prev) return <Card className="gate-card"><Lock size={34} />
    <h2>{tr('خلّص مذاكرة السيشن اللي فاتت الأول')}</h2>
    <p className="muted">{tr('ذاكر الكلمات والجرامر وحل الكويزات بتاعة')} <bdi dir="ltr">{prev.title}</bdi>{tr('، وبعدها السيشن دي هتفتح لوحدها.')}</p>
    <div className="row"><Button onClick={() => go(`/session/${prev.id}`)}>{tr('كمّل السيشن اللي فاتت')}</Button>{back}</div></Card>;
  return <LessonPlayer key={s.id} sessionId={s.id} />;
}

/** The lesson as slides: one word, one rule or one question at a time, always moved with the same back / next bar. */
function LessonPlayer({ sessionId }: { sessionId: string }) {
  const { user: u, data, put, remove, grantScore, gradeQuiz, log } = useApp();
  const user = u!;
  const s = data.sessions.find((x) => x.id === sessionId)!;
  const saved = useMemo(() => readPlace(user.id, sessionId), []);
  const [step, setStep] = useState<StepId | ''>((saved?.step as StepId) || '');
  const [idx, setIdx] = useState(saved?.idx || 0);
  const [answers, setAnswers] = useState<Record<string, string>>(saved?.answers || {});
  const [results, setResults] = useState<Partial<Record<QuizKind, QuizView>>>({});
  const [defs, setDefs] = useState<Record<string, string>>({});
  const [yg, setYg] = useState<{ word: string; accent: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const rec = useRecordings(`${sessionId}:practice`);

  const done = useMemo(() => new Set(data.progress.filter((p) => p.studentId === user.id && p.sessionId === s.id).map((p) => p.sectionId)), [data.progress, user.id, s.id]);
  const words = useMemo(() => data.dictionary.filter((w) => (w.sessionIds || []).includes(s.id)), [data.dictionary, s.id]);
  const known = (w: string) => done.has(wordProgressId(w));
  const allWords = words.every((w) => known(w.word));
  const topics = grammarFor(s.id);
  const custom = (data.grammarNotes || []).filter((n) => n.sessionId === s.id).sort((a, b) => a.order - b.order);
  // the lesson's own grammar topics only: old imported notes are dropped whenever the lesson has real topics
  const rules: any[] = topics.length ? topics.map((t) => ({ title: t.title, rule: t.formula, detail: t.ar, examples: t.examples, mistakes: t.mistakes })) : custom;
  const overview = lessonOverview(s.title, topics, words);
  const bank = getBank(data).get(s.id);
  const talk = bank?.speaking || [];
  const quizQs: Record<QuizKind, Question[]> = {
    word: (bank?.words || []) as any,
    grammar: (bank?.grammar?.length ? bank.grammar : data.questions.filter((q) => q.sessionId === s.id && !q.admin && q.scope === 'grammar')) as any,
    quiz: (bank?.session || []) as any,
  };
  const attemptId = (kind: QuizKind, q: Question) => (kind === 'word' ? `wordquiz:${s.id}:${q.id}` : kind === 'grammar' ? `gq:${s.id}:${q.id}` : q.id);
  // one attempt only: when the student comes back, the saved answers and mistakes are shown
  const taken = (kind: QuizKind): QuizView | null => results[kind] || priorFor(data, user.id, quizQs[kind], (q) => [attemptId(kind, q), ...(kind === 'grammar' ? [practiceId('grammar', s.id, Number(String(q.id).split('-').pop()) || 1)] : [])]);
  const view: Record<QuizKind, QuizView | null> = { word: taken('word'), grammar: taken('grammar'), quiz: taken('quiz') };
  const lab = labForLevel(data.levels.find((l) => l.id === s.levelId)?.title);
  const siblings = data.sessions.filter((x) => x.levelId === s.levelId).sort((a, b) => a.order - b.order);
  const labParts = lab ? labPartsForSession(siblings.findIndex((x) => x.id === s.id), siblings.length) : [];
  const labSlides = pronSlides(lab, labParts);
  const labQs = labSlides.flatMap((x) => (x.kind === 'question' ? [x.i] : []));
  const pronDone = done.has(`pron:${s.id}`);
  const pronKey = (i: number) => `pron:${s.id}:${i}`;
  const picked: Record<number, number> = Object.fromEntries(labQs.filter((i) => answers[pronKey(i)] !== undefined).map((i) => [i, Number(answers[pronKey(i)])]));

  const quizPart = (kind: QuizKind): Slide[] => (!quizQs[kind].length ? [] : view[kind] ? [{ t: 'result', kind }] : quizQs[kind].map((_, n) => ({ t: 'q', kind, n })));
  const slides: Record<StepId, Slide[]> = {
    overview: [{ t: 'overview' }],
    vocabulary: [...words.map((_, n): Slide => ({ t: 'word', n })), ...quizPart('word')], // the words quiz comes only after the last word
    grammar: [...rules.map((_, n): Slide => ({ t: 'topic', n })), ...quizPart('grammar')],
    pronunciation: labSlides.map((slide) => ({ t: 'pron', slide })),
    practice: talk.map((_, n) => ({ t: 'talk', n })),
    quiz: quizPart('quiz'),
    more: [{ t: 'more' }],
  };
  const wordsOk = allWords && (!!view.word || !quizQs.word.length);
  const grammarOk = !!view.grammar || !quizQs.grammar.length;
  const seen = (id: string) => done.has(stepSeenId(s.id, id));
  const steps = ([
    { id: 'overview', label: tr('الشرح'), done: seen('overview') },
    { id: 'vocabulary', label: tr('الكلمات'), done: wordsOk },
    { id: 'grammar', label: tr('الجرامر'), done: wordsOk && grammarOk },
    ...(labSlides.length ? [{ id: 'pronunciation', label: tr('النطق'), done: pronDone || (!labQs.length && seen('pronunciation')) }] : []),
    { id: 'quiz', label: tr('الكويز'), done: !!view.quiz },
    { id: 'practice', label: tr('التحدث'), done: seen('practice') },
    { id: 'more', label: tr('تطوّر أكتر'), done: false },
  ] as { id: StepId; label: string; done: boolean }[]).filter((x) => slides[x.id].length);
  const free = user.role === 'admin';
  // strict order: a step opens only when every step before it is finished (a quiz already taken can always be reviewed)
  const canOpen = (id: StepId) => { const n = steps.findIndex((x) => x.id === id); return free || ((id === 'grammar' || id === 'quiz') && steps[n]?.done) || steps.slice(0, n).every((x) => x.done || x.id === 'overview'); };
  const firstOpen = (id: StepId) => { // reopening a step continues at its first unfinished slide
    if (id === 'pronunciation' && !pronDone) return Math.max(0, labSlides.findIndex((x) => x.kind === 'question' && picked[x.i] === undefined && Object.keys(picked).length > 0));
    if (id !== 'vocabulary') return 0;
    const n = words.findIndex((w) => !known(w.word));
    return n >= 0 ? n : view.word ? 0 : words.length;
  };
  const wanted = steps.find((x) => x.id === step && canOpen(x.id)) || steps.find((x) => !x.done && canOpen(x.id)) || steps[0];
  const cur = wanted.id;
  const list = slides[cur];
  const at = Math.min(step === cur ? idx : firstOpen(cur), list.length - 1);
  const slide = list[at];
  const stepAt = steps.findIndex((x) => x.id === cur);
  const nextStep = steps[stepAt + 1];
  const prevStep = steps[stepAt - 1];
  const place = (id: StepId, n: number) => { setStep(id); setIdx(n); };

  useEffect(() => { savePlace(user.id, s.id, { step: cur, idx: at, answers }); }, [cur, at, answers]);
  useEffect(() => { document.getElementById('app-main')?.scrollTo(0, 0); }, [cur, at]);
  // opened steps stay ticked on the next visit
  useEffect(() => {
    const finished = cur === 'overview' || ((cur === 'practice' || cur === 'pronunciation') && at === list.length - 1);
    if (!finished || seen(cur)) return;
    void put('progress', { studentId: user.id, sessionId: s.id, sectionId: stepSeenId(s.id, cur), completedAt: today() });
  }, [cur, at]);
  const word = slide.t === 'word' ? words[slide.n] : null;
  useEffect(() => {
    if (!word || defs[word.word]) return;
    let alive = true;
    lookupWord(word.word, data.dictionary).then((hit: any) => {
      const en = hit?.definitions?.find((d: string) => !/[\u0600-\u06FF]/.test(d)) || (/^[A-Za-z]/.test(hit?.meaning || '') && !/[\u0600-\u06FF]/.test(hit.meaning) ? hit.meaning : '');
      if (alive && en) setDefs((d) => ({ ...d, [word.word]: en }));
    }).catch(() => {});
    return () => { alive = false; };
  }, [word?.word]);

  // every new word is pronounced by itself; leaving the word stops it
  useEffect(() => { if (!word) return; const t = window.setTimeout(() => pronounce(word), 250); return () => { window.clearTimeout(t); hush(); }; }, [word?.id]);

  async function markWord(w: string) {
    if (known(w)) return;
    await put('progress', { studentId: user.id, sessionId: s.id, sectionId: wordProgressId(w), completedAt: today() });
  }
  async function submitQuiz(kind: QuizKind) {
    const qs = quizQs[kind];
    if (busy || view[kind]) return;
    setBusy(true);
    const given = Object.fromEntries(qs.map((q) => [q.id, answers[q.id] || '']));
    try {
      const srv = await gradeQuiz(s.id, kind, given); // cloud: graded on the server
      if (srv) setResults((r) => ({ ...r, [kind]: { marks: srv.marks, score: srv.score, max: srv.max, answers: given } }));
      else {
        let score = 0, max = 0;
        const marks: Record<string, boolean> = {};
        const jobs: Promise<any>[] = [];
        for (const q of qs) {
          const g = gradeQuestion(q, given[q.id]);
          marks[q.id] = g.score > 0; score += g.score; max += q.points;
          jobs.push(put('attempts', { id: uid(), studentId: user.id, sessionId: s.id, questionId: attemptId(kind, q), answer: given[q.id], autoScore: g.score, maxScore: q.points, status: g.score > 0 ? 'approved' : 'rejected', createdAt: today() }));
        }
        setResults((r) => ({ ...r, [kind]: { marks, score, max, answers: given } }));
        await Promise.allSettled(jobs);
        const [source, ref, rule] = kind === 'word' ? ['word', 'wordquiz', 'wordQuiz'] : kind === 'grammar' ? ['grammar', 'grammar', 'grammarQuiz'] : ['quiz', 'sessionquiz', 'sessionQuiz'];
        const pts = proportionalScore(score, max, scoreRule(data.settings.scoreRules, rule));
        if (pts > 0) await grantScore(user.id, source, pts, `${ref}-${s.id}-${user.id}`).catch(() => {});
      }
      place(cur, kind === 'word' ? words.length : kind === 'grammar' ? rules.length : 0);
      await log(`${kind}-quiz`, s.title).catch(() => {});
    } catch (e) { console.error('grade failed', e); try { alert(tr('⚠️ الكويز ماتصحّحش — جرّب تاني')); } catch {} }
    finally { setBusy(false); }
  }
  async function finishPron(all: Record<number, number>) {
    if (pronDone || !lab || !labQs.every((x) => all[x] !== undefined)) return;
    const right = labQs.filter((x) => all[x] === lab.practice[x].answer).length;
    try {
      const srv = await gradeQuiz(s.id, 'pron', Object.fromEntries(labQs.map((x) => [pronKey(x), String(all[x])])));
      await put('progress', { studentId: user.id, sessionId: s.id, sectionId: `pron:${s.id}`, completedAt: today() });
      const pts = srv ? 0 : proportionalScore(right, labQs.length, scoreRule(data.settings.scoreRules, 'pronunciation'));
      if (pts > 0) await grantScore(user.id, 'pronunciation', pts, `pron-${s.id}-${user.id}`).catch(() => {});
    } catch (e) { console.error('grade failed', e); try { alert(tr('⚠️ الكويز ماتصحّحش — جرّب تاني')); } catch {} }
  }
  function pickPron(i: number, k: number) {
    setAnswers((a) => ({ ...a, [pronKey(i)]: String(k) }));
    void finishPron({ ...picked, [i]: k });
  }
  const savedWord = (w: string) => data.savedWords.find((x) => x.studentId === user.id && x.word.toLowerCase() === w.toLowerCase());
  async function toggleSave(w: any) {
    const found = savedWord(w.word);
    if (found) await remove('savedWords', found.id);
    else await put('savedWords', { studentId: user.id, word: w.word, meaning: w.meaning, review: false, createdAt: today(), nextReview: today() });
  }
  const speakRow = (n: number) => data.progress.find((p) => p.studentId === user.id && p.sessionId === s.id && p.sectionId === speakProgressId(s.id, n));
  async function toggleSpeak(n: number) {
    const row = speakRow(n);
    if (row) await remove('progress', row.id);
    else await put('progress', { studentId: user.id, sessionId: s.id, sectionId: speakProgressId(s.id, n), completedAt: today() });
  }

  const lastQ = slide.t === 'q' && slide.n === quizQs[slide.kind].length - 1;
  const forward = () => (at < list.length - 1 ? place(cur, at + 1) : nextStep ? place(nextStep.id, firstOpen(nextStep.id)) : go('/roadmap'));
  async function next() {
    if (slide.t === 'word') void markWord(words[slide.n].word);
    if (lastQ) { await submitQuiz((slide as any).kind); return; }
    if (blocked) { if (cur === 'pronunciation' && gap < 0) { setBusy(true); await finishPron(picked); setBusy(false); } else if (gap >= 0) place(cur, gap); return; }
    forward();
  }
  const back = () => (at > 0 ? place(cur, at - 1) : prevStep && place(prevStep.id, slides[prevStep.id].length - 1));
  const missing = slide.t === 'q' ? !(answers[quizQs[slide.kind][slide.n].id] || '').trim() : slide.t === 'pron' && slide.slide.kind === 'question' && !pronDone && picked[slide.slide.i] === undefined;
  // leaving the last slide of a step is only possible once the next step is open (words → words quiz → grammar → grammar quiz …)
  const atEnd = at === list.length - 1;
  const markingLastWord = slide.t === 'word' && words.every((w) => known(w.word) || w === words[(slide as any).n]) && !quizQs.word.length;
  const blocked = !busy && atEnd && !lastQ && !!nextStep && !canOpen(nextStep.id) && !markingLastWord;
  const gap = cur === 'vocabulary' ? list.findIndex((x) => (x.t === 'word' && !known(words[x.n].word)) || x.t === 'q') : cur === 'pronunciation' ? list.findIndex((x) => x.t === 'pron' && x.slide.kind === 'question' && picked[x.slide.i] === undefined) : -1;
  const nextLabel = blocked ? tr('كمّل اللي ناقص') : busy ? tr('بنصحّح…') : lastQ ? tr('صحّح الإجابات') : slide.t === 'word' ? (known(words[slide.n].word) ? tr('التالي') : tr('اتذاكرت، التالي'))
    : slide.t === 'q' ? tr('السؤال الجاي') : atEnd ? (nextStep ? `${tr('التالي')}: ${nextStep.label}` : tr('خلّصت الدرس')) : tr('التالي');

  // the counter follows the part on screen: words, then the words quiz, and so on
  const same = (x: Slide) => x.t === slide.t && (x as any).kind === (slide as any).kind;
  const group = list.filter(same);
  const quizName = { word: 'Words Quiz', grammar: 'Grammar Practice', quiz: 'Session Quiz' } as const;
  const quizTitle = (k: QuizKind) => (isEnglish() ? quizName[k] : k === 'word' ? tr('كويز الكلمات') : k === 'grammar' ? tr('كويز الجرامر') : tr('كويز السيشن'));
  const partName = slide.t === 'q' || slide.t === 'result' ? quizTitle(slide.kind) : wanted.label;
  const checks = [words.length ? words.filter((w) => known(w.word)).length / words.length : 1, ...(['word', 'grammar', 'quiz'] as QuizKind[]).filter((k) => quizQs[k].length).map((k) => (view[k] ? 1 : 0)), ...(labQs.length ? [pronDone ? 1 : 0] : [])];
  const pct = Math.round((checks.reduce((a, b) => a + b, 0) / checks.length) * 100);
  const ls = sessionScore(data, s, user.id);
  const tab = cur;

  return <div className="lesson" ref={top}>
    <LessonSide sessionId={s.id} levelId={s.levelId} />
    <div className="lesson-main">
      <header className="lesson-top">
        <button type="button" className="lesson-close" onClick={() => go('/roadmap')} aria-label={tr('رجوع لكورساتي')}><X size={20} /></button>
        <nav className="lesson-steps" aria-label={tr('خطوات السيشن')}>{steps.map((t) => <button key={t.id} type="button" className={`${t.id === cur ? 'now' : ''} ${t.done ? 'done' : ''}`} disabled={!canOpen(t.id)} aria-current={t.id === cur ? 'step' : undefined} onClick={() => place(t.id, firstOpen(t.id))}><i /><span>{t.label}</span></button>)}</nav>
        <div className="lesson-count"><b>{partName}{group.length > 1 && <> · <bdi dir="ltr">{group.indexOf(slide) + 1} / {group.length}</bdi></>}</b></div>
        <div className="lesson-progress"><span>{tr('تقدم السيشن')}</span><div className="lesson-track" role="progressbar" aria-label={tr('تقدم السيشن')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div><b dir="ltr">{pct}%</b></div>
      </header>
      <PageTour id={`session-${tab}`} />

      <div className="lesson-slide" key={`${cur}-${at}`}>
        {slide.t === 'overview' && <div className="stack">
          <h1 className="lesson-title" dir="ltr">{s.title}</h1>
          <VideoCard key={s.id} {...SESSION_VIDEOS[s.id]} title={tr('فيديو شرح السيشن')} />
          <Card className="lesson-score">
            <div className="between"><h3>{tr('درجة الدرس')}</h3><b dir="ltr">{ls.total} / {ls.max}</b></div>
            <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}>{ls.parts.filter((p) => p.max > 0).map((p) => <Badge key={p.key} tone={p.got >= p.max ? 'green' : 'blue'}>{partLabel(p.key)} <bdi dir="ltr">{p.got}/{p.max}</bdi></Badge>)}</div>
          </Card>
          <article className="brief-card" dir="ltr"><h3>Lesson objectives</h3>
            <div className="gx obj-boxes">{overview.objectives.map((item, i) => <InfoBox key={i} kind={objKind(item)} label={`${i + 1} · ${OBJ_LABEL[objKind(item)]}`} dir="ltr"><span className="en">{item}</span></InfoBox>)}</div>
            <p className="brief-summary en" dir="ltr">{overview.summary}</p>
          </article>
          {materialPdf(s) && <Card className="pdf-line between"><strong>{tr('ملخص العرض للمراجعة')}</strong><PdfActions s={s} extra={pdfAllowed(user, s, data.levels) && s.driveUrl ? <a className="btn btn-ghost btn-sm" href={s.driveUrl} target="_blank" rel="noreferrer">{tr('PDF من الدرايف ↗')}</a> : null} /></Card>}
        </div>}

        {word && (() => {
          const w = word;
          const def = defs[w.word] || WORD_MEANINGS[w.word.toLowerCase().trim()]?.definition || '';
          const example = (w.examples || [])[0] || '';
          return <article dir="ltr" className={`word-slide vocab-card ltr-scope ${known(w.word) ? 'is-done' : ''}`}>
            <div className="word-face">
              <button type="button" className="icon-btn word-save" title={savedWord(w.word) ? tr('شيلها من كلماتي') : tr('احفظ الكلمة')} aria-label={savedWord(w.word) ? tr('شيلها من كلماتي') : tr('احفظ الكلمة')} onClick={() => toggleSave(w)}><Star size={20} fill={savedWord(w.word) ? 'currentColor' : 'none'} /></button>
              <div className="vocab-word en" dir="ltr">{w.word}</div>
              {w.phonetic && <div className="vocab-phonetic" dir="ltr">/{w.phonetic.replace(/^\/|\/$/g, '')}/</div>}
              <Badge tone="green">{w.type || 'word'}</Badge>
              <button type="button" className="word-audio" aria-label={tr('شغّل النطق الأصلي')} onClick={() => pronounce(w)}><Volume2 size={28} /></button>
              {known(w.word) && <span className="word-known" dir={uiDir()}><Check size={15} strokeWidth={3} /> {tr('اتذاكرت')}</span>}
            </div>
            <div className="word-info">
              <section><small dir={uiDir()}>{tr('المعنى')}</small>
                {(w.arabic || w.meaning) && <div className="vocab-meaning" dir="rtl">{w.arabic || w.meaning}</div>}
                {def && <div className="vocab-def en" dir="ltr">{def}</div>}</section>
              <section><small dir={uiDir()}>{tr('مثال')}</small>
                {example && <div className="vocab-example en" dir="ltr">{example}</div>}
                <div className="youglish-btns"><Play size={14} aria-hidden="true" />{YOUGLISH_ACCENTS.map((a) => <button key={a.code} type="button" className="yg-btn en" onClick={() => setYg({ word: w.word, accent: a.code })} title={`Hear “${w.word}” in ${a.label} English`}>{a.label}</button>)}</div></section>
            </div>
          </article>;
        })()}

        {slide.t === 'topic' && (() => {
          const t = rules[slide.n];
          return <Card className="grammar-topic">
            <h2 className="en" dir="ltr">{t.title}</h2>
            {t.rule && <GrammarFormula rule={t.rule} />}
            {t.detail && <GrammarExplain text={t.detail} />}
            <a className="btn btn-primary btn-sm grammar-yt" dir={uiDir()} href={ruleOnYoutube(t.title)} target="_blank" rel="noopener noreferrer"><Play size={16} aria-hidden="true" />{tr('اسمع شرح على اليوتيوب')}</a>
            {t.examples?.length > 0 && <div className="grammar-examples"><div className="grammar-label" dir="ltr">Examples</div>
              {t.examples.map((ex: string, k: number) => <button key={k} type="button" className="grammar-example en" dir="ltr" onClick={() => speak(ex)} title={tr('استمع')}><Volume2 size={16} aria-hidden="true" /><span>{ex}</span></button>)}</div>}
            {t.mistakes?.length > 0 && <div className="grammar-mistakes"><div className="grammar-label" dir="ltr">Common Mistakes</div>
              {t.mistakes.map(([wrong, right]: [string, string], k: number) => <div key={k} className="grammar-mistake en" dir="ltr"><div className="gm-wrong"><X size={15} aria-hidden="true" /><s>{wrong}</s></div><div className="gm-right"><Check size={15} aria-hidden="true" /><span>{right}</span></div></div>)}</div>}
          </Card>;
        })()}

        {slide.t === 'q' && <QuizSlide q={quizQs[slide.kind][slide.n]} value={answers[quizQs[slide.kind][slide.n].id] || ''} onPick={(v) => setAnswers((a) => ({ ...a, [quizQs[(slide as any).kind as QuizKind][(slide as any).n].id]: v }))} />}
        {slide.t === 'result' && <QuizReview title={quizTitle(slide.kind)} qs={quizQs[slide.kind]} view={view[slide.kind]!} sessionId={s.id} />}
        {slide.t === 'pron' && lab && <PronunciationSlide slide={slide.slide} lab={lab} parts={labParts} picked={picked} onPick={pickPron} onYouGlish={(w) => setYg({ word: w, accent: 'us' })} />}

        {tab === 'practice' && <div className="stack ltr-scope" dir="ltr">{slide.t === 'talk' && <Card className="activity-card">
          <SectionTitle title="Speaking Practice" action={<Badge tone="blue">{(slide as any).n + 1} / {talk.length}</Badge>} />
          <p className="en talk-q" dir="ltr">{talk[slide.n]}</p>
          <label className={`speak-item req-item${speakRow(slide.n) ? ' is-ticked' : ''}`} dir={uiDir()}><input type="checkbox" className="speak-check" checked={!!speakRow(slide.n)} onChange={() => void toggleSpeak((slide as any).n)} /><span>{tr('جاوبت بصوت عالي')}</span></label>
          <div dir={uiDir()}><VoiceRecorder key={slide.n} sessionKey={`${sessionId}:practice`} index={slide.n} question={String(talk[slide.n])} saved={rec.saved.filter((r) => r.question_index === (slide as any).n)} onSaved={rec.add} onDeleted={rec.remove} /></div>
          <small className="muted" dir={uiDir()}>{tr('التدريب ده لمتابعتك إنت بس ومش بيتحسب عليه نقط.')}</small>
        </Card>}</div>}

        {slide.t === 'more' && (MORE[s.id] ? <MoreTab more={MORE[s.id]} sessionId={s.id} onYouglish={(w: string) => setYg({ word: w, accent: 'us' })} />
          : <Card className="stack"><h3>{tr('تطوّر أكتر')}</h3><p className="muted">{tr('تدريب إضافي للسيشن دي قريبًا. لحد ما ينزل، كمّل من المصادر والشادوينج.')}</p><div className="row"><Button onClick={() => go('/resources')}>{tr('افتح المصادر')}</Button></div></Card>)}
      </div>

      <div className="lesson-bar">
        <button type="button" className="btn btn-ghost" onClick={back} disabled={at === 0 && !prevStep}>{isEnglish() ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}{tr('السابق')}</button>
        <button type="button" className="btn btn-primary" onClick={() => void next()} disabled={busy || missing}>{nextLabel}</button>
      </div>
    </div>
    {yg && <YouGlishDock word={yg.word} accent={yg.accent} onAccent={(accent) => setYg({ word: yg.word, accent })} onClose={() => setYg(null)} />}
  </div>;
}
