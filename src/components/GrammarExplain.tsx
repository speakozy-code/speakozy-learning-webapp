import React from 'react';
import { Pin, Target, Lightbulb, TriangleAlert } from 'lucide-react';
import { biLines } from '../lib/biLines';

/**
 * Grammar explanation as separate boxes.
 * The text comes as one string: "📌 القاعدة: …\n🎯 بنستخدمها: …\n💡 خد بالك: …\n⚠️ غلطة شائعة: …"; each part may run over several lines.
 * Each part gets its own box (green rule, blue use, amber note, red slip). Text before the first mark becomes a plain box.
 * Inside a box every line is Arabic only or English only (see lib/biLines).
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

/** An explanation with one language per line. English lines sit on the left, Arabic lines on the right. */
export function BiText({ text }: { text: string }) {
  return <>{biLines(text).map((l, i) => (l.en
    ? <p key={i} dir="ltr" lang="en" className={`gx-en gx-line en${l.text.startsWith('✗') ? ' is-wrong' : l.text.startsWith('✓') ? ' is-right' : ''}`}>{l.text}</p>
    : <p key={i} dir="rtl" lang="ar" className="gx-ar">{l.text}</p>))}</>;
}

export function parseGrammarDetail(text: string): { kind: Kind; label: string; body: string }[] {
  const out: { kind: Kind; label: string; body: string }[] = [];
  for (const line of String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean)) {
    const mark = MARKS.find(([m]) => line.startsWith(m));
    if (mark) {
      const rest = line.slice(mark[0].length).trim();
      const m = rest.match(/^([^:：]{1,24})[:：]\s*([\s\S]*)$/);
      out.push(m ? { kind: mark[1], label: m[1].trim(), body: m[2].trim() } : { kind: mark[1], label: '', body: rest });
    } else if (out.length) out[out.length - 1].body += `\n${line}`;
    else out.push({ kind: 'plain', label: '', body: line });
  }
  return out;
}

export function GrammarExplain({ text, compact = false }: { text: string; compact?: boolean }) {
  const parts = parseGrammarDetail(text);
  if (!parts.length) return null;
  return <div className={`gx${compact ? ' gx-compact' : ''}`} dir="rtl">
    {parts.map((p, i) => <section key={i} className={`gx-box gx-${p.kind}`}>
      {(p.label || ICON[p.kind]) && <header className="gx-head">{ICON[p.kind]}<span>{p.label}</span></header>}
      <div className="gx-body"><BiText text={p.body} /></div>
    </section>)}
  </div>;
}

/** One coloured box with an icon-less header. Used by objectives and the pronunciation step. */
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
