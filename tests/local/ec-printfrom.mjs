// Checks the printed flight sheet and pairings (My Event Center, Event day -> Flight sheet / Pairings; blocks bbs-printhcp
// and the pairings QR block): a guest signed up from the Sterling club list or from another club shows where he is from
// after his name (print data `froms` from backend organizerPrintSheet), members show nothing, and a sheet with no
// `froms` prints as before. window.print is stubbed; the print area is read, the print box is never opened.
// usage: node tests/local/ec-printfrom.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const SHEET = { title: '2027 MGA Sample Open', date: null, sub1: 'Sample Country Club', sub2: 'Round 1 - March 7, 2027', printedAt: '3/1/2027, 8:00 AM', count: 6,
  flights: [{ label: 'Flight 1', players: ['Al Member', 'Bo Clubman', 'Cy Visitor'] }, { label: 'Flight 2', players: ['Di Member', 'Sample Guest 1', 'Ed <Odd>'] }],
  groups: [{ label: '1', display: 'Tee #1', teeTime: '8:00 AM', flight: '', players: ['Al Member', 'Bo Clubman', 'Cy Visitor'] }, { label: '2', display: 'Tee #2', teeTime: '8:00 AM', flight: '', players: ['Di Member', 'Sample Guest 1', 'Ed <Odd>'] }],
  hcps: { 'Al Member': '7', 'Bo Clubman': '12', 'Cy Visitor': '', 'Di Member': '+1', 'Sample Guest 1': '11', 'Ed <Odd>': '9' },
  froms: { 'Bo Clubman': 'Sterling member (not MGA)', 'Cy Visitor': 'Pine <b>Hills</b> CC', 'Sample Guest 1': 'guest', 'Ed <Odd>': 'guest' } };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  await page.waitForTimeout(800);
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  const read = () => page.evaluate(() => { const pa = document.getElementById('printArea'); return { n: window.__printed, rows: [...pa.querySelectorAll('.bbsph .fl div.r')].map(r => r.querySelector('span').textContent + ' | ' + r.querySelector('b').textContent), fr: pa.querySelectorAll('i.fr').length, tags: pa.querySelectorAll('i.fr b').length, h2: [...pa.querySelectorAll('h2')].map(h => h.textContent.replace(/\s+/g, ' ')).join(', '), key: !!pa.querySelector('.key'), foot: (pa.querySelector('.foot') || {}).textContent || '' }; });
  for (const kind of ['flights', 'pairings']) {
    await page.evaluate(([k, s]) => window.printSheet(k, s), [kind, SHEET]); await page.waitForTimeout(500);
    const s = await read();
    ok(s.rows.length === 6 && s.rows[0] === 'Al Member | 7' && s.rows[3] === 'Di Member | +1', w + ' ' + kind + ': members print the name and handicap only: ' + s.rows[0] + ' ; ' + s.rows[3]);
    ok(s.rows[1] === 'Bo Clubman · Sterling member (not MGA) | 12' && s.rows[2] === 'Cy Visitor · Pine <b>Hills</b> CC | ', w + ' ' + kind + ': a Sterling member and a typed club show after the name: ' + s.rows[1] + ' ; ' + s.rows[2]);
    ok(s.rows[4] === 'Sample Guest 1 · guest | 11' && s.rows[5] === 'Ed <Odd> · guest | 9' && s.fr === 4 && s.tags === 0, w + ' ' + kind + ': a guest with no club says guest; typed text is shown as text, never as tags (' + s.fr + ' labels)');
    ok(s.key && /Tournament Pairing Program/.test(s.foot) && s.n >= 1 && (kind === 'flights' ? /Flight 1, Flight 2/.test(s.h2) : /Tee #1 8:00 am, Tee #2 8:00 am/.test(s.h2)), w + ' ' + kind + ': layout unchanged (headings ' + s.h2 + ', key line, footer)');
  }
  // through the Event day path: the page asks for the event's guests first and marks them "(guest)"; the where-from label follows the marked name
  await page.evaluate(s => { window.send({ type: 'printSheet', kind: 'pairings', eventId: 'ev1' }); setTimeout(() => window.printSheet('pairings', s), 1200); }, SHEET);
  await page.waitForTimeout(2600);
  let s = await read();
  ok(s.rows[4] === 'Sample Guest 1 (guest) | 11' && s.rows[1] === 'Bo Clubman · Sterling member (not MGA) | 12' && s.rows[5] === 'Ed <Odd> · guest | 9', w + ' Event day path: a name already marked (guest) is not told twice, the others keep their label: ' + s.rows[4] + ' ; ' + s.rows[1]);
  const old = JSON.parse(JSON.stringify(SHEET)); delete old.froms;
  await page.evaluate(s => window.printSheet('flights', s), old); await page.waitForTimeout(2200);
  s = await read();
  ok(s.fr === 0 && s.rows[1] === 'Bo Clubman | 12', w + ' a sheet with no where-from list prints as before: ' + s.rows[1]);
  const wide = await page.evaluate(() => { const pa = document.getElementById('printArea'); pa.style.display = 'block'; return [...pa.querySelectorAll('.fl div.r')].filter(r => r.scrollWidth > r.clientWidth + 1).length; });
  ok(wide === 0 && !errs.length, w + ' no row runs out of its column, no page errors ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
