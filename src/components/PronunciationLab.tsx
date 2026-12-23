import { Volume2, Check, X } from 'lucide-react';
import { Card, Badge } from './UI';
import { waGroupShare } from '../lib/subscription';
import { LAB_ARABIC, type PronunciationLab, type LabPart } from '../lib/pronunciationLabs';
import { tr, uiDir } from '../lib/i18n';
import { InfoBox, Sentences } from './GrammarExplain';

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text.replace(/[↘↗/|]/g, ' ')); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ }
}

const partKey = (p: LabPart) => (p.kind === 'rule' ? `rule-${p.rule}` : p.kind);
const partLabel = (p: LabPart, total: number) => (p.kind === 'rule' ? tr('القاعدة {0} من {1}', [String(p.rule + 1), String(total)]) : p.kind === 'read' ? tr('القراية بصوت عالي') : p.kind === 'discuss' ? tr('مناقشة ولعبة') : tr('الواجب'));

export type PronSlide = { kind: 'intro' } | { kind: 'part'; part: LabPart } | { kind: 'question'; i: number };

/** The session's share of the level's Pronunciation Lab as slides: intro, each rule followed by its practice questions, then read-aloud / discussion / homework. */
export function pronSlides(lab: PronunciationLab | undefined, parts: LabPart[]): PronSlide[] {
  if (!lab || !parts.length) return [];
  return [{ kind: 'intro' }, ...parts.flatMap((part): PronSlide[] => [
    { kind: 'part', part },
    ...(part.kind === 'rule' ? lab.practice.slice(part.rule * 3, part.rule * 3 + 3).map((_, k): PronSlide => ({ kind: 'question', i: (part as any).rule * 3 + k })) : []),
  ])];
}

/** One pronunciation slide. Questions give instant right/wrong; the points come from the server once all of them are answered. */
export function PronunciationSlide({ slide, lab, parts, picked, onPick, onYouGlish }: { slide: PronSlide; lab: PronunciationLab; parts: LabPart[]; picked: Record<number, number>; onPick: (i: number, k: number) => void; onYouGlish: (word: string) => void }) {
  const ar = LAB_ARABIC[lab.n];
  if (slide.kind === 'intro') return <Card className="lab lab-hero">
    <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}><Badge tone="green">Pronunciation Lab {String(lab.n).padStart(2, '0')}</Badge><Badge tone="blue">{lab.cefr} · {lab.level}</Badge></div>
    <h2 dir="ltr" className="lab-en lab-title">{lab.title}</h2>
    {ar && <div className="gx" dir="rtl"><InfoBox kind="rule" label={tr('عن المعمل ده')}><Sentences text={ar.intro} /></InfoBox></div>}
    <div className="lab-map" dir={uiDir()}><span>{tr('في السيشن دي')}:</span>{parts.map((p) => <span key={partKey(p)} className="lab-chip">{partLabel(p, lab.rules.length)}</span>)}</div>
    {parts[0]?.kind === 'rule' && parts[0].rule === 0 && <div className="lab-warmup lab-en" dir="ltr"><strong>Warm up</strong>{lab.warmUp.map((w) => <p key={w}>{w}</p>)}</div>}
  </Card>;
  if (slide.kind === 'question') {
    const item = lab.practice[slide.i];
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
  const part = slide.part;
  if (part.kind === 'rule') {
    const r = part.rule;
    const rule = lab.rules[r];
    return <Card className="lab lab-rule">
      <div className="lab-rule-head" dir="ltr">
        <span className="lab-num">{r + 1}<small>/{lab.rules.length}</small></span>
        <div><strong className="lab-rule-title">{rule.title}</strong><span className="lab-sounds">{rule.sounds}</span></div>
      </div>
      {ar?.rules[r] && <div className="gx lab-gx" dir="rtl">
        <InfoBox kind="rule" label={tr('الفكرة ببساطة')}><Sentences text={ar.rules[r][0]} /></InfoBox>
        <InfoBox kind="note" label={`💡 ${tr('جرّب الحيلة دي')}`}><Sentences text={ar.rules[r][1]} /></InfoBox>
      </div>}
      <h3 className="lab-sub" dir={uiDir()}>🎧 {tr('اسمع وكرّر')} <small dir="ltr">Listen &amp; Repeat</small></h3>
      <div className="lab-items" dir="ltr">{rule.items.map(([word, ipa, label], i) => <div key={`${word}-${i}`} className="lab-item">
        <button type="button" className="lab-play" aria-label={`${tr('استماع')} ${word}`} onClick={() => speak(word)}><Volume2 size={18} /></button>
        <div className="lab-word"><strong>{word}</strong>{(ipa || label) && <span className="lab-meta">{ipa && <span className="lab-ipa">{ipa}</span>}{label && <span className="lab-label">{label}</span>}</span>}</div>
        <button type="button" className="yg-btn" onClick={() => onYouGlish(word.replace(/[^A-Za-z' ]/g, ' ').trim())}>YouGlish</button>
      </div>)}</div>
      <details className="lab-more" dir={uiDir()}>
        <summary>{tr('الشرح بالإنجليزي')}</summary>
        <div className="lab-en" dir="ltr"><div className="gx" dir="ltr">
          {rule.points.map((p, k) => <InfoBox key={p} kind="rule" label={`Point ${k + 1}`} dir="ltr"><span>{p}</span></InfoBox>)}
          <InfoBox kind="note" label="Tip" dir="ltr"><span>{rule.tip}</span></InfoBox>
        </div></div>
      </details>
    </Card>;
  }
  if (part.kind === 'read') return <Card className="lab"><div dir="ltr" className="lab-en">
    <h3 className="lab-sub">🗣️ Read Aloud</h3>
    <p className="muted" style={{ marginTop: 0 }}>Read aloud, then say it from memory.</p>
    {lab.readAloud.map((s) => <div key={s} className="lab-read"><button type="button" className="icon-btn" aria-label={tr('استماع')} onClick={() => speak(s)}><Volume2 size={16} /></button><span>{s}</span></div>)}
  </div></Card>;
  if (part.kind === 'discuss') return <Card className="lab"><div dir="ltr" className="lab-en lab-grid">
    <div><h3 className="lab-sub">Let's Discuss</h3><ul className="lab-points">{lab.discuss.map((d) => <li key={d}>{d}</li>)}</ul></div>
    <div><h3 className="lab-sub">Game: {lab.game.title}</h3><ul className="lab-points">{lab.game.steps.map((d) => <li key={d}>{d}</li>)}</ul></div>
  </div></Card>;
  return <Card className="lab lab-homework">
    <div dir="ltr" className="lab-en"><h3 className="lab-sub">📝 Homework</h3><ul className="lab-points">{lab.homework.map((h) => <li key={h}>{h}</li>)}</ul></div>
    <a className="btn btn-primary btn-md" href={waGroupShare(tr('واجب معمل النطق {0} — {1}', [String(lab.n), lab.level]))} target="_blank" rel="noreferrer">{tr('ابعت الڤويس على واتساب')}</a>
  </Card>;
}
