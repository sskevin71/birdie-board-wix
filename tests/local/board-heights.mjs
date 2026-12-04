// Prints the height (in screens) of every /board tab and sub-screen with the sample data, at 390 and 1280.
// usage: node tests/local/board-heights.mjs <board.html made by codec.mjs dec> [width]
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
export const SUBS = ["go('clublist')", "go('events', null)", "go('events','ev0')", "go('curres','ev0')", "go('postedEvent','past0')", "go('home').then(()=>qDraft('reminder'))", "go('home').then(()=>proForm())", "go('home').then(()=>chargeForm())",
  "go('field').then(()=>addGuest())", "go('flights').then(()=>suggest())", "go('scores').then(()=>preview())", "go('skins','en0')", "go('skinsReview')", "go('chat','m2')", "go('minutes','')", "go('minutes','min0')",
  "go('club','')", "go('club','pr0')", "go('election').then(()=>elecPreview('voting'))", "go('ownerRoster')", "go('ownerProfile','m0')"];
const out = {};
for (const w of (process.argv[3] ? [+process.argv[3]] : [390, 1280])) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const tabs = await page.evaluate(() => TABS.map(t => t[0]));
  for (const t of [...tabs.map(k => `go('${k}')`), ...SUBS]) {
    await page.evaluate(x => { try { Promise.resolve(eval(x)).catch(() => 0) } catch (e) { } }, t).catch(() => 0);
    await page.waitForTimeout(1300);
    (out[t] = out[t] || {})[w] = await page.evaluate(() => (document.documentElement.scrollHeight / innerHeight).toFixed(2));
    const dn = await page.$('#bb_dlg_no'); if (dn) await dn.click().catch(() => 0);
  }
  await browser.close();
}
for (const t in out) console.log(t.padEnd(52) + Object.entries(out[t]).map(([w, h]) => w + ': ' + h).join('   '));
