import { useEffect, useState } from 'react';
import { Card } from './UI';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import { getLang, setLang, tr, type Lang } from '../lib/i18n';

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T | ''; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return <div className="setting"><h3>{label}</h3>
    <div className="segmented" role="group" aria-label={label}>{options.map((o) => <button key={o.id} type="button" aria-pressed={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>{o.label}</button>)}</div>
  </div>;
}

export function GenderPick({ value, onChange }: { value: 'male' | 'female' | ''; onChange: (v: 'male' | 'female') => void }) {
  return <Segmented<'male' | 'female'> label={tr('ولد ولا بنت؟')} value={value} onChange={onChange} options={[{ id: 'male', label: tr('ولد') }, { id: 'female', label: tr('بنت') }]} />;
}

/** Theme and app language, chosen from "حسابي". */
export function AppSettings() {
  const [theme, setT] = useState<Theme>(getTheme());
  useEffect(() => {
    const sync = () => setT(getTheme());
    window.addEventListener('speakozy-theme', sync);
    return () => window.removeEventListener('speakozy-theme', sync);
  }, []);
  return <Card className="settings-card">
    <Segmented<Theme> label={tr('الشكل')} value={theme} onChange={setTheme} options={[{ id: 'light', label: tr('فاتح') }, { id: 'dark', label: tr('داكن') }]} />
    <Segmented<Lang> label={tr('لغة التطبيق')} value={getLang()} onChange={setLang} options={[{ id: 'ar', label: 'العربية' }, { id: 'en', label: 'English' }]} />
    <small className="muted">{tr('محتوى الدروس بيفضل إنجليزي، ومعاني الكلمات بتفضل عربي في اللغتين.')}</small>
  </Card>;
}
