import { tr } from '../lib/i18n';
import { FEEDBACK_QUOTES } from '../lib/feedbackQuotes';

/** Students' real feedback as text cards (no screenshots). */
export function FeedbackGallery() {
  return <div className="feedback-quotes">
    {FEEDBACK_QUOTES.map((q, i) => <figure key={i} className="feedback-quote">
      <blockquote dir={q.en ? 'ltr' : 'rtl'} className={q.en ? 'en' : undefined}>{q.text}</blockquote>
      <figcaption>{tr('طالب في Speakozy')}</figcaption>
    </figure>)}
  </div>;
}
