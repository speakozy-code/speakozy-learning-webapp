import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Mic, Square, Copy, Check, Volume2, Play } from 'lucide-react';
import { Card, Badge, Button } from '../../components/UI';
import { tr } from '../../lib/i18n';
import type { MoreContent, MoreQuestion } from '../../lib/content/more';
import { saveRecording, listMyRecordings, recordingUrl, deleteRecording, type Recording } from '../../lib/recordings';

const speak = (t: string) => { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} };

function Reading({ r }: { r: MoreContent['reading'] }) {
  const re = new RegExp(`(${r.highlight.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return <div className="stack" dir="ltr">
    <h3 style={{ margin: 0 }}>{r.title}</h3>
    <p className="en" style={{ lineHeight: 2, margin: 0, fontSize: '1.02rem' }}>{r.text.split(re).map((part, i) => (i % 2 ? <mark key={i} style={{ background: '#fde68a', borderRadius: 4, padding: '0 .2rem' }}>{part}</mark> : part))}</p>
    <div><Button size="sm" variant="ghost" onClick={() => speak(r.text)}><Volume2 size={14} /> {tr('اسمع الفقرة')}</Button></div>
  </div>;
}

function Mcq({ title, list, hint }: { title: string; list: MoreQuestion[]; hint?: string }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const n = Object.keys(picked).length;
  const right = list.filter((q, i) => picked[i] === q.answer).length;
  return <Card><div className="stack">
    <div className="row between"><div><b>{title}</b>{hint && <div className="muted" style={{ fontSize: '.85rem' }}>{hint}</div>}</div><Badge tone={n === list.length && right === list.length ? 'green' : ''}>{n ? `${right} / ${list.length}` : `${list.length}`}</Badge></div>
    {list.map((q, i) => <div key={i} className="stack" dir="ltr" style={{ gap: '.4rem' }}>
      <b className="en">{i + 1}. {q.q}</b>
      <div className="row" style={{ gap: '.4rem', flexWrap: 'wrap' }}>{q.options.map((o, j) => {
        const chosen = picked[i] !== undefined; const isRight = j === q.answer; const isPick = picked[i] === j;
        const style = chosen ? (isRight ? { background: '#dcfce7', borderColor: '#16a34a', color: '#166534' } : isPick ? { background: '#fee2e2', borderColor: '#dc2626', color: '#991b1b' } : { opacity: .6 }) : undefined;
        return <button key={j} type="button" className="btn btn-ghost btn-sm" style={style} onClick={() => !chosen && setPicked({ ...picked, [i]: j })}>{o}{chosen && isRight ? ' ✓' : ''}</button>;
      })}</div>
    </div>)}
    {n > 0 && <div><Button size="sm" variant="ghost" onClick={() => setPicked({})}>{tr('ابدأ من الأول')}</Button></div>}
  </div></Card>;
}

function SavedClip({ r, onDelete }: { r: Recording; onDelete: (r: Recording) => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => { let on = true; recordingUrl(r.path).then((u) => on && setUrl(u)); return () => { on = false; }; }, [r.path]);
  return <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
    {url ? <audio controls src={url} style={{ flex: 1, minWidth: 180 }} /> : <small className="muted">…</small>}
    <small className="muted">{new Date(r.created_at).toLocaleDateString()}</small>
    <Button size="sm" variant="ghost" onClick={() => onDelete(r)}>{tr('مسح')}</Button>
  </div>;
}

function SpeakPrompt({ q, n, sessionId, saved, onSaved, onDeleted }: { q: string; n: number; sessionId: string; saved: Recording[]; onSaved: (r: Recording) => void; onDeleted: (r: Recording) => void }) {
  const [rec, setRec] = useState(false); const [status, setStatus] = useState<'' | 'saving' | 'saved' | 'local'>(''); const [url, setUrl] = useState(''); const [copied, setCopied] = useState(false); const [err, setErr] = useState('');
  const mr = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]); const t0 = useRef(0);
  async function start() {
    setErr(''); setStatus(''); setUrl('');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const m = new MediaRecorder(s); chunks.current = [];
      m.ondataavailable = (e) => chunks.current.push(e.data);
      m.onstop = async () => {
        s.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: m.mimeType || 'audio/webm' });
        setUrl(URL.createObjectURL(blob)); setStatus('saving');
        try { onSaved(await saveRecording(sessionId, n - 1, q, blob, (Date.now() - t0.current) / 1000)); setStatus('saved'); }
        catch (e: any) { setStatus('local'); setErr(e?.message === 'not-signed-in' ? tr('سجّل دخولك عشان التسجيل يتحفظ.') : tr('مقدرناش نحفظ التسجيل. جرّب تاني.')); }
      };
      t0.current = Date.now(); m.start(); mr.current = m; setRec(true);
    } catch { setErr(tr('مش قادر أفتح المايك. اسمح للموقع بالمايك أو جاوب مع الذكاء الاصطناعي.')); }
  }
  function stop() { try { mr.current?.stop(); } catch {} setRec(false); }
  async function copy() {
    const p = `Act as my friendly English teacher (level A2). Ask me this question and wait for my answer:\n"${q}"\nThen correct my mistakes, explain them simply, and give me a better version of my answer.`;
    try { await navigator.clipboard.writeText(p); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }
  return <div className="stack" style={{ gap: '.5rem', padding: '.75rem', border: '1px solid var(--border, #e5e7eb)', borderRadius: 12 }}>
    <b className="en" dir="ltr">{n}. {q}</b>
    <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
      {!rec ? <Button size="sm" onClick={start} disabled={status === 'saving'}><Mic size={14} /> {tr('سجّل إجابتك')}</Button> : <Button size="sm" variant="danger" onClick={stop}><Square size={14} /> {tr('وقّف التسجيل')}</Button>}
      <Button size="sm" variant="ghost" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />} {tr('انسخ السؤال للذكاء الاصطناعي')}</Button>
    </div>
    {url && <audio controls src={url} style={{ width: '100%' }} />}
    {status === 'saving' && <small className="muted">{tr('جاري الحفظ…')}</small>}
    {status === 'saved' && <small style={{ color: '#15803d' }}>{tr('اتحفظ في حسابك. تقدر تسمعه تاني وتشوف تقدمك.')}</small>}
    {err && <small style={{ color: '#b91c1c' }}>{err}</small>}
    {saved.length > 0 && <div className="stack" style={{ gap: '.4rem' }}><small className="muted">{tr('تسجيلاتك المحفوظة')}</small>{saved.map((r) => <SavedClip key={r.id} r={r} onDelete={onDeleted} />)}</div>}
  </div>;
}

/** Optional extra practice for one session (words as cards, a paragraph, questions, speaking and YouTube links). Never counts for points. */
export function MoreTab({ more, sessionId, onYouglish }: { more: MoreContent; sessionId: string; onYouglish?: (w: string) => void }) {
  const [saved, setSaved] = useState<Recording[]>([]);
  useEffect(() => { let on = true; listMyRecordings(sessionId).then((l) => on && setSaved(l)); return () => { on = false; }; }, [sessionId]);
  const remove = async (r: Recording) => { await deleteRecording(r); setSaved((l) => l.filter((x) => x.id !== r.id)); };
  return <div className="stack">
    <div className="note" dir={undefined}>{tr('ده تدريب إضافي اختياري. مفيهوش نقط ومش بيأثر على تقدمك في الكورس.')}</div>

    <div><h3 style={{ margin: '0 0 .5rem' }}>{tr('كلمات زيادة')}</h3>
      <div className="vocab-grid">{more.words.map((w, n) => <article key={w.word} dir="ltr" className="vocab-card ltr-scope">
        <div className="vocab-top">
          <span className="vocab-index">{String(n + 1).padStart(2, '0')}</span>
          <Badge tone="blue">{w.type}</Badge>
          <span className="vocab-tools">
            {onYouglish && <button className="icon-btn play-btn" title={tr('اسمع الكلمة دي في كلام حقيقي')} onClick={() => onYouglish(w.word)}><Play size={16} /></button>}
            <button className="icon-btn" title={tr('شغّل النطق الأصلي')} onClick={() => speak(w.word)}><Volume2 size={16} /></button>
          </span>
        </div>
        <div className="vocab-word en" dir="ltr">{w.word}</div>
        <div className="vocab-meaning" dir="rtl">{w.ar}</div>
        <div className="vocab-def en" dir="ltr">{w.def}</div>
        <div className="vocab-example en" dir="ltr">“{w.example}”</div>
      </article>)}</div>
    </div>

    <Card><div className="stack">
      <b>{tr('فقرة فيها كل الكلمات دي')}</b>
      <Reading r={more.reading} />
    </div></Card>
    <Mcq title={tr('أسئلة على الفقرة')} list={more.reading.questions} hint={tr('جاوب من الفقرة فوق.')} />
    <Mcq title={tr('أسئلة على الدرس')} list={more.questions} hint={tr('كلمات وجرامر الجلسة.')} />

    <Card><div className="stack">
      <div><b>{tr('اتكلم')}</b><div className="muted" style={{ fontSize: '.85rem' }}>{tr('جاوب بصوتك: سجّل نفسك واسمع الإجابة، أو انسخ السؤال وجاوب مع أي ذكاء اصطناعي يصحّح لك.')}</div></div>
      {more.speaking.map((q, i) => <SpeakPrompt key={i} q={q} n={i + 1} sessionId={sessionId} saved={saved.filter((r) => r.question_index === i)} onSaved={(r) => setSaved((l) => [r, ...l])} onDeleted={remove} />)}
    </div></Card>

    <Card><div className="stack">
      <b>{tr('مصادر على يوتيوب')}</b>
      <div className="grid g2">{more.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer"
        style={{ display: 'flex', alignItems: 'center', gap: '.75rem', padding: '.8rem', borderRadius: 14, border: '1px solid #fecaca', background: 'linear-gradient(135deg,#fff1f2,#fff)', textDecoration: 'none', color: '#111' }}>
        <span style={{ width: 44, height: 32, borderRadius: 8, background: '#ff0000', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Play size={16} color="#fff" fill="#fff" /></span>
        <span className="stack" style={{ gap: 0, flex: 1, minWidth: 0 }}><b dir="auto">{l.title}</b><span style={{ color: '#555', fontSize: '.85rem' }} dir="rtl">{l.note}</span></span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '.25rem', color: '#b91c1c', fontSize: '.85rem', fontWeight: 700 }}>{tr('افتح على يوتيوب')} <ExternalLink size={14} /></span>
      </a>)}</div>
    </div></Card>
  </div>;
}
