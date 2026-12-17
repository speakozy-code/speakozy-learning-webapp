import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Card, Badge, Button } from '../../components/UI';
import { tr } from '../../lib/i18n';
import type { MoreContent } from '../../lib/content/more';

function Reading({ r }: { r: NonNullable<MoreContent['reading']> }) {
  const re = new RegExp(`(${r.highlight.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return <Card><div className="stack" dir="ltr">
    <b>{r.title}</b>
    <p style={{ lineHeight: 1.9, margin: 0 }}>{r.text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</p>
  </div></Card>;
}

/** Optional extra practice for one session: more words, a self-check, a short reading and outside links (YouTube/BBC open in a new tab). */
export function MoreTab({ more }: { more: MoreContent }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const right = more.questions.filter((q, i) => picked[i] === q.answer).length;
  return <div className="stack">
    <Card><div className="stack">
      <b>{tr('كلمات زيادة')}</b>
      <div className="grid g2">{more.words.map((w) => <div key={w.word} className="stack" style={{ gap: '.15rem' }}>
        <b dir="ltr" className="en">{w.word}</b><span dir="rtl">{w.ar}</span><span className="muted en" dir="ltr">{w.example}</span>
      </div>)}</div>
    </div></Card>
    {more.reading && <Reading r={more.reading} />}
    <Card><div className="stack">
      <div className="row between"><b>{tr('تمارين زيادة')}</b><Badge>{Object.keys(picked).length ? `${right} / ${more.questions.length}` : tr('تدريب حر — من غير نقط')}</Badge></div>
      {more.questions.map((q, i) => <div key={i} className="stack" dir="ltr" style={{ gap: '.35rem' }}>
        <b>{i + 1}. {q.q}</b>
        <div className="row" style={{ gap: '.4rem', flexWrap: 'wrap' }}>{q.options.map((o, j) => {
          const chosen = picked[i] !== undefined; const isRight = j === q.answer; const isPick = picked[i] === j;
          return <Button key={j} size="sm" variant={chosen && (isRight || isPick) ? 'primary' : 'ghost'} onClick={() => !chosen && setPicked({ ...picked, [i]: j })}
            style={chosen && isPick && !isRight ? { background: '#fee2e2', color: '#991b1b' } : undefined}>{o}{chosen && isRight ? ' ✓' : ''}</Button>;
        })}</div>
      </div>)}
      {Object.keys(picked).length > 0 && <Button size="sm" variant="ghost" onClick={() => setPicked({})}>{tr('ابدأ من الأول')}</Button>}
    </div></Card>
    <Card><div className="stack">
      <b>{tr('مصادر')}</b>
      {more.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="row between" style={{ gap: '.75rem', textDecoration: 'none', color: 'inherit' }}>
        <span className="stack" style={{ gap: 0 }}><b dir="auto">{l.title}</b><span className="muted" dir="rtl">{l.note}</span></span><ExternalLink size={16} />
      </a>)}
    </div></Card>
  </div>;
}
