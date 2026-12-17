/** Hand-written Arabic explanations for questions where the generic rule line is not enough. Key = exact question prompt. */
export const CUSTOM_WHY: Record<string, string> = {
  'Who ___ at the party? (Who was there?)':
    '💡 Who هنا هي الفاعل نفسه (السؤال عن الشخص اللي كان موجود)، فمش بنحط did ولا do. بنستخدم was علطول لأن who بتتعامل كمفرد: Who was there? / Who was at the party?\n⚠️ لو في فاعل تاني في الجملة (you) بيتغير الشكل: Who did you meet? (قابلت مين) — هنا did لأن الفاعل you.',
  'Who ___ you meet at the party?':
    '💡 هنا الفاعل you، و Who هي المفعول (اللي إنت قابلته). فبنستخدم did + فاعل + فعل أصلي: Who did you meet?\n⚠️ مش Who was you meet. وبعد did بنرجّع الفعل لأصله: meet مش met.',
};
