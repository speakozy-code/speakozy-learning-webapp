import React from 'react';
import { Pin, Target, Lightbulb, TriangleAlert } from 'lucide-react';

/**
 * Grammar explanation as separate boxes.
 * The text comes as one string: "📌 القاعدة: …\n🎯 بنستخدمها: …\n💡 خد بالك: …\n⚠️ غلطة شائعة: …".
 * Each part gets its own box (green rule, blue use, amber note, red slip). Any other line becomes its own plain box.
 * English runs inside Arabic text are isolated (<bdi dir="ltr">) so punctuation and word order stay correct.
 */
type Kind = 'rule' | 'use' | 'note' | 'slip' | 'plain';
const MARKS: [string, Kind][] = [['📌', 'rule'], ['🎯', 'use'], ['💡', 'note'], ['⚠️', 'slip'], ['⚠', 'slip']];
const ICON: Record<Kind, React.ReactNode> = {
  rule: <Pin size={15} aria-hidden="true" />,
  use: <Target size={15} aria-hidden="true" />,
  note: <Lightbulb size={15} aria-hidden="true" />,
  slip: <TriangleAlert size={15} aria-hidden="true" />,
  plain: null,
};

// an English run: starts and ends with a Latin letter/digit, may hold spaces and the usual sentence symbols, keeps its final . ? !
const EN_RUN = /\/[^\s\/\u0600-\u06FF]{1,8}\/|[A-Za-z0-9][A-Za-z0-9'’"“”\u2018\u2019 \/+\-–=,;:()…%$]*[A-Za-z0-9)"”’]?[.?!]*|[A-Za-z]/g;

export function MixedText({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let last = 0, k = 0;
  for (const m of text.matchAll(EN_RUN)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const run = m[0].replace(/\s+$/, '');
    if (run.length > 24) {
      // a whole English sentence (or two) goes on its own left-aligned line, one sentence per line
      run.split(/(?<=[.?!])\s+(?=[A-Z])/).forEach((sent) => out.push(<bdi key={k++} dir="ltr" className="gx-en gx-line">{sent}</bdi>));
    } else {
      out.push(<bdi key={k++} dir="ltr" className="gx-en">{run}</bdi>);
      if (/\s$/.test(m[0])) out.push(' ');
    }
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export function parseGrammarDetail(text: string): { kind: Kind; label: string; body: string }[] {
  return String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean).map((line) => {
    for (const [mark, kind] of MARKS) {
      if (line.startsWith(mark)) {
        const rest = line.slice(mark.length).trim();
        const m = rest.match(/^([^:：]{1,24})[:：]\s*([\s\S]*)$/);
        return m ? { kind, label: m[1].trim(), body: m[2].trim() } : { kind, label: '', body: rest };
      }
    }
    return { kind: 'plain' as Kind, label: '', body: line };
  });
}

export function GrammarExplain({ text, compact = false }: { text: string; compact?: boolean }) {
  const parts = parseGrammarDetail(text);
  if (!parts.length) return null;
  return <div className={`gx${compact ? ' gx-compact' : ''}`} dir="rtl">
    {parts.map((p, i) => <section key={i} className={`gx-box gx-${p.kind}`}>
      {(p.label || ICON[p.kind]) && <header className="gx-head">{ICON[p.kind]}<span>{p.label}</span></header>}
      <p className="gx-body"><MixedText text={p.body} /></p>
    </section>)}
  </div>;
}

/** Mixed text with every sentence on its own line (used where an Arabic explanation holds several sentences). */
export function Sentences({ text }: { text: string }) {
  const sents = String(text || '').split(/(?<=[.!؟?])\s+/).map((x) => x.trim()).filter(Boolean);
  return <>{sents.map((x, i) => <p key={i} className="gx-sent"><MixedText text={x} /></p>)}</>;
}

/** One coloured box with an icon-less header and Arabic/English-safe body. Used by objectives and the pronunciation lab. */
export function InfoBox({ kind = 'rule', label, icon, children, dir }: { kind?: Kind; label?: React.ReactNode; icon?: React.ReactNode; children: React.ReactNode; dir?: 'rtl' | 'ltr' }) {
  return <section className={`gx-box gx-${kind}`} dir={dir}>
    {(label || icon) && <header className="gx-head">{icon ?? ICON[kind]}<span>{label}</span></header>}
    <div className="gx-body">{children}</div>
  </section>;
}

/** The formula line: parts separated by "·" each get their own row. */
export function GrammarFormula({ rule }: { rule: string }) {
  const parts = String(rule || '').split(/\s*·\s*/).map((s) => s.trim()).filter(Boolean);
  return <div className="grammar-formula en" dir="ltr">
    {parts.map((p, i) => <div key={i} className="gf-row">{p}</div>)}
  </div>;
}
