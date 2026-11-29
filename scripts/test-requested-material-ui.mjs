import { readStudentSource } from './lib/student-src.mjs';
import { readStyles } from './lib/styles-src.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const layout = readFileSync('src/components/Layout.tsx', 'utf8');
const floating = readFileSync('src/components/layout/FloatingActions.tsx', 'utf8');
const studentHeader = readFileSync('src/components/layout/StudentHeader.tsx', 'utf8');
const css = readStyles();
const student = readStudentSource();
assert.match(floating, /<HelpAssistant \/>/); // the floating WhatsApp button became the help assistant (WhatsApp lives inside its panel)
assert.doesNotMatch(floating, /float-wa/);
assert.doesNotMatch(layout + studentHeader, /wa-top/);
// the WhatsApp shortcut lives only in the floating button, never in the header
assert.doesNotMatch(studentHeader, /wa\.me|WA_LINK|واتساب/);
assert.match(css, /\.float-stack\{position:fixed;bottom:5rem;left:/);
assert.match(css, /\.assist-fab\{/);
assert.match(css, /\.float-stack\.split\{left:\.7rem;right:\.7rem;flex-direction:row/);
for (const label of ['Words', 'Grammar', 'Practice', 'Quiz', 'Words Quiz', 'Grammar Practice', 'Speaking Practice', 'Session Quiz']) assert.ok(student.includes(label), `missing ${label}`);
assert.match(student, /\{\(w\.arabic \|\| w\.meaning\) && <div className="vocab-meaning"/);
assert.doesNotMatch(student, /!enMaterial && <div className="vocab-meaning"/);
console.log('requested material UI checks passed');
const curriculum = readFileSync('src/lib/driveCurriculum.ts', 'utf8');
function entry(id) {
  const match = curriculum.match(new RegExp(`\\{"id":"${id}".*?\\}`));
  assert.ok(match, `missing dictionary entry ${id}`);
  return JSON.parse(match[0]);
}
const broke = entry('dict-l7-s4-broke');
assert.equal(broke.arabic, 'مفلس');
assert.equal(broke.type, 'adjective');
assert.match(broke.examples[0], /Broke Generation/);
assert.match(broke.definitions[0], /little or no money/i);
console.log('contextual dictionary and LTR regression checks passed');

const verifiedDriveTranslations = {
  'dict-l1-s1-listen-to': 'يسمع لـ', 'dict-l1-s2-nurse': 'ممرضة',
  'dict-l1-s4-mobile-phone': 'موبايل', 'dict-l1-s7-clean': 'ينظّف',
  'dict-l1-s3-japan-japanese': 'اليابان / ياباني',
  'dict-l2-s4-look-for': 'يبحث عن', 'dict-l2-s5-clean-up': 'ينظّف',
  'dict-l2-s5-home-sweet-home': 'ما أجمل العودة إلى البيت', 'dict-l2-s6-suit': 'يناسبك',
  'dict-l3-s1-book': 'يحجز', 'dict-l3-s1-change': 'يغيّر', 'dict-l3-s1-early': 'مبكر',
  'dict-l3-s3-return': 'ذهاب وعودة', 'dict-l3-s4-false': 'غير صحيح', 'dict-l3-s4-true': 'صحيح',
  'dict-l4-s2-itinerary': 'برنامج الرحلة وجدولها', 'dict-l4-s5-misleading': 'مضلّل وبيدي انطباع غلط',
  'dict-l9-s7-suit': 'يليق عليه / يبقى حلو عليه', 'dict-l10-s5-cut-in': 'يقطع الدور / يتخطى الطابور',
  'dict-l11-s2-intrinsic': 'داخلي',
};
for (const [id, arabic] of Object.entries(verifiedDriveTranslations)) {
  assert.equal(entry(id).arabic, arabic, `Drive-context translation mismatch for ${id}`);
}
console.log(`${Object.keys(verifiedDriveTranslations).length} Drive-context vocabulary corrections verified`);
