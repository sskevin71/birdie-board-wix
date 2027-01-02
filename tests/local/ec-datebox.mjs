// Checks the My Event Center bbs-datebox block: a date box opens one calendar, and the tap that picks the day shuts it
// (Kevin, Jan 1 2027: "once I select the date of the event, the date box should go away, not sit there").
// Phone and tablet by touch, computer by mouse and by keys; on the first load and after a refresh.
// usage: node tests/local/ec-datebox.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>      SHOTS=<folder> keeps pictures
import { open } from './harness.mjs';
import { pickDate } from './pick-date.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), shots = process.env.SHOTS;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const now = new Date(), nx = new Date(now.getFullYear(), now.getMonth() + 1, 1), ym = nx.getFullYear() + '-' + String(nx.getMonth() + 1).padStart(2, '0'), D = n => ym + '-' + n;
for (const [w, name, touch] of [[390, 'phone', true], [820, 'tablet', true], [1280, 'computer', false]]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w, touch ? { hasTouch: true, isMobile: true, viewport: { width: w, height: w < 700 ? 844 : 1180 } } : {});
  const T = ms => page.waitForTimeout(ms), hit = s => touch ? page.tap(s) : page.click(s), val = id => page.inputValue('#' + id), up = () => page.locator('#bbsDB').count();
  const shot = async n => { if (shots) await page.screenshot({ path: path.join(shots, 'datebox-' + name + '-' + n + '.jpg'), type: 'jpeg', quality: 88 }); };
  const shut = async (id, want, t) => { const a = await up(); await T(700); ok(!a && !(await up()) && (await val(id)) === want, t + (await val(id) === want ? '' : ' (box says ' + await val(id) + ')')); };
  for (const load of ['first load', 'after a refresh']) {
    const L = name + ', ' + load + ': ';
    if (load !== 'first load') { await page.reload(); await T(1500); }
    await T(900); if (!(await page.locator('#aeD').isVisible().catch(() => false))) await hit('#bbsQk [data-q="add"]');
    await page.waitForSelector('#bbsAE.bbs-aef #aeD'); await T(700);
    await page.evaluate(() => { window.__ev = []; ['input', 'change'].forEach(k => document.addEventListener(k, e => { if (e.target.type === 'date') window.__ev.push(e.target.id + ' ' + k); })); });
    ok(!(await up()) && await page.evaluate(() => [...document.querySelectorAll('input[type=date]')].every(i => i.readOnly)), L + 'no calendar until a date box is tapped, and the phone’s own one cannot open');
    await hit('#aeD'); await T(150);
    const s = await page.evaluate(() => { const p = document.getElementById('bbsDB'), r = p.getBoundingClientRect(), b = [...p.querySelectorAll('button')].filter(x => x.offsetParent); return { in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1, side: document.documentElement.scrollWidth <= innerWidth, low: b.filter(x => x.offsetHeight < 44 || x.offsetWidth < 40).length, small: [...p.querySelectorAll('button,.dbw,.dbm')].filter(x => parseFloat(getComputedStyle(x).fontSize) < 16).length, today: !!p.querySelector('.dbt'), over: b.filter(x => { const q = x.getBoundingClientRect(), e = document.elementFromPoint(q.left + 6, Math.min(q.top + 22, innerHeight - 2)); return !e || !p.contains(e); }).length, filled: document.getElementById('aeD').value, box: [r.top, r.bottom, innerHeight, scrollY, document.documentElement.scrollHeight, document.getElementById('aeD').getBoundingClientRect().top].map(Math.round).join() }; });
    ok(s.in && s.side && !s.over && !s.low && !s.small, L + 'the calendar is whole on the screen with nothing on top of it, 16 px text, finger-size days ' + JSON.stringify(s));
    ok(s.today && !s.filled, L + 'opening it fills nothing in');
    if (load === 'first load') await shot('1-open');
    await hit('#bbsDB [data-n="1"]'); await T(60); ok(await up() === 1 && !(await val('aeD')), L + 'changing the month keeps it open and picks nothing');
    await hit(`#bbsDB [data-d="${D(15)}"]`); await shut('aeD', D(15), L + 'picking the day shuts it, and it stays shut');
    if (load === 'first load') await shot('2-picked');
    ok((await page.evaluate(() => window.__ev.join())) === 'aeD input,aeD change', L + 'the form hears about the new date once');
    await hit('#aeE'); await T(100); ok(!!(await page.locator(`#bbsDB [data-d="${D(17)}"]`).count()), L + 'End date opens on the month of the first day');
    await hit(`#bbsDB [data-d="${D(17)}"]`); await shut('aeE', D(17), L + 'picking the end date shuts it too');
    await hit('#aeD'); await T(100); ok(await page.locator(`#bbsDB .dbs[data-d="${D(15)}"]`).count() === 1, L + 'opened again, it shows the day picked before');
    await hit(`#bbsDB [data-d="${D(16)}"]`); await shut('aeD', D(16), L + 'changing the date a second time shuts it again');
    await hit('#aeD'); await T(60); await hit(`#bbsDB [data-d="${D(16)}"]`); await shut('aeD', D(16), L + 'tapping the same day again shuts it');
    await hit('#aeD'); await T(60); await hit('#aeD'); await shut('aeD', D(16), L + 'a second tap on the box shuts it, date kept');
    await hit('#aeD'); await T(60); await hit('#bbsAE h2'); await shut('aeD', D(16), L + 'a tap outside shuts it, date kept');
    await hit('#aeE'); await T(60); await hit('#bbsDB [data-x="clear"]'); await shut('aeE', '', L + 'Clear empties the end date');
    await hit('#aeE'); await T(60); await hit('#bbsDB [data-x="today"]'); const td = await page.evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); }); await shut('aeE', td, L + 'Today picks today');
    await hit('label[for="aeE"]'); await T(100); ok(await up() === 1, L + 'tapping the words “End date” opens it too'); await hit('#aeT'); await T(80); ok(!(await up()), L + 'going to another box shuts it');
    if (!touch) {
      await page.focus('#aeD'); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await shut('aeD', D(17), L + 'keys: Enter, arrow, Enter picks the next day and shuts it');
      ok(await page.evaluate(() => document.activeElement.id === 'aeD'), L + 'keys: back on the date box afterwards'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Tab'); await page.keyboard.press('Escape'); await shut('aeD', D(17), L + 'keys: Escape shuts it, date kept');
      await page.keyboard.press('Delete'); ok((await val('aeD')) === '', L + 'keys: Delete empties it');
    }
    // the whole form still saves
    await pickDate(page, '#aeD', D(10), touch); await pickDate(page, '#aeE', D(12), touch);
    await page.selectOption('#aeG', 'trip-one'); await page.selectOption('#aeK', 'guys'); await page.fill('#aeT', 'Sample Spring Trip');
    if (load === 'first load') await shot('3-form');
    if (load === 'first load') continue;
    await hit('#aeSave'); await T(900); const a = await page.evaluate(() => window.__added);
    ok(a && a[1].startDate === D(10) && a[1].endDate === D(12) && a[1].title === 'Sample Spring Trip', L + 'Add event saves both dates');
  }
  // leaving the screen with the calendar up
  await page.evaluate(() => window.go('home')); await T(500); await hit('#bbsQk [data-q="add"]'); await page.waitForSelector('#bbsAE.bbs-aef #aeD'); await T(300); await hit('#aeD'); await T(80); await page.evaluate(() => window.go('home')); await T(500);
  ok(!(await up()), name + ': leaving the form takes the calendar away');
  // Edit event
  await hit('#bbsGroups [data-o="trip-one"]'); await T(1300); await hit('#bbsTabs button[data-tb="event"]'); await T(400); await hit('#gvEdit'); await T(2500);
  const was = await val('eD'), d2 = was.slice(0, 8) + (was.slice(8) === '11' ? '12' : '11'); await hit('#eD'); await T(80); ok(await page.locator(`#bbsDB .dbs[data-d="${was}"]`).count() === 1, name + ', Edit event: opens on the date it has'); await shot('4-edit-open');
  await hit(`#bbsDB [data-d="${d2}"]`); await shut('eD', d2, name + ', Edit event: picking the day shuts it'); await pickDate(page, '#eE', was.slice(0, 8) + '20', touch);
  await hit('#eSave'); await T(1200); ok(await page.evaluate(() => window.__saved && window.__saved[2].startDate) === d2, name + ', Edit event: Save sends the new date');
  ok(!errs.length, name + ': no script errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: the date box shuts once a date is picked');
process.exit(bad ? 1 : 0);
