// "Is everyone playing the same format?" on My Event Center's Add a golf event and Edit event (block bbs-mxf, Kevin, Jan 1 2027): there beside Format, sent only when touched, kept on the
// event, in the change record, and never on a Sterling MGA event. Screens with sample data, then the real save on an in-memory store.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/ec-mixfmt.mjs <ec.html>
import { open } from './harness.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { db } from './wixsim/store.mjs';
import { club, event, as, who, checker } from './wixsim/mga-sample.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), { ok, done } = checker('the format question on the event forms'), ec = process.argv[2];
const mocks = path.join(os.tmpdir(), 'mxf-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + "\nvar _gp0 = MOCK.groupPage; MOCK.groupPage = function (o, e) { var r = _gp0(o, e); if (window.__mxEv && r && r.event) Object.assign(r.event, window.__mxEv); return r; }; MOCK.groupAddEvent = function () { window.__added = [].slice.call(arguments); return { ok: true, eventId: 'new-ev' }; };");
const fits = p => p.evaluate(() => { const b = [...document.querySelectorAll('.mxf')].filter(x => x.offsetParent)[0]; if (!b) return 'not there'; const s = b.querySelector('select').getBoundingClientRect(), small = [...b.querySelectorAll('*')].some(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16); return s.height < 44 ? 'low' : small ? 'small words' : b.getBoundingClientRect().right > innerWidth ? 'runs off' : document.documentElement.scrollWidth > innerWidth + 1 ? 'scrolls sideways' : 'fits'; });
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(ec, mocks, w); page.setDefaultTimeout(8000);
  const edit = async () => { await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(900); await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(300); await page.click('#gvEdit'); await page.waitForSelector('#emxfQ'); await page.waitForTimeout(600); };
  await page.click('#bbsQk [data-q="add"]'); await page.waitForSelector('#amxfQ'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.getElementById('aeF').closest('.f').nextSibling === document.querySelector('.mxf[data-mxf="a"]')), w + ', Add event: right after Format'); ok((await fits(page)) === 'fits', w + ', Add event: ' + await fits(page));
  await page.selectOption('#amxfQ', '1'); ok(/Pick who plays what/.test(await page.evaluate(() => document.querySelector('.mxf').innerText)), w + ', No says where the players are picked');
  await page.fill('#aeT', 'Sample practice'); await page.evaluate(() => { const s = document.getElementById('aeS'); document.getElementById('aeD').value = '2027-01-09'; const g = document.getElementById('aeG'); if (g && !g.value) g.selectedIndex = 1; }); await page.evaluate(() => { const b = [...document.querySelectorAll('#bbsAE button')].find(x => /add|save|create/i.test(x.textContent) && x.offsetParent && !/close|cancel/i.test(x.textContent)); window.__btn = b && b.textContent; b && b.click(); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => window.__added && window.__added[1].mixedFormats === true), w + ', Add event sends it');
  await page.reload(); await page.waitForTimeout(1200); await page.evaluate(() => { window.__mxEv = { mixedFormats: true }; }); await edit(); ok((await page.inputValue('#emxfQ')) === '1', w + ', Edit event opens on what is saved'); ok((await fits(page)) === 'fits', w + ', Edit event: ' + await fits(page));
  await page.evaluate(() => document.getElementById('eSave').click()); await page.waitForTimeout(600); ok(await page.evaluate(() => window.__saved && window.__saved[2] && !('mixedFormats' in window.__saved[2])), w + ', untouched: not sent');
  await page.reload(); await page.waitForTimeout(1200); await edit(); await page.selectOption('#emxfQ', '1'); await page.evaluate(() => document.getElementById('eSave').click()); await page.waitForTimeout(600); ok(await page.evaluate(() => window.__saved[2].mixedFormats === true), w + ', Edit event sends a change'); ok(!errs.filter(e => !/no mock/.test(e)).length, w + ', no errors ' + errs.join('; ')); await browser.close();
}
// the save itself
console.warn = console.error = () => {};
club(); const H = who.player(3), BW = await import('../../src/backend/board.web.js'); db.put('Organizations', [{ _id: 'sample-golfer', title: 'Sam Dunn', type: 'individual golfer', settings: { games: true, adminList: [{ name: 'Sam Dunn', email: H.email }] } }]);
let r = await as(H, () => BW.groupAddEvent('sample-golfer', { title: 'Sample practice', startDate: '2027-01-09', format: 'Pinehurst', mixedFormats: true })); ok(db.get('Events', r.eventId).gameSettings.mixedFormats === true, 'kept on a new event');
await as(H, () => BW.groupSaveEvent('sample-golfer', r.eventId, { title: 'Sample practice', mixedFormats: false })); ok(db.get('Events', r.eventId).gameSettings.mixedFormats === false, 'and changed on Edit event'); ok(JSON.stringify(db.all('BBSStore')).includes('More than one format in a group'), 'the change record has it in words');
r = await as(H, () => BW.groupAddEvent('sample-golfer', { title: 'Plain', startDate: '2027-01-09', format: 'Stroke play' })); ok(!db.get('Events', r.eventId).gameSettings, 'an event where it was left alone holds nothing new');
const mg = event('pinehurst', { scored: false }), b4 = JSON.stringify(db.get('Events', mg._id).gameSettings); await as(who.board1, () => BW.groupSaveEvent('sterling-mga', mg._id, { title: mg.title, mixedFormats: true })).catch(() => {}); ok(JSON.stringify(db.get('Events', mg._id).gameSettings) === b4, 'a Sterling MGA event never takes it');
fs.unlinkSync(mocks); done();
