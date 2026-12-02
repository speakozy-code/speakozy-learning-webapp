/**
 * Study collections shown in the dictionary ("المجموعات").
 * Each collection's items live in their own file and load only when a student opens it.
 * Item tuple: [term, Egyptian-Arabic meaning, English example, level, extra]
 *  - extra: verb forms, the correct form of a mistake, the American word, or a short tip.
 */
export type CollectionItem = [term: string, arabic: string, example: string, level: string, extra?: string];

export interface CollectionInfo {
  id: string;
  title: string;
  hint: string;
  /** label for the "extra" column, when the collection uses it */
  extraLabel?: string;
}

/** Titles and hints are passed through tr() where they are shown. */
export const COLLECTIONS: CollectionInfo[] = [
  { id: 'conversation', title: 'عبارات المحادثة الجاهزة', hint: 'تبدأ بيها كلام، تعترض بأدب، تطلب، وتكسب وقت' },
  { id: 'mistakes', title: 'أخطاء شائعة', hint: 'الغلط اللي بنقوله وصحّته', extraLabel: 'الصح' },
  { id: 'phrasal', title: 'Phrasal Verbs', hint: 'أفعال + حرف بتغيّر المعنى' },
  { id: 'idioms', title: 'Idioms', hint: 'تعبيرات معناها مش حرفي' },
  { id: 'slang', title: 'أهم السلانج', hint: 'كلام الشارع والسوشيال' },
  { id: 'american', title: 'تعبيرات من الثقافة الأمريكية', hint: 'هتسمعها في الأفلام والمسلسلات' },
  { id: 'business', title: 'Business English', hint: 'إيميلات، اجتماعات، إنترفيو، وشغل' },
  { id: 'verbs', title: 'الأفعال الشاذة وتصريفها', hint: 'المصدر · الماضي · التصريف التالت', extraLabel: 'التصريف' },
  { id: 'extreme', title: 'Extreme Adjectives', hint: 'بدل very + صفة', extraLabel: 'بدل' },
  { id: 'confusing', title: 'كلمات بتتلخبط', hint: 'make/do، say/tell وأخواتهم' },
  { id: 'prepositions', title: 'حروف الجر مع الأفعال والصفات', hint: 'interested in، good at، depend on' },
  { id: 'collocations', title: 'Collocations', hint: 'كلمات بتيجي مع بعض دايمًا' },
  { id: 'connectors', title: 'أدوات الربط', hint: 'علشان كلامك يبقى متصل' },
  { id: 'pronunciation', title: 'فرّق في النطق', hint: 'كلمات صوتها قريب من بعض: ship/sheep، p/b، v/f', extraLabel: 'مش كده' },
  { id: 'brAm', title: 'British vs American', hint: 'نفس الحاجة بكلمتين', extraLabel: 'American' },
];

const loaders = import.meta.glob<{ default: CollectionItem[] }>('./data/*.ts');

export async function loadCollection(id: string): Promise<CollectionItem[]> {
  const load = loaders[`./data/${id}.ts`];
  if (!load) return [];
  return (await load()).default;
}

/** Number of free items a non-subscribed student can open in each collection. */
export const FREE_COLLECTION_ITEMS = 20;
