import { useApp } from '../../lib/store';
import { go } from '../../App';
import { Empty, SectionTitle } from '../../components/UI';
import { VideoCard } from '../../components/VideoCard';
import { LEVEL_VIDEOS } from '../../lib/videoSlots';
import { levelFullyOpen, levelLabel, sessionOpen } from '../../lib/domain';
import { sessionComplete } from '../../lib/sessionDone';
import { Check, Flag } from 'lucide-react';
import { tr } from '../../lib/i18n';

/** "شرح الليفل": the level's explainer video, its sessions as a winding path, then the start button. */
export function LevelIntroPage({ levelId }: { levelId: string }) {
  const { user, data } = useApp();
  if (!user) return null;
  const level = data.levels.find((l) => l.id === levelId);
  if (!level) return <Empty title={tr('المستوى مش موجود')} />;
  const sessions = data.sessions.filter((s) => s.levelId === level.id).sort((a, b) => a.order - b.order);
  const next = sessions.find((s) => sessionOpen(user, s, data.levels) && !sessionComplete(data, s, user.id)) || sessions[0];
  const mine = levelFullyOpen(user, level, data.levels) || level.id === user.levelId;
  const label = user.gender === 'female' ? tr('ابدأي الليفل بتاعك يا بطلة') : user.gender === 'male' ? tr('ابدأ الليفل بتاعك يا بطل') : tr('ابدأ الليفل بتاعك');
  return <div className="stack level-intro">
    <button type="button" className="icon-btn" style={{ justifySelf: 'start' }} onClick={() => go('/roadmap')}>{tr('رجوع لكورساتي')}</button>
    <h1><bdi dir="ltr">{levelLabel(level)}</bdi></h1>
    <VideoCard key={level.id} youtubeId={LEVEL_VIDEOS[level.id]} title={tr('شرح الليفل')} />
    <SectionTitle title={tr('خريطة الليفل')} />
    <ol className="level-path">{sessions.map((s) => { const ok = sessionComplete(data, s, user.id); return <li key={s.id} className={ok ? 'is-done' : ''}><span className="path-n">{ok ? <Check size={20} strokeWidth={3} /> : s.order}</span><strong dir="ltr">{s.title}</strong></li>; })}
      {sessions.length > 0 && <li className="path-end"><span className="path-n"><Flag size={20} /></span><strong>{tr('خلّصت الليفل')}</strong></li>}</ol>
    {mine && next && <button type="button" className="btn btn-primary level-start" onClick={() => go(`/session/${next.id}`)}>{label}</button>}
  </div>;
}
