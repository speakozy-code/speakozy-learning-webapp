// Server-side answer key of the level assessments (session 8), hashes only: node scripts/build-exam-key.mjs > key.sql
import './load-lessons.mjs';
import { createHash } from 'node:crypto';
import { LEVEL_EXAMS } from '../src/lib/content/levelExams.ts';
import { examQuestions } from '../src/lib/levelExam.ts';

const h8 = (x) => createHash('md5').update(x).digest('hex').slice(0, 8);
const lines = Object.keys(LEVEL_EXAMS).map((id) => {
  const rows = examQuestions(id).map((q) => [h8(q.id), h8(String(q.correct).trim().toLowerCase())]);
  if (new Set(rows.map((r) => r[0])).size !== rows.length) throw new Error(`hash collision in ${id}`);
  return `${id}|${rows.map((r) => r.join('')).join(',')}`;
});
console.log(`delete from public.answer_key where kind = 'exam';
insert into public.answer_key(session_id, kind, qh, ah)
select split_part(l,'|',1), 'exam', left(e,8), substr(e,9,8)
from unnest(string_to_array($k$
${lines.join('\n')}
$k$, E'\\n')) as l, unnest(string_to_array(split_part(l,'|',2), ',')) as e where l <> '';`);
