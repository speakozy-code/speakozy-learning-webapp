import { useState } from 'react';
import { BookLock } from 'lucide-react';
import { Card, Button, Badge } from '../components/UI';
import { OUTLINE } from '../lib/lessons';
import { sbPublishLessons } from '../lib/supabase';
import { useApp } from '../lib/store';

/** Admin: the lessons live on the server. A new version of them arrives as one file (scripts/build-lessons.mjs) and is uploaded here. */
export function LessonsAdminPage() {
  const { log } = useApp();
  const [pack, setPack] = useState<{ version: string; parts: any[] } | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function choose(file?: File) {
    setPack(null); setMsg('');
    if (!file) return;
    try {
      const x = JSON.parse(await file.text());
      if (!x.version || !Array.isArray(x.parts) || !x.parts.some((p: any) => p.kind === 'outline')) throw new Error();
      setPack(x);
    } catch { setMsg('الملف ده مش ملف الدروس.'); }
  }
  async function publish() {
    if (!pack) return;
    setBusy(true); setMsg('');
    try {
      const n = await sbPublishLessons(pack.version, pack.parts);
      await log('publish-lessons', pack.version);
      setMsg(`تم. اترفع ${n} جزء، والطلبة هيشوفوا الدروس الجديدة أول ما يفتحوا الموقع.`);
      setPack(null);
    } catch (e: any) { setMsg(`الملف ماترفعش، والدروس الحالية زي ما هي. (${e?.message || 'error'})`); }
    setBusy(false);
  }
  const lessons = pack?.parts.filter((p) => p.kind === 'lesson').length || 0;
  return <div className="stack">
    <div><h1><BookLock size={22} /> ملف الدروس</h1>
      <p className="muted">الدروس محفوظة على السيرفر، وكل طالب بيوصله الدروس المفتوحة له بس. لما يجيلك ملف دروس جديد ارفعه من هنا.</p></div>
    <Card className="stack">
      <div className="row between"><strong>النسخة الشغالة دلوقتي</strong><Badge tone="green"><bdi dir="ltr">{OUTLINE.version || '—'}</bdi></Badge></div>
      <input type="file" accept="application/json,.json" aria-label="ملف الدروس" onChange={(e) => void choose(e.target.files?.[0])} />
      {pack && <p>الملف جاهز: {lessons} سيشن، نسخة <bdi dir="ltr">{pack.version}</bdi>{pack.version === OUTLINE.version ? ' (نفس النسخة الشغالة)' : ''}</p>}
      {pack && <Button onClick={() => void publish()} disabled={busy}>{busy ? 'بيترفع...' : 'ارفع الدروس'}</Button>}
      {msg && <p role="status">{msg}</p>}
    </Card>
  </div>;
}
