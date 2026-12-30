// Kevin, Dec 15 2026: no skins / Hole-in-One tick boxes on Sign Up for now; the screen says "Sign up in the main dining room".
// The server's flag (backend/signupBoxes.js SIGNUP_MONEY_BOXES, sent as moneyBoxes) turns the boxes back on.
// usage: node tests/local/mem-signup-boxes.mjs <members.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = process.argv[3] || '';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const on of [false, true]) {
  const extra = `
DASH.org.title = 'Sterling Sample MGA';
MOCK.listSignups = MOCK.listSignups.map(function (e) { return Object.assign({}, e, { moneyBoxes: ${on}, moneyBoxNote: 'Sign up in the main dining room' }); });
window.__evId = MOCK.listSignups[1]._id;
MOCK.clubMoneyQuote = function () { return { skinsOffered: true, h1Offered: true, skinsRate: 20, h1Fee: 5, days: 1, text: '', moneyBoxes: ${on}, moneyBoxNote: 'Sign up in the main dining room' }; };
MOCK.clubMoneyMine = { h1On: true, h1Fee: 5, pot: 300, potCash: 120, potMembers: 24, inClub: false, lines: [], eventsCharged: 0, eventsPaid: 0, owed: 0, note: 'n', payment: 'p', moneyBoxes: ${on}, moneyBoxNote: 'Sign up in the main dining room' };
MOCK.openPartnerOptions = function () { return { open: false, club: [] }; };
window.__n = 0;
MOCK.signUp = function () { window.__n++; window.__su = [].slice.call(arguments); return { ok: true, message: 'You are signed up.' }; };
`;
  const f = '/tmp/mem-signup-boxes-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
  for (const w of [390, 1280]) {
    const tag = (on ? 'boxes on' : 'boxes off') + ' ' + w;
    const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
    await page.waitForTimeout(2000);
    const id = await page.evaluate(() => window.__evId);
    await page.evaluate((id) => startSignup(id), id); await page.waitForSelector('#cmGo'); await page.waitForTimeout(600);
    const s = await page.evaluate(() => ({ skins: !!document.getElementById('skinsIn'), h1: !!document.getElementById('h1In'), text: document.getElementById('app').innerText,
      wide: document.documentElement.scrollWidth > innerWidth + 1 }));
    if (on) ok(s.skins && s.h1 && !/main dining room/.test(s.text), tag + ': both tick boxes shown');
    else ok(!s.skins && !s.h1 && /Skins and MGA Hole-in-One Club\s*Sign up in the main dining room/.test(s.text) && !/Payment collection/.test(s.text), tag + ': no tick boxes; says Sign up in the main dining room');
    ok(!s.wide, tag + ': no sideways scroll');
    if (shots && w) await page.screenshot({ path: path.join(shots, `signup-${on ? 'boxes-on' : 'dining-room'}-${w}.png`), fullPage: true });
    await page.click('#cmGo'); await page.waitForTimeout(800);
    const r = await page.evaluate(() => ({ n: window.__n, x: window.__su && window.__su[4] }));
    ok(r.n === 1 && r.x && r.x.skins === false && r.x.h1 === false, tag + ': Confirm signs up once, nothing charged for skins or Hole-in-One ' + JSON.stringify(r));
    await page.evaluate(() => go('player', 'm1')); await page.waitForTimeout(1200);
    const t = await page.evaluate(() => document.getElementById('app').innerText);
    // Brought up to date Dec 29 2026: this looked for the Hole-in-One Club line on My Results, which Kurt Lilley had taken off (via Kevin, Dec 16 and 17 2026).
    ok(!/tick it at Sign Up|Tick the box/.test(t), tag + ': My Results no longer carries the Hole-in-One Club sign-up line');
    ok(!errs.length, tag + ': no page errors ' + JSON.stringify(errs).slice(0, 200));
    await browser.close();
  }
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
