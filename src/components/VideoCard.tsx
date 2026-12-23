import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { youtubeEmbed } from '../lib/videoSlots';
import { tr, uiDir } from '../lib/i18n';

/** Large video: 16:9, or upright for a Short once it plays. The YouTube player loads only after a tap; without an id the slot says "coming soon". */
export function VideoCard({ youtubeId, title, short }: { youtubeId?: string; title: string; short?: boolean }) {
  const [on, setOn] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => { if (on && short) frame.current?.scrollIntoView({ block: 'center' }); }, [on, short]);
  if (on && youtubeId) return <div className={`video-frame${short ? ' is-short' : ''}`} ref={frame}>
    <iframe referrerPolicy="strict-origin-when-cross-origin" src={`${youtubeEmbed(youtubeId)}?autoplay=1&playsinline=1&rel=0`} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
  </div>;
  if (!youtubeId) return <div className="video-card is-soon" dir={uiDir()}>
    <span className="video-soon">{tr('قريبًا')}</span><span className="video-play" aria-hidden="true"><Play size={28} /></span><strong>{title}</strong>
  </div>;
  return <button type="button" className="video-card" dir={uiDir()} onClick={() => setOn(true)}>
    <span className="video-play" aria-hidden="true"><Play size={28} fill="currentColor" /></span><strong>{title}</strong>
  </button>;
}
