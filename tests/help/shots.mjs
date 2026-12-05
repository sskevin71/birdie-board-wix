// Takes the pictures for the members' Log-in help (Sterling MGA board plan P3 item 13): the live Sterling MGA link,
// signed out, at phone width, with the Log In box. Run by .github/workflows/help-shots.yml on GitHub's servers.
import { chromium } from 'playwright';
import fs from 'fs';
const url = 'https://www.birdieboardsolutions.com/members?club=sterling-mga';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.addInitScript(() => { if (window.top !== window) return; const add = () => { const st = document.createElement('style'); st.textContent = '#usercentrics-cmp-ui{display:none!important}'; (document.head || document.documentElement).appendChild(st); }; if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); });
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
let found = false;
for (let i = 0; i < 60 && !found; i++) {
  for (const f of page.frames()) { try { if (await f.evaluate(() => !!document.getElementById('clPop') && !!document.getElementById('ln'))) { found = true; break; } } catch {} }
  if (!found) await page.waitForTimeout(1000);
}
await page.waitForTimeout(3000);
const out = process.env.GITHUB_WORKSPACE || '.';
fs.mkdirSync(out + '/docs/help', { recursive: true });
await page.screenshot({ path: out + '/docs/help/club-login-390.jpg', type: 'jpeg', quality: 80 });
console.log('found log-in box:', found);
await browser.close();
if (!found) process.exit(1);
