import { useEffect, useState } from 'react';
import { AlertCircle, Check, FileText, Lock, Mail, MessageCircle, PenLine, Star } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useApp } from '../../lib/store';
import { Button, Card, Empty, Tabs } from '../../components/UI';
import { askSubscribe } from '../../components/Upsell';
import { levelFullyOpen, sessionOpen, today } from '../../lib/domain';
import { grammarFor } from '../../lib/grammar/index.ts';
import { SITUATIONS, WRITING } from '../../lib/lessons';
import { MIN_SENTENCES } from '../../lib/minSentences';
import type { Situation } from '../../lib/content/writing';
import { checkWriting, parseEntry, sentences, usesWord, writingQuestionId, type WritingCheck } from '../../lib/writingCheck';
import { waGroupShare } from '../../lib/subscription';
import { go } from '../../App';
import { SkillRow, useSkillLevel } from './Reading';
import { tr } from '../../lib/i18n';

const ICON: Record<Situation['kind'], LucideIcon> = { chat: MessageCircle, email: Mail, cv: FileText, review: Star, form: PenLine };
interface Job { key: string; title: string; task: string; words: string[]; points: string[]; grammar: string; model: string; min: number }

/** key = a session id, or "real-<level id>-<n>" for a real-life situation. */
function findJob(key: string, sessionTitle: string): Job | null {
  const m = key.match(/^real-(l\d+)-(\d+)$/);
  if (m) {
    const s = SITUATIONS[m[1]]?.[Number(m[2])];
    return s ? { key, title: s.title, task: s.task, words: [], points: s.points, grammar: '', model: s.model, min: Math.min(3, MIN_SENTENCES[m[1]]) } : null;
  }
  const w = WRITING[key];
  return w ? { key, title: sessionTitle, task: w[0], words: w[1], points: [], grammar: grammarFor(key)[0]?.title || '', model: w[2], min: MIN_SENTENCES[key.split('-')[0]] || 3 } : null;
}

/** "الكتابة": a task per session and real-life situations; draft → look at your mistakes and the model → write it again. */
export function WritingPage({ taskKey }: { taskKey?: string }) {
  const { user, data } = useApp();
  const { levels, level, setPicked } = useSkillLevel((id) => !!SITUATIONS[id]);
  if (!user) return null;
  const entry = (key: string) => parseEntry(data.attempts.find((a) => a.studentId === user.id && a.questionId === writingQuestionId(key))?.answer);
  if (taskKey) {
    const session = data.sessions.find((s) => s.id === taskKey);
    const lv = data.levels.find((l) => l.id === (session?.levelId || taskKey.split('-')[1]));
    const job = findJob(taskKey, session?.title || '');
    if (!job || !lv) return <Empty title={tr('الموضوع مش موجود')} hint={tr('يمكن اتشالت أو الرابط غلط.')} />;
    if (!(session ? sessionOpen(user, session, data.levels) : levelFullyOpen(user, lv, data.levels))) return <Card className="gate-card"><Lock size={34} /><h2>{tr('الموضوع ده مش مفتوح في حسابك')}</h2><div className="row"><Button onClick={() => askSubscribe(lv.id)}>{tr('افتحه')}</Button><Button variant="ghost" onClick={() => go('/writing')}>{tr('رجوع للكتابة')}</Button></div></Card>;
    return <Writer key={taskKey} job={job} />;
  }
  if (!level) return <Empty icon="✍️" title={tr('مفيش كتابة لمستواك لسه')} hint={tr('هتظهر هنا أول ما تتضاف.')} />;
  const sessions = data.sessions.filter((s) => s.levelId === level.id && WRITING[s.id]).sort((a, b) => a.order - b.order);
  const full = levelFullyOpen(user, level, data.levels);
  const state = (key: string) => { const e = entry(key); return e ? (e.final ? 'Done' : 'Draft') : null; };
  return <div className="stack">
    <div><h1>{tr('الكتابة')}</h1><p className="muted">{tr('اكتب، شوف غلطاتك، وبعدين اكتبها تاني أحسن.')}</p></div>
    {levels.length > 1 && <Tabs tabs={levels.map((l) => ({ id: l.id, label: l.title }))} active={level.id} onChange={setPicked} />}
    <h2 className="skill-head">{tr('مواضيع السيشنات')}</h2>
    <div className="skill-list">{sessions.map((s) => { const open = sessionOpen(user, s, data.levels);
      return <SkillRow key={s.id} n={s.order} title={s.title} sub={WRITING[s.id][0]} open={open} done={state(s.id)} onClick={() => (open ? go(`/writing/${s.id}`) : askSubscribe(level.id))} />; })}</div>
    <h2 className="skill-head">{tr('مواقف حقيقية')}</h2>
    <div className="skill-list">{SITUATIONS[level.id].map((x, i) => { const key = `real-${level.id}-${i}`; const Icon = ICON[x.kind];
      return <SkillRow key={key} n={<Icon size={17} />} title={x.title} sub={x.task} open={full} done={state(key)} onClick={() => (full ? go(`/writing/${key}`) : askSubscribe(level.id))} />; })}</div>
  </div>;
}

