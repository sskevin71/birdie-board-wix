// Kurt Lilley (MGA president) via Kevin, Dec 21 2026: "when we look up somebody else's handicap ... show their MGA
// Competition Handicap as well." Checks the two member screens that look up another member:
//   Handicaps: each one-line row carries "MGA Competition Handicap N", the card still opens with the tees.
//   Directory: each row carries it too, and the opened card shows it on his own tee plus one chip per home-course tee.
// Phone 390, tablet 768, computer 1280; first load and after a page refresh. Sample data only (mem-mocks.js).
// usage: node tests/local/mem-hcp-lookup.mjs <mem.html made by codec.mjs dec src/public/membersApp.js> [shot-dir]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const shots = process.argv[3] || ''; if (shots) fs.mkdirSync(shots, { recursive: true });
const f = '/tmp/mem-hcp-lookup-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DIR.unshift({ name: 'Sample Nohcp', lastFirst: 'Aaanohcp, Sample', nickname: '', photo: '', ghinIndex: null, mgaHandicap: null, mgaCompetition: null, mgaCompetitionTee: null, mgaCompetitionTees: [], spouse: '', address: '', phone: '', cell: '555-0299', email: '' });
DIR.unshift({ name: 'Sample Goldtee', lastFirst: 'Aagoldtee, Sample', nickname: '', photo: '', ghinIndex: 18.4, mgaHandicap: 12, mgaCompetition: 13, mgaCompetitionTee: 'Gold',
  mgaCompetitionTees: [{ tee: 'Blue', color: '#1d4ed8', play: 17, mine: false }, { tee: 'White', color: '#fff', play: 16, mine: false }, { tee: 'Gold', color: '#C9A86A', play: 13, mine: true }, { tee: 'Red', color: '#b91c1c', play: 11, mine: false }],
  spouse: '', address: '', phone: '', cell: '555-0298', email: '' });
