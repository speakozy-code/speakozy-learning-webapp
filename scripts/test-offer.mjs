import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as O from '../src/lib/offer.ts';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('constants: 750 instead of 1500 = 50% off', () => {
  assert.equal(O.OFFER_PRICE, 750); assert.equal(O.LIST_PRICE, 1500); assert.equal(O.DISCOUNT_PERCENT, 50);
});
t('offer ends at the end of 31 December (Cairo) and the banner label says 31 Dec', () => {
  assert.equal(O.offerActive(Date.parse('2026-12-31T23:59:59+02:00')), true);
  assert.equal(O.offerActive(Date.parse('2027-01-01T00:00:00+02:00')), false);
  assert.ok(/٣١/.test(O.offerLastDayLabel()));
});
t('price follows the offer: 750 while it runs, list price after', () => {
  assert.equal(O.currentPrice(Date.parse('2026-12-20T12:00:00+02:00')), 750);
  assert.equal(O.currentPrice(Date.parse('2027-01-02T12:00:00+02:00')), 1500);
});
t('number helpers', () => { assert.equal(O.arNum(1500), '١٬٥٠٠'); assert.equal(O.arNum(750), '٧٥٠'); assert.equal(O.enNum(1500), '1,500'); });
t('theme switches off with the offer', () => {
  assert.equal(O.newYearThemeOn(Date.parse('2026-12-20T12:00:00+02:00')), true);
  assert.equal(O.newYearThemeOn(Date.parse('2027-02-01T12:00:00+02:00')), false);
});

// the old price must not appear in code or visible text (VIP prices are separate and untouched)
const OLD = /(?<![\d,٬.])(999|٩٩٩|1,?500|١٬?٥٠٠)(?![\d])/;
const walk = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'node_modules') walk(p, out); } else if (/\.(tsx?|html)$/.test(f.name)) out.push(p); } return out; };
t('no hand-written old price (999 / 1500) anywhere in src, site or the html pages', () => {
  const files = [...walk('src'), ...walk('site/src'), 'index.html', 'app/index.html'].filter((f) => !f.endsWith('src/lib/offer.ts') && !f.includes('src/lib/i18n/'));
  const bad = [];
  for (const f of files) fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => { if (OLD.test(l) && !/^\s*\/\//.test(l)) bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 90)}`); });
  assert.deepEqual(bad.filter((b) => !/driveCurriculum|curriculum\.ts|content\//.test(b)), []);
});
t('New Year CSS is fully scoped to html[data-ny] (flag off = no trace)', () => {
  const strip = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '');
  const siteCss = fs.readFileSync('site/src/index.css', 'utf8');
  const part = siteCss.slice(siteCss.indexOf('/* ===== New Year theme'));
  assert.ok(part.length > 200);
  for (const css of [part, fs.readFileSync('src/styles/14-new-year.css', 'utf8')]) {
    // every selector list (outside @media bodies it is the top level) must start with html[data-ny]
    const sels = [...strip(css).matchAll(/(?:^|[}\n])\s*([^{}@\n][^{}]*)\{/g)].map((m) => m[1].trim()).filter((x) => x && !x.startsWith('@') && !x.startsWith('--') && x !== 'to' && x !== 'from');
    const bad = sels.filter((x) => x.split(',').some((p) => !p.trim().startsWith('html[data-ny]')));
    assert.deepEqual(bad.slice(0, 5), []);
  }
});
console.log(`${n} offer checks passed`);

// ---- free trial for new accounts ----
{
  const { withTrial } = await import('../src/lib/domain.ts');
  const { TRIAL_FROM, TRIAL_DAYS } = await import('../src/lib/offer.ts');
  const start = Date.parse(TRIAL_FROM) + 3600e3;
  const u = { role: 'student', subscribed: false, createdAt: new Date(start).toISOString() };
  const day = 86400000;
  if (!withTrial(u, start + 4 * day).trial) throw new Error('trial should be on in day 5');
  if (withTrial(u, start + TRIAL_DAYS * day + 1).trial) throw new Error('trial should end after TRIAL_DAYS');
  if (withTrial({ ...u, createdAt: '2026-01-01T00:00:00.000Z' }, start).trial) throw new Error('old accounts get no trial');
  if (withTrial({ ...u, subscriptionEnd: '2026-12-01' }, start).trial) throw new Error('past subscribers get no trial');
  if (withTrial({ ...u, subscribed: true }, start).trial) throw new Error('subscribers are not on trial');
  console.log('trial checks passed');
}
