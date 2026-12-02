import { useState } from 'react';
import { Volume2, Check, X } from 'lucide-react';
import { Card, Button, Badge } from './UI';
import { waGroupShare } from '../lib/subscription';
import type { PronunciationLab, LabPart } from '../lib/pronunciationLabs';
import { tr } from '../lib/i18n';

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text.replace(/[↘↗/|]/g, ' ')); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ }
}

/** The session's share of the level's Pronunciation Lab (a rule with Listen & Repeat and its practice, or the read-aloud / discussion / homework).
 *  Practice gives instant right/wrong only: no points. */
export function SessionPronunciation({ lab, parts, locked, onYouGlish }: { lab: PronunciationLab; parts: LabPart[]; locked: boolean; onYouGlish: (word: string) => void }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const first = parts[0];
  return <div className="stack lab">
    <Card className="lab-hero">
      <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}><Badge tone="green">Pronunciation Lab {String(lab.n).padStart(2, '0')}</Badge><Badge tone="blue">{lab.cefr} · {lab.level}</Badge></div>
      <h2 dir="ltr" className="en" style={{ margin: '.5rem 0 .2rem' }}>{lab.title}</h2>
      {first?.kind === 'rule' && first.rule === 0 && <>
        <p dir="ltr" className="en" style={{ margin: 0 }}>{lab.intro}</p>
        <div className="lab-warmup" dir="ltr"><strong>Warm up</strong>{lab.warmUp.map((w) => <p key={w} className="en">{w}</p>)}</div>
      </>}
    </Card>

    {parts.map((part) => {
      if (part.kind === 'rule') {
        const r = part.rule;
        const rule = lab.rules[r];
        const qs = lab.practice.slice(r * 3, r * 3 + 3).map((item, k) => ({ item, i: r * 3 + k }));
        const answered = qs.filter(({ i }) => picked[i] !== undefined).length;
        const score = qs.filter(({ item, i }) => picked[i] === item.answer).length;
        return <div key={`rule-${r}`} className="stack">
          <Card className="lab-rule">
            <div dir="ltr" className="en">
              <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}><Badge tone="green">Rule {r + 1} / {lab.rules.length}</Badge><strong style={{ fontSize: '1.15rem' }}>{rule.title}</strong><span className="lab-sounds">{rule.sounds}</span></div>
              <ul className="lab-points">{rule.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <p className="lab-tip"><strong>Tip:</strong> {rule.tip}</p>
              <h3 className="lab-sub">Listen &amp; Repeat</h3>
              <div className="lab-items">{rule.items.map(([word, ipa, label], i) => <div key={`${word}-${i}`} className="lab-item">
                <button type="button" className="icon-btn" aria-label={`${tr('استماع')} ${word}`} onClick={() => speak(word)}><Volume2 size={16} /></button>
                <div style={{ minWidth: 0 }}><strong>{word}</strong>{ipa && <span className="lab-ipa"> {ipa}</span>}{label && <span className="lab-label">{label}</span>}</div>
                <button type="button" className="yg-btn" onClick={() => onYouGlish(word.replace(/[^A-Za-z' ]/g, ' ').trim())}>YouGlish</button>
              </div>)}</div>
            </div>
          </Card>
          {qs.length > 0 && <Card>
            <div dir="ltr" className="en">
              <div className="row between"><h3 className="lab-sub" style={{ margin: 0 }}>Let's Practise</h3>{answered > 0 && <Badge tone={score === qs.length ? 'green' : 'blue'}>{score} / {qs.length}</Badge>}</div>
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
        <div dir="ltr" className="en">
          <h3 className="lab-sub">Read Aloud</h3>
          <p className="muted" style={{ marginTop: 0 }}>Read aloud, then say it from memory.</p>
          {lab.readAloud.map((s) => <div key={s} className="lab-read"><button type="button" className="icon-btn" aria-label={tr('استماع')} onClick={() => speak(s)}><Volume2 size={16} /></button><span>{s}</span></div>)}
        </div>
      </Card>;
      if (part.kind === 'discuss') return <Card key="discuss">
        <div dir="ltr" className="en lab-grid">
          <div><h3 className="lab-sub">Let's Discuss</h3><ul className="lab-points">{lab.discuss.map((d) => <li key={d}>{d}</li>)}</ul></div>
          <div><h3 className="lab-sub">Game: {lab.game.title}</h3><ul className="lab-points">{lab.game.steps.map((d) => <li key={d}>{d}</li>)}</ul></div>
        </div>
      </Card>;
      return <Card key="homework" className="lab-homework">
        <div dir="ltr" className="en">
          <h3 className="lab-sub">Homework</h3>
          <ul className="lab-points">{lab.homework.map((h) => <li key={h}>{h}</li>)}</ul>
        </div>
        {!locked && <a className="btn btn-primary btn-md" href={waGroupShare(tr('واجب معمل النطق {0} — {1}', [String(lab.n), lab.level]))} target="_blank" rel="noreferrer">{tr('ابعت الڤويس على واتساب')}</a>}
      </Card>;
    })}
  </div>;
}
