import { tr } from '../lib/i18n';
import { FEEDBACK_SHOTS } from '../lib/feedbackQuotes';

/** Students' real feedback as the original screenshots; a tap opens the full picture. */
export function FeedbackGallery() {
  return <div className="feedback-shots">{FEEDBACK_SHOTS.map((src, i) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} loading="lazy" alt={tr('رأي طالب {0}', [i + 1])} /></a>)}</div>;
}
