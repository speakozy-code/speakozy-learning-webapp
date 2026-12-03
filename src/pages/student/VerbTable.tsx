import { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { VERB_TABLE, isRegularVerb, searchVerbs } from '../../lib/verbTable';
import { Empty } from '../../components/UI';
import { tr } from '../../lib/i18n';

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ }
}

type Kind = 'all' | 'irregular' | 'regular';

/** "جدول الأفعال": every verb with V1 · V2 · V3 · -ing, searchable in any column. */
export function VerbTablePanel() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const rows = useMemo(() => {
    const base = VERB_TABLE.filter((r) => kind === 'all' || (kind === 'regular') === isRegularVerb(r));
    return searchVerbs(base, q);
  }, [q, kind]);

  return <div className="stack">
    <div className="row" style={{ flexWrap: 'wrap', gap: '.5rem' }}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('دوّر في الجدول (أي شكل للفعل أو المعنى)')} style={{ flex: '1 1 240px' }} aria-label={tr('دوّر في الجدول (أي شكل للفعل أو المعنى)')} />
      <select style={{ width: 'auto' }} value={kind} onChange={(e) => setKind(e.target.value as Kind)} aria-label={tr('نوع الأفعال')}>
        <option value="all">{tr('كل الأفعال')}</option>
        <option value="irregular">{tr('الشاذة بس')}</option>
        <option value="regular">{tr('العادية بس')}</option>
      </select>
    </div>
    <p className="muted" style={{ margin: 0 }}>{rows.length} / {VERB_TABLE.length}</p>
    {!rows.length ? <Empty icon="🔍" title={tr('مفيش نتايج')} /> : <div className="verb-table-wrap" dir="ltr">
      <table className="verb-table" dir="ltr">
        <thead><tr>
          <th dir="ltr">V1</th><th dir="ltr">V2</th><th dir="ltr">V3</th><th dir="ltr">-ing</th><th dir="rtl" style={{ textAlign: "right" }}>{tr("المعنى")}</th><th dir="ltr">Example</th>
        </tr></thead>
        <tbody>
          {rows.map((r) => <tr key={r[0]}>
            <td className="v1" dir="ltr"><span className="verb-cell"><button type="button" className="icon-btn" aria-label={`${tr('استماع')} ${r[0]}`} onClick={() => speak(r[0])}><Volume2 size={14} /></button><span className="en">{r[0]}</span></span></td>
            <td dir="ltr"><span className="en">{r[1]}</span></td>
            <td dir="ltr"><span className="en">{r[2]}</span></td>
            <td dir="ltr"><span className="en">{r[3]}</span></td>
            <td dir="rtl" style={{ textAlign: 'right' }}>{r[4]}</td>
            <td dir="ltr"><span className="en ex">{r[5]}</span></td>
          </tr>)}
        </tbody>
      </table>
    </div>}
  </div>;
}
