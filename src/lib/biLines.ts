/** Arabic and English never share a line: every line of an explanation is Arabic only (right to left) or English only (left to right). */
export interface BiLine { text: string; en: boolean }
const AR = /[\u0600-\u06FF]/;
const EN = /[A-Za-z\u00C0-\u02AF\u1D00-\u1DBF]/;
export const isMixed = (t: string) => AR.test(t) && EN.test(t);

const trim = (t: string) => t.replace(/^[\s=:،؛,;.()\[\]«»"“”\/–—+-]+/, '').replace(/[\s=:،؛,;(\[«"“\/–—+-]+$/, '').replace(/^([^()]*)\)$/, '$1').trim();
/** A line somebody typed with both languages in it is split where the language changes ("make = تصنع، do = تأدي" → four lines). */
function split(line: string): BiLine[] {
  const out: BiLine[] = [];
  let cur = '', en: boolean | null = null;
  for (const word of line.split(/(\s+|[=،؛()])/)) {
    const lang = AR.test(word) ? false : EN.test(word) ? true : null;
    if (lang !== null && en !== null && lang !== en) { out.push({ text: cur, en }); cur = ''; }
    if (lang !== null) en = lang;
    cur += word;
  }
  if (cur) out.push({ text: cur, en: en ?? false });
  return out.map((l) => ({ ...l, text: trim(l.text) })).filter((l) => l.text);
}
export function biLines(text: string): BiLine[] {
  return String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean)
    .flatMap((l) => (isMixed(l) ? split(l) : [{ text: l, en: EN.test(l) || (!AR.test(l) && /[↘↗]/.test(l)) }]));
}
