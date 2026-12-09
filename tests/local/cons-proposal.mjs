// DESK-004 step 3 (Dec 9 2026): the desk's proposal and agreement draft on the consultant's client screen
// (src/backend/proposal.js + block bbs-cons1 on /signature-brand-strategies). Made-up data only.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js HOME_HTML /tmp/home.html && node tests/local/cons-proposal.mjs /tmp/home.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { feeCalc, propOf, cleanProposal, proposalText, SERVICES, SERVICES_DEFAULT, ROUTES } from '../../src/backend/proposal.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const err = f => { try { f(); return ''; } catch (e) { return e.message; } };

// Rules (the desk's own)
ok(feeCalc(144, { perGolfer: 5 }) === 720 && feeCalc(144, { perGolfer: 5, min: 1000 }) === 1000 && feeCalc(144, { perGolfer: 5, cap: 500 }) === 500 && feeCalc(144, {}) === 0, 'technology fee: per golfer x golfers, minimum, cap, none without a rate');
const p0 = propOf(null);
ok(p0.services.join() === SERVICES_DEFAULT.join() && p0.validDays === 30 && p0.route === 'A' && p0.fee === '' && SERVICES.length === 12, 'nothing saved: the desk defaults (11 services, 30 days, card route)');
ok(propOf({ services: ['plan', 'nope'], route: 'Z', validDays: 999, fee: '-5' }).services.join() === 'plan' && propOf({ route: 'Z' }).route === 'A' && propOf({ validDays: 999 }).validDays === 365 && propOf({ fee: '-5' }).fee === '', 'unknown service, route, too many days, a negative fee: cleaned');
ok(/deposit is more/.test(err(() => cleanProposal({ fee: 1000, deposit: 2000 }))) && /minimum is more/.test(err(() => cleanProposal({ techFee: { perGolfer: 5, min: 900, cap: 500 } }))), 'deposit over fee, minimum over cap: refused in plain words');
const ctx = { brand: { name: 'Sample Consulting', tagline: 'Golf days, start to finish', email: 'hello@example.com' }, org: 'Sample Charity', event: { title: 'Sample Golf Classic', date: '2027-05-17T15:00:00Z', course: 'Sample Oaks', format: '4-person scramble', fieldSize: 120, cause: 'Sample Youth Fund' }, today: '2026-12-09' };
let d = proposalText({ ...ctx, proposal: { fee: 3000, deposit: 1000, depositDue: '2027-01-15', techFee: { perGolfer: 10, min: 1500, coveredBy: 'Scoring / Live Leaderboard' } } });
ok(d.tech === 1500 && d.golfers === 120, 'draft: 120 golfers x $10 = $1,200, minimum $1,500');
ok(/^PROPOSAL AND AGREEMENT \(DRAFT\)\nSample Consulting · Golf days, start to finish\n/.test(d.text) && /Event: Sample Golf Classic · Mon, May 17, 2027 · Sample Oaks · 4-person scramble, 120 golfers/.test(d.text) && /Proceeds go to: Sample Youth Fund/.test(d.text) && /Date of this draft: Wed, Dec 9, 2026/.test(d.text), 'draft: heading, event line, cause, today');
ok(/fee for this event is \$3,000, paid by Sample Charity directly to Sample Consulting/.test(d.text) && /A \$1,000 deposit is due Fri, Jan 15, 2027; the balance of \$2,000 is due after the event/.test(d.text), 'draft: consulting fee, deposit and balance');
ok(/Event technology by Birdie Board Solutions \(event website, registration, sponsor sign-up, donations, live leaderboard, results and recap\): \$1,500 technology fee, covered by the Scoring \/ Live Leaderboard sponsorship, not by Sample Charity\./.test(d.text), 'draft: the technology fee line with the amount (K-SBS-10)');
ok(d.text.split('\n').filter(l => /^• /.test(l)).length === 11 + 4 + 4 && /Accepted for Sample Charity: _/.test(d.text) && /\nSample Consulting · hello@example\.com$/.test(d.text), 'draft: 11 services, who pays what, terms, signature lines, contact line');
d = proposalText({ org: 'Sample Charity', proposal: {}, today: '2026-12-09' });
ok(/\[fee to set\]/.test(d.text) && /technology fee to confirm, covered by a sponsorship, such as the Scoring \/ Live Leaderboard sponsor/.test(d.text) && /date to confirm · course to confirm · 4-person scramble, 144 golfers/.test(d.text) && /Payment is due \[due date to set\]/.test(d.text), 'draft with nothing set: the desk\'s blanks (fee to set, technology fee to confirm, 144 golfers)');
ok(/QR code, Zelle/.test(proposalText({ ...ctx, proposal: { route: 'B' } }).text) && !/Stripe/.test(proposalText({ ...ctx, proposal: { route: 'B' } }).text), 'payment route B words');

