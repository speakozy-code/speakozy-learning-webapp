import {
  Home, Map, User,
  LayoutDashboard, BookLock, Users, Layers, FileText, PenLine, Inbox, Award, Settings,
  Headphones, Mic2, BellRing,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { tr } from '../../lib/i18n';

export interface NavItem { path: string; label: string; ic: LucideIcon }

export const WA_LINK = 'https://wa.me/201091060951?text=%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%A7%D9%84%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D9%83%20%D9%81%D9%8A%20%D9%83%D9%88%D8%B1%D8%B3%20%D8%B3%D8%A8%D9%8A%D9%83%D9%88%D8%B2%D9%8A';

export const adminNav: NavItem[] = [
  { path: '/admin', label: 'نظرة عامة', ic: LayoutDashboard },
  { path: '/admin/students', label: 'الطلاب', ic: Users },
  { path: '/admin/curriculum', label: 'المستويات والجلسات', ic: Layers },
  { path: '/admin/content', label: 'المحتوى', ic: FileText },
  { path: '/admin/lesson', label: 'تعديل السيشنات', ic: PenLine },
  { path: '/admin/reviews', label: 'تسجيلات الكلام', ic: Inbox },
  { path: '/admin/operations', label: 'التاسكات والإشعارات', ic: BellRing },
  { path: '/admin/listen', label: 'كليبات الشادوينج', ic: Headphones },
  { path: '/admin/pdfs', label: 'ملفات PDF', ic: FileText },
  { path: '/admin/lessons', label: 'ملف الدروس', ic: BookLock },
  { path: '/admin/certificates', label: 'الشهادات', ic: Award },
  { path: '/admin/settings', label: 'الإعدادات', ic: Settings },
];

export interface StudentTab extends NavItem { also: string[] }
/** The student app has four tabs only; every other page lives inside one of them. */
export const studentTabs: StudentTab[] = [
  { path: '/', label: 'الرئيسية', ic: Home, also: [] },
  { path: '/roadmap', label: 'كورساتي', ic: Map, also: ['/materials', '/level', '/session', '/quiz', '/exam'] },
  { path: '/train', label: 'تدرّب', ic: Mic2, also: ['/shadowing', '/listen', '/reading', '/writing', '/words', '/tasks', '/yalla-netkellem', '/dictionary', '/play', '/resources'] },
  { path: '/profile', label: 'حسابي', ic: User, also: ['/leaderboard', '/notifications', '/trial', '/how-to-study', '/testimonials'] },
];
export const isTabActive = (current: string, t: StudentTab) => isActivePath(current || '/', t.path) || t.also.some((p) => current.startsWith(p));

const SHORT_LABELS: Record<string, string> = {
  'المستويات والجلسات': 'المستويات', 'استوديو الجرامر': 'الجرامر', 'تعديل السيشنات': 'السيشنات',
  'تسجيلات الكلام': 'التسجيلات', 'التاسكات والإشعارات': 'التاسكات',
};
export const shortLabel = (label: string) => tr(SHORT_LABELS[label] || label.split(' ')[0]);

export const isActivePath = (current: string, path: string) => (path === '/' ? current === '/' : current.startsWith(path));
