// Laptop check (Kevin, Dec 6 2026: "I got a tablet view on my laptop screen, it's all small"). For each page and each
// common laptop window width: which Wix layout the page shows (the app embed's width), how wide the app's content is,
// and a screenshot. usage: node laptop-check.mjs <site url> [pages comma list]
const { chromium } = require('playwright');
const fs = require('fs');
const base = (process.argv[2] || 'https://www.birdieboardsolutions.com').replace(/\/$/, '');
const pages = (process.argv[3] || '/dashboard,/members,/board,/scorecards,/golf-trip,/santas-revenge,/cox-classic').split(',');
const widths = [900, 1000, 1024, 1100, 1280, 1366, 1440, 1536, 1920];
fs.mkdirSync('shots', { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const out = [];
  for (const p of pages) for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: Math.round(w * 0.56) } });
    const page = await ctx.newPage();
    try {
      await page.goto(base + p, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(9000);
      const r = await page.evaluate(() => {
        const ifr = [...document.querySelectorAll('iframe')].map(f => ({ f, b: f.getBoundingClientRect() })).filter(x => x.b.height > 300).sort((a, b) => b.b.width * b.b.height - a.b.width * a.b.height)[0];
        return { vw: innerWidth, embedW: ifr ? Math.round(ifr.b.width) : 0, embedX: ifr ? Math.round(ifr.b.left) : 0, embedH: ifr ? Math.round(ifr.b.height) : 0 };
      });
      let inner = null;
      for (const fr of page.frames()) {
        try { const x = await fr.evaluate(() => { const m = document.querySelector('main') || document.getElementById('app'); if (!m || !document.body || document.body.innerText.length < 50) return null; const b = m.getBoundingClientRect(); return { appW: Math.round(b.width), font: getComputedStyle(document.body).fontSize, doc: innerWidth }; }); if (x && (!inner || x.appW > inner.appW)) inner = x; } catch (e) {}
      }
      const line = `${p} @${w}: embed ${r.embedW}px wide at x=${r.embedX} (h ${r.embedH})` + (inner ? `, app content ${inner.appW}px of ${inner.doc}px, body font ${inner.font}` : ', app not read');
      console.log('LAPTOP', line); out.push(line);
      if ([1024, 1280, 1366, 1536].includes(w)) await page.screenshot({ path: `shots/${p.replace(/\W+/g, '_')}-${w}.png` });
    } catch (e) { console.log('LAPTOP', p, w, 'error', String(e.message).slice(0, 120)); }
    await ctx.close();
  }
  fs.writeFileSync('laptop-report.txt', out.join('\n'));
  await browser.close();
})();
