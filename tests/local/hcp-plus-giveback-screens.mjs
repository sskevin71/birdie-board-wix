// Plus players give strokes back: what the screens show (Kevin, Dec 21 2026). Needs Playwright (harness.mjs), about 1 minute.
//   node tests/local/hcp-plus-giveback-screens.mjs [folder for screenshots] [mg|day|trip|round]
// Member-Guest at full handicap with a +1, +2, +3, +7, scratch and ordinary players (hole boxes, points, net skins, board cards, pairings,
// "How did I get this handicap?"), first load and refresh; the same field off the low player; Game Day and Golf Trip individual
// stroke play with a +2 and a +7; Play a round (scorecards app) with a +2 on a course without tees. Sample data, all made up.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const { open } = await import(process.env.HARNESS || './harness.mjs');
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = process.argv[2] || '', only = process.argv[3] || process.env.ONLY || '';
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + msg); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'giveback-'));
const app = n => { const h = JSON.parse(fs.readFileSync(path.join(here, '../../src/public', n + '.js'), 'utf8').match(/export const \w+ = ("[\s\S]*")(;\s*)$/)[1]).replace('"__BBS_Q__"', '{}'); const f = path.join(tmp, n + '.html'); fs.writeFileSync(f, h); return f; };
// The sample store, readable from the page and kept through a refresh.
const KEEP = `;if(typeof STORE!=='undefined'){if(window.__kept)Object.assign(STORE,window.__kept.d);window.STORE=STORE}`;
// Refresh the page with what is stored, as the server would. Kept here, outside the browser: its session storage can lose the last writes on a refresh.
let keptN = 0;
async function refresh(page) {
  if (page.addInitScript) { const d = await page.evaluate(() => JSON.stringify(window.STORE || {}));
    await page.addInitScript(`if(!window.__kept||window.__kept.n<${++keptN}){window.__kept={n:${keptN},d:${d}};if(window.STORE)Object.assign(window.STORE,window.__kept.d)}`); }
  await page.reload();
}try{var kept=sessionStorage.getItem('__store');if(kept)Object.assign(STORE,JSON.parse(kept));['storeSet','storeMerge','storeDelete'].forEach(function(k){var f=MOCK[k];if(f)MOCK[k]=function(){var r=f.apply(null,arguments);sessionStorage.setItem('__store',JSON.stringify(STORE));return r}})}catch(e){}if(typeof STORE!=='undefined')window.STORE=STORE;`;
const mocks = (base, extra) => { const f = path.join(tmp, 'm' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, fs.readFileSync(path.join(here, base), 'utf8') + '\n' + extra + KEEP); return f; };
const shot = async (page, name, sel) => { if (OUT && page.screenshot) { fs.mkdirSync(OUT, { recursive: true }); if (sel) await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await page.screenshot({ path: path.join(OUT, name + '.png') }); } };
const FRONT = [1, 7, 9, 3, 17, 13, 5, 15, 11], BACK = [4, 8, 12, 18, 14, 16, 2, 6, 10], SI = [...FRONT, ...BACK];
const PARS = [4, 4, 5, 4, 3, 4, 4, 3, 5, 4, 5, 4, 3, 4, 3, 4, 5, 4];
const away = x => Math.sign(x) * Math.round(Math.abs(x) + 1e-9) || 0;
const on9 = (n, si) => { const o = si.map((s, i) => i).sort((a, b) => si[a] - si[b]), r = Array(9).fill(0); for (let k = 0; k < Math.abs(n); k++) n > 0 ? r[o[k % 9]]++ : r[o[8 - (k % 9)]]--; return r; };
const on18 = n => SI.map(s => (n >= 0 ? Math.floor(n / 18) + (s <= n % 18 ? 1 : 0) : -(Math.floor(-n / 18) + (s > 18 - (-n % 18) ? 1 : 0))) || 0);
const plus = n => (n < 0 ? '+' + -n : String(n));
const tab = (page, t) => page.evaluate(t => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.includes(t)); if (b) b.click(); return !!b; }, t);
const noMinus = page => page.evaluate(() => { const b = document.body.cloneNode(true); b.querySelectorAll('script,style').forEach(x => x.remove()); return (b.textContent.match(/(handicap|hcp|plays(?: to)?|strokes:?|index)\s*[-−]\d+/gi) || []).slice(0, 5); });

// ---------- Member-Guest ----------
if (!only || only.includes('mg')) {
  const P = (first, last, hcp) => ({ first, last, hcp });
  const teams = [
    { id: 't1', member: P('Al', 'Plustwo', -2), guest: P('Bo', 'Three', 3) },
    { id: 't2', member: P('Cy', 'Scratch', 0), guest: P('Di', 'Plusone', -1) },
    { id: 't3', member: P('Ed', 'Plusseven', -7), guest: P('Flo', 'Twelve', 12) },
    { id: 't4', member: P('Gus', 'Plusthree', -3), guest: P('Hal', 'Twenty', 20) },
  ].map((t, i) => ({ ...t, signedUpAt: '2027-09-0' + (i + 1) + 'T15:00:00Z' }));
  const file = app('mgApp');
  for (const mode of ['full', 'low']) {
    const doc = { id: 'sterling-member-guest-2027', settings: { strokes: mode, skins: 'on', skinsKind: 'net', skinsBuy: 100 }, teams, skinsIn: Object.fromEntries(teams.map(t => [t.id, { method: 'cash' }])), moves: {}, practice: {}, scores: {}, flightWin: {}, horse: { nets: {}, chips: {} }, pay: {}, posted: null, status: 'signup' };
    // every match of the round robin: everybody pars every hole
    const holes = {}; for (const a of teams) for (const b of teams) if (a.id < b.id) for (const n of [0, 9]) holes[a.id + b.id + n] = 1;
    const seed = `STORE['bbsEvents/sterling-member-guest-2027']=${JSON.stringify(doc)};`;
    const { browser, page, errs } = await open(file, mocks('pe-mocks.js', seed), 390);
    await page.waitForTimeout(1500);
    for (const load of ['first load', 'refresh']) {
      if (load === 'refresh') { if (mode === 'low') break; await refresh(page); await page.waitForTimeout(3500); }
      const L = `Member-Guest ${mode} (${load})`;
      ok(await tab(page, 'Scorecard'), L + ': Scorecard opens'); await page.waitForTimeout(500);
      const rounds = await page.evaluate(() => { const c = [...document.querySelectorAll('.mg-main button')].filter(b => /^(Round|Match)?\s*\d+$/.test(b.textContent.trim())); return c.length; });
      let n = 0, wrong = [], lines = [], seen = [];
      for (let r = 0; r < Math.max(1, rounds); r++) {
        await page.evaluate(r => { const c = [...document.querySelectorAll('.mg-main button')].filter(b => /^(Round|Match)?\s*\d+$/.test(b.textContent.trim())); if (c[r]) c[r].click(); }, r); await page.waitForTimeout(150);
        const sm = []; sm.par = {}; seen.push(sm);
        const keys = await page.evaluate(() => [...(document.getElementById('mg-mk') || { options: [] }).options].map(o => o.value));
        for (const k of keys) {
          await page.evaluate(k => { const s = document.getElementById('mg-mk'); s.value = k; s.dispatchEvent(new Event('change')); }, k); await page.waitForTimeout(120);
          // par on every hole for all four
          await page.evaluate(() => { document.querySelectorAll('.mg-holes tbody tr').forEach(tr => { const par = tr.querySelector('th .sub').textContent.replace(/\D/g, ''); tr.querySelectorAll('input').forEach(i => { i.value = par; i.dispatchEvent(new Event('input')); }); }); });
          const s = await page.evaluate(() => ({ info: [...document.querySelectorAll('.mg-card p.mut')].map(p => p.textContent).find(t => /strokes:/.test(t)), res: document.querySelector('.mg-card .mg-res').textContent, help: !!document.querySelector('[data-giveback]'), side: document.documentElement.scrollWidth > innerWidth + 1,
            rows: [...document.querySelectorAll('.mg-holes tbody tr')].map(tr => ({ h: +tr.querySelector('th span').textContent, par: +tr.querySelector('th .sub').textContent.replace(/\D/g, ''), c: [...tr.querySelectorAll('td')].slice(0, 4).map(td => td.className), al: [...tr.querySelectorAll('input')].map(i => i.getAttribute('aria-label')), win: tr.querySelector('td.w').textContent })) }));
          const who = s.info.split('strokes: ')[1].split(' · ').map(x => x.match(/^(\S+) (\+?-?\d+)$/)); const all = teams.flatMap(t => [t.member, t.guest]);
          const four = who.map(w => all.find(p => p.last === w[1])), base = mode === 'full' ? 0 : Math.min(...four.map(p => p.hcp));
          const st = four.map(p => away((p.hcp - base) / 2)), si = s.rows[0].h === 1 ? FRONT : BACK, d = st.map(x => on9(x, si));
          if (who.map(w => w[2]).join() !== st.map(plus).join()) wrong.push(k + ' strokes ' + who.map(w => w[2]) + ' want ' + st.map(plus));
          for (const j of [0, 2]) sm.push([teams.find(t => t.member === four[j]), si, s.rows[0].h - 1]); s.rows.forEach(row => { sm.par[row.h] = row.par; });
          s.rows.forEach((row, i) => { const w = d.map(x => (x[i] < 0 ? 'dot back' : x[i] ? 'dot' : '')); if (row.c.join() !== w.join()) wrong.push(k + ' hole ' + row.h + ' boxes ' + row.c + ' want ' + w);
            row.al.forEach((a, j) => { if (/gives a stroke back/.test(a) !== d[j][i] < 0) wrong.push(k + ' label ' + a); });
            const net = d.map(x => row.par - x[i]), A = Math.min(net[0], net[1]), B = Math.min(net[2], net[3]);
            const w2 = A < B ? four[0] : B < A ? four[2] : null, t = w2 ? teams.find(t => t.member === w2) : null; if (w2 ? !row.win.includes(t.member.last) && !row.win.includes(t.guest.last) : row.win !== '½') wrong.push(k + ' hole ' + row.h + ' won by "' + row.win + '" want ' + (w2 ? w2.last : 'halved')); });
          let a = 0, b = 0; s.rows.forEach((row, i) => { const net = d.map(x => row.par - x[i]), A = Math.min(net[0], net[1]), B = Math.min(net[2], net[3]); A < B ? a++ : B < A ? b++ : ((a += 0.5), (b += 0.5)); }); a > b ? a++ : b > a ? b++ : ((a += 0.5), (b += 0.5));
          const pts = s.res.match(/([\d.]*½?) – ([\d.]*½?)/), v = x => (x.endsWith('½') ? Number(x.slice(0, -1) || 0) + 0.5 : Number(x)); if (!pts || v(pts[1]) !== a || v(pts[2]) !== b) wrong.push(k + ' points ' + s.res + ' want ' + a + ' – ' + b);
          if (s.help !== st.some(x => x < 0)) wrong.push(k + ' help line'); if (s.side) wrong.push(k + ' sideways');
          lines.push(s.info.split('strokes: ')[1]); n++;
          if (mode === 'full' && load === 'first load' && st.some(x => x < 0) && n === 1) await shot(page, 'member-guest-scorecard', '.mg-holes');
          await page.evaluate(() => { const b = [...document.querySelectorAll('.mg-main button')].find(b => /^Save (the )?(card|score|match)/i.test(b.textContent.trim())); if (b) b.click(); }); await page.waitForTimeout(250);
        }
      }
      ok(n >= 6, L + ': ' + n + ' matches checked'); ok(!wrong.length, L + ': strokes, boxes, hole winners and points ' + (wrong.slice(0, 4).join(' | ') || 'all right'));
      console.log('     ' + lines.slice(0, 3).join(' / '));
      const saved = await page.evaluate(() => Object.keys((STORE['bbsEvents/sterling-member-guest-2027'] || {}).scores || {}).length); ok(saved >= 6, L + ': ' + saved + ' cards saved');
      await tab(page, 'Board'); await page.waitForTimeout(700);
      const bd = await page.evaluate(() => { document.querySelectorAll('.lb-row').forEach(b => b.click()); return 1; }); void bd; await page.waitForTimeout(500);
      const cards = await page.evaluate(() => { const o = []; document.querySelectorAll('.lb-row').forEach(b => { if (b.getAttribute('aria-expanded') !== 'true') b.click(); const p = document.querySelector('.lb-panel'); if (p) o.push(p.textContent); }); return o; });
      const back = cards.filter(c => c.includes('○')).length; ok(mode === 'full' ? back > 0 && cards.every(c => c.includes('○') === c.includes('○ gives one back')) : back === 0, L + ': board cards show ○ on give-back holes (' + back + ' of ' + cards.length + ')');
      ok(cards.every(c => !/strokes: [^·]*-\d/.test(c)) && (mode !== 'full' || cards.some(c => /Plustwo \+1/.test(c))), L + ': board cards say +1, never -1');
      if (load === 'first load' && mode === 'full') await shot(page, 'member-guest-board', '.lb-panel');
      // net skins: always each player's own strokes. Best net ball per team per hole; a team skin needs one lowest team.
      await tab(page, 'Results'); await page.waitForTimeout(700);
      const won = await page.evaluate(() => [...(document.querySelector('[data-skins]') || { querySelectorAll: () => [] }).querySelectorAll('p,li,td,div')].filter(e => !e.children.length || e.tagName === 'P').map(e => e.textContent).join('\n').match(/#(\d+) (?:(?!#| · ).)+ \d+(?= · |$|\n)/gm) || []);
      const gotSk = [...new Set(won)].map(x => x.replace(/^#(\d+) (.+) (\d+)$/, '$1 $2 $3')).sort(), wantSk = [];
      for (const sm of seen) { // one match round: every team's best net ball, each player at his own handicap
        const by = {}; for (const [t, si, off] of sm) { const d = [t.member, t.guest].map(p => on9(away(p.hcp / 2), si)); for (let i = 0; i < 9; i++) (by[off + i + 1] = by[off + i + 1] || []).push([Math.min(...d.map(x => sm.par[off + i + 1] - x[i])), t]); }
        for (const [h, l] of Object.entries(by)) { if (l.length < 2) continue; const lo = Math.min(...l.map(x => x[0])), w = l.filter(x => x[0] === lo); if (w.length === 1) wantSk.push(h + ' ' + w[0][1].member.last + ' ' + lo); } }
      const short = gotSk.map(x => x.split(' ')).map(x => x[0] + ' ' + (teams.find(t => x.slice(1).join(' ').includes(t.member.last)) || { member: { last: '?' } }).member.last + ' ' + x[x.length - 1]).sort();
      ok(wantSk.length > 0 && short.join('|') === [...new Set(wantSk)].sort().join('|'), L + ': net skins at each man\'s own handicap (' + wantSk.length + ' won)' + (short.join('|') === [...new Set(wantSk)].sort().join('|') ? '' : ' got ' + short + ' want ' + [...new Set(wantSk)].sort()));
      const m = await noMinus(page); ok(!m.length, L + ': no minus handicap on screen ' + m.join(' | '));
      await page.evaluate(() => { const b = document.querySelector('[data-bhc-open]'); if (b) b.click(); }); await page.waitForTimeout(700);
      const ex = await page.evaluate(() => { const pick = (id, re) => { const s = document.getElementById(id); const o = s && [...s.options].find(o => new RegExp(re).test(o.textContent)); if (o) { s.value = o.value; s.dispatchEvent(new Event('change')); } }; pick('bhc-teampick', 'Plustwo'); pick('bhc-opp', 'Plusone'); pick('bhc-who', 'Plustwo'); const t = document.querySelector('[data-bhc-matchtable]'); const c = document.querySelector('[data-bhc-team=match]'); return t ? { rows: [...t.querySelectorAll('tbody tr')].map(r => [...r.children].map(x => x.textContent)), text: c.textContent, words: (document.querySelector('[data-bhc-math]') || {}).textContent + (document.querySelector('[data-bhc-holes]') || {}).textContent } : null; });
      const er = n => ((ex && ex.rows.find(r => r[0].includes(n))) || []).slice(3).join(' / ');
      if (mode === 'full') { ok(er('Plustwo') === '+1 / gives back on 5' && er('Plusone') === '+1 / gives back on 5' && er('Three') === '2 / 1, 4' && er('Scratch') === '0 / —', L + ': "How did I get this handicap?" ' + ['Plustwo', 'Plusone', 'Three', 'Scratch'].map(n => n + ' ' + er(n)).join('; ')); ok(ex && /A plus player gives strokes back instead/.test(ex.text), L + ': it says a plus player gives back'); if (load === 'first load') await shot(page, 'member-guest-how-did-i-get', '[data-bhc-matchtable]'); }
      else ok(ex && !/gives back on|gives strokes back instead/.test(ex.text), L + ': "How did I get this handicap?" off the low has no give-back');
      await page.evaluate(() => { const b = document.querySelector('[data-bhc-close]'); if (b) b.click(); });
      await tab(page, 'Flights'); await page.waitForTimeout(500);
      ok(!(await page.evaluate(() => /Strokes this nine:[^A-Z]*[^·]* -\d/.test(document.querySelector('.mg-main').textContent))), L + ': Flights strokes line');
    }
    ok(!errs.length, 'Member-Guest ' + mode + ': no script errors ' + errs.slice(0, 2).join('; ')); await browser.close();
  }
}

// ---------- Group Game Day and Golf Trip: individual stroke play ----------
const people = [['p2', 'Pat', 'Plustwo', -2], ['p7', 'Sam', 'Plusseven', -7], ['s0', 'Lee', 'Scratch', 0], ['h9', 'Max', 'Nine', 9]].map(([id, first, last, hcp]) => ({ id, first, last, hcp, addedAt: '2026-12-01T10:00:00Z' }));
const par18 = Object.fromEntries(people.map(p => [p.id, { holes: PARS.slice(), gross: null, status: 'ok', mull: 0 }]));
async function strokePlay(name, file, seed, o) {
  const { browser, page, errs } = await open(file, mocks('pe-mocks.js', seed), 390); await page.waitForTimeout(1500);
  for (const load of ['first load', 'refresh']) {
    if (load === 'refresh') { await refresh(page); await page.waitForTimeout(3500); }
    await tab(page, o.card); await page.waitForTimeout(500); if (o.day) { await o.day(page); }
    for (const p of people) {
      await page.evaluate(([sel, id]) => { const s = document.querySelector(sel); s.value = id; s.dispatchEvent(new Event('change')); }, [o.who, p.id]); await page.waitForTimeout(200);
      const r = await page.evaluate(([box]) => [...document.querySelectorAll(box + ' label')].map(l => (l.querySelector('.dot') || { textContent: '' }).textContent.trim()), [o.box]);
      const want = on18(p.hcp).map(x => (x < 0 ? '○'.repeat(-x) : '•'.repeat(x)));
      ok(r.join() === want.join(), `${name} (${load}) ${p.last}: strokes marked on the right holes` + (r.join() === want.join() ? '' : ' got ' + r + ' want ' + want));
      if (p.hcp === -7 && load === 'first load') await shot(page, name.replace(/\W+/g, '-').toLowerCase() + '-scorecard', o.box);
    }
    await tab(page, o.board); await page.waitForTimeout(600); if (o.day) await o.day(page);
    if (o.net) await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Net' && b.offsetParent !== null) || [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Net'); if (b) b.click(); }); await page.waitForTimeout(400);
    const rows = await page.evaluate(() => [...document.querySelectorAll('.lb-row')].map(b => b.getAttribute('aria-label')));
    for (const p of people) { const row = rows.find(x => x && x.includes(p.last)) || '', w = p.hcp < 0 ? '+' + -p.hcp : p.hcp ? '−' + p.hcp : 'E'; ok(row.includes(', To par ' + w) || row.includes('par ' + w + ',') || row.includes(w + ', thru'), `${name} (${load}) ${p.last}: even par gross is ${w} net (${row.slice(0, 80)})`); }
    const panel = await page.evaluate(() => { const b = [...document.querySelectorAll('.lb-row')].find(b => /Plustwo/.test(b.getAttribute('aria-label'))); if (!b) return ''; if (b.getAttribute('aria-expanded') !== 'true') b.click(); return 1; }); void panel; await page.waitForTimeout(300);
    const card = await page.evaluate(() => { const p = document.querySelector('.lb-panel'); return p ? { holes: [...p.querySelectorAll('.lb-g li')].map(l => l.querySelector('.d').textContent + (/gives 1 stroke back/.test(l.getAttribute('aria-label')) ? 'w' : '')), key: p.textContent.includes('○ gives one back') } : null; });
    ok(card && card.key && card.holes.map((x, i) => (x === '○w' ? i + 1 : x ? 'x' : 0)).filter(Boolean).join() === '5,13', `${name} (${load}): the +2's board card marks 5 and 13 ` + JSON.stringify(card && card.holes));
    if (load === 'first load') await shot(page, name.replace(/\W+/g, '-').toLowerCase() + '-board', '.lb-panel');
    const m = await noMinus(page); ok(!m.length, `${name} (${load}): no minus handicap on screen ` + m.join(' | '));
  }
  ok(!errs.length, name + ': no script errors ' + errs.slice(0, 2).join('; ')); await browser.close();
}
if (!only || only.includes('day')) await strokePlay('Group Game Day', app('groupsApp'), `STORE['bbsEvents/bbs-indiv-template']=${JSON.stringify({ id: 'bbs-indiv-template', kind: 'indiv', settings: { pars: PARS, si: SI, format: 'stroke', hcpPct: 100 }, rounds: [{ key: 'r1', date: '2030-01-05', name: 'Friday game' }], status: 'active' })};STORE['bbsEvents/bbs-indiv-template/rounds/r1']=${JSON.stringify({ key: 'r1', date: '2030-01-05', name: 'Friday game', players: people, scores: par18, pay: {}, skinsOut: [], groups: null, cardOff: {}, posted: null, closed: false })};`,
  { card: 'Scorecard', who: '#ig-pick', box: '.ig-holes', board: 'Live board', net: true });
