import { useState } from 'react';
import { Lock, Check, ChevronLeft, ChevronDown, Play, PlayCircle } from 'lucide-react';
import type { Level } from '../../types';
import { PageTour } from '../../components/Tour';
import { SubscribeButtons } from '../../components/Upsell';
import { useApp } from '../../lib/store';
import { Badge, Progress, SectionTitle, fmtDay } from '../../components/UI';
import { upcomingDate, sessionOpen, levelFullyOpen, levelLabel, arabicDate } from '../../lib/domain';
import { isSubscribed } from '../../lib/subscription';
import { blockedBy, finishedCount, sessionComplete } from '../../lib/sessionDone';
import { sessionScore } from '../../lib/sessionScore';
import { go } from '../../App';
import { tr, localeTag } from '../../lib/i18n';

const sessionsOf = (data: any, levelId?: string) => data.sessions.filter((s: any) => s.levelId === levelId).sort((a: any, b: any) => a.order - b.order);

/** Sessions of an opened level: finished, current, or waiting for the one before. */
export function SessionList({ level }: { level: Level }) {
  const { user, data } = useApp();
  if (!user) return null;
  const sessions = sessionsOf(data, level.id) as any[];
  const nextId = sessions.find((s) => sessionOpen(user, s, data.levels) && !sessionComplete(data, s, user.id))?.id;
  const wordCount = (id: string) => data.dictionary.filter((w) => (w.sessionIds || []).includes(id)).length;
  return <div className="course-list">{sessions.map((s) => {
    const finished = sessionComplete(data, s, user.id);
    const closed = !sessionOpen(user, s, data.levels) || !!blockedBy(data, s, user);
    const score = sessionScore(data, s, user.id);
    const date = upcomingDate(s.dueAt);
    return <button key={s.id} className={`course-row ${s.id === nextId ? 'is-now' : ''} ${finished ? 'is-done' : ''} ${closed ? 'is-closed' : ''}`} onClick={() => go(`/session/${s.id}`)}>
      <span className="course-n">{finished ? <Check size={18} strokeWidth={3} /> : closed ? <Lock size={16} /> : s.id === nextId ? <Play size={16} fill="currentColor" /> : s.order}</span>
      <span className="plan-text"><strong><bdi dir="ltr">{s.title}</bdi></strong><small>{[`Session ${s.order}`, tr('{0} كلمة', [wordCount(s.id)]), date && fmtDay(date)].filter(Boolean).join(' · ')}</small></span>
      {score.total > 0 && <b className="course-score" dir="ltr">{score.total}/{score.max}</b>}
      <ChevronLeft size={18} className="plan-chev" />
    </button>;
  })}</div>;
}

/** "كورساتي": the student's course first, then the other levels opened for him, then the rest of the path (titles only). */
export function Roadmap() {
  const { user, data } = useApp();
  const [shown, setShown] = useState('');
  if (!user) return null;
  const levels = [...data.levels].sort((a, b) => a.order - b.order);
  const level = levels.find((l) => l.id === user.levelId) || levels[0];
  const sessions = sessionsOf(data, level?.id) as any[];
  const next = sessions.find((s) => sessionOpen(user, s, data.levels) && !sessionComplete(data, s, user.id));
  const mine = levels.filter((l) => l.id !== level?.id && levelFullyOpen(user, l, data.levels));
  const kept = levels.filter((l) => l.id !== level?.id && !mine.includes(l) && (user.pastLevelIds || []).includes(l.id)); // studied before, closed until he renews
  const rest = levels.filter((l) => l.id !== level?.id && !mine.includes(l) && !kept.includes(l));
  const done = level ? finishedCount(data, level.id, user.id) : 0;
  const card = (l: Level, kind: 'open' | 'kept' | 'locked') => {
    const list = sessionsOf(data, l.id) as any[];
    const on = shown === l.id;
    return <section key={l.id} className={`course-card is-${kind}`}>
      <button type="button" className="course-head" aria-expanded={on} disabled={!list.length} onClick={() => setShown(on ? '' : l.id)}>
        <strong><bdi dir="ltr">{levelLabel(l)}</bdi></strong>
        {kind !== 'locked' && <Badge tone="green"><bdi dir="ltr">{finishedCount(data, l.id, user.id)}/{list.length}</bdi></Badge>}
        {kind !== 'open' && <Lock size={16} aria-label={tr('🔒 مقفول')} />}
        {list.length > 0 && <ChevronDown size={18} className={on ? 'is-up' : ''} />}
      </button>
      {on && (kind === 'open' ? <SessionList level={l} /> : <ol className="title-list" dir="ltr">{list.map((s) => <li key={s.id}>{s.title}</li>)}</ol>)}
    </section>;
  };
  return <div className="stack">
    <PageTour id="roadmap" />
    <h1>{tr('كورساتي')}</h1>
    {level && <section className="course-hero">
      <div className="between"><h2><bdi dir="ltr">{levelLabel(level)}</bdi></h2><Badge tone="green">{tr('كورسك الحالي')}</Badge></div>
      <small>{done} {tr('من')} {sessions.length} {tr('سيشن')}{isSubscribed(user) && user.subscriptionEnd ? ` · ${tr('اشتراكك لحد {0}', [arabicDate(user.subscriptionEnd, localeTag())])}` : ''}</small>
      <Progress value={sessions.length ? (done / sessions.length) * 100 : 0} />
      <div className="row">
        {next && <button className="btn btn-primary" onClick={() => go(`/session/${next.id}`)}>{tr('كمّل')} · <bdi dir="ltr">Session {next.order}</bdi></button>}
        <button className="btn btn-ghost" onClick={() => go(`/level/${level.id}`)}><PlayCircle size={18} /> {tr('شرح الليفل')}</button>
      </div>
    </section>}
    <SectionTitle title={tr('السيشنات')} />
    {level && <SessionList level={level} />}
    {(mine.length > 0 || kept.length > 0) && <><SectionTitle title={tr('مستوياتي التانية')} />
      <div className="course-stack">{mine.map((l) => card(l, 'open'))}{kept.map((l) => card(l, 'kept'))}</div></>}
    <SectionTitle title={tr('كورسات تانية')} />
    {user.subscribed === false && <div className="note row between"><span>{tr('اشترك عشان تفتح سيشنات مستواك.')}</span><SubscribeButtons size="sm" /></div>}
    <div className="course-stack">{rest.map((l) => card(l, 'locked'))}</div>
  </div>;
}
