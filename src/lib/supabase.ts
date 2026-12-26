import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string) || 'https://jhcaqlhzfavpjqukaamu.supabase.co';
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || 'sb_publishable_eOd1KcmZDtyduIFaYB0M7A_Y2bhSohK';

export const isSupabase = Boolean(url && anon);
export const sb = isSupabase ? createClient(url, anon) : null;
const DOC_ID = 'academy/main';
const STUDENT_KEYS = ['progress', 'attempts', 'taskCompletions', 'savedWords', 'notificationReads'];
const STUDENT_IGNORED = ['logs', 'dictionary', 'notifications', 'certificates', 'users', 'levels', 'sessions', 'questions', 'settings', 'tasks', 'grammarNotes', 'testimonials', 'listenClips'];

async function currentRole(): Promise<'admin' | 'student' | null> {
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: role, error } = await sb.rpc('my_role');
  if (error) return null;
  return (role as 'admin' | 'student' | null) || null;
}

async function studentKey(): Promise<string | null> {
  if (!sb) return null;
  const { data } = await sb.rpc('my_student_key');
  return (data as string) || null;
}

export async function sbSignIn(email: string, password: string) {
  if (!sb) throw new Error('supabase-not-configured');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Google sign-in / sign-up. Supabase redirects back to this same page; the session is picked up on load. */
export async function sbSignInWithGoogle() {
  if (!sb) throw new Error('supabase-not-configured');
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, queryParams: { prompt: 'select_account' } } });
  if (error) throw error;
}

export async function sbSignUp(name: string, email: string, password: string) {
  if (!sb) throw new Error('supabase-not-configured');
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } });
  if (error) throw error;
  const uid = data.user?.id;
  // without a session (email confirmation on) the profile is created at first sign-in by sbEnsureProfile
  if (!uid || !data.session) throw new Error('Confirm your email, then sign in');
  const profile = await sb.rpc('signup_student', { p_name: name, p_email: email, p_uid: uid });
  if (profile.error) throw profile.error;
}

export async function sbCurrentUserId(): Promise<string | null> {
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user?.id || null;
}

export async function sbCurrentAuth(): Promise<{ id: string; email: string } | null> {
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: (data.user.email || '').toLowerCase() };
}

/** The saved sign-in, read from this device (no network call). */
export async function sbSession(): Promise<{ id: string; email: string } | null> {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  const u = data.session?.user;
  return u ? { id: u.id, email: (u.email || '').toLowerCase() } : null;
}

export async function sbEnsureProfile(): Promise<void> {
  if (!sb) return;
  const { data } = await sb.auth.getUser();
  const user = data.user;
  if (!user?.email) return;
  const name = (user.user_metadata?.name || user.user_metadata?.full_name || 'Student') as string;
  const { error } = await sb.rpc('signup_student', { p_name: name, p_email: user.email, p_uid: user.id });
  if (error) throw error;
}

/** True when the page was opened from a password-reset email link (captured before the client strips the hash). */
export const openedFromRecoveryLink = typeof window !== 'undefined' && /type=recovery/.test(window.location.hash);

export async function sbSendPasswordReset(email: string): Promise<void> {
  if (!sb) throw new Error('supabase-not-configured');
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) throw error;
}

export function sbOnPasswordRecovery(cb: () => void): () => void {
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') cb(); });
  return () => data.subscription.unsubscribe();
}

export async function sbSignOut() {
  if (sb) await sb.auth.signOut();
}

export async function sbSaveMyProfile(updates: { avatar?: string; name?: string; phone?: string; gender?: 'male' | 'female' }): Promise<void> {
  if (!sb) return;
  const { error } = await sb.rpc('save_my_profile', { p_updates: updates });
  if (error) throw error;
}

