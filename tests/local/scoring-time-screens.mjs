// SA-18 (APPROVED BY KEVIN Dec 21 2026) screens, sample data only:
//  /scorecards (block bbs-sclock): while scoring is locked the line "Scoring opens at 8:55 AM on Sat, Jan 9." shows above the list,
//  the card buttons are greyed out (no taps), the Live board tab still works; an admin gets Change scoring time / Open scoring now;
//  a player gets the line only; open (or not a Sterling MGA event) shows nothing.
//  /board Scores & results (block bbs-sctime): the "When scoring opens" card with the line and the three buttons.
// usage: node tests/local/scoring-time-screens.mjs <cap.html> <board.html>   (both made by codec.mjs dec)
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [capFile, boardFile] = process.argv.slice(2);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const LOCK = { applies: true, open: false, why: 'time', label: 'Scoring opens at 8:55 AM on Sat, Jan 9.', opensAt: '2027-01-09T14:55:00Z', autoAt: '2027-01-09T14:55:00Z', override: null };
function capMocks(admin, state) {
  const f = path.join(os.tmpdir(), 'sclock-mocks-' + admin + '-' + (state.open ? 'o' : 'l') + '.js');
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8') + `
window.__CAPV={admin:${admin ? 1 : 0}};
var __ST=${JSON.stringify(state)};
MOCK.captureScoringTime=function(ev,day,ch){window.__ch=(window.__ch||[]).concat([ch||null]);if(ch&&ch.open)__ST={applies:true,open:true,why:'override',label:'',override:{open:true,by:'Sample Admin'}};
 if(ch&&ch.time)__ST={applies:true,open:false,why:'time',label:'Scoring opens at '+ch.time+' on Sat, Jan 9.',opensAt:'2027-01-09T14:00:00Z',override:{open:false,at:'2027-01-09T14:00:00Z',by:'Sample Admin'}};
 return {day:1,isAdmin:${admin ? 'true' : 'false'},scoring:__ST}};
var __ci=MOCK.captureInfo;MOCK.captureInfo=function(){var d=__ci.apply(null,arguments);d.scoring=__ST;return d};`);
  return f;
}
for (const w of [390, 1280]) {
  // admin, locked
  let { browser, page, errs } = await open(capFile, capMocks(true, LOCK), w);
  await page.waitForTimeout(1500);
  let r = await page.evaluate(() => { const b = document.getElementById('slBar'), m = document.getElementById('main'); const btn = m && m.querySelector('button');
    return { text: b ? b.textContent : '', before: !!(b && m && b.nextElementSibling === m), set: !!document.getElementById('slSet'), now: !!document.getElementById('slNow'), pe: btn ? getComputedStyle(btn).pointerEvents : 'none', sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; });
  ok(/Scoring opens at 8:55 AM on Sat, Jan 9\./.test(r.text) && r.before, w + ' admin: the line shows above the list');
  ok(r.set && r.now, w + ' admin: Change scoring time and Open scoring now');
  ok(r.pe === 'none', w + ' locked: card buttons cannot be tapped');
  ok(r.sw <= r.cw, w + ' no sideways scroll');
  await page.fill('#slTime', '08:00'); await page.click('#slSet'); await page.waitForTimeout(500);
  r = await page.evaluate(() => ({ ch: window.__ch, text: (document.getElementById('slBar') || {}).textContent || '' }));
  ok(JSON.stringify(r.ch[r.ch.length - 1]) === '{"time":"8:00 AM"}' && /8:00 AM/.test(r.text) && /Changed|changed by Sample Admin/i.test(r.text), w + ' Change scoring time sends 8:00 AM and shows it');
  await page.click('#slNow'); await page.waitForTimeout(500);
  r = await page.evaluate(() => { const b = document.getElementById('slBar'), btn = document.querySelector('#main button'); return { text: b ? b.textContent : '', pe: btn ? getComputedStyle(btn).pointerEvents : '', locked: document.body.classList.contains('sl-locked') }; });
  ok(!r.locked && r.pe !== 'none' && /Scoring is open/.test(r.text), w + ' Open scoring now: buttons work again');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
  // player, locked: the line, no admin buttons; Live board tab still works
  ({ browser, page, errs } = await open(capFile, capMocks(false, LOCK), w));
  await page.waitForTimeout(1500);
  r = await page.evaluate(() => ({ text: (document.getElementById('slBar') || {}).textContent || '', set: !!document.getElementById('slSet'), tl: getComputedStyle(document.getElementById('tLive')).pointerEvents }));
  ok(/Scoring opens at 8:55 AM/.test(r.text) && !r.set && r.tl !== 'none', w + ' player: line only; Live board tab still taps');
  await page.click('#tLive'); await page.waitForTimeout(800);
  r = await page.evaluate(() => ({ locked: document.body.classList.contains('sl-locked'), cards: document.body.classList.contains('sl-cards') }));
  ok(r.locked && !r.cards, w + ' Live board view is not greyed');
  ok(!errs.length, w + ' player: no page errors ' + errs.join(';'));
  await browser.close();
  // open / not locked: nothing
  ({ browser, page, errs } = await open(capFile, capMocks(false, { applies: false, open: true, label: '' }), w));
  await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.getElementById('slBar') && !document.body.classList.contains('sl-locked')), w + ' not locked: nothing added');
  await browser.close();
}
// /board
const bm = path.join(os.tmpdir(), 'sctime-board-mocks.js');
fs.writeFileSync(bm, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
var __BD={eventId:'X',title:'Sample',days:[{day:1,applies:true,open:false,why:'signup',label:'Scoring opens once sign-up is closed, at 8:55 AM on Sat, Jan 9.',opensAt:'2027-01-09T14:55:00Z',autoAt:'2027-01-09T14:55:00Z',override:null}]};
MOCK.boardScoringTime=function(ev,ch){__BD.eventId=ev;window.__bch=(window.__bch||[]).concat([ch||null]);if(ch&&ch.open){__BD.days[0]={day:1,applies:true,open:true,why:'override',label:'',override:{open:true,by:'Kevin Squyres'}}}if(ch&&ch.reset){__BD.days[0].override=null;__BD.days[0].open=false}return __BD};`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(boardFile, bm, w);
  await page.waitForTimeout(1500);
  await page.evaluate(() => go('scores')).catch(() => null);
  await page.waitForTimeout(1500);
  let r = await page.evaluate(() => { const c = document.getElementById('sctCard'); return { text: c ? c.textContent : '', btns: c ? [...c.querySelectorAll('button')].map(b => b.textContent) : [], sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; });
  ok(/When scoring opens/.test(r.text) && /once sign-up is closed, at 8:55 AM/.test(r.text), w + ' /board Scores: the card and the line');
  ok(r.btns.includes('Change scoring time') && r.btns.includes('Open scoring now'), w + ' /board: Change scoring time, Open scoring now');
  ok(r.sw <= r.cw, w + ' /board: no sideways scroll');
  await page.click('#sctCard [data-sct="open"]'); await page.waitForTimeout(800);
  r = await page.evaluate(() => ({ text: (document.getElementById('sctCard') || {}).textContent || '', ch: window.__bch }));
  ok(/Scoring is open/.test(r.text) && /Kevin Squyres/.test(r.text) && r.ch.some(c => c && c.open && c.day === 1), w + ' /board: Open scoring now saves and shows who');
  ok(!errs.length, w + ' /board: no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
