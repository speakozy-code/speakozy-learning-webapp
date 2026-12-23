import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { isSubscribed, siteUrl } from '../../lib/subscription';
import { ProfileMenu } from './ProfileMenu';
import { tr } from '../../lib/i18n';

interface Props { user: any; unread: number; onBell: () => void; onLogout: () => void }

/** Student header: logo on phones, then the bell and the account menu. */
export function StudentHeader({ user, unread, onBell, onLogout }: Props) {
  const [profile, setProfile] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  // close the account menu on any click/tap outside it (or Escape)
  useEffect(() => {
    if (!profile) return;
    const away = (e: Event) => { if (!userRef.current?.contains(e.target as Node)) setProfile(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setProfile(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [profile]);
  return <header className="tnav">
    <a className="tnav-brand" href={siteUrl('/')} title={tr('موقع Speakozy')}>
      <img className="brand-logo logo-for-dark" src="./logo-on-dark.png" alt="Speakozy" />
      <img className="brand-logo logo-for-light" src="./logo-on-light.png" alt="Speakozy" />
    </a>
    <div className="tnav-stats">
      <button className="tnav-icon tnav-bell" onClick={onBell} aria-label={tr('الإشعارات')} title={tr('الإشعارات')}><Bell size={20} />{unread > 0 && <span className="tnav-badge">{unread > 9 ? '9+' : unread}</span>}</button>
      <div className="tnav-user" ref={userRef}>
        <button className="tnav-avatar" onClick={() => setProfile((p) => !p)} aria-label={tr('الملف الشخصي')} aria-expanded={profile}>
          <span className="avatar-letter" aria-hidden="true">{[...String(user.name || 'S').trim()][0]?.toUpperCase()}</span>
          {isSubscribed(user) && !user.trial && <span className="verified-badge" title={tr('طالب مشترك')}>✓</span>}
        </button>
        {profile && <ProfileMenu user={user} onClose={() => setProfile(false)} onLogout={onLogout} />}
      </div>
    </div>
  </header>;
}
