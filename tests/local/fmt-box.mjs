// The format box (Kevin, Jan 1 2027: "let me start typing it in and then you pull it up ... I don't have to do like other and then type in again
// another box ... if you don't have that format, go search the web ... I don't know what this format is. Can you teach me?"). Add a golf event, Edit
// event and a charity event's Set up / edit event, and the live board of an event the site does not score, on a phone, a tablet and a computer.
// usage: node tests/local/fmt-box.mjs <ec.html> <capture.html>   (SHOTS=<folder> keeps pictures). Made-up people only.
import { open } from './harness.mjs';
import { siteScores, knownFormat, SCORE_WORDS } from '../../src/backend/golfFormats.js'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), SH = process.env.SHOTS, [, , ecHtml, capHtml] = process.argv;
for (const k of ['uncaughtException', 'unhandledRejection']) process.on(k, e => { console.log('FAIL stopped: ' + String(e && e.message || e).replace(/\s+/g, ' ').slice(0, 900)); process.exit(1); });
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mocks = path.join(os.tmpdir(), 'fmt-ec-mocks.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + `
;window.__look = []; MOCK.groupFormatList = function () { return [{ g: 'Taught by you', n: 'Sunday Scramble Special', z: [4], b: 'mix', w: 'low', h: 'Scramble on the front nine, best ball on the back.', a: [], p: 0, src: 'taught' }]; };
MOCK.groupFormatLookup = function (o, q) { window.__look.push([o, q]); if (/speed/i.test(q)) return { state: 'found', format: { g: 'Looked up', n: 'Speed Golf', z: [1], b: 'own', w: 'other', h: 'Speedgolf (also known as extreme golf, fast golf, fitness golf and hit and run golf) is a variant of golf which scores both on strokes played and the time taken to complete the round.', a: [], p: 0, src: 'web', link: 'https://en.wikipedia.org/wiki/Speedgolf' } }; if (/offline/i.test(q)) throw new Error('down'); return { state: 'none' }; };
var __gp = MOCK.groupPage; MOCK.groupPage = function (o, e) { var r = __gp(o, e); if (window.__fmEv && r && r.event) Object.assign(r.event, window.__fmEv); return r; };
window.__view = ''; try { window.__view = sessionStorage.v || ''; } catch (e) {} var __h = HOST; HOST = function (m, p) { if (m.type === 'view') try { sessionStorage.v = m.view || ''; } catch (e) {} return __h(m, p); };
`);
const shot = async (page, n, w) => { if (SH) await page.screenshot({ path: path.join(SH, 'fm-' + n + '-' + w + '.jpg'), type: 'jpeg', quality: 88 }); };
const txt = (page, s) => page.evaluate(q => { const e = document.querySelector(q); return e && !e.hidden ? e.textContent : ''; }, s);
// what a person could trip over: small words, small buttons, anything wider than the screen, the list hidden behind something or off the card
const look = (page, id) => page.evaluate(id => {
  const out = [], l = document.getElementById(id + 'l'), n = document.getElementById(id + 'n'), vis = e => !!(e && !e.hidden && e.offsetParent);
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('page wider than the screen ' + document.documentElement.scrollWidth);
  for (const b of [l, n]) if (vis(b)) { for (const e of b.querySelectorAll('*')) { if (!e.textContent.trim() && !/INPUT|SELECT|TEXTAREA/.test(e.tagName)) continue; if (parseFloat(getComputedStyle(e).fontSize) < 16) out.push('small words ' + e.tagName); }
    for (const e of b.querySelectorAll('button,select,textarea,.fm-o,a')) if (e.getBoundingClientRect().height < 43.5) out.push('small target ' + e.textContent.slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height));
    const r = b.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth + 1) out.push('off the side'); if (b === n && r.width < Math.min(300, innerWidth - 70)) out.push('note too narrow ' + Math.round(r.width)); if (b === l && r.width < Math.min(300, innerWidth - 60)) out.push('list too narrow ' + Math.round(r.width)); }
  if (vis(l)) { const i = document.getElementById(id).getBoundingClientRect(), r = l.getBoundingClientRect(); if (Math.abs(r.top - i.bottom) > 8) out.push('list not under the box ' + Math.round(r.top - i.bottom)); const o = l.querySelector('.fm-o').getBoundingClientRect(), y = o.top + 20; if (y < innerHeight) { const h = document.elementFromPoint(o.left + 30, y); if (!h || !h.closest('.fm-l')) out.push('something is over the list: ' + (h && (h.id || h.className || h.tagName))); } }
  return out; }, id);
const clean = async (page, id, what) => { const p = await look(page, id); ok(!p.length, what + ': reads and taps well' + (p.length ? ' ' + [...new Set(p)].join(' | ') : '')); };
const toAdd = async page => { await page.click('#bbsQk [data-q="add"]'); await page.waitForTimeout(1200); };

// the three sizes side by side, so this takes one size's time
await Promise.all([390, 820, 1280].map(async w => {
  const cmocks = path.join(os.tmpdir(), 'fmt-cap-mocks-' + w + '.js');
  let { browser, page, errs } = await open(ecHtml, mocks, w); page.setDefaultTimeout(15000); await page.waitForTimeout(900); await toAdd(page);
  for (const time of ['first load', 'after a refresh']) {
    const T = w + ' Add event, ' + time + ': ';
    if (time !== 'first load') { await page.reload(); await page.waitForSelector('#aeF', { timeout: 12000 }).catch(() => toAdd(page)); await page.waitForTimeout(600); }
    ok(await page.evaluate(() => { const i = document.getElementById('aeF'); return i.tagName === 'INPUT' && i.type === 'text' && !document.getElementById('aeFo') && document.getElementById('aeFl').hidden && document.getElementById('aeFn').hidden; }), T + 'one box to type in, no “Other”, nothing open');
    await page.selectOption('#aeG', 'trip-one'); await page.waitForTimeout(100); await page.selectOption('#aeK', 'guys'); await page.fill('#aeT', 'Sample Weekend');
    await page.click('#aeF'); await page.waitForTimeout(400);
    let s = await page.evaluate(() => ({ n: document.querySelectorAll('#aeFl .fm-o').length, g: document.querySelector('#aeFl .fm-g').textContent, a: [...document.querySelectorAll('#aeFl b')].map(b => b.textContent) }));
    ok(s.n >= 86 && s.a.includes('2-person Pinehurst (Chapman)') && s.a.includes('Sunday Scramble Special') && !s.a.includes('Other'), T + 'a tap shows all ' + s.n + ' formats, the one this group taught too'); await clean(page, 'aeF', T + 'the whole list'); await shot(page, 'list', w);
    const t0 = Date.now(); await page.keyboard.type('2-man pine', { delay: 25 }); s = await page.evaluate(() => [...document.querySelectorAll('#aeFl .fm-o b')].map(b => b.textContent));
    ok(s[0] === '2-man Pinehurst (Chapman)' && s[1] === '2-man Modified Pinehurst' && s.length <= 4, T + 'typing “2-man pine” brings up ' + s.slice(0, 2).join(' and ')); await clean(page, 'aeF', T + 'the short list'); await shot(page, 'known', w);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    ok(await page.inputValue('#aeF') === '2-man Pinehurst (Chapman)' && /plays the other’s tee shot/.test(await txt(page, '#aeFn')) && /does not work out a team net/.test(await txt(page, '#aeFn')), T + 'picked with the keyboard: how it is played and what the site scores'); await clean(page, 'aeF', T + 'the note'); await shot(page, 'picked', w);
    ok(!(await page.evaluate(() => window.__look.length)), T + 'nothing was looked up for a format it knows');
    // one it does not have, found on the web
    await page.fill('#aeF', ''); await page.click('#aeF'); await page.keyboard.type('Speed golf', { delay: 25 }); await page.waitForTimeout(950); const mid = await txt(page, '#aeFn'); await page.waitForTimeout(500);
    ok(/found this|Looking it up/.test(mid) && /I found this for “Speed golf”/.test(await txt(page, '#aeFn')) && (await page.evaluate(() => window.__look)).length === 1, T + 'not on the list: it looks it up by itself, once'); await clean(page, 'aeF', T + 'what it found'); await shot(page, 'found', w);
    await page.click('#aeFn [data-fa="yes"]'); await page.waitForTimeout(150); ok(/From the web/.test(await txt(page, '#aeFn')) && /does not work out the winner/.test(await txt(page, '#aeFn')), T + 'kept, and it says the site does not work out the winner');
    // one nobody has: teach it
    await page.fill('#aeF', 'Blue Monster Shuffle'); await page.waitForTimeout(1400);
    ok(/I looked, and I don’t know “Blue Monster Shuffle”\. Can you teach me\?/.test(await txt(page, '#aeFn')), T + 'not on the web: “I don’t know it. Can you teach me?”'); await clean(page, 'aeF', T + 'the teach me box'); await shot(page, 'teach', w);
    await page.click('#aeFn [data-fa="save"]'); ok(/Tell me how it’s played first/.test(await txt(page, '#aeFn')), T + 'an empty answer is not taken');
    await page.fill('#aeFTh', 'Play your own ball. Add both scores on the back nine and take the best one on the front.'); ok(!/Tell me how it’s played first/.test(await txt(page, '#aeFn')), T + 'the red line goes once there is an answer'); await page.selectOption('#aeFTz', '2'); await page.selectOption('#aeFTb', 'own'); await page.selectOption('#aeFTw', 'low'); await shot(page, 'teaching', w);
    await page.click('#aeFn [data-fa="save"]'); await page.waitForTimeout(150); ok(/What you taught me/.test(await txt(page, '#aeFn')) && /does not work out the winner/.test(await txt(page, '#aeFn')), T + 'taught, and it says the site does not work out the winner'); await shot(page, 'taught', w);
    await page.click('#aeSave'); await page.waitForTimeout(700); s = await page.evaluate(() => (window.__added || [])[1] || {});
    ok(s.format === 'Blue Monster Shuffle' && s.formatPick && s.formatPick.teach && s.formatPick.teach.z === 2 && s.formatPick.teach.b === 'own' && /back nine/.test(s.formatPick.teach.h), T + 'Add event saves the name and what was taught');
    await page.evaluate(() => { try { sessionStorage.v = 'a~new'; } catch (e) {} });
  }
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' Add event: no script errors ' + errs.slice(0, 2).join(' | ')); await browser.close();

  // other ways in
  ({ browser, page, errs } = await open(ecHtml, mocks, w)); page.setDefaultTimeout(15000); await page.waitForTimeout(900); await toAdd(page); const V = w + ' Add event: ';
  await page.selectOption('#aeG', 'trip-one'); await page.selectOption('#aeK', 'guys'); await page.fill('#aeT', 'Sample Two');
  await page.fill('#aeF', 'best ball'); await page.click('#aeT'); await page.waitForTimeout(450); ok(/Which one is “best ball”/.test(await txt(page, '#aeFn')), V + '“best ball” could be a few: it asks which'); await clean(page, 'aeF', V + 'which one'); await shot(page, 'which', w);
  await page.click('#aeFn [data-fw="1"]'); ok(await page.inputValue('#aeF') === '4-person best ball', V + 'one tap picks it');
  await page.fill('#aeF', 'Pinehurst'); await page.click('#aeT'); await page.waitForTimeout(450); ok(/Which one is “Pinehurst”/.test(await txt(page, '#aeFn')), V + 'plain “Pinehurst” could be two: it asks which'); await page.click('#aeFn [data-fw="1"]');
  ok(await page.inputValue('#aeF') === '2-person Modified Pinehurst' && (await txt(page, '#aeFn')).includes(SCORE_WORDS[siteScores(knownFormat('Modified Pinehurst'))]), V + 'Modified Pinehurst says what the site does with it today'); await page.waitForTimeout(150); await clean(page, 'aeF', V + 'Modified Pinehurst'); await shot(page, 'modified', w);
  await page.fill('#aeF', 'offline game'); await page.waitForTimeout(1400); ok(/look-up didn’t answer/.test(await txt(page, '#aeFn')) && /Can you teach me/.test(await txt(page, '#aeFn')), V + 'the web is down: it says so and asks');
  await page.click('#aeFn [data-fa="skip"]'); await page.waitForTimeout(100); ok(/as you typed it/.test(await txt(page, '#aeFn')) && /does not work out the winner/.test(await txt(page, '#aeFn')), V + 'Skip keeps the name, and says the site will not score it');
  await page.click('#aeSave'); await page.waitForTimeout(500); let s = await page.evaluate(() => (window.__added || [])[1] || {}); ok(s.format === 'offline game' && s.formatPick && !s.formatPick.teach, V + 'saved as typed');
  await browser.close();

  // Edit event
  ({ browser, page, errs } = await open(ecHtml, mocks, w)); page.setDefaultTimeout(15000); const D = w + ' Edit event: ';
  await page.evaluate(() => { window.__fmEv = { format: '2-man Pinehurst (Chapman)', formatNote: { how: 'Both partners tee off, then each plays the other’s tee shot.', scores: 'gross', says: 'The site puts teams in order by gross score. It does not work out a team net.', src: 'list', link: '' } }; });
  await page.waitForTimeout(800); await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(1300); await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(500);
  ok(/each plays the other’s tee shot/.test(await txt(page, '#bbsGV')) && /does not work out a team net/.test(await txt(page, '#bbsGV')), w + ' event page: how it is played, and what the site scores, for the organizer'); await shot(page, 'page', w);
  await page.click('#gvEdit'); await page.waitForTimeout(2200);
  ok(await page.evaluate(() => document.getElementById('eF').value === '2-man Pinehurst (Chapman)' && !document.getElementById('eFsel') && document.getElementById('eFn').hidden), D + 'the same box, with what the event has');
  await page.evaluate(() => document.getElementById('eSave').click()); await page.waitForTimeout(700); s = await page.evaluate(() => (window.__saved || [])[2] || {}); ok(s.format === '2-man Pinehurst (Chapman)' && !('formatPick' in s && s.formatPick), D + 'not touched: nothing about the format is changed');
  await page.waitForTimeout(600); if (await page.$('#gvEdit')) { await page.click('#gvEdit'); await page.waitForTimeout(2200); }
  await page.click('#eF'); await page.waitForTimeout(300); ok((await page.evaluate(() => document.querySelectorAll('#eFl .fm-o').length)) >= 86, D + 'a tap shows every format, not only the one it has'); await clean(page, 'eF', D + 'the list'); await shot(page, 'edit', w);
  await page.keyboard.type('stable', { delay: 20 }); await page.click('#eFl .fm-o'); await page.waitForTimeout(300); ok(await page.inputValue('#eF') === 'Stableford', D + 'Stableford picked with a tap'); await clean(page, 'eF', D + 'the note');
  await page.evaluate(() => document.getElementById('eSave').click()); await page.waitForTimeout(700); s = await page.evaluate(() => (window.__saved || [])[2] || {}); ok(s.format === 'Stableford' && !!s.formatPick, D + 'saved');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, D + 'no script errors ' + errs.slice(0, 2).join(' | ')); await browser.close();

  // charity Set up / edit event
  ({ browser, page, errs } = await open(ecHtml, mocks, w)); page.setDefaultTimeout(15000); const C = w + ' charity: ';
  await page.waitForTimeout(800); await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200); await page.click('#gvEdit'); await page.waitForTimeout(1200);
  const inp = await page.$('#c_format'); ok(inp && await page.evaluate(() => document.getElementById('c_format').tagName === 'INPUT' && !document.getElementById('c_formatOther')), C + 'the same box');
  if (!(await page.evaluate(() => !!document.getElementById('c_format').offsetParent))) await page.evaluate(() => { let e = document.getElementById('c_format').closest('.cd'); const h = e && (e.querySelector('h3') || e); if (h) h.click(); });
  await page.click('#c_format'); await page.keyboard.type('Blue Monster', { delay: 20 }); await page.waitForTimeout(1400); ok(/Can you teach me/.test(await txt(page, '#c_formatn')), C + 'one it does not know: it asks'); await clean(page, 'c_format', C + 'the teach me box'); await shot(page, 'charity', w);
  await page.fill('#c_formatTh', 'Scramble, but the cart girl picks the shot.'); await page.evaluate(() => { const b = document.getElementById('c_startType'); b.value = 'Tee times'; b.onchange(); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => (document.getElementById('c_formatTh') || {}).value) === 'Scramble, but the cart girl picks the shot.', C + 'changing another choice does not lose what was being taught');
  await page.evaluate(() => document.getElementById('chSave').click()); await page.waitForTimeout(800); s = await page.evaluate(() => (window.__saved || [])[2] || {}); ok(s.format === 'Blue Monster' && s.formatPick && s.formatPick.teach && /cart girl/.test(s.formatPick.teach.h), C + 'Save keeps it, even before Teach it is tapped');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, C + 'no script errors ' + errs.slice(0, 2).join(' | ')); await browser.close();

  // the live board and the clubhouse TV
  for (const [kind, note, pos] of [['taught', { order: 'none', format: 'Blue Monster Shuffle', says: 'The site keeps every score, but it does not work out the winner. You do that part.' }, ['', '', '']], ['one ball', { order: 'gross', format: '2-man Pinehurst (Chapman)', says: 'The site puts teams in order by gross score. It does not work out a team net.' }, ['1', 'T2', 'T2']], ['stroke play', null, null]]) {
    fs.writeFileSync(cmocks, fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8') + `\n;var __l0 = __live; __live = function () { var d = __l0(); (d.flights || []).forEach(function (f) { f.rows.forEach(function (r, n) { var g = 0, t = 0; (r.holes || []).forEach(function (h, k) { if (h) { t++; g += h - d.pars[k]; } }); r.thru = t; r.grossToPar = g; r.netToPar = g - (r.hcp || 0); r.pos = String(n + 1); }); }); var N = ${JSON.stringify(note)}, P = ${JSON.stringify(pos)}; if (N) { d.fmtNote = N; d.official = null; var k = 0; (d.flights || []).forEach(function (f) { f.rows.forEach(function (r) { r.net = null; r.netToPar = null; r.pos = P[k++] || ''; }); }); } return d; };`);
    ({ browser, page, errs } = await open(capHtml, cmocks, w)); page.setDefaultTimeout(15000); await page.waitForTimeout(2400); await page.click('#tLive'); await page.waitForTimeout(900);
    const L = w + ' live board, ' + kind + ': ', g = await page.evaluate(() => ({ say: (document.getElementById('bbsSx') || {}).textContent || '', rows: [...document.querySelectorAll('table.lb tr')].slice(1).map(r => [...r.children].map(c => c.textContent.trim())), wide: document.documentElement.scrollWidth > innerWidth + 1, fs: document.getElementById('bbsSx') ? parseFloat(getComputedStyle(document.getElementById('bbsSx')).fontSize) : 99 }));
    if (note) { ok(g.say === note.format + ': ' + note.says && g.fs >= 16 && !g.wide, L + 'says what it does not work out'); ok(g.rows.length > 2 && g.rows.every(r => r[3] === '–' || r[3] === ''), L + 'no net anywhere'); ok(g.rows.slice(0, 3).map(r => r[0]).join() === pos.join() && g.rows.slice(3).every(r => r[0] === ''), L + (kind === 'taught' ? 'nobody has a place' : 'places by gross only')); }
    else ok(!g.say && g.rows[0][0] === '1' && g.rows[1][0] === '2' && /^[E+−-]/.test(g.rows[0][3]), L + 'ranked with net, as before');
    await shot(page, 'live-' + kind.replace(' ', '-'), w);
    const tv = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /clubhouse tv|tv view|\bTV\b/i.test(x.textContent)); if (!b) return false; b.click(); return true; });
    if (tv) { await page.waitForTimeout(1200); const t = await page.evaluate(() => (document.getElementById('bbsTvM') || {}).innerText || ''); const rows = await page.evaluate(() => [...document.querySelectorAll('#bbsTvM tr')].slice(1).map(r => [...r.children].map(c => c.textContent.trim()))); const fs = await page.evaluate(() => { const e = [...document.querySelectorAll('#bbsTvM .tvfl')].find(x => /does not work out/.test(x.textContent)); return e ? parseFloat(getComputedStyle(e).fontSize) : 99; });
      ok(rows.length > 2 && /^[E+−-]/.test(rows[0][2]) && (note ? t.includes(note.says) && fs >= 16 && rows.every(r => r[3] === '–' || r[3] === '') && rows.slice(0, 3).map(r => r[0]).join() === pos.join() : !/does not work out/.test(t) && rows[0][0] === '1' && /^[E+−-]?\d/.test(rows[0][3])), L + 'the clubhouse TV says the same'); await shot(page, 'tv-' + kind.replace(' ', '-'), w); } else ok(false, L + 'no TV button found');
    await browser.close();
  }
}));
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
