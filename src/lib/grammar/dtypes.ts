/**
 * Four-part Egyptian-Arabic explanation: rule, when to use it, watch out, common slip.
 * "|" starts a new line. A line is either Arabic only or English only, never both (scripts/test-clear-arabic.mjs checks it).
 */
const lines = (t: string) => t.split('|').map((x) => x.trim()).join('\n');
export const D = (rule: string, use: string, note: string, wrong: string, right: string) =>
  `📌 القاعدة: ${lines(rule)}\n🎯 بنستخدمها: ${lines(use)}\n💡 خد بالك: ${lines(note)}\n⚠️ غلطة شائعة: ✗ ${lines(wrong)}\n✓ ${lines(right)}`;