function checkText(c: WritingCheck, min: number): string {
  if (c.id === 'length') return c.ok ? tr('كتبت {0} جمل أو أكتر', [min]) : tr('محتاج {0} جمل على الأقل', [min]);
  if (c.id === 'words') return c.ok ? tr('استخدمت كلمات السيشن') : tr('لسه ما استخدمتش الكلمات دي');
  if (c.id === 'capital') return c.ok ? tr('كل جملة بادئة بحرف كبير') : tr('ابدأ الجملة بحرف كبير');
  if (c.id === 'end') return c.ok ? tr('كل سطر منتهي بعلامة ترقيم') : tr('حط نقطة أو علامة استفهام في آخر الجملة');
  if (c.id === 'i') return c.ok ? tr('كلمة I مكتوبة كبيرة') : tr('كلمة I بتتكتب كبيرة دايمًا');
  return tr('اكتب بالإنجليزي بس');
}

const draftKey = (userId: string, key: string) => `speakozy:writing:${userId}:${key}`;
const readLocal = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };

function Writer({ job }: { job: Job }) {
  const { user: u, data, put } = useApp();
  const user = u!;
  const record = data.attempts.find((a) => a.studentId === user.id && a.questionId === writingQuestionId(job.key));
  const saved = parseEntry(record?.answer);
  const [stage, setStage] = useState<'draft' | 'rewrite' | 'done'>(saved?.final ? 'done' : saved ? 'rewrite' : 'draft');
  const [draft, setDraft] = useState(saved?.draft || '');
  const [text, setText] = useState(() => readLocal(draftKey(user.id, job.key)) || saved?.final || saved?.draft || '');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { try { if (stage === 'done') localStorage.removeItem(draftKey(user.id, job.key)); else localStorage.setItem(draftKey(user.id, job.key), text); } catch {} }, [text, stage]);
  const count = sentences(text).length;
  const checks = checkWriting(stage === 'rewrite' ? text : draft, job.min, job.words);

  async function save(entry: { draft: string; final?: string }, next: 'rewrite' | 'done') {
    if (busy) return;
    setBusy(true); setFailed(false);
    try {
      await put('attempts', { id: record?.id || `writing-${user.id}-${job.key}`, studentId: user.id, sessionId: '', questionId: writingQuestionId(job.key), answer: JSON.stringify(entry), autoScore: 0, maxScore: 0, status: 'pending', createdAt: today() });
      setDraft(entry.draft); setStage(next);
      document.getElementById('app-main')?.scrollTo(0, 0);
    } catch { setFailed(true); } finally { setBusy(false); }
  }
  const box = <><textarea className="write-box en" dir="ltr" lang="en" rows={8} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write here…" aria-label={tr('اكتب هنا')} />
    <div className="row between"><small className={count >= job.min ? 'write-ok' : 'muted'}>{tr('{0} من {1} جمل', [count, job.min])}</small></div></>;
  const chips = job.words.length > 0 && <div className="write-words" dir="ltr">{job.words.map((w) => { const ok = usesWord(text, w); return <span key={w} className={`en${ok ? ' is-used' : ''}`}>{ok && <Check size={13} aria-hidden="true" />}{w}</span>; })}</div>;
  const steps = [tr('اكتب'), tr('راجع واكتب تاني'), tr('خلصت')];
  const at = stage === 'draft' ? 0 : stage === 'rewrite' ? 1 : 2;
  const model = <Card><h2>{tr('نموذج إجابة')}</h2><p className="write-text en" dir="ltr">{job.model}</p></Card>;

  return <div className="stack writer">
    <div className="row between"><Button variant="ghost" size="sm" onClick={() => go('/writing')}>{tr('رجوع للكتابة')}</Button></div>
    <ol className="write-steps">{steps.map((s, i) => <li key={s} className={i < at ? 'is-done' : i === at ? 'is-now' : ''} aria-current={i === at ? 'step' : undefined}>{s}</li>)}</ol>
    <Card><h1 className="en" dir="ltr">{job.title}</h1><p className="en write-task" dir="ltr">{job.task}</p>
      {job.grammar && <p className="muted">{tr('استخدم قاعدة:')} <b className="en" dir="ltr">{job.grammar}</b></p>}
      {job.points.length > 0 && <ul className="en write-points" dir="ltr">{job.points.map((p) => <li key={p}>{p}</li>)}</ul>}
      {stage !== 'done' && chips}</Card>

    {stage === 'draft' && <Card>{box}
      <Button disabled={busy || count < job.min} onClick={() => void save({ draft: text.trim() }, 'rewrite')}>{tr('خلّصت أول مسودة')}</Button>
      <small className="muted write-note">{tr('ما تخافش من الغلط. نموذج الإجابة هيظهر بعد ما تكتب.')}</small></Card>}

    {stage === 'rewrite' && <>
      <Card><h2>{tr('بص على دول')}</h2><ul className="write-checks">{checks.map((c) => <li key={c.id} className={c.ok ? 'is-ok' : ''}>{c.ok ? <Check size={17} aria-hidden="true" /> : <AlertCircle size={17} aria-hidden="true" />}<span>{checkText(c, job.min)}{!c.ok && c.items.length > 0 && <small className="en" dir="ltr">{c.items.slice(0, 4).join(' · ')}</small>}</span></li>)}</ul>
        <small className="muted">{tr('دي مراجعة سريعة من التطبيق، مش تصحيح كامل للجرامر.')}</small></Card>
      {model}
      <Card><h2>{tr('اكتبها تاني')}</h2><p className="muted">{tr('ما تنقلش النموذج. صلّح كلامك إنت وزوّد عليه.')}</p>{chips}{box}
        <Button disabled={busy || count < job.min || text.trim() === draft.trim()} onClick={() => void save({ draft, final: text.trim() }, 'done')}>{tr('احفظ النسخة النهائية')}</Button></Card>
    </>}

    {stage === 'done' && <>
      <Card><h2>{tr('كتابتك النهائية')}</h2><p className="write-text en" dir="ltr">{saved?.final || text}</p>
        <div className="row"><a className="btn btn-primary" href={waGroupShare(`Writing: ${job.title}\n${job.task}\n\n${saved?.final || text}`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> {tr('ابعتها للمدرس')}</a>
          <Button variant="ghost" onClick={() => { setText(saved?.final || text); setDraft(saved?.final || text); setStage('rewrite'); }}>{tr('حسّنها كمان')}</Button></div></Card>
      <Card><h2>{tr('أول مسودة')}</h2><p className="write-text en muted" dir="ltr">{saved?.draft || draft}</p></Card>
      {model}</>}
    {failed && <p role="alert" className="write-error">{tr('الكتابة ما اتحفظتش. اتأكد من النت وجرّب تاني، كلامك لسه موجود هنا.')}</p>}
  </div>;
}
