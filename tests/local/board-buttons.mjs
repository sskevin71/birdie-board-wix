// /board button style check (bbs-btn1): on every tab and the main screens opened from a tab, at 390 and 1280,
// every visible button, .btn and bar is one of: primary (navy fill, ivory text, gold border), secondary (ivory fill,
// navy border), danger (red), or a named tile; none has no fill, a white fill or the browser's grey; Today tiles share one icon frame.
// usage: node tests/local/board-buttons.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const SUBS = ["go('clublist')", "go('events', null)", "go('events','ev0')", "go('curres','ev0')", "go('postedEvent','past0')", "go('home').then(()=>qDraft('reminder'))", "go('home').then(()=>proForm())", "go('home').then(()=>chargeForm())",
  "go('field').then(()=>addGuest())", "go('flights').then(()=>suggest())", "go('scores').then(()=>preview())", "go('skins','en0')", "go('skinsReview')", "go('chat','m2')", "go('minutes','')", "go('minutes','min0')",
  "go('club','')", "go('club','pr0')", "go('election').then(()=>elecPreview('voting'))", "go('fb').then(()=>document.querySelector('[data-fb-add]').click())", "go('ownerRoster')", "go('ownerProfile','m0')"];
const scan = () => { window.__bbsBtn1 && window.__bbsBtn1(); const out = [], num = c => (c.match(/[\d.]+/g) || []).map(Number);
  for (const b of document.querySelectorAll('button,.btn,input[type=button],input[type=submit],#app details>summary')) {
    if (!b.offsetParent || b.closest('#bb_print,.report')) continue; const cs = getComputedStyle(b), bg = num(cs.backgroundColor), bd = num(cs.borderTopColor), bw = parseFloat(cs.borderTopWidth), img = cs.backgroundImage !== 'none';
    const clear = bg.length > 3 && bg[3] < .05, white = !clear && bg[0] >= 250 && bg[1] >= 250 && bg[2] >= 250, grey = !clear && bg[0] > 225 && Math.abs(bg[0] - bg[1]) < 3 && Math.abs(bg[1] - bg[2]) < 3 && !white;
    const navy = bg[0] === 11 && bg[1] === 31 && bg[2] === 51, ivory = bg[0] === 248 && bg[1] === 246 && bg[2] === 239, red = bg[0] > 170 && bg[1] < 80 && bg[2] < 60, gold = bg[0] === 201 && bg[1] === 168;
    const name = (b.tagName.toLowerCase() + '.' + String(b.className || '').trim().split(/\s+/).join('.') + ' "' + (b.textContent || b.value || '').trim().slice(0, 20) + '"');
    if ((clear && !img) || white || grey) out.push('no fill / white / grey: ' + name);
    else if (b.matches('.btn') && !(navy || ivory || red)) out.push('.btn off the set: ' + name + ' ' + cs.backgroundColor);
    else if (b.matches('.btn') && navy && !(bw >= 1 && bd[0] === 201)) out.push('primary without gold border: ' + name);
    else if (b.matches('.btn') && ivory && !(bw >= 1.5 && (bd[0] === 11 || bd[0] === 179))) out.push('secondary without navy border: ' + name);
    else if (!(navy || ivory || red || gold || img) && !b.matches('.bbs-t')) out.push('other fill: ' + name + ' ' + cs.backgroundColor);
  } return out; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const tabs = await page.evaluate(() => TABS.map(t => t[0])); let n = 0, total = 0; const all = [];
  for (const t of [...tabs.map(k => `go('${k}')`), ...SUBS]) {
    try { await page.evaluate(x => { try { Promise.resolve(eval(x)).catch(() => 0) } catch (e) { } }, t); } catch (e) { all.push(t + ': could not open: ' + String(e.message).slice(0, 60)); }
    await page.waitForTimeout(900); n++;
    total += await page.evaluate(() => [...document.querySelectorAll('button,.btn')].filter(b => b.offsetParent).length);
    for (const x of await page.evaluate(scan)) all.push(t + ': ' + x);
    if (t === "go('home')") {
      await page.evaluate(() => { const m = document.querySelector('#app .qa .td1-more'); if (m && m.offsetParent) m.click(); }); await page.waitForTimeout(200); // bbs-td1: on a phone 8 tiles show until More is tapped
      const ic = await page.evaluate(() => [...document.querySelectorAll('#app .qa .btn.big')].map(b => { const i = b.querySelector('.bb-ic.bbpro'); if (!i) return 'none'; const c = getComputedStyle(i); return [i.offsetWidth, i.offsetHeight, c.boxShadow, c.backgroundColor, c.color, c.borderTopLeftRadius].join('|'); }));
      ok(ic.length === 14 && new Set(ic).size === 1 && ic[0] !== 'none', w + ' Today: 14 tiles, each with an icon in the same frame (' + new Set(ic).size + ' kinds)');
      const fills = await page.evaluate(() => [...document.querySelectorAll('#app .qa .btn.big')].map(b => getComputedStyle(b).backgroundColor + getComputedStyle(b).borderTopColor));
      ok(new Set(fills).size === 2 && fills.filter(f => /^rgb\(11, 31, 51\)rgb\(201, 168, 106\)/.test(f)).length === 13, w + ' Today: 13 navy tiles with a gold border and the red Course alert tile');
    }
    if (t === "go('race')") { await page.evaluate(() => hrToggle(document.querySelector('#app .qa .btn.alt').id.slice(4))); await page.waitForTimeout(300); const hr = await page.evaluate(() => document.querySelectorAll('#app .qa .btn:not(.alt)').length === 1 && getComputedStyle(document.querySelector('#app .qa .btn:not(.alt)')).backgroundColor === 'rgb(11, 31, 51)' && getComputedStyle(document.querySelector('#app .qa .btn.alt')).backgroundColor === 'rgb(248, 246, 239)' || [...document.querySelectorAll('#app .qa .btn')].map(b => b.className + getComputedStyle(b).backgroundColor).join(' ; ')); ok(hr === true, w + ' Horse race: a tapped player turns navy, the others stay ivory ' + (hr === true ? '' : hr)); }
    const dn = await page.$('#bb_dlg_no'); if (dn) await dn.click().catch(() => 0);
  }
  ok(all.length === 0, w + ' ' + n + ' screens, ' + total + ' buttons: all in the style set' + (all.length ? '\n     ' + [...new Set(all)].slice(0, 40).join('\n     ') : ''));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.filter(e => !/no mock/.test(e)).slice(0, 3).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board buttons');
process.exit(bad ? 1 : 0);
