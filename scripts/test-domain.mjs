// اختبارات منطق المجال - تعمل مباشرة على ملف TypeScript بفضل type stripping في Node الحديث
import { readStudentSource } from './lib/student-src.mjs';
import assert from 'node:assert/strict';
import { gradeQuestion, sessionStatus, levelProgress, canOpenLevel, sessionOpen, totalScore, leaderboard, addScoreOnce, uid, proportionalScore, scoreRule } from '../src/lib/domain.ts';
import { priorFor } from '../src/lib/review.ts';
import { schedule, dueWords } from '../src/lib/srs.ts';
import { levelFullyOpen } from '../src/lib/domain.ts';
import { subscriptionExpired, withExpiry, extendEnd, withCurrentLevel, pickableLevels, scoreLevelId, levelScore, engagementProgress } from '../src/lib/domain.ts';
import { readFileSync } from 'node:fs';
import { seedData } from '../src/lib/seed.ts';
import { blockedBy } from '../src/lib/sessionDone.ts';
import { needsProfileCompletion } from '../src/lib/profileRules.ts';
import { getBank } from '../src/lib/questionBank.ts';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok -', name); };

t('تصحيح اختيار متعدد', () => {
  const q = { type: 'mcq', points: 10, correct: 'تشرفت بمقابلتك', options: [], id:'', sessionId:'', levelId:'', scope:'word', prompt:'' };
  assert.equal(gradeQuestion(q, 'تشرفت بمقابلتك').score, 10);
  assert.equal(gradeQuestion(q, 'غلط').score, 0);
});
t('الإجابة الكتابية بتتحسب أوتوماتيك من غير مراجعة', () => {
  const q = { type: 'short', points: 20, correct: '', options: [], id:'', sessionId:'', levelId:'', scope:'session', prompt:'' };
  assert.deepEqual(gradeQuestion(q, 'Hi, I am Mariem'), { score: 20, auto: true });
  assert.deepEqual(gradeQuestion(q, ''), { score: 0, auto: true });
});
t('ترتيب الكلمات', () => {
  const q = { type: 'order', points: 15, correct: ['Can','I','have'], options: [], id:'', sessionId:'', levelId:'', scope:'session', prompt:'' };
  assert.equal(gradeQuestion(q, 'Can|I|have').score, 15);
  assert.equal(gradeQuestion(q, 'I|Can|have').score, 0);
});
t('حالة الجلسة تتبع الإكمال والاعتماد', () => {
  const s = { id:'s1', levelId:'l1', order:1, title:'', topic:'', dueAt:'', sections:[{id:'a',title:'',body:''},{id:'b',title:'',body:''}] };
  const base = { users:[], levels:[], sessions:[s], questions:[], attempts:[], progress:[], tasks:[], taskCompletions:[], notifications:[], scores:[], savedWords:[], dictionary:[], certificates:[], logs:[], settings:{ scoreRules:{}, leaderboard:{enabled:true,nameMode:'first',period:'weekly',hidden:[]}, quizDefaults:{attempts:2,passScore:70,durationMin:10}, reminders:{inactivityDays:3,reminderHours:24} } };
  assert.equal(sessionStatus(base, s, 'stu').key, 'locked');
  base.progress.push({ id:'p1', studentId:'stu', sessionId:'s1', sectionId:'a', completedAt:'' });
  assert.equal(sessionStatus(base, s, 'stu').key, 'progress');
  base.attempts.push({ id:'a1', studentId:'stu', sessionId:'s1', questionId:'q', answer:'', autoScore:0, maxScore:10, status:'pending', createdAt:'' });
  assert.equal(sessionStatus(base, s, 'stu').key, 'done');
  base.attempts[0].status = 'approved';
  assert.equal(sessionStatus(base, s, 'stu').key, 'approved');
  assert.equal(levelProgress(base, 'l1', 'stu'), 100);
});
t('الطالب بيدخل سيشنات مستواه بس، والباقي عناوين', () => {
  const levels = [{ id: 'l1', order: 1 }, { id: 'l7', order: 7 }, { id: 'l8', order: 8 }];
  const u = { id: 'u', role: 'student', active: true, subscribed: true, levelId: 'l7', maxLevelId: 'l7' };
  assert.equal(canOpenLevel(u, levels[0], levels), true); // the level is listed
  assert.equal(sessionOpen(u, { id: 's', levelId: 'l7', order: 4 }, levels), true);
  for (const levelId of ['l1', 'l8']) for (const order of [1, 2]) assert.equal(sessionOpen(u, { id: 's', levelId, order }, levels), false);
});
t('الليفلات الإضافية والسابقة مفتوحة زيادة عن المستوى، والنطاق القديم لسه شغال', () => {
  const levels = [1, 2, 3, 4, 5].map((o) => ({ id: 'l' + o, order: o }));
  const u = { id: 'u', role: 'student', subscribed: true, levelId: 'l3', maxLevelId: 'l3', extraLevelIds: ['l5'], pastLevelIds: ['l2'] };
  assert.deepEqual(pickableLevels(u, levels).map((l) => l.id), ['l2', 'l3', 'l5']);
  assert.equal(sessionOpen(u, { levelId: 'l5', order: 3 }, levels), true);
  assert.equal(sessionOpen(u, { levelId: 'l4', order: 1 }, levels), false);
  assert.deepEqual(pickableLevels({ role: 'student', levelId: 'l2', maxLevelId: 'l4' }, levels).map((l) => l.id), ['l2', 'l3', 'l4']);
});
t('غير المشترك: أول سيشن من مستواه بس', () => {
  const levels = [{ id: 'l1', order: 1 }, { id: 'l2', order: 2 }];
  const u = { id: 'u', role: 'student', subscribed: false, levelId: 'l1', maxLevelId: 'l1', extraLevelIds: ['l2'], pastLevelIds: ['l2'] };
  assert.equal(sessionOpen(u, { levelId: 'l1', order: 1 }, levels), true);
  assert.equal(sessionOpen(u, { levelId: 'l1', order: 2 }, levels), false);
  assert.equal(sessionOpen(u, { levelId: 'l2', order: 1 }, levels), true); // the first session of every level
  assert.equal(sessionOpen(u, { levelId: 'l2', order: 2 }, levels), false);
});
t('سيشن جديدة مابتفتحش غير لما اللي قبلها تخلص (كلمات + كل الكويزات)', () => {
  const data = { ...seedData(), progress: [], attempts: [] };
  const user = { id: 'stu-1', role: 'student' };
  const [s1, s2] = data.sessions.filter((s) => s.levelId === 'l1').sort((a, b) => a.order - b.order);
  assert.equal(blockedBy(data, s1, user), null);
  assert.equal(blockedBy(data, s2, user)?.id, s1.id);
  assert.equal(blockedBy(data, s2, { ...user, role: 'admin' }), null);
  const started = { ...data, progress: [{ studentId: 'stu-1', sessionId: s2.id, sectionId: 'word:x' }] };
  assert.equal(blockedBy(started, s2, user), null, 'a started session is never closed again');
  const bank = getBank(data).get(s1.id);
  const words = data.dictionary.filter((w) => (w.sessionIds || []).includes(s1.id));
  const att = (questionId) => ({ studentId: 'stu-1', sessionId: s1.id, questionId, answer: 'x', autoScore: 0, status: 'rejected' });
  const noQuiz = { ...data, progress: words.map((w) => ({ studentId: 'stu-1', sessionId: s1.id, sectionId: `word:${w.word.toLowerCase()}` })) };
  assert.equal(blockedBy(noQuiz, s2, user)?.id, s1.id, 'words alone are not enough');
  const all = { ...noQuiz, attempts: [...bank.words.map((q) => att(`wordquiz:${s1.id}:${q.id}`)), ...bank.grammar.map((q) => att(`gq:${s1.id}:${q.id}`)), ...bank.session.map((q) => att(q.id))] };
  assert.equal(blockedBy(all, s2, user), null);
});
t('الحساب الجديد لازم يختار ولد أو بنت، والقديم مابيتقفلش', () => {
  const u = { role: 'student', name: 'Sara Ali', phone: '01012345678', createdAt: '2026-12-25T10:00:00Z' };
  assert.equal(needsProfileCompletion(u), true);
  assert.equal(needsProfileCompletion({ ...u, gender: 'female' }), false);
  assert.equal(needsProfileCompletion({ ...u, createdAt: '2026-12-01T10:00:00Z' }), false);
  assert.equal(needsProfileCompletion({ ...u, gender: 'male', phone: '' }), true);
});
t('النقاط لا تُحتسب مرتين لنفس النشاط', () => {
  const d = { scores:[], settings:{} };
  assert.equal(addScoreOnce(d, {studentId:'u',source:'study',points:10,refId:'x'}), true);
  assert.equal(addScoreOnce(d, {studentId:'u',source:'study',points:10,refId:'x'}), false);
  assert.equal(totalScore(d, 'u'), 10);
});
t('اللوحة تخفي الطلاب الموقوفين والمخفيين', () => {
  const d = { users:[
    {id:'a',name:'مريم أحمد',role:'student',active:true},
    {id:'b',name:'يوسف مصطفى',role:'student',active:false},
    {id:'c',name:'نور علي',role:'student',active:true},
  ], scores:[{studentId:'a',points:5,refId:'1'},{studentId:'c',points:9,refId:'2'}], settings:{ leaderboard:{enabled:true,nameMode:'first',period:'weekly',hidden:['c']} } };
  const b = leaderboard(d);
  assert.equal(b.length, 1);
  assert.equal(b[0].name, 'مريم');
  assert.equal(b[0].points, 5);
});
t('معرّف فريد', () => { assert.notEqual(uid(), uid()); });

