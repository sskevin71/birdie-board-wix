// scratch probe, never merged. usage: node tests/local/fmt-dbg.mjs <ec.html> <capture.html>
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), [, , ecHtml] = process.argv;
const mk = (n, extra) => { const f = path.join(os.tmpdir(), 'dbg' + n + '.js'); fs.writeFileSync(f, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + `
;MOCK.groupFormatList=function(){return []};MOCK.groupFormatLookup=function(o,q){return {state:'found',format:{g:'Looked up',n:'Speed Golf',z:[1],b:'own',w:'other',h:'Speed golf is played against the clock.',a:[],p:0,src:'web',link:'https://en.wikipedia.org/wiki/Speed_golf'}}};` + extra); return f; };
for (const v of ['add', 'home']) { const { browser, page } = await open(ecHtml, mk(v, ''), 390); await page.waitForTimeout(3500); if (v === 'add') await page.click('#bbsQk [data-q="add"]'); await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => { const m = {}, st = {}; const ib = Node.prototype.insertBefore, ac = Node.prototype.appendChild; Node.prototype.insertBefore = function (a, b) { if (this.id === 'bbsFind') { const s = new Error().stack.split('\n').slice(2, 4).join(' <- '); st[s] = (st[s] || 0) + 1; } return ib.call(this, a, b); }; Node.prototype.appendChild = function (a) { if (this.id === 'bbsFind') { const s = new Error().stack.split('\n').slice(2, 4).join(' <- '); st[s] = (st[s] || 0) + 1; } return ac.call(this, a); };
    new MutationObserver(l => l.forEach(r => { const k = (r.target.id || r.target.className || r.target.tagName); m[k] = (m[k] || 0) + 1; })).observe(document.body, { childList: true, subtree: true }); await new Promise(r => setTimeout(r, 1000)); return { m, st }; }); console.log('ok   main ' + v + ' ' + JSON.stringify(r)); await browser.close(); }
console.log('PASS'); process.exit(0);
