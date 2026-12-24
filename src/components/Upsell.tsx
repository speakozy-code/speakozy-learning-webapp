import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Modal } from './UI';
import { useApp } from '../lib/store';
import { isSubscribed, PRICING_URL, REGISTER_URL } from '../lib/subscription';
import { waLink } from '../lib/contact';
import { tr, uiDir } from '../lib/i18n';

export function SubscribeButtons({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return <div className="row sub-actions" dir={uiDir()}>
    <a className={`btn btn-primary btn-${size}`} href={REGISTER_URL} target="_blank" rel="noreferrer">{tr('اشترك الآن')}</a>
    <a className={`btn btn-primary btn-${size}`} href={PRICING_URL} target="_blank" rel="noreferrer">{tr('شوف الباقات')}</a>
  </div>;
}

const EVENT = 'speakozy:locked';
/** Call it when a student taps anything locked: one message for the whole app. `levelId` = the level of the locked thing. */
export const askSubscribe = (levelId?: string) => { window.dispatchEvent(new CustomEvent(EVENT, { detail: levelId || '' })); };

/** "Subscribe on WhatsApp, or browse the first session" (a subscribed student who taps another level is sent to the admin instead). */
export function LockedNote({ levelId, onDone }: { levelId?: string; onDone?: () => void }) {
  const { user, data } = useApp();
  if (!user) return null;
  const level = data.levels.find((l) => l.id === levelId) || data.levels.find((l) => l.id === user.levelId);
  const first = data.sessions.filter((s) => s.levelId === level?.id).sort((a, b) => a.order - b.order)[0];
  const member = isSubscribed(user);
  const text = member ? tr('أنا {0}، محتاج أفتح {1} في حسابي', [user.name, level?.title || '']) : tr('أنا {0}، عايز أشترك في الكورس ({1})', [user.name, level?.title || '']);
  return <div className="stack locked-note" dir={uiDir()}>
    <p>{member ? tr('الجزء ده مش مفتوح في حسابك. كلّم الإدارة على الواتساب عشان تفتحه.') : tr('اشترك في الكورس عن طريق الواتساب عشان تفتح كل السيشنات، أو تصفّح السيشن الأولى مجانًا.')}</p>
    <a className="btn btn-primary" href={waLink(text)} target="_blank" rel="noreferrer" onClick={onDone}><MessageCircle size={19} /> {member ? tr('كلّم الإدارة') : tr('اشترك عن طريق الواتساب')}</a>
    {!member && first && <a className="btn btn-ghost" href={`#/session/${first.id}`} onClick={onDone}>{tr('تصفّح السيشن الأولى')}</a>}
  </div>;
}

/** Listens for askSubscribe() anywhere in the app. */
export function LockedModal() {
  const [level, setLevel] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => setLevel((e as CustomEvent).detail || '');
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return <Modal open={level !== null} title={tr('🔒 المحتوى ده للمشتركين')} onClose={() => setLevel(null)}><LockedNote levelId={level || undefined} onDone={() => setLevel(null)} /></Modal>;
}