// ---- نظام النقاط: مفيش نقاط مجانية ----
const student = readStudentSource();
const fnBody = (name) => { const i = student.indexOf(`async function ${name}(`); assert.ok(i > 0, name); return student.slice(i, student.indexOf('\n  }\n', i)); };
t('نقاط نسبية: كل صح = كل النقاط', () => assert.equal(proportionalScore(10, 10, 10), 10));
t('نقاط نسبية: نص الدرجة = نص النقاط', () => assert.equal(proportionalScore(5, 10, 10), 5));
t('نقاط نسبية: صفر = صفر نقاط', () => assert.equal(proportionalScore(0, 10, 10), 0));
t('نقاط نسبية: لا تتخطى الحد الأقصى ولا تقل عن صفر', () => { assert.equal(proportionalScore(99, 10, 10), 10); assert.equal(proportionalScore(-3, 10, 10), 0); assert.equal(proportionalScore(5, 0, 10), 0); });
t('markWord() مفيهاش نقاط مجانية', () => assert.ok(!fnBody('markWord').includes('grantScore')));
t('كل كويز نقاطه نسبية، والتاسكات من غير نقاط', () => { assert.ok(fnBody('submitQuiz').includes('proportionalScore')); assert.ok(!fnBody('toggle').includes('grantScore')); });
t('قواعد النقاط الجديدة ليها قيم افتراضية', () => { for (const k of ['taskPending', 'taskApproved', 'speakingExercise', 'writingExercise']) assert.ok(scoreRule({}, k) > 0, k); assert.equal(scoreRule({ taskApproved: 9 }, 'taskApproved'), 9); });
t('نفس النشاط لا يتحسب مرتين (اعتماد التاسك)', () => {
  const d = { scores: [] };
  assert.equal(addScoreOnce(d, { studentId: 'a', source: 'task', points: 5, refId: 'task-approved-t1' }), true);
  assert.equal(addScoreOnce(d, { studentId: 'a', source: 'task', points: 5, refId: 'task-approved-t1' }), false);
  assert.equal(d.scores.length, 1);
});


