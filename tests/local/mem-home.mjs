// Checks the members portal bbs-home1 block (compact home: stat tiles, one-line bars, icon grid) with sample data.
// usage: node tests/local/mem-home.mjs <mem.html made by codec.mjs dec src/public/membersApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'mem-mocks.js'), w);
  const vh = w < 700 ? 844 : 800, phone = w < 700;
  await page.waitForTimeout(2200);
  const q = () => page.evaluate(() => { const app = document.getElementById('app'), vis = e => !!e && !!e.offsetParent, g = [...app.children].filter(c => c.classList.contains('grid')).pop();
    const tiles = g ? [...g.children].filter(vis) : [], bars = [...app.querySelectorAll('.h1-bar')], st = [...app.querySelectorAll('.h1-st')];
    return { on: app.classList.contains('h1-on'), st: st.map(b => b.textContent.replace(/\s+/g, ' ').trim()).join('|'), bars: bars.map(b => b.getAttribute('data-h1k').split(':')[0]).join(','), badges: bars.map(b => (b.querySelector('.bd') || {}).textContent || '').join('|'),
      open: [...app.querySelectorAll('.h1-c')].filter(vis).map(c => c.getAttribute('data-h1')).join(','), exp: [...app.querySelectorAll('[data-h1k][aria-expanded="true"]')].length, tiles: tiles.length, cols: g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0,
      more: vis(g && g.querySelector('.h1-more')), less: vis(g && g.querySelector('.h1-less')), chat: !!g && !!g.querySelector('#chatBtn') && /2 new/.test(g.querySelector('#chatBtn').textContent),
      small: [...tiles, ...bars, ...st].filter(e => [e, ...e.querySelectorAll('span,small')].some(x => x.offsetParent && !x.classList.contains('bbs-ti') && parseFloat(getComputedStyle(x).fontSize) < 16)).length, low: [...tiles, ...bars, ...st].filter(e => e.offsetHeight < 44).length, cut: tiles.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()).join(','),
      h3: [...app.querySelectorAll(':scope > h3')].filter(vis).length, h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth, firstH2: (app.querySelector(':scope > h2') || {}).textContent }; });
  let s = await q();
  ok(s.on && /^Welcome, Sample/.test(s.firstH2), w + ' home: compact home is on');
  ok(s.st === '⛳ Handicap12.4|📊 My season14th of 120|🏁 Last eventT3', w + ' home: three stat tiles with their numbers (' + s.st + ')');
  ok(s.bars === 'tee,ann,ev,ev,ev,club' && s.badges === "Tee 4A · 8:30 AM||You're in|Sign Up|Sign Up Opens Soon|" + s.badges.split('|').pop(), w + ' home: one bar per tee time, announcement, event and club event, with badges (' + s.badges + ')');
  ok(s.open === '' && s.exp === 0 && s.h3 === 0, w + ' home: every card is shut to start');
  ok(phone ? (s.cols === 3 && s.tiles === 9 && s.more && !s.less) : (s.cols === 8 && s.tiles === 16 && !s.more && !s.less), w + ' home: ' + (phone ? 'icon grid 3 across, first 8 tiles and More' : 'icon grid 8 across (wide desktop, bbs-wide), all 16 tiles') + ' (' + s.tiles + ' tiles, ' + s.cols + ' across)');
  ok(s.chat, w + ' home: Message the board is a tile and shows 2 new');
  ok(!s.small && !s.low && !s.cut, w + ' home: 16 px text, 44 px taps, no tile label cut off' + (s.cut ? ' (' + s.cut + ')' : ''));
  ok(s.h <= vh * (phone ? 1.65 : 1.6) && s.side, w + ' home: ' + (s.h / vh).toFixed(1) + ' screens, no sideways scroll (was ' + (phone ? '6.4' : '5.5') + ')');
  await page.click('.h1-st[data-h1k="hcp"]'); await page.waitForTimeout(250); s = await q();
  ok(s.open === 'hcp' && s.exp === 1 && await page.evaluate(() => !!document.getElementById('hcQ').offsetParent), w + ' Handicap tile opens the My handicap card (course look-up box showing)');
  await page.click('.h1-st[data-h1k="season"]'); await page.waitForTimeout(250); s = await q();
  ok(s.open === 'season' && s.exp === 1, w + ' My season tile opens its card; the handicap card shuts');
  await page.click('.h1-st[data-h1k="season"]'); await page.waitForTimeout(250); s = await q();
  ok(s.open === '', w + ' tapping the open tile shuts its card');
  await page.click('.h1-bar[data-h1k="tee:ev1"]'); await page.waitForTimeout(250); s = await q();
  ok(s.open === 'tee:ev1' && await page.evaluate(() => /Your group/.test(document.querySelector('.bbs-tee').textContent) && !!document.querySelector('.bbs-tee').offsetParent), w + ' tee time bar opens Where & when you play with the group');
  await page.click('.h1-bar[data-h1k="ev:ev2"]'); await page.waitForTimeout(250); s = await q();
  ok(s.open === 'ev:ev2', w + ' an event bar opens that event card; the tee card shuts');
  await page.evaluate(() => { window.__calls.length = 0; });
  await page.click('#app .h1-c[data-h1="ev:ev2"] button.big >> text=Sign Up'); await page.waitForTimeout(700); s = await q();
  ok(!s.on && await page.evaluate(() => window.__calls.includes('listSignups')), w + ' Sign Up inside the opened card still starts the sign-up; other screens are not compacted');
  await page.evaluate(() => window.go('home')); await page.waitForTimeout(1500); s = await q();
  ok(s.on && s.open === '' && s.bars === 'tee,ann,ev,ev,ev,club' && s.chat, w + ' back on home: bars and tiles are rebuilt, all shut');
  if (phone) {
    await page.click('#app > .grid > .h1-more'); await page.waitForTimeout(250); s = await q();
    ok(s.tiles === 17 && !s.more && s.less, w + ' More shows all 16 tiles and a Fewer tile');
    await page.evaluate(() => window.go('home')); await page.waitForTimeout(1500); s = await q();
    ok(s.tiles === 17 && s.less, w + ' More is remembered when home is drawn again');
    await page.click('#app > .grid > .h1-less'); await page.waitForTimeout(250); s = await q();
    ok(s.tiles === 9 && s.more, w + ' Fewer goes back to 8 tiles and More');
  }
  await page.evaluate(() => { window.__calls.length = 0; });
  await page.click('#app > .grid > button >> text=Handicaps'); await page.waitForTimeout(700);
  ok(await page.evaluate(() => window.__calls.includes('handicapList') && !document.getElementById('app').classList.contains('h1-on')), w + ' a tile still opens its screen (Handicaps)');
  await page.evaluate(() => window.go('home')); await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__calls.length = 0; }); await page.click('#chatBtn'); await page.waitForTimeout(700);
  ok(await page.evaluate(() => window.__calls.includes('chatMine')), w + ' Message the board tile opens the messages');
  ok(errs.length === 0, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: members compact home');
process.exit(bad ? 1 : 0);
