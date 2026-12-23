import { useState } from 'react';
import { Check, ChevronDown, Lock, Play } from 'lucide-react';
import { useApp } from '../lib/store';
import { levelFullyOpen, sessionOpen } from '../lib/domain';
import { blockedBy, sessionComplete } from '../lib/sessionDone';
import { tr } from '../lib/i18n';

/** Laptop lesson page: the student's levels with their sessions, next to the open lesson. */
export function LessonSide({ sessionId, levelId }: { sessionId: string; levelId: string }) {
  const { user, data } = useApp();
  const [open, setOpen] = useState(levelId);
  if (!user) return null;
  const levels = [...data.levels].sort((a, b) => a.order - b.order);
  const mine = levels.filter((l) => l.id === levelId || levelFullyOpen(user, l, data.levels));
  const rest = levels.filter((l) => !mine.includes(l)).filter((l) => l.order > (levels.find((x) => x.id === levelId)?.order || 0)).slice(0, 2);
  return <aside className="lesson-side">
    <h2>{tr('كورساتي')}</h2>
    {mine.map((l) => {
      const sessions = data.sessions.filter((s) => s.levelId === l.id).sort((a, b) => a.order - b.order);
      const done = sessions.filter((s) => sessionComplete(data, s, user.id)).length;
      return <section key={l.id} className={`side-level ${l.id === levelId ? 'is-now' : ''}`}>
        <button type="button" className="side-level-head" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? '' : l.id)}><strong dir="ltr">{l.title}</strong><span dir="ltr">{done}/{sessions.length}</span><ChevronDown size={16} /></button>
        {open === l.id && sessions.map((s) => {
          const closed = !sessionOpen(user, s, data.levels) || !!blockedBy(data, s, user);
          const ok = sessionComplete(data, s, user.id);
          return <a key={s.id} href={`#/session/${s.id}`} className={`side-session ${s.id === sessionId ? 'is-now' : ''} ${ok ? 'is-done' : ''}`}>
            <span className="side-dot">{ok ? <Check size={14} strokeWidth={3} /> : s.id === sessionId ? <Play size={11} fill="currentColor" /> : closed ? <Lock size={12} /> : null}</span><span dir="ltr">{s.order}. {s.title}</span>
          </a>;
        })}
      </section>;
    })}
    {rest.map((l) => <div key={l.id} className="side-level is-locked"><div className="side-level-head"><strong dir="ltr">{l.title}</strong><Lock size={14} aria-label={tr('🔒 مقفول')} /></div></div>)}
  </aside>;
}
