import { REPLY_WINDOW_HOURS, arNum } from "../../../src/lib/offer";

export type Faq = { q: string; a: string; /** TODO_OWNER: the owner still has to give the final text for this answer */ todoOwner?: boolean };

/** The only place the FAQ answers are written. The home page section and /faq both read from here. */
export const FAQS: Faq[] = [
  { q: "إزاي أدفع؟", a: `بعد ما تبعت الفورم بيوصلك على واتساب لينك الدفع خلال ${arNum(REPLY_WINDOW_HOURS)} ساعة، وتدفع بالطريقة اللي تريحك.` },
  { q: "لو حبيت ألغي، هل أسترجع فلوسي؟", a: "كلّمنا على واتساب قبل ما تدفع وهنوضّحلك شروط الاسترجاع.", todoOwner: true },
  { q: "لو غبت عن سيشن؟", a: "كلّمنا على واتساب قبل الميعاد وهنقولك المتاح حسب سياسة الغياب.", todoOwner: true },
  { q: "لو المستوى طلع مش مناسب ليّ؟", a: "كلّمنا على واتساب وهنشوف معاك تحويلك لمستوى تاني.", todoOwner: true },
  { q: "المواعيد إمتى وبتتحدد إزاي؟", a: "المواعيد بتتأكد معاك على واتساب قبل أول سيشن.", todoOwner: true },
  { q: "السن الأدنى كام؟", a: "كلّمنا على واتساب وقولنا سنّك وهنقولك المتاح.", todoOwner: true },
  { q: "محتاج أدوات إيه؟", a: "موبايل أو لابتوب وإنترنت. مفيش برامج بتشتريها." },
  { q: "بعد ما أدفع هيحصل إيه؟", a: "بنجهزلك حسابك على التطبيق، وبنأكد معاك ميعاد أول سيشن على واتساب. حسابك بيفتح الشادوينج والتاسكات والماتيريال." },
];
