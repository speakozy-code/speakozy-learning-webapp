import React, { useMemo, useState } from 'react';
import { AudioLines, Lock, Volume2, Check, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { Card, Button, Badge, Empty, Tabs } from '../components/UI';
import { UpsellModal } from '../components/Upsell';
import { YouGlishDock } from '../components/YouGlishDock';
import { isSubscribed, waGroupShare } from '../lib/subscription';
import { labForLevel, type PronunciationLab } from '../lib/pronunciationLabs';
import { tr } from '../lib/i18n';

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text.replace(/[↘↗/|]/g, ' ')); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ }
}

/** One Pronunciation Lab per level: rules, listen & repeat, practice, read aloud and homework. */
export default function PronunciationPage() {
  const { user, data } = useApp();
  const levels = useMemo(() => [...data.levels].sort((a, b) => a.order - b.order).filter((l) => labForLevel(l.title)), [data.levels]);
  const [tab, setTab] = useState(user?.levelId || levels[0]?.id);
  React.useEffect(() => { if (user?.levelId && levels.some((l) => l.id === user.levelId)) setTab(user.levelId); }, [user?.levelId, levels]);
  const [upsell, setUpsell] = useState(false);
  const [yg, setYg] = useState<{ word: string; accent: string } | null>(null);
  if (!user) return null;
  const level = levels.find((l) => l.id === tab) || levels[0];
  const lab = labForLevel(level?.title);
  const subscribed = isSubscribed(user);
  return <div className="stack">
    <div><h1><AudioLines size={22} /> {tr('معمل النطق')}</h1>
      <p className="muted">{tr('لكل مستوى ٤ قواعد نطق: اسمع وكرّر، حلّ التمرين، اقرا بصوت عالي، وابعت الواجب ڤويس.')}</p></div>
    {levels.length > 1 && <Tabs tabs={levels.map((l) => ({ id: l.id, label: l.title }))} active={level?.id} onChange={setTab} />}
    {!lab ? <Empty icon="🎧" title={tr('لسه مفيش معمل نطق للمستوى ده')} /> : <LabView key={lab.n} lab={lab} subscribed={subscribed} onLocked={() => setUpsell(true)} onYouGlish={(word) => setYg({ word, accent: 'us' })} />}
    <UpsellModal open={upsell} onClose={() => setUpsell(false)} />
    {yg && <YouGlishDock word={yg.word} accent={yg.accent} onAccent={(accent) => setYg({ word: yg.word, accent })} onClose={() => setYg(null)} />}
  </div>;
}

