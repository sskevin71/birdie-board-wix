// Ryder Cup best ball at full handicap (Kevin, Dec 22 2026: "Best ball").   node tests/local/ryder-bestball-full.mjs [folder for screenshots]
// Needs Playwright (harness.mjs), about 1 minute. Sample data, all made up.
// 1. The math, both Ryder Cups' starting rules: best ball gives each player half his own a nine (.5 away from zero, a plus gives back);
//    "off the low" in Setup still plays off the low player; shamble, alternate shot and scramble give what they gave before.
// 2. The screens, first load and refresh: Pairings, Scorecard, Setup and "How did I get this handicap?" with a +1, +1.5, +2, +3 and +7 in the field.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const { open } = await import(process.env.HARNESS || './harness.mjs');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), OUT = process.argv[2] || '';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rydbb-'));
const html = JSON.parse(fs.readFileSync(path.join(root, 'src/public/ryderApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*")(;\s*)$/)[1]).replace('"__BBS_Q__"', '{}');
const file = path.join(tmp, 'r.html'); fs.writeFileSync(file, html);
const away = x => Math.sign(x) * Math.round(Math.abs(x) + 1e-9) || 0, plus = n => (n < 0 ? '+' + -n : String(n));
const own = (h, p = 100) => away(Math.round(h * p / 10) / 10 / 2);
// ---------- the code ----------
const fn = name => { const at = html.search(name); for (let i = html.indexOf('){', at) + 1, d = 0, j = i; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && !--d) return html.slice(at, j + 1); } };
const each = fn(/function [\w$]+\(e,t,n\)\{let o=n\.map\(Number\);if\(o\.length<2/), eachName = each.match(/function ([\w$]+)/)[1];
const strokes = fn(/function [\w$]+\(e,t,n,o,a\)\{let s=[\w$]+\(e,t,n\),r=/), half = (html.match(/\{\$\{s\.team<0\?"\+"\+([\w$]+)\(/) || strokes.match(/"\+"\+([\w$]+)\(/))[1];
const S = new Function('hcpT', half, `${each};return (${strokes})`)(plus, String);
const RULES = { bill: { scrA: 35, scrB: 15, sham: 70, altA: 50, altB: 50, bb: 100, bbStrokes: 'full' }, sterling: { scrA: 25, scrB: 25, sham: 75, altA: 30, altB: 20, bb: 100, bbStrokes: 'full' } };
const HC = [-7, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 3, 4.2, 9, 12.4, 18, 25]; let n = 0, w = [], lw = [], ow = [], tw = [];
for (const [cfg, r] of Object.entries(RULES)) for (const a of HC) for (const b of HC) for (const c of [-2, 0, 7]) for (const d of [-1, 5, 20]) {
  n++; const f = S('bestball', r, [a, b], [c, d], ['A', 'B']), g = [...f.each.A, ...f.each.B], e = [a, b, c, d].map(x => own(x)); if (String(g) !== String(e) || g.some(x => Object.is(x, -0))) w.push(`${[a, b, c, d]} -> ${g}, want ${e}`);
  if (g.some(x => x < 0) !== /gives that many back/.test(f.text) || /[-\u2212]\d/.test(f.text)) tw.push(f.text);
  const off = (k, p) => { const v = [a, b, c, d].map(x => Math.round(x * p / 10) / 10), lo = Math.min(...v); return v.map(x => Math.round((x - lo) / 2)); };
  const l = S('bestball', { ...r, bbStrokes: 'low' }, [a, b], [c, d], ['A', 'B']); if (String([...l.each.A, ...l.each.B]) !== String(off('bb', 100))) lw.push([a, b, c, d]);
  const s = S('shamble', r, [a, b], [c, d], ['A', 'B']); if (String([...s.each.A, ...s.each.B]) !== String(off('sham', r.sham)) || !/off the low man/.test(s.text)) ow.push('shamble');
  for (const k of ['scramble', 'altshot']) { const x = S(k, r, [a, b], [c, d], ['A', 'B']), y = S(k, { ...r, bbStrokes: 'low' }, [a, b], [c, d], ['A', 'B']); if (x.each || x.text !== y.text) ow.push(k); }
}
ok(!w.length, `best ball: half of each player's own on a nine (${n} matches${w.length ? '; ' + w.slice(0, 3).join('; ') : ''})`);
ok(!tw.length, 'best ball: the line says a plus gives strokes back, never a minus ' + tw.slice(0, 2).join(' | '));
ok(!lw.length, 'best ball set to "off the low": as before'); ok(!ow.length, 'shamble, alternate shot and scramble: as before ' + [...new Set(ow)].join());
// ---------- the screens ----------
const HCPS = [-2, 3, 0, -1, -7, 12, -3, 20, -1.5, 9, 6, 15, 4.2, 10, 18, 1], TEAM = i => (i % 4 < 2 ? 'A' : 'B');
const LAST = ['Plustwo', 'Three', 'Scratch', 'Plusone', 'Plusseven', 'Twelve', 'Plusthree', 'Twenty', 'Plushalf', 'Nine', 'Six', 'Fifteen', 'Four', 'Ten', 'Eighteen', 'One'];
const players = HCPS.map((h, i) => ({ id: 'p' + i, first: 'T' + i, last: LAST[i], hcp: h, addedAt: '2027-09-01T12:00:00Z' }));
const pair = [0, 1, 2, 3].map(k => ({ n: k + 1, A: ['p' + 4 * k, 'p' + (4 * k + 1)], B: ['p' + (4 * k + 2), 'p' + (4 * k + 3)] }));
const picks = players.slice(4).map((p, i) => ({ n: i + 1, team: TEAM(i + 4), pid: p.id }));
const KEEP = `;if(window.__kept)Object.assign(STORE,window.__kept);window.STORE=STORE;`;
for (const [cfg, id, bbNines] of [['sterling', 'sterling-mga-ryder-cup-2027', { 2: ['Front', 'Back'] }], ['bill', 'bill-henry-ryder-cup-2027', { 2: ['Back'] }]]) {
  const doc = { config: cfg, settings: {}, players, captains: { A: { captain: 'p0', co: 'p1' }, B: { captain: 'p2', co: 'p3' } }, toss: { winner: 'B', choice: 'defer', at: '2027-09-02T18:00:00Z' }, picks, pairings: { 1: pair, 2: pair }, scores: {}, pay: {} };
  const m = path.join(tmp, cfg + '.js'); fs.writeFileSync(m, fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8') + `\nSTORE['bbsEvents/${id}']=${JSON.stringify(doc)};` + KEEP);
  const { browser, page, errs } = await open(file, m, 390); await page.waitForTimeout(1500);
  const shot = async (name, sel) => { if (!OUT || !page.screenshot) return; fs.mkdirSync(OUT, { recursive: true }); if (sel) await page.evaluate(s => { const e = [...document.querySelectorAll('p,label,h3')].find(x => x.textContent.includes(s)); e && e.scrollIntoView({ block: 'center' }); }, sel); await page.waitForTimeout(200); await page.screenshot({ path: path.join(OUT, `ryderbb-${cfg}-${name}.png`) }); };
  const tab = t => page.evaluate(t => { const b = [...document.querySelectorAll('.rc [role=tab]')].find(x => x.textContent.trim().includes(t)); if (b) b.click(); return !!b; }, t);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  for (const load of ['first load', 'refresh']) {
    const L = `${cfg} (${load})`;
    if (load === 'refresh') { await page.reload(); await page.waitForTimeout(2500); }
    await page.evaluate(c => window.__bbsOpen.ryder(c), cfg); await page.waitForTimeout(900);
    ok(await tab('Pairings'), L + ': Pairings opens'); await page.waitForTimeout(400);
    for (const r of [1, 2]) {
      await page.evaluate(r => { const b = [...document.querySelectorAll('.rc button')].find(x => new RegExp('^Round ' + r + '\\b').test(x.textContent.trim())); b && b.click(); }, r); await page.waitForTimeout(400);
      const lines = await page.evaluate(() => [...document.querySelectorAll('.rc p.mut')].map(p => p.textContent).filter(t => /^(Front|Back) \(/.test(t)));
      const wrong = []; let bb = 0;
      for (const [i, t] of lines.entries()) { const nine = t.split(' ')[0], isBB = /best ball\)/.test(t), k = Math.floor(i / 2); if (isBB !== !!(bbNines[r] || []).includes(nine)) wrong.push('format ' + t);
        if (!isBB) { if (/full handicap/.test(t)) wrong.push(t); continue; } bb++; const o = HCPS.slice(4 * k, 4 * k + 4).map(x => plus(own(x))), got = [...t.matchAll(/: ([+\d]+) \/ ([+\d]+)/g)].flatMap(x => [x[1], x[2]]); if (!/full handicap/.test(t) || String(got) !== String(o)) wrong.push(`match ${k + 1}: ${t}, want ${o}`); }
      ok(lines.length === 8 && bb === 4 * (bbNines[r] || []).length && !wrong.length, `${L}: Round ${r} pairings, ${bb} best ball lines at full handicap, ${lines.length - bb} others as before ${wrong.slice(0, 2).join(' | ')}`);
    }
    if (load === 'first load') { await page.evaluate(() => { const c = [...document.querySelectorAll('.rc p.mut')].find(p => /full handicap/.test(p.textContent)); for (let e = c; e && !e.classList.contains('rc-main'); e = e.parentElement) { const b = [...e.children].find(x => x.getAttribute('aria-expanded') === 'false') || e.querySelector(':scope > * [aria-expanded="false"]'); if (b) { b.click(); break; } } }); await page.waitForTimeout(300); await shot('pairings', 'full handicap'); }
    ok(!(await wide()), L + ': Pairings fits the phone');
    ok(await tab('Scorecard'), L + ': Scorecard opens'); await page.waitForTimeout(400);
    await page.evaluate(() => { const s = [...document.querySelectorAll('.rc select')].find(x => [...x.options].some(o => /Round 2/.test(o.textContent))); if (s) { s.value = [...s.options].find(o => /Round 2/.test(o.textContent)).value; s.dispatchEvent(new Event('change', { bubbles: true })); } else { const b = [...document.querySelectorAll('.rc button')].find(x => /^Round 2\b/.test(x.textContent.trim())); b && b.click(); } }); await page.waitForTimeout(400);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.rc [role=tab]')].find(x => x.textContent.trim() === 'Back 9'); b && b.click(); }); await page.waitForTimeout(400);
    const card = await page.evaluate(() => ([...document.querySelectorAll('.rc p.mut')].map(p => p.textContent).find(t => /score after strokes/.test(t)) || '')); const o = HCPS.slice(0, 4).map(x => plus(own(x)));
    ok(card.includes(`full handicap — `) && card.includes(`: ${o[0]} / ${o[1]} · `) && card.includes(`: ${o[2]} / ${o[3]}`), `${L}: the Round 2 back nine card says ${card.slice(card.indexOf('Strokes'))}`);
    if (load === 'first load') { await page.evaluate(() => [...document.querySelectorAll('.rc p.mut')].find(p => /score after strokes/.test(p.textContent))?.click()); await page.waitForTimeout(200); await shot('card', 'score after strokes'); } ok(!(await wide()), L + ': Scorecard fits the phone');
    await tab('Setup'); await page.waitForTimeout(400);
    const set = await page.evaluate(() => { const s = document.getElementById('rc-set-bbStrokes'), b = document.getElementById('rc-set-bb'); return s && b ? [s.value, s.options.length, b.value] : null; });
    ok(String(set) === 'full,2,100', `${L}: Setup starts best ball at full handicap, 100% (${set})`); if (load === 'first load') { for (let k = 1; k < 9; k++) { if (await page.evaluate(() => { const e = document.getElementById('rc-set-bbStrokes'); return !!e && e.getClientRects().length > 0; })) break; await page.evaluate(k => [...document.querySelectorAll('.rc button')].find(b => b.textContent.trim() === String(k))?.click(), k); await page.waitForTimeout(150); } await shot('setup', 'Best ball · strokes'); }
    const h = await page.evaluate(() => { const b = document.querySelector('[data-bhc-open]'); b && b.click(); return !!b; }); await page.waitForTimeout(700);
    const ex = await page.evaluate(() => { const c = document.querySelector('[data-bhc-team="ryder"]'); return c ? c.textContent : ''; });
    ok(h && /Best ball is full handicap/.test(ex) && /Example, best ball: Strokes on this nine, full handicap/.test(ex), `${L}: the handicap page explains it (${ex.slice(ex.indexOf('Example')).slice(0, 150)})`); if (load === 'first load') await shot('explain', 'Best ball is full handicap');
    await page.evaluate(() => document.querySelector('[data-bhc-close]')?.click());
  }
  ok(!errs.length, `${cfg}: no page errors ${errs.slice(0, 2).join(' | ')}`); await browser.close();
}
console.log(bad ? `FAIL (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
