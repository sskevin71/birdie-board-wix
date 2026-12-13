// Checks the bbs-bd1 block: /board Club money (Skins & Hole-in-One), Money, Board & roles, Skins, Horse race, Field, Scores, Minutes and Club events are short
// (titled cards are bars, a wide table on a phone is short rows that open, long tick-box lists show 6).
// usage: node tests/local/board-money-compact.mjs <board.html made by codec.mjs dec>     (about 130 s)
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const T = ms => page.waitForTimeout(ms), ph = w === 390;
  const H = () => page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  const flat = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const bars = () => page.evaluate(() => [...document.querySelectorAll('#app > .bd1-c')].map(c => c.firstElementChild.textContent.trim() + '|' + c.classList.contains('bd1-open') + '|' + (c.firstElementChild.getAttribute('data-n') || '') + '|' + c.firstElementChild.getAttribute('aria-expanded')));
  const rowsShown = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(r => !r.querySelector('th') && r.offsetParent).length, sel);

  // ---- Club money
  await page.evaluate(() => { go('cmoney') }); await T(1600);
  let h = await H(); ok(h <= 1.5, w + ' Club money is ' + h.toFixed(2) + ' screens (1.5 or less)');
  ok(await flat(), w + ' Club money: no sideways scroll');
  let b = await bars();
  ok(b.length === 2 && b[0] === 'Totals by event|true||true' && b[1] === 'Ledger|false|14 lines|false', w + ' Totals by event is an open bar, Ledger a shut bar with "14 lines" ' + JSON.stringify(b));
  ok(await page.evaluate(() => [...document.querySelectorAll('#app > details.card:not([open]) > summary')].every(s => s.getBoundingClientRect().height <= 60)), w + ' the three drop-down bars are one line each');
  await page.click('#app > .bd1-c:nth-of-type(2) > .bd1-h', { force: true }).catch(() => 0);
  await page.evaluate(() => { const l = [...document.querySelectorAll('#app > .bd1-c')][1]; if (!l.classList.contains('bd1-open')) l.firstElementChild.click(); }); await T(300);
  b = await bars(); ok(b[0].includes('|false|') && b[1].includes('|true|'), w + ' tapping Ledger opens it and shuts Totals');
  const led = '#app > .bd1-c.bd1-open table tr';
  ok(await rowsShown(led) === 6 && await page.evaluate(() => /Show all 14$/.test(document.querySelector('#app .bd1-more').textContent)), w + ' Ledger shows 6 lines with "Show all 14"');
  ok(await page.evaluate(() => { const c = document.querySelector('#app > .bd1-c.bd1-open'); return [...c.querySelectorAll('table,div,select,input,button')].every(x => !x.offsetParent || x.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1); }) === ph || !ph, w + ' nothing in the Ledger card runs past its edge on a phone');
  if (ph) {
    ok(await page.evaluate(() => { const r = document.querySelector('#app .bd1-open table.bd1-pt tr.bd1-r'); const v = [...r.cells].filter(c => c.offsetParent).map(c => c.textContent.trim()); return v.length === 3 && v[1] === 'Adams, A.' && v[2] === '$10' && r.getBoundingClientRect().height <= 50; }), w + ' a ledger line is one short row: tick box, player, amount');
    await page.click('#app .bd1-open table.bd1-pt tr.bd1-r .bd1-k1'); await T(150);
    ok(await page.evaluate(() => { const r = document.querySelector('#app .bd1-open table.bd1-pt tr.bd1-r'); const x = [...r.querySelectorAll('td.bd1-x')].filter(c => c.offsetParent).map(c => c.getAttribute('data-l')); return r.getAttribute('aria-expanded') === 'true' && x.join() === 'Date,Type,Event,Rate,Status'; }), w + ' tapping a line shows Date, Type, Event, Rate and Status with their headings');
    await page.click('#app .bd1-open table.bd1-pt tr.bd1-r:nth-of-type(3) .bd1-k1'); await T(150);
    ok(await page.evaluate(() => document.querySelectorAll('#app .bd1-open table.bd1-pt tr.bd1-on').length === 1), w + ' one line open at a time');
    const f = await page.evaluate(() => { const r = document.querySelector('#app .bd1-f'); return r ? getComputedStyle(r).gridTemplateColumns.split(' ').length : 0; });
    ok(f === 2, w + ' the filter boxes sit two across');
  }
  await page.evaluate(() => { const k = document.querySelectorAll('#app .cmck')[1]; k.click(); }); await T(100);
  ok(await rowsShown(led) === 6, w + ' ticking a box does not open the row or the list');
  await page.evaluate(() => { document.querySelector('#app [data-st="collected"]').click(); }); await T(900);
  const yes = await page.$('#bb_dlg_yes'); if (yes) { await yes.click().catch(() => 0); await T(900); }
  ok(await page.evaluate(() => { const s = window.__cmSet; return !!s && JSON.stringify(s[0]) === '["cm1"]'; }), w + ' Mark collected still sends the ticked line ' + await page.evaluate(() => JSON.stringify(window.__cmSet || null)));
  await T(800);
  ok((await bars())[1].includes('|true|'), w + ' Ledger stays open after the list is drawn again');
  await page.evaluate(() => { document.getElementById('cmall').click(); }); await T(300);
  ok(await rowsShown(led) === 14 && await page.evaluate(() => { const k = [...document.querySelectorAll('#app .cmck')]; return k.length >= 10 && k.every(x => x.checked); }), w + ' the tick-all box shows all 14 lines');
  await page.evaluate(() => { go('cmoney') }); await T(1600);
  ok(await rowsShown('#app > .bd1-c.bd1-open table tr') === 14, w + ' Show all is kept when the screen is drawn again');

  // ---- Money
  await page.evaluate(() => { go('money') }); await T(1600);
  h = await H(); ok(h <= 1.5, w + ' Money is ' + h.toFixed(2) + ' screens (1.5 or less)');
  ok(await flat(), w + ' Money: no sideways scroll');
  b = await bars(); ok(b.length === 3 && b[0].includes('Balances we watch|true') && b[1].includes('|false|') && b[2].includes('|false|'), w + ' three bars, Balances open ' + JSON.stringify(b.map(x => x.split('|')[1])));
  if (ph) ok(await page.evaluate(() => { const t = [...document.querySelectorAll('#app .bd1-open .bb-money-tile')].filter(x => x.offsetParent); return t.length === 4 && Math.abs(t[0].getBoundingClientRect().top - t[1].getBoundingClientRect().top) < 2; }), w + ' the balance tiles are two across');
  await page.evaluate(() => { [...document.querySelectorAll('#app > .bd1-c')][1].firstElementChild.click(); }); await T(300);
  ok(await page.evaluate(() => { const n = document.querySelector('#app .bd1-open p.bd1-n'); if (!n) return false; const a = n.getBoundingClientRect().height; n.click(); const o = n.getBoundingClientRect().height; return a <= 32 && (o > a || n.scrollWidth <= n.clientWidth) && n.getAttribute('aria-expanded') === 'true'; }), w + ' a long note is one line, tap to read');
  if (ph) ok(await page.evaluate(() => { const t = document.querySelector('#app .bd1-open table.bd1-pt'); return !!t && t.getBoundingClientRect().right <= t.closest('.card').getBoundingClientRect().right + 1 && [...t.querySelectorAll('tr.bd1-r')].filter(r => r.offsetParent).length === 6; }), w + ' What the MGA controls: short rows, 6 showing, inside the card');

  // ---- Board & roles
  await page.evaluate(() => { go('roles') }); await T(2200);
  h = await H(); ok(h <= 2.1, w + ' Board & roles is ' + h.toFixed(2) + ' screens (was 4.08 / 3.40)');
  ok(await flat(), w + ' Board & roles: no sideways scroll');
  ok(await rowsShown('#rl tr') === 6 && await page.evaluate(() => /Show all 12$/.test(document.querySelector('#app .bd1-more').textContent)), w + ' 6 officers show with "Show all 12"');
  b = await bars(); ok(b.some(x => /^🙋 Membership requests\|false\|3 waiting\|/.test(x)), w + ' Membership requests is a bar that says "3 waiting" ' + JSON.stringify(b));
  if (ph) {
    ok(await page.evaluate(() => { const t = document.getElementById('rl'); return t.getBoundingClientRect().right <= t.closest('.card').getBoundingClientRect().right + 1 && t.parentNode.scrollWidth <= t.parentNode.clientWidth + 1; }), w + ' the roles table no longer runs past the card');
    await page.click('#rl tr.bd1-r .bd1-k1 b'); await T(150);
    ok(await page.evaluate(() => { const r = document.querySelector('#rl tr.bd1-r'); const x = [...r.querySelectorAll('td.bd1-x')].filter(c => c.offsetParent); return x.length === 11 && /Full access/.test(x[0].getAttribute('data-l')) && !!x[1].querySelector('input.rl-a') && !!x[10].querySelector('button'); }), w + ' tapping an officer shows the ten area boxes with their names, and Remove');
  }
  await page.evaluate(() => { const r = document.querySelectorAll('#rl tr[data-id]'); const i = r[0].querySelector('.rl-title'); i.value = 'President (test)'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); const k = r[9].querySelector('.rl-a:not(:disabled)'); if (k) k.click(); });
  await page.evaluate(() => { const s = [...document.querySelectorAll('#app button')].find(x => /Save roles/.test(x.textContent)); s.click(); }); await T(900);
  const y2 = await page.$('#bb_dlg_yes'); if (y2) { await y2.click().catch(() => 0); await T(900); }
  ok(await page.evaluate(() => { const p = window.__rolesSaved; return Array.isArray(p) && p.length === 12 && JSON.stringify(p[0]).includes('President (test)'); }), w + ' Save roles still sends all 12 officers (the 6 not showing too) ' + await page.evaluate(() => (window.__rolesSaved || []).length));
  const n1 = await page.evaluate(() => window.__calls.length); await T(2500);
  ok(await page.evaluate(() => window.__calls.length) - n1 < 4, w + ' no redraw loop');

  // ---- Skins (every bar starts shut; the event's summary card stays a card)
  await page.evaluate(() => { go('skins') }); await T(1800);
  h = await H(); ok(h <= 1.5, w + ' Skins is ' + h.toFixed(2) + ' screens (1.5 or less; was 3.30)');
  ok(await flat(), w + ' Skins: no sideways scroll');
  b = await bars();
  ok(b.length === 5 && b.every(x => x.includes('|false|')) && /^Players\|/.test(b[2]) && b[3] === 'Gross skins|false|pot $80.00|false', w + ' five bars, all shut, Gross skins says "pot $80.00" ' + JSON.stringify(b.map(x => x.split('|')[0])));
  ok(await page.evaluate(() => { const c = document.querySelector('#app > .card.bbs-evinfo'); return !!c && !c.classList.contains('bd1-c') && /9 in the skins/.test(c.innerText); }), w + ' the summary card (9 in the skins) is not a bar');
  await page.evaluate(() => { [...document.querySelectorAll('#app > .bd1-c')][2].firstElementChild.click(); }); await T(300);
  ok(await page.evaluate(() => { const c = document.querySelector('#app > .bd1-c.bd1-open'); return !!c && [...c.querySelectorAll(':scope > .row')].filter(r => r.offsetParent).length === 11; }), w + ' tapping Players opens the 11 names');
  await page.evaluate(() => { [...document.querySelectorAll('#app > .bd1-c')][3].firstElementChild.click(); }); await T(300);
  ok(await page.evaluate(() => { const c = document.querySelector('#app > .bd1-c.bd1-open'); return /Gross skins/.test(c.firstElementChild.textContent) && /3 skins/.test(c.querySelector('.bd1-tx').innerText) && !!c.querySelector('table').offsetParent && document.querySelectorAll('#app > .bd1-c.bd1-open').length === 1; }), w + ' Gross skins opens (pot line and table), Players shuts');
  await page.evaluate(() => { go('skins', 'en0') }); await T(1800);
  ok(await page.evaluate(() => { const k = document.getElementById('skcard'); return !!k && k.children.length > 0 && k.querySelectorAll('input').length >= 18 && !!k.offsetParent; }), w + ' a player\'s card still opens for typing');

  // ---- Horse race (the knock-out card stays open, the lists under it are shut bars)
  await page.evaluate(() => { go('race') }); await T(1800);
  h = await H(); ok(h <= 1.9, w + ' Horse race is ' + h.toFixed(2) + ' screens (was 2.00 / 1.92)');
  ok(await flat(), w + ' Horse race: no sideways scroll');
  b = await bars();
  ok(b.length === 2 && /^Standings so far\|false\|/.test(b[0]) && /^Field: top 12/.test(b[1]) && b[1].includes('|false|'), w + ' Standings and Field are shut bars ' + JSON.stringify(b.map(x => x.split('|')[0])));
  ok(await page.evaluate(() => { const hole = document.getElementById('hr_hole'), c = hole.closest('.card'); const rel = [...document.querySelectorAll('#app button')].find(x => /Approve & send field/.test(x.textContent)); const still = [...document.querySelectorAll('#app > .card > b')].find(x => /still in/.test(x.textContent)); return !c.classList.contains('bd1-c') && !!hole.offsetParent && !!rel && !!rel.offsetParent && !rel.closest('.bd1-c') && !!still && !still.closest('.bd1-c'); }), w + ' the Release card, "8 still in" and the Hole card are not bars');
  ok(await page.evaluate(() => { const k = [...document.querySelectorAll('#app .card > .qa > .btn')].filter(x => x.offsetParent); return k.length === 8 && k.every(x => { const r = x.getBoundingClientRect(); return r.height >= 44 && r.height <= 64; }); }), w + ' the eight name buttons are 44 to 64 px tall');
  await page.evaluate(() => { document.getElementById('hrb_m0').click(); }); await T(200);
  ok(await page.evaluate(() => { const x = document.getElementById('hrb_m0'); return !!x && !!x.offsetParent; }), w + ' tapping a name keeps the card as it is');
  await page.evaluate(() => { document.querySelector('#app > .bd1-c > .bd1-h').click(); }); await T(300);
  ok(await page.evaluate(() => { const c = document.querySelector('#app > .bd1-c.bd1-open'); const t = c && c.querySelector('table'); return !!t && !!t.offsetParent && t.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1; }), w + ' Standings opens inside its card');

  // ---- Field (the "11 entered" card stays a card; on a phone the wide table is short rows)
  await page.evaluate(() => { go('field') }); await T(1800);
  h = await H(); ok(h <= 2.1, w + ' Field is ' + h.toFixed(2) + ' screens (was 2.89 / 2.60)');
  ok(await flat(), w + ' Field: no sideways scroll');
  ok(await page.evaluate(() => { const c = document.querySelector('#app > .card.bbs-evinfo'); return !!c && !c.classList.contains('bd1-c') && /11/.test(c.firstElementChild.textContent) && !!document.getElementById('ms').offsetParent && !document.querySelector('#app > .bd1-c'); }), w + ' the "11 entered" card is not a bar and its Find box shows');
  ok(await rowsShown('#app > .scroll table tr, #app > div > table tr') === 6 && await page.evaluate(() => /Show all 12$/.test(document.querySelector('#app .bd1-more').textContent)), w + ' 6 players show with "Show all 12"');
  if (ph) {
    ok(await page.evaluate(() => { const r = document.querySelector('#app table.bd1-pt tr.bd1-r'); const v = [...r.cells].filter(c => c.offsetParent); return v.length === 2 && /Adams/.test(v[0].textContent) && !!v[1].querySelector('select') && r.getBoundingClientRect().right <= innerWidth; }), w + ' a player is one short row: name and the Status drop-down');
    await page.click('#app table.bd1-pt tr.bd1-r .bd1-k1'); await T(150);
    ok(await page.evaluate(() => { const r = document.querySelector('#app table.bd1-pt tr.bd1-r'); const x = [...r.querySelectorAll('td.bd1-x')].filter(c => c.offsetParent).map(c => c.getAttribute('data-l')); return x.includes('Tee') && (x.includes('MGA Competition Hcp') || x.includes('Plays to')) && x.includes('Flight'); }), w + ' tapping a player shows Tee, MGA Competition Hcp (Plays to before Dec 9), Flight and the rest');
  }

  // ---- Scores (flight tables keep their colours; on a phone the Gross box is on the short row)
  await page.evaluate(() => { go('scores') }); await T(1800);
  h = await H(); ok(h <= 2.9, w + ' Scores & results is ' + h.toFixed(2) + ' screens (was 3.42 / 2.86; 2.56 before P1 item 4 put WD and No Show buttons on every line, Dec 5)');
  ok(await flat(), w + ' Scores: no sideways scroll of the page');
  ok(await page.evaluate(() => { const t = document.querySelector('#scFlOut table'); return !!t && !t.classList.contains('bd1-pt') && !t.querySelector('.bd1-h2') && getComputedStyle(t.rows[0].cells[0]).display === 'table-cell'; }), w + ' the coloured flight table is left as it is');
  ok(await page.evaluate(() => [...document.querySelectorAll('#app [data-g]')].filter(i => i.offsetParent).length === 6 && /Show all 12$/.test(document.querySelector('#app .bd1-more').textContent)), w + ' 6 score boxes show with "Show all 12"');
  if (ph) ok(await page.evaluate(() => { const r = document.querySelector('#app > .card > table.bd1-pt tr.bd1-r'); const v = [...r.cells].filter(c => c.offsetParent); return v.length === 2 && /Adams/.test(v[0].textContent) && !!v[1].querySelector('input[data-g]'); }), w + ' a score line is the name and the Gross box');
  await page.evaluate(() => { const i = [...document.querySelectorAll('#app [data-g]')]; i[0].value = '79'; i[0].dispatchEvent(new Event('input', { bubbles: true })); i[9].value = '91'; i[9].dispatchEvent(new Event('input', { bubbles: true })); const s = [...document.querySelectorAll('#app button')].find(x => /Save scores/.test(x.textContent)); s.click(); }); await T(900);
  ok(await page.evaluate(() => { const p = window.__scSaved; return Array.isArray(p) && p.some(x => x.gross === 79) && p.some(x => x.gross === 91) && p.length >= 8; }), w + ' Save scores still sends every typed score (a line not showing too) ' + await page.evaluate(() => (window.__scSaved || []).length));
  if (ph) ok(await page.evaluate(() => { const r = [...document.querySelectorAll('#app .card > div.row.bd1-f')].find(x => /Save scores/.test(x.textContent)); if (!r) return false; const k = [...r.children]; return Math.abs(k[0].getBoundingClientRect().top - k[1].getBoundingClientRect().top) < 2; }), w + ' Save scores and Preview results share a line');

  // ---- Minutes and Club events: one line per meeting / club event, tap to open, one open at a time
  await page.evaluate(() => { go('minutes') }); await T(1800);
  h = await H(); ok(h <= 1.5, w + ' Minutes is ' + h.toFixed(2) + ' screens (1.5 or less; was 4.21 / 3.69)');
  ok(await flat(), w + ' Minutes: no sideways scroll');
  const L = () => page.evaluate(() => [...document.querySelectorAll('#app > .bd1-l')].map(c => (c.offsetParent ? 'v' : 'h') + (c.classList.contains('bd1-open') ? 'o' : 's') + Math.round(c.getBoundingClientRect().height)));
  let l = await L();
  ok(l.length === 9 && l.filter(x => x[0] === 'v').length === 6 && l.every(x => x[1] === 's') && l.filter(x => x[0] === 'v').every(x => +x.slice(2) <= 62) && await page.evaluate(() => /Show all 9$/.test(document.querySelector('#app > .bd1-more').textContent)), w + ' 6 of 9 meetings show, each one line, all shut, with "Show all 9" ' + l.join(' '));
  ok(await page.evaluate(() => { const r = document.querySelector('#app > .bd1-l > .bd1-lh'); return /[A-Z][a-z]{2}, [A-Z][a-z]{2} \d+, 2026/.test(r.innerText) && /needs approval/.test(r.innerText) && !!document.getElementById('emSearch').offsetParent; }), w + ' a line shows the date and the status; Search stays');
  await page.evaluate(() => { document.querySelectorAll('#app > .bd1-l > .bd1-lh')[2].click(); }); await T(250);
  ok(await page.evaluate(() => { const c = document.querySelectorAll('#app > .bd1-l')[2]; return c.classList.contains('bd1-open') && [...c.querySelectorAll('button')].some(b => /Edit/.test(b.textContent) && b.offsetParent) && c.querySelectorAll('input[type=checkbox]').length >= 1; }), w + ' tapping a meeting opens its action items and buttons');
  await page.evaluate(() => { document.querySelectorAll('#app > .bd1-l > .bd1-lh')[0].click(); }); await T(250);
  l = await L(); ok(l.filter(x => x[1] === 'o').length === 1 && l[0][1] === 'o', w + ' one meeting open at a time');
  await page.evaluate(() => { document.querySelector('#app > .bd1-more').click(); }); await T(250);
  l = await L(); ok(l.every(x => x[0] === 'v'), w + ' Show all shows the 9 meetings');
  await page.evaluate(() => { go('minutes', 'min0') }); await T(1500);
  ok(await page.evaluate(() => !document.querySelector('#app .bd1-l') && /Edit minutes/.test(document.querySelector('#app h2').textContent)), w + ' the Edit minutes form is not touched');
  await page.evaluate(() => { go('minutes') }); await T(1500);
  l = await L(); ok(l.every(x => x[0] === 'v') && l[0][1] === 'o', w + ' coming back keeps Show all and the open meeting');
  await page.evaluate(() => { go('club') }); await T(1800);
  h = await H(); ok(h <= 1.55 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */, w + ' Club events is ' + h.toFixed(2) + ' screens (1.5 or less; was 2.98 / 2.49)');
  ok(await flat(), w + ' Club events: no sideways scroll');
  l = await L(); ok(l.length === 8 && l.every(x => x[0] === 'v' && x[1] === 's'), w + ' eight club events, each a shut row');
  ok(await page.evaluate(() => { const n = document.querySelector('#app > p.bd1-n'); return !!n && n.getBoundingClientRect().height <= 32; }), w + ' the note on top is one line');
  await page.evaluate(() => { document.querySelectorAll('#app > .bd1-l > .bd1-lh')[1].click(); }); await T(250);
  ok(await page.evaluate(() => { const c = document.querySelectorAll('#app > .bd1-l')[1]; return c.classList.contains('bd1-open') && [...c.querySelectorAll('button')].filter(b => b.offsetParent).length === 3; }), w + ' tapping a club event shows its three buttons');
  ok(await page.evaluate(() => { const a = document.querySelector('#app > .bd1-l > .bd1-lh a'); if (!a) return true; const c = a.closest('.bd1-l'); const was = c.classList.contains('bd1-open'); a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return c.classList.contains('bd1-open') === was; }), w + ' the "cancel" link on a line does not open the line');
  const dn = await page.$('#bb_dlg_no'); if (dn) { await dn.click().catch(() => 0); await T(300); }

  // ---- tabs the block does not look after are left alone
  await page.evaluate(() => { go('home') }); await T(1500);
  ok(await page.evaluate(() => !document.getElementById('app').classList.contains('bd1') && !document.querySelector('#app .bd1-c, #app .bd1-pt')), w + ' Today is not touched');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board money compact');
process.exit(bad ? 1 : 0);
