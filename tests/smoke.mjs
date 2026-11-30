// Birdie Board Solutions site check, run by GitHub Actions (no laptop, no browser in the agent).
// Usage: node tests/smoke.mjs <base-url>
//   <base-url> is https://www.birdieboardsolutions.com or a Wix preview link (wix.to/... is followed).
// For every page: loads at phone (390) and desktop (1280) width, waits for its app embed to show
// real content, and records page errors. Writes smoke-report.md and screenshots/; exits 1 on any failure.
import { chromium } from 'playwright';
import fs from 'node:fs';

const PAGES = [
  // path, text the page's app must show when signed out (any one of them)
  ['/', ['Individuals', 'Sign Up Free']],
  ['/members', ['Member Log In', 'Member Portal']],
  ['/dashboard', ['My Event Center']],
  ['/board', ['MGA Board', 'Board only']],
  ['/scorecards', []],
  ['/cox-classic', []],
  ['/willett-2man', []],
  ['/le-triomphe-club', []],
  ['/faq', []],
];
const WIDTHS = [390, 1280];
const STUCK = /^\s*Loading…?\s*$/;

const input = process.argv[2] || 'https://www.birdieboardsolutions.com';
fs.mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch();

// Follow a preview short link to find the site origin and the preview query string.
let origin, query = '';
{
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(input, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const u = new URL(p.url());
  origin = u.origin; query = u.search;
  await ctx.close();
}

const rows = [];
let failed = 0;
for (const [path, markers] of PAGES) {
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
    const url = origin + path + query;
    let status = 'ok', note = '';
    try {
      const resp = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      if (!resp || resp.status() >= 400) throw new Error('HTTP ' + (resp && resp.status()));
      // Find app text inside any embed frame (wait up to 25 s for it to stop saying "Loading…").
      let text = '', deadline = Date.now() + 25000;
      while (Date.now() < deadline) {
        text = '';
        for (const f of page.frames()) {
          if (f === page.mainFrame()) continue;
          try { text += '\n' + (await f.evaluate(() => document.body ? document.body.innerText : '')); } catch {}
        }
        const ready = markers.length ? markers.some(m => text.includes(m)) : text.replace(/\s+/g, ' ').trim().length > 40 && !STUCK.test(text);
        if (ready) break;
        await page.waitForTimeout(1500);
      }
      const mainText = await page.evaluate(() => document.body.innerText);
      const all = text + '\n' + mainText;
      if (markers.length && !markers.some(m => all.includes(m))) { status = 'FAIL'; note = 'expected text not shown: ' + markers.join(' / '); }
      else if (!markers.length && /Loading…/.test(text) && text.replace(/Loading…|\s/g, '').length < 40) { status = 'FAIL'; note = 'app stuck on Loading…'; }
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      if (wide && width < 500) note += (note ? '; ' : '') + 'sideways scroll at phone width';
    } catch (e) { status = 'FAIL'; note = String(e.message || e).slice(0, 200); }
    const own = errors.filter(e => !/usercentrics|google|facebook|analytics|thunderbolt|wix-?bi/i.test(e));
    if (own.length && status === 'ok') { status = 'WARN'; note += (note ? '; ' : '') + 'page errors: ' + own.slice(0, 3).join(' | '); }
    const shot = `screenshots/${(path.replace(/\W+/g, '_') || 'home')}_${width}.png`;
    try { await page.screenshot({ path: shot }); } catch {}
    if (status === 'FAIL') failed++;
    rows.push(`| ${path} | ${width} | ${status} | ${note.replace(/\|/g, '/')} |`);
    console.log(status, path, width, note);
    await ctx.close();
  }
}
await browser.close();

const report = [`# Site check — ${new Date().toISOString()}`, '', `Base: ${origin}${query ? ' (preview ' + query + ')' : ''}`, '',
  '| Page | Width | Result | Note |', '|---|---|---|---|', ...rows, '', failed ? `**${failed} failed**` : '**All passed**'].join('\n');
fs.writeFileSync('smoke-report.md', report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n');
process.exit(failed ? 1 : 0);
