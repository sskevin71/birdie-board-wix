// Checks an event loaded from the old Sterling MGA site on /members (Kevin, Dec 8 2026): flight titles that are not
// "Flight N" (brackets, team draws), one "Results" list instead of Gross / Net, team lines without a player link,
// the old-site note, the results sheet link and closest-to-the-pin rows; and that a normal gross / net flight in
// the same event still gets its Gross | Net switch.
// usage: node tests/local/mem-oldsite.mjs <mem.html made by codec.mjs dec src/public/membersApp.js>
import { open } from './harness.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mocks = path.join(os.tmpdir(), 'mem-oldsite-mocks.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
MOCK.eventResults = function () { return { title: '2012 MGA Match Play Championship — Posted Tournament Results', teamEvent: false, oldSite: true,
  resultsPdf: 'https://example.invalid/sheet.pdf', horseRace: null, sidePrizes: [{ type: 'Closest to the pin', hole: '3', winnerNames: 'Vincent, John', amount: 50 }],
  flights: [
    { number: 1, title: null, gross: [{ unitId: 'u1', memberId: 'm-1', player: 'Herber, Ryon', placeText: '1st Gross', place: 1, prize: 105, points: 0, score: 76 }],
      net: [{ unitId: 'u2', memberId: 'm-2', team: true, player: 'Bartels/Messmer', placeText: '1st Net', place: 1, prize: 125, points: 0, score: 72 }], overall: [] },
    { number: 101, title: 'Championship Bracket', gross: [], net: [], overall: [
      { unitId: 'u3', memberId: 'm-3', player: 'Rud, Aaron', placeText: 'Champion', place: 1, prize: 600, points: 0, score: null },
      { unitId: 'u4', memberId: 'm-4', player: 'Ocampo, Jesse', placeText: 'Runner-Up', place: 2, prize: 450, points: 0, score: null }] }] }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.go('eventResults', 'old-2012-03-03-mga-match-play-championship'));
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const app = document.getElementById('app'), cards = [...app.querySelectorAll('.card')];
    const h3s = cards.map(c => (c.querySelector('h3') || {}).textContent || '');
    const br = cards.find(c => /Championship Bracket/.test(c.textContent));
    const f1 = cards.find(c => /^Flight 1/.test((c.querySelector('h3') || {}).textContent || ''));
    return { h3s, note: /From the old Sterling MGA website/.test(app.textContent), pdf: !!app.querySelector('a[href="https://example.invalid/sheet.pdf"]'),
      brTables: br ? br.querySelectorAll('table').length : -1, brText: br ? br.innerText : '', brHeads: br ? [...br.querySelectorAll('h3')].map(h => h.textContent) : [],
      f1Switch: !!(f1 && f1.querySelector('.r2-seg')), teamLink: [...app.querySelectorAll('a')].some(a => a.textContent === 'Bartels/Messmer'),
      playerLink: [...app.querySelectorAll('a')].some(a => a.textContent === 'Herber, Ryon'), ctp: /Vincent, John/.test(app.innerHTML),
      wide: document.documentElement.scrollWidth > innerWidth + 1,
      over: [...document.querySelectorAll('body *')].filter(x => x.getBoundingClientRect().right > innerWidth + 1).slice(-3).map(x => x.tagName + '.' + x.className + ' ' + Math.round(x.getBoundingClientRect().right) + 'px ' + String(x.textContent).trim().slice(0, 40)) };
  });
  ok(r.h3s.some(t => /^Championship Bracket/.test(t)), `${w} bracket card is titled 'Championship Bracket' (cards: ${r.h3s.join(' | ')})`);
  ok(r.brTables === 1 && r.brHeads.includes('Results') && !r.brHeads.includes('Gross') && !r.brHeads.includes('Net'), `${w} bracket card has one Results table, no Gross / Net`);
  ok(/Champion/.test(r.brText) && /Rud, Aaron/.test(r.brText) && /600/.test(r.brText), `${w} bracket shows Champion, player and prize`);
  ok(r.f1Switch, `${w} the gross / net flight still gets its Gross | Net switch`);
  ok(r.playerLink && !r.teamLink, `${w} a player links to his page, a team line does not`);
  ok(r.note && r.pdf, `${w} old-site note and results sheet link shown`);
  ok(r.ctp, `${w} closest to the pin is on the page`);
  ok(!r.wide, `${w} no sideways scroll${r.wide ? ' (' + r.over.join(' | ') + ')' : ''}`);
  await page.addStyleTag({ content: "#app,#app *{font-family:'DejaVu Sans',Verdana,sans-serif!important}" }); await page.waitForTimeout(200); // a phone with wide lettering (Dec 29 2026)
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w} no sideways scroll with wide lettering either`);
  ok(!errs.length, `${w} no script errors ${errs.join(' ')}`);
  await browser.close();
}
console.log(bad ? `FAIL: ${bad} check(s)` : 'PASS');
process.exit(bad ? 1 : 0);