export async function sbChangePassword(newPassword: string): Promise<void> {
  if (!sb) throw new Error('supabase-not-configured');
  const { error } = await sb.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// كتابة سريعة بسفرة واحدة للخادم — من غير تحميل المستند كله.
export async function sbUpsertRecord(collectionName: string, record: any): Promise<void> {
  if (!sb) return;
  const { error } = await sb.rpc('upsert_student_record', { p_key: collectionName, p_record: record });
  if (error) throw error;
}

// تصحيح الكويزات على الخادم: المتصفح يبعت الإجابات بس، والخادم بيصحّح ويسجّل المحاولات والنقط.
export async function sbGradeQuiz(session: string, kind: 'word' | 'grammar' | 'quiz' | 'pron', answers: Record<string, string>): Promise<{ score: number; max: number; points: number; firstTime: boolean; marks: Record<string, boolean> }> {
  if (!sb) throw new Error('not connected');
  const { data, error } = await sb.rpc('grade_quiz', { p_session: session, p_kind: kind, p_answers: answers });
  if (error) throw error;
  return data as any;
}

// امتحان الليفل (سيشن 8): التصحيح والقفل على الخادم.
export async function sbGradeExam(level: string, answers: Record<string, string>): Promise<{ score: number; max: number; points: number; firstTime: boolean; marks: Record<string, boolean> }> {
  if (!sb) throw new Error('not connected');
  const { data, error } = await sb.rpc('grade_level_exam', { p_level: level, p_answers: answers });
  if (error) throw error;
  return data as any;
}

/** Admin: replaces all the lessons with a file made by scripts/build-lessons.mjs. */
export async function sbPublishLessons(version: string, parts: unknown[]): Promise<number> {
  if (!sb) throw new Error('not connected');
  const { data, error } = await sb.rpc('publish_lessons', { p_version: version, p_parts: parts });
  if (error) throw error;
  return data as number;
}

export async function sbDeleteRecord(collectionName: string, id: string): Promise<void> {
  if (!sb) return;
  const { error } = await sb.rpc('delete_student_record', { p_key: collectionName, p_id: id });
  if (error) throw error;
}

export async function sbLoadDoc(): Promise<any> {
  if (!sb) return {};
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return {};
  const { data, error } = await sb.rpc('load_session_state', { p_doc_id: DOC_ID });
  if (error) throw error;
  const doc = (data && typeof data === 'object' ? data : {}) as any;
  if (!Array.isArray(doc.users) || !Array.isArray(doc.levels)) throw new Error('invalid academy data');
  return doc;
}

export async function sbSaveDoc(doc: any): Promise<void> {
  if (!sb) return;
  const { error } = await sb.rpc('save_academy_state', { p_doc_id: DOC_ID, p_data: doc });
  if (error) throw error;
}

export async function sbLoadAll(keys: string[]): Promise<Record<string, any[]>> {
  const doc = await sbLoadDoc();
  const out: Record<string, any[]> = {};
  keys.forEach((k) => { out[k] = Array.isArray(doc[k]) ? doc[k] : []; });
  return out;
}

// Fallback path (before the SQL migration is applied): serialize whole-document
// read-modify-write cycles so a client's own edits never overwrite each other.
let docQueue: Promise<unknown> = Promise.resolve();
const queued = <T,>(fn: () => Promise<T>): Promise<T> => {
  const run = docQueue.then(fn, fn);
  docQueue = run.catch(() => undefined);
  return run;
};
const rpcMissing = (e: any) => !!e && (e.code === 'PGRST202' || e.code === '42883' || /could not find the function/i.test(e.message || ''));

export async function sbWrite(collectionName: string, id: string, record: any) {
  if (!sb) return;
  const role = await currentRole();
  if (role === 'student') {
    if (collectionName === 'scores') {
      const { error } = await sb.rpc('save_student_scores', { p_doc_id: DOC_ID, p_records: [record] });
      if (error) throw error;
      return;
    }
    if (!STUDENT_KEYS.includes(collectionName) || STUDENT_IGNORED.includes(collectionName)) return;
    const key = await studentKey();
    if (!key) return;
    const doc = await sbLoadDoc();
    const list: any[] = (doc[collectionName] || []).filter((x: any) => x && x.studentId === key);
    const idx = list.findIndex((x) => x && x.id === id);
    if (idx >= 0) list[idx] = record; else list.push(record);
    const { error } = await sb.rpc('save_student_state', { p_doc_id: DOC_ID, p_data: { [collectionName]: list } });
    if (error) throw error;
    return;
  }
  const { error: rpcErr } = await sb.rpc('admin_upsert_record', { p_key: collectionName, p_record: record });
  if (!rpcErr) return;
  if (!rpcMissing(rpcErr)) throw rpcErr;
  await queued(async () => {
    const doc = await sbLoadDoc();
    const list: any[] = Array.isArray(doc[collectionName]) ? doc[collectionName] : [];
    const idx = list.findIndex((x) => x && x.id === id);
    if (idx >= 0) list[idx] = record; else list.push(record);
    doc[collectionName] = list;
    await sbSaveDoc(doc);
  });
}

export async function sbDelete(collectionName: string, id: string) {
  if (!sb) return;
  const role = await currentRole();
  if (role === 'student') {
    if (!STUDENT_KEYS.includes(collectionName)) return;
    const key = await studentKey();
    if (!key) return;
    const doc = await sbLoadDoc();
    const list: any[] = (doc[collectionName] || []).filter((x: any) => x && x.studentId === key && x.id !== id);
    const { error } = await sb.rpc('save_student_state', { p_doc_id: DOC_ID, p_data: { [collectionName]: list } });
    if (error) throw error;
    return;
  }
  const { error: rpcErr } = await sb.rpc('admin_delete_record', { p_key: collectionName, p_id: id });
  if (!rpcErr) return;
  if (!rpcMissing(rpcErr)) throw rpcErr;
  await queued(async () => {
    const doc = await sbLoadDoc();
    doc[collectionName] = (doc[collectionName] || []).filter((x: any) => x && x.id !== id);
    await sbSaveDoc(doc);
  });
}

export async function sbSaveSettings(settings: any): Promise<void> {
  await queued(async () => { const doc = await sbLoadDoc(); doc.settings = settings; await sbSaveDoc(doc); });
}