if (!only || only.includes('trip')) { const TRIPC = ['rain', 'img', 'preserve', 'cardinal', 'pine', 'grandbear'], flat = Object.fromEntries(['Blue', 'Blue/Gold', 'Gold', 'Red', 'Black', 'White', 'Green', 'Silver', 'Tournament', 'Championship', 'Tips', 'Men', 'Back', 'Middle', 'Forward', 'Bear', 'Player'].map(t => [t, { rating: 72, slope: 113 }]));
  await strokePlay('Golf Trip', app('tripApp'), ['cox-classic-13-2027', 'barnett-classic-2027'].map(id => `STORE['bbsEvents/${id}']=${JSON.stringify({ id, settings: {}, people: people.map(p => ({ ...p, golfer: true })), scores: { 1: par18, 2: par18 }, cards: Object.fromEntries(TRIPC.map(c => [c, { pars: PARS, si: SI, tees: flat }])) })};`).join(''),
    { card: 'Golf', who: '#gt-sc-who', box: '.gt-holes', board: 'Golf', net: true }); }

// ---------- Play a round (a member's own round, a course with no tee list) ----------
if (!only || only.includes('round')) {
  const extra = `window.__CAPV={ev:''};var __round=null;
  MOCK.storeSterlingLookup=function(q){return [{first:'Pat',last:'Plustwo',index:-1.6}]};
  MOCK.roundStart=function(o){window.__start=o;__round=o;return {id:'r1'}};
  MOCK.roundAddPlayer=function(id,n,h){window.__add=[n,h];return {ok:true,key:'k9'}};
  MOCK.roundInfo=function(){return {round:true,isOwner:true,isAdmin:true,event:{id:'r1',title:'Friday game',format:'',teamSize:1},days:1,day:1,dates:[null],pars:${JSON.stringify(PARS)},si:${JSON.stringify(SI)},groups:[],max:40,tees:[],players:[{key:'k1',name:'Pat Plustwo',hcp:-2,tee:'',index:null,gross:false,teamId:'',mine:true,holes:Array(18).fill(null),stats:Array(18).fill(null)},{key:'k2',name:'Lee Scratch',hcp:0,tee:'',index:null,gross:false,teamId:'',mine:false,holes:Array(18).fill(null),stats:Array(18).fill(null)},{key:'k3',name:'Sam Plusseven',hcp:-7,tee:'',index:null,gross:false,teamId:'',mine:false,holes:Array(18).fill(null),stats:Array(18).fill(null)}]}};
  MOCK.holesInfo=MOCK.roundInfo;MOCK.roundSave=function(id,h,rows){(window.__rs=window.__rs||[]).push([h,rows]);return {ok:true}};`;
  const { browser, page, errs } = await open(app('captureApp'), mocks('cap-mocks.js', extra), 390); await page.waitForTimeout(1500);
  const click = re => page.evaluate(re => { const b = [...document.querySelectorAll('button,a')].find(b => new RegExp(re, 'i').test(b.textContent)); if (b) b.click(); return b ? b.textContent.trim() : [...document.querySelectorAll('button')].map(b => b.textContent.trim()).join(' | ').slice(0, 300); }, re);
  console.log('     ' + await click('Start a new round|New round')); await page.waitForTimeout(600);
  const type = (sel, v) => page.evaluate(([sel, v]) => { const i = document.querySelector(sel); if (!i) return null; if (i.maxLength > 0) v = v.slice(0, i.maxLength); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); return { mode: i.getAttribute('inputmode'), v: i.value }; }, [sel, v]);
  // picked from the member list: +2 filled in
  await type('[data-pn="0"]', 'Pat'); await page.waitForTimeout(900);
  const picked = await page.evaluate(() => { const b = document.querySelector('[data-sm]'); if (!b) return 'no list'; b.click(); const i = document.querySelector('[data-ph="0"]'); return i ? i.value : 'no box'; });
  ok(picked === '+2', 'Play a round: a member with a +1.6 index picked from the list plays to ' + picked);
  await page.evaluate(() => document.getElementById('hhAP').click()); await page.waitForTimeout(200); await type('[data-pn="1"]', 'Sam Plusseven'); const t = await type('[data-ph="1"]', '+7'); ok(t && t.mode === 'text' && t.v === '+7', 'Play a round: +7 can be typed (phone keyboard with a +)');
  await page.evaluate(() => document.getElementById('hhAP').click()); await page.waitForTimeout(200); await type('[data-pn="2"]', 'Max Nine'); await type('[data-ph="2"]', '9');
  ok(await page.evaluate(() => document.querySelector('[data-ph="1"]').value) === '+7', 'Play a round: +7 is still there after adding a player');
  await page.evaluate(() => document.getElementById('hhSt').click()); await page.waitForTimeout(1200);
  const sent = await page.evaluate(() => window.__start && window.__start.players.map(p => p.hcp)); ok(JSON.stringify(sent) === '["+2","+7","9"]', 'Play a round: sent as typed ' + JSON.stringify(sent));
  await page.evaluate(() => { const b = document.getElementById('hhPk'); if (b) b.click(); }); await page.waitForTimeout(500);
  const add = await type('#hhAH', '+3'); if (add) { await type('#hhAN', 'Gus Plusthree'); await page.evaluate(() => document.getElementById('hhAB').click()); await page.waitForTimeout(500); } ok(JSON.stringify(await page.evaluate(() => window.__add)) === '["Gus Plusthree","+3"]', 'Play a round: add a player as +3');
  console.log('     ' + await click('Start scoring')); await page.waitForTimeout(800);
  const at = h => page.evaluate(h => { const b = document.querySelector('[data-go="' + (h - 1) + '"]'); if (b) b.click(); return !!b; }, h);
  const chips = () => page.evaluate(() => [...document.querySelectorAll('[data-why]')].map(b => b.textContent.trim()));
  for (const [h, want] of [[1, 0], [5, 2], [6, 1], [13, 2], [15, 1]]) { ok(await at(h), 'hole ' + h + ' opens'); await page.waitForTimeout(250); const c = await chips(); ok(c.filter(x => x === 'gives 1 back here ⓘ').length === want && c.length === want, `Play a round, hole ${h}: ${want} give one back (${c.join(', ')})`); }
  await at(13); await page.waitForTimeout(250); await page.evaluate(() => document.querySelector('[data-sc="1"][data-r="0"]').click()); await page.waitForTimeout(250);
  const txt = await page.evaluate(() => [...document.querySelectorAll('.hhsub')].map(x => x.textContent)[0]); ok(/Par · net 4 · /.test(txt) && /Gross E · Net \+1/.test(txt), 'Play a round: a +2 who makes 3 on 13 has a net 4 (' + txt + ')');
  await shot(page, 'play-a-round-hole-13'); const m = await noMinus(page); ok(!m.length, 'Play a round: no minus handicap on screen ' + m.join(' | '));
  ok(!errs.length, 'Play a round: no script errors ' + errs.slice(0, 2).join('; ')); await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS hcp-plus-giveback-screens'); process.exit(bad ? 1 : 0);
