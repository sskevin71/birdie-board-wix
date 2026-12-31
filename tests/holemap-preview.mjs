// TEMPORARY, this branch only: the hole map inside the real Wix page, on the private preview, signed out (nothing is saved).
import { chromium } from 'playwright'; import fs from 'node:fs';
const b = await chromium.launch(); fs.mkdirSync('/tmp/pw/shots', { recursive: true });
let p = await b.newPage(); await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(3000); const at = new URL(p.url()); await p.close();
const u = new URL(at); u.pathname = '/cox-classic';
for (const [w, h] of [[390, 844], [844, 390], [768, 1024], [1280, 800]]) { try {
  const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000 }); p = await x.newPage(); p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 160)));
  await p.goto(u.href, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(9000); await p.getByRole('button', { name: 'Deny' }).click({ timeout: 5000 }).catch(() => console.log('no banner')); await p.waitForTimeout(800); let f = null; for (const q of p.frames()) if (await q.$('#gmenu').catch(() => null)) f = q;
  if (!f) { console.log('NOFRAME', w, p.url().slice(0, 60), p.frames().length); continue; }
  const box = () => p.evaluate(() => [...document.querySelectorAll('iframe')].map(i => { const r = i.getBoundingClientRect(); let n = [], e = i; while ((e = e.parentElement) && n.length < 12) { const c = getComputedStyle(e); if (c.transform !== 'none' || c.position === 'fixed' || c.contain !== 'none' || c.filter !== 'none' || c.willChange !== 'auto') n.push(e.tagName + '.' + String(e.className).slice(0, 40) + ':' + [c.transform, c.position, c.contain, c.willChange].join('|')); } return [r.left, r.top, r.width, r.height].map(Math.round).join() + ' ' + getComputedStyle(i).position + ' ' + n.join(' '); }).concat('marked ' + document.querySelectorAll('[class*="holemap"]').length, 'scroll ' + scrollY));
  console.log('BEFORE', w, JSON.stringify(await box()));
  await f.evaluate(() => { document.getElementById('main').insertAdjacentHTML('beforeend', '<button data-holemap="diamondhead-cardinal" data-tee="White">t</button>'); document.querySelector('#main [data-holemap]').click(); });
  await p.waitForTimeout(4000); console.log('OPEN', w, JSON.stringify(await box()), await f.evaluate(() => [innerWidth, innerHeight, !!document.querySelector('#hmBox iframe'), (document.querySelector('#hmBox') || {}).style?.height].join()));
  const g = p.frames().find(q => q.name().startsWith('aerial:')); if (g) { await g.click('#begin').catch(e => console.log('begin', e.message.slice(0, 200))); await p.waitForTimeout(3500); console.log('MAP', w, await g.evaluate(() => [innerWidth, innerHeight, document.getElementById('ttl').textContent, document.getElementById('pic').naturalWidth, document.getElementById('wait').textContent].join())); }
  await p.screenshot({ path: `/tmp/pw/shots/pv-${w}-open.jpg`, type: 'jpeg', quality: 60 });
  if (g) { await g.click('#shut').catch(e => console.log('shut', e.message.slice(0, 200))); await p.waitForTimeout(1500); console.log('AFTER', w, JSON.stringify(await box())); await p.screenshot({ path: `/tmp/pw/shots/pv-${w}-closed.jpg`, type: 'jpeg', quality: 50 }); }
  await x.close(); } catch (e) { console.log('ERR', w, e.message.slice(0, 300)); } }
await b.close();
