// Lists each tab's text and the h2 headings straight under the screen, for every event app: node tests/local/pe-h2list.mjs [app ...]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const apps = process.argv.slice(2).length ? process.argv.slice(2) : ['trip', 'groups', 'willett', 'ryder', 'santa', 'mg'].map(a => `src/public/${a}App.js`);
for (const app of apps) {
  const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
  const file = path.join(os.tmpdir(), 'h2-' + path.basename(app) + '.html');
  fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
  const { browser, page } = await open(file, path.join(here, 'pe-mocks.js'), 390);
  await page.waitForTimeout(2500);
  const n = await page.evaluate(() => document.querySelectorAll('[role=tab]').length);
  for (let i = 0; i < n; i++) {
    await page.evaluate(i => document.querySelectorAll('[role=tab]')[i].click(), i); await page.waitForTimeout(700);
    console.log(path.basename(app), await page.evaluate(() => { const t = document.querySelector('[role=tab][aria-selected=true]'); const mn = document.querySelector('[class$="-main"]');
      return JSON.stringify(t.textContent.trim()) + ' -> ' + [...mn.querySelectorAll(':scope>h2')].map(h => JSON.stringify(h.textContent.trim()) + ' ' + h.offsetHeight + (h.querySelector('button,a,input,select') ? ' CTRL' : '')).join(' | '); }));
  }
  await browser.close();
}
