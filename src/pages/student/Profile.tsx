import { PageTour } from '../../components/Tour';
import { useEffect, useState } from 'react';
import { useApp } from '../../lib/store';
import { Card, Button, Badge, Stat, SectionTitle, Empty, fmtDate } from '../../components/UI';
import { totalScore, subscriptionDaysLeft, arabicDate, pickableLevels } from '../../lib/domain';
import { go } from '../../App';
import { pushSupported, pushEnabled, enablePush, disablePush } from '../../lib/push';
import { isStandalone, isIos } from '../../lib/pwa';
import { finishedCount, levelSize } from '../../lib/sessionDone';
import { AppSettings, GenderPick } from '../../components/Settings';
import { sessionScore } from '../../lib/sessionScore';
import { Trophy, Info, GraduationCap, MessageSquareHeart, LogOut, ChevronLeft } from 'lucide-react';
import { tr, localeTag } from '../../lib/i18n';


function PushCard() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { void pushEnabled().then(setOn); }, []);
  const ios = isIos() && !isStandalone();
  async function toggle() {
    setBusy(true); setMsg('');
    if (on) { await disablePush(); setOn(false); }
    else {
      const r = await enablePush();
      if (r === 'ok') { setOn(true); setMsg(tr('✓ الإشعارات اتفعّلت على الجهاز ده')); }
      else if (r === 'denied') setMsg(tr('الإذن اترفض. فعّله من إعدادات المتصفح للموقع ده وجرّب تاني.'));
      else if (r === 'unsupported') setMsg(tr('المتصفح ده مش بيدعم الإشعارات.'));
      else setMsg(tr('حصلت مشكلة، جرّب تاني.'));
    }
    setBusy(false);
  }
  return <Card>
    <SectionTitle title={tr('إشعارات على جهازك')} />
    <p className="muted" style={{ marginTop: 0 }}>{tr('هيجيلك إشعار بالكلمات المستحقة للمراجعة وتنبيه قبل انتهاء اشتراكك، حتى لو التطبيق مقفول.')}</p>
    {!pushSupported() || ios
      ? <div className="muted">{ios ? tr('على الآيفون: ضيف التطبيق للشاشة الرئيسية الأول (زرار المشاركة ← Add to Home Screen) وافتحه منها.') : tr('المتصفح ده مش بيدعم الإشعارات.')}</div>
      : <div className="row"><Button onClick={toggle} disabled={busy}>{busy ? '…' : on ? tr('إيقاف الإشعارات') : tr('فعّل الإشعارات')}</Button>{on && <Badge tone="green">{tr('شغّالة')}</Badge>}</div>}
    {msg && <div className="muted" style={{ marginTop: '.4rem' }}>{msg}</div>}
  </Card>;
}

const sourceLabel = (x: string) => ({ word: tr('كويز الكلمات'), grammar: tr('كويز الجرامر'), pronunciation: tr('النطق'), quiz: tr('كويز السيشن'), levelQuiz: tr('اختبار المستوى') } as Record<string, string>)[x] || x;

/** Score of the last five lessons the student has points in, newest first, and the weakest part across them. */
function LessonReport() {
  const { user, data } = useApp();
  if (!user) return null;
  const last = new Map<string, string>();
  for (const x of data.scores) {
    const m = x.studentId === user.id && /^(?:wordquiz|grammar|pron|sessionquiz)-(.+)$/.exec(String(x.refId || ''));
    const id = m ? m[1].slice(0, -(user.id.length + 1)) : '';
    if (id && x.createdAt > (last.get(id) || '')) last.set(id, x.createdAt);
  }
  const rows = [...last].sort((a, b) => b[1].localeCompare(a[1])).slice(0, 5)
    .flatMap(([id]) => { const s = data.sessions.find((x) => x.id === id); return s ? [{ s, score: sessionScore(data, s, user.id) }] : []; });
  return <Card><SectionTitle title={tr('تقريري · آخر 5 دروس')} />
    {rows.length ? <div className="report">{rows.map(({ s, score }) => <div key={s.id} className="report-row"><bdi dir="ltr">{s.title}</bdi><b dir="ltr">{score.total}/{score.max}</b><span className="progress"><i className="progress-fill" style={{ width: `${Math.min(100, (score.total / (score.max || 1)) * 100)}%`, display: 'block' }} /></span></div>)}</div>
      : <Empty title={tr('حل أول كويز وهيظهر تقريرك هنا')} />}
  </Card>;
}

