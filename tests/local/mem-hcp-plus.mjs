// Plus handicaps on the members side (Kevin, Dec 15 2026: "when a player is looked up from the MGA side that is a plus HC,
// it shows as a minus next to the tee box colors"). A made-up plus player: index +2.1, MGA Tournament +1, MGA Competition +3,
// Course Handicaps +3 / +2 / +1 / 0 / 2 and MGA Competition Handicaps +4 / +3 / +3 / +1 / 1 across the tees (Kevin 10:35 AM: the MGA
// site shows the MGA Competition Handicap at each tee). Every number must read with a '+', never '-'.
// usage: node tests/local/mem-hcp-plus.mjs <mem.html made by codec.mjs dec src/public/membersApp.js> [shot.png]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/mem-hcp-plus-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
var PLUS = { name: 'Plus, Test Player', index: -2.1, competition: -1, tournament: -3, course: -3, onTee: 'White',
  tees: [['Black', '#111', -3, -4], ['Blue', '#1d4ed8', -2, -3], ['White', '#fff', -1, -3], ['Gold', '#C9A86A', 0, -1], ['Red', '#b91c1c', 2, 1]].map(function (t) { return { course: 'Sterling Country Club', tee: t[0], color: t[1], ch: t[2], play: t[3] }; }) };
HCP.unshift(PLUS);
DIR.unshift({ name: 'Test Plus', lastFirst: 'Plus, Test', nickname: '', photo: '', ghinIndex: -2.1, mgaHandicap: -1, mgaCompetition: -3, mgaCompetitionTee: 'White', mgaCompetitionTees: [{ tee: 'Blue', color: '#1d4ed8', play: -3, mine: false }, { tee: 'White', color: '#fff', play: -3, mine: true }, { tee: 'Red', color: '#b91c1c', play: 1, mine: false }], spouse: '', address: '', phone: '', cell: '', email: '' });
MOCK.courseHandicapAt = function () { return { course: 'Sample Country Club', courseId: 'c1', index: -2.1, tees: [{ tee: 'Blue', rating: 72.1, slope: 131, playingTo: -2 }, { tee: 'White', rating: 70.4, slope: 125, playingTo: -1 }, { tee: 'Gold', rating: 68, slope: 118, playingTo: 4 }] }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000); await page.waitForTimeout(1500);
  await page.evaluate(() => window.go('handicaps')); await page.waitForTimeout(1200);
  await page.fill('#hs', 'Plus'); await page.evaluate(() => loadHandicaps()); await page.waitForTimeout(800);
  const s = await page.evaluate(() => { const c = document.querySelector('#hl .card'); return { head: c ? c.children[1].innerText : '', label: c && c.querySelector('.chips') && c.querySelector('.chips').previousElementSibling ? c.querySelector('.chips').previousElementSibling.innerText : '', chips: c ? [...c.querySelectorAll('.chip')].map(x => x.innerText.replace(/^.*?(Black|Blue|White|Gold|Red)/s, '$1').replace(/\s+/g, ' ').trim()) : [] }; });
  ok(/GHIN Handicap Index \+2\.1/.test(s.head) && /MGA Tournament Handicap \+1/.test(s.head) && /MGA Competition Handicap \+3/.test(s.head), w + ' Handicaps search: the three numbers read +2.1 / +1 / +3 ' + JSON.stringify(s.head));
  ok(s.chips.join('|') === 'Black +4|Blue +3|White +3|Gold +1|Red 1', w + ' MGA site: each tee shows his MGA Competition Handicap for that tee (Black +4, Blue +3, White +3, Gold +1, Red 1), not the Course Handicap ' + JSON.stringify(s.chips));
  ok(/MGA Competition Handicap from each tee/.test(s.label), w + ' the chips say which number they are ' + JSON.stringify(s.label));
  ok(!s.chips.some(x => /-|−/.test(x)), w + ' no minus sign beside any tee color');
  if (process.argv[3] && w === 390) await page.locator('#hl .card').first().screenshot({ path: process.argv[3] });
  await page.evaluate(() => window.go('directory')); await page.waitForTimeout(1200);
  const d = await page.evaluate(() => [...document.querySelectorAll('#dl .muted')].map(x => x.innerText).filter(t => /GHIN Handicap Index/.test(t))[0] || '');
  ok(/GHIN Handicap Index \+2\.1 · MGA Tournament Handicap \+1/.test(d), w + ' Directory line reads GHIN Handicap Index +2.1 · MGA Tournament Handicap +1 ' + JSON.stringify(d));
  // Kurt via Kevin, Dec 21 2026: the Directory also shows the MGA Competition Handicap, per tee
  const dc = await page.evaluate(() => { const c = document.querySelector('#dl .card'); return { line: c && c.querySelector('.dir-mga') ? c.querySelector('.dir-mga').innerText : '', chips: c ? [...c.querySelectorAll('.chip')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) : [] }; });
  ok(/MGA Competition Handicap \+3 \(White tees\)/.test(dc.line), w + ' Directory: MGA Competition Handicap +3 (White tees) ' + JSON.stringify(dc.line));
  ok(dc.chips.join('|') === 'Blue +3|White +3|Red 1', w + ' Directory: plus numbers by tee read with a + ' + JSON.stringify(dc.chips));
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
