import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Mic, Square } from 'lucide-react';
import { Button } from '../../components/UI';
import { tr } from '../../lib/i18n';
import { saveRecording, listMyRecordings, recordingUrl, deleteRecording, type Recording } from '../../lib/recordings';

export function SavedClip({ r, onDelete }: { r: Recording; onDelete: (r: Recording) => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => { let on = true; recordingUrl(r.path).then((u) => on && setUrl(u)); return () => { on = false; }; }, [r.path]);
  return <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
    {url ? <audio controls src={url} style={{ flex: 1, minWidth: 180 }} /> : <small className="muted">…</small>}
    <small className="muted">{new Date(r.created_at).toLocaleDateString()}</small>
    <Button size="sm" variant="ghost" onClick={() => onDelete(r)}>{tr('مسح')}</Button>
  </div>;
}

/** Loads and manages the signed-in student's saved recordings for one session key. */
export function useRecordings(sessionKey: string) {
  const [saved, setSaved] = useState<Recording[]>([]);
  useEffect(() => { let on = true; listMyRecordings(sessionKey).then((l) => on && setSaved(l)); return () => { on = false; }; }, [sessionKey]);
  const add = (r: Recording) => setSaved((l) => [r, ...l]);
  const remove = async (r: Recording) => { await deleteRecording(r); setSaved((l) => l.filter((x) => x.id !== r.id)); };
  return { saved, add, remove };
}

/** Record an answer to one question; it is uploaded to the student's account automatically. */
export function VoiceRecorder({ sessionKey, index, question, saved, onSaved, onDeleted, extra, disabled }: { sessionKey: string; index: number; question: string; saved: Recording[]; onSaved: (r: Recording) => void; onDeleted: (r: Recording) => void; extra?: ReactNode; disabled?: boolean }) {
  const [rec, setRec] = useState(false); const [status, setStatus] = useState<'' | 'saving' | 'saved' | 'local'>(''); const [url, setUrl] = useState(''); const [err, setErr] = useState('');
  const mr = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]); const t0 = useRef(0);
  async function start() {
    setErr(''); setStatus(''); setUrl('');
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const m = new MediaRecorder(st); chunks.current = [];
      m.ondataavailable = (e) => chunks.current.push(e.data);
      m.onstop = async () => {
        st.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: m.mimeType || 'audio/webm' });
        setUrl(URL.createObjectURL(blob)); setStatus('saving');
        try { onSaved(await saveRecording(sessionKey, index, question, blob, (Date.now() - t0.current) / 1000)); setStatus('saved'); }
        catch (e: any) { setStatus('local'); setErr(e?.message === 'not-signed-in' ? tr('سجّل دخولك عشان التسجيل يتحفظ.') : tr('مقدرناش نحفظ التسجيل. جرّب تاني.')); }
      };
      t0.current = Date.now(); m.start(); mr.current = m; setRec(true);
    } catch { setErr(tr('مش قادر أفتح المايك. اسمح للموقع بالمايك أو جاوب مع الذكاء الاصطناعي.')); }
  }
  function stop() { try { mr.current?.stop(); } catch {} setRec(false); }
  return <div className="stack" style={{ gap: '.5rem' }}>
    <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
      {!rec ? <Button size="sm" onClick={start} disabled={disabled || status === 'saving'}><Mic size={14} /> {tr('سجّل إجابتك')}</Button> : <Button size="sm" variant="danger" onClick={stop}><Square size={14} /> {tr('وقّف التسجيل')}</Button>}
      {extra}
    </div>
    {url && <audio controls src={url} style={{ width: '100%' }} />}
    {status === 'saving' && <small className="muted">{tr('جاري الحفظ…')}</small>}
    {status === 'saved' && <small style={{ color: '#15803d' }}>{tr('اتحفظ في حسابك. تقدر تسمعه تاني وتشوف تقدمك.')}</small>}
    {err && <small style={{ color: '#b91c1c' }}>{err}</small>}
    {saved.length > 0 && <div className="stack" style={{ gap: '.4rem' }}><small className="muted">{tr('تسجيلاتك المحفوظة')}</small>{saved.map((r) => <SavedClip key={r.id} r={r} onDelete={onDeleted} />)}</div>}
  </div>;
}