export function ProfilePage() {
  const { user, data, resetDemo, demo, saveProfile, requestPasswordChange, logout } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  if (!user) return null;
  const level = data.levels.find((l) => l.id === user.levelId);
  const opened = [...data.levels].sort((a, b) => a.order - b.order).filter((l) => l.id === user.levelId || (user.pastLevelIds || []).includes(l.id) || pickableLevels(user, data.levels).some((x) => x.id === l.id));
  const scoreTitle = (ref: string) => { const ex = /^exam-([a-z0-9]+)-/.exec(ref || ''); if (ex) return data.levels.find((l) => l.id === ex[1])?.title || ''; const m = /^(?:wordquiz|grammar|pron|sessionquiz)-(.+)$/.exec(ref || ''); const id = m ? m[1].slice(0, -(user.id.length + 1)) : ''; return data.sessions.find((x) => x.id === id)?.title || ''; };
  const recent = data.scores.filter((s) => s.studentId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
  async function saveName() {
    const clean = name.trim();
    if (clean.length < 2) { setNameMsg(tr('الاسم لازم يكون حرفين على الأقل')); return; }
    setSavingName(true); setNameMsg('');
    try { await saveProfile({ name: clean }); setNameMsg(tr('✓ الاسم اتحفظ')); }
    catch { setNameMsg(tr('مش قادرين نحفظ الاسم، جرّب تاني')); }
    finally { setSavingName(false); }
  }
  // the password is only changed from the link sent to the account's own email
  async function sendPasswordLink() {
    setSending(true); setPwMsg('');
    try { await requestPasswordChange(); setPwMsg(tr('✓ بعتنالك لينك على {0}. افتحه واكتب الباسورد الجديد.', [user!.email])); }
    catch { setPwMsg(tr('مش قادرين نبعت الإيميل دلوقتي، جرّب بعد شوية')); }
    finally { setSending(false); }
  }
  return <div className="stack">
    <PageTour id="profile" />
    <div><h1>{tr('حسابي')}</h1></div>
    <Card className="row" style={{ gap: '1rem' }}>
      <div><h2>{user.name}</h2><div className="muted">{user.email}</div><div className="row" style={{ marginTop: '.4rem' }}><Badge tone="green">{level?.title || '—'}</Badge></div>
        {user.createdAt && <div className="muted" style={{ marginTop: '.5rem' }}>{tr('انضميت يوم {0}', [arabicDate(user.createdAt.slice(0, 10), localeTag())])}</div>}</div>
    </Card>
    {opened.length > 1 && <Card><SectionTitle title={tr('مستوياتي')} /><div className="report">{opened.map((l) => { const all = levelSize(data, l.id); const n = finishedCount(data, l.id, user.id); return <div key={l.id} className="report-row"><bdi dir="ltr">{l.title}</bdi><b dir="ltr">{n}/{all}</b><span className="progress"><i className="progress-fill" style={{ width: `${all ? (n / all) * 100 : 0}%`, display: 'block' }} /></span></div>; })}</div></Card>}
    {user.subscriptionEnd && (() => {
      const left = subscriptionDaysLeft(user.subscriptionEnd);
      const expired = left !== null && left < 0;
      const soon = left !== null && left >= 0 && left <= 7;
      return <Card style={{ borderColor: expired ? 'var(--red, #ef4444)' : soon ? 'var(--amber, #f59e0b)' : undefined }}>
        <strong>{expired ? tr('اشتراكك انتهى يوم {0}', [arabicDate(user.subscriptionEnd, localeTag())]) : tr('اشتراكك هينتهي يوم {0}', [arabicDate(user.subscriptionEnd, localeTag())])}</strong>
        {!expired && left !== null && <div className="muted">{left === 0 ? tr('النهارده آخر يوم') : left === 1 ? tr('فاضل يوم واحد') : tr('فاضل {0} يوم', [left])}</div>}
        {(expired || soon) && <div className="muted" style={{ marginTop: '.3rem' }}>{expired ? tr('اشترك من جديد أو راجع الإدارة لتفعيل اشتراكك.') : tr('تواصل معانا على واتساب علشان تجدّد.')}</div>}
      </Card>;
    })()}
    <AppSettings />
    <div className="grid g3"><Stat label={tr('إجمالي النقاط')} value={totalScore(data, user.id)} tone="green" /><Stat label={tr('سيشنات خلّصتها')} value={opened.reduce((n, l) => n + finishedCount(data, l.id, user.id), 0)} /><Stat label={tr('الكلمات المحفوظة')} value={data.savedWords.filter((w) => w.studentId === user.id).length} /></div>
    <LessonReport />
    <nav className="link-list">
      <a href="#/leaderboard"><Trophy size={20} /><span>{tr('الترتيب')}</span><ChevronLeft size={18} className="plan-chev" /></a>
      <a href="#/trial"><Info size={20} /><span>{tr('احنا مين')}</span><ChevronLeft size={18} className="plan-chev" /></a>
      <a href="#/how-to-study"><GraduationCap size={20} /><span>{tr('أذاكر إزاي')}</span><ChevronLeft size={18} className="plan-chev" /></a>
      <a href="#/testimonials"><MessageSquareHeart size={20} /><span>{tr('آراء طلابنا')}</span><ChevronLeft size={18} className="plan-chev" /></a>
    </nav>
    <PushCard />
    <Card>
      <SectionTitle title={tr('اسمك')} />
      <div className="row">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('اكتب اسمك')} style={{ maxWidth: 320 }} />
        <Button onClick={saveName} disabled={savingName || name.trim() === user.name}>{savingName ? tr('بنحفظ…') : tr('احفظ الاسم')}</Button>
      </div>
      <div style={{ marginTop: '1rem', maxWidth: 320 }}><GenderPick value={user.gender || ''} onChange={(gender) => { void saveProfile({ gender }).catch(() => setNameMsg(tr('مش قادرين نحفظ بياناتك، جرّب تاني'))); }} /></div>
      {nameMsg && <p className="field-hint" style={{ marginTop: '.5rem' }}>{nameMsg}</p>}
    </Card>
    <Card>
      <SectionTitle title={tr('تغيير الباسورد')} />
      <p className="muted">{tr('لازم تأكيد من الإيميل: هنبعتلك لينك، ومنه تكتب الباسورد الجديد.')}</p>
      <Button onClick={sendPasswordLink} disabled={sending}>{sending ? tr('بنبعت…') : tr('ابعتلي لينك التغيير')}</Button>
      {pwMsg && <p className="field-hint">{pwMsg}</p>}
    </Card>
    <Card><SectionTitle title={tr('سجل النقاط')} />
      <p className="muted" style={{ marginTop: 0 }}>{tr('النقط بتتحسب لوحدها من نتيجة كل كويز.')}</p>
      {recent.length ? <div className="stack">{recent.map((s) => <div key={s.id} className="row between"><span>{sourceLabel(s.source)} <bdi dir="ltr" className="muted">{scoreTitle(s.refId)}</bdi></span><span className="row"><strong>+{s.points}</strong><small className="muted">{fmtDate(s.createdAt)}</small></span></div>)}</div> : <Empty title={tr('مفيش نقاط لسه')} />}
    </Card>
    {demo && <Card className="danger-zone"><SectionTitle title={tr('بيانات تجريبية')} />
      <p className="muted">{tr('لو بتستخدم نسخة قديمة من البيانات، اعمل إعادة ضبط عشان تحمّل المنهج الجديد كامل.')}</p>
      <Button variant="danger" onClick={() => { resetDemo(); go('/'); }}>{tr('إعادة ضبط البيانات التجريبية')}</Button>
    </Card>}
    <button className="btn btn-ghost" onClick={() => { logout(); go('/'); }}><LogOut size={16} /> {tr('تسجيل الخروج')}</button>
  </div>;
}
