// Checks bbs-thf (HANDICAP ALLOWANCES item 2, Kevin Dec 7 2026): My Event Center's Add event, Edit event and charity
// Set up / edit event each have a 'Team handicap' box under Minimum drives (teams, allowance %, % of team total or USGA split);
// an untouched box sends nothing (the event keeps what it had); a changed box sends patch.teamHcp; an event that is a
// 3-player team at 25% opens with those values. Also the pure backend rules (teamHcpForm / applyTeamHcpForm, teamHcpMethod).
// usage: node tests/local/ec-thf.mjs <ec.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ecHtml = process.argv[2];

// ---- backend rules (pure)
const th = await import(path.join(here, '../../src/backend/teamHandicap.js'));
let f = th.teamHcpForm({ size: 3, allowance: '25', method: 'pct' });
ok(JSON.stringify(f) === '{"size":3,"allowance":25,"method":"pct"}', 'teamHcpForm 3 / 25 / pct ' + JSON.stringify(f));
f = th.teamHcpForm({ size: 1, allowance: '', method: 'usga' });
ok(f.size === 1 && f.allowance === null && f.method === 'pct', 'individual: blank allowance = null (100%), method pct');
let threw = ''; try { th.teamHcpForm({ size: 3, allowance: '150' }); } catch (e) { threw = e.message; }
ok(/1 to 100/.test(threw), 'allowance 150 refused: ' + threw);
threw = ''; try { th.teamHcpForm({ size: 6 }); } catch (e) { threw = e.message; }
ok(/1 to 4/.test(threw), 'team of 6 refused');
let ev = { title: 'x', details: 'Bring a towel' };
th.applyTeamHcpForm(ev, th.teamHcpForm({ size: 3, allowance: '', method: 'usga' }));
ok(ev.teamSize === 3 && ev.unit === 'team' && ev.handicapAllowance === null && ev.teamHcpMethod === 'usga' && ev.details === 'Bring a towel', 'text details kept; method on the row ' + JSON.stringify(ev));
ok(th.teamHcpMethod(ev) === 'usga' && th.isTeamEvent(ev), 'teamHcpMethod reads the row; it is a team event');
let t = th.teamHandicap([6, 12, 20], ev);
ok(t.value === 6 && /USGA split/.test(t.text), '3-man USGA split 6/12/20 = 6 ' + t.text);
ev = { details: { teamHcpMethod: 'pct', x: 1 } };
th.applyTeamHcpForm(ev, th.teamHcpForm({ size: 4, allowance: '20', method: 'usga' }));
ok(ev.details.teamHcpMethod === 'usga' && ev.details.x === 1 && !('teamHcpMethod' in ev), 'object details: method saved in details, rest kept');
th.applyTeamHcpForm(ev, th.teamHcpForm({ size: 1, allowance: '', method: 'usga' }));
ok(ev.teamSize === 1 && ev.unit === 'player' && !th.isTeamEvent(ev) && ev.handicapAllowance === null, 'back to individual: not a team event');
ok(th.teamHcpMethod({ details: { teamHcpMethod: 'usga' } }) === 'usga' && th.teamHcpMethod({}) === 'pct', 'board events (details.teamHcpMethod) unchanged');
const sheet = await import(path.join(here, '../../src/backend/tournamentSheet.js'));
const lines = sheet.competitionLines({ teamSize: 3, teamHcpMethod: 'usga' }, Object.assign({}, sheet.DEFAULT_DETAILS));
ok(lines.some(l => /USGA scramble split/.test(l)), 'rules sheet names the USGA split for a My Event Center event');

