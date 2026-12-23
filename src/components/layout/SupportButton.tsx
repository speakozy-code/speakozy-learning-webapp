import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WA_NUMBER } from '../../lib/subscription';
import { tr, uiDir } from '../../lib/i18n';

const KEY = 'speakozy:support-hint';
const hidden = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };

export const WhatsAppIcon = ({ size = 28 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d="M3 21l1.7-4.6A9 9 0 1 1 8 19.6L3 21z" /><path d="M9 8.2c.4 3.4 3.4 6.4 6.8 6.8l.9-1.9-2.2-1.1-1 .9c-.9-.4-1.9-1.4-2.3-2.3l.9-1-1.1-2.2L9 8.2z" fill="currentColor" strokeWidth="0.6" />
</svg>;

/** Floating WhatsApp support button with a short message beside it (the message leaves after a few seconds; the button stays). */
export function SupportButton() {
  const [hint, setHint] = useState(false);
  const close = () => { try { sessionStorage.setItem(KEY, '1'); } catch {} setHint(false); };
  // shown for 10 seconds when the app opens (after the intro tour, when there is one)
  useEffect(() => {
    if (hidden()) return;
    let timer = 0;
    const show = () => { if (document.querySelector('.tour-card')) { timer = window.setTimeout(show, 500); return; } setHint(true); timer = window.setTimeout(close, 10000); };
    timer = window.setTimeout(show, 1200);
    return () => window.clearTimeout(timer);
  }, []);
  const href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(tr('محتاج مساعدة في تطبيق Speakozy'))}`;
  return <div className="support">
    <a className="support-fab" href={href} target="_blank" rel="noreferrer" onClick={close} aria-label={tr('الدعم على واتساب')} title={tr('الدعم على واتساب')}><WhatsAppIcon /></a>
    {hint && <div className="support-hint" dir={uiDir()} role="status"><a href={href} target="_blank" rel="noreferrer" onClick={close}>{tr('ابعتلنا لو عندك أي استفسار')}</a><button type="button" onClick={close} aria-label={tr('إغلاق')}><X size={14} /></button></div>}
  </div>;
}
