import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { tr } from '../lib/i18n';

/** Students' real feedback screenshots (public/feedback/f01.webp …). */
export const FEEDBACK_COUNT = 25;
const IMAGES = Array.from({ length: FEEDBACK_COUNT }, (_, i) => `/feedback/f${String(i + 1).padStart(2, '0')}.webp`);

export function FeedbackGallery() {
  const [open, setOpen] = useState<number | null>(null);
  const move = (d: number) => setOpen((i) => (i === null ? i : (i + d + IMAGES.length) % IMAGES.length));

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return <>
    <div className="feedback-grid">
      {IMAGES.map((src, i) => <button key={src} type="button" className="feedback-thumb" onClick={() => setOpen(i)} aria-label={`${tr('رأي طالب')} ${i + 1}`}>
        <img src={src} alt="" loading="lazy" decoding="async" />
      </button>)}
    </div>
    {open !== null && <div className="modal-backdrop feedback-lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
      <button type="button" className="icon-btn feedback-lightbox__close" aria-label={tr('إغلاق')} onClick={() => setOpen(null)}><X size={22} /></button>
      <button type="button" className="icon-btn feedback-lightbox__nav" aria-label={tr('السابق')} onClick={(e) => { e.stopPropagation(); move(-1); }}><ChevronLeft size={26} /></button>
      <img src={IMAGES[open]} alt={`${tr('رأي طالب')} ${open + 1}`} onClick={(e) => e.stopPropagation()} />
      <button type="button" className="icon-btn feedback-lightbox__nav" aria-label={tr('التالي')} onClick={(e) => { e.stopPropagation(); move(1); }}><ChevronRight size={26} /></button>
    </div>}
  </>;
}
