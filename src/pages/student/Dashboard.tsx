import { useState } from 'react';
import { BookOpen, ListChecks, Brain, ChevronLeft } from 'lucide-react';
import { useApp } from '../../lib/store';
import { go } from '../../App';
import { PageTour } from '../../components/Tour';
import { ScoreRing } from '../../components/ScoreRing';
import { VideoCard } from '../../components/VideoCard';
import { Card, SectionTitle, Progress, fmtDay, isLate } from '../../components/UI';
import { sessionOpen, upcomingDate, arabicDate } from '../../lib/domain';
import { dueWords } from '../../lib/srs';
import { continueSession, examStatus, finishedCount, levelSize, sessionComplete } from '../../lib/sessionDone';
import { sessionScore, lessonsThisWeek, WEEK_GOAL } from '../../lib/sessionScore';
import { hasExam } from '../../lib/levelExam';
import { TRIAL_VIDEO, HOWTO_VIDEO } from '../../lib/videoSlots';
import { tr, localeTag } from '../../lib/i18n';

const INTRO_KEY = 'speakozy:intro-videos-hidden';
const introHidden = () => { try { return localStorage.getItem(INTRO_KEY) === '1'; } catch { return false; } };

function Row({ icon, title, hint, to }: { icon: React.ReactNode; title: React.ReactNode; hint: string; to: string }) {
  return <button className="plan-card" onClick={() => go(to)}>
    <span className="plan-ic">{icon}</span>
    <span className="plan-text"><strong>{title}</strong>{hint && <small>{hint}</small>}</span>
    <ChevronLeft size={18} className="plan-chev" />
  </button>;
}

export function StudentDashboard() {
  const { user, data } = useApp();
  const [hidden, setHidden] = useState(introHidden);
  if (!user) return null;
  const level = data.levels.find((l) => l.id === user.levelId) || data.levels[0];
  const sessions = data.sessions.filter((s) => s.levelId === level?.id).sort((a, b) => a.order - b.order);
  const pending = sessions.filter((s) => sessionOpen(user, s, data.levels) && !sessionComplete(data, s, user.id));
  const next = continueSession(data, user, level?.id);
  const after = pending.find((s) => next && s.order > next.order);
  const score = next ? sessionScore(data, next, user.id) : null;
  const doneTaskIds = new Set(data.taskCompletions.filter((c) => c.studentId === user.id).map((c) => c.taskId));
  const openTasks = data.tasks.filter((t) => t.active && (t.targetType === 'all' || (t.targetType === 'student' && t.targetId === user.id)) && !doneTaskIds.has(t.id));
  const late = openTasks.filter((t) => isLate(t.dueAt)).length;
  const due = dueWords(data.savedWords.filter((w) => w.studentId === user.id), new Date().toISOString()).length;
  const done = level ? finishedCount(data, level.id, user.id) : 0;
  const total = level ? levelSize(data, level.id) : 0;
  const pct = total ? (done / total) * 100 : 0;
  const examNow = !!level && !next && hasExam(level.id) && examStatus(data, user, level.id) === 'open';
  const week = Math.min(WEEK_GOAL, lessonsThisWeek(data, user.id));
  const date = after ? upcomingDate(after.dueAt) : '';
  const hide = () => { try { localStorage.setItem(INTRO_KEY, '1'); } catch {} setHidden(true); };

  return <div className="stack home">
    <PageTour id="dashboard" />
    <div className="home-top">
      <div><small className="muted">{tr('أهلًا يا')}</small><h1>{user.name.split(' ')[0]}</h1></div>
      <div className="week-goal" title={tr('آخر 7 أيام')}><span>{tr('هدف الأسبوع')}</span><i className="week-dots" aria-hidden="true">{Array.from({ length: WEEK_GOAL }, (_, i) => <b key={i} className={i < week ? 'on' : ''} />)}</i><strong dir="ltr">{week}/{WEEK_GOAL}</strong></div>
    </div>

    <section className="hero-card">
      {next && score ? <>
        <ScoreRing value={score.total} max={score.max} label={tr('من {0}', [score.max])} />
        <div className="hero-text"><small>{tr('كمّل من حيث وقفت')}</small><h2><bdi dir="ltr">{next.title}</bdi></h2><small><bdi dir="ltr">{level?.title}</bdi> · <bdi dir="ltr">Session {next.order}</bdi></small></div>
        <button className="btn btn-primary hero-go" onClick={() => go(`/session/${next.id}`)}>{tr('كمّل الدرس')}</button>
      </> : examNow ? <>
        <div className="hero-text"><small>{tr('خلّصت كل سيشنات الليفل')}</small><h2>{tr('امتحان التقييم')}</h2><small><bdi dir="ltr">{level.title}</bdi> · <bdi dir="ltr">Session {total}</bdi></small></div>
        <button className="btn btn-primary hero-go" onClick={() => go(`/exam/${level.id}`)}>{tr('ابدأ الامتحان')}</button>
      </> : <>
        <div className="hero-text"><h2>{tr('مفيش سيشن مفتوحة دلوقتي')}</h2></div>
        <button className="btn btn-primary hero-go" onClick={() => go('/roadmap')}>{tr('افتح كورساتي')}</button>
      </>}
    </section>

    <div className="home-grid">
      <section className="stack">
        <SectionTitle title={tr('قادم')} action={<a className="link-more" href="#/roadmap">{tr('عرض الكل')}</a>} />
        <div className="plan-list">
          {after && <Row icon={<BookOpen size={20} />} title={<bdi dir="ltr">{after.title}</bdi>} hint={[tr('{0} كلمة', [data.dictionary.filter((w) => (w.sessionIds || []).includes(after.id)).length]), date && fmtDay(date)].filter(Boolean).join(' · ')} to={`/session/${after.id}`} />}
          <Row icon={<Brain size={20} />} title={tr('مراجعة الكلمات')} hint={due ? tr('{0} كلمة مستنياك', [due]) : tr('مفيش كلمات مستحقة')} to="/words" />
          <Row icon={<ListChecks size={20} />} title={tr('التاسكات اليومية')} hint={openTasks.length ? (late ? tr('{0} مفتوحة · {1} متأخرة', [openTasks.length, late]) : tr('{0} مفتوحة', [openTasks.length])) : tr('خلّصت كل التاسكات')} to="/tasks" />
        </div>
      </section>
      <section className="stack">
        <SectionTitle title={tr('مستواك')} />
        <Card className="stack">
          <div className="between"><h3><bdi dir="ltr">{level?.title}</bdi></h3><small className="muted">{done} {tr('من')} {total} {tr('سيشن')}</small></div>
          <Progress value={pct} />
          {user.subscriptionEnd && <small className="muted">{tr('اشتراكك لحد {0}', [arabicDate(user.subscriptionEnd, localeTag())])}</small>}
        </Card>
      </section>
    </div>

    {!hidden && <section className="stack">
      <SectionTitle title={tr('ابدأ من هنا')} action={<button className="link-more" onClick={hide}>{tr('إخفاء')}</button>} />
      <div className="video-grid"><VideoCard youtubeId={TRIAL_VIDEO.youtubeId} title={tr('احنا مين')} /><VideoCard youtubeId={HOWTO_VIDEO.youtubeId} title={tr('أذاكر إزاي')} /></div>
    </section>}
  </div>;
}
