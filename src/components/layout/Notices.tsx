import { useState } from 'react';
import { SubscribeButtons } from '../Upsell';
import { tr, uiDir } from '../../lib/i18n';

const NEWS_KEY = 'speakozy:whatsnew:2026-12-17';
const newsSeen = () => { try { return localStorage.getItem(NEWS_KEY) === '1'; } catch { return false; } };

/** Subscription + push-permission banners shown under the header. */
export function Notices({ showSubscribe, trialEnd, push }: { showSubscribe: boolean; trialEnd?: string; push: { show: boolean; denied: boolean; enable: () => void; msg: string } }) {
  const [news, setNews] = useState(() => !newsSeen());
  const closeNews = () => { try { localStorage.setItem(NEWS_KEY, '1'); } catch {} setNews(false); };
  return <>
    {news && <div className="sub-notice" dir={uiDir()}>
      <span>{tr('🆕 جديد: تاب «تطوّر أكتر» في كل سيشن، وتقدر تسجّل ريكورد لإجابتك تحت كل سؤال في Practice.')}</span>
      <button className="btn btn-primary btn-sm" onClick={closeNews}>{tr('تمام')}</button>
    </div>}
    {showSubscribe && <div className="sub-banner" dir={uiDir()}>
      <div className="sub-banner-text"><span className="sub-banner-ic" aria-hidden="true">✨</span><div><strong>{trialEnd ? tr('انت في التجربة المجانية — المحتوى مفتوح، ملفات الـPDF للمشتركين بس') : tr('انت غير مشترك في الكورس')}</strong><small>{tr('لتفاصيل الاشتراك')}</small></div></div>
      <SubscribeButtons size="sm" />
    </div>}
    {push.show && <div className="sub-notice" dir={uiDir()}>
      <span>{tr('🔔 فعّل الإشعارات علشان نفكرك باللي فاتك: كلمات المراجعة، المهام، وانتهاء الاشتراك — حتى لو التطبيق مقفول')}</span>
      <button className="btn btn-primary btn-sm" onClick={push.enable}>{tr('فعّل الإشعارات')}</button>
      {push.msg && <small>{push.msg}</small>}
    </div>}
    {push.denied && <div className="sub-notice" dir={uiDir()}><span>{tr('🔕 الإشعارات مقفولة — فعّلها من إعدادات المتصفح عشان نفكرك بمهامك')}</span></div>}
  </>;
}
