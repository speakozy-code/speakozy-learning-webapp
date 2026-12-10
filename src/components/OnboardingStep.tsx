import React from 'react';
import { useApp } from '../lib/store';
import { Card, Button } from './UI';
import { go } from '../App';
import { markOnboarded, useOnboardingPending } from '../lib/onboarding';
import { tr } from '../lib/i18n';

/** Progress strip shown on the two intro pages while the student has not finished them yet. */
export function OnboardingBanner({ step }: { step: 1 | 2 }) {
  const { user } = useApp();
  if (!useOnboardingPending(user)) return null;
  return <Card style={{ borderColor: 'var(--brand, #1f8f6a)' }}>
    <strong>{tr('خطوة')} {step} {tr('من')} 2</strong>
    <div className="tour-dots" style={{ margin: '.5rem 0 .2rem' }}>{[1, 2].map((k) => <span key={k} className={k <= step ? 'on' : ''} />)}</div>
    <p className="muted" style={{ margin: 0, lineHeight: 1.8 }}>
      {step === 1 ? tr('ابدأ بالاتنين دول: تعرّف علينا الأول، وبعدها شوف إزاي تذاكر صح. بعد كده الموقع كله يفتحلك.')
        : tr('آخر خطوة: شوف الفيديو واقرأ الشرح تحته، وبعدها يفتحلك باقي الموقع.')}
    </p>
  </Card>;
}

/** Button that moves the student on: step 1 → step 2, step 2 → finish and open the site. */
export function OnboardingNext({ step }: { step: 1 | 2 }) {
  const { user } = useApp();
  if (!useOnboardingPending(user) || !user) return null;
  return <Card style={{ textAlign: 'center' }}>
    <div className="row" style={{ justifyContent: 'center' }}>
      {step === 2 && <Button variant="ghost" onClick={() => go('/trial')}>{tr('رجوع')}</Button>}
      <Button onClick={() => { if (step === 1) go('/how-to-study'); else { markOnboarded(user.id); go('/'); } }}>
        {step === 1 ? tr('التالي: اذاكر ازاي') : tr('خلصت، يلا نبدأ')}
      </Button>
    </div>
  </Card>;
}
