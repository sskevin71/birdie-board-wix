// B121 helper: run the site check's phone / accessibility probe (A11Y_PROBE in tests/smoke.mjs) on a local app with sample data.
//   node tests/local/a11y-probe.mjs <src/public/xApp.js> <tests/local/mocks.js> [width] [selector to click]...
// Prints small text (<16 px), small taps (<44 px), no name, low contrast on the first screen and after each click.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const [app, mocks, w = '390', ...clicks] = process.argv.slice(2);
const src = fs.readFileSync(path.join(here, '../smoke.mjs'), 'utf8');
const probe = '(' + src.match(/const A11Y_PROBE = (\(\) => \{[\s\S]*?\n\});/)[1] + ')()';
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'a11y-' + path.basename(app) + '.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const { browser, page } = await open(file, mocks, +w); await page.waitForTimeout(2600);
const show = async (name) => { const r = await page.evaluate(probe); const u = (a) => [...new Set(a)];
  console.log(`== ${name}: small ${r.small.length} · taps ${r.taps.length} · no name ${r.names.length} · contrast ${r.contrast.length}`);
  for (const k of ['small', 'taps', 'names', 'contrast']) if (r[k].length) console.log('  ' + k + ': ' + u(r[k]).slice(0, 14).join(' | ')); };
await show('first screen');
for (const c of clicks) { try { await page.click(c, { timeout: 4000 }); await page.waitForTimeout(1200); await show(c); } catch (e) { console.log('== could not click ' + c); } }
await browser.close();
