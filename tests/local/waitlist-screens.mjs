// Checks the wait list screens (Kevin, Dec 15 2026), sample data, and saves screenshots for Kevin:
//  /board event form Basics: Allow wait list, Field size counts, When a spot opens; saved in details
//  Sterling home cards: "Join Wait List" when the field is full, "Field is full" with no wait list, "On the wait list #2"
//  Sign-up result heading "You're on the wait list"
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/codec.mjs dec src/public/membersApp.js /tmp/members.html
//        node tests/local/waitlist-screens.mjs /tmp/board.html /tmp/members.html [shots-dir]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [boardHtml, memHtml, shots = '/tmp/wl-shots'] = process.argv.slice(2);
fs.mkdirSync(shots, { recursive: true });
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// ---- /board event form
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(boardHtml, path.join(here, 'board-mocks.js'), w); page.setDefaultTimeout(8000);
  await page.evaluate(() => go('events', 'ev0')); await page.waitForTimeout(1800);
  // the form's 'Sign-up & field' bar (block bbs-ef1) holds team size, field size and the wait list: open it
  const su = await page.$('#app > .ef1-su > .ef1-h'); if (su) { await su.click(); await page.waitForTimeout(300); }
  ok(!!su, w + ' board: the wait list sits in the Sign-up & field bar');
  const s0 = await page.evaluate(() => ({ box: !!document.getElementById('wlBox'), on: (document.getElementById('d_waitlist') || {}).checked, note: (document.getElementById('wlNote') || {}).textContent, counts: (document.getElementById('wlCountsBox') || {}).style.display }));
  ok(s0.box && s0.on && /next player comes in/.test(s0.note), w + ' board: Allow wait list ticked by default, singles note: ' + s0.note);
  ok(s0.counts === 'none', w + ' board: "Field size counts" hidden for a singles event');
  await page.selectOption('#f_teamSize', '2'); await page.dispatchEvent('#f_teamSize', 'change'); await page.waitForTimeout(200);
  const s1 = await page.evaluate(() => ({ note: document.getElementById('wlNote').textContent, counts: document.getElementById('wlCountsBox').style.display, fill: document.getElementById('wlFillBox').style.display }));
  ok(/next full team of 2 comes in/.test(s1.note) && s1.counts === '' && s1.fill === '', w + ' board: two-man shows Field size counts and When a spot opens: ' + s1.note);
  await page.selectOption('#d_fieldCounts', 'players');
  const box = await page.$('#wlBox'); await box.evaluate(b => b.closest('.card').scrollIntoView());
  await page.waitForTimeout(200);
  await (await box.evaluateHandle(b => b.closest('.card'))).asElement().screenshot({ path: path.join(shots, `board-basics-${w}.png`) });
  const d1 = await page.evaluate(() => collectEvent('ev0').details);
  ok(d1.waitlist === true && d1.fieldCounts === 'players' && d1.waitlistFill === 'whole', w + ' board: saved in details ' + JSON.stringify({ waitlist: d1.waitlist, fieldCounts: d1.fieldCounts, waitlistFill: d1.waitlistFill }));
  await page.click('#d_waitlist'); await page.waitForTimeout(150);
  const s2 = await page.evaluate(() => ({ note: document.getElementById('wlNote').textContent, fill: document.getElementById('wlFillBox').style.display, d: collectEvent('ev0').details.waitlist }));
  ok(s2.d === false && /No wait list/.test(s2.note) && s2.fill === 'none', w + ' board: unticked = no wait list: ' + s2.note);
  const side = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  ok(side && !errs.length, w + ' board: no sideways scroll, no errors ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close();
}

// ---- Sterling home cards
const extra = `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: false };
DASH.nextEvents.forEach(function (e, i) { e.teamSize = 2; e.fieldLimit = 62; e.fieldCounts = 'teams'; e.players = 124; e.spotsLeft = 0; e.full = true; e.waitlistOn = true; e.waitCount = 4;
  e.field = [{ players: [{ name: 'Other, Sample', hcp: 12 }, { name: 'Another, Sample', hcp: 9 }] }]; e.opensLabel = ''; e.closesLabel = 'Sign-up closes Thu, Jan 7, 6 PM'; e.rules = []; e.description = '';
  e.state = 'open'; e.label = 'Sign Up'; e.myEntry = null; });
if (DASH.nextEvents[0]) { DASH.nextEvents[0].state = 'cancel'; DASH.nextEvents[0].myEntry = { status: 'waitlist' }; DASH.nextEvents[0].myWaitPos = 2;
  DASH.nextEvents[0].field = [{ mine: true, players: [{ name: 'Member, Sample', hcp: 8, me: true }, { name: 'Partner, Sample', hcp: 11 }] }].concat(DASH.nextEvents[0].field); }
if (DASH.nextEvents[2]) DASH.nextEvents[2].waitlistOn = false;
MOCK.signUp = function () { return { ok: true, waitlisted: true, message: "The field is full. You are #3 on the wait list. If a spot opens, you'll be moved in and get a text and an email, so keep an eye on both." }; };
`;
const f = '/tmp/wl-mem-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(memHtml, f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shUpcoming .sh-evs', { timeout: 12000 }).catch(() => null); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => [...document.querySelectorAll('#shUpcoming .sh-evs')].map(c => c.innerText.replace(/\s+/g, ' ')));
  ok(/⏳ On the wait list #2 · with Partner, Sample If a spot opens you'll get a text and an email\./.test(s[0] || ''), w + ' home: my card says I am #2 on the wait list: ' + s[0]);
  ok(/Field is full Join Wait List/.test(s[1] || ''), w + ' home: full field offers Join Wait List: ' + s[1]);
  const U = await page.$('#shUpcoming'); if (U) await U.screenshot({ path: path.join(shots, `home-cards-${w}.png`) });
  await page.evaluate(() => go('home')); await page.waitForTimeout(500);
  await page.click('[data-sh-who]').catch(() => null); await page.waitForTimeout(900);
  const who = await page.evaluate(() => (document.getElementById('shWho') || {}).innerText || '');
  ok(/124 players · 1 team of 62|62/.test(who) && /field full, wait list open/.test(who) && /4 on the wait list/.test(who), w + ' who\'s playing: ' + who.replace(/\s+/g, ' ').slice(0, 160));
  await page.evaluate(() => go('home')); await page.waitForTimeout(800);
  const btn = await page.$('[data-sh-sign]');
  if (btn) { await btn.click(); await page.waitForTimeout(1500); }
  ok(!errs.length && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' home: no errors, no sideways scroll ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
