import { useEffect, useState } from 'react';

// First-time students must go through two pages before the rest of the site: «من نحن» then «اذاكر ازاي».
// Per user, per device (same approach as the welcome tour flag).
export const ONBOARDING_ROUTES = ['/trial', '/how-to-study'];
const EVT = 'speakozy:onboarded';
const key = (uid: string) => `speakozy:onboarded:${uid}`;
const memory = new Set<string>(); // when storage is blocked the intro still shows only once per page load

export const isOnboarded = (uid: string) => {
  if (memory.has(uid)) return true;
  try { return localStorage.getItem(key(uid)) === '1'; } catch { return false; }
};
export const markOnboarded = (uid: string) => {
  memory.add(uid);
  try { localStorage.setItem(key(uid), '1'); } catch { /* keep the in-memory flag */ }
  window.dispatchEvent(new Event(EVT));
};

/** True while this signed-in student still has to finish the two intro pages. Admins are never held. */
export function useOnboardingPending(user: { id: string; role: string } | null): boolean {
  const [, bump] = useState(0);
  useEffect(() => {
    const h = () => bump((n) => n + 1);
    window.addEventListener(EVT, h);
    return () => window.removeEventListener(EVT, h);
  }, []);
  return !!user && user.role !== 'admin' && !isOnboarded(user.id);
}
