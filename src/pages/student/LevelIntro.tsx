import { useApp } from '../../lib/store';
import { go } from '../../App';
import { Empty, SectionTitle } from '../../components/UI';
import { VideoCard } from '../../components/VideoCard';
import { LEVEL_VIDEOS } from '../../lib/videoSlots';
import { levelFullyOpen, levelLabel } from '../../lib/domain';
import { continueSession, examStatus, levelSize, sessionComplete } from '../../lib/sessionDone';
import { hasExam } from '../../lib/levelExam';
import { Check, Flag } from 'lucide-react';
import { tr } from '../../lib/i18n';

/** "شرح الليفل": the level's explainer video, its sessions as a winding path, then the start button. */
export function LevelIntroPage({ levelId }: { levelId: string }) {
  const { user, data } = useApp();
  if (!user) return null;
  const level = data.levels.find((l) => l.id === levelId);
  if (!level) return <Empty title={tr('المستوى مش موجود')} />;
  const sessions = data.sessions.filter((s) => s.levelId === level.id).sort((a, b) => a.order - b.order);
  const next = continueSession(data, user, level.id) || sessions[0];
  const exam = sessions.length > 0 && hasExam(level.id) ? examStatus(data, user, level.id) : null;
  const examNow = exam === 'open' && !continueSession(data, user, level.id);
  const mine = levelFullyOpen(user, level, data.levels) || level.id === user.levelId || user.subscribed === false;
  const label = user.gender === 'female' ? tr('ابدأي الليفل بتاعك يا بطلة') : user.gender === 'male' ? tr('ابدأ الليفل بتاعك يا بطل') : tr('ابدأ الليفل بتاعك');
  return <div className="stack level-intro">
    <button type="button" className="icon-btn" style={{ justifySelf: 'start' }} onClick={() => go('/roadmap')}>{tr('رجوع لكورساتي')}</button>
    <h1><bdi dir="ltr">{levelLabel(level)}</bdi></h1>
    <VideoCard key={level.id} {...LEVEL_VIDEOS[level.id]} title={tr('شرح الليفل')} />
    <SectionTitle title={tr('خريطة الليفل')} />
    <ol className="level-path">{sessions.map((s) => { const ok = sessionComplete(data, s, user.id); return <li key={s.id} className={ok ? 'is-done' : ''}><span className="path-n">{ok ? <Check size={20} strokeWidth={3} /> : s.order}</span><strong dir="ltr">{s.title}</strong></li>; })}
      {exam && <li className={exam === 'done' ? 'is-done' : ''}><span className="path-n">{exam === 'done' ? <Check size={20} strokeWidth={3} /> : levelSize(data, level.id)}</span><strong>{tr('امتحان التقييم')}</strong></li>}
      {sessions.length > 0 && <li className="path-end"><span className="path-n"><Flag size={20} /></span><strong>{tr('خلّصت الليفل')}</strong></li>}</ol>
    {mine && next && <button type="button" className="btn btn-primary level-start" onClick={() => go(examNow ? `/exam/${level.id}` : `/session/${next.id}`)}>{examNow ? tr('ابدأ الامتحان') : label}</button>}
  </div>;
}
