import { useEffect } from 'react';
import { useApp } from '../../lib/store';
import { Card, Badge } from '../../components/UI';
import type { Question } from '../../types';
import { go } from '../../App';
import { openLessonAt } from '../../lib/lessonPlace';
import { whyWrong } from '../../lib/reasons';
import { BiText } from '../../components/GrammarExplain';
import { correctText } from '../../lib/review';
import { tr } from '../../lib/i18n';

/** One quiz question on its own slide. */
export function QuizSlide({ q, value, onPick }: { q: Question; value: string; onPick: (v: string) => void }) {
  return <Card key={q.id} className="ltr-scope grammar-training">
    <strong dir="ltr" className="en quiz-q">{q.prompt}</strong>
    <div style={{ marginTop: '.8rem' }}>{q.options.length
      ? q.options.map((o) => <label key={o} className={`quiz-opt ${value === o ? 'selected' : ''}`}><input type="radio" name={q.id} checked={value === o} onChange={() => onPick(o)} style={{ width: 'auto' }} /> <span className="en" dir="auto">{o}</span></label>)
      : <input value={value} onChange={(e) => onPick(e.target.value)} placeholder={tr('اكتب الكلمة الناقصة…')} dir="ltr" />}</div>
  </Card>;
}

export type QuizView = { score: number; max: number; marks: Record<string, boolean>; answers: Record<string, string> };

/** Result of a finished quiz: the score, then every mistake with its reason. */
export function QuizReview({ title, qs: all, view, sessionId, head, why }: { title: string; qs: Question[]; view: QuizView; sessionId: string; /** replaces the plain score card */ head?: React.ReactNode; why?: (q: Question) => string }) {
  const { data } = useApp();
  // a quiz taken before its questions changed shows the ones he answered
  const qs = all.filter((q) => view.answers[q.id]).length ? all.filter((q) => view.answers[q.id]) : all;
  const right = qs.filter((q) => view.marks[q.id]).length;
  const wrong = qs.filter((q) => !view.marks[q.id]);
  return <div className="stack">
    {head || <Card className="quiz-result"><h2>{title}</h2><b dir="ltr">{right} / {qs.length}</b><small>{wrong.length ? tr('راجع الغلطات تحت وبعدين كمّل.') : tr('ممتاز! كله صح.')}</small></Card>}
    {wrong.map((q) => <Card key={q.id} className="ltr-scope">
      <div className="between"><strong dir="ltr" className="en" style={{ textAlign: 'left' }}>{qs.indexOf(q) + 1}. {q.prompt}</strong><Badge tone="red">{tr('✗ غلط')}</Badge></div>
      <div className="review-lines"><span className="is-wrong"><small>{tr('إجابتك')}</small><bdi>{view.answers[q.id] || '—'}</bdi></span><span className="is-right"><small>{tr('الصح')}</small><bdi>{correctText(q as any)}</bdi></span></div>
      <div className="why-box"><BiText text={why ? why(q) : whyWrong(q as any, sessionId, data.dictionary)} /></div>
    </Card>)}
  </div>;
}

/** Old links to /quiz/:id open the lesson on its quiz step. */
export function QuizPage({ sessionId }: any) {
  const { user } = useApp();
  useEffect(() => { if (user) { openLessonAt(user.id, sessionId, 'quiz'); go(`/session/${sessionId}`); } }, [sessionId, user?.id]);
  return null;
}
