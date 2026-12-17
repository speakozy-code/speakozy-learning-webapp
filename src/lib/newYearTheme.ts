import { newYearThemeOn } from './offer.ts';

/**
 * New Year look: sets/clears <html data-ny>. All the colours live in CSS rules scoped to that attribute
 * (site/src/index.css and src/styles/14-new-year.css), so with the flag off — or after the offer ends —
 * nothing is left behind. Re-checked every minute and when the tab becomes visible again.
 */
export function applyNewYearTheme(): void {
  const on = newYearThemeOn();
  const el = document.documentElement;
  if (on) el.setAttribute('data-ny', '1'); else el.removeAttribute('data-ny');
}

export function startNewYearTheme(): void {
  applyNewYearTheme();
  setInterval(applyNewYearTheme, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) applyNewYearTheme(); });
}
