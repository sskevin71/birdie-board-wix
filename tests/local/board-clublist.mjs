// Checks the bbs-club1 block: the Sterling (non-MGA) member list for open events on /board (Events → Sterling member list).
// usage: node tests/local/board-clublist.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const T = ms => page.waitForTimeout(ms);
  await page.evaluate(() => { go('events') }); await T(1500);
  ok(await page.evaluate(() => { const b = document.getElementById('cl1Open'); const s = b && getComputedStyle(b); return !!b && document.querySelectorAll('#cl1Open').length === 1 && s.backgroundColor !== 'rgba(0, 0, 0, 0)' && b.getBoundingClientRect().height >= 44; }), w + ' Events: one "Sterling member list" button, filled, 44 px tall');
  await page.click('#cl1Open'); await T(900);
  ok(await page.evaluate(() => /Sterling member list/.test(document.querySelector('#app h2').textContent) && document.getElementById('cl1N').textContent === '11 on the list'), w + ' screen opens with the count (11 on the list, 1 taken off)');
  ok(await page.evaluate(() => document.querySelectorAll('#cl1List li').length === 6 && /Show all 11/.test(document.getElementById('cl1All').textContent) && /^Abbott, SamA/.test(document.querySelector('#cl1List li').textContent)), w + ' 6 rows, A–Z by last name, with "Show all 11"');
  const h = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  ok(h <= 1.5 && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' fits (' + h.toFixed(2) + ' screens), no sideways scroll');
  await page.fill('#cl1Q', 'jens'); await T(300);
  ok(await page.evaluate(() => document.querySelectorAll('#cl1List li').length === 1 && document.activeElement.id === 'cl1Q'), w + ' Find a name narrows the list and keeps the cursor in the box');
  await page.fill('#cl1Q', ''); await T(300);
  // add one
  await page.click('#cl1Add summary'); await page.click('#cl1AddBtn'); await T(200);
  ok(await page.evaluate(() => /first name and a last name/.test(document.getElementById('cl1Msg').textContent) && !(window.__clSaved || []).length), w + ' Add with empty boxes asks for the name and saves nothing');
  await page.fill('#cl1F', 'Pat'); await page.fill('#cl1L', 'Zimmer'); await page.fill('#cl1I', 'abc'); await page.click('#cl1AddBtn'); await T(200);
  ok(await page.evaluate(() => /Handicap Index as a number/.test(document.getElementById('cl1Msg').textContent) && !(window.__clSaved || []).length), w + ' a Handicap Index that is not a number is refused');
  await page.fill('#cl1I', '14.2'); await page.click('#cl1AddBtn'); await T(500);
  ok(await page.evaluate(() => document.getElementById('cl1N').textContent === '12 on the list' && /Pat Zimmer is on the list/.test(document.getElementById('cl1Msg').textContent) && window.__clSaved[0].add[0].index === '14.2'), w + ' one name added, count goes to 12');
  // load a list
  await page.click('#cl1Load summary');
  await page.fill('#cl1T', 'Last Name, First Name, Index\nYoung, Bill, 9.8\n"Abbott","SamA",3.1\nO\'Neil, Tim\nVan Horn, Rick, +1.2\n???\nXavier\tLou\tNH');
  await page.click('#cl1Read'); await T(300);
  const pv = await page.evaluate(() => document.getElementById('cl1Prev').textContent);
  ok(/5 names read · 1 already on the list · 1 line not understood/.test(pv) && /Bill Young \(9\.8\)/.test(pv) && /Add 4 names to the list/.test(pv), w + ' pasted list: heading skipped, 5 read, 1 already there, 1 not understood, first names shown to check: ' + pv.slice(0, 90));
  await page.click('#cl1Go'); await T(500);
  ok(await page.evaluate(() => { const a = window.__clSaved[window.__clSaved.length - 1].add; return a.length === 4 && a[1].lastName === "O'Neil" && a[1].index === '' && a[2].lastName === 'Van Horn' && a[2].index === '+1.2' && a[3].index === '' && document.getElementById('cl1N').textContent === '16 on the list' && /4 names added/.test(document.getElementById('cl1Msg').textContent); }), w + ' the 4 new names are sent (no index stays empty, never guessed); count 16');
  await page.click('#cl1Load summary'); await page.fill('#cl1T', 'Bob Quincy 11.0'); await page.check('input[name=cl1O][value=fl]'); await page.click('#cl1Read'); await T(200);
  ok(await page.evaluate(() => /Bob Quincy \(11\.0\)/.test(document.getElementById('cl1Prev').textContent)), w + ' "First name comes first" reads "Bob Quincy 11.0"');
  // the club's own file: a heading row with Member Type, Status and Email; known names are sent again so their type is brought up to date
  await page.fill('#cl1T', 'Last Name\tFirst Name\tMember Type\tMember Status\tAge\tPhone\tEmail\nAbbott\tSamA\tWeekday\tActive\t50\t555\tsa@example.invalid\nNewman (Dues Only)\tPaul\tJunior\tActive\t30\t555\tpn@example.invalid');
  await page.click('#cl1Read'); await T(300);
  ok(await page.evaluate(() => /2 names read · 1 already on the list/.test(document.getElementById('cl1Prev').textContent) && /membership types/.test(document.getElementById('cl1Prev').textContent) && /Add 1 name to the list/.test(document.getElementById('cl1Go').textContent)), w + ' the club file with a heading row is read by its columns');
  await page.click('#cl1Go'); await T(500);
  ok(await page.evaluate(() => { const a = window.__clSaved[window.__clSaved.length - 1].add; return a.length === 2 && a[0].memberType === 'Weekday' && a[1].lastName === 'Newman' && a[1].memberType === 'Junior' && a[1].email === 'pn@example.invalid' && !('phone' in a[1]); }), w + ' …and sends last name without the note in brackets, type, status and email (never phone or age)');
  await page.evaluate(() => { window.__CL.rows.push({ _id: 'clm', firstName: 'Max', lastName: 'Aaron', index: null, active: true, memberType: 'Founder', eligible: true, inMga: true }, { _id: 'clj', firstName: 'Jay', lastName: 'Aardvark', index: null, active: true, memberType: 'Junior', eligible: false, inMga: false }); go('clublist') }); await T(900);
  ok(await page.evaluate(() => /also in the MGA/.test((document.getElementById('cl1M') || {}).textContent || '') && /1 cannot join the MGA/.test((document.getElementById('cl1X') || {}).textContent || '') && !/Aaron/.test(document.getElementById('cl1List').textContent)), w + ' MGA members are counted apart and left off the list');
  await page.fill('#cl1Q', 'aardvark'); await T(300);
  ok(await page.evaluate(() => /Junior \(cannot join the MGA\)/.test(document.querySelector('#cl1List li').textContent)), w + ' a membership type that cannot join the MGA is marked on the row');
  await page.evaluate(() => { window.__CL.rows = window.__CL.rows.filter(r => r._id !== 'clm' && r._id !== 'clj' && r.lastName !== 'Newman'); go('clublist') }); await T(900);
  // edit / take off / put back
  await page.click('#cl1List li:first-child .cl1-ln'); await T(200);
  await page.fill('#cl1List li:first-child .eI', '4.4'); await page.click('#cl1List li:first-child .eSave'); await T(500);
  ok(await page.evaluate(() => /Index 4\.4/.test(document.querySelector('#cl1List li').textContent) && window.__clSaved[window.__clSaved.length - 1].row.active === true), w + ' a row opens, its index is changed and saved');
  await page.click('#cl1List li:first-child .cl1-ln'); await T(200); await page.click('#cl1List li:first-child .eTog'); await T(500);
  ok(await page.evaluate(() => document.getElementById('cl1N').textContent === '15 on the list' && window.__clSaved[window.__clSaved.length - 1].row.active === false && window.__CL.rows.length === 17), w + ' Take off the list: off the list, the row is kept (not deleted)');
  await page.click('#cl1Off'); await T(300); await page.click('#cl1List li:first-child .cl1-ln'); await T(200); await page.click('#cl1List li:first-child .eTog'); await T(500);
  ok(await page.evaluate(() => /is back on the list/.test(document.getElementById('cl1Msg').textContent)), w + ' Put back on the list works');
  // read-only officer
  await page.evaluate(() => { window.__CL.canEdit = false; go('clublist') }); await T(900);
  ok(await page.evaluate(() => !document.getElementById('cl1Add') && !document.getElementById('cl1Load') && /can read this list/.test(document.getElementById('app').textContent)), w + ' an officer who cannot change events sees the list only');
  await page.click('#cl1List li:first-child .cl1-ln'); await T(200);
  ok(await page.evaluate(() => !document.querySelector('.cl1-ed')), w + ' …and a row does not open a form');
  await page.click('#cl1Back'); await T(1500);
  ok(await page.evaluate(() => /Events/.test(document.querySelector('#app h2').textContent) && document.querySelectorAll('#cl1Open').length === 1), w + ' ‹ Events goes back; the button is there once');
  ok(await page.evaluate(() => [...document.querySelectorAll('#app button')].every(b => { const s = getComputedStyle(b); return s.backgroundColor !== 'rgba(0, 0, 0, 0)' || b.offsetParent === null; })), w + ' every button has a fill');
  await T(2500);
  ok(await page.evaluate(() => window.__calls.length) < 80, w + ' no redraw loop');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board club list');
process.exit(bad ? 1 : 0);