function LabView({ lab, subscribed, onLocked, onYouGlish }: { lab: PronunciationLab; subscribed: boolean; onLocked: () => void; onYouGlish: (word: string) => void }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const score = lab.practice.filter((item, i) => picked[i] === item.answer).length;
  const answered = Object.keys(picked).length;
  const locked = !subscribed;
  return <div className="stack lab">
    <Card className="lab-hero">
      <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}><Badge tone="green">Lab {String(lab.n).padStart(2, '0')}</Badge><Badge tone="blue">{lab.cefr} · {lab.level}</Badge></div>
      <h2 dir="ltr" className="en" style={{ margin: '.5rem 0 .2rem' }}>{lab.title}</h2>
      <p dir="ltr" className="en" style={{ margin: 0 }}>{lab.intro}</p>
      <div className="lab-warmup" dir="ltr"><strong>Warm up</strong>{lab.warmUp.map((w) => <p key={w} className="en">{w}</p>)}</div>
    </Card>

    {lab.rules.map((rule, r) => {
      const ruleLocked = locked && r > 0;
      if (ruleLocked) return <button key={rule.title} type="button" className="lab-locked" onClick={onLocked}><Lock size={16} aria-hidden="true" /> <span dir="ltr" className="en">Rule {r + 1}: {rule.title}</span></button>;
      return <Card key={rule.title} className="lab-rule">
        <div dir="ltr" className="en">
          <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}><Badge tone="green">Rule {r + 1}</Badge><strong style={{ fontSize: '1.15rem' }}>{rule.title}</strong><span className="lab-sounds">{rule.sounds}</span></div>
          <ul className="lab-points">{rule.points.map((p) => <li key={p}>{p}</li>)}</ul>
          <p className="lab-tip"><strong>Tip:</strong> {rule.tip}</p>
          <h3 className="lab-sub">Listen &amp; Repeat</h3>
          <div className="lab-items">{rule.items.map(([word, ipa, label], i) => <div key={`${word}-${i}`} className="lab-item">
            <button type="button" className="icon-btn" aria-label={`${tr('استماع')} ${word}`} onClick={() => speak(word)}><Volume2 size={16} /></button>
            <div style={{ minWidth: 0 }}><strong>{word}</strong>{ipa && <span className="lab-ipa"> {ipa}</span>}{label && <span className="lab-label">{label}</span>}</div>
            <button type="button" className="yg-btn" onClick={() => onYouGlish(word.replace(/[^A-Za-z' ]/g, ' ').trim())}>YouGlish</button>
          </div>)}</div>
        </div>
      </Card>;
    })}

    {locked ? <button type="button" className="lab-locked" onClick={onLocked}><Lock size={16} aria-hidden="true" /> {tr('التمارين والقراية والواجب للمشتركين')}</button> : <>
      <Card>
        <div dir="ltr" className="en">
          <div className="row between"><h3 className="lab-sub" style={{ margin: 0 }}>Let's Practise</h3>{answered > 0 && <Badge tone={score === lab.practice.length ? 'green' : 'blue'}>{score} / {lab.practice.length}</Badge>}</div>
          <ol className="lab-quiz">{lab.practice.map((item, i) => {
            const choice = picked[i];
            return <li key={item.q}>
              <p>{item.q}</p>
              <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}>{item.options.map((opt, k) => {
                const state = choice === undefined ? '' : k === item.answer ? 'right' : k === choice ? 'wrong' : '';
                return <button key={opt} type="button" className={`lab-opt ${state}`} disabled={choice !== undefined} onClick={() => setPicked((cur) => ({ ...cur, [i]: k }))}>
                  {state === 'right' && <Check size={14} />}{state === 'wrong' && <X size={14} />} {String.fromCharCode(97 + k)}) {opt}
                </button>;
              })}</div>
            </li>;
          })}</ol>
          {answered > 0 && <Button size="sm" variant="ghost" onClick={() => setPicked({})}>{tr('ابدأ التمرين من جديد')}</Button>}
        </div>
      </Card>

      <Card>
        <div dir="ltr" className="en">
          <h3 className="lab-sub">Read Aloud</h3>
          <p className="muted" style={{ marginTop: 0 }}>Read aloud, then say it from memory.</p>
          {lab.readAloud.map((s) => <div key={s} className="lab-read"><button type="button" className="icon-btn" aria-label={tr('استماع')} onClick={() => speak(s)}><Volume2 size={16} /></button><span>{s}</span></div>)}
        </div>
      </Card>

      <Card>
        <div dir="ltr" className="en lab-grid">
          <div><h3 className="lab-sub">Let's Discuss</h3><ul className="lab-points">{lab.discuss.map((d) => <li key={d}>{d}</li>)}</ul></div>
          <div><h3 className="lab-sub">Game: {lab.game.title}</h3><ul className="lab-points">{lab.game.steps.map((d) => <li key={d}>{d}</li>)}</ul></div>
        </div>
      </Card>

      <Card className="lab-homework">
        <div dir="ltr" className="en">
          <h3 className="lab-sub">Homework</h3>
          <ul className="lab-points">{lab.homework.map((h) => <li key={h}>{h}</li>)}</ul>
        </div>
        <a className="btn btn-primary btn-md" href={waGroupShare(tr('واجب معمل النطق {0} — {1}', [String(lab.n), lab.level]))} target="_blank" rel="noreferrer">{tr('ابعت الڤويس على واتساب')}</a>
      </Card>
    </>}
  </div>;
}
