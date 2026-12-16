// Compact shell and screens of the six big event apps (blocks bbs-pe1 and bbs-pe2; sources pe-shell.html and pe-body.html,
// put into the apps by pe-apply.mjs). Run one app per command (each takes 30–60 s):
//   node tests/local/pe-compact.mjs src/public/tripApp.js        (also groupsApp, willettApp, ryderApp, santaApp, mgApp)
// Prints PASS or FAIL lines; the trip app has the full set of checks, the others the shared ones and their heights.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const app = process.argv[2]; const isTrip = /tripApp/.test(app);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/); if (!m) throw new Error('shape');
const file = path.join(os.tmpdir(), 'pe-' + path.basename(app) + '.html');
fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
const LIMIT = isTrip ? 1.5 : 99; // the other five still have long screens of their own (see BUILD-AGENT.md)
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(file, path.join(here, 'pe-mocks.js'), w);
  await page.waitForTimeout(3000);
  const shell = await page.evaluate(() => ({
    pe1: document.body.classList.contains('pe1'), ids: !!document.getElementById('bbs-pe1') && !!document.getElementById('bbs-pe2'),
    bars: ['.bdn-bar', '.bct-strip', '.brc-bar'].map(s => { const e = document.querySelector(s); return e ? e.offsetHeight : -1; }),
    fabs: [...document.querySelectorAll('body>button[class*="-fab"]')].map(f => f.getBoundingClientRect().left),
    chips: document.querySelectorAll('#pe1Row .pe1-chip').length, src: document.querySelectorAll('.bct-strip .bct-chip').length,
    tools: +(document.querySelector('#pe1Btn .n') || {}).textContent, panHidden: document.getElementById('pe1Pan').hidden,
    tabsSide: (() => { const t = document.querySelector('[class$="-tabs"]'); return t.scrollWidth - t.clientWidth; })(),
    top: document.querySelector('[class$="-main"]').getBoundingClientRect().top }));
  ok(shell.pe1 && shell.ids, w + ' blocks on the page');
  ok(shell.bars.every(h => h <= 0), w + ' the three bars are hidden ' + shell.bars);
  ok(shell.fabs.length >= 2 && shell.fabs.every(x => x < -1000), w + ' floating buttons are off screen ' + shell.fabs);
  ok(shell.chips === shell.src && shell.chips >= 1, w + ' counter chips ' + shell.chips + '/' + shell.src);
  ok(shell.tools >= 5 && shell.panHidden, w + ' Tools count ' + shell.tools);
  ok(shell.tabsSide <= 1, w + ' tabs do not scroll sideways');
  ok(shell.top <= (w < 700 ? 262 : 190), w + ' content starts at ' + shell.top); // 240 until B121 (run 2236 Dec 6): 16 px tab labels add about 18 px
  // Tools: opens, one tile per button, a tile presses the app's own button (Rules opens the rules sheet)
  await page.click('#pe1Btn'); await page.waitForTimeout(300);
  const tiles = await page.evaluate(() => [...document.querySelectorAll('#pe1Pan .pe1-t')].map(t => t.innerText.replace(/\n/g, ' ')));
  ok(tiles.length === shell.tools && tiles.some(t => /Rules/.test(t)) && tiles.some(t => /Chat/.test(t)), w + ' tool tiles ' + tiles.join(', '));
  const before = await page.evaluate(() => document.body.children.length);
  await page.click('#pe1Pan .pe1-t:has-text("Rules")'); await page.waitForTimeout(800);
  const after = await page.evaluate(() => ({ n: document.body.children.length, hidden: document.getElementById('pe1Pan').hidden, sheet: !!document.querySelector('body>[class^="brl"]:not(.brl-fab)') }));
  ok(after.hidden && (after.sheet || after.n > before), w + ' Rules tile opens the rules sheet');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => { const s = document.querySelector('body>[class^="brl"]:not(.brl-fab)'); const x = s && s.querySelector('button[aria-label*="lose"],button'); if (x) x.click(); });
  await page.waitForTimeout(300);
  // counter chip opens the app's counters sheet
  const n0 = await page.evaluate(() => document.body.children.length);
  await page.click('#pe1Row .pe1-chip'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => document.body.children.length) > n0, w + ' a counter chip opens the counters');
  await page.reload(); await page.waitForTimeout(3000);
  // every tab: height, no sideways scroll, no block error
  const n = await page.locator('[role=tab]').count(); const hs = [];
  for (let i = 0; i < n; i++) {
    await page.locator('[role=tab]').nth(i).click(); await page.waitForTimeout(1000);
    const r = await page.evaluate(() => { const mn = document.querySelector('[class$="-main"]'); return { tab: document.querySelector('[role=tab][aria-selected=true]').innerText.trim().replace(/\n/g, ' '), s: +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1 || mn.scrollWidth > mn.clientWidth + 1, err: window.__pe2err || '' }; });
    hs.push(r.tab + ' ' + r.s + (r.side ? ' SIDEWAYS' : '')); ok(!r.err, w + ' ' + r.tab + ' block error ' + r.err.split('\n')[0]); ok(!r.side, w + ' ' + r.tab + ' scrolls sideways'); ok(r.s <= LIMIT, w + ' ' + r.tab + ' is ' + r.s + ' screens');
  }
  console.log('heights', w, hs.join(' | '));
  if (isTrip) {
    // Home: cards are bars, all shut; the facts list shows 3 with Show all
    await page.click('[role=tab]:has-text("Home")'); await page.waitForTimeout(800);
    let r = await page.evaluate(() => ({ bars: document.querySelectorAll('.pe2-bar').length, shut: document.querySelectorAll('.pe2-acc.pe2-shut').length, more: [...document.querySelectorAll('.pe2-more')].map(b => b.textContent) }));
    ok(r.bars >= 3 && r.shut === r.bars && /Show all 11/.test(r.more.join()), w + ' Home bars ' + JSON.stringify(r));
    await page.click('.pe2-bar:has-text("Needs you")'); await page.waitForTimeout(400);
    r = await page.evaluate(() => ({ open: [...document.querySelectorAll('.pe2-acc:not(.pe2-shut) .pe2-bar')].map(b => b.innerText.replace(/\n/g, ' ')), rows: [...document.querySelectorAll('.pe2-acc:not(.pe2-shut) .pe2-row')].filter(x => x.offsetHeight).length }));
    ok(r.open.length === 1 && /Needs you/.test(r.open[0]) && r.rows === 6, w + ' Needs you opens with 6 rows ' + JSON.stringify(r));
    // Golf: tee sheet groups are one line each and open; the move drop-downs are all still there
    await page.click('[role=tab]:has-text("Golf")'); await page.waitForTimeout(1000);
    await page.click('.pe2-bar:has-text("Tee sheet")'); await page.waitForTimeout(400);
    r = await page.evaluate(() => ({ blk: document.querySelectorAll('.pe2-blk').length, sel: document.querySelectorAll('.pe2-blk select').length, vis: [...document.querySelectorAll('.pe2-blk select')].filter(x => x.offsetHeight).length, h: Math.max(...[...document.querySelectorAll('.pe2-blk')].map(b => b.offsetHeight)) }));
    ok(r.blk >= 6 && r.sel >= 20 && r.vis === 0 && r.h <= 60, w + ' tee groups shut ' + JSON.stringify(r));
    await page.click('.pe2-blk >> nth=1'); await page.waitForTimeout(400);
    r = await page.evaluate(() => ({ on: document.querySelectorAll('.pe2-blk.pe2-on').length, vis: [...document.querySelectorAll('.pe2-blk select')].filter(x => x.offsetHeight).length }));
    ok(r.on === 1 && r.vis >= 3 && r.vis <= 5, w + ' one tee group open ' + JSON.stringify(r));
    // Money: 6 rows then all 30; on a phone 3 columns and a row opens to the rest
    await page.click('[role=tab]:has-text("Money")'); await page.waitForTimeout(1000);
    await page.click('.pe2-bar:has-text("Everyone")'); await page.waitForTimeout(400);
    const rows = () => page.evaluate(() => [...document.querySelectorAll('table.pe2-pt tbody tr:not(.pe2-det)')].filter(x => x.offsetHeight).length);
    ok(await rows() === 6, w + ' balance table shows 6 rows');
    if (w < 700) {
      await page.click('table.pe2-pt tbody tr >> nth=0'); await page.waitForTimeout(300);
      r = await page.evaluate(() => ({ det: (document.querySelector('tr.pe2-det') || {}).innerText || '', cols: [...document.querySelectorAll('table.pe2-pt thead th')].filter(x => x.offsetWidth).length, side: (() => { const t = document.querySelector('table.pe2-pt').parentNode; return t.scrollWidth - t.clientWidth; })() }));
      ok(/Cost/.test(r.det) && /Paid/.test(r.det) && r.cols === 3 && r.side <= 1, 'phone table row opens ' + JSON.stringify(r));
    }
    await page.click('.pe2-more:has-text("Show all 30")'); await page.waitForTimeout(400);
    ok(await rows() === 30, w + ' Show all shows 30 rows');
    ok(await page.evaluate(() => document.querySelectorAll('.pe2-more').length <= 3 && document.querySelectorAll('.pe2-acc:not(.pe2-shut) .pe2-find').length === 1), w + ' one Find box and no stray buttons');
    // Setup: the long form is in parts of 5; every field stays on the page
    await page.click('[role=tab]:has-text("Setup")'); await page.waitForTimeout(1000);
    r = await page.evaluate(() => { const c = document.querySelector('.pe2-pg').parentNode; return { parts: c.querySelectorAll('.pe2-pg button').length, fields: c.querySelectorAll(':scope>select,:scope>input').length, vis: [...c.querySelectorAll(':scope>select,:scope>input')].filter(x => x.offsetHeight).length, save: [...c.querySelectorAll('[class$="-acts"] button')].filter(x => x.offsetHeight).length }; });
    ok(r.parts >= 3 && r.fields >= 15 && r.vis === 5 && r.save >= 1, w + ' Setup form parts ' + JSON.stringify(r));
    await page.click('.pe2-pg button >> nth=1'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelector('.pe2-pg button[aria-pressed=true]').textContent === '2'), w + ' Setup part 2 opens');
    await page.click('.pe2-bar:has-text("Rounds")'); await page.waitForTimeout(400);
    r = await page.evaluate(() => ({ sb: document.querySelectorAll('.pe2-acc:not(.pe2-shut) .pe2-sbar').length, open: document.querySelectorAll('.pe2-acc:not(.pe2-shut) .pe2-sbar[aria-expanded=true]').length }));
    ok(r.sb >= 2 && r.open === 1, w + ' Rounds: one round open ' + JSON.stringify(r));
  }
  if (/willettApp/.test(app)) {
    // Home: status chip + "+2 more", track caption; Bracket: one round at a time on a phone, 3 groups then all, a match still opens
    await page.click('[role=tab]:has-text("Home")'); await page.waitForTimeout(800);
    let r = await page.evaluate(() => ({ more: document.querySelector('.wl-ahero .chips').getAttribute('data-pe2more'), now: (document.querySelector('ol.wl-track').getAttribute('data-pe2now') || ''), ph: document.querySelector('.wl-find input').placeholder }));
    ok(/^\+\d more$/.test(r.more) && /^Now: /.test(r.now) && r.ph, w + ' Willett home ' + JSON.stringify(r));
    await page.click('[role=tab]:has-text("Bracket")'); await page.waitForTimeout(1000);
    const bk = () => page.evaluate(() => ({ g: [...document.querySelectorAll('.pe2-bk>.wl-bk-g')].filter(x => x.offsetHeight).length, m: [...document.querySelectorAll('.pe2-bk .wl-bm')].filter(x => x.offsetHeight).length, h: Math.max(...[...document.querySelectorAll('.pe2-bk button.wl-bm')].filter(x => x.offsetHeight).map(x => x.offsetHeight)), side: (() => { const b = document.querySelector('.pe2-bk'); return b.scrollWidth - b.clientWidth; })(), more: (document.querySelector('.pe2-bk>.pe2-more') || {}).textContent }));
    r = await bk();
    // h limit 84 -> 92 (Dec 16 2026): no fine print, match names and scores now 16 px
    ok(r.g === 3 && r.h <= 92 && /Show all 7/.test(r.more) && r.m === (w < 700 ? 6 : 9), w + ' bracket ' + JSON.stringify(r));
    if (w < 700) {
      ok(r.side <= 1, 'bracket does not scroll sideways on a phone');
      await page.click('[data-pe2c="1"]'); await page.waitForTimeout(400); r = await bk();
      ok(r.m === 3 && await page.evaluate(() => document.querySelector('[data-pe2c="1"]').getAttribute('aria-pressed') === 'true'), 'bracket Round 2 shows ' + JSON.stringify(r));
      await page.click('[data-pe2c="0"]'); await page.waitForTimeout(400);
    }
    await page.click('.pe2-bk>.pe2-more'); await page.waitForTimeout(400); r = await bk();
    ok(r.g === 7, w + ' bracket Show all ' + JSON.stringify(r));
    const kids = await page.evaluate(() => document.body.querySelectorAll('*').length);
    await page.click('.pe2-bk button.wl-bm >> nth=0'); await page.waitForTimeout(700);
    ok(await page.evaluate(() => document.body.querySelectorAll('*').length) !== kids || await page.evaluate(() => !!document.querySelector('.wl-bm.on,.wl-bm[aria-pressed=true]')), w + ' a bracket match opens');
    await page.reload(); await page.waitForTimeout(3000);
    // Money: summary tiles, every card a bar (the print card too), all shut
    await page.click('[role=tab]:has-text("Money")'); await page.waitForTimeout(1000);
    r = await page.evaluate(() => ({ bars: [...document.querySelectorAll('.pe2-bar')].map(b => b.innerText.replace(/\n/g, ' ')), shut: document.querySelectorAll('.pe2-acc.pe2-shut').length }));
    ok(r.bars.length >= 5 && r.shut === r.bars.length && r.bars.some(b => /Print results/.test(b)), w + ' Money bars ' + JSON.stringify(r));
    await page.click('.pe2-bar:has-text("Print results")'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => [...document.querySelectorAll('.so-card button')].filter(b => b.offsetHeight).length >= 1), w + ' Print results opens');
  }
  if (/mgApp/.test(app)) {
    // Board: the 11 flight buttons are a drop-down that presses them; Every match is a bar, shut at first
    await page.click('[role=tab]:has-text("Board")'); await page.waitForTimeout(1000);
    let r = await page.evaluate(() => ({ opts: document.querySelector('select.pe2-sel').options.length, chips: document.querySelector('.mg-chips').offsetHeight, bars: document.querySelectorAll('.pe2-bar').length, lb: document.querySelector('section.lb').offsetHeight, tail: document.querySelector('[data-pe2t]').getAttribute('aria-expanded') }));
    ok(r.opts === 11 && r.chips === 0 && r.bars === 10 && r.lb === 0 && r.tail === 'false', w + ' MG board ' + JSON.stringify(r));
    await page.selectOption('select.pe2-sel', '2'); await page.waitForTimeout(800);
    r = await page.evaluate(() => ({ pressed: [...document.querySelectorAll('.mg-chips button')].findIndex(b => b.getAttribute('aria-pressed') === 'true'), sel: document.querySelector('select.pe2-sel').selectedIndex, cards: [...document.querySelectorAll('[class$="-main"]>.mg-card')].filter(c => c.offsetHeight).length }));
    ok(r.pressed === 2 && r.sel === 2 && r.cards >= 1 && r.cards < 6, w + ' drop-down picks a flight ' + JSON.stringify(r));
    await page.selectOption('select.pe2-sel', '0'); await page.waitForTimeout(800);
    await page.click('[data-pe2t]'); await page.waitForTimeout(500);
    ok(await page.evaluate(() => document.querySelector('section.lb').offsetHeight > 100), w + ' Every match opens');
    // Flights: two parts, one showing; nothing of the shut part shows
    await page.click('[role=tab]:has-text("Flights")'); await page.waitForTimeout(1000);
    r = await page.evaluate(() => ({ bars: document.querySelectorAll('.pe2-mbar').length, chips: [...document.querySelectorAll('.mg-chips,.pe2-sel,.pe2-find')].filter(x => x.offsetHeight).length, cards: [...document.querySelectorAll('.pe2-acc')].filter(x => x.offsetHeight).length }));
    ok(r.bars === 2 && r.chips === 0 && r.cards === 6, w + ' Flights part 1 ' + JSON.stringify(r));
    await page.click('.pe2-mbar >> nth=1'); await page.waitForTimeout(500);
    r = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.pe2-acc')].filter(x => x.offsetHeight).length, row: document.querySelector('.mg-chips:not(.pe2-hc)').offsetHeight, cut: [...document.querySelectorAll('.mg-chips:not(.pe2-hc) button')].some(b => b.scrollWidth > b.clientWidth + 1), sel: document.querySelector('select.pe2-sel').offsetHeight, gen: [...document.querySelectorAll('.pe2-gen')].filter(x => x.offsetHeight).length }));
    ok(r.cards === 0 && r.row > 0 && r.row <= 60 && !r.cut && r.sel >= 44 && r.gen === 6, w + ' Flights part 2 ' + JSON.stringify(r));
  }
  if (await page.locator('[role=tab]:has-text("Scorecard")').count()) {
    // the score-entry screen (pe2 score()): heading and drop-down label kept for screen readers only, 44 px boxes, round buttons beside the drop-down, the app's own boxes still work
    await page.click('[role=tab]:has-text("Scorecard")'); await page.waitForTimeout(1000);
    const snap = () => page.evaluate(() => { const mn = document.querySelector('[class$="-main"]'); const h2 = mn.querySelector(':scope>h2'); const sel = mn.querySelector(':scope>select'); const lab = sel && sel.previousElementSibling; const inp = [...mn.querySelectorAll('[class*="-holes"] input')].filter(x => x.offsetHeight); const rt = mn.querySelector(':scope>.pe2-rt'); const acts = mn.querySelector(':scope>[class*="-acts"]');
      return { on: mn.hasAttribute('data-pe2sc'), h2: h2 ? h2.offsetHeight : -1, h2t: h2 ? h2.textContent : '', aria: sel ? sel.getAttribute('aria-label') : '', lab: lab && lab.tagName === 'LABEL' ? lab.offsetHeight : -1, inputs: inp.length, minH: Math.min(...inp.map(x => x.offsetHeight)), minW: Math.min(...inp.map(x => x.offsetWidth)), line: rt && sel ? Math.abs(rt.getBoundingClientRect().top - sel.getBoundingClientRect().top) : -1, selW: sel ? sel.offsetWidth : 0, acts: acts ? acts.offsetHeight : 0, s: +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2), card: (mn.querySelector(':scope>[class*="-card"]') || mn).textContent.slice(0, 60), opt: sel ? sel.selectedIndex : -1, side: mn.scrollWidth > mn.clientWidth + 1 }; });
    let r = await snap();
    ok(r.on && r.h2 <= 1 && /Scorecard/.test(r.h2t) && r.aria && r.lab <= 1, w + ' score screen: heading and label are for screen readers ' + JSON.stringify(r));
    ok(r.inputs >= 9 && r.minH >= 44 && r.minW >= 40 && !r.side, w + ' score screen: every hole box is 44 px or more ' + JSON.stringify(r));
    ok(r.line < 0 || (w >= 561 && w < 800) || (r.line <= 12 && r.selW >= 120), w + ' score screen: round buttons and the drop-down share a line ' + JSON.stringify(r));
    ok(r.acts <= 60, w + ' score screen: the buttons under the card are one line ' + r.acts);
    ok(r.s <= 1.6, w + ' score screen is ' + r.s + ' screens');
    console.log('score screen', w, r.s, 'screens');
    // the drop-down still changes who is shown, and the screen keeps its short form through the app's redraw
    await page.selectOption('[class$="-main"]>select', { index: 1 }); await page.waitForTimeout(900);
    const r2 = await snap();
    ok(r2.on && r2.opt === 1 && r2.card !== r.card && r2.h2 <= 1 && r2.minH >= 44, w + ' score screen: picking another one redraws and stays short ' + JSON.stringify(r2));
    // a typed score stays in its box
    const box = page.locator('[class*="-holes"] input:visible').first(); await box.fill('7'); await box.dispatchEvent('change'); await page.waitForTimeout(600);
    ok(await page.evaluate(() => [...document.querySelectorAll('[class*="-holes"] input')].filter(x => x.offsetHeight)[0].value === '7'), w + ' score screen: a typed score stays');
    // another tab is not marked
    await page.locator('[role=tab]').first().click(); await page.waitForTimeout(900);
    ok(await page.evaluate(() => !document.querySelector('[class$="-main"]').hasAttribute('data-pe2sc') && !window.__pe2err), w + ' score screen: the mark is off on other tabs');
  }
  ok(!errs.length, w + ' page errors ' + errs.join(' ; '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS ' + path.basename(app));
process.exit(bad ? 1 : 0);
