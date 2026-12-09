// DESK-004 step 2, second half (Dec 9 2026): the sponsor outreach list on Sheldra's desk (src/backend/outreach.js + block
// bbs-cons1 on /signature-brand-strategies): Library → Sponsors & donors → Add to outreach list (for the client picked under
// Working on client), and the client screen's '📣 Sponsor outreach list' bar with Remove. Made-up data only; nothing is sent.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js HOME_HTML /tmp/home.html && node tests/local/cons-outreach.mjs /tmp/home.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { outreachLine, outreachList, outreachAdd, outreachRemove, OUTREACH_MAX, OUTREACH_STATUS } from '../../src/backend/outreach.js';
import { libraryAnswer } from '../../src/backend/consLibrary.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e.message); } };

// Rules
const SP = { _id: 'lib-sample-co-sponsor-s1', consultancyId: 'sample-co', kind: 'sponsor', name: 'Sample Bank', data: { ind: 'Banking', route: 'https://example.com/sponsor', tier: 'Title', evs: 'Sample Classic 2026', src: ['https://example.com/list', 'http://not-https.example'] } };
const SP2 = { _id: 'lib-sample-co-sponsor-s2', consultancyId: 'sample-co', kind: 'sponsor', name: 'Sample Grocer', data: { ind: 'Grocery', route: 'to confirm' } };
const l1 = outreachLine(SP, Date.UTC(2026, 11, 9));
ok(l1.libId === SP._id && l1.name === 'Sample Bank' && l1.ind === 'Banking' && l1.route === 'https://example.com/sponsor' && l1.seen === 'Title · Sample Classic 2026' && l1.status === OUTREACH_STATUS && l1.addedAt === '2026-12-09T00:00:00.000Z', 'line: the desk\'s fields (name, industry, route, seen, status draft)');
ok(l1.src.length === 1 && l1.src[0] === 'https://example.com/list', 'line: only https sources kept');
ok(throws(() => outreachLine({ _id: 'x', kind: 'person', name: 'Sam' }), /Only a sponsor/) && throws(() => outreachLine(null), /Only a sponsor/), 'line: a person or nothing is refused');
let L = outreachAdd([], l1, 'Sample consultant');
L = outreachAdd(L, outreachLine(SP2), 'Sample consultant');
ok(L.length === 2 && L[0].by === 'Sample consultant', 'add: two companies, who added kept');
L = outreachAdd(L, l1, 'Kevin');
ok(L.length === 2 && L[1].libId === SP._id && L[1].by === 'Kevin', 'add again: the same sponsor is never listed twice (moves to the end)');
ok(outreachRemove(L, SP2._id).length === 1 && outreachRemove(L, 'nope').length === 2, 'remove: one off; an unknown id changes nothing');
ok(outreachList([{ libId: '', name: 'x' }, null, { libId: 'a', name: 'A', src: ['javascript:alert(1)'] }]).length === 1 && outreachList([{ libId: 'a', name: 'A', src: ['javascript:x'] }])[0].src.length === 0, 'list: bad entries dropped, unsafe links dropped');
ok(throws(() => outreachAdd(new Array(OUTREACH_MAX).fill(0).map((_, i) => ({ libId: 'x' + i, name: 'N' + i })), l1, ''), /full/), 'add: refused when the list is full');