`);
const look = (page) => page.evaluate(() => {
  const rows = [...document.querySelectorAll('.r1-c')].filter(c => c.offsetParent);
  const sm = [...document.querySelectorAll('#app small, #app .chip, #app .muted')].filter(x => x.offsetParent).map(x => parseFloat(getComputedStyle(x).fontSize));
  return { rows: rows.map(c => c.querySelector('.r1-t').innerText.replace(/\s+/g, ' ').trim()), wide: document.documentElement.scrollWidth > innerWidth + 1, minFont: Math.min(...sm) };
});
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000);
  for (const pass of ['first load', 'after refresh']) {
    if (pass === 'after refresh') { await page.reload(); await page.waitForTimeout(2000); }
    await page.evaluate(() => window.go('home')); await page.waitForTimeout(1200);
    ok(await page.evaluate(() => !!document.querySelector('button[onclick*="handicaps"]') && !!document.querySelector('button[onclick*="directory"]')), `${w} ${pass}: home has the Handicaps and Directory tiles`);
    // Handicaps
    await page.click('button[onclick*="handicaps"]'); await page.waitForTimeout(1500);
    let s = await look(page);
    const sample = await page.evaluate(() => [...document.querySelectorAll('#hl .card')].slice(0, 8).map(c => ({ comp: c.getAttribute('data-comp'), row: (c.querySelector('.r1-t') || {}).innerText || '' })));
    ok(sample.length >= 6 && sample.every(x => x.comp ? x.row.includes('MGA Competition Handicap ' + x.comp) : !/MGA Competition/.test(x.row)), `${w} ${pass}: Handicaps rows show each member's MGA Competition Handicap (none shown where there is none) ${JSON.stringify(sample.slice(0, 2))}`);
    ok(sample.some(x => !x.comp) && sample.some(x => x.comp), `${w} ${pass}: sample has members with and without one`);
    ok(sample.every(x => /Index /.test(x.row)), `${w} ${pass}: Handicaps rows keep the GHIN index`);
    await page.click('.r1-t >> nth=1'); await page.waitForTimeout(300);
    const open1 = await page.evaluate(() => { const c = document.querySelector('#hl .r1-open'); return c ? c.innerText : ''; });
    ok(/MGA Competition Handicap from each tee/.test(open1) && /White/.test(open1), `${w} ${pass}: a tapped Handicaps row opens the tees`);
    ok(!s.wide && s.minFont >= 16, `${w} ${pass}: Handicaps no sideways scroll, nothing under 16 px (${s.minFont})`);
    if (shots && pass === 'first load') await page.screenshot({ path: `${shots}/handicaps-${w}.png` });
    await page.fill('#hs', 'Player 1'); await page.waitForTimeout(1300);
    const srch = await page.evaluate(() => [...document.querySelectorAll('#hl .card')].map(c => ({ comp: c.getAttribute('data-comp'), row: (c.querySelector('.r1-t') || {}).innerText || '' })));
    ok(srch.length > 0 && srch.every(x => x.comp ? x.row.includes('MGA Competition Handicap ' + x.comp) : true), `${w} ${pass}: Handicaps search keeps the number on each row`);
    // Directory
    await page.evaluate(() => window.go('directory')); await page.waitForTimeout(1500);
    s = await look(page);
    ok(/Sample Goldtee/.test(s.rows[0]) && /MGA Competition Handicap 13 \(Gold tees\)/.test(s.rows[0]), `${w} ${pass}: Directory row shows MGA Competition Handicap 13 (Gold tees) ${JSON.stringify(s.rows[0])}`);
    ok(/Sample Nohcp/.test(s.rows[1]) && !/MGA Competition/.test(s.rows[1]), `${w} ${pass}: a member with no handicap shows no number on the row`);
    ok(/MGA Competition Handicap 3 \(White tees\)/.test(s.rows[2]), `${w} ${pass}: next row MGA Competition Handicap 3 (White tees) ${JSON.stringify(s.rows[2])}`);
    ok(await page.evaluate(() => [...document.querySelectorAll('.r1-c')].filter(c => c.offsetParent).every(c => c.querySelector('.r1-call'))), `${w} ${pass}: Directory rows keep the call button`);
    await page.click('.r1-t >> nth=0'); await page.waitForTimeout(300);
    const d = await page.evaluate(() => { const c = document.querySelector('#dl .r1-open'); if (!c) return null; const ch = [...c.querySelectorAll('.chip')]; return { text: c.innerText, line: (c.querySelector('.dir-mga') || {}).innerText || '', chips: ch.map(x => x.innerText.replace(/\s+/g, ' ').trim()), mine: ch.filter(x => /outline/.test(x.getAttribute('style') || '')).map(x => x.innerText.trim()) }; });
    ok(d && /GHIN Handicap Index 18\.4 · MGA Tournament Handicap 12/.test(d.text), `${w} ${pass}: opened card shows GHIN Handicap Index and MGA Tournament Handicap`);
    ok(d && /MGA Competition Handicap 13 \(Gold tees\)/.test(d.line), `${w} ${pass}: opened card shows MGA Competition Handicap 13 (Gold tees)`);
    ok(d && d.chips.join('|') === 'Blue 17|White 16|Gold 13|Red 11' && d.mine.length === 1 && /Gold/.test(d.mine[0]), `${w} ${pass}: one chip per tee, his own tee marked ${JSON.stringify(d && d.chips)}`);
    if (shots && pass === 'first load') await page.screenshot({ path: `${shots}/directory-open-${w}.png` });
    await page.click('.r1-t >> nth=1'); await page.waitForTimeout(300);
    const n = await page.evaluate(() => { const c = document.querySelector('#dl .r1-open'); return c ? { line: (c.querySelector('.dir-mga') || {}).innerText || '', chips: c.querySelectorAll('.chip').length } : null; });
    ok(n && /MGA Competition Handicap –/.test(n.line) && n.chips === 0, `${w} ${pass}: no handicap on file reads – with no tee chips`);
    s = await look(page); ok(!s.wide && s.minFont >= 16, `${w} ${pass}: Directory no sideways scroll, nothing under 16 px (${s.minFont})`);
    await page.click('.az button >> nth=1'); await page.waitForTimeout(1300);
    s = await look(page); ok(s.rows.length > 0 && s.rows.every(r => /MGA Competition Handicap \d+ \(White tees\)/.test(r)), `${w} ${pass}: Directory letter B rows keep the number`);
    // Back to home works
    await page.click('#homeBtn'); await page.waitForTimeout(1200);
    ok(await page.evaluate(() => /Welcome/.test(document.querySelector('#app h2').textContent)), `${w} ${pass}: Home button goes back home`);
  }
  ok(!errs.length, `${w} no page errors ${JSON.stringify(errs)}`);
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
