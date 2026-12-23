import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, MessageCircle, X } from 'lucide-react';
import { useApp } from '../../lib/store';
import { Card, Button, Badge, Empty, SectionTitle } from '../../components/UI';
import { LessonSide } from '../../components/LessonSide';
import { SubscribeButtons } from '../../components/Upsell';
import { gradeQuestion, levelLabel, proportionalScore, scoreRule, today, uid } from '../../lib/domain';
import { continueSession, examStatus, levelSize } from '../../lib/sessionDone';
import { examAttemptId, examPlaceId, examQuestions, examWhy, type ExamQuestion } from '../../lib/levelExam';
import { readPlace, savePlace } from '../../lib/lessonPlace';
import { priorFor } from '../../lib/review';
import { waLink } from '../../lib/contact';
import { go } from '../../App';
import { QuizReview, QuizSlide, type QuizView } from './Quiz';
import { tr, isEnglish } from '../../lib/i18n';

/** Session 8 of a level: decides whether the assessment may be opened, then shows it. */
export function LevelExamPage({ levelId }: { levelId: string }) {
  const { user, data } = useApp();
  if (!user) return null;
  const level = data.levels.find((l) => l.id === levelId);
  if (!level || !examQuestions(levelId).length) return <Empty title={tr('السيشن مش موجودة')} hint={tr('يمكن اتشالت أو الرابط غلط.')} />;
  const back = <Button variant="ghost" onClick={() => go('/roadmap')}>{tr('رجوع لكورساتي')}</Button>;
  const state = examStatus(data, user, levelId);
  if (state === 'closed') return <Card className="gate-card"><Lock size={34} />
    <h2>{tr('السيشن دي مش مفتوحة في حسابك')}</h2>
    <p className="muted">{user.subscribed === false ? tr('اشترك عشان تفتح سيشنات مستواك.') : tr('المستوى ده مش من مستوياتك المفتوحة. لو محتاجه كلّم الإدارة.')}</p>
    <div className="row">{user.subscribed === false && <SubscribeButtons size="sm" />}{back}</div></Card>;
  if (state === 'sessions') {
    const next = continueSession(data, user, levelId);
    return <Card className="gate-card"><Lock size={34} />
      <h2>{tr('كمّل كل السيشنات الأول')}</h2>
      <p className="muted">{tr('امتحان التقييم بيفتح لوحده لما تخلّص كل سيشنات الليفل، أو كلّم الأدمن يفتحه ليك.')}</p>
      <div className="row">{next && <Button onClick={() => go(`/session/${next.id}`)}>{tr('كمّل السيشنات')}</Button>}
        <a className="btn btn-ghost" href={waLink(tr('محتاج أفتح امتحان التقييم بتاع {0}', [level.title]))} target="_blank" rel="noreferrer">{tr('كلّم الأدمن')}</a>{back}</div></Card>;
  }
  return <ExamPlayer key={levelId} levelId={levelId} />;
}

