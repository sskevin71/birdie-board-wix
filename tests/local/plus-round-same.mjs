// One rounding for a plus handicap ending in .5: the number "How did I get this handicap?" shows is the number played (Dec 22 2026).
//   node tests/local/plus-round-same.mjs [folder for screenshots]      needs Playwright (harness.mjs), about 1 minute.
// 1. The code: explainer, side games, flight-sheet net and team net in the six event apps, the scorecards app's strokes, a typed "+1.5"
//    in Play a round, and team best ball all round like handicaps.js roundHalfUp, from +10 to 54 by tenths.
// 2. The screens: every event page's explainer with +0.5, +1.5, +2.5, +7.5, +0.4, 0, 0.5, 4.2, 12.5 and the sample players, first load and
//    refresh: Course handicap = You play off (full allowance, no slope), a + sign and never a minus, no sideways scroll.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const { open } = await import(process.env.HARNESS || './harness.mjs');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), OUT = process.argv[2] || '';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'plusround-'));
const dec = a => JSON.parse(fs.readFileSync(path.join(root, 'src/public', a + '.js'), 'utf8').match(/export const \w+ = ("[\s\S]*")(;\s*)$/)[1]);
fs.copyFileSync(path.join(root, 'src/backend/handicaps.js'), path.join(tmp, 'handicaps.mjs'));
const H = await import(path.join(tmp, 'handicaps.mjs')), R = H.roundHalfUp;
const block = (h, at) => { for (let i = h.indexOf('{', at), d = 0, j = i; j < h.length; j++) { if (h[j] === '{') d++; else if (h[j] === '}' && !--d) return h.slice(at, j + 1); } };
const idx = []; for (let i = -100; i <= 540; i++) idx.push(i / 10);
const plus = n => (n < 0 ? '+' + -n : String(n)), APPS = ['mgApp', 'ryderApp', 'groupsApp', 'santaApp', 'tripApp', 'willettApp'];
const same = (f, name) => { const w = idx.filter(x => !Object.is(f(x), R(x))); ok(!w.length, `${name}: rounds like the site's rule (${idx.length} handicaps${w.length ? `, wrong at ${w.slice(0, 6).map(x => `${plus(x)} -> ${plus(f(x))}`).join(', ')}` : ''})`); };
for (const a of APPS) {
  const h = dec(a), at = h.search(/function [\w$]+\(e\)\{let t=e\.players\|\|\[\];if\(e\.scoring==="gross"\)/);
  const side = new Function('return (' + block(h, at) + ')')();
  same(x => side({ players: [{ id: 1, hcp: x }], strokes: 'full', allowance: 100 })[1], a + ' side games');
  let w = 0; for (const x of idx) for (const p of [80, 85, 90, 95]) if (side({ players: [{ id: 1, hcp: x }], strokes: 'full', allowance: p })[1] !== H.roundHalfUp(x * (p / 100))) w++;
  ok(!w, `${a} side games with an 80 to 95% allowance (${w} wrong)`);
  const expr = (re) => { const m = h.match(re); return m && m[1]; };
  const ch = expr(/else\{c\.ch=((?:(?!,c\.chExact).)+),c\.chExact=e;/), net = expr(/net:Number\.isFinite\([a-z]\.gross\)\?[a-z]\.gross-((?:(?!:null,award).)+):null,award/), tm = expr(/[\w$]+=e=>((?:Math\.round\(Number\(e\)\|\|0\))|\(\(x\)=>\{(?:(?!\}\)).)+\}\)\(Number\(e\)\|\|0\))/);
  ok(ch && net && tm, a + ': the three places are found');
  if (ch) same(new Function('e', 'return ' + ch), a + ' explainer, no slope');
  if (net) { const v = net.match(/([a-z])\.hcp/)[1]; same(x => new Function(v, 'return ' + net)({ hcp: x }), a + ' flight sheet net'); }
  if (tm) same(new Function('e', 'return ' + tm), a + ' team net');
}
{ const h = dec('captureApp'), SI = [1, 7, 9, 3, 17, 13, 5, 15, 11, 4, 8, 12, 18, 14, 16, 2, 6, 10]; let at = -1, n = 0;
  while ((at = h.indexOf('function strokes(hcp,i)', at + 1)) >= 0) { n++; const f = new Function('INFO', 'D', 'return (' + block(h, at) + ')')({ si: SI }, { si: SI }); same(x => { let t = 0; for (let i = 0; i < 18; i++) t += f(x, i); return t || 0; }, `scorecards app strokes ${n}`);
    ok(f(-1.5, 12) === -1 && f(-1.5, 4) === -1 && f(-1.5, 14) === 0, `scorecards app strokes ${n}: a +1.5 gives back on 13 and 5`); }
  ok(n === 2, 'scorecards app: both stroke counters found'); }
{ const s = fs.readFileSync(path.join(root, 'src/backend/mga.web.js'), 'utf8'), at = s.indexOf('function _prHcp('), P = new Function('_hcpNum', '_rhu', 'return (' + block(s, at) + ')')(H.hcpNumber, R);
  const t = ['+0.5', '+1.5', '+2.5', '+1.4', '1.5', '12.5', 0, 7], w = [-1, -2, -3, -1, 2, 13, 0, 7]; ok(t.every((x, i) => P(x) === w[i]), `Play a round keeps a typed handicap: ${t.map(x => x + ' -> ' + plus(P(x))).join(', ')}`); }

