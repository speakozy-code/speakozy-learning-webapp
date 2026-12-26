import { Headphones, Brain, ListChecks, Mic2, Gamepad2, Rocket, BookOpen, BookText, PenLine, ChevronLeft } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useApp } from '../../lib/store';
import { NO_SHADOWING, pickableLevels } from '../../lib/domain';
import { dueWords } from '../../lib/srs';
import { tr } from '../../lib/i18n';

function Tile({ to, ic: Icon, title, hint, wide, tone = '' }: { to: string; ic: LucideIcon; title: string; hint: string; wide?: boolean; tone?: string }) {
  return <a href={'#' + to} className={`train-tile ${wide ? 'is-wide' : ''} ${tone}`}>
    <span className="train-ic"><Icon size={22} /></span>
    <span className="train-text"><strong>{title}</strong><small>{hint}</small></span>
    {wide && <ChevronLeft size={20} className="plan-chev" />}
  </a>;
}

/** "تدرّب": every practice tool outside the lessons, in one place. */
export function TrainPage() {
  const { user, data } = useApp();
  if (!user) return null;
  const due = dueWords(data.savedWords.filter((w) => w.studentId === user.id), new Date().toISOString()).length;
  const doneIds = new Set(data.taskCompletions.filter((c) => c.studentId === user.id).map((c) => c.taskId));
  const open = data.tasks.filter((t) => t.active && (t.targetType === 'all' || (t.targetType === 'student' && t.targetId === user.id)) && !doneIds.has(t.id)).length;
  const shadowing = pickableLevels(user, data.levels).some((l) => !NO_SHADOWING.includes(l.id));
  return <div className="stack">
    <div><h1>{tr('تدرّب')}</h1><p className="muted">{tr('تمارين حرّة بره الدرس. اختار اللي يناسبك.')}</p></div>
    <div className="train-grid">
      {shadowing && <Tile to="/shadowing" ic={Headphones} title={tr('الشادوينج')} hint={tr('اسمع وردّد ورا متحدث أصلي')} wide tone="is-hero" />}
      <Tile to="/reading" ic={BookText} title={tr('القراءة')} hint={tr('فقرات وقصص على قد مستواك')} wide />
      <Tile to="/writing" ic={PenLine} title={tr('الكتابة')} hint={tr('مواضيع ومواقف حقيقية تكتبها')} wide />
      <Tile to="/words" ic={Brain} title={tr('مراجعة الكلمات')} hint={due ? tr('{0} كلمة مستنياك', [due]) : tr('مفيش كلمات مستحقة')} />
      <Tile to="/tasks" ic={ListChecks} title={tr('التاسكات اليومية')} hint={open ? tr('{0} مفتوحة', [open]) : tr('كلام وقراءة كل يوم')} />
      <Tile to="/yalla-netkellem" ic={Mic2} title={tr('يلا نتكلم')} hint={tr('أسئلة تجاوب عليها بصوتك')} />
      <Tile to="/dictionary" ic={BookOpen} title={tr('الديكشنري')} hint={tr('دوّر على أي كلمة')} />
      <Tile to="/play" ic={Gamepad2} title={tr('ألعاب')} hint={tr('العب بكلمات مستواك')} wide />
      <Tile to="/resources" ic={Rocket} title={tr('تطوّر أكتر')} hint={tr('فيديوهات وبودكاست ومواقع بره الدرس')} wide />
    </div>
  </div>;
}
