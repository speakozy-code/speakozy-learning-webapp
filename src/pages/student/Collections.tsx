import { useEffect, useMemo, useState } from 'react';
import { BiText } from '../../components/GrammarExplain';
import { Volume2, Lock, ChevronLeft, Plus, Check } from 'lucide-react';
import { Card, Button, Badge, Empty } from '../../components/UI';
import { askSubscribe } from '../../components/Upsell';
import { COLLECTIONS, FREE_COLLECTION_ITEMS, type CollectionItem } from '../../lib/collections';
import { loadCollection } from '../../lib/loadLessons';
import { tr, uiDir } from '../../lib/i18n';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

function speak(text: string) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ }
}

/** The "المجموعات" tab of the dictionary: ready-made lists to study and save. */
export function CollectionsPanel({ subscribed, isSaved, onSave, onYouGlish }: {
  subscribed: boolean;
  /** opens the YouGlish player inside the page for this word or phrase */
  onYouGlish: (term: string) => void;
  isSaved: (word: string) => boolean;
  onSave: (item: { word: string; meaning: string; example: string }) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [items, setItems] = useState<CollectionItem[] | null>(null);
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');
  const info = COLLECTIONS.find((c) => c.id === openId);

  useEffect(() => {
    if (!openId) return;
    let alive = true;
    setItems(null); setQ(''); setLevel('');
    loadCollection(openId, subscribed).then((list) => { if (alive) setItems(list); }).catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, [openId]);

  const shown = useMemo(() => {
    if (!items) return [];
    const term = q.trim().toLowerCase();
    return items.map((item, index) => ({ item, index })).filter(({ item }) =>
      (!level || item[3] === level)
      && (!term || `${item[0]} ${item[1]} ${item[2]} ${item[4] ?? ''}`.toLowerCase().includes(term)));
  }, [items, q, level]);

  if (!info) {
    return <div className="collections-grid">
      {COLLECTIONS.map((c) => <button key={c.id} type="button" className="collection-card" onClick={() => setOpenId(c.id)}>
        <strong>{tr(c.title)}</strong>
        <span className="muted">{tr(c.hint)}</span>
        <ChevronLeft size={18} className="collection-card__go" aria-hidden="true" />
      </button>)}
    </div>;
  }

  return <div className="stack">
    <div className="row between" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
      <div><button type="button" className="icon-btn" onClick={() => setOpenId(null)}>{tr('← كل المجموعات')}</button>
        <h2 style={{ margin: '.3rem 0 0' }}>{tr(info.title)}</h2>
        <p className="muted" style={{ margin: 0 }}>{tr(info.hint)}{items ? ` · ${items.length}` : ''}</p></div>
    </div>
    <div className="row" style={{ flexWrap: 'wrap', gap: '.5rem' }}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('دوّر جوه المجموعة')} style={{ flex: '1 1 220px' }} />
      <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label={tr('المستوى')}>
        <option value="">{tr('كل المستويات')}</option>
        {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
    </div>
    {!items ? <p className="muted">{tr('بيحمّل...')}</p> : !shown.length ? <Empty icon="🔍" title={tr('مفيش نتايج')} /> : <div className="collection-list">
      {shown.map(({ item, index }) => {
        const [term, arabic, example, lv, extra] = item;
        const locked = !subscribed && index >= FREE_COLLECTION_ITEMS;
        if (locked) return <div key={index} className="collection-item collection-item--locked">
          <button type="button" className="collection-item__lockbtn" onClick={() => askSubscribe()}><Lock size={16} aria-hidden="true" /><span className="en" dir="ltr">{term}</span></button>
          <button type="button" className="yg-btn en" onClick={() => onYouGlish(term.split(' / ')[0])}>YouGlish</button>
        </div>;
        const saved = isSaved(term);
        return <Card key={index} className="collection-item">
          <div className="row between" style={{ alignItems: 'flex-start', gap: '.6rem' }}>
            <div style={{ minWidth: 0 }}>
              <div className="row" style={{ flexWrap: 'wrap', gap: '.4rem' }}>
                <strong className="en collection-item__term" dir="ltr">{term}</strong>
                {lv && <Badge tone="blue">{lv}</Badge>}
              </div>
              {extra && <div className="collection-item__extra" dir="ltr">{info.extraLabel ? <span className="muted" dir={uiDir()} style={{ marginInline: '.35rem' }}>{tr(info.extraLabel)}:</span> : null}<span className="en">{extra}</span></div>}
            </div>
            <div className="row" style={{ gap: '.3rem', flex: '0 1 auto', flexWrap: 'wrap' }}>
              {term.includes(' / ') ? term.split(' / ').map((word) => <span key={word} className="collection-item__pairbtns">
                <button type="button" className="icon-btn" aria-label={`${tr('استماع')} ${word}`} onClick={() => speak(word)}><Volume2 size={16} /> <span className="en" dir="ltr">{word}</span></button>
                <button type="button" className="yg-btn en" onClick={() => onYouGlish(word)}>YouGlish</button>
              </span>) : <>
                <button type="button" className="icon-btn" aria-label={tr('استماع')} onClick={() => speak(example || term)}><Volume2 size={18} /></button>
                <button type="button" className="yg-btn en" onClick={() => onYouGlish(term)}>YouGlish</button>
              </>}
              <Button size="sm" variant={saved ? 'ghost' : 'primary'} onClick={() => onSave({ word: term, meaning: arabic, example })}>{saved ? <><Check size={14} /> {tr('محفوظة')}</> : <><Plus size={14} /> {tr('احفظها')}</>}</Button>
            </div>
          </div>
          <div className="collection-item__ar"><BiText text={arabic} /></div>
          {example && <p dir="ltr" className="en collection-item__ex">{example}</p>}
        </Card>;
      })}
    </div>}
  </div>;
}