/** One question per screen, moved with the lesson's own back / next bar. One attempt; answers stay on the device until they are sent. */
function ExamPlayer({ levelId }: { levelId: string }) {
  const { user: u, data, put, grantScore, gradeExam } = useApp();
  const user = u!;
  const level = data.levels.find((l) => l.id === levelId)!;
  const qs = examQuestions(levelId);
  const [saved] = useState(() => readPlace(user.id, examPlaceId(levelId)));
  const [answers, setAnswers] = useState<Record<string, string>>(saved?.answers || {});
  const [at, setAt] = useState(Math.min(saved?.idx || 0, qs.length - 1));
  const [started, setStarted] = useState(saved?.step === 'questions');
  const [result, setResult] = useState<QuizView | null>(null);
  const [busy, setBusy] = useState(false);
  const view = result || priorFor(data, user.id, qs, (q) => [examAttemptId(levelId, q.id)]);
  const q = qs[at];
  const grammar = qs.filter((x) => x.scope === 'grammar');
  const words = qs.filter((x) => x.scope === 'word');
  const part = q.scope === 'grammar' ? grammar : words;

  useEffect(() => { if (started && !view) savePlace(user.id, examPlaceId(levelId), { step: 'questions', idx: at, answers }); }, [started, at, answers]);
  useEffect(() => { document.getElementById('app-main')?.scrollTo(0, 0); }, [at, started, !!view]);

  async function submit() {
    if (busy || view) return;
    const gap = qs.findIndex((x) => !answers[x.id]);
    if (gap >= 0) { setAt(gap); return; }
    setBusy(true);
    const given = Object.fromEntries(qs.map((x) => [x.id, answers[x.id]]));
    try {
      const srv = await gradeExam(levelId, given); // cloud: graded on the server
      if (srv) { setResult({ score: srv.score, max: srv.max, marks: srv.marks, answers: given }); return; }
      const marks = Object.fromEntries(qs.map((x) => [x.id, gradeQuestion(x, given[x.id]).score > 0]));
      const score = qs.filter((x) => marks[x.id]).length;
      if (user.role !== 'admin') { // an admin only previews it
        await Promise.all(qs.map((x) => put('attempts', { id: uid(), studentId: user.id, sessionId: '', questionId: examAttemptId(levelId, x.id), answer: given[x.id], autoScore: marks[x.id] ? 1 : 0, maxScore: 1, status: marks[x.id] ? 'approved' : 'rejected', createdAt: today() })));
        const pts = proportionalScore(score, qs.length, scoreRule(data.settings.scoreRules, 'levelQuiz'));
        if (pts > 0) await grantScore(user.id, 'levelQuiz', pts, `exam-${levelId}-${user.id}`);
      }
      setResult({ score, max: qs.length, marks, answers: given });
    } catch (e) { console.error('exam grade failed', e); try { alert(tr('⚠️ الامتحان ماتصحّحش. إجاباتك محفوظة، جرّب تاني.')); } catch {} }
    finally { setBusy(false); }
  }

  const right = (list: typeof qs) => list.filter((x) => view!.marks[x.id]).length;
  const answered = qs.filter((x) => answers[x.id]).length;
  const score = view ? right(qs) : 0;
  const last = at === qs.length - 1;
  const pct = view ? 100 : Math.round((answered / qs.length) * 100);
  const title = tr('امتحان التقييم');
  return <div className="lesson">
    <LessonSide sessionId={examPlaceId(levelId)} levelId={levelId} />
    <div className="lesson-main">
      <header className="lesson-top">
        <button type="button" className="lesson-close" onClick={() => go('/roadmap')} aria-label={tr('رجوع لكورساتي')}><X size={20} /></button>
        <strong className="exam-name"><bdi dir="ltr">{level.title} · Session {levelSize(data, levelId)}</bdi></strong>
        <div className="lesson-count"><b>{view || !started ? title : <>{q.scope === 'grammar' ? tr('الجرامر') : tr('الكلمات')} · <bdi dir="ltr">{part.indexOf(q) + 1} / {part.length}</bdi></>}</b></div>
        <div className="lesson-progress"><span>{tr('تقدم الامتحان')}</span><div className="lesson-track" role="progressbar" aria-label={tr('تقدم الامتحان')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div><b dir="ltr">{view ? qs.length : answered}/{qs.length}</b></div>
      </header>
      <div className="lesson-slide" key={view ? 'result' : started ? at : 'intro'}>
        {view ? <div className="stack">
          <QuizReview title={title} qs={qs} view={view} sessionId="" why={(x) => examWhy(x as ExamQuestion, view.answers[x.id] || '', data.dictionary)}
            head={<>
              <Card className="quiz-result exam-result">
                <h2>{title}</h2>
                <p><strong><bdi>{user.name}</bdi></strong><br /><bdi dir="ltr">{levelLabel(level)}</bdi></p>
                <b dir="ltr">{score} / {qs.length}</b>
                <div className="row"><Badge tone="blue">{tr('الجرامر')} <bdi dir="ltr">{right(grammar)}/{grammar.length}</bdi></Badge><Badge tone="blue">{tr('الكلمات')} <bdi dir="ltr">{right(words)}/{words.length}</bdi></Badge></div>
                <p className="exam-send">{tr('خُد سكرين شوت للنتيجة وابعتها للمدرس، علشان يبعتلك نتيجة تقييم الليفل.')}</p>
                <a className="btn btn-primary" target="_blank" rel="noreferrer" href={waLink(tr('أنا {0}، خلّصت امتحان التقييم بتاع {1} وجبت {2} من {3} (الجرامر {4}، الكلمات {5}). دي صورة النتيجة:', [user.name, level.title, score, qs.length, `${right(grammar)}/${grammar.length}`, `${right(words)}/${words.length}`]))}><MessageCircle size={19} /> {tr('ابعت النتيجة للمدرس على واتساب')}</a>
              </Card>
              {score < qs.length ? <SectionTitle title={tr('غلطاتك وشرحها ({0})', [qs.length - score])} /> : <Card className="quiz-result"><h3>{tr('ممتاز! كله صح.')}</h3></Card>}
            </>} />
        </div> : !started ? <Card className="gate-card">
          <h1>{title}</h1>
          <p><bdi dir="ltr">{levelLabel(level)}</bdi></p>
          <div className="row"><Badge tone="blue">{tr('{0} سؤال جرامر', [grammar.length])}</Badge><Badge tone="blue">{tr('{0} سؤال كلمات', [words.length])}</Badge></div>
          <p className="muted">{tr('الأسئلة على الليفل كله. ليك محاولة واحدة، فخُد وقتك. لو خرجت، إجاباتك بتفضل محفوظة على الجهاز ده.')}</p>
        </Card> : <QuizSlide q={q} value={answers[q.id] || ''} onPick={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />}
      </div>
      <div className="lesson-bar">
        <button type="button" className="btn btn-ghost" onClick={() => (at > 0 ? setAt(at - 1) : setStarted(false))} disabled={!!view || !started || busy}>{isEnglish() ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}{tr('السابق')}</button>
        {view ? <button type="button" className="btn btn-primary" onClick={() => go('/roadmap')}>{tr('رجوع لكورساتي')}</button>
          : !started ? <button type="button" className="btn btn-primary" onClick={() => setStarted(true)}>{tr('ابدأ الامتحان')}</button>
            : <button type="button" className="btn btn-primary" disabled={busy || !answers[q.id]} onClick={() => (last ? void submit() : setAt(at + 1))}>{busy ? tr('بنصحّح…') : last ? tr('سلّم الامتحان') : tr('السؤال الجاي')}</button>}
      </div>
    </div>
  </div>;
}
