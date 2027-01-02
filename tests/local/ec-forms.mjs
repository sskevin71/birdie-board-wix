// Checks the My Event Center bbs-aeform block (Add a golf event fits one screen) and bbs-rooms1 block
// (trip Rooms card: Organizer tools bar, house bars with room counts, all houses shut to start) and bbs-mg1 block
// (Make groups card: mix buttons in one row, drop-downs side by side) with sample data.
// usage: node tests/local/ec-forms.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  const vh = w < 700 ? 844 : 800;
  const noSide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await page.waitForTimeout(900);
  // ---- Add a golf event
  await page.click('#bbsQk [data-q="add"]'); await page.waitForTimeout(1200);
  const f = () => page.evaluate(() => { const b = document.getElementById('bbsAE'), ids = ['aeG', 'aeT', 'aeD', 'aeE', 'aeS', 'aeF', 'aeC', 'aeTee', 'aeL', 'aeX', 'aeSave', 'aeCan', 'aeCid', 'aeCl', 'aeFl', 'aeFn', 'aeMsg'];
    const vis = [...b.querySelectorAll('input:not([type=hidden]),select,textarea,button,label')].filter(e => e.offsetParent);
    return { on: b.classList.contains('bbs-aef'), ids: ids.filter(i => !b.querySelector('#' + i)), save: Math.round(document.getElementById('aeSave').getBoundingClientRect().bottom), card: Math.round(b.querySelector('.cd').getBoundingClientRect().bottom),
      small: vis.filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).length, low: vis.filter(e => !/LABEL/.test(e.tagName) && e.offsetHeight < 44).map(e => e.id || e.className), ta: !!document.getElementById('aeX').offsetParent, bar: (b.querySelector('.aex') || {}).offsetHeight || 0,
      rows: new Set([...b.querySelectorAll('.aeg .f')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().top))).size, play: !!(document.getElementById('bbsPlay') || {}).offsetParent, h: document.documentElement.scrollHeight }; });
  let s = await f();
  ok(s.on && !s.ids.length, w + ' Add form: grid drawn, every field id still there' + (s.ids.length ? ' (missing ' + s.ids + ')' : ''));
  ok(s.card <= vh, w + ' Add form: the whole form, Add event button included, is on the first screen (ends at ' + s.card + ' of ' + vh + ' px; was ' + (w < 700 ? '1153' : '1078') + ')');
  ok(s.rows === (w < 700 ? 8 : 5), w + ' Add form: ' + s.rows + ' rows of fields (was 10)');
  ok(!s.small && !s.low.length, w + ' Add form: 16 px text, 44 px controls' + (s.low.length ? ' (short: ' + s.low + ')' : ''));
  ok(!s.ta && s.bar >= 44 && !s.play, w + ' Add form: Details for players is one bar; Play a round bar not on this screen');
  ok(await noSide(), w + ' Add form: no sideways scroll');
  await page.click('#bbsAE .aex'); await page.waitForTimeout(200); s = await f();
  ok(s.ta && await page.evaluate(() => document.activeElement.id === 'aeX'), w + ' Add form: the bar opens the Details box, ready to type');
  await page.click('#aeC'); await page.waitForTimeout(700);
  ok(await page.evaluate(() => { const l = document.getElementById('aeCl'); return !!l.offsetParent && l.querySelectorAll('[data-pi]').length === 6 && getComputedStyle(l).position === 'absolute'; }), w + ' Add form: course box lists the courses in a drop-down over the form');
  await page.click('#aeCl [data-pi="1"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.getElementById('aeC').value === 'Sample Golf Club 2' && document.getElementById('aeCid').value === 'c2' && document.getElementById('aeL').value === 'Sampletown, TX' && document.getElementById('aeTee').options.length === 6), w + ' Add form: picking a course fills Where and the tee list');
  await page.click('#aeSave'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => /Pick the group/.test(document.getElementById('aeMsg').textContent)), w + ' Add form: Save still checks the group first');
  await page.selectOption('#aeG', 'trip-one'); await page.waitForTimeout(100); await page.selectOption('#aeK', 'guys'); await page.fill('#aeT', 'Sample New Event'); await page.click('#aeF'); await page.waitForTimeout(250);
  ok(await page.evaluate(() => !document.getElementById('aeFl').hidden && !document.getElementById('aeFo')), w + ' Add form: a tap on Format shows the list, and there is no second box');
  await page.fill('#aeF', 'Sample format'); await page.fill('#aeX', 'Sample details'); await page.selectOption('#aeTee', 'White');
  await page.evaluate(() => { window.__calls.length = 0; }); await page.click('#aeSave'); await page.waitForTimeout(900);
  const sent = await page.evaluate(() => window.__added);
  ok(sent && sent[0] === 'trip-one' && sent[1].title === 'Sample New Event' && sent[1].courseId === 'c2' && sent[1].tee === 'White' && sent[1].location === 'Sampletown, TX' && sent[1].format === 'Sample format' && sent[1].details === 'Sample details' && sent[1].status === 'open', w + ' Add form: Save sends every field as before');
  // ---- trip Rooms card
  await page.evaluate(() => window.go('home')); await page.waitForTimeout(700);
  await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(1000);
  await page.click('#bbsTabs button[data-tb="stay"]'); await page.waitForTimeout(1100);
  const r = () => page.evaluate(() => { const el = document.getElementById('bbsRooms'), bar = el.querySelector('.r1-bar'), vis = s => { const e = el.querySelector(s); return !!e && !!e.offsetParent; };
    return { bar: bar ? bar.offsetHeight : 0, exp: bar ? bar.getAttribute('aria-expanded') : '', pair: vis('#rmPair'), pub: vis('#rtPub'), badges: [...el.querySelectorAll('.rt-h')].map(h => h.getAttribute('data-r1')).join('|'), heads: [...el.querySelectorAll('.rt-h')].map(h => h.getAttribute('aria-expanded')).join(','), tiles: [...el.querySelectorAll('.rt-t')].filter(x => x.offsetParent).length, card: el.offsetHeight, h: document.documentElement.scrollHeight,
      icon: [...el.querySelectorAll('.rt-t')].filter(x => x.offsetParent).every(t => { const a = t.querySelector('svg').getBoundingClientRect(), n = t.querySelector('.rt-n').getBoundingClientRect(); return a.top < n.bottom && a.left >= n.left; }), wrapH: Math.max(...[...el.querySelectorAll('.rt-h')].map(h => h.offsetHeight)) }; });
  let q = await r();
  ok(q.bar >= 44 && q.exp === 'false' && !q.pair && !q.pub, w + ' Rooms: one Organizer tools bar; pairing and the balances tick box are behind it');
  ok(q.badges === '4 rooms|4 rooms|4 rooms · 1 open' && q.heads === 'false,false,false' && q.tiles === 0 && q.wrapH <= 60, w + ' Rooms: each house is one bar with its room count (' + q.badges + ')');
  ok(q.card <= 520 && q.h <= vh * 1.7, w + ' Rooms: card ' + q.card + ' px, Stay tab ' + (q.h / vh).toFixed(1) + ' screens (was 1324 px and 2.6 screens at 390)');
  await page.click('#bbsRooms .r1-bar'); await page.waitForTimeout(250); q = await r();
  ok(q.exp === 'true' && q.pair && q.pub, w + ' Rooms: the bar opens the organizer tools');
  await page.click('#rtPub'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => window.__calls.includes('tripSetPublicBalances') && /Saved/.test(document.getElementById('rtPubMsg').textContent)), w + ' Rooms: the balances tick box still saves');
  await page.click('#bbsRooms .r1-bar'); await page.waitForTimeout(250); q = await r();
  ok(q.exp === 'false' && !q.pair && !q.pub, w + ' Rooms: the bar shuts them again');
  await page.click('#bbsRooms .r1-bar'); await page.waitForTimeout(200); await page.selectOption('#rmA', { index: 1 }); await page.selectOption('#rmB', { index: 2 });
  await page.evaluate(() => { window.__calls.length = 0; }); await page.click('#rmPair'); await page.waitForTimeout(900); q = await r();
  ok(await page.evaluate(() => window.__calls.includes('groupPickRoommate')) && q.bar >= 44, w + ' Rooms: Pair them still sends the pairing; the bar is back after the card redraws');
  await page.click('#bbsRooms .rt-h >> nth=2'); await page.waitForTimeout(300); q = await r();
  ok(q.heads === 'false,false,true' && q.tiles === 4 && q.icon, w + ' Rooms: tap a house to see its 4 room tiles, bed icon in the corner');
  ok(await noSide(), w + ' Rooms: no sideways scroll');
  // ---- Make groups card (bbs-mg1)
  await page.click('#bbsTabs button[data-tb="groups"]'); await page.waitForTimeout(1100);
  const m = () => page.evaluate(() => { const el = document.getElementById('bbsMG'), g = el.querySelector('.mg1-g'), d = g ? [...g.children] : [], ch = [...el.querySelectorAll('.mgchips .mgchip')];
    return { n: d.length, open: d.filter(x => x.open).length, rows: new Set(d.map(x => Math.round(x.getBoundingClientRect().top))).size, chipRows: new Set(ch.map(x => Math.round(x.getBoundingClientRect().top))).size, chips: ch.length, ff: el.querySelectorAll('input,select,textarea').length, card: el.offsetHeight,
      small: [...ch, ...d.map(x => x.querySelector('summary'))].filter(e => parseFloat(getComputedStyle(e).fontSize) < 16 || e.offsetHeight < 44).length, full: d.filter(x => x.open).every(x => x.offsetWidth > g.offsetWidth - 4) }; });
  let k = await m();
  ok(k.n === 5 && k.open === 0 && k.rows === (w < 700 ? 3 : 1) && k.chips === 3 && k.chipRows === 1, w + ' Make groups: 3 mix buttons in one row, 5 drop-downs in ' + k.rows + ' row(s)');
  ok(k.ff === 58 && !k.small, w + ' Make groups: all 58 fields still there; 16 px text, 44 px taps');
  ok(k.card <= (w < 700 ? 740 : 540), w + ' Make groups: card ' + k.card + ' px (was ' + (w < 700 ? '844' : '727') + ')');
  await page.click('#bbsMG .mg1-g > details:nth-child(2) > summary'); await page.waitForTimeout(200);
  await page.click('#bbsMG .mg1-g > details:nth-child(3) > summary'); await page.waitForTimeout(200); k = await m();
  ok(k.open === 1 && k.full && await page.evaluate(() => document.querySelector('#bbsMG .mg1-g > details:nth-child(3)').open), w + ' Make groups: an opened drop-down takes the full width and the other one shuts');
  ok(await noSide(), w + ' Make groups: no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: My Event Center Add form and Rooms card');
process.exit(bad ? 1 : 0);
