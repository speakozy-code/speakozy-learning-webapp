import { sb, sbCurrentUserId } from './supabase';

const BUCKET = 'speaking-recordings';
export type Recording = { id: string; user_id: string; student_id: string | null; session_id: string; question_index: number; question: string; path: string; mime: string | null; duration_s: number | null; created_at: string };

const ext = (mime: string) => (mime.includes('mp4') || mime.includes('m4a') ? 'm4a' : mime.includes('ogg') ? 'ogg' : mime.includes('mpeg') ? 'mp3' : mime.includes('wav') ? 'wav' : 'webm');

/** Saves one recording to the signed-in student's account. Throws if not signed in or the upload fails. */
export async function saveRecording(sessionId: string, questionIndex: number, question: string, blob: Blob, durationS: number): Promise<Recording> {
  if (!sb) throw new Error('not-configured');
  const uid = await sbCurrentUserId();
  if (!uid) throw new Error('not-signed-in');
  const mime = (blob.type || 'audio/webm').split(';')[0];
  const path = `${uid}/${sessionId}/${questionIndex}-${Date.now()}.${ext(mime)}`;
  const up = await sb.storage.from(BUCKET).upload(path, blob, { contentType: mime, upsert: false });
  if (up.error) throw up.error;
  const ins = await sb.from('speaking_recordings').insert({ session_id: sessionId, question_index: questionIndex, question, path, mime, duration_s: Math.round(durationS) }).select('*').single();
  if (ins.error) { await sb.storage.from(BUCKET).remove([path]); throw ins.error; }
  return ins.data as Recording;
}

export async function listMyRecordings(sessionId: string): Promise<Recording[]> {
  if (!sb) return [];
  const uid = await sbCurrentUserId();
  if (!uid) return [];
  const { data } = await sb.from('speaking_recordings').select('*').eq('user_id', uid).eq('session_id', sessionId).order('created_at', { ascending: false });
  return (data as Recording[]) || [];
}

/** Admin: newest recordings from all students (RLS lets only admins see other students' rows). */
export async function listAllRecordings(limit = 200): Promise<Recording[]> {
  if (!sb) return [];
  const { data } = await sb.from('speaking_recordings').select('*').order('created_at', { ascending: false }).limit(limit);
  return (data as Recording[]) || [];
}

export async function recordingUrl(path: string): Promise<string> {
  if (!sb) return '';
  const { data } = await sb.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl || '';
}

export async function deleteRecording(r: Recording): Promise<void> {
  if (!sb) return;
  await sb.storage.from(BUCKET).remove([r.path]);
  await sb.from('speaking_recordings').delete().eq('id', r.id);
}
