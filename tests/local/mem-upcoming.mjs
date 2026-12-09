// Checks the Sterling MGA home's Upcoming Events (Kevin, Dec 8 2026 10:38 PM): the next events (a draft with its
// "Sign-up opens" date included), my team with handicaps, the whole field with handicaps, counts and spots left,
// and no text under 16px anywhere on the home.
// usage: node tests/local/mem-upcoming.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/mem-upcoming-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: true };
DASH.nextEvents = [
  { _id: 'sr', title: "Santa's Revenge 3-Man Scramble", startDate: iso(4), courseName: 'Sterling', format: '3-person scramble', entryFee: 50, teamSize: 3, fieldLimit: 124,
    state: 'cancel', label: 'Cancel Sign Up', closesLabel: 'Sign-up closes Thu, Dec 10, 6 PM', myEntry: { status: 'entered' }, players: 7, waitCount: 0,
    field: [ { mine: true, players: [{ name: 'Sample Member', hcp: 12, me: true }, { name: 'Pat Partner', hcp: 8 }, { name: 'Lee Third', hcp: -1 }] },
             { players: [{ name: 'Al Able', hcp: 5 }, { name: 'Bo Baker', hcp: 20 }, { name: 'Cy Cole', hcp: 14 }] },
             { open: true, players: [{ name: 'Dee Dunn', hcp: 9 }] } ] },
  { _id: 'ph', title: '2-Man Modified Pinehurst', startDate: iso(32), courseName: 'Sterling', format: '2-man Modified Pinehurst', entryFee: 50, teamSize: 2, fieldLimit: 124,
    state: 'none', label: '', draft: true, opensLabel: 'Sign-up opens Sun, Dec 13', closesLabel: 'Sign-up closes Thu, Jan 7, 6 PM' } ];
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shUpcoming .sh-ev', { timeout: 10000 }); await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const u = document.getElementById('shUpcoming'), t = u.innerText.replace(/\\s+/g, ' ');
    let small = []; document.querySelectorAll('#shHome *').forEach(el => { if (el.children.length === 0 && el.textContent.trim() && el.offsetParent) { const s = parseFloat(getComputedStyle(el).fontSize); if (s < 16) small.push(el.textContent.trim().slice(0, 30) + ' ' + s); } });
    return { t, evs: u.querySelectorAll('.sh-ev').length, team: (u.querySelector('.sh-myteam') || {}).innerText || '', rows: u.querySelectorAll('.sh-fl li').length, small, side: document.documentElement.scrollWidth <= innerWidth };
  });
  ok(r.evs === 2 && /2-Man Modified Pinehurst/.test(r.t) && /Sign-up opens Sun, Dec 13/.test(r.t), w + ' both events, the Pinehurst with its sign-up date');
  ok(/You're in/.test(r.t) && /Sign-up closes Thu, Dec 10, 6 PM/.test(r.t), w + " You're in and the closing date");
  ok(/Sample Member\s*12/.test(r.team) && /Pat Partner\s*8/.test(r.team) && /Lee Third\s*\+1/.test(r.team), w + ' my team with handicaps: ' + r.team.replace(/\s+/g, ' '));
  ok(r.rows === 3 && /7 players of 124 · 3 teams · 117 spots left/.test(r.t) && /Dee Dunn\s*9\s*needs 2 more/.test(r.t), w + " who's playing: 3 teams, counts, a team that needs players");
  ok(!r.small.length, w + ' nothing under 16px on the home ' + r.small.slice(0, 5).join(' | '));
  ok(r.side && !errs.length, w + ' no sideways scroll, no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
