import { Menu } from 'lucide-react';
import { NavItem, studentTabs, isTabActive, isActivePath, shortLabel } from './nav';
import { tr } from '../../lib/i18n';

/** Bottom bar on phones: four tabs for students, the first admin links plus "more" for staff. */
export function MobileNav({ nav, current, onMore, admin }: { nav: NavItem[]; current: string; onMore: () => void; admin?: boolean }) {
  if (!admin) return <nav className="mobile-nav is-tabs" aria-label={tr('التنقل الرئيسي')}>
    {studentTabs.map((t) => { const Icon = t.ic; const on = isTabActive(current, t); return <a key={t.path} href={'#' + t.path} className={on ? 'active' : ''} aria-current={on ? 'page' : undefined}><Icon size={24} /><span>{tr(t.label)}</span></a>; })}
  </nav>;
  return <nav className="mobile-nav">
    {nav.slice(0, 5).map((n) => { const Icon = n.ic; return <a key={n.path} href={'#' + n.path} className={isActivePath(current, n.path) ? 'active' : ''}>
      <Icon size={18} /><span>{shortLabel(n.label)}</span>
    </a>; })}
    <button onClick={onMore}><Menu size={18} /><span>{tr('المزيد')}</span></button>
  </nav>;
}
