// Checks the bbs-open block: on an open (guests allowed) team event each partner spot offers MGA member / Sterling member / Another club.
// usage: node tests/local/mem-open.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const extra = `
MOCK.listSignups = MOCK.listSignups.map(function (e, i) { return i === 1 ? Object.assign({}, e, { teamSize: 3, partnerHandicapLimit: 8 }) : e; });
window.__evId = MOCK.listSignups[1]._id;
MOCK.partnerOptions = [{ _id: 'mA', label: 'Alpha, Sam — MGA 10 · GHIN 11.2' }, { _id: 'mB', label: 'Bravo, Sam — MGA 14 · GHIN 15.0' }];
MOCK.clubMoneyQuote = function () { return null; };
MOCK.openPartnerOptions = function () { return window.__OPEN; };
MOCK.signUp = function () { window.__su = [].slice.call(arguments); return { ok: true, message: 'You are signed up.' }; };
`;
const f = '/tmp/mem-open-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
for (const w of [390, 1280]) for (const mode of ['list', 'nolist', 'closed', 'sterling', 'sterlingnolist']) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2500);
  await page.evaluate((mode) => { window.__OPEN = mode === 'closed' ? { open: false, club: [] } : /sterling/.test(mode) ? { open: true, typed: false, club: mode === 'sterling' ? [{ _id: 'c1', label: 'Charlie, Sam — Index 9.1' }] : [] } : { open: true, typed: true, club: mode === 'list' ? [{ _id: 'c1', label: 'Charlie, Sam — Index 9.1' }, { _id: 'c2', label: 'Delta, Sam' }] : [] }; }, mode);
  const id = await page.evaluate(() => window.__evId);
  await page.evaluate((id) => window.startSignup(id), id);
  await page.waitForTimeout(1500);
  const n = await page.evaluate(() => ({ slots: document.querySelectorAll('.op-slot').length, sels: document.querySelectorAll('#app select').length, side: document.documentElement.scrollWidth <= innerWidth, small: [...document.querySelectorAll('.op-seg button')].filter(b => b.offsetHeight < 44 || parseFloat(getComputedStyle(b).fontSize) < 16).length }));
  if (mode === 'closed') { ok(n.slots === 0 && n.sels === 2, w + ' event with no guests: the screen is unchanged (2 MGA lists)'); await browser.close(); continue; }
  if (/sterling/.test(mode)) { // S-010 (Kurt Lilley, Dec 7 2026): Sterling MGA, no Another club
    const st = await page.evaluate(() => ({ segs: [...document.querySelectorAll('.op-seg')].map(x => [...x.querySelectorAll('button')].map(b => b.textContent).join('|')), other: document.querySelectorAll('[data-op-pane="other"], [data-op-mode="other"]').length, typedInputs: document.querySelectorAll('.op-slot [data-op-name]').length, txt: document.getElementById('app').textContent }));
    ok(n.slots === 2 && st.segs.every(x => x === 'MGA member|Sterling member') && !st.other && !st.typedInputs && !/another club/i.test(st.txt) && n.side, w + ' ' + mode + ': only MGA member and Sterling member, nowhere to type a name (' + JSON.stringify(st.segs) + ')');
    if (mode === 'sterling') {
      await page.click('.op-slot[data-op="1"] [data-op-mode="club"]'); await page.selectOption('.op-slot[data-op="1"] [data-op-club]', 'c1');
      await page.click('#cmGo'); await page.waitForTimeout(800);
      const su = await page.evaluate(() => window.__su), g = su && su[4] && su[4].guests;
      ok(g && g.length === 1 && g[0].clubId === 'c1' && !g[0].name, w + ' sterling: a Sterling member still signs up (' + JSON.stringify(g) + ')');
    }
    ok(!errs.length, w + ' ' + mode + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
    await browser.close(); continue;
  }
  ok(n.slots === 2 && n.side && !n.small, w + ' ' + mode + ': two spots, each with three choices, no sideways scroll (' + JSON.stringify(n) + ')');
  await page.selectOption('.op-slot[data-op="0"] [data-op-pane="mga"] select', 'mB');
  await page.click('.op-slot[data-op="1"] [data-op-mode="' + (mode === 'list' ? 'club' : 'other') + '"]');
  if (mode === 'list') await page.selectOption('.op-slot[data-op="1"] [data-op-club]', 'c1');
  else { await page.fill('.op-slot[data-op="1"] [data-op-pane="other"] [data-op-name]', 'Sample Guest'); await page.fill('.op-slot[data-op="1"] [data-op-pane="other"] [data-op-hci]', '12.4'); await page.fill('.op-slot[data-op="1"] [data-op-from]', 'Sample Club'); }
  await page.click('#cmGo'); await page.waitForTimeout(800);
  const su = await page.evaluate(() => window.__su);
  const g = su && su[4] && su[4].guests;
  ok(su && JSON.stringify(su[1]) === '["mB"]' && g && g.length === 1 && (mode === 'list' ? g[0].clubId === 'c1' && g[0].hci === '' : g[0].name === 'Sample Guest' && g[0].hci === '12.4' && g[0].club === 'Sample Club'), w + ' ' + mode + ': sign-up sends the MGA partner and the ' + (mode === 'list' ? 'Sterling member' : 'typed player') + ' (' + JSON.stringify(su && [su[1], g]) + ')');
  ok(await page.evaluate(() => /You're in/.test(document.getElementById('app').textContent)), w + ' ' + mode + ': the confirmation shows');
  if (w === 390 && mode === 'list') { await page.evaluate((id) => window.startSignup(id), id); await page.waitForTimeout(1200); await page.screenshot({ path: '/tmp/w/open-390.png', fullPage: true }); }
  ok(!errs.length, w + ' ' + mode + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
