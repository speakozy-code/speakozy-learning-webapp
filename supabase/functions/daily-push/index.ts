// Sends the daily Web Push notifications: word of the day (+ a score nudge every 3rd day), SRS words due, subscription ending (last 7 days).
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET (SUPABASE_URL / SERVICE_ROLE_KEY are provided).
// Test one student: POST {"test":true,"email":"student@mail.com"} with the x-cron-secret header.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails('mailto:info@speakozy.com', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);

const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
const daysLeft = (end?: string) => (end && /^\d{4}-\d{2}-\d{2}$/.test(end))
  ? Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(cairoToday() + 'T00:00:00Z')) / 86400000) : null;
const arDate = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const DAY_MS = 86400000;
/** Same pick as the app (src/lib/store.tsx wordOfDay): one single English word per day that has an Arabic meaning. */
function wordOfDay(dict: any[], day: string) {
  const pool = (dict || []).filter((w: any) => !w.hidden && /^[A-Za-z]{3,}$/.test(w.word || '') && String(w.arabic || '').trim());
  if (!pool.length) return null;
  const n = Math.floor(Date.parse(day + 'T00:00:00Z') / DAY_MS);
  return pool[(n * 7919) % pool.length];
}

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('forbidden', { status: 403 });
  const body = await req.json().catch(() => ({}));

  const { data: row } = await sb.from('academy_state').select('data').eq('id', 'academy/main').single();
  const doc: any = row?.data || {};
  const users: any[] = doc.users || [];
  // saved words live in student_records since 20261230_student_records.sql; before it they are in the document
  let savedWords: any[] = doc.savedWords || [];
  if (!doc.savedWords) {
    for (let from = 0; ; from += 1000) {
      const { data } = await sb.from('student_records').select('data').eq('kind', 'savedWords').order('seq').range(from, from + 999);
      savedWords = savedWords.concat((data || []).map((r: any) => r.data));
      if (!data || data.length < 1000) break;
    }
  }
  const { data: roles } = await sb.from('user_roles').select('user_id, student_id').eq('active', true);
  const { data: subs } = await sb.from('push_subscriptions').select('*');
  const studentOf = new Map((roles || []).map((r: any) => [r.user_id, r.student_id]));
  const nowIso = new Date().toISOString();

  const messages = new Map<string, { title: string; body: string; href: string; tag: string }[]>();
  const add = (sid: string, m: any) => messages.set(sid, [...(messages.get(sid) || []), m]);
  for (const u of users) {
    if (u.role !== 'student' || u.active === false) continue;
    if (body.test) { if ((u.email || '').toLowerCase() === String(body.email || '').toLowerCase()) add(u.id, { title: 'Speakozy', body: 'الإشعارات شغّالة ✅', href: './', tag: 'test' }); continue; }
    const day = cairoToday();
    const w = wordOfDay(doc.dictionary, day);
    if (w) {
      const nudge = Math.floor(Date.parse(day + 'T00:00:00Z') / DAY_MS) % 3 === 0 ? '\nاشتغل على نفسك علشان تاخد أعلى سكور.' : '';
      add(u.id, { title: 'كلمة اليوم', body: `${w.word} — ${w.arabic}${nudge}`, href: './#/dictionary', tag: 'wotd' });
    }
    const due = savedWords.filter((w: any) => w.studentId === u.id && (!w.nextReview || w.nextReview <= nowIso)).length;
    if (due > 0) add(u.id, { title: 'مراجعة الكلمات', body: `عندك ${due} كلمة مستحقة للمراجعة دلوقتي — راجعها قبل ما تنساها.`, href: './#/words', tag: 'srs' });
    const left = daysLeft(u.subscriptionEnd);
    if (left !== null && left >= 0 && left <= 7) {
      const when = left === 0 ? 'النهارده' : left === 1 ? 'بكرة' : `بعد ${left} أيام`;
      add(u.id, { title: 'اشتراكك قرب ينتهي', body: `اشتراكك هينتهي ${when} (آخر يوم ${arDate(u.subscriptionEnd)}). جدّد علشان تكمّل من غير توقف.`, href: './#/profile', tag: 'subend' });
    }
  }

  let sent = 0, removed = 0;
  for (const s of subs || []) {
    const list = messages.get(studentOf.get(s.user_id) as string) || [];
    for (const m of list) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(m), { TTL: 60 * 60 * 12 });
        sent++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) { await sb.from('push_subscriptions').delete().eq('endpoint', s.endpoint); removed++; break; }
        console.error('push failed', e?.statusCode, e?.body);
      }
    }
  }
  return new Response(JSON.stringify({ sent, removed, subscriptions: (subs || []).length }), { headers: { 'Content-Type': 'application/json' } });
});
