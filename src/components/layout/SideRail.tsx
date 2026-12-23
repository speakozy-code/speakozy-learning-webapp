import { studentTabs, isTabActive } from './nav';
import { siteUrl } from '../../lib/subscription';
import { tr } from '../../lib/i18n';

/** Student navigation on tablets and laptops (phones use the bottom bar). */
export function SideRail({ current }: { current: string }) {
  return <nav className="rail" aria-label={tr('التنقل الرئيسي')}>
    <a className="rail-brand" href={siteUrl('/')} title={tr('موقع Speakozy')}><img src="./icons/icon-192.png" alt="Speakozy" /></a>
    {studentTabs.map((t) => { const Icon = t.ic; const on = isTabActive(current, t); return <a key={t.path} href={'#' + t.path} className={on ? 'active' : ''} aria-current={on ? 'page' : undefined}><Icon size={24} /><span>{tr(t.label)}</span></a>; })}
  </nav>;
}