t('مراجعة الكويز: محاولة واحدة وتظهر الإجابات والغلطات', () => {
  const qs = [{ id: 'q1', points: 10, correct: 'a' }, { id: 'q2', points: 10, correct: 'b' }];
  const data = { attempts: [
    { studentId: 's1', questionId: 'q1', answer: 'a', autoScore: 10, status: 'approved' },
    { studentId: 's1', questionId: 'q2', answer: 'x', autoScore: 0, status: 'rejected' },
    { studentId: 's2', questionId: 'q1', answer: 'z', autoScore: 0, status: 'rejected' },
  ] };
  const p = priorFor(data, 's1', qs, (q) => [q.id]);
  assert.equal(p.score, 10); assert.equal(p.max, 20);
  assert.equal(p.marks.q1, true); assert.equal(p.marks.q2, false); assert.equal(p.answers.q2, 'x');
  assert.equal(priorFor(data, 's3', qs, (q) => [q.id]), null);
});

t('نطاق الليفلات: كل اللي بين أول وآخر ليفل مفتوح للمشترك', () => {
  const lv = [1, 2, 3, 4, 5].map((o) => ({ id: 'l' + o, order: o }));
  const u = { role: 'student', subscribed: true, levelId: 'l1', maxLevelId: 'l4' };
  assert.deepEqual(lv.map((l) => levelFullyOpen(u, l, lv)), [true, true, true, true, false]);
  assert.equal(levelFullyOpen({ ...u, subscribed: false }, lv[1], lv), false);
});


