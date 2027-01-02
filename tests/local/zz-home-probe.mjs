import { open } from './harness.mjs'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), src = fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8');
for (const day of ['2026-12-31T18:00:00Z', '2027-01-02T05:30:00Z', '2027-01-20T18:00:00Z', '2027-02-03T18:00:00Z']) {
  const f = '/tmp/mk.js'; fs.writeFileSync(f, `(function(){var R=Date,o=new R('${day}').getTime()-R.now();function F(){var a=arguments;if(!(this instanceof F))return new R(R.now()+o).toString();return a.length?new R(...a):new R(R.now()+o)}F.prototype=R.prototype;F.now=function(){return R.now()+o};F.parse=R.parse;F.UTC=R.UTC;window.Date=F})();\n` + src.replace(/^var (\w+)/gm, 'var $1'));
  const { browser, page } = await open(process.argv[2], f, 1280); await page.waitForTimeout(900);
  console.log('PROBE', day, JSON.stringify(await page.evaluate(() => { const o = []; const walk = (e, d) => { for (const c of e.children) { const h = c.offsetHeight; if (!h || !c.offsetParent) continue; o.push(d + (c.id || c.className || c.tagName) + ':' + h + ' ' + (d.length > 3 ? (c.textContent || '').slice(0, 40).replace(/\s+/g, ' ') : '')); if (d.length < 5) walk(c, d + '-'); } }; walk(document.body, ''); return [document.documentElement.scrollHeight, ...o]; }))); await browser.close();
}
