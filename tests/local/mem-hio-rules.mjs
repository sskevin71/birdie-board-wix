// Kevin, Dec 16 2026: the MGA Hole in One Club rules (board's Word file) are posted "with the bylaws and also as a button within the
// hole in 1 club", and under Headlines for a while (Kurt Lilley). Dec 17 2026 (Kurt): the 📜 Rules button is off the home's
// Hole in One Club section (rules stay in Policies & Bylaws and Headlines). Checks: no Rules button on home; the Headlines item
// opens go('shHioRules') with the rules text; Policies & Bylaws has a Hole in One Club rules button; the Headlines item (until Mar 1
// 2027) opens the same screen. Phone and desktop, no fine print, no sideways scroll.
// usage: node tests/local/mem-hio-rules.mjs <members.html> [screenshot dir]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), shots = process.argv[3] || '';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/mem-hio-rules-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: false };
MOCK.newsList = [{ title: 'Sample news one', description: 'Sample text.', updatedAt: iso(-1) }];
MOCK.clubMoneyMine = { h1On: true, h1Fee: 5, pot: 0, potCash: 0, potMembers: 0, inClub: false, lines: [], moneyBoxes: false, note: 'n', payment: 'p', year: { season: '2027', fee: 5, events: 12, paid: 0, next: 1, behind: 0, balance: 5, rows: [] } };
`);
const pinned = Date.now() < Date.parse('2027-03-01T06:00:00Z');
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shSeason #shHioH', { timeout: 12000 }).catch(() => null); await page.waitForTimeout(1200);
  const home = await page.evaluate(() => ({ gone: !document.getElementById('shHioRulesBtn') && !document.getElementById('shPot') && !document.querySelector('#shSeason .sh-hbtns'), news: (document.getElementById('shHioNews') || {}).innerText || '' }));
  ok(home.gone, w + ': no Rules or pot button under the Hole in One Club list (Kurt, Dec 17)');
  ok(pinned ? /New for 2027: MGA Hole in One Club/.test(home.news) && /Read the Hole in One Club rules/.test(home.news) : !home.news, w + ': Headlines item ' + (pinned ? 'shown until Mar 1 2027' : 'gone after Mar 1 2027'));
  await page.evaluate(() => go('shHioRules')); await page.waitForTimeout(800);
  const r = await page.evaluate(() => { const x = document.getElementById('shHioRules'); let small = []; if (x) x.querySelectorAll('*').forEach(el => { const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (own && el.getBoundingClientRect().width && parseFloat(getComputedStyle(el).fontSize) < 16) small.push(el.tagName); });
    return x ? { h2: (document.querySelector('#app h2') || {}).textContent, t: x.innerText.replace(/\s+/g, ' '), li: x.querySelectorAll('ul li').length, ev: x.querySelectorAll('.sh-hr-ev li').length, small, side: document.documentElement.scrollWidth <= innerWidth } : null; });
  ok(r && r.h2 === 'Hole in One Club Rules' && /cash in \/ cash out pot/.test(r.t) && /\$5 per event \/ \$60 total for all 12 events/.test(r.t) && /registration table in the Canyon Grill/.test(r.t) && r.li === 9 && r.ev === 12, w + ': rules screen has the text, 9 rules, 12 events ' + JSON.stringify(r && [r.h2, r.li, r.ev]));
  ok(r && !r.small.length && r.side, w + ': rules screen has no fine print and no sideways scroll');
  if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, 'hio-rules-' + w + '.png'), fullPage: true }); }
  await page.evaluate(() => go('policies')); await page.waitForTimeout(800);
  const pol = await page.evaluate(() => ({ h2: (document.querySelector('#app h2') || {}).textContent, c: (document.getElementById('shPolHio') || {}).innerText || '' }));
  ok(/Policies & Bylaws/.test(pol.h2) && /Hole in One Club rules/.test(pol.c), w + ': Policies & Bylaws lists the Hole in One Club rules');
  await page.click('#shPolHio button'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => !!document.getElementById('shHioRules')), w + ': the Policies & Bylaws button opens the rules');
  if (shots) await page.evaluate(() => go('policies')).then(() => page.waitForTimeout(600)).then(() => page.screenshot({ path: path.join(shots, 'policies-' + w + '.png') }));
  ok(!errs.length, w + ': no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
