// Checks the members portal bbs-rows1 block (compact list screens: Back-line events button, one-row Past results,
// one-line cards that open, short results cards, month buttons on All events) and the bbs-res1 block (an event's
// results: links side by side, Gross | Net switch, closest-to-the-pin bar) with sample data.
// usage: node tests/local/mem-lists.mjs <mem.html made by codec.mjs dec src/public/membersApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'mem-mocks.js'), w);
  const vh = w < 700 ? 844 : 800, phone = w < 700;
  await page.waitForTimeout(2200);
  const go = async (r, a) => { await page.evaluate(([r, a]) => window.go(r, a), [r, a]); await page.waitForTimeout(1300); };
  const q = () => page.evaluate(() => { const app = document.getElementById('app'), vis = e => !!e && !!e.offsetParent, de = document.documentElement;
    const bar = document.getElementById('bbsEv27Bar'), bb = bar.querySelector('button'), bk = app.querySelector('.back'), r = e => e.getBoundingClientRect();
    const rows = [...app.querySelectorAll('.r1-t')].filter(vis), open = [...app.querySelectorAll('.r1-c.r1-open')];
    const small = [...app.querySelectorAll('.r1-t span,.r1-t small,.r1-mg button,.r1-hist select,.r1-res>div,.r1-res>button')].filter(e => vis(e) && !e.classList.contains('r1-ch') && parseFloat(getComputedStyle(e).fontSize) < 16 && e.textContent.trim()).length;
    return { top: document.body.classList.contains('r1-top'), barShown: vis(bb), barText: bb.textContent, sameLine: !!bk && vis(bb) && r(bb).top < r(bk).bottom && r(bb).bottom > r(bk).top && r(bb).left >= r(bk).right, barH: bb.offsetHeight,
      rows: rows.length, low: rows.filter(e => e.offsetHeight < 44).length, open: open.length, openText: open.map(c => c.innerText.replace(/\s+/g, ' ')).join('|'), exp: app.querySelectorAll('.r1-t[aria-expanded="true"]').length,
      calls: [...app.querySelectorAll('.r1-call')].filter(vis).length, small, h: de.scrollHeight, side: de.scrollWidth <= innerWidth,
      hist: (() => { const y = app.querySelector('#hYear'); if (!y) return null; const k = [...y.parentNode.children].filter(vis); return { one: k.every(e => Math.abs(r(e).top + r(e).height / 2 - (r(k[0]).top + r(k[0]).height / 2)) < 6), h: y.parentNode.offsetHeight, n: k.length }; })(),
      hid: [...app.querySelectorAll('.r1-h')].length, res: [...app.querySelectorAll('.card.r1-res')].filter(vis).map(c => c.offsetHeight),
      mg: [...app.querySelectorAll('.r1-mg button')].map(b => b.textContent.replace(/\s+/g, ' ') + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(','), ev: [...app.querySelectorAll('#bbsEv27List .card')].filter(vis).length, mh: [...app.querySelectorAll('#bbsEv27List .ev27-m h3')].filter(vis).map(e => e.textContent).join(','),
      h2: (app.querySelector('h2') || {}).textContent }; });
  const fits = (s, max, was, name) => ok(s.h <= vh * max && s.side, w + ' ' + name + ': ' + (s.h / vh).toFixed(1) + ' screens, no sideways scroll (was ' + was + ')');
  let s = await q();
  ok(!s.top && s.barShown && /All 2027 events/.test(s.barText), w + ' home: the All 2027 events bar is as before (full width)');
  await go('poy'); s = await q();
  ok(s.top && s.sameLine && s.barH >= 44 && /2027/.test(s.barText), w + ' money list: the 2027 events button sits on the Back line (' + s.barText.trim() + ')');
  ok(s.hist && s.hist.one && s.hist.h <= 66, w + ' money list: Past results is one row (' + (s.hist && s.hist.h) + ' px, was ' + (phone ? 215 : 66) + ')');
  ok(!s.small, w + ' money list: 16 px text in the row'); fits(s, phone ? 1.5 : 1.35, phone ? '1.8' : '1.6', 'money list');
  await page.evaluate(() => { window.__calls.length = 0; }); await page.selectOption('#hView', 'results'); await page.waitForTimeout(1300); s = await q();
  ok(/Results$/.test(s.h2) && await page.evaluate(() => window.__calls.includes('seasonResults')), w + ' the "what to show" drop-down still opens Event results');
  ok(s.hid === 2 && s.res.length === 6 && s.res.every(h => h <= 140), w + ' results: year chips and previous/next are not shown (the year drop-down does it); short cards with the Results button on the right (' + s.res.join(',') + ' px)');
  fits(s, 1.45, phone ? '2.4' : '2.5', 'results');
  await page.evaluate(() => { window.__calls.length = 0; }); await page.click('.card.r1-res button >> nth=0'); await page.waitForTimeout(900);
  ok(await page.evaluate(() => window.__calls.includes('eventResults')), w + ' results: the Results button still opens the event');
  await go('history'); await page.evaluate(() => { window.__calls.length = 0; }); await page.click('#bbsEv27Bar button'); await page.waitForTimeout(1600); s = await q();
  ok(/All 2027 events/.test(s.h2) && !s.barShown, w + ' the small events button opens All 2027 events');
  ok(s.mg.split(',').length === 12 && s.mg.split('*').length === 2 && s.mh.split(',').length === 1 && s.ev >= 2 && s.ev <= 3, w + ' all events: 12 month buttons with counts, one month showing (' + s.mh + ', ' + s.ev + ' events)');
  fits(s, 1.4, phone ? '8.6' : '8.5', 'all events');
  await page.click('.r1-mg button >> nth=6'); await page.waitForTimeout(250); s = await q();
  ok(s.mh === 'July' && s.ev === 3 && /Jul · 3\*/.test(s.mg), w + ' all events: tapping Jul shows July only');
  await page.evaluate(() => { window.__calls.length = 0; }); await page.click('#bbsEv27List .calcard:not(.r1-h) >> nth=0'); await page.waitForTimeout(900);
  ok(await page.evaluate(() => /Event Details/.test(document.querySelector('#app h2').textContent)), w + ' all events: a card still opens Event Details');
  await go('allevents', '2027'); s = await q(); ok(s.mh === 'July', w + ' all events: the month is remembered');
  await go('handicaps'); s = await q();
  ok(s.rows === 6 && !s.low && s.open === 0 && !s.small, w + ' handicaps: six one-line rows (of 120, Show all under them), all shut, 44 px, 16 px');
  ok(await page.evaluate(() => /Index 4\.7/.test(document.querySelectorAll('.r1-t')[1].textContent)), w + ' handicaps: the index is on the line');
  fits(s, phone ? 1.35 : 1.15, phone ? '2.6' : '1.8', 'handicaps'); // Dec 21 2026 (Kurt): each row also shows the MGA Competition Handicap, two lines on a phone
  await page.click('.r1-t >> nth=1'); await page.waitForTimeout(200); s = await q();
  ok(s.open === 1 && s.exp === 1 && /MGA Tournament (Handicap )?3\.5/.test(s.openText) && /White 13/.test(s.openText), w + ' handicaps: a tap opens the card (index, competition, tees)');
  await page.click('.r1-t >> nth=3'); await page.waitForTimeout(200); s = await q();
  ok(s.open === 1 && /Player 4, Sample/.test(s.openText), w + ' handicaps: one open at a time');
  await page.click('.r1-t >> nth=3'); await page.waitForTimeout(200); s = await q(); ok(s.open === 0 && s.exp === 0, w + ' handicaps: tapping the open one shuts it');
  await page.fill('#hs', 'Player 11'); await page.waitForTimeout(1200); s = await q();
  ok(s.rows === 6 && await page.evaluate(() => /Player 11, Sample/.test(document.querySelector('.r1-t').textContent)), w + ' handicaps: the search box still works and the new cards are one-line rows');
  await go('directory'); s = await q();
  ok(s.rows === 6 && s.calls === 6 && !s.low && !s.small, w + ' directory: one-line rows, each with a call button');
  ok(await page.evaluate(() => document.querySelector('.r1-call').getAttribute('href').startsWith('tel:')), w + ' directory: the call button is a phone link');
  fits(s, phone ? 1.55 : 1.25, '2.5', 'directory'); // Dec 21 2026 (Kurt): each row also shows the MGA Competition Handicap, two lines on a phone
  await page.click('.r1-t >> nth=0'); await page.waitForTimeout(200); s = await q();
  ok(s.open === 1 && /Sample Street/.test(s.openText) && /@example\.invalid/.test(s.openText), w + ' directory: a tap opens address, phone and email');
  await go('news'); s = await q();
  ok(s.rows === 6 && !s.small, w + ' news: one-line rows with the date'); fits(s, 1.1, phone ? '2.4' : '2.0', 'news');
  await page.click('.r1-t >> nth=0'); await page.waitForTimeout(200); s = await q(); ok(s.open === 1 && /Sample news text/.test(s.openText), w + ' news: a tap opens the story');
  await go('contacts'); s = await q();
  ok(s.rows === 8 && !s.small, w + ' contact us: one-line rows (name and role)'); fits(s, 1.35, phone ? '2.9' : '3.0', 'contact us');
  await page.click('.r1-t >> nth=2'); await page.waitForTimeout(200); s = await q(); ok(s.open === 1 && /Call 555-0302/.test(s.openText), w + ' contact us: a tap opens Call and Email');
  ok(await page.evaluate(() => [...document.querySelectorAll('.r1-c.r1-open > *')].every(e => !e.offsetParent || e.getBoundingClientRect().right <= e.parentNode.getBoundingClientRect().right + 1)), w + ' contact us: nothing in the open card is cut off at the side');
  await go('allplayers'); s = await q();
  ok(s.side && await page.evaluate(() => [...document.querySelector('#app table').rows[0].cells].filter(c => c.offsetParent).length) === (phone ? 4 : 7), w + ' all players: ' + (phone ? 'four key columns, no sideways scroll (was 442 px wide)' : 'all seven columns'));
  await go('signups'); s = await q();
  ok(s.rows === 3 && !s.small && !s.low && s.open === 1 && /Sample Event 2/.test(s.openText) && await page.evaluate(() => [...document.querySelectorAll('.r1-b')].map(b => b.textContent).join('|') === "✓ You're in|Sign Up|Opens Soon"), w + ' sign up: one line per event with its badge; the first one you can sign up for is open');
  ok(await page.evaluate(() => [...document.querySelectorAll('.r1-c.r1-open > *')].every(e => !e.offsetParent || e.getBoundingClientRect().right <= e.parentNode.getBoundingClientRect().right + 1)), w + ' sign up: nothing in the open card is cut off at the side');
  fits(s, 1.25, phone ? '2.2' : '2.1', 'sign up');
  await page.click('.r1-t >> nth=0'); await page.waitForTimeout(200); s = await q(); ok(s.open === 1 && /Cancel Sign Up/.test(s.openText) && /starting hole 4A/.test(s.openText), w + ' sign up: a tap opens the event you are in (starting hole, Cancel Sign Up)');
  await page.evaluate(() => { window.__calls.length = 0; }); await page.click('.r1-t >> nth=1'); await page.waitForTimeout(200); await page.click('.r1-c.r1-open button.big >> text=Sign Up'); await page.waitForTimeout(900);
  ok(await page.evaluate(() => window.__calls.includes('listSignups') && !document.querySelector('.r1-t')), w + ' sign up: the Sign Up button in the open card still starts the sign-up');
  await go('eventResults', 'evp1');
  const rq = () => page.evaluate(() => { const app = document.getElementById('app'), vis = e => !!e && !!e.offsetParent, de = document.documentElement, lk = [...app.querySelectorAll(':scope > .linkrow')].filter(vis);
    return { lkTops: new Set(lk.map(l => Math.round(l.getBoundingClientRect().top))).size, lk: lk.length, lkSmall: lk.filter(l => parseFloat(getComputedStyle(l.firstElementChild).fontSize) < 16 || l.offsetHeight < 44).length, seg: [...app.querySelectorAll('.r2-seg')].filter(vis).length, g: [...app.querySelectorAll('table.bbs-fc-g')].filter(vis).length, n: [...app.querySelectorAll('table.bbs-fc-n')].filter(vis).length,
      bar: (app.querySelector('h3.r2-bar') || {}).textContent, barOpen: (app.querySelector('h3.r2-bar') || { getAttribute() {} }).getAttribute('aria-expanded'), sideRows: [...app.querySelectorAll('h3.r2-bar + table tr')].filter(vis).length, h: de.scrollHeight, side: de.scrollWidth <= innerWidth }; });
  let r = await rq();
  ok(r.lk >= 2 && r.lkTops === 1 && !r.lkSmall, w + ' event results: the ' + r.lk + ' links under the heading are side by side');
  ok(r.seg === 1 && r.g === 1 && r.n === 0, w + ' event results: the open flight shows Gross only, with a Gross | Net switch');
  ok(/Closest to the pin/.test(r.bar) && /6$/.test(r.bar) && r.barOpen === 'false' && r.sideRows === 0, w + ' event results: Closest to the pin & skins is a shut bar with its count');
  fits(r, phone ? 1.7 : 1.55, phone ? '2.7' : '2.5', 'event results'); // phone 1.6 -> 1.7: no text under 16px (Kevin, Dec 8 2026)
  await page.click('.r2-seg button[data-r2="n"]'); await page.waitForTimeout(200); r = await rq(); ok(r.g === 0 && r.n === 1, w + ' event results: Net shows the net table');
  await page.click('h3.bbs-cx-sec >> nth=2'); await page.waitForTimeout(250); r = await rq(); ok(r.seg === 1 && r.g === 0 && r.n === 1 && await page.evaluate(() => /Flight 3/.test(document.querySelector('h3.bbs-cx-sec[aria-expanded="true"]').textContent)), w + ' event results: another flight opens on Net as well');
  await page.click('h3.r2-bar'); await page.waitForTimeout(200); r = await rq(); ok(r.barOpen === 'true' && r.sideRows === 7, w + ' event results: the bar opens the closest-to-the-pin and skins table');
  await page.emulateMedia({ media: 'print' }); r = await rq(); ok(r.g === 4 && r.n === 4 && r.seg === 0, w + ' event results: a printed page shows every gross and net table'); await page.emulateMedia({ media: 'screen' });
  await go('calendar', '2027-3'); s = await q(); fits(s, 1.65, '2.1', 'calendar');
  const cal = await page.evaluate(() => { const c = document.querySelector('.cal'), ev = [...c.querySelectorAll('a.ev')]; return { h: c.offsetHeight, cells: [...c.children].filter(d => !d.classList.contains('hd')).every(d => d.offsetHeight >= 44 && d.offsetHeight <= 52), ev: ev.length, tent: ev.filter(a => a.classList.contains('tent')).length, cover: ev.every(a => a.offsetWidth >= 40 && a.offsetHeight >= 44), day: parseFloat(getComputedStyle(c.querySelector('div:not(.hd) b')).fontSize) }; });
  ok(cal.h <= 320 && cal.cells && cal.ev === 3 && cal.tent === 1 && cal.cover && cal.day >= 16, w + ' calendar: short day boxes (grid ' + cal.h + ' px, was ' + (phone ? 520 : 480) + '); the 3 event days show a dot and the whole box is the link');
  await page.click('.cal a.ev:not(.tent) >> nth=0'); await page.waitForTimeout(900);
  ok(await page.evaluate(() => /Event Details/.test(document.querySelector('#app h2').textContent) && /Event 4\.1/.test(document.getElementById('app').textContent)), w + ' calendar: tapping a day with an event opens Event Details');
  await go('home'); await page.waitForTimeout(600); s = await q();
  ok(!s.top && s.barShown && /All 2027 events/.test(s.barText), w + ' back on home: the bar is full width again');
  ok(errs.length === 0, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: members compact list screens');