// Screen
const html = process.argv[2];
if (html) {
  const base = fs.readFileSync(new URL('./cl-mocks.js', import.meta.url), 'utf8');
  const cons = { ok: true, owner: false, name: 'Sample consultant', brand: { title: 'Sample Brand Company', logoUrl: '', primaryColor: '', accentColor: '' }, clientCount: 1, next: [], events: [], help: 0,
    clients: [{ id: 'hfd', title: 'Sample charity', logoUrl: '', next: null, eventCount: 1, status: 'active', admins: [], page: '' }] };
  const prop = s => { const p = propOf(s); const t = proposalText({ ...ctx, proposal: p }); return { saved: p, hasSaved: !!s, text: t.text, tech: t.tech, golfers: t.golfers, eventTitle: 'Sample Golf Classic', services: SERVICES, routes: ROUTES }; };
  const CL = { ok: true, owner: false, org: { id: 'hfd', title: 'Sample charity', logoUrl: '', status: 'active', charity: true, page: '' }, admins: ['Pat Sample'], viewAs: [], events: [{ id: 'h1', title: 'Sample Golf Classic', startDate: '2027-05-17T15:00:00Z', course: 'Sample Oaks', status: 'open', canCopy: false }], proposal: prop(null) };
  const f = path.join(os.tmpdir(), 'cons-prop-mocks.js');
  fs.writeFileSync(f, base + '\nCLIENT.c_pr = JSON.parse(JSON.stringify(CLIENT.home)); CLIENT.c_pr.cons = ' + JSON.stringify(cons) + ';\n');
  for (const w of [390, 1280]) {
    const tag = 'consultant ' + w;
    const { browser, page, errs } = await openClient(html, f, 'c_pr', w);
    await page.waitForTimeout(400);
    await page.exposeFunction('__prop', (patch, sent) => { const p = cleanProposal(patch, 'Sample consultant'); if (sent === true) p.sentAt = '2026-12-09'; if (sent === false) p.sentAt = ''; return { ok: true, proposal: prop(p), stage: sent === true ? 'proposal' : '' }; });
    await page.evaluate((CL) => { window.__pm = []; addEventListener('message', async e => { const m = e.data || {};
      if (m.type === 'bbs-cons-client' && !m.data) postMessage({ type: 'bbs-cons-client', org: m.org, data: JSON.parse(JSON.stringify(CL)) }, '*');
      if (m.type === 'bbs-cons-prop') { window.__pm.push(m); const r = await window.__prop(m.patch, m.sent); postMessage(Object.assign({ type: 'bbs-cons-proped', org: m.org, sent: m.sent }, r), '*'); } }); }, CL);
    await page.click('#bbsCons [data-cs="clients"]'); await page.waitForTimeout(200);
    await page.click('#bbsCons [data-csc="hfd"]'); await page.waitForTimeout(400);
    let s = await page.evaluate(() => { const d = document.getElementById('csProp'); return { has: !!d, open: d && d.open, sum: d && d.querySelector('summary').textContent }; });
    ok(s.has && !s.open && /Proposal and agreement/.test(s.sum) && /Draft/.test(s.sum), tag + ': client screen has a shut Proposal and agreement bar ' + JSON.stringify(s));
    await page.click('#csProp summary'); await page.waitForTimeout(200);
    s = await page.evaluate(() => ({ svc: document.querySelectorAll('[data-prsvc]').length, on: document.querySelectorAll('[data-prsvc]:checked').length, txt: document.getElementById('prTxt').value, side: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll('#csProp input:not([type=checkbox]),#csProp select,#csProp button')].filter(x => x.offsetHeight < 44).length }));
    ok(s.svc === 12 && s.on === 11 && /\[fee to set\]/.test(s.txt) && /technology fee to confirm/.test(s.txt) && !s.side && s.small === 0, tag + ': 12 services (11 ticked), the draft shows, no sideways scroll, boxes 44 px ' + JSON.stringify({ ...s, txt: '' }));
    await page.fill('#prFee', '3000'); await page.fill('#prPer', '10'); await page.fill('#prMin', '1500'); await page.fill('#prCov', 'Scoring / Live Leaderboard');
    await page.click('[data-prsvc="auction"]'); await page.click('#prSave'); await page.waitForTimeout(400);
    s = await page.evaluate(() => ({ m: window.__pm[window.__pm.length - 1], txt: document.getElementById('prTxt').value, msg: (document.getElementById('prMsg') || {}).textContent, open: document.getElementById('csProp').open, sum: document.querySelector('#csProp summary').textContent }));
    ok(s.m.org === 'hfd' && s.m.patch.fee === '3000' && s.m.patch.techFee.perGolfer === '10' && s.m.patch.services.length === 12 && s.m.sent === undefined, tag + ': Save sends the form to the page (bbs-cons-prop)');
    ok(/\$3,000, paid by Sample Charity/.test(s.txt) && /\$1,500 technology fee, covered by the Scoring \/ Live Leaderboard sponsorship/.test(s.txt) && /Silent auction and raffle/.test(s.txt) && /^Saved/.test(s.msg) && s.open && /Draft saved/.test(s.sum), tag + ': the draft updates (fee, technology fee, auction), bar stays open');
    await page.click('#prSent'); await page.waitForTimeout(400);
    s = await page.evaluate(() => ({ m: window.__pm[window.__pm.length - 1], msg: document.getElementById('prMsg').textContent, sum: document.querySelector('#csProp summary').textContent, undo: !!document.getElementById('prUnsent') }));
    ok(s.m.sent === true && /Recorded as sent today/.test(s.msg) && /Proposal sent/.test(s.msg) && /Sent Dec 9, 2026/.test(s.sum) && s.undo, tag + ': I sent it today records the date (and the Lead move), Undo shows');
    await page.click('#prCopy'); await page.waitForTimeout(300);
    ok(/Copied|Select the draft/.test(await page.$eval('#prMsg', e => e.textContent)), tag + ': Copy the proposal answers');
    ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), tag + ': no sideways scroll at the end');
    ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
    await browser.close();
  }
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
