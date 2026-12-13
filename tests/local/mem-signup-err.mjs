// Site test, Dec 13 2026: a member's Confirm Sign Up on a team event (tee choice, skins) must call signUp once and show the
// server's reason when it fails (it used to show nothing). usage: node tests/local/mem-signup-err.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const extra = `
MOCK.listSignups = MOCK.listSignups.map(function (e, i) { return i === 1 ? Object.assign({}, e, { teamSize: 2, partnerHandicapLimit: 8, playersChooseTee: true, tees: [{ title: 'White', courseHandicap: 3, playsTo: 2 }, { title: 'Gold', courseHandicap: 1, playsTo: 0 }], myTee: 'White', skins: { game: 'gross', buyIn: 40, optIn: true } }) : e; });
window.__evId = MOCK.listSignups[1]._id;
MOCK.partnerOptions = [{ _id: 'mB', label: 'Sample, Partner — MGA Competition Handicap 6', playsTo: 6 }];
MOCK.clubMoneyQuote = function () { return { skinsOffered: true, h1Offered: false, skinsRate: 40, days: 1, text: '' }; };
MOCK.openPartnerOptions = function () { return { open: false, club: [] }; };
MOCK.teamPickInfo = function () { return { limit: 8, teamSize: 2, me: 2, teams: [] }; };
window.__n = 0;
MOCK.signUp = function () { window.__n++; window.__su = [].slice.call(arguments); if (window.__fail) throw new Error('Not on this organization\\'s roster.'); return { ok: true, message: 'You are signed up.' }; };
`;
const f = '/tmp/mem-signup-err-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2000);
  const id = await page.evaluate(() => window.__evId);
  await page.evaluate(() => { window.__fail = true; });
  await page.evaluate((id) => startSignup(id), id); await page.waitForTimeout(1500);
  await page.selectOption('#p0', 'mB'); await page.check('#skinsIn'); await page.click('#cmGo'); await page.waitForTimeout(1000);
  let s = await page.evaluate(() => ({ msg: (document.querySelector('#msg') || {}).textContent, go: !!document.getElementById('cmGo') && !document.getElementById('cmGo').disabled, n: window.__n }));
  ok(/roster/.test(s.msg || '') && s.go && s.n === 1, w + ': a failed sign-up shows the reason and the button works again ' + JSON.stringify(s));
  await page.evaluate(() => { window.__fail = false; window.__n = 0; });
  await page.click('#cmGo'); await page.waitForTimeout(1000);
  s = await page.evaluate(() => ({ text: document.getElementById('app').innerText.slice(0, 60), n: window.__n, args: window.__su }));
  ok(/You're in/.test(s.text) && s.n === 1 && JSON.stringify(s.args[1]) === '["mB"]' && s.args[2] === null && s.args[3] === 'White' && s.args[4].skins === true, w + ': then it signs up once with the partner, tee and skins ' + JSON.stringify(s));
  ok(!errs.length, w + ': no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
