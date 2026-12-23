import { useState } from 'react';
import { useApp } from '../../lib/store';
import { Card, Button, Badge, Empty } from '../../components/UI';
import { gradeQuestion, proportionalScore, scoreRule, uid, today } from '../../lib/domain';
import { go } from '../../App';
import { getBank } from '../../lib/questionBank';
import { whyWrong } from '../../lib/reasons';
import { priorFor, correctText } from '../../lib/review';
import { tr, uiDir } from '../../lib/i18n';

export function QuizPage({ sessionId }: any) {
  const { user, data, put, grantScore, gradeQuiz, log } = useApp();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [at, setAt] = useState(0);
  const [result, setResult] = useState<any>(null);
  const s = data.sessions.find((x) => x.id === sessionId);
  const qs = s ? (getBank(data).get(s.id)?.session || []) : [];
  if (!user) return null;
  if (!s) return <Empty title={tr('السيشن مش موجودة')} />;
  if (!qs.length) return <Empty title={tr('مفيش أسئلة للسيشن دي')} hint={tr('راجع كورساتي.')} />;
  // one attempt only: coming back shows the saved answers with the mistakes
  const prior = priorFor(data, user.id, qs as any, (q) => [q.id]);

  async function submit() {
    if (prior) return;
    try {
      const srv = await gradeQuiz(s!.id, 'quiz', Object.fromEntries(qs.map((q) => [q.id, answers[q.id] || '']))); // cloud: graded on the server
      if (srv) { setResult({ auto: srv.score, max: srv.max, pending: 0, marks: srv.marks, answers: { ...answers } }); await log('quiz-submit', s!.title).catch(() => {}); return; }
    } catch (e) { console.error('grade failed', e); try { alert(tr('⚠️ الكويز ماتصحّحش — جرّب تاني')); } catch {} return; }
    let auto = 0, max = 0, pending = 0;
    const jobs: Promise<any>[] = [];
    const marks: Record<string, boolean> = {};
    for (const q of qs) {
      const ans = answers[q.id] || '';
      const g = gradeQuestion(q as any, ans);
      max += q.points; auto += g.score;
      const status = g.auto ? (g.score > 0 ? 'approved' : 'rejected') : 'pending';
      if (!g.auto) pending++;
      marks[q.id] = g.score > 0;
      jobs.push(put('attempts', { id: uid(), studentId: user!.id, sessionId: s!.id, questionId: q.id, answer: ans, autoScore: g.score, maxScore: q.points, status, createdAt: today() }));
    }
    setResult({ auto, max, pending, marks, answers: { ...answers } });
    const qPts = proportionalScore(auto, max, scoreRule(data.settings.scoreRules, 'sessionQuiz'));
    await Promise.allSettled(jobs); // the server only accepts points backed by saved attempts
    if (qPts > 0) await grantScore(user!.id, 'quiz', qPts, `sessionquiz-${s!.id}-${user!.id}`).catch(() => {});
    await log('quiz-submit', s!.title).catch(() => {});
  }

  const view = result || (prior ? { auto: prior.score, max: prior.max, pending: Object.values(prior.pending).filter(Boolean).length, marks: prior.marks, answers: prior.answers } : null);
  if (view) return <div className="stack">
    <Card className="stack">
      <h2>{result ? tr('خلّصت الكويز') : tr('مراجعة الكويز')}</h2>
      <div className={view.pending ? 'note' : 'result-good'}>
        <strong>{tr('درجتك {0} من {1}', [view.auto, view.max])}</strong>
        {view.pending > 0 && <div>{tr('{0} إجابة كتابية مستنية مراجعة المدرّس.', [view.pending])}</div>}
      </div>
      {!result && <div className="note" dir={uiDir()}>{tr('الكويز ده اتحل قبل كده (محاولة واحدة) — دي إجاباتك والغلطات متعلّم عليها.')}</div>}
      <div className="row"><Button onClick={() => go(`/session/${s.id}`)}>{tr('رجوع للسيشن')}</Button><Button variant="ghost" onClick={() => go('/roadmap')}>{tr('كورساتي')}</Button></div>
    </Card>
    {qs.map((q, i) => {
      const ok = view.marks[q.id];
      return <Card key={q.id} className="ltr-scope">
        <div className="between"><strong dir="ltr" className="en" style={{ textAlign: 'left' }}>{i + 1}. {q.prompt}</strong><Badge tone={ok ? 'green' : 'red'}>{ok ? tr('✓ صح') : tr('✗ غلط')}</Badge></div>
        <div style={{ marginTop: '.6rem' }}>{q.options.map((o) => {
          const mine = view.answers[q.id] === o;
          const right = correctText(q as any).toLowerCase() === o.toLowerCase();
          return <div key={o} className={`quiz-opt ${mine ? 'selected' : ''}`} style={{ borderColor: right ? 'var(--green, #22c55e)' : mine ? 'var(--red, #ef4444)' : undefined }}>
            <span className="en" dir="ltr">{o}</span>{right && ' ✓'}{mine && !right && tr(' ✗ (إجابتك)')}{mine && right && tr(' (إجابتك)')}
          </div>;
        })}</div>
        {!ok && <div className="why-box" dir={uiDir()}>{tr('إجابتك: {0}\n{1}', [view.answers[q.id] || '—', whyWrong(q as any, s.id, data.dictionary)])}</div>}
      </Card>;
    })}
  </div>;

  const i = Math.min(at, qs.length - 1);
  const q = qs[i];
  const left = qs.filter((x) => !answers[x.id]).length;
  return <div className="stack quiz-player">
    <div className="between"><button className="icon-btn" onClick={() => go(`/session/${s.id}`)}>{tr('→ السيشن')}</button><b dir="ltr">{i + 1} / {qs.length}</b></div>
    <div className="quiz-dots" dir={uiDir()}>{qs.map((x, n) => <button key={x.id} type="button" className={`${n === i ? 'now' : ''} ${answers[x.id] ? 'on' : ''}`} aria-label={tr('سؤال {0}', [n + 1])} onClick={() => setAt(n)} />)}</div>
    <h1 className="quiz-title" dir="ltr">Session Quiz: <span className="en" dir="ltr">{s.title}</span></h1>
    <Card key={q.id} className="ltr-scope">
      <strong dir="ltr" className="en quiz-q">{q.prompt}</strong>
      <div style={{ marginTop: '.8rem' }}>{q.options.map((o) => <label key={o} className={`quiz-opt ${answers[q.id] === o ? 'selected' : ''}`}><input type="radio" name={q.id} checked={answers[q.id] === o} onChange={() => setAnswers((a) => ({ ...a, [q.id]: o }))} style={{ width: 'auto' }} /> <span className="en" dir="ltr">{o}</span></label>)}</div>
    </Card>
    {left > 0 && i === qs.length - 1 && <div className="note">{tr('لسه {0} سؤال من غير إجابة. الكويز محاولة واحدة.', [left])}</div>}
    <div className="lesson-bar">
      <button className="btn btn-ghost" onClick={() => setAt(i - 1)} disabled={i === 0}>{tr('السابق')}</button>
      {i < qs.length - 1 ? <button className="btn btn-primary" onClick={() => setAt(i + 1)}>{tr('السؤال الجاي')}</button> : <button className="btn btn-primary" onClick={submit}>{tr('سلّم الإجابات')}</button>}
    </div>
  </div>;
}

/** Two short, simple examples that really contain the searched word. */
