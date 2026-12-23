import { useEffect, useState } from 'react';
import { Volume2, Check, X } from 'lucide-react';
import { Card, Button, Badge } from './UI';
import { waGroupShare } from '../lib/subscription';
import { LAB_ARABIC, type PronunciationLab, type LabPart } from '../lib/pronunciationLabs';
import { tr, uiDir } from '../lib/i18n';
import { InfoBox, Sentences } from './GrammarExplain';

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text.replace(/[↘↗/|]/g, ' ')); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ }
}

const partKey = (p: LabPart) => (p.kind === 'rule' ? `rule-${p.rule}` : p.kind);
const partLabel = (p: LabPart, total: number) => (p.kind === 'rule' ? tr('القاعدة {0} من {1}', [String(p.rule + 1), String(total)]) : p.kind === 'read' ? tr('القراية بصوت عالي') : p.kind === 'discuss' ? tr('مناقشة ولعبة') : tr('الواجب'));

/** The session's share of the level's Pronunciation Lab (a rule with Listen & Repeat and its practice, or the read-aloud / discussion / homework).
 *  Practice gives instant right/wrong only: no points. */
export function SessionPronunciation({ lab, parts, locked, completed = false, onComplete, onYouGlish }: { lab: PronunciationLab; parts: LabPart[]; locked: boolean; completed?: boolean; onComplete?: (correct: number, total: number) => void; onYouGlish: (word: string) => void }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  // the session's practice questions: finishing all of them earns the pronunciation points (once)
  const practiceIdx = parts.flatMap((p) => (p.kind === 'rule' ? lab.practice.slice(p.rule * 3, p.rule * 3 + 3).map((item, k) => ({ item, i: p.rule * 3 + k })) : []));
  const allAnswered = practiceIdx.length > 0 && practiceIdx.every(({ i }) => picked[i] !== undefined);
  useEffect(() => {
    if (allAnswered && !completed && !locked) onComplete?.(practiceIdx.filter(({ item, i }) => picked[i] === item.answer).length, practiceIdx.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allAnswered]);
  const first = parts[0];
  const ar = LAB_ARABIC[lab.n];
  return <div className="stack lab">
    <Card className="lab-hero">
      <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}><Badge tone="green">Pronunciation Lab {String(lab.n).padStart(2, '0')}</Badge><Badge tone="blue">{lab.cefr} · {lab.level}</Badge></div>
      <h2 dir="ltr" className="lab-en lab-title">{lab.title}</h2>
      {ar && <div className="gx" dir="rtl"><InfoBox kind="rule" label={tr('عن المعمل ده')}><Sentences text={ar.intro} /></InfoBox></div>}
      <div className="lab-map" dir={uiDir()}><span>{tr('في السيشن دي')}:</span>{parts.map((p) => <span key={partKey(p)} className="lab-chip">{partLabel(p, lab.rules.length)}</span>)}</div>
      {first?.kind === 'rule' && first.rule === 0 && <div className="lab-warmup lab-en" dir="ltr"><strong>Warm up</strong>{lab.warmUp.map((w) => <p key={w}>{w}</p>)}</div>}
    </Card>

    <div className="note" dir={uiDir()}>{completed ? `✅ ${tr('خلّصت النطق في الدرس ده')}` : practiceIdx.length ? tr('جاوب على كل أسئلة التمرين علشان تاخد نقط النطق (25).') : tr('الدرس ده مفيهوش أسئلة نطق. لما تخلّص القراية والواجب اضغط خلّصت.')}
      {!completed && !practiceIdx.length && !locked && <Button size="sm" onClick={() => onComplete?.(0, 0)} style={{ marginInlineStart: '.6rem' }}>{tr('خلّصت')}</Button>}</div>
    {parts.map((part) => {
      if (part.kind === 'rule') {
        const r = part.rule;
        const rule = lab.rules[r];
        const qs = lab.practice.slice(r * 3, r * 3 + 3).map((item, k) => ({ item, i: r * 3 + k }));
        const answered = qs.filter(({ i }) => picked[i] !== undefined).length;
        const score = qs.filter(({ item, i }) => picked[i] === item.answer).length;
        return <div key={`rule-${r}`} className="stack">
          <Card className="lab-rule">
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
              <div className="lab-en" dir="ltr">
                <div className="gx" dir="ltr">
                  {rule.points.map((p, k) => <InfoBox key={p} kind="rule" label={`Point ${k + 1}`} dir="ltr"><span>{p}</span></InfoBox>)}
                  <InfoBox kind="note" label="Tip" dir="ltr"><span>{rule.tip}</span></InfoBox>
                </div>
              </div>
            </details>
          </Card>
          {qs.length > 0 && <Card>
            <div dir="ltr" className="lab-en">
              <div className="row between"><h3 className="lab-sub" style={{ margin: 0 }}>✍️ Let's Practise <small dir={uiDir()}>{tr('تمرين')}</small></h3>{answered > 0 && <Badge tone={score === qs.length ? 'green' : 'blue'}>{score} / {qs.length}</Badge>}</div>
              <ol className="lab-quiz">{qs.map(({ item, i }) => {
                const choice = picked[i];
                return <li key={item.q}>
                  <p>{item.q}</p>
                  <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}>{item.options.map((opt, k) => {
                    const state = choice === undefined ? '' : k === item.answer ? 'right' : k === choice ? 'wrong' : '';
                    return <button key={opt} type="button" className={`lab-opt ${state}`} disabled={locked || choice !== undefined} onClick={() => setPicked((cur) => ({ ...cur, [i]: k }))}>
                      {state === 'right' && <Check size={14} />}{state === 'wrong' && <X size={14} />} {String.fromCharCode(97 + k)}) {opt}
                    </button>;
                  })}</div>
                </li>;
              })}</ol>
              {answered > 0 && <Button size="sm" variant="ghost" onClick={() => setPicked((cur) => { const next = { ...cur }; qs.forEach(({ i }) => delete next[i]); return next; })}>{tr('ابدأ التمرين من جديد')}</Button>}
            </div>
          </Card>}
        </div>;
      }
      if (part.kind === 'read') return <Card key="read">
        <div dir="ltr" className="lab-en">
          <h3 className="lab-sub">🗣️ Read Aloud</h3>
          <p className="muted" style={{ marginTop: 0 }}>Read aloud, then say it from memory.</p>
          {lab.readAloud.map((s) => <div key={s} className="lab-read"><button type="button" className="icon-btn" aria-label={tr('استماع')} onClick={() => speak(s)}><Volume2 size={16} /></button><span>{s}</span></div>)}
        </div>
      </Card>;
      if (part.kind === 'discuss') return <Card key="discuss">
        <div dir="ltr" className="lab-en lab-grid">
          <div><h3 className="lab-sub">Let's Discuss</h3><ul className="lab-points">{lab.discuss.map((d) => <li key={d}>{d}</li>)}</ul></div>
          <div><h3 className="lab-sub">Game: {lab.game.title}</h3><ul className="lab-points">{lab.game.steps.map((d) => <li key={d}>{d}</li>)}</ul></div>
        </div>
      </Card>;
      return <Card key="homework" className="lab-homework">
        <div dir="ltr" className="lab-en">
          <h3 className="lab-sub">📝 Homework</h3>
          <ul className="lab-points">{lab.homework.map((h) => <li key={h}>{h}</li>)}</ul>
        </div>
        {!locked && <a className="btn btn-primary btn-md" href={waGroupShare(tr('واجب معمل النطق {0} — {1}', [String(lab.n), lab.level]))} target="_blank" rel="noreferrer">{tr('ابعت الڤويس على واتساب')}</a>}
      </Card>;
    })}
  </div>;
}
