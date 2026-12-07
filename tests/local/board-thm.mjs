// Checks the bbs-thm block (Kevin, Dec 7 2026, team handicap): /board Scores & results shows each team's 'Team handicap' box
// (number, the method's working, net = gross − team handicap) and 'needs a handicap'; the event form has the Team handicap choice
// and Save sends it. usage: node tests/local/board-thm.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-thm-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__saves = []; var _bse = MOCK.boardSaveEvent; MOCK.boardSaveEvent = function (ev) { window.__saves.push(JSON.parse(JSON.stringify(ev))); return _bse(ev); };
var _bf = MOCK.boardField; MOCK.boardField = function (id) { var r = _bf(id); r = (r || []).map(function (x, i) { return Object.assign({}, x, i < 3 ? { teamId: 'tA', teamHcp: { value: 13, text: '25% of team total 52 = 13' } } : i < 5 ? { teamId: 'tB', teamHcp: { value: null, text: 'needs a handicap' } } : {}); }); window.__field = r; return r; };
var _bsc = MOCK.boardScorecards; MOCK.boardScorecards = function (id) { var r = _bsc(id); if (r && r.cards && r.cards[0]) r.cards[0].teams = [{ names: ['Able, A', 'Baker, B', 'Cole, C'], value: 13, text: '25% of team total 52 = 13' }]; return r; };
MOCK.boardScores = function () { return [
  { key: 't1', entryId: 'e1', flight: 1, status: 'entered', names: ['Able, A', 'Baker, B', 'Cole, C'], players: [{ entryId: 'e1', name: 'Able, A', status: 'entered', hcp: 10 }, { entryId: 'e2', name: 'Baker, B', status: 'entered', hcp: 18 }, { entryId: 'e3', name: 'Cole, C', status: 'entered', hcp: 24 }], handicap: 10, gross: 62, net: 49, teamHcp: { value: 13, total: 52, method: 'pct', text: '25% of team total 52 = 13' } },
  { key: 't2', entryId: 'e4', flight: 1, status: 'entered', names: ['Dunn, D', 'Eads, E', 'Fox, F'], players: [{ entryId: 'e4', name: 'Dunn, D', status: 'entered', hcp: 8 }, { entryId: 'e5', name: 'Eads, E', status: 'entered', hcp: null }, { entryId: 'e6', name: 'Fox, F', status: 'entered', hcp: 20 }], handicap: 8, gross: null, net: null, teamHcp: { value: null, total: null, method: 'pct', text: 'needs a handicap' } },
  { key: 'e7', entryId: 'e7', flight: 2, status: 'entered', names: ['Solo, S'], players: [{ entryId: 'e7', name: 'Solo, S', status: 'entered', hcp: 12 }], handicap: 12, gross: null, net: null } ]; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(1500);
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => [...document.querySelectorAll('#app .thm-box')].map(b => ({ t: b.textContent, need: b.classList.contains('thm-need'), row: (b.closest('tr') || {}).querySelector ? b.closest('tr').querySelector('input[data-g]').dataset.g : '' })));
  ok(s.length === 2, w + ' two team boxes (the single player has none) ' + s.length);
  ok(s[0] && s[0].row === 'e1' && s[0].t === 'Team handicap 13 · 25% of team total 52 = 13 · net = gross − 13', w + ' team 1: ' + (s[0] && s[0].t));
  ok(s[1] && s[1].need && /needs a handicap/.test(s[1].t), w + ' team 2: needs a handicap ' + (s[1] && s[1].t));
  s = await page.evaluate(() => { const tr = document.querySelector('input[data-g="e1"]').closest('tr'); const c = [...tr.children].find(x => x.classList.contains('n')); return c ? c.textContent : ''; });
  ok(s === '13', w + ' Hcp column shows the team number ' + s);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll on Scores');
  // Field
  await page.evaluate(() => go('field')); await page.waitForTimeout(2500);
  s = await page.evaluate(() => [...document.querySelectorAll('#app .thm-box')].map(b => b.textContent));
  ok(s.length === 2 && s[0] === 'Team handicap 13 · 25% of team total 52 = 13' && /needs a handicap/.test(s[1]), w + ' Field: one box per team, on its first player ' + JSON.stringify(s));
  // printed scorecards
  await page.evaluate(() => go('cards')); await page.waitForTimeout(2500);
  s = await page.evaluate(() => [...document.querySelectorAll('.thm-card')].map(x => x.textContent));
  ok(s.length >= 1 && s[0] === 'Team handicap 13 · Able, A / Baker, B / Cole, C (25% of team total 52 = 13)', w + ' printed card: team handicap under the heading ' + JSON.stringify(s.slice(0, 2)));
  // event form
  await page.evaluate(() => { go('events', 'ev2'); }); await page.waitForTimeout(2200);
  const openCard = () => page.evaluate(() => { const a = document.getElementById('f_handicapAllowance'); if (a.offsetHeight) return; const h = a.closest('.card').querySelector('.ef1-h'); if (h) h.click(); });
  await openCard(); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const a = document.getElementById('f_handicapAllowance'), t = document.getElementById('f_teamHcpMethod'); return !!(a && t && a.offsetHeight && a.closest('.card') === t.closest('.card')); }), w + ' the choice sits in the same bar as the allowance');
  s = await page.evaluate(() => { const x = document.getElementById('f_teamHcpMethod'); return x ? { v: x.value, n: x.options.length, h: x.offsetHeight } : null; });
  ok(s && s.v === 'pct' && s.n === 2 && s.h >= 44, w + ' event form: Team handicap choice, % of team total by default ' + JSON.stringify(s));
  await page.selectOption('#f_teamHcpMethod', 'usga');
  await page.evaluate(() => saveEvent('ev2')); await page.waitForTimeout(1500);
  s = await page.evaluate(() => window.__saves.slice(-1)[0] || {});
  ok(s.teamHcpMethod === 'usga' && s.details && s.details.teamHcpMethod === 'usga', w + ' Save sends teamHcpMethod usga');
  await page.evaluate(() => { const e = S.events.find(e => e._id === 'ev2'); e.details = Object.assign({}, e.details || {}, { teamHcpMethod: 'usga' }); go('events', 'ev2'); }); await page.waitForTimeout(2000); await openCard(); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('f_teamHcpMethod').value === 'usga'), w + ' an event saved with the USGA split opens with it');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