// ---------- screens ----------
const KEEP = `;if(typeof STORE!=='undefined')window.STORE=STORE;`;
for (const a of APPS) {
  const f = path.join(tmp, a + '.html'), m = path.join(tmp, a + '.m.js');
  fs.writeFileSync(f, dec(a).replace('"__BBS_Q__"', '{}')); fs.writeFileSync(m, fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8') + KEEP);
  const { browser, page, errs } = await open(f, m, 390); await page.waitForTimeout(1500);
  for (const load of ['first load', 'refresh']) {
    if (load === 'refresh') { await page.reload(); await page.waitForTimeout(2500); }
    const opened = await page.evaluate(() => { const b = document.querySelector('[data-bhc-open]'); if (b) b.click(); return !!b; }); await page.waitForTimeout(700);
    ok(opened, `${a} (${load}): "How did I get this handicap?" opens`); if (!opened) continue;
    const read = () => page.evaluate(() => { const t = [...document.querySelectorAll('[data-bhc-tiles] .bhc-tile b')].map(x => x.textContent), s = k => (document.querySelector(`[data-bhc-steps] [data-k="${k}"] .m`) || {}).textContent || '', c = document.querySelector('[data-bhc-key]'); return { t, course: s('course'), allow: s('allow'), minus: /[-−]\d/.test(t.join(' ')), wide: c ? c.scrollWidth > c.clientWidth + 1 : false }; });
    const method = await page.evaluate(() => { const o = [...document.querySelectorAll('#bhc-who option')].find(x => x.value === '__type'); return o ? 1 : 0; }); ok(method, `${a} (${load}): a handicap can be typed`);
    await page.evaluate(() => { const s = document.getElementById('bhc-who'); s.value = '__type'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(200);
    const got = [], wrong = [];
    for (const v of ['+0.5', '+1.5', '+2.5', '+7.5', '+0.4', '0', '0.5', '4.2', '12.5']) {
      await page.evaluate(v => { const i = document.getElementById('bhc-idx'); i.value = v; for (const e of ['input', 'change', 'blur']) i.dispatchEvent(new Event(e, { bubbles: true })); }, v); await page.waitForTimeout(150);
      const r = await read(), want = plus(R(H.hcpNumber(v))), full = !/× (?!100%)[\d.]+%/.test(r.allow), slope = /113/.test(r.course);
      got.push(`${v}: ${r.t[1]}/${r.t[2]}`);
      if (r.minus) wrong.push(v + ' minus sign'); if (r.wide) wrong.push(v + ' sideways');
      if (!slope && r.t[1] !== want) wrong.push(`${v} course handicap ${r.t[1]}, want ${want}`);
      if (full && r.t[1] !== r.t[2]) wrong.push(`${v} shows ${r.t[1]}, plays off ${r.t[2]}`);
      if (OUT && page.screenshot && v === '+1.5' && load === 'first load') { fs.mkdirSync(OUT, { recursive: true }); await page.evaluate(() => document.querySelector('[data-bhc-math]')?.scrollIntoView({ block: 'center' })); await page.screenshot({ path: path.join(OUT, `plusround-${a}.png`) }); }
    }
    ok(!wrong.length, `${a} (${load}): the number shown is the number played (${got.join(', ')})${wrong.length ? ' WRONG: ' + wrong.join('; ') : ''}`);
  }
  ok(!errs.length, `${a}: no page errors ${errs.slice(0, 2).join(' | ')}`);
  await browser.close();
}
console.log(bad ? `FAIL (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
