// Checks the My Event Center bbs-tp1 block (the Barnett Classic / Cox Classic trip panel a home tile opens: icon
// tiles for To do, Houses, People, Places and Admins, house bars, short room and people rows; and the Event day
// panel's short rows) with sample data.
// usage: node tests/local/ec-trip.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [folder for screenshots]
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
  const tile = id => page.evaluate(i => document.querySelector('#app .tile[data-id="' + i + '"]').click(), id);
  const shot = async n => { if (shots) await page.screenshot({ path: path.join(shots, 'trip-' + w + '-' + n + '.png'), fullPage: true }); };
  const st = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, p = document.getElementById('panel'), q = s => [...p.querySelectorAll(s)];
    return { h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth, tp1: p.classList.contains('tp1'), ed1: p.classList.contains('ed1'), homeHidden: !vis(document.querySelector('#app .grid')),
      tiles: q('#tp1Nav button').map(b => b.querySelector('.l').textContent + ' ' + (b.querySelector('.n') || {}).textContent + (b.classList.contains('on') ? ' on' : '')).join(', '),
      clip: q('#tp1Nav button .l, .ed1-e > .btn').filter(e => vis(e) && e.scrollWidth > e.clientWidth + 1).length,
      low: q('#tp1Nav button, .tp1-hb, .tp1-hd .btn, .ed1-e > .btn, .adminbox input, .adminbox button').filter(e => vis(e) && e.offsetHeight < 44).length,
      small: q('#tp1Nav button .l, .tp1-hb span, tr.tp1-r td, .tp1-info p, .ed1-e b, .ed1-e > .btn, .adminbox li, .tp1-s li').filter(e => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).length,
      secs: q(':scope > .tp1-s').filter(vis).map(s => s.getAttribute('data-k')).join(','), housesOpen: q('.tp1-h:not(.shut)').map(h => h.getAttribute('data-i')).join(','), bars: q('.tp1-hb').filter(vis).map(b => b.textContent.replace(/\s+/g, ' ')).join(' | '),
      rows: q('tr.tp1-r').filter(vis).length, title: (p.querySelector('h2') || {}).textContent }; });
  await tile('barnett'); await page.waitForTimeout(1500);
  let s = await st();
  ok(s.tp1 && s.homeHidden && s.tiles === 'To do 2, Houses 3 on, People 24, Places 4, Admins 1' && s.secs === 'houses', w + ' trip panel: five icon tiles with counts, Houses showing: ' + s.tiles);
  ok(!s.housesOpen && /Sample House 1\s*4 rooms\s*\$1,200\.00 due/.test(s.bars) && /Sample House 3\s*4 rooms · 1 open/.test(s.bars), w + ' each house is a shut bar with rooms, rooms open and what is due: ' + s.bars);
  ok(s.h <= vh * 1.2 && s.side && !s.clip && !s.low && !s.small, w + ' screen is ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '7.06' : '3.24') + '), no sideways scroll, no cut tile label, 44 px controls, 16 px text ' + [s.clip, s.low, s.small]);
  await shot(1);
  await page.click('.tp1-h[data-i="0"] .tp1-hb'); await page.waitForTimeout(200); s = await st();
  const hs = await page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, h = document.querySelector('.tp1-h[data-i="0"]'), r = h.querySelector('tr.tp1-r'), tot = h.querySelector('tr.tp1-tot');
    return { rows: [...h.querySelectorAll('tr.tp1-r')].filter(vis).length, beds: vis(r.children[1]) && r.children[1].offsetHeight > 0, due: r.getAttribute('data-tp1'), rowH: r.offsetHeight, tot: [...tot.children].map(c => c.getAttribute('data-l') + ' ' + c.textContent).join(', '), head: vis(h.querySelector('tr.bbs-h')) }; });
  ok(s.housesOpen === '0' && hs.rows === 4 && hs.due === '$600.00 due' && /Owes \$4,000\.00, Paid \$2,800\.00, Due \$1,200\.00/.test(hs.tot), w + ' a house opens to its four rooms; the House total row is labelled Owes / Paid / Due: ' + hs.tot);
  ok(phone ? (!hs.beds && hs.rowH <= 70) : (hs.beds && hs.head), w + (phone ? ' a room is a short row (' + hs.rowH + ' px) with beds, owes and paid tucked away' : ' on a wide screen the rooms stay a table with its headings'));
  if (phone) { await page.click('.tp1-h[data-i="0"] tr.tp1-r'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => { const r = document.querySelector('.tp1-h[data-i="0"] tr.tp1-r'); return r.getAttribute('aria-expanded') === 'true' && !!r.children[1].offsetParent && !!r.children[4].offsetParent; }), w + ' tapping a room shows beds, owes and paid'); }
  s = await st(); ok(s.h <= vh * 1.75, w + ' with a house open: ' + (s.h / vh).toFixed(2) + ' screens'); await shot(2);
  await page.click('.tp1-h[data-i="1"] .tp1-hb'); await page.waitForTimeout(150); s = await st();
  ok(s.housesOpen === '1', w + ' opening another house shuts the first');
  await page.click('#tp1Nav button[data-k="people"]'); await page.waitForTimeout(300); s = await st();
  const pp = await page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, sec = document.querySelector('.tp1-s[data-k="people"]'), r = sec.querySelector('tr.tp1-r'); return { phone: vis(r.querySelector('a[href^="tel:"]')), all: (sec.querySelector('.bbs-cx-btn') || {}).textContent || '', rowH: r.offsetHeight }; });
  ok(s.secs === 'people' && s.rows === 6 && /Show all 24/.test(pp.all), w + ' People: 6 rows and "Show all 24"');
  ok(phone ? (!pp.phone && pp.rowH <= 70) : pp.phone, w + (phone ? ' a person is a short row (' + pp.rowH + ' px): name, house and room' : ' on a wide screen the people stay a table'));
  if (phone) { await page.click('.tp1-s[data-k="people"] tr.tp1-r td'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => { const r = document.querySelector('.tp1-s[data-k="people"] tr.tp1-r'); return !!r.querySelector('a[href^="tel:"]').offsetParent && !!r.querySelector('a[href^="mailto:"]').offsetParent; }), w + ' tapping a person shows phone, email, handicap and golf days'); }
  s = await st(); ok(s.h <= vh * 1.5 && s.side, w + ' People: ' + (s.h / vh).toFixed(2) + ' screens'); await shot(3);
  // the year buttons redraw the panel: the chosen tile is kept
  await page.click('.tp1-hd .btn[data-trip="bt26"]'); await page.waitForTimeout(900); s = await st();
  ok(s.tp1 && /2026/.test(s.title) && s.secs === 'houses', w + ' the 2026 button redraws the panel in the same look');
  await page.click('.tp1-hd .btn[data-trip="bt27"]'); await page.waitForTimeout(900); s = await st();
  ok(s.tp1 && s.secs === 'people', w + ' back on 2027 the People tile is still the one showing');
  for (const k of ['todo', 'places', 'admins']) { await page.click('#tp1Nav button[data-k="' + k + '"]'); await page.waitForTimeout(150); s = await st();
    ok(s.secs === k && s.h <= vh * 1.2 && s.side && !s.low && !s.small, w + ' ' + k + ': ' + (s.h / vh).toFixed(2) + ' screens'); }
  await shot(4);
  await page.fill('.adminbox [data-adm-name]', 'Sample New Admin'); await page.fill('.adminbox [data-adm-email]', 'new@example.invalid');
  await page.click('.adminbox [data-adm-add]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__msgs.indexOf('saveAdmins') >= 0), w + ' Add admin still sends the page its save message');
  await page.click('#bbsN4Bk'); await page.waitForTimeout(700);
  await tile('cox'); await page.waitForTimeout(1500); s = await st();
  ok(s.tp1 && s.secs === 'houses' && s.h <= vh * 1.2, w + ' the Cox Classic panel has the same look: ' + s.tiles + ', ' + (s.h / vh).toFixed(2) + ' screens');
  await page.click('#bbsN4Bk'); await page.waitForTimeout(700);
  await tile('capture'); await page.waitForTimeout(1500); s = await st();
  const ed = await page.evaluate(() => { const p = document.getElementById('panel'), e = [...p.querySelectorAll('.ed1-e')]; return { n: e.length, h: e[0] ? e[0].offsetHeight : 0, btn: e[0] ? e[0].querySelectorAll('[data-print]').length + e[0].querySelectorAll('input[data-cap]').length : 0 }; });
  ok(s.ed1 && ed.n === 3 && ed.btn === 3 && ed.h <= (phone ? 140 : 80), w + ' Event day: 3 events, each a ' + ed.h + ' px row' + (phone ? ' (was 219–242)' : '') + ' with its three buttons');
  ok(s.h <= vh * 1.2 && s.side && !s.clip && !s.low && !s.small, w + ' Event day: ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '1.67' : '1.10') + '), no cut button label ' + [s.clip, s.low, s.small]);
  await shot(5);
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
