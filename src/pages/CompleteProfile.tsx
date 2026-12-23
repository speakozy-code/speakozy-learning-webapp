import React, { useState } from 'react';
import { useApp } from '../lib/store';
import { Button, Field } from '../components/UI';
import { GenderPick } from '../components/Settings';
import { isFullName, isValidPhone } from '../lib/profileRules';
import { tr } from '../lib/i18n';

/** Blocks the app until the student has a two-part name and a valid phone (also for Google sign-ups). */
export default function CompleteProfile() {
  const { user, saveProfile, logout } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [gender, setGender] = useState<'male' | 'female' | ''>(user?.gender || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!isFullName(name)) { setError(tr('اكتب اسمك الكامل (اسم أول واسم تاني)')); return; }
    if (!isValidPhone(phone)) { setError(tr('رقم الموبايل: لو مصري اكتبه 01xxxxxxxxx، ولو من دولة تانية لازم يبدأ بـ + وكود الدولة (مثال: +966501234567)')); return; }
    if (!gender) { setError(tr('اختار ولد أو بنت')); return; }
    setBusy(true);
    try { await saveProfile({ name: name.trim().replace(/\s+/g, ' '), phone: phone.trim().replace(/\s+/g, ' '), gender }); }
    catch { setError(tr('مش قادرين نحفظ بياناتك، جرّب تاني')); }
    finally { setBusy(false); }
  }
  return <div className="auth"><div className="auth-panel"><div className="auth-card">
    <h2>{tr('كمّل بياناتك')}</h2>
    <p className="muted">{tr('اكتب اسمك الثنائي ورقم موبايلك واختار ولد أو بنت عشان تكمّل في Speakozy.')}</p>
    <form onSubmit={submit}>
      <GenderPick value={gender} onChange={setGender} />
      <Field label={tr('الاسم')}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('اسمك')} required autoComplete="name" /></Field>
      <Field label={tr('رقم الموبايل')}><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={tr('01xxxxxxxxx أو +966501234567')} required inputMode="tel" autoComplete="tel" dir="ltr" style={{ textAlign: 'right' }} /></Field>
      {error && <div className="result-bad" style={{ marginBottom: '.8rem' }}>{error}</div>}
      <Button type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? tr('لحظة...') : tr('حفظ ومتابعة')}</Button>
    </form>
    <button type="button" className="icon-btn" style={{ marginTop: '.8rem' }} onClick={() => { void logout(); }}>{tr('تسجيل الخروج')}</button>
  </div></div></div>;
}
