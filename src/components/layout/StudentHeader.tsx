import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, User } from 'lucide-react';
import { engagementProgress, totalScore } from '../../lib/domain';
import { isSubscribed, siteUrl } from '../../lib/subscription';
import { ThemeToggle } from '../ThemeToggle';
import { LangToggle } from '../LangToggle';
import { ProfileMenu } from './ProfileMenu';
import { tr } from '../../lib/i18n';

interface Props { user: any; data: any; unread: number; onBell: () => void; onLogout: () => void }

/** Student header (logo on phones, then level, points, bell and account menu). */
export function StudentHeader({ user, data, unread, onBell, onLogout }: Props) {
  const [profile, setProfile] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  // close the account menu on any click/tap outside them (or Escape)
  useEffect(() => {
    if (!profile) return;
    const away = (e: Event) => {
      const t = e.target as Node;
      if (!userRef.current?.contains(t)) setProfile(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setProfile(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [profile]);
  const level = data.levels.find((l: any) => l.id === user.levelId) || data.levels[0];
  const pct = level ? engagementProgress(data, level.id, user.id) : 0;
  const points = totalScore(data, user.id); // same number as the home tile, the profile and the leaderboard

  return <header className="tnav">
    <a className="tnav-brand" href={siteUrl('/')} title={tr('موقع Speakozy')}>
      <img className="brand-logo logo-for-dark" src="./logo-on-dark.png" alt="Speakozy" />
      <img className="brand-logo logo-for-light" src="./logo-on-light.png" alt="Speakozy" />
    </a>
    <div className="tnav-stats">
      <span className="tnav-chip tnav-level" title={tr('تقدمك في المستوى')}><b>{level?.title || tr('المستوى')}</b><span className="tnav-bar"><i style={{ width: `${pct}%` }} /></span><b dir="ltr">{pct}%</b></span>
      <span className="tnav-chip tnav-points" dir="ltr">{points} pts</span>
      <LangToggle />
      <ThemeToggle />
      <button className="tnav-icon tnav-bell" onClick={onBell} aria-label={tr('الإشعارات')} title={tr('الإشعارات')}><Bell size={18} />{unread > 0 && <span className="tnav-badge">{unread}</span>}</button>
      <div className="tnav-user" ref={userRef}>
        <button className="tnav-avatar" onClick={() => setProfile((p) => !p)} aria-label={tr('الملف الشخصي')} aria-expanded={profile}>
          <span className="tnav-name">{user.name}</span>
          {isSubscribed(user) && !user.trial && <span className="verified-badge" title={tr('طالب مشترك')}>✓</span>}
          <ChevronDown size={15} className="tnav-caret" />
          <span className="tnav-usericon"><User size={18} /></span>
        </button>
        {profile && <ProfileMenu user={user} onClose={() => setProfile(false)} onLogout={onLogout} />}
      </div>
    </div>
  </header>;
}
