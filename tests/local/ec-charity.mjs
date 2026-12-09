// Checks the My Event Center bbs-ched1 block (a charity event's Set up / edit event screen: nine icon tiles, one card
// at a time; levels, extras and contests one line each; each sponsor one line that opens) with sample data.
// usage: node tests/local/ec-charity.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [folder for screenshots]
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = process.argv[3];
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  const vh = w < 700 ? 844 : 800, phone = w < 700;
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => !document.getElementById('ce1Nav') && !document.body.classList.contains('bbs-ce1')), w + ' the event page itself is left alone');
  await page.click('#gvEdit'); await page.waitForTimeout(600);
  const st = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, v = document.getElementById('bbsGV'), tabs = [...document.querySelectorAll('#ce1Nav button')], cards = [...v.querySelectorAll(':scope > .cd.cf')].filter(vis);
    return { h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth, tabs: tabs.map(b => b.querySelector('.l').textContent + (b.querySelector('.n') ? '(' + b.querySelector('.n').textContent + ')' : '') + (b.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' '),
      cards: cards.map(c => c.querySelector('h3').textContent + (c.querySelector('h3').offsetHeight > 2 ? ' (heading shows)' : '')).join('|'), play: vis(document.getElementById('bbsPlay')), save: vis(document.getElementById('chSave')) && vis(document.getElementById('eCan')),
      small: [...v.querySelectorAll('#ce1Nav span, .cd.cf label, .cd.cf .x, .ce1-th span, .ce1-sum *, .ce1-all, .cd.cf .rm')].filter(e => vis(e) && !e.classList.contains('ce1-vh') && parseFloat(getComputedStyle(e).fontSize) < 16).length,
      low: [...v.querySelectorAll('#ce1Nav button, .ce1-sum, .ce1-all, .cd.cf .rm, .cd.cf input:not([type=checkbox]):not([type=file]), .cd.cf select')].filter(e => vis(e) && e.offsetHeight < 44).length }; });
  const tab = async (name) => { await page.click('#ce1Nav button[data-ce1="' + name + '"]'); await page.waitForTimeout(200); return st(); };
  const fits = (s, max, was, name) => ok(s.h <= vh * max && s.side, w + ' ' + name + ': ' + (s.h / vh).toFixed(2) + ' screens, no sideways scroll (was ' + was + ')');
  let s = await st();
  ok(s.tabs === 'Logo Event* Course Fees Levels(10) Sponsors(14) Extras(4) Contests(5) Details', w + ' nine icon tiles with counts, Event chosen (' + s.tabs + ')');
  ok(s.cards === 'Event' && s.save && !s.play, w + ' only the Event card shows, with Save and Cancel; the Play bar is hidden');
  ok(await page.evaluate(() => { const t = [...document.querySelectorAll('#ce1Nav button')], r = e => e.getBoundingClientRect(); return t.filter(x => Math.abs(r(x).top - r(t[0]).top) < 4).length; }) === (phone ? 3 : 9), w + ' tiles ' + (phone ? 3 : 9) + ' across');
  fits(s, phone ? 1.45 : 1.3, phone ? '23.2' : '15.0', 'Set up / edit event'); // 1.4 -> 1.45 on a phone: the shut 'Team handicap' bar (bbs-thf, Dec 8 2026)
  ok(!s.small && !s.low, w + ' Event: 16 px text, 44 px controls (' + s.small + ',' + s.low + ')');
  if (shots) await page.screenshot({ path: path.join(shots, 'ched-event-' + w + '.png'), fullPage: true });
  for (const [name, card, max] of [['Logo', 'Event logo', 1.3], ['Course', 'Course', 1.3], ['Fees', 'Field, fees & sign-up', 1.5], ['Extras', 'Extras for sale', 1.4], ['Contests', 'On-course contests', 1.3], ['Details', 'Details for players', 1.3]]) {
    s = await tab(name); ok(s.cards === card && s.save && !s.small && !s.low, w + ' ' + name + ' tile shows the ' + card + ' card alone, 16 px text, 44 px controls (' + s.small + ',' + s.low + ')'); fits(s, max, 'part of the long screen', name);
    if (shots) await page.screenshot({ path: path.join(shots, 'ched-' + name + '-' + w + '.png'), fullPage: true });
  }
  // rows of extras and contests: one line each on a desktop, labelled for a screen reader
  const rowsOf = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter(r => r.offsetParent).map(r => ({ h: r.offsetHeight, lab: [...r.querySelectorAll('input,select')].every(c => c.getAttribute('aria-label')), x: (r.querySelector('.ce1-x') || {}).title || '' })), sel);
  s = await tab('Extras'); let r = await rowsOf('[data-ext]');
  ok(r.length === 4 && r.every(x => x.h <= 60 && x.lab && x.x === 'Remove'), w + ' Extras: 4 one-line rows (' + r[0].h + ' px) with a bin button, every box named');
  s = await tab('Contests');
  const con = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, rs = [...document.querySelectorAll('[data-con]')]; return { n: rs.length, shown: rs.filter(vis).length, open: rs.map((r, i) => vis(r.querySelector('.kt')) ? i : -1).filter(i => i >= 0).join(','), h: Math.max(...rs.filter(vis).map(r => r.offsetHeight)), t: rs.map(r => r.querySelector('.ce1-sum').textContent.replace(/\s+/g, ' ').trim()), labels: rs.filter(vis).map(r => [...r.querySelectorAll('label')].filter(vis).length).join(',') }; });
  let c = await con();
  ok(c.n === 5 && c.shown === 5 && c.open === '' && c.h <= 64 && /^Closest to the pin ?Hole 3 · Sample Sponsor 3/.test(c.t[0]) && /^Putting contest ?No hole yet · No sponsor/.test(c.t[4]), w + ' Contests: 5 one-line rows (' + c.h + ' px): contest, hole, sponsor (' + c.t[0] + ')');
  await page.click('[data-con] >> nth=2 >> .ce1-sum'); await page.waitForTimeout(200); c = await con(); s = await st();
  ok(c.open === '2' && c.shown === 1 && c.labels === '3' && !s.small && !s.low, w + ' tapping a contest opens its three boxes, with their labels, in place of the list');
  if (shots) await page.screenshot({ path: path.join(shots, 'ched-Contest-open-' + w + '.png'), fullPage: true });
  await page.selectOption('[data-con] >> nth=2 >> .kh', '7'); await page.selectOption('[data-con] >> nth=2 >> .ks', 'Sample Sponsor 9'); await page.waitForTimeout(100); c = await con();
  ok(/^Long drive ?Hole 7 · Sample Sponsor 9/.test(c.t[2]), w + ' the contest line follows what is picked (' + c.t[2] + ')');
  await page.click('[data-con] >> nth=2 >> .ce1-sum'); await page.waitForTimeout(200);
  await page.click('#bbsGV .cd.cf:not(.ce1-off) [data-add="contests"]'); await page.waitForTimeout(300); c = await con(); s = await st();
  ok(c.n === 6 && c.open === '5' && /Contests\(6\)\*/.test(s.tabs) && await page.evaluate(() => /kt/.test(document.activeElement.className)), w + ' Add a contest: the new one opens with the cursor in Contest; the tile says 6');
  await page.click('[data-con] >> nth=5 >> .rm'); await page.waitForTimeout(300); c = await con();
  ok(c.n === 5 && c.open === '' && c.shown === 5 && /^Long drive ?Hole 7/.test(c.t[2]), w + ' Remove takes the new contest away and brings the list back');
  // sponsor levels
  s = await tab('Levels'); r = await rowsOf('[data-tier]');
  ok(s.cards === 'Sponsor levels' && r.length === 6 && r.every(x => x.h <= 56 && x.lab && x.x === 'Remove level') && await page.evaluate(() => document.querySelector('.cd.cf:not(.ce1-off) .ce1-all').textContent) === 'Show all 10 levels', w + ' Levels: 6 of 10 one-line rows (' + r[0].h + ' px), "Show all 10 levels", bin button says Remove level');
  fits(s, 1.5, 'part of the long screen', 'Levels');
  if (shots) await page.screenshot({ path: path.join(shots, 'ched-Levels-' + w + '.png'), fullPage: true });
  await page.click('#bbsGV .cd.cf:not(.ce1-off) [data-add="tiers"]'); await page.waitForTimeout(300); s = await st();
  ok(/Levels\(11\)\*/.test(s.tabs) && s.cards === 'Sponsor levels' && (await rowsOf('[data-tier]')).length === 11 && await page.evaluate(() => { const rs = document.querySelectorAll('[data-tier]'); return document.activeElement === rs[rs.length - 1].querySelector('.tl'); }), w + ' Add a level: all 11 rows show, the tile says 11, the new Level box has the cursor');
  await page.fill('[data-tier] >> nth=10 >> .tl', 'Sample Level'); await page.click('[data-tier] >> nth=9 >> .ce1-x'); await page.waitForTimeout(300); s = await st();
  ok(/Levels\(10\)\*/.test(s.tabs) && await page.evaluate(() => { const rs = document.querySelectorAll('[data-tier]'); return rs.length === 10 && rs[9].querySelector('.tl').value === 'Sample Level'; }), w + ' the bin removes its own row and keeps what was typed in the others');
  // sponsors
  s = await tab('Sponsors');
  const sp = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, rs = [...document.querySelectorAll('[data-spn]')];
    return { n: rs.length, shown: rs.filter(vis).length, open: rs.map((r, i) => vis(r.querySelector('.sc')) ? i : -1).filter(i => i >= 0).join(','), first: rs[0].querySelector('.ce1-sum').textContent.replace(/\s+/g, ' ').trim(), last: rs[rs.length - 1].querySelector('.ce1-sum').textContent.replace(/\s+/g, ' ').trim(),
      all: (document.querySelector('.ce1-all') || {}).textContent || '', lineH: Math.max(...rs.filter(vis).filter(r => !vis(r.querySelector('.sc'))).map(r => r.offsetHeight)), focus: document.activeElement.className }; });
  let p = await sp();
  ok(s.cards === 'Sponsors' && p.n === 14 && p.shown === 6 && p.open === '' && p.all === 'Show all 14 sponsors' && p.lineH <= 64, w + ' Sponsors: 6 of 14 one-line rows (' + p.lineH + ' px), "Show all 14 sponsors"');
  ok(/^Sample Sponsor 1 ?Title · \$5,000 ?Paid/.test(p.first) && await page.evaluate(() => !document.querySelector('.ce1-sum .c').offsetParent), w + ' a sponsor line: company, level, amount, Paid (' + p.first + ')');
  fits(s, phone ? 1.45 : 1.35, 'part of the long screen', 'Sponsors');
  ok(!s.small && !s.low, w + ' Sponsors: 16 px text, 44 px rows');
  if (shots) await page.screenshot({ path: path.join(shots, 'ched-Sponsors-' + w + '.png'), fullPage: true });
  await page.click('[data-spn] >> nth=1 >> .ce1-sum'); await page.waitForTimeout(200); p = await sp(); s = await st();
  ok(p.open === '1' && p.shown === 1 && !p.all && await page.evaluate(() => !!document.querySelectorAll('[data-spn]')[1].querySelector('.ce1-sum .c').offsetParent), w + ' tapping a sponsor opens its form in place of the list; its line says Close');
  fits(s, 1.5, 'part of the long screen', 'Sponsors with one open');
  if (shots) await page.screenshot({ path: path.join(shots, 'ched-Sponsor-open-' + w + '.png'), fullPage: true });
  await page.fill('[data-spn] >> nth=1 >> .sc', 'Sample Changed Co'); await page.check('[data-spn] >> nth=1 >> .sk'); await page.waitForTimeout(100);
  ok(/^Sample Changed Co ?Presenting · \$4,550 ?Paid/.test(await page.evaluate(() => document.querySelectorAll('[data-spn]')[1].querySelector('.ce1-sum').textContent.replace(/\s+/g, ' ').trim())), w + ' the line follows what is typed and ticked');
  await page.click('[data-spn] >> nth=1 >> .ce1-sum'); await page.waitForTimeout(200); p = await sp();
  ok(p.open === '' && p.shown === 6 && p.all === 'Show all 14 sponsors', w + ' tapping its line again brings the list back');
  await page.click('.ce1-all'); await page.waitForTimeout(200); p = await sp();
  ok(p.shown === 14 && !p.all, w + ' Show all shows the 14');
  await page.click('#bbsGV .cd.cf:not(.ce1-off) [data-add="sponsors"]'); await page.waitForTimeout(300); p = await sp(); s = await st();
  ok(p.n === 15 && p.open === '14' && p.shown === 1 && /Sponsors\(15\)\*/.test(s.tabs) && /sc/.test(p.focus) && /^New sponsor/.test(p.last), w + ' Add a sponsor: the new one opens with the cursor in Company; the tile says 15');
  await page.fill('[data-spn] >> nth=14 >> .sc', 'Sample New Co'); await page.selectOption('[data-spn] >> nth=14 >> .sl', 'Hole'); await page.waitForTimeout(150); p = await sp();
  ok(/^Sample New Co ?Hole · \$2,750 ?Not paid/.test(p.last), w + ' picking a level fills the amount as before (' + p.last + ')');
  // Save sends every field, shown or not
  await page.click('#ce1Nav button[data-ce1="Details"]'); await page.waitForTimeout(150);
  await page.click('#chSave'); await page.waitForTimeout(900);
  const sv = await page.evaluate(() => { const a = window.__saved; if (!a) return null; const d = a[2], c = d.charity; return { org: a[0], title: d.title, course: d.course, format: d.format, status: d.status, fee: String(c.playerFee), pay: c.payments.join(','), tiers: c.tiers.length, t9: c.tiers[9].level, sp: c.sponsors.length, s1: c.sponsors[1].company + '/' + c.sponsors[1].paid, s14: c.sponsors[14].company + '/' + c.sponsors[14].level + '/' + c.sponsors[14].amount, ex: c.extras.length, con: c.contests.length, c2: c.contests[2].type + '/' + c.contests[2].hole + '/' + c.contests[2].sponsor, det: d.details }; });
  ok(sv && sv.org === 'charity-one' && sv.title === 'Sample Charity Classic' && sv.course === 'Sample Golf Club' && sv.format === 'Stroke play' && sv.status === 'open' && sv.fee === '150' && sv.pay === 'Check,Cash at check-in' && sv.det === 'Sample details for the test.', w + ' Save sends the fields of the cards that are not showing');
  ok(sv && sv.tiers === 10 && sv.t9 === 'Sample Level' && sv.sp === 15 && sv.s1 === 'Sample Changed Co/true' && sv.s14 === 'Sample New Co/Hole/2750' && sv.ex === 4 && sv.con === 5 && sv.c2 === 'Long drive/7/Sample Sponsor 9', w + ' Save sends 10 levels, 15 sponsors (the changed and the new one), 4 extras, 5 contests');
  ok(await page.evaluate(() => !document.getElementById('ce1Nav') && !document.body.classList.contains('bbs-ce1') && !!document.getElementById('gvEdit')), w + ' after Save the event page is back');
  await page.click('#gvEdit'); await page.waitForTimeout(500); s = await st();
  ok(/Event\*/.test(s.tabs) && s.cards === 'Event', w + ' opening the screen again starts on Event');
  await page.click('#eCan'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.getElementById('ce1Nav') && !document.body.classList.contains('bbs-ce1')), w + ' Cancel goes back to the event page');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
