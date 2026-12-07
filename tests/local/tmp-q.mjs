import fs from 'fs'; import os from 'os'; import path from 'path';
import { open } from './harness.mjs';
const [app, mocks, w, js] = process.argv.slice(2);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'tq.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const { browser, page } = await open(file, mocks, +w); await page.waitForTimeout(2600);
console.log(await page.evaluate(js)); await browser.close();
