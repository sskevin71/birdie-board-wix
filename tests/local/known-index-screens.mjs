// The index on file on the phone, tablet and computer screens of /scorecards (Kevin, Jan 1 2027): an event added by name only, Play a round
// now, and Add a player. Made-up people. Backend: known-index.mjs.
// usage: node tests/local/known-index-screens.mjs <cap.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), [capFile, arg] = process.argv.slice(2), shots = arg || process.env.SHOTS || '';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const D20 = '2026-12-20T18:00:00Z';
const FILE = `
var KN = { 'pete sampson': { hit: { name: 'Peter Sampson', index: 19, asOf: '${D20}' }, many: [] }, 'kevin sample': { hit: { name: 'Kevin Sample', index: 16, asOf: '${D20}' }, many: [] }, 'kurt plus': { hit: { name: 'Kurt Plus', index: -1.5, asOf: '${D20}' }, many: [] },
  'jeff twin': { hit: null, many: [{ name: 'Jeff Twin', index: 12.1, asOf: '${D20}' }, { name: 'Jeffrey Twin JR', index: 3.4, asOf: '${D20}' }] }, 'noel blank': { hit: { name: 'Noel Blank', index: null, asOf: null }, many: [] } };
MOCK.golferIndex = function (n) { (window.__looked = window.__looked || []).push(n); return KN[String(n).toLowerCase()] || { hit: null, many: [] }; }; MOCK.storeSterlingLookup = function (q) { return /^jeff/i.test(q) ? [{ first: 'Jeff', last: 'Twin', index: 12.1 }, { first: 'Jeffrey', last: 'Twin JR', index: 3.4 }] : []; };
var TEES = [{ name: 'White', yards: 6100, rating: 72, slope: 113, par: 72 }, { name: 'Gold', yards: 5600, rating: 70, slope: 113, par: 72 }];
function plays(ix, t) { var x = TEES.filter(function (q) { return q.name === t; })[0], v = ix + x.rating - x.par; return ix == null ? null : Math.round(Math.abs(v) + 1e-9) * Math.sign(v) || 0; }
`;
const EV = extra => FILE + `window.__CAPV = { groups: 1 };
var PP = JSON.parse(sessionStorage.getItem('pp') || 'null') || [['k', 'Kevin Sample', 16, 1, 'kevin sample'], ['p', 'Pete Sampson', 19, 1, 'pete sampson'], ['u', 'Kurt Plus', -1.5, 1, 'kurt plus'], ['j', 'Jeff Twin', null, 0, 'jeff twin'], ['n', 'Noel Blank', null, 0, 'noel blank'], ['g', 'Guest Person', null, 0, '']].map(function (a) { return { key: a[0], name: a[1], index: a[2], auto: !!a[3], tee: 'White', kn: a[4] }; });
MOCK.holesInfo = function () { return { event: { id: 'sample-event', title: 'January 2 practice', format: 'Stroke play' }, isAdmin: true, day: 1, days: 1, dates: [], pars: __PARS, si: __SI, tees: TEES, groups: window.__GR ? [{ name: 'Group 1', time: '9:53 AM', keys: PP.map(function (p) { return p.key; }) }] : [],
  players: PP.map(function (p) { var k = KN[p.kn] || {}, h = p.index == null ? null : plays(p.index, p.tee); return { key: p.key, name: p.name, tee: p.tee, index: p.index, auto: p.auto, hcp: h, gross: h == null, canIndex: true, mine: p.key === 'k', file: k.hit || null, many: k.many || [], holes: Array(18).fill(null), stats: Array(18).fill(null) }; }) }; };
MOCK.holesSetTee = function (ev, key, tee, ix) { (window.__set = window.__set || []).push([key, tee, ix]); var p = PP.filter(function (x) { return x.key === key; })[0]; p.tee = tee; p.auto = false; if (ix === 'none') p.index = null; else if (ix !== '') p.index = /^\\+/.test(ix) ? -Number(ix.slice(1)) : Number(ix); sessionStorage.setItem('pp', JSON.stringify(PP)); return { ok: true }; };
${extra || ''}`;
const RD = `window.__CAPV = { ev: '' };` + FILE + `
MOCK.roundsMine = function () { return { me: { name: 'Kevin Sample' }, rounds: [] }; }; MOCK.roundCourses = function () { return [{ id: 'c1', name: 'Sample Course', city: 'Houston', state: 'TX' }, { id: 'c2', name: 'Plain Links', city: 'Katy', state: 'TX' }]; };
MOCK.roundCourseInfo = function (id) { return { found: true, name: id === 'c1' ? 'Sample Course' : 'Plain Links', par: 72, hasPars: true, hasSi: true, tees: id === 'c1' ? TEES : [], myIndex: 16 }; };
MOCK.roundStart = function (o) { window.__start = o; sessionStorage.setItem('rd', JSON.stringify(o)); return { ok: true, id: 'r1' }; };
MOCK.roundInfo = function () { var o = JSON.parse(sessionStorage.getItem('rd')); return { round: true, isOwner: true, event: { id: 'r1', title: 'Sample Course', format: '' }, days: 1, day: 1, dates: [], pars: __PARS, si: __SI, groups: [], tees: TEES, players: o.players.map(function (p, i) { var ix = p.index === '' ? null : /^\\+/.test(p.index) ? -Number(p.index.slice(1)) : Number(p.index), k = KN[p.name.toLowerCase()] || {}; return { key: 'x' + i, name: p.name, tee: p.tee || 'White', index: ix, hcp: ix == null ? null : plays(ix, p.tee || 'White'), canIndex: true, file: ix == null ? k.hit || null : null, many: ix == null ? k.many || [] : [], mine: !i, holes: Array(18).fill(null), stats: Array(18).fill(null) }; }) }; };
MOCK.roundAddPlayer = function (id, name, hcp, tee, index) { window.__added = { name: name, hcp: hcp, tee: tee, index: index }; var o = JSON.parse(sessionStorage.getItem('rd')); o.players.push({ name: name, tee: tee, index: index }); sessionStorage.setItem('rd', JSON.stringify(o)); return { ok: true, key: 'x' + (o.players.length - 1) }; };`;
const mocks = (body, n) => { const f = path.join(os.tmpdir(), 'known-index-' + n + '.js'); fs.writeFileSync(f, fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8') + body); return f; };
const pic = (p, n) => (shots ? p.screenshot({ path: path.join(shots, n + '.jpg'), type: 'jpeg', quality: 80, fullPage: true }) : null);
const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const small = p => p.evaluate(() => [...document.querySelectorAll('#bbsHH *')].filter(x => x.offsetParent && x.children.length === 0 && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 16).map(x => x.textContent.trim().slice(0, 30)));
const txt = (p, s) => p.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, s), val = (p, s) => p.evaluate(q => (document.querySelector(q) || {}).value, s);
const holes = async (p, sel = '#bbsHH .hhck') => { for (let i = 0; i < 15 && !(await p.$(sel)); i++) { if (i && i % 5 === 0) { console.log('     (slow start: ' + (await txt(p, '#bbsHH')).slice(0, 60) + ' ' + (await p.evaluate(() => (window.__unknown || []).join() + '|' + (window.__calls || []).slice(-3).join()))); await p.reload(); await p.waitForTimeout(1500); } await p.click('#tHoles', { timeout: 1500 }).catch(() => 0); await p.waitForSelector(sel, { timeout: 1500 }).catch(() => 0); } await p.waitForTimeout(300); };
await Promise.all([390, 820, 1280].map(async w => { // side by side, so it is done in a minute
  // ---- an event: who I keep score for
  let { browser, page, errs } = await open(capFile, mocks(EV(), 'ev' + w), w); page.setDefaultTimeout(8000); await holes(page);
  for (const again of ['first load', 'after a refresh']) {
    if (again !== 'first load') { await page.reload(); await page.waitForTimeout(1500); if (!(await page.$('#bbsHH .hhck'))) await holes(page); }
    for (const k of ['p', 'u', 'j', 'n', 'g']) { const q = '#bbsHH [data-k="' + k + '"]'; if (!(await page.isChecked(q))) { await page.click(q); await page.waitForTimeout(60); } }
    const box = await page.evaluate(() => ({ open: document.querySelector('#bbsHH details').open, v: [...document.querySelectorAll('[data-ei]')].map(x => x.value) }));
    ok(box.open && box.v.join() === '16,19,+1.5,,,', w + ' ' + again + ': the indexes are in the boxes without typing, a plus with its plus sign, unknown ones empty (' + box.v.join() + ')');
  }
  let t = await txt(page, '#bbsHH details');
  ok(/Pete Sampson.*Plays to 19 from the White tees\. ✓ Index on file for Peter Sampson, Dec 20/.test(t) && /Plays to 16 from the White tees\. ✓ Index on file, Dec 20/.test(t) && /Plays to \+2 from/.test(t), w + ' what each one plays to shows, and whose index it is');
  ok(/More than one golfer fits this name\. Pick one: Jeff Twin · index 12\.1 Jeffrey Twin JR · index 3\.4/.test(t) && /No index on file yet for Noel Blank/.test(t), w + ' two golfers with the name: you pick; on file without an index: it says so');
  ok(await fits(page) && !(await small(page)).length, w + ' it fits the screen, no fine print ' + (await small(page)).join('|')); await pic(page, 'index-event-' + w);
  await page.click('#bbsHH [data-kn="3"][data-kv="12.1"]'); await page.waitForTimeout(500);
  ok((await page.evaluate(() => JSON.stringify(window.__set))) === '[["j","White","12.1"]]' && (await val(page, '[data-ei="3"]')) === '12.1', w + ' one tap on the right Jeff saves his index, and nobody else\'s is written');
  await page.fill('[data-ei="1"]', '17'); await page.click('#hhTS'); await page.waitForTimeout(500); t = await txt(page, '#bbsHH details');
  ok(/Plays to 17 from.*Use 19, the index on file for Peter Sampson, Dec 20/.test(t) && (await val(page, '[data-ei="1"]')) === '17', w + ' typed over: yours is kept, the one on file is offered'); await pic(page, 'index-typed-over-' + w);
  await page.fill('[data-ei="1"]', ''); await page.click('#hhTS'); await page.waitForTimeout(500); ok((await page.evaluate(() => window.__set.at(-1).join())) === 'p,White,none' && (await val(page, '[data-ei="1"]')) === '', w + ' emptied: it stays empty');
  await page.click('#bbsHH [data-kn="1"]'); await page.waitForTimeout(500); ok((await val(page, '[data-ei="1"]')) === '19', w + ' and one tap puts it back');
  await page.click('#hhGo'); await page.waitForTimeout(500); t = await txt(page, '#bbsHH'); ok(/Pete Sampson · plays to 19 · White tees/.test(t) && /Kurt Plus · plays to \+2/.test(t) && /Guest Person · plays gross/.test(t), w + ' the scoring screen has everyone\'s strokes');
  ok(!errs.length, w + ' event: no page errors ' + errs.join(';')); await browser.close();

  // ---- a team format starts on one team score: the boxes are still open and filled in
  ({ browser, page, errs } = await open(capFile, mocks(EV().replace("format: 'Stroke play'", "format: 'Pinehurst'"), 'pi' + w), w)); await holes(page);
  ok(await page.evaluate(() => document.getElementById('hhTeam').checked && document.querySelector('#bbsHH details').open && document.querySelector('[data-ei="0"]').value === '16'), w + ' a Pinehurst opens with your index in the box too'); await browser.close();

  // ---- with a tee time group: its button goes straight to the holes, except when a name fits two golfers
  ({ browser, page, errs } = await open(capFile, mocks('window.__GR=1;' + EV(), 'gr' + w), w)); page.setDefaultTimeout(8000); await holes(page, '#bbsHH [data-g]');
  await page.click('#bbsHH [data-g="0"]'); await page.waitForTimeout(700); t = await txt(page, '#bbsHH'); ok(/More than one golfer fits Jeff Twin/.test(t) && await page.isVisible('#bbsHH [data-kn="3"][data-kv="3.4"]'), w + ' group button: asks once which Jeff, with both names in view'); await pic(page, 'index-two-names-' + w);
  await page.click('#bbsHH [data-kn="3"][data-kv="3.4"]'); await page.waitForTimeout(500); ok(!/More than one golfer fits Jeff/.test(await txt(page, '#bbsHH')), w + ' the question goes away once answered'); await page.click('#bbsHH [data-g="0"]'); await page.waitForTimeout(500); ok(/Jeff Twin · plays to 3/.test(await txt(page, '#bbsHH')) && !errs.length, w + ' and scoring starts ' + errs.join(';')); await browser.close();

  // ---- Play a round now
  ({ browser, page, errs } = await open(capFile, mocks(RD, 'rd' + w), w)); page.setDefaultTimeout(8000); await page.waitForTimeout(600);
  await page.evaluate(() => [...document.querySelectorAll('#bbsHH button')].find(b => /new round/i.test(b.textContent)).click()); await page.waitForTimeout(600);
  ok((await val(page, '[data-ph="0"]')) === '16', w + ' new round: your own number is there before a course is picked');
  await page.fill('#hhC', 'Sample Cou'); await page.waitForTimeout(200); await page.click('#hhCL [data-ci]'); await page.waitForTimeout(500);
  ok((await val(page, '[data-pi="0"]')) === '16' && /Index on file, Dec 20/.test(await txt(page, '[data-kx="0"]')), w + ' your own index is there with the course');
  await page.selectOption('[data-pt="0"]', 'White'); await page.click('#hhAP'); await page.keyboard.type('pete sampson', { delay: 30 }); await page.waitForTimeout(700);
  ok((await val(page, '[data-pi="1"]')) === '19' && /for Peter Sampson, Dec 20/.test(await txt(page, '[data-kx="1"]')) && (await page.evaluate(() => document.activeElement.getAttribute('data-pn'))) === '1', w + ' typing "pete sampson" fills in 19, and the typing is not interrupted');
  ok(!(await page.evaluate(() => window.__looked)).some(n => /^pete e?$|^pete$/i.test(n)), w + ' half a name is not looked up');
  await page.fill('[data-pn="1"]', 'Pete Sampsonn'); await page.waitForTimeout(600); ok((await val(page, '[data-pi="1"]')) === '', w + ' another name: the old index goes away');
  await page.fill('[data-pi="1"]', '22'); await page.fill('[data-pn="1"]', 'Pete Sampson'); await page.waitForTimeout(600);
  ok((await val(page, '[data-pi="1"]')) === '22' && /Use 19, the index on file/.test(await txt(page, '[data-kx="1"]')), w + ' an index you typed is never changed, the one on file is offered');
  await page.click('[data-kx="1"] [data-kn]'); await page.selectOption('[data-pt="1"]', 'Gold'); ok((await val(page, '[data-pi="1"]')) === '19' && /Plays to 17 from the Gold tees/.test(await txt(page, '[data-pp="1"]')), w + ' one tap uses it: 17 from Gold');
  await page.click('#hhAP'); await page.keyboard.type('Kurt Plus'); await page.waitForTimeout(600); await page.selectOption('[data-pt="2"]', 'White'); ok((await val(page, '[data-pi="2"]')) === '+1.5' && /Plays to \+2/.test(await txt(page, '[data-pp="2"]')), w + ' a plus handicap fills in with its plus sign');
  await page.click('#hhAP'); await page.keyboard.type('Jeff Twin'); await page.waitForTimeout(600); await page.selectOption('[data-pt="3"]', 'White'); ok((await val(page, '[data-pi="3"]')) === '' && /Pick one/.test(await txt(page, '[data-kx="3"]')), w + ' two golfers with the name: you pick');
  ok(await fits(page) && !(await small(page)).length, w + ' new round fits the screen, no fine print'); await pic(page, 'index-new-round-' + w);
  await page.click('#hhSt'); await page.waitForTimeout(500); ok(/More than one golfer fits Jeff Twin/.test(await txt(page, '#bbsHH')) && !(await page.evaluate(() => window.__start)), w + ' Start asks once which Jeff it is');
  await page.click('[data-kx="3"] [data-kv="3.4"]'); await page.click('#hhAP'); await page.keyboard.type('Noel Blank'); await page.selectOption('[data-pt="4"]', 'White'); await page.click('#hhSt'); await page.waitForTimeout(900);
  ok((await page.evaluate(() => window.__start.players.map(p => p.index).join())) === '16,19,+1.5,3.4,', w + ' the round starts with everyone\'s index, also right after a name was typed');
  await page.click('#hhPk').catch(() => 0); await page.waitForTimeout(600);
  await page.type('#hhAN', 'Pete Sampson Two'); await page.fill('#hhAN', 'Jeff Twin'); await page.waitForTimeout(600); ok(/Pick one/.test(await txt(page, '#hhAK')), w + ' Add a player: two with the name, you pick'); await page.click('#hhAK [data-kv="12.1"]');
  await page.selectOption('#hhAT', 'White'); await pic(page, 'index-add-player-' + w); await page.click('#hhAB'); await page.waitForTimeout(700); ok((await page.evaluate(() => window.__added && window.__added.index)) === '12.1', w + ' and he is added with it');
  await page.fill('#hhAN', 'Kevin Sample'); await page.selectOption('#hhAT', 'White'); await page.click('#hhAB'); await page.waitForTimeout(800); ok((await page.evaluate(() => window.__added.index)) === '16', w + ' Add right after typing still waits for the index');
  ok(await fits(page) && !errs.length, w + ' round: fits, no page errors ' + errs.join(';')); await browser.close();

  // ---- a course with no rated tees: the box is the handicap itself
  ({ browser, page, errs } = await open(capFile, mocks(RD, 'rd' + w), w)); page.setDefaultTimeout(8000); await page.waitForTimeout(600);
  await page.evaluate(() => [...document.querySelectorAll('#bbsHH button')].find(b => /new round/i.test(b.textContent)).click()); await page.waitForTimeout(500); await page.click('#hhAP'); await page.keyboard.type('Kurt Plus'); await page.waitForTimeout(700);
  await page.click('#hhAP'); await page.keyboard.type('Jeff'); await page.waitForTimeout(700); await page.click('[data-pl="2"] [data-sm="0"]'); await page.waitForTimeout(500); ok((await val(page, '[data-pn="2"]')) === 'Jeff Twin' && (await val(page, '[data-ph="2"]')) === '12' && !/Pick one/.test(await txt(page, '[data-kx="2"]')), w + ' tapping one Jeff in the list as you type settles it');
  ok((await val(page, '[data-ph="1"]')) === '+2', w + ' no course tees: +1.5 goes in as +2'); ok(!errs.length, w + ' no page errors ' + errs.join(';')); await browser.close();
}));
console.log(bad ? 'FAIL ' + bad : 'PASS all'); process.exit(bad ? 1 : 0);
