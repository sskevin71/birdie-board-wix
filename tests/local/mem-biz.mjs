// Checks the bbs-biz block (Sterling MGA board plan P1 item 7, Dec 5 2026): the MGA Business tile on the Sterling MGA home
// and its screen (budget and actual against budget, only what the board shows), and no tile for another club.
// usage: node tests/local/mem-biz.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const DOCS = "[{ key: 'statement', label: 'Monthly statements', count: 2, years: [{ year: 2026, docs: [{ id: 'a', title: 'November 2026 statement', date: '2026-11-30', year: 2026, note: '', url: 'https://example.com/nov.pdf', text: '' }, { id: 'b', title: 'October 2026 statement', date: '2026-10-31', year: 2026, note: '', url: 'https://example.com/oct.pdf', text: '' }] }] }, { key: 'minutes', label: 'Meeting minutes', count: 1, years: [{ year: 2026, docs: [{ id: 'c', title: 'Dec 3 board meeting', date: '2026-12-03', year: 2026, note: '', url: '', text: 'MINUTES — Sample\\nPresent: sample' }] }] }]";
const extra = (sterling, none, docsOnly) => `
${sterling ? "DASH.org.title = 'Sterling Sample MGA';" : ''}
MOCK.newsList = []; MOCK.poy = { myId: 'm1', cutoff: 24, list: [] }; MOCK.clubMoneyMine = false; MOCK.myLinks = { board: false };
MOCK.tournamentScores = { season: 'last12', rows: [], events: [] };
MOCK.mgaBusiness = ${docsOnly ? "{ budgets: [], docs: " + DOCS + " }" : none ? "{ budgets: [], docs: [] }" : "{ docs: " + DOCS + ", budgets: [{ year: 2027, title: '2027 budget', note: '', opening: 5000, lines: [{ label: 'Sample dues', amount: 11400, note: '' }, { label: 'Sample prizes', amount: -9000, note: 'all events' }], budgetIn: 11400, budgetOut: 9000, carryover: 7400, actual: { months: 2, first: '2027-01', last: '2027-02', income: 8300, expenses: 1200, balance: 12100 } }, { year: 2026, title: '2026 budget', note: '', opening: null, lines: [], budgetIn: 0, budgetOut: 0, carryover: 0, actual: null }] }"};
`;
for (const w of [390, 1280]) for (const [sterling, none, docsOnly] of [[true, false], [true, true], [false, false], [true, false, true]]) {
  const f = '/tmp/mem-biz-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra(sterling, none, docsOnly));
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(3500);
  const has = await page.evaluate(() => !!document.getElementById('bzTile'));
  const tag = w + (sterling ? (docsOnly ? ' Sterling, documents only' : none ? ' Sterling, nothing shown' : ' Sterling') : ' other club');
  if (!sterling) { ok(!has, tag + ': no MGA Business tile'); await browser.close(); continue; }
  ok(has, tag + ': MGA Business tile on the home');
  ok(await page.evaluate(() => (document.querySelector('#bzTile .bbs-ti') || {}).textContent === '🏛️'), tag + ': tile has its picture icon');
  await page.evaluate(() => document.getElementById('bzTile').click()); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, t: document.getElementById('app').textContent, bars: document.querySelectorAll('#app .bz-bar').length, rows: document.querySelectorAll('#app .bz-in > .bz-t tr').length, hgt: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth <= innerWidth + 1 }));
  ok(s.h === 'MGA Business', tag + ': screen opens');
  if (none) ok(/has not shared anything here yet/.test(s.t) && s.bars === 0, tag + ': nothing shared yet says so');
  else if (docsOnly) {
    ok(s.bars === 2 && /Monthly statements \(2\)/.test(s.t) && /November 2026 statement/.test(s.t) && /^2026/.test(await page.evaluate(() => document.querySelector('#app .bz-y').textContent)), tag + ': first section open, grouped by year, newest first');
    ok(await page.evaluate(() => [...document.querySelectorAll('#app .bz-d a')].map(a => a.getAttribute('href')).join() === 'https://example.com/nov.pdf,https://example.com/oct.pdf'), tag + ': each document opens');
    await page.click('[data-bzs="minutes"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelectorAll('#app .bz-in').length === 1 && /Dec 3 board meeting/.test(document.querySelector('#app .bz-in').textContent) && !/November/.test(document.querySelector('#app .bz-in').textContent)), tag + ': one section open at a time');
    await page.click('#app .bz-min summary'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => /Present: sample/.test(document.querySelector('#app .bz-min pre').textContent)), tag + ': final minutes read on the page');
  } else {
    ok(s.bars === 4 && /Money in\$11,400\.00\$8,300\.00/.test(s.t) && /Money out\$9,000\.00\$1,200\.00/.test(s.t) && /Jan–Feb 2027/.test(s.t), tag + ': newest year open, budget beside actual (month totals) ' + s.rows);
    await page.click('#app details summary'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => /Sample prizes/.test(document.querySelector('#app details').textContent)), tag + ': budget lines under a drop-down');
    await page.click('[data-bz="2026"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => /no actual to show/.test(document.getElementById('app').textContent) && document.querySelectorAll('#app .bz-in').length === 1), tag + ': one year open at a time; a year with no months says so');
    ok(await page.evaluate(() => /Monthly statements \(2\)/.test(document.getElementById('app').textContent) && /Meeting minutes \(1\)/.test(document.getElementById('app').textContent)), tag + ': document sections under the budgets, shut');
    await page.click('[data-bzs="statement"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelectorAll('#app .bz-in').length === 1 && /November 2026 statement/.test(document.querySelector('#app .bz-in').textContent)), tag + ': opening a section shuts the budget year');
  }
  ok(s.side, tag + ': no sideways scroll'); ok(s.hgt < 1.6, tag + ': fits (' + s.hgt.toFixed(2) + ' screens)');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, tag + ': no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