t('المراجعة المتباعدة (Anki): الفاصل بيكبر والنسيان بيرجّع الكلمة بسرعة', () => {
  const now = Date.UTC(2026, 0, 1);
  const a = schedule({}, 'good', now);            // new card, Good → 1 day
  assert.equal(a.interval, 1);
  const b = schedule(a, 'good', now);             // second Good → grows by ease
  assert.ok(b.interval >= 2 && b.reps === 2);
  const c = schedule(b, 'easy', now);
  assert.ok(c.interval > b.interval && c.ease > b.ease);
  const lapse = schedule(c, 'again', now);        // forgot → back in 10 minutes, ease drops
  assert.equal(lapse.interval, 0); assert.equal(lapse.lapses, 1); assert.ok(lapse.ease < c.ease);
  assert.equal(new Date(lapse.nextReview).getTime() - now, 10 * 60000);
  const iso = new Date(now).toISOString();
  assert.equal(dueWords([{ nextReview: undefined }, { nextReview: '2025-12-31' }, { nextReview: '2026-02-01' }], iso).length, 2);
});

t('انتهاء الاشتراك تلقائي بعد آخر يوم', () => {
  const u = { role: 'student', subscribed: true, subscriptionEnd: '2026-03-10' };
  assert.equal(subscriptionExpired(u, '2026-03-10'), false);   // the end date is still a valid day
  assert.equal(subscriptionExpired(u, '2026-03-11'), true);
  assert.equal(withExpiry({ ...u, subscriptionEnd: '2999-01-01' }).subscribed, true); assert.equal(withExpiry({ ...u, subscriptionEnd: '2020-01-01' }).subscribed, false);
  assert.equal(subscriptionExpired({ role: 'student', subscribed: true }, '2030-01-01'), false);  // no date = open
  assert.equal(subscriptionExpired({ role: 'admin', subscriptionEnd: '2020-01-01' }, '2026-01-01'), false);
  assert.equal(extendEnd('2026-03-10', 30, '2026-03-20'), '2026-04-19'); // expired → from today
  assert.equal(extendEnd('2026-04-01', 30, '2026-03-20'), '2026-05-01'); // still active → from the end date
});

t('المستوى الحالي: النقاط والتقدم على المستوى المختار بس', () => {
  const levels = [1, 2, 3, 4, 5, 6].map((n) => ({ id: 'l' + n, order: n, title: 'L' + n, description: '', active: true }));
  const u = { id: 'u1', role: 'student', levelId: 'l4', maxLevelId: 'l6', currentLevelId: 'l6' };
  const v = withCurrentLevel(u, levels);
  assert.equal(v.levelId, 'l6'); assert.equal(v.rangeStartId, 'l4');
  assert.equal(withCurrentLevel({ ...u, currentLevelId: 'l2' }, levels).levelId, 'l4'); // outside his range: ignored
  assert.deepEqual(pickableLevels(u, levels).map((l) => l.id), ['l4', 'l5', 'l6']);
  assert.equal(levelFullyOpen(v, levels[3], levels), true); // range still starts at l4
  const data = {
    levels, users: [], dictionary: [], progress: [], attempts: [],
    sessions: [{ id: 'l4-s1', levelId: 'l4', order: 1 }, { id: 'l6-s1', levelId: 'l6', order: 1 }],
    tasks: [{ id: 't4', active: true, targetType: 'level', targetId: 'l4' }, { id: 't6a', active: true, targetType: 'level', targetId: 'l6' }, { id: 't6b', active: true, targetType: 'all', sessionIds: ['l6-s1'] }],
    listenClips: [{ id: 'c6', levelId: 'l6', active: true }],
    taskCompletions: [{ taskId: 't6a', studentId: 'u1', status: 'pending' }, { taskId: 'shadow-c6', studentId: 'u1', status: 'approved' }, { taskId: 't6b', studentId: 'u1', status: 'rejected' }],
    scores: [
      { studentId: 'u1', refId: 'sessionquiz-l4-s1-u1', points: 30 },
      { studentId: 'u1', refId: 'sessionquiz-l6-s1-u1', points: 20 },
      { studentId: 'u1', refId: 'shadow-line-c6-3-u1', points: 1 },
      { studentId: 'u1', refId: 'shadow-done-c6-u1', points: 10 },
      { studentId: 'u1', refId: 'task-approved-t6a', points: 5 },
      { studentId: 'u1', refId: 'approved-speaking:l6-s1:2-u1', points: 5 },
      { studentId: 'u1', refId: 'exam-l4-u1', points: 50 },
    ],
  };
  assert.equal(scoreLevelId(data, data.scores[2]), 'l6');
  assert.equal(levelScore(data, 'u1', 'l6'), 41);
  assert.equal(levelScore(data, 'u1', 'l4'), 80);
  // l6: 1 session*5 + exam 1 + 2 tasks + 1 clip = 9 items; done = task t6a (pending counts) + clip = 2
  assert.equal(engagementProgress(data, 'l6', 'u1'), Math.round((2 / 9) * 100));
  assert.equal(engagementProgress(data, 'l4', 'u1'), 0);
});

console.log(`\n${pass} tests passed`);
