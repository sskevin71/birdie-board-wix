// Kevin, Dec 30 2026: Kelly switches the ball up or down on the morning of a tournament, before he prints the rule sheet.
// Pro shop staff and a board officer on the Rules screen of MGA Admin. Block bbs-proshop. usage: node tests/local/board-day-rules.mjs <board.html>
import { open } from './harness.mjs';
import { buildSheet, normDayRules } from '../../src/backend/tournamentSheet.js';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), shots = process.env.SHOTS;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8');
const EV = { _id: 'ev0', organizationId: 'sterling-mga', title: 'Sample Open', startDate: '2027-02-13T15:00:00Z', format: 'Individual stroke play', courseName: 'Sample Course', teeRule: 'by age', status: 'open', details: { customRules: ['Play the ball up in the fairway and in the rough.', 'The MGA bunker rule is in effect.'], localRules: { clubLimit: true } } };
// The real sheet code answers, so the screen shows what the server would send.
const pageCode = `(function(){var S0=${JSON.stringify(buildSheet(EV))};window.__sheets=${JSON.stringify({ '': buildSheet(EV), up: buildSheet({ ...EV, details: { ...EV.details, dayRules: { ball: 'up' } } }), down: buildSheet({ ...EV, details: { ...EV.details, dayRules: { ball: 'down', cartPath: true, note: 'Free relief from standing water' } } }) })};window.__set=[];
MOCK.boardSheetPreview=function(ev){return window.__sheets[(ev.details&&ev.details.dayRules&&ev.details.dayRules.ball)||'']};
MOCK.boardSetDayRules=function(id,c){window.__set.push([id,c]);if(window.__failOnce){window.__failOnce=0;throw new Error('No connection. Please try again.')}var none=!c.ball&&!c.cartPath&&!c.note;return {ok:true,dayRules:none?null:Object.assign({},c,{by:'Kelly Sample',at:'2027-02-13T12:40:00Z'}),sheet:window.__sheets[c.ball||'']}};})();`;
const mk = (n, me) => { const f = path.join(os.tmpdir(), 'dr-' + n + '-' + process.pid + '.js'); fs.writeFileSync(f, base + '\n' + pageCode + `\nMOCK.boardInit=Object.assign({},MOCK.boardInit,{events:[${JSON.stringify(EV)}],me:${JSON.stringify(me)}});
MOCK.boardProShopHome=function(){return {me:${JSON.stringify(me)},event:{_id:'ev0',title:'Sample Open',startDate:'2027-02-13T15:00:00Z'},lastSent:null}};`); return f; };
const PRO = mk('pro', { name: 'Kelly Sample', title: 'Head of Golf', areas: ['flights'], proShop: true });
const READ = mk('read', { name: 'Pat Sample', title: 'Pro shop', areas: ['scores'], proShop: true });
const BOARD = mk('board', { name: 'Board Sample', title: 'President', areas: ['all'], allAreas: ['events', 'flights'], proShop: false });
const state = page => page.evaluate(() => ({ on: [...document.querySelectorAll('#psDay [aria-pressed=true]')].map(b => b.textContent), msg: (document.querySelector('#psDay .msg') || {}).textContent || '', sheet: (document.getElementById('psSheet') || {}).textContent || '', set: window.__set, wide: document.documentElement.scrollWidth <= innerWidth + 1, by: /Last changed by Kelly Sample/.test((document.getElementById('psDay') || {}).textContent || '') }));
for (const w of [390, 768, 1280]) {
  let { browser, page, errs } = await open(process.argv[2], PRO, w);
  await page.waitForTimeout(1200);
  await page.click('button[onclick="go(\'prorules\')"].ps-big'); await page.waitForTimeout(1500);
  let s = await state(page);
  ok(s.on.join() === 'As written,As written' && /Play the ball up/.test(s.sheet) && s.wide, w + ' Kelly opens Rules from his home: nothing changed yet, the sheet as the board wrote it');
  await page.click('#psDay [data-v=down]'); await page.click('#psDay [data-v=true]'); await page.fill('#psDayN', 'Free relief from standing water');
  s = await state(page); ok(/Not saved yet/.test(s.msg) && !s.set.length, w + ' picking a button says it is not saved yet');
  await page.evaluate(() => { window.__failOnce = 1; }); await page.click('#psDaySave'); await page.waitForTimeout(500);
  s = await state(page); ok(/No connection/.test(s.msg) && s.on.join() === 'Play it DOWN,Cart path only' && /Play the ball up/.test(s.sheet), w + ' a failed save says so, keeps his choices and leaves the sheet alone');
  await page.click('#psDaySave'); await page.waitForTimeout(600);
  s = await state(page);
  ok(s.set.length === 2 && JSON.stringify(s.set[1]) === JSON.stringify(['ev0', { ball: 'down', cartPath: true, note: 'Free relief from standing water' }]) && /Saved/.test(s.msg) && /Play the ball down/.test(s.sheet) && !/Play the ball up/.test(s.sheet) && s.by && s.wide, w + ' Save changes the sheet to down, carts and the note, and says who changed it');
  ok(await page.evaluate(() => [...document.querySelectorAll('#psDay .ps-opt button')].every(b => parseFloat(getComputedStyle(b).fontSize) >= 18)), w + ' every choice is in large letters, picked or not');
  if (shots) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, 'kelly-' + w + '.png'), fullPage: true }); }
  await page.click('button[onclick="bbProRulesPrint()"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const p = document.getElementById('bb_print'); return /Play the ball down/.test(p.textContent) && !/Weather changes/.test(p.textContent); }), w + ' the print has the new rule and none of the buttons');
  await page.evaluate(() => document.getElementById('bb_print').remove());
  await page.evaluate(() => go('prohome')); await page.waitForTimeout(1200); await page.evaluate(() => go('prorules')); await page.waitForTimeout(1200);
  s = await state(page); ok(s.on.join() === 'Play it DOWN,Cart path only' && /Play the ball down/.test(s.sheet), w + ' leaving and coming back keeps the change');
  await page.click('#psDay [data-k=ball][data-v=""]'); await page.click('#psDay [data-v=false]'); await page.fill('#psDayN', ''); await page.click('#psDaySave'); await page.waitForTimeout(600);
  s = await state(page); ok(/Play the ball up/.test(s.sheet) && !s.by, w + ' As written puts the board\'s rule back');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | ')); await browser.close();
  ({ browser, page, errs } = await open(process.argv[2], READ, w)); await page.waitForTimeout(1200);
  await page.evaluate(() => go('prorules')); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => !document.getElementById('psDay') && !!document.querySelector('#psSheet table')), w + ' staff without the flights box can read the sheet, not change it'); await browser.close();
  ({ browser, page, errs } = await open(process.argv[2], BOARD, w)); await page.waitForTimeout(1200);
  await page.evaluate(() => go('prorules')); await page.waitForTimeout(1500);
  await page.click('#psDay [data-v=up]'); await page.click('#psDaySave'); await page.waitForTimeout(600);
  s = await state(page); ok(/Saved/.test(s.msg) && s.wide && !errs.length, w + ' the board can do the same ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
