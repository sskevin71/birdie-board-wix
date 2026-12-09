// Checks the bbs-ci1 block on /board (Sterling queue S-015 items 4-6, Kevin, Dec 9 2026): the check-in sign-off sheet (print:
// field A–Z, back pay with why, this event's hole-in-one and skins, total, tick boxes; ★ for back pay), the upload after the event
// (tick on screen or from a photo / PDF, only rows confirmed are sent), waivers need a reason. No skins back pay (Kevin, 3:10 PM).
// usage: node tests/local/board-ci1.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-ci1-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__ci = []; window.__sb = [];
var CIP = ['Able, A', 'Baker, B', 'Cole, C', 'Dunn, D', 'Eads, E', 'Fox, F', 'Gray, G', 'Lilley, Sample', 'Irby, I'].map(function (n, i) {
  var kurt = i === 7, guest = i === 8;
  return { entryId: 'e' + i, memberId: guest ? null : 'm' + i, name: n, guest: guest, status: 'entered', why: kurt ? 'missed 2 events: hole-in-one back pay $10' : '',
    backHio: kurt ? { count: 2, amount: 10, events: [] } : { count: 0, amount: 0, events: [] },
    thisHio: guest ? 0 : 5, thisSkins: guest ? 0 : 20, hioHere: !guest, skinsHere: !guest, hioPaidHere: i === 0, skinsPaidHere: i === 0, backTotal: kurt ? 10 : 0, total: guest ? 0 : i === 0 ? 0 : kurt ? 35 : 25, owesBack: kurt, saved: null };
});
MOCK.boardCheckInSheet = function (id) { return { event: { _id: id, title: 'Sample Rust Buster', startDate: '2027-02-13T15:00:00Z' }, season: '2027', hioOn: true, hioFee: 5, skins: 20, players: CIP, owedBack: 1, total: 215 }; };
MOCK.boardCheckInSave = function (id, rows, src) { window.__ci.push({ id: id, rows: rows, src: src }); rows.forEach(function (r) { CIP.forEach(function (p) { if (p.entryId === r.entryId) p.saved = { hio: r.hio, skins: r.skins, played: r.played, by: 'Sample Admin', at: new Date().toISOString() }; }); }); return { ok: true, saved: rows.length, rows: rows.map(function (r) { return { ok: true, message: r.entryId + ': saved.' }; }), message: rows.length + ' players saved.' }; };
`);
const png = '/tmp/ci-sheet.png'; fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'));
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => { window.bbConfirm = async () => true; window.bbPrompt = async () => 'Board leniency, first time'; window.print = () => { window.__printed = (window.__printed || 0) + 1; }; return go('cmoney'); }); await page.waitForTimeout(2200);
  ok(await page.evaluate(() => !!document.getElementById('ciOpenCm')), w + ' Club money: a ✅ Check-in sheet button');
  await page.evaluate(() => go('events', 'ev1')); await page.waitForTimeout(1800);
  ok(await page.evaluate(() => { const b = document.getElementById('ciOpenEv'); return !!b && b.getAttribute('data-ci-ev') === 'ev1'; }), w + " an event's page in Events: a ✅ Check-in sheet button for that event");
  await page.click('#ciOpenEv'); await page.waitForTimeout(1200);
  let s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, ev: (document.getElementById('ciEv') || {}).value, rows: document.querySelectorAll('[data-ci-row]').length, back: [...document.querySelectorAll('.ci-row.back')].map(r => r.innerText.replace(/\s+/g, ' ')), top: (document.querySelector('.ci-top') || {}).textContent }));
  ok(s.h === 'Check-in sheet' && s.ev === 'ev1' && s.rows === 9, w + ' screen for that event, 9 players ' + JSON.stringify([s.h, s.ev, s.rows]));
  ok(s.back.length === 1 && /★ Lilley, Sample/.test(s.back[0]) && /missed 2 events: hole-in-one back pay \$10/.test(s.back[0]) && !/skins back pay/.test(s.back[0]) && /\$35/.test(s.back[0]), w + ' back pay row marked ★ with why and total: ' + s.back[0]);
  ok(/1 owe back pay/.test(s.top) && /hole-in-one \$5 \+ skins \$20/.test(s.top), w + ' top line: ' + s.top);
  await page.click('#ciPrint'); await page.waitForTimeout(500);
  s = await page.evaluate(() => { const a = document.getElementById('printArea'); const tr = a ? [...a.querySelectorAll('tbody tr')] : []; return { n: tr.length, back: tr.filter(t => t.className === 'back').map(t => t.innerText.replace(/\s+/g, ' ')), boxes: tr.length ? tr[0].querySelectorAll('td.bx').length : 0, head: a ? [...a.querySelectorAll('th')].map(t => t.textContent).join('|') : '', printed: window.__printed, page: (document.getElementById('pageSize') || {}).textContent, names: tr.map(t => t.cells[0].firstChild.textContent.replace('★ ', '')) }; });
  ok(s.printed === 1 && s.n === 9 && s.boxes === 3 && /Paid HIO\|Paid skins\|Played/.test(s.head) && /letter/.test(s.page), w + ' 🖨 prints one letter sheet: 9 rows, 3 tick boxes each (' + s.head + ')');
  ok(s.back.length === 1 && /★ Lilley, Sample/.test(s.back[0]) && /\$10/.test(s.back[0]) && /\$35/.test(s.back[0]), w + ' printed back pay row bold with ★, back pay and total: ' + s.back[0]);
  ok(JSON.stringify(s.names) === JSON.stringify([...s.names].sort()), w + ' printed A–Z');
  await page.click('#ciUp'); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ save: document.getElementById('ciSave') && document.getElementById('ciSave').disabled, ticks: document.querySelectorAll('[data-ci-row="e7"] [data-ci-t]').length, paid0: document.querySelectorAll('[data-ci-row="e0"] [data-ci-t="hio"]').length, wv: document.querySelectorAll('[data-ci-row="e7"] [data-ci-wv]').length }));
  ok(s.save === true && s.ticks === 5 && s.paid0 === 0 && s.wv === 1, w + ' ⬆ Upload: tick boxes (HIO, skins, HIO back pay, played, row checked), Save off until a row is checked ' + JSON.stringify(s));
  await page.setInputFiles('#ciFile', png); await page.waitForTimeout(600);
  ok(await page.evaluate(() => !!document.querySelector('.ci-photo img[src^="data:image"]')), w + ' the photo of the ticked sheet shows beside the list');
  await page.click('[data-ci-row="e1"] [data-ci-t="hio"]'); await page.click('[data-ci-row="e1"] [data-ci-t="skins"]'); await page.click('[data-ci-row="e1"] [data-ci-t="played"]');
  await page.click('[data-ci-row="e2"] [data-ci-t="hio"]'); /* ticked, never confirmed: must not be sent */
  await page.click('[data-ci-row="e7"] [data-ci-wv="waiveHio"]'); await page.waitForTimeout(200);
  await page.click('[data-ci-row="e7"] [data-ci-t="hio"]');
  await page.click('[data-ci-row="e1"] [data-ci-t="confirmed"]'); await page.click('[data-ci-row="e7"] [data-ci-t="confirmed"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => /Save 2 checked rows/.test(document.getElementById('ciSave').textContent) && !document.getElementById('ciSave').disabled), w + ' Save 2 checked rows');
  await page.click('#ciSave'); await page.waitForTimeout(900);
  s = await page.evaluate(() => ({ c: window.__ci.slice(-1)[0], m: (document.getElementById('ciMsg') || {}).textContent, sv: (document.querySelector('[data-ci-row="e1"] .ci-sv') || {}).textContent }));
  const r1 = s.c && s.c.rows.find(r => r.entryId === 'e1'), r7 = s.c && s.c.rows.find(r => r.entryId === 'e7');
  ok(s.c && s.c.id === 'ev1' && s.c.src === 'photo' && s.c.rows.length === 2 && !s.c.rows.some(r => r.entryId === 'e2'), w + ' only the confirmed rows are sent, marked as from the photo');
  ok(r1 && r1.hio && r1.skins && r1.played === true && r1.confirmed && r7 && !r7.backHio && r7.hio && r7.waiveHio === 'Board leniency, first time' && !('waiveSkins' in r7) && !('backSkins' in r7), w + ' rows carry what was ticked and the waiver reason ' + JSON.stringify(r7));
  ok(/2 players saved/.test(s.m) && /Saved/.test(s.sv || ''), w + ' saved message and the row shows what was saved: ' + s.sv);
  ok(await page.evaluate(() => !document.getElementById('ciSet') && !/skins back pay/i.test(document.getElementById('app').innerText)), w + ' no skins back pay anywhere on the screen');
  s = await page.evaluate(() => ({ side: document.documentElement.scrollWidth <= innerWidth + 1, small: [...document.querySelectorAll('#app button, #app select, #app input:not([type=checkbox]):not([type=file])')].filter(b => b.offsetHeight && b.offsetHeight < 44).map(b => b.id || b.textContent).slice(0, 4) }));
  ok(s.side && !s.small.length, w + ' no sideways scroll, 44 px controls ' + JSON.stringify(s));
  await page.click('#ciBack'); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => S.cur === 'cmoney' && document.querySelectorAll('#ciOpenCm').length === 1), w + ' back to Club money, one button');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
