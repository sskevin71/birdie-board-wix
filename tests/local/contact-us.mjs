// Contact us (Kevin, Dec 6 2026): backend routing (src/backend/contactUs.js) and the Custom Code add-on
// (docs/custom-code/contact-us-addon.html) on top of the live Tell Kevin snippet. usage: node tests/local/contact-us.mjs
import { readFileSync } from 'fs';
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { contactRoute, contactRow } from '../../src/backend/contactUs.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// backend
const mem = { w: 'wm1', r: 'row1', o: 'sterling-mga', n: 'Pat Sample', e: 'pat@example.com', b: '' };
ok(contactRoute(mem, { text: 'x' }) === null, 'no contact flag (old button): plain Tell Kevin');
let r = contactRoute(mem, { contact: 1, club: 'other' });
ok(r && r.orgId === 'sterling-mga' && r.memberId === 'row1' && r.memberName === 'Pat Sample', 'signed-in Sterling MGA member: his own thread on the board chat (group from his row, not the page)');
ok(contactRoute({ ...mem, o: 'other-club' }, { contact: 1, club: 'sterling-mga' }) === null, 'signed-in member of another group: Tell Kevin even on the club link');
r = contactRoute(null, { contact: 1, club: 'Sterling-MGA', name: 'Visitor Vic' });
ok(r && r.orgId === 'sterling-mga' && r.memberId === 'contact' && /Visitor Vic \(not signed in\)/.test(r.who), 'signed out on the club link: the board\'s Contact us thread');
ok(contactRoute(null, { contact: 1, club: 'acme' }) === null && contactRoute(null, { contact: 1 }) === null, 'signed out, other or no club: Tell Kevin');
const row = contactRow(r, 'Is the course open?', { email: 'v@example.com', at: new Date(0) });
ok(row.organizationId === 'sterling-mga' && row.fromBoard === false && row.seenByBoard === false && row.text === 'Visitor Vic (not signed in) <v@example.com>: Is the course open?', 'visitor row: name, email and text, unread for the board');
const row2 = contactRow(contactRoute(mem, { contact: 1 }), 'Hi');
ok(row2.memberId === 'row1' && row2.text === 'Hi' && row2.by === 'Pat Sample', 'member row: same shape as Message the board');

// front end: live snippet + add-on
const live = readFileSync(new URL('./tellkevin-live-snippet.js', import.meta.url), 'utf8');
const addon = readFileSync(new URL('../../docs/custom-code/contact-us-addon.html', import.meta.url), 'utf8').match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];
const tok = (o) => Buffer.from(JSON.stringify({ o, n: 'Pat Sample', x: Date.now() + 1e9 })).toString('base64url') + '.sig';
const browser = await chromium.launch();
async function run(label, { search = '', o = null, addOn = true }) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route('https://example.test/**', rt => rt.request().url().includes('_functions') ? rt.fulfill({ contentType: 'application/json', body: '{"ok":true}' }) : rt.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Members | BBS</title><body><p>page</p></body>' }));
  await page.goto('https://example.test/members' + search);
  if (o) await page.evaluate(t => localStorage.setItem('wixCode.bbsTellTok', JSON.stringify(t)), tok(o));
  await page.evaluate(`(function(){${live}})()`);
  if (addOn) await page.evaluate(`(function(){${addon}})()`);
  const posted = [];
  page.on('request', q => { if (q.url().includes('/_functions/tellKevin')) posted.push(JSON.parse(q.postData())); });
  await page.waitForTimeout(1300);
  const lab = (await page.textContent('#bbsTk')).trim();
  await page.click('#bbsTk'); await page.fill('#bbsTkP textarea', 'hello');
  const h3 = (await page.textContent('#bbsTkP h3')).trim(), sendTxt = (await page.textContent('#bbsTkP .send')).trim();
  await page.click('#bbsTkP .send'); await page.waitForTimeout(900);
  const st = (await page.textContent('#bbsTkP .st')).trim();
  await page.close();
  return { lab, h3, sendTxt, st, body: posted[0] || null };
}
// Dec 15 2026: on the Sterling MGA (signed-in member or club link) the add-on hides the floating Tell Kevin button: each
// Sterling MGA screen has its own Ask the Board button now (block bbs-askb). Everyone else keeps Tell Kevin as today.
async function shown(opts) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route('https://example.test/**', rt => rt.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Members | BBS</title><body><p>page</p></body>' }));
  await page.goto('https://example.test/members' + (opts.search || ''));
  if (opts.o) await page.evaluate(t => localStorage.setItem('wixCode.bbsTellTok', JSON.stringify(t)), tok(opts.o));
  await page.evaluate(`(function(){${live}})()`);
  if (opts.addOn !== false) await page.evaluate(`(function(){${addon}})()`);
  await page.waitForTimeout(1300);
  const v = await page.evaluate(() => { const b = document.getElementById('bbsTk'); return !!b && getComputedStyle(b).display !== 'none'; });
  await page.close(); return v;
}
ok(!(await shown({ o: 'sterling-mga' })), 'signed-in Sterling MGA member: floating Tell Kevin hidden (Ask the Board is in the app)');
ok(!(await shown({ search: '?club=sterling-mga' })), 'club link, signed out: floating Tell Kevin hidden');
ok(await shown({ search: '?club=sterling-mga', o: 'other-club' }), 'another group\'s member on the club link: Tell Kevin stays');
ok(await shown({}), 'visitor on the home page: Tell Kevin stays');
ok(await shown({ o: 'sterling-mga', addOn: false }), 'without the add-on the live button is as today');
let x = await run('visitor', {});
ok(x.lab === 'Tell Kevin' && x.body && !x.body.contact && /Kevin will see it/.test(x.st), 'visitor on the home page: Tell Kevin sends as today');
await browser.close();
console.log(bad ? `FAIL ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