// Screen
const html = process.argv[2];
if (html) {
  const base = fs.readFileSync(new URL('./cl-mocks.js', import.meta.url), 'utf8');
  const cons = { ok: true, owner: false, name: 'Sample consultant', brand: { title: 'Sample Brand Company', logoUrl: '', primaryColor: '', accentColor: '' }, clientCount: 2, next: [], events: [], help: 0,
    clients: [{ id: 'cl-a', title: 'Sample charity', logoUrl: '', next: null, eventCount: 1, status: 'active', admins: [], page: '' }, { id: 'cl-b', title: 'Sample outing', logoUrl: '', next: null, eventCount: 0, status: 'setup', admins: [], page: '' }]};
  const ROWS = [SP, SP2, { _id: 'lib-sample-co-person-p1', consultancyId: 'sample-co', kind: 'person', name: 'Pat Sample', data: { t: 'Coordinator' } }];
  const f = path.join(os.tmpdir(), 'cons-out-mocks.js');
  fs.writeFileSync(f, base + '\nCLIENT.c_out = JSON.parse(JSON.stringify(CLIENT.home)); CLIENT.c_out.cons = ' + JSON.stringify(cons) + ';\n');
  for (const w of [390, 1280]) {
    const tag = w + '';
    const { browser, page, errs } = await openClient(html, f, 'c_out', w);
    await page.waitForTimeout(400);
    const store = { 'cl-a': [], 'cl-b': [] }, sent = [];
    await page.exposeFunction('__lib', o => libraryAnswer(ROWS, o));
    await page.exposeFunction('__out', m => { sent.push(m); const row = ROWS.find(r => r._id === m.libId);
      if (m.action === 'add') { if (!row) return { ok: false, error: 'Sponsor not found in your Library.' }; const ln = outreachLine(row); store[m.org] = outreachAdd(store[m.org], ln, 'Sample consultant'); return { ok: true, outreach: store[m.org], name: ln.name }; }
      store[m.org] = outreachRemove(store[m.org], m.libId); return { ok: true, outreach: store[m.org], name: '' }; });
    await page.exposeFunction('__client', org => ({ ok: true, owner: false, org: { id: org, title: org === 'cl-a' ? 'Sample charity' : 'Sample outing', logoUrl: '', status: 'active', charity: true, page: '' }, admins: [], viewAs: [], events: [], proposal: null, outreach: store[org] }));
    await page.evaluate(() => addEventListener('message', async e => { const m = e.data || {};
      if (m.type === 'bbs-cons-lib' && m.opts) postMessage({ type: 'bbs-cons-lib', data: await window.__lib(m.opts) }, '*');
      if (m.type === 'bbs-cons-out') postMessage(Object.assign({ type: 'bbs-cons-outed', org: m.org, action: m.action }, await window.__out(m)), '*');
      if (m.type === 'bbs-cons-client' && !m.data) postMessage({ type: 'bbs-cons-client', org: m.org, data: await window.__client(m.org) }, '*'); }));
    // Library → Sponsors & donors
    await page.click('#bbsCons [data-cs="library"]'); await page.waitForTimeout(400);
    let s = await page.evaluate(() => { const sel = document.getElementById('csLcl'); return { sel: sel ? [...sel.options].map(o => o.textContent).join('|') : '', v: sel && sel.value }; });
    ok(s.sel === 'Sample charity|Sample outing' && s.v === 'cl-a', tag + ': Working on client lists her clients, first one picked');
    await page.click('#csLtabs [data-cslt="sponsors"]'); await page.waitForTimeout(400);
    s = await page.evaluate(() => ({ n: document.querySelectorAll('#csLout [data-csout]').length, rows: document.querySelectorAll('#csLout details').length }));
    ok(s.rows === 2 && s.n === 2, tag + ': each sponsor row has Add to outreach list (' + s.n + ')');
    await page.click('#csLout details:nth-of-type(1) summary'); await page.waitForTimeout(150);
    const bh = await page.$eval('#csLout details:nth-of-type(1) [data-csout]', b => b.offsetHeight);
    ok(bh >= 44, tag + ': button 44 px tall (' + bh + ')');
    await page.click('#csLout details:nth-of-type(1) [data-csout]'); await page.waitForTimeout(400);
    s = await page.evaluate(() => (document.getElementById('csLomsg') || {}).textContent || '');
    ok(sent.length === 1 && sent[0].org === 'cl-a' && sent[0].action === 'add' && sent[0].libId === SP._id && /Sample Bank added to Sample charity's sponsor outreach list \(draft, nothing sent\)/.test(s), tag + ': Add sends the sponsor id only and says so: ' + s);
    await page.selectOption('#csLcl', 'cl-b'); await page.click('#csLout details:nth-of-type(2) summary'); await page.waitForTimeout(150);
    await page.click('#csLout details:nth-of-type(2) [data-csout]'); await page.waitForTimeout(400);
    ok(sent[1].org === 'cl-b' && sent[1].libId === SP2._id && store['cl-b'].length === 1 && store['cl-a'].length === 1, tag + ': Working on client switches which client gets it');
    ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), tag + ': Library: no sideways scroll');
    // Client screen
    await page.click('#bbsCons [data-cs="library"]'); await page.waitForTimeout(200);
    await page.click('#bbsCons [data-cs="clients"]'); await page.waitForTimeout(200);
    await page.click('#bbsCons [data-csc="cl-a"]'); await page.waitForTimeout(500);
    s = await page.evaluate(() => { const d = document.getElementById('csOut'); return { has: !!d, open: d && d.open, sum: d && d.querySelector('summary').textContent }; });
    ok(s.has && !s.open && /Sponsor outreach list/.test(s.sum) && /1 company · drafts/.test(s.sum), tag + ': client screen has a shut outreach bar ' + JSON.stringify(s));
    await page.click('#csOut summary'); await page.waitForTimeout(200);
    s = await page.evaluate(() => ({ txt: document.getElementById('csOut').textContent, link: (document.querySelector('#csOut .cs-orow a') || {}).href, rm: document.querySelectorAll('#csOut [data-csorm]').length, side: document.documentElement.scrollWidth > innerWidth + 1 }));
    ok(/Sample Bank/.test(s.txt) && /Draft · not contacted/.test(s.txt) && /Banking · Title · Sample Classic 2026/.test(s.txt) && s.link === 'https://example.com/sponsor' && s.rm === 1 && /Nothing is sent from here/.test(s.txt) && !s.side, tag + ': the line shows name, status, industry, seen, route link, Remove');
    await page.click('#csOut [data-csorm]'); await page.waitForTimeout(400);
    s = await page.evaluate(() => ({ sum: document.querySelector('#csOut summary').textContent, open: document.getElementById('csOut').open, msg: (document.getElementById('csOmsg') || {}).textContent, txt: document.getElementById('csOut').textContent }));
    ok(sent[2].action === 'remove' && sent[2].org === 'cl-a' && /0 companies/.test(s.sum) && s.open && s.msg === 'Removed.' && /Nothing yet/.test(s.txt), tag + ': Remove takes it off, bar stays open, empty words show');
    ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
    await browser.close();
  }
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
