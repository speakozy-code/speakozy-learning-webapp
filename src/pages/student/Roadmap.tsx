import { Lock, Check, ChevronLeft, FileText, Play } from 'lucide-react';
import { PageTour } from '../../components/Tour';
import { CurrentLevelPicker } from '../../components/CurrentLevelPicker';
import { SubscribeButtons } from '../../components/Upsell';
import { useApp } from '../../lib/store';
import { Badge, Progress, SectionTitle, fmtDay } from '../../components/UI';
import { upcomingDate, sessionsDone, engagementProgress, sessionOpen, levelFullyOpen, levelLabel, arabicDate } from '../../lib/domain';
import { isSubscribed } from '../../lib/subscription';
import { sessionView } from '../../lib/sessionDone';
import { sessionScore } from '../../lib/sessionScore';
import { go } from '../../App';
import { statusTone } from './shared';
import { tr, localeTag } from '../../lib/i18n';

/** "كورساتي": the student's current course first, its sessions, then every other level (locked ones stay visible). */
export function Roadmap() {
  const { user, data } = useApp();
  if (!user) return null;
  const levels = [...data.levels].sort((a, b) => a.order - b.order);
  const level = levels.find((l) => l.id === user.levelId) || levels[0];
  const sessions = data.sessions.filter((s) => s.levelId === level?.id).sort((a, b) => a.order - b.order);
  const view = (s: (typeof sessions)[number]) => sessionView(data, s, user.id);
  const next = sessions.find((s) => sessionOpen(user, s, data.levels) && !['approved', 'complete'].includes(view(s).key));
  const wordCount = (id: string) => data.dictionary.filter((w) => (w.sessionIds || []).includes(id)).length;
  return <div className="stack">
    <PageTour id="roadmap" />
    <h1>{tr('كورساتي')}</h1>
    {level && <section className="course-hero">
      <div className="between"><h2><bdi dir="ltr">{levelLabel(level)}</bdi></h2><Badge tone="green">{tr('كورسك الحالي')}</Badge></div>
      <small>{sessionsDone(data, level.id, user.id).done} {tr('من')} {sessions.length} {tr('سيشن')}{isSubscribed(user) && user.subscriptionEnd ? ` · ${tr('اشتراكك لحد {0}', [arabicDate(user.subscriptionEnd, localeTag())])}` : ''}</small>
      <Progress value={engagementProgress(data, level.id, user.id)} />
      <div className="row">
        {next && <button className="btn btn-primary" onClick={() => go(`/session/${next.id}`)}>{tr('كمّل')} · <bdi dir="ltr">Session {next.order}</bdi></button>}
        <button className="btn btn-ghost" onClick={() => go('/materials')}><FileText size={16} /> {tr('الماتيريال')}</button>
      </div>
      <CurrentLevelPicker dark />
    </section>}
    <SectionTitle title={tr('السيشنات')} />
    <div className="course-list">{sessions.map((s) => {
      const st = view(s);
      const open = sessionOpen(user, s, data.levels);
      const finished = ['approved', 'complete'].includes(st.key);
      const score = sessionScore(data, s, user.id);
      const date = upcomingDate(s.dueAt);
      return <button key={s.id} className={`course-row ${s.id === next?.id ? 'is-now' : ''} ${finished ? 'is-done' : ''}`} onClick={() => go(`/session/${s.id}`)}>
        <span className="course-n">{!open ? <Lock size={16} /> : finished ? <Check size={18} strokeWidth={3} /> : s.id === next?.id ? <Play size={16} fill="currentColor" /> : s.order}</span>
        <span className="plan-text"><strong><bdi dir="ltr">{s.title}</bdi></strong><small>{[tr('{0} كلمة', [wordCount(s.id)]), date && fmtDay(date)].filter(Boolean).join(' · ')}</small></span>
        {score.total > 0 ? <b className="course-score" dir="ltr">{score.total}/{score.max}</b> : <Badge tone={open ? statusTone[st.key] : 'muted'}>{!open ? tr('🔒 مقفول') : st.key === 'locked' ? tr('لسه ما بدأتش') : tr(st.label)}</Badge>}
        <ChevronLeft size={18} className="plan-chev" />
      </button>;
    })}</div>
    <SectionTitle title={tr('كورسات تانية')} />
    {user.subscribed === false && <div className="note row between"><span>{tr('اشترك عشان تفتح كل الجلسات.')}</span><SubscribeButtons size="sm" /></div>}
    <div className="course-grid">{levels.filter((l) => l.id !== level?.id).map((l) => {
      const count = data.sessions.filter((s) => s.levelId === l.id).length;
      const full = levelFullyOpen(user, l, data.levels);
      return <div key={l.id} className={`course-card ${full ? '' : 'is-locked'}`}>
        <div className="between"><strong><bdi dir="ltr">{levelLabel(l)}</bdi></strong>{!count ? <Badge>{tr('قريبًا')}</Badge> : full ? <Badge tone="green">{tr('مفتوح')}</Badge> : <Lock size={16} aria-label={tr('🔒 مقفول')} />}</div>
        {count > 0 && <small className="muted">{full ? `${sessionsDone(data, l.id, user.id).done} ${tr('من')} ${count} ${tr('سيشن')}` : `${count} ${tr('سيشن')}`}</small>}
        {count > 0 && full && <Progress value={engagementProgress(data, l.id, user.id)} />}
      </div>;
    })}</div>
  </div>;
}
