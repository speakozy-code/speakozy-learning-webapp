/**
 * Single source for everything the visitor sees about the offer: prices, dates, group size, levels.
 * The marketing site (site/src) and the student app (src) both import from here — never write these numbers by hand.
 */
export const OFFER_PRICE = 750;
export const LIST_PRICE = 1500;
/** Calculated from the two prices above (50). */
export const DISCOUNT_PERCENT = Math.round((1 - OFFER_PRICE / LIST_PRICE) * 100);
/** The offer ends at midnight at the end of 31 December (Cairo time) — "until New Year's Eve". */
export const OFFER_ENDS_AT = '2027-01-01T00:00:00+02:00';
export const REPLY_WINDOW_HOURS = 24;
/** Levels shown to visitors (site, pricing, VIP). */
export const LEVELS_COUNT = 12;
/** Free trial for NEW student accounts: full content of their level, no PDFs. */
export const TRIAL_DAYS = 5;
/** Only accounts created at or after this moment get a trial (older accounts keep today's behaviour). */
export const TRIAL_FROM = '2026-12-17T00:00:00+02:00';
/** Students who have studied with Speakozy (shown on the home page stats). */
export const STUDENTS_COUNT = 1700;
export const WEEKS = 4;
export const SESSIONS = 8;
export const SESSION_HOURS = 2;
export const GROUP_MIN = 4;
export const GROUP_MAX = 6;
/** Turns the New Year look on/off (it also switches itself off when the offer ends). */
export const NEW_YEAR_THEME = true;

/** VIP Mentorship prices (unchanged by the New Year offer). */
export const VIP_STANDARD_PRICE = 2499;
export const VIP_STANDARD_LIST_PRICE = 3500;
export const VIP_PREMIUM_PRICE = 3329;
export const VIP_PREMIUM_LIST_PRICE = 4000;

export const OFFER_ENDS_MS = Date.parse(OFFER_ENDS_AT);
export const offerActive = (now: number = Date.now()) => now < OFFER_ENDS_MS;
export const newYearThemeOn = (now: number = Date.now()) => NEW_YEAR_THEME && offerActive(now);
/** What a new student pays right now: the offer price while it runs, the list price after. */
export const currentPrice = (now: number = Date.now()) => (offerActive(now) ? OFFER_PRICE : LIST_PRICE);

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** 1500 → ١٬٥٠٠ (Arabic digits, as the site writes numbers). */
export const arNum = (n: number | string): string =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '٬').replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
/** 1500 → 1,500 (Western digits, for the app and wa.me messages). */
export const enNum = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** "٣١ ديسمبر" — the last day the offer is valid. */
export const offerLastDayLabel = (): string =>
  new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(new Date(OFFER_ENDS_MS - 1));
