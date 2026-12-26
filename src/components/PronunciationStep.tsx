import { Check, MessageCircle, Volume2, X } from 'lucide-react';
import { Card, Badge } from './UI';
import { BiText, InfoBox } from './GrammarExplain';
import { waGroupShare } from '../lib/subscription';
import type { PronLesson } from '../lib/content/pronLessons';
import { tr, uiDir } from '../lib/i18n';

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text.replace(/\([^)]*\)|[↘↗/|]/g, ' ')); u.lang = 'en-US'; u.rate = 0.8; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ }
}

export type PronSlide = { kind: 'learn' } | { kind: 'words' } | { kind: 'question'; i: number } | { kind: 'say' };
/** The pronunciation step of a session: the explanation, the session's words, three questions, then full sentences to say. */
export const pronSlides = (lesson?: PronLesson): PronSlide[] => (!lesson ? [] : [{ kind: 'learn' }, { kind: 'words' }, ...lesson.practice.map((_, i): PronSlide => ({ kind: 'question', i })), { kind: 'say' }]);

/** One pronunciation slide. Questions give instant right/wrong; the points come from the server once all of them are answered. */
export function PronunciationSlide({ slide, lesson, sessionTitle, picked, onPick, onYouGlish }: { slide: PronSlide; lesson: PronLesson; sessionTitle: string; picked: Record<number, number>; onPick: (i: number, k: number) => void; onYouGlish: (word: string) => void }) {
  if (slide.kind === 'question') {
    const item = lesson.practice[slide.i];
    const choice = picked[slide.i];
    return <Card className="lab lab-en ltr-scope"><div dir="ltr">
      <strong className="en quiz-q">{item.q}</strong>
      <div style={{ marginTop: '.8rem' }}>{item.options.map((opt, k) => {
        const state = choice === undefined ? '' : k === item.answer ? 'right' : k === choice ? 'wrong' : '';
        return <button key={opt} type="button" className={`lab-opt slide-opt ${state}`} disabled={choice !== undefined} onClick={() => onPick(slide.i, k)}>
          {state === 'right' && <Check size={16} />}{state === 'wrong' && <X size={16} />} {opt}
        </button>;
      })}</div>
    </div></Card>;
  }
  const head = <div className="lab-rule-head" dir="ltr"><div><strong className="lab-rule-title en">{lesson.title}</strong><span className="lab-sounds">{lesson.sounds}</span></div></div>;
  if (slide.kind === 'learn') return <Card className="lab lab-rule">{head}
    <div className="gx lab-gx" dir="rtl">
      <InfoBox kind="rule" label={tr('الفكرة')}><BiText text={lesson.idea} /></InfoBox>
      <InfoBox kind="use" label={tr('إزاي تنطقها')}><BiText text={lesson.how} /></InfoBox>
      <InfoBox kind="slip" label={tr('الغلطة اللي بنعملها')}><BiText text={lesson.slip} /></InfoBox>
    </div></Card>;
  if (slide.kind === 'words') {
    const labels = [...new Set(lesson.words.map((w) => w.label))];
    return <Card className="lab lab-rule">{head}
      <h3 className="lab-sub" dir={uiDir()}>{tr('اسمع وكرّر كلمات السيشن')}</h3>
      {labels.map((label) => <section key={label} className="pron-group" dir="ltr">
        <Badge tone="green">{label}</Badge>
        <div className="lab-items">{lesson.words.filter((w) => w.label === label).map((w) => <div key={w.word + w.ipa} className="lab-item">
          <button type="button" className="lab-play" aria-label={`${tr('استماع')} ${w.word}`} onClick={() => speak(w.word)}><Volume2 size={18} /></button>
          <div className="lab-word"><strong className="en">{w.word}</strong>{w.ipa && <span className="lab-ipa">{w.ipa}</span>}</div>
          <button type="button" className="yg-btn" onClick={() => onYouGlish(w.word.replace(/\([^)]*\)/g, '').replace(/[^A-Za-z' ]/g, ' ').trim())}>YouGlish</button>
        </div>)}</div></section>)}
    </Card>;
  }
  return <Card className="lab">{head}
    <h3 className="lab-sub" dir={uiDir()}>{tr('قول الجمل دي بصوت عالي')}</h3>
    <div dir="ltr">{lesson.say.map((s) => <div key={s} className="lab-read"><button type="button" className="icon-btn" aria-label={tr('استماع')} onClick={() => speak(s)}><Volume2 size={18} /></button><span className="en">{s}</span></div>)}</div>
    <p className="muted" dir={uiDir()}>{tr('سجّل نفسك وإنت بتقولهم، وابعت التسجيل للمدرس.')}</p>
    <a className="btn btn-ghost btn-sm" dir={uiDir()} href={waGroupShare(`Pronunciation: ${sessionTitle}\n${lesson.title}`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> {tr('ابعت الڤويس على واتساب')}</a>
  </Card>;
}
