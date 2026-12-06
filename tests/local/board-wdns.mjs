// Checks the bbs-wdns block (P1 item 4, Sterling MGA board plan, Dec 5 2026): on /board Scores & results every player
// line has two buttons, WD and No Show; each asks first, saves the status through boardUpdateEntry, and the lit one
// puts the player back in the field. usage: node tests/local/board-wdns.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-wdns-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__upd = []; window.__st = {};
var _bsc = MOCK.boardScores;
MOCK.boardScores = function () { var r = _bsc.apply(this, arguments); r.forEach(function (u) { if (window.__st[u.entryId]) u.status = window.__st[u.entryId]; u.players = [{ entryId: u.entryId, name: u.names[0], status: u.status }]; }); return r; };
MOCK.boardUpdateEntry = function (id, ch) { window.__upd.push([id, ch]); window.__st[id] = ch.status; return { _id: id }; };
window.bbConfirm = async function (q) { window.__q = q; return true; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000);
  await page.evaluate(() => { bbConfirm = async function (q) { window.__q = q; return true; }; go('scores'); }); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const rows = [...document.querySelectorAll('#app input[data-g]')];
    const pairs = [...document.querySelectorAll('#app .wn-b')];
    const b = document.querySelector('#app [data-wn="WD"]');
    return { rows: rows.length, pairs: pairs.length, wd: document.querySelectorAll('#app [data-wn="WD"]').length, ns: document.querySelectorAll('#app [data-wn="NS"]').length,
      key: ((document.querySelector('#app .wn-key') || {}).textContent || ''), vis: b ? vis(b) : false, h: b ? Math.round(b.getBoundingClientRect().height) : 0,
      lit: [...document.querySelectorAll('#app [data-wn][aria-pressed="true"]')].map(x => x.getAttribute('data-wn')), side: document.documentElement.scrollWidth <= innerWidth };
  });
  ok(s.rows > 0 && s.pairs === s.rows && s.wd === s.rows && s.ns === s.rows, w + ' every player line has a WD and a No Show button (' + JSON.stringify([s.rows, s.wd, s.ns]) + ')');
  ok(/WD.*participation points.*No Show.*0 points.*entry fee/.test(s.key), w + ' the key says what WD and No Show mean');
  ok(s.vis && s.h >= 44 && s.side, w + ' buttons are visible, 44 px tall, no sideways scroll (' + s.h + ')');
  ok(s.lit.length === 1 && s.lit[0] === 'WD', w + ' the sample WD player shows WD lit (' + s.lit + ')');
  if (w === 390) ok(await page.evaluate(() => { const rs = [...document.querySelectorAll('#app input[data-g]')].map(i => i.closest('tr')).filter(r => r.offsetParent); return rs.length > 0 && rs.every(r => { const nm = r.querySelector('.wn-nm'), b = r.querySelector('.wn-b'); if (!nm || !b) return false; const a = nm.getBoundingClientRect(), c = b.getBoundingClientRect(); return c.left >= a.right - 1 && c.top < a.bottom && r.offsetHeight <= 64; }); }), w + ' on a phone each one-player line is one row: name, then WD | No Show beside it (64 px or less)');
  // No Show on the first entered player
  const id = await page.evaluate(() => { const b = [...document.querySelectorAll('#app [data-wn="NS"]')].find(x => x.getAttribute('aria-pressed') !== 'true' && !document.querySelector('#app [data-wn="WD"][data-wid="' + x.getAttribute('data-wid') + '"][aria-pressed="true"]')); b.scrollIntoView(); return b.getAttribute('data-wid'); });
  await page.evaluate(([k, id]) => document.querySelector(`#app [data-wn="${k}"][data-wid="${id}"]`).click(), ["NS", id]); await page.waitForTimeout(1800);
  s = await page.evaluate((id) => ({ upd: window.__upd.slice(-1)[0], q: window.__q, lit: (document.querySelector(`#app [data-wn="NS"][data-wid="${id}"]`) || {}).getAttribute && document.querySelector(`#app [data-wn="NS"][data-wid="${id}"]`).getAttribute('aria-pressed'), msg: (document.getElementById('msg') || {}).textContent || '', dis: (document.querySelector(`#app input[data-g="${id}"]`) || {}).disabled }), id);
  ok(s.upd && s.upd[0] === id && s.upd[1].status === 'NS' && /0 points.*entry fee/.test(s.q), w + ' No Show asks (0 points, owes the fee) and saves status NS (' + JSON.stringify(s.upd) + ')');
  ok(s.lit === 'true' && /No Show/.test(s.msg) && s.dis, w + ' after it: No Show lit, message shown, gross box shut (' + s.msg + ')');
  await page.evaluate(([k, id]) => document.querySelector(`#app [data-wn="${k}"][data-wid="${id}"]`).click(), ["NS", id]); await page.waitForTimeout(1800);
  s = await page.evaluate(() => window.__upd.slice(-1)[0]);
  ok(s[1].status === 'entered', w + ' tapping the lit No Show puts him back in the field');
  await page.evaluate(([k, id]) => document.querySelector(`#app [data-wn="${k}"][data-wid="${id}"]`).click(), ["WD", id]); await page.waitForTimeout(1800);
  s = await page.evaluate(() => ({ u: window.__upd.slice(-1)[0], q: window.__q }));
  ok(s.u[1].status === 'WD' && /keeps his participation points/.test(s.q), w + ' WD asks (keeps participation points) and saves status WD');
  // Save scores still sends typed scores
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
