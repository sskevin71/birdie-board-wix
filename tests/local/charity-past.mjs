// DESK-003 step 2: organizers' Past sponsors bar (block bbs-past, tests/local/past-block.html, apply name past) in the charity app.
//   node tests/local/charity-past.mjs     prints PASS / FAIL lines (sample data ch-mocks.js + made-up past sponsors)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-past.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const mocks = fs.readFileSync(path.join(here, 'ch-mocks.js'), 'utf8');
const PAST = Array.from({ length: 9 }, (_, i) => ({ company: 'Sample Past Co ' + (i + 1), tier: i ? 'Hole Sponsor' : 'Title Sponsor (every year)' }));
const mk = (pre, post) => { const f = path.join(os.tmpdir(), 'ch-past-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks + '\n' + post); return f; };
const POST = 'CH.pastSponsors=' + JSON.stringify(PAST) + ';CH.pastSponsorsNote="Past sponsors from the sample site.";CH.tierNote="2026 prices · 2027 prices to confirm";';
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(file, mk('', POST), w);
  await page.waitForTimeout(1200);
  await page.click('[role=tab]:text-is("🤝 Sponsors"), [role=tab]:has-text("Sponsors"):not(:has-text("levels"))'); await page.waitForTimeout(700);
  let r = await page.evaluate(() => { const c = document.getElementById('past-card'), s = document.getElementById('spv-card'); return { has: !!c, shut: c && !c.querySelector('details').open, sum: c && c.querySelector('summary').textContent, rows: c ? c.querySelectorAll('.past-r').length : 0, before: !!c && !!s && c.nextElementSibling === s, at: c && /@|\d{3}-\d{4}/.test(c.textContent), side: document.documentElement.scrollWidth > innerWidth + 1 }; });
  ok(r.has && r.shut && r.sum === '📜 Past sponsors (9)' && r.rows === 9 && !r.at && !r.side, w + ' organizer: Past sponsors (9) bar, shut, names and tier only ' + JSON.stringify(r));
  ok(r.before, w + ' Past sponsors sits just before Sponsor views (which stays last)');
  await page.click('#past-card summary'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => /Sample Past Co 1/.test(document.getElementById('past-card').textContent) && /Title Sponsor \(every year\)/.test(document.getElementById('past-card').textContent)), w + ' opens to the list');
  await page.click('[role=tab]:has-text("Sponsor levels")'); await page.waitForTimeout(600);
  r = await page.evaluate(() => ({ card: !!document.getElementById('past-card'), tn: (document.getElementById('past-tn') || {}).textContent || '' }));
  ok(!r.card && /2026 prices · 2027 prices to confirm/.test(r.tn), w + ' Sponsor levels: price note from the desk, no past card ' + JSON.stringify(r));
  await page.click('[role=tab]:has-text("Money")'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.getElementById('past-card') && !document.getElementById('past-tn')), w + ' Money: nothing');
  ok(!errs.length, w + ' organizer no page errors ' + errs.join(' | ')); await browser.close();
  ({ browser, page, errs } = await open(file, mk('window.__CHV={public:1};', POST), w)); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.getElementById('past-card') && !document.getElementById('past-tn')), w + ' visitor: nothing'); await browser.close();
  ({ browser, page, errs } = await open(file, mk('', ''), w)); await page.waitForTimeout(1200);
  await page.click('[role=tab]:has-text("Sponsors"):not(:has-text("levels"))'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => !document.getElementById('past-card')), w + ' organizer with no past sponsors: no card'); await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