// ---- forms (sample data)
const mocks = '/tmp/thf-ec-mocks.js';
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + `
var _gp0 = MOCK.groupPage; MOCK.groupPage = function (o, e) { var r = _gp0(o, e); if (window.__teamEv && r && r.event) Object.assign(r.event, window.__teamEv); return r; };
`);
for (const w of [390, 1280]) {
  // Edit event: untouched sends no teamHcp
  let { browser, page, errs } = await open(ecHtml, mocks, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(1300);
  await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(400);
  await page.click('#gvEdit'); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const b = document.querySelector('#bbsGV .thf-box[data-thf="emd"]'); return { has: !!b, after: !!(b && b.previousElementSibling && b.previousElementSibling.matches('.md-box')), size: (document.getElementById('emdThS') || {}).value, mHidden: (document.getElementById('emdThMr') || {}).hidden }; });
  ok(await page.evaluate(() => { const i = document.getElementById('emdOn'); return i.getBoundingClientRect().width <= 30; }), w + ' Edit event: Minimum drives tick box is 24 px again (its words show)');
  ok(s.has && s.after && s.size === '1' && s.mHidden === true, w + ' Edit event: Team handicap box under Minimum drives, Individual, method hidden ' + JSON.stringify(s));
  await page.evaluate(() => document.getElementById('eSave').click()); await page.waitForTimeout(1000);
  s = await page.evaluate(() => window.__saved || []);
  ok(s[2] && s[2].title !== undefined && !('teamHcp' in s[2]), w + ' Edit event: untouched box sends no teamHcp');
  await browser.close();
  // Edit event of a 3-man 25% team event: opens with those; change to USGA and save
  ({ browser, page, errs } = await open(ecHtml, mocks, w)); page.setDefaultTimeout(8000);
  await page.evaluate(() => { window.__teamEv = { teamSize: 3, unit: 'team', handicapAllowance: 25, teamHcpMethod: 'pct' }; });
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(1300);
  await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(400);
  await page.click('#gvEdit'); await page.waitForTimeout(2500);
  s = await page.evaluate(() => ({ size: document.getElementById('emdThS').value, a: document.getElementById('emdThA').value, m: document.getElementById('emdThM').value, shown: !document.getElementById('emdThMr').hidden, hint: document.getElementById('emdThH').textContent }));
  ok(s.size === '3' && s.a === '25' && s.m === 'pct' && s.shown && /25% of the team/.test(s.hint), w + ' Edit event: a 3-man 25% event opens 3 / 25 / % of team total ' + JSON.stringify(s));
  ok(await page.evaluate(() => /3-player teams · 25% of total/.test(document.getElementById('emdThU').textContent) && !document.querySelector('.thf-box[data-thf="emd"]').open), w + ' Edit event: shut, the bar names the choice');
  await page.click('.thf-box[data-thf="emd"] > summary');
  await page.selectOption('#emdThM', 'usga'); await page.waitForTimeout(100);
  ok(await page.evaluate(() => /USGA split/.test(document.getElementById('emdThH').textContent)), w + ' Edit event: the words follow the choice');
  await page.evaluate(() => document.getElementById('eSave').click()); await page.waitForTimeout(1000);
  s = await page.evaluate(() => (window.__saved || [])[2] || {});
  ok(JSON.stringify(s.teamHcp) === '{"size":3,"allowance":"25","method":"usga"}', w + ' Edit event: Save sends teamHcp ' + JSON.stringify(s.teamHcp));
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' Edit event: no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  // Add event
  ({ browser, page, errs } = await open(ecHtml, mocks, w)); page.setDefaultTimeout(8000);
  await page.waitForTimeout(900);
  await page.click('#bbsQk [data-q="add"]'); await page.waitForTimeout(1200);
  s = await page.evaluate(() => { const b = document.querySelector('#bbsAE .thf-box[data-thf="amd"]'); return { has: !!b, inDetails: !!(b && b.closest('.f.x')), shown: !!(b && b.offsetParent) }; });
  ok(s.has && s.inDetails && !s.shown, w + ' Add event: box under the Details for players bar (form stays one screen) ' + JSON.stringify(s));
  await page.click('#bbsAE .aex'); await page.waitForTimeout(200);
  await page.selectOption('#aeG', 'trip-one'); await page.waitForTimeout(100); await page.selectOption('#aeK', 'guys'); await page.fill('#aeT', 'Sample Team Event'); await page.selectOption('#aeF', 'Other'); await page.fill('#aeFo', 'Sample scramble');
  await page.click('.thf-box[data-thf="amd"] > summary');
  await page.selectOption('#amdThS', '4'); await page.fill('#amdThA', '20'); await page.waitForTimeout(100);
  ok(await page.evaluate(() => !document.getElementById('amdThMr').hidden && /20% of the team/.test(document.getElementById('amdThH').textContent) && /4-player teams · 20% of total/.test(document.getElementById('amdThU').textContent)), w + ' Add event: 4-player teams shows the method and 20% words');
  await page.fill('#amdThA', '150'); await page.waitForTimeout(100);
  ok(await page.evaluate(() => !document.getElementById('amdThE').hidden), w + ' Add event: 150% shows the error line');
  await page.fill('#amdThA', '20');
  await page.click('#aeSave'); await page.waitForTimeout(900);
  s = await page.evaluate(() => (window.__added || [])[1] || {});
  ok(JSON.stringify(s.teamHcp) === '{"size":4,"allowance":"20","method":"pct"}', w + ' Add event: sends teamHcp ' + JSON.stringify(s.teamHcp));
  await browser.close();
  // Charity Set up / edit event
  ({ browser, page, errs } = await open(ecHtml, mocks, w)); page.setDefaultTimeout(8000);
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200);
  await page.click('#gvEdit'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => !!(document.querySelector('.thf-box[data-thf="cmd"] > summary') || {}).offsetParent && /Individual/.test(document.getElementById('cmdThU').textContent)), w + ' charity: Team handicap bar on the Event card');
  await page.evaluate(() => document.getElementById('chSave').click()); await page.waitForTimeout(1000);
  s = await page.evaluate(() => (window.__saved || [])[2] || {});
  ok(s.title !== undefined && !('teamHcp' in s), w + ' charity: untouched sends no teamHcp');
  await page.waitForTimeout(600);
  await browser.close();
  ({ browser, page, errs } = await open(ecHtml, mocks, w)); page.setDefaultTimeout(8000);
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200);
  await page.click('#gvEdit'); await page.waitForTimeout(800);
  await page.click('.thf-box[data-thf="cmd"] > summary');
  await page.selectOption('#cmdThS', '4'); await page.selectOption('#cmdThM', 'usga');
  await page.evaluate(() => document.getElementById('chSave').click()); await page.waitForTimeout(1000);
  s = await page.evaluate(() => (window.__saved || [])[2] || {});
  ok(JSON.stringify(s.teamHcp) === '{"size":4,"allowance":"","method":"usga"}', w + ' charity: sends teamHcp ' + JSON.stringify(s.teamHcp));
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' charity: no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
