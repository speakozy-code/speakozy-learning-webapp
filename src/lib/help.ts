// Intro tour events and the FAQ shown under "أذاكر إزاي".
// "جولة تعريفية": replays the intro tour of the page the student is on (falls back to "أذاكر إزاي" when the page has none).
const TOUR_EVT = 'speakozy:tour';
export const startTour = () => {
  const detail = { handled: false };
  window.dispatchEvent(new CustomEvent(TOUR_EVT, { detail }));
  if (!detail.handled) window.location.hash = '#/how-to-study';
};
// The intro tour opens by itself the first time a student opens the app on a device, then only from the account menu.
const seenKey = (uid: string) => `speakozy:tour-2026-12:${uid}`;
export const markTourSeen = (uid: string) => { try { localStorage.setItem(seenKey(uid), '1'); } catch {} };
export const tourSeen = (uid: string) => { try { return localStorage.getItem(seenKey(uid)) === '1'; } catch { return true; } };
export const onStartTour = (fn: () => void) => {
  const h = (e: Event) => { ((e as CustomEvent).detail as { handled: boolean }).handled = true; fn(); };
  window.addEventListener(TOUR_EVT, h);
  return () => window.removeEventListener(TOUR_EVT, h);
};

export const FAQ: { q: string; a: string }[] = [
  { q: 'إزاي أبدأ مذاكرة سيشن؟', a: 'من «كورساتي» اختار سيشن مفتوح وادخله، ودوس «التالي» وامشي على الخطوات بالترتيب.' },
  { q: 'النقط بتتحسب إزاي؟', a: 'النقط بتتحسب لوحدها من كويزات الكلمات والجرامر والنطق والسيشن على قد درجتك. مفيش نقط على مجرد الضغط.' },
  { q: 'إزاي أبعت إجابتي للمدرّس؟', a: 'سجّل إجابتك بصوتك تحت أي سؤال في تمارين الكلام وهتتحفظ في حسابك. التاسكات اليومية بس هي اللي بتتبعت على واتساب Speakozy.' },
  { q: 'إزاي أسمع نطق الكلمة؟', a: 'في خطوة الكلمات دوس على زرار السماعة أو على لهجة US وUK وغيرها وهتسمعها من متحدثين أصليين جوه الصفحة.' },
  { q: 'ازاي أراجع الكلمات اللي حفظتها؟', a: 'الكلمات اللي بتحفظها بالنجمة بتروح لصفحة «الكلمات» وبتتراجع بنظام المراجعة المتباعدة.' },
  { q: 'السيشن مقفول، أعمل إيه؟', a: 'السيشن بيتفتح لما تخلّص كلمات وجرامر وكويزات اللي قبله، ولازم يكون من مستواك. لو محتاج مساعدة كلمنا على واتساب.' },
  { q: 'إزاي أغيّر اللغة أو الثيم؟', a: 'من تاب «حسابي»: اختار فاتح أو داكن، وعربي أو English.' },
  { q: 'إزاي أثبّت الموقع كتطبيق؟', a: 'من قايمة الحساب اختار «تثبيت التطبيق على الموبايل». على الآيفون: زرار المشاركة في Safari ثم «إضافة إلى الشاشة الرئيسية».' },
];
