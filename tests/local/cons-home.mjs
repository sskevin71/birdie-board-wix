// SBS-004 (Dec 7 2026): consultant bar on /signature-brand-strategies (block bbs-cons1 in HOME_HTML).
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js HOME_HTML /tmp/home.html && node tests/local/cons-home.mjs /tmp/home.html
import fs from 'fs';
import os from 'os';
import path from 'path';
import { openClient } from './client-harness.mjs';
const html = process.argv[2]; if (!html) throw new Error('usage: cons-home.mjs <home.html>');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = fs.readFileSync(new URL('./cl-mocks.js', import.meta.url), 'utf8');
const EV = (i, t, d, org, client) => ({ id: 'e' + i, orgId: org, client, title: t, startDate: d, course: 'Sample Course', status: 'open' });
const cons = (owner) => ({ ok: true, owner, name: 'Sample consultant', brand: { title: 'Sample Brand Company', logoUrl: 'https://static.wixstatic.com/media/sample.png', primaryColor: '#0b2e1c', accentColor: '#c49a52' }, clientCount: 2,
  next: [EV(1, 'Spring Charity Golf Day', '2027-04-10T15:00:00Z', 'hfd', 'Sample charity')],
  events: [1, 2, 3, 4, 5, 6, 7, 8].map(i => EV(i, 'Sample event ' + i, '2027-0' + (i % 9 + 1) + '-10T15:00:00Z', i % 2 ? 'hfd' : 'third', i % 2 ? 'Sample charity' : 'Third client')), help: 2,
  clients: [{ id: 'hfd', title: 'Sample charity', logoUrl: '', next: EV(1, 'Spring Charity Golf Day', '2027-04-10T15:00:00Z', 'hfd', 'Sample charity'), eventCount: 4, status: 'active', admins: ['A'], page: '/hfd-golf-classic' }, { id: 'third', title: 'Third client', logoUrl: '', next: null, eventCount: 4, status: '1 draft event', admins: [], page: '' }] });
const CLIENT = { ok: true, owner: false, org: { id: 'hfd', title: 'Sample charity', logoUrl: '', status: 'active', charity: false, page: '/hfd-golf-classic' }, admins: ['Pat Sample', 'Lee Sample'], viewAs: [{ name: 'Pat Sample', email: 'pat@example.com' }, { name: 'Lee Sample', email: 'lee@example.com' }],
  events: [{ id: 'h1', title: 'Spring Charity Golf Day', startDate: '2027-04-10T15:00:00Z', course: 'Sample Course', status: 'open', canCopy: false }, { id: 'h2', title: 'Fall Scramble', startDate: '2026-10-03T15:00:00Z', course: 'Sample Course', status: 'complete', canCopy: true }, { id: 'h3', title: 'Board outing', startDate: null, course: '', status: 'draft', canCopy: false }] };
function mocks(which, c) { const f = path.join(os.tmpdir(), 'cons-mocks-' + which + '.js'); fs.writeFileSync(f, base + `\nCLIENT.${which} = JSON.parse(JSON.stringify(CLIENT.home)); CLIENT.${which}.cons = ${JSON.stringify(c)};\n`); return f; }
const cases = [['consultant', cons(false)], ['owner', cons(true)], ['visitor', null]];
for (const [who, c] of cases) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, mocks('c_' + who, c), 'c_' + who, w);
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => { const el = document.getElementById('bbsCons'); const main = document.getElementById('main');
    return { has: !!el && !el.hidden, before: !!el && el.nextElementSibling === main, tiles: el ? [...el.querySelectorAll('.cs-tile')].map(t => t.textContent.trim()) : [], foot: el ? el.textContent.includes('Powered by Birdie Board Solutions') : false,
      logo: !!(el && el.querySelector('img.cs-logo')), sideways: document.documentElement.scrollWidth > innerWidth + 1, minTap: el ? Math.min(...[...el.querySelectorAll('button')].map(b => b.getBoundingClientRect().height)) : 99, txt: el ? el.textContent : '' }; });
  const tag = who + ' ' + w;
  if (!c) { ok(!s.has, tag + ': no consultant bar, page as before'); ok(!s.sideways, tag + ': no sideways scroll'); }
  else {
    ok(s.has && s.before, tag + ': bar drawn above the home screen');
    ok(s.tiles.length === 6 && /My Clients/.test(s.tiles[0]) && /Pipeline/.test(s.tiles[1]) && /Add client/.test(s.tiles[2]) && !/coming/.test(s.tiles[2]) && /My Events/.test(s.tiles[3]) && /Library/.test(s.tiles[4]) && /Tell Kevin/.test(s.tiles[5]), tag + ': six tiles My Clients, Pipeline (DESK-004 step 4), Add client, My Events, Library, Tell Kevin');
    ok(s.logo && s.foot, tag + ': SBS logo large and Powered by Birdie Board Solutions at the foot');
    ok(/2 new help requests/.test(s.txt) && /8 events/.test(s.txt) && /Coming up:/.test(s.txt), tag + ': counts (events, help requests) and Coming up line');
    ok(who === 'owner' ? /viewing as the owner/.test(s.txt) : /Your clients/.test(s.txt), tag + ': sub line for ' + who);
    ok(!s.sideways && s.minTap >= 44, tag + ': no sideways scroll, taps 44 px or more (' + s.minTap + ')');
    await page.click('#bbsCons [data-cs="events"]'); await page.waitForTimeout(200);
    const rows = await page.$$eval('#bbsCons .cs-row', r => r.length);
    ok(rows === 6, tag + ': My Events opens 6 rows + Show all (' + rows + ')');
    await page.click('#bbsCons [data-cs="all"]'); await page.waitForTimeout(200);
    ok((await page.$$eval('#bbsCons .cs-row', r => r.length)) === 8, tag + ': Show all lists 8');
    await page.evaluate(() => { window.__go = null; addEventListener('message', e => { if ((e.data || {}).type === 'bbs-cons-go') window.__go = e.data; }); });
    await page.click('#bbsCons .cs-row'); await page.waitForTimeout(200);
    const go = await page.evaluate(() => window.__go);
    ok(go && go.org && go.event, tag + ': an event row asks the page to open it in My Event Center (' + JSON.stringify(go) + ')');
    await page.click('#bbsCons [data-cs="clients"]'); await page.waitForTimeout(200);
    const ct = await page.evaluate(() => { const g = document.getElementById('csClients'); return { n: g ? g.querySelectorAll('.cs-ct').length : 0, rows: document.querySelectorAll('#bbsCons .cs-row').length, txt: g ? g.textContent : '', side: document.documentElement.scrollWidth > innerWidth + 1, low: g ? [...g.querySelectorAll('.cs-ct')].filter(b => b.getBoundingClientRect().height < 44).length : 9 }; });
    ok(ct.n === 2 && ct.rows === 0 && /Sample charity/.test(ct.txt) && /Next: Apr 10, 2027/.test(ct.txt) && /No event dated yet/.test(ct.txt) && /1 draft event/.test(ct.txt) && /ST|TC/.test(ct.txt), tag + ': My Clients shows 2 client tiles (initials, next date, status), Events list shut');
    ok(!ct.side && !ct.low, tag + ': client tiles fit, 44 px or more');
    // SBS-005 piece 2: the tile opens the client's own screen inside the desk (the page answers bbs-cons-client)
    await page.evaluate((CL) => { window.__go = null; window.__cm = []; addEventListener('message', e => { const m = e.data || {};
      if (m.type === 'bbs-cons-client') { if (m.data) return; window.__cm.push(m); const d = m.org === 'hfd' ? CL : m.org === 'bayou-kids' ? Object.assign({}, CL, { org: Object.assign({}, CL.org, { id: 'bayou-kids', title: 'Bayou Kids', page: '' }), admins: [], events: [] }) : { ok: false, error: 'Consultants of this client only.' }; setTimeout(() => postMessage({ type: 'bbs-cons-client', org: m.org, data: JSON.parse(JSON.stringify(d)) }, '*'), 50); }
      else if (m.type === 'bbs-cons-add' || m.type === 'bbs-cons-copy') { window.__cm.push(m); setTimeout(() => postMessage({ type: 'bbs-cons-done', what: m.type === 'bbs-cons-copy' ? 'copy' : 'add', ok: !(m.patch && m.patch.title === 'Dup'), error: 'This group already has an event with that name and date.' }, '*'), 50); }
      else if (m.type === 'bbs-cons-page' || m.type === 'bbs-cons-viewas') window.__cm.push(m); }); }, CLIENT);
    await page.click('#csClients .cs-ct'); await page.waitForTimeout(300);
    const cs = await page.evaluate(() => { const el = document.getElementById('bbsCons'); return { go: window.__go, asked: window.__cm.map(m => m.type + ':' + m.org), txt: el.textContent, rows: el.querySelectorAll('.cs-er .cs-row').length, copy: el.querySelectorAll('[data-csy]').length, side: document.documentElement.scrollWidth > innerWidth + 1, low: [...el.querySelectorAll('button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent.trim()) }; });
    ok(!cs.go && cs.asked[0] === 'bbs-cons-client:hfd', tag + ': a client tile opens it inside the desk (asks bbs-cons-client hfd)');
    ok(/Sample charity/.test(cs.txt) && /Open in My Event Center/.test(cs.txt) && /Open its page/.test(cs.txt) && /Events \(3\)/.test(cs.txt) && cs.rows === 3 && /Admins/.test(cs.txt) && /Pat Sample, Lee Sample/.test(cs.txt) && !/@/.test(cs.txt), tag + ': client screen: name, Open buttons, 3 events, admins names only (no emails)');
    ok(cs.copy === 1 && /\+ New event/.test(cs.txt), tag + ': Copy only on the non-charity event (1), + New event');
    ok(!cs.side && !cs.low.length, tag + ': client screen fits, taps 44 px or more ' + cs.low.join(','));
    await page.click('#bbsCons .cs-er .cs-row'); await page.waitForTimeout(150);
    const g3 = await page.evaluate(() => window.__go);
    ok(g3 && g3.org === 'hfd' && g3.event === 'h1', tag + ': an event row opens it in My Event Center (' + JSON.stringify(g3) + ')');
    await page.click('#bbsCons [data-csp]'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => window.__cm.some(m => m.type === 'bbs-cons-page' && m.page === '/hfd-golf-classic')), tag + ': Open its page asks for /hfd-golf-classic');
    // SBS-007: View as buttons, one per admin with an email; a tap asks the page code to open My Event Center as that admin
    const vb = await page.evaluate(() => [...document.querySelectorAll('#bbsCons [data-csv]')].map(b => b.textContent.trim()));
    ok(vb.length === 2 && /View as Pat Sample/.test(vb[0]), tag + ': View as buttons for the two admins (' + vb.join(' | ') + ')');
    await page.click('#bbsCons [data-csv="1"]'); await page.waitForTimeout(100);
    const vm = await page.evaluate(() => window.__cm.filter(m => m.type === 'bbs-cons-viewas').pop());
    ok(vm && vm.org === 'hfd' && vm.email === 'lee@example.com' && vm.name === 'Lee Sample' && vm.owner === false, tag + ': View as Lee asks the page for hfd / lee@example.com (' + JSON.stringify(vm) + ')');
    await page.click('#bbsCons [data-cs="add1"]'); await page.waitForTimeout(100);
    await page.click('#bbsCons [data-cs="addsave"]'); await page.waitForTimeout(100);
    ok(/Give the event a name/.test(await page.textContent('#bbsCons')) && !(await page.evaluate(() => window.__cm.some(m => m.type === 'bbs-cons-add'))), tag + ': Add with no name: asks for a name, nothing sent');
    await page.fill('#csAddT', 'Fall Gala Golf'); await page.fill('#csAddD', '2027-10-02'); await page.fill('#csAddC', 'Sample Course');
    await page.click('#bbsCons [data-cs="addsave"]'); await page.waitForTimeout(400);
    const ad = await page.evaluate(() => ({ m: window.__cm.filter(m => m.type === 'bbs-cons-add').pop(), n: window.__cm.filter(m => m.type === 'bbs-cons-client').length, txt: document.getElementById('bbsCons').textContent }));
    ok(ad.m && ad.m.org === 'hfd' && ad.m.patch.title === 'Fall Gala Golf' && ad.m.patch.startDate === '2027-10-02' && ad.m.patch.course === 'Sample Course', tag + ': Add event sends bbs-cons-add with name, date, course');
    ok(ad.n === 2 && /Event added as a draft/.test(ad.txt), tag + ': after the save the client reloads and says Event added as a draft');
    await page.click('#bbsCons [data-cs="add1"]'); await page.fill('#csAddT', 'Dup'); await page.click('#bbsCons [data-cs="addsave"]'); await page.waitForTimeout(300);
    ok(/already has an event with that name and date/.test(await page.textContent('#bbsCons')), tag + ': a refused save shows the backend reason');
    await page.click('#bbsCons [data-cs="cancel"]'); await page.click('#bbsCons [data-csy]'); await page.waitForTimeout(100);
    await page.click('#bbsCons [data-cs="copysave"]'); await page.waitForTimeout(100);
    ok(/Pick the new date/.test(await page.textContent('#bbsCons')), tag + ': Copy with no date: asks for the date');
    await page.fill('#csCpDate', '2027-11-06'); await page.click('#bbsCons [data-cs="copysave"]'); await page.waitForTimeout(400);
    const cp = await page.evaluate(() => ({ m: window.__cm.filter(m => m.type === 'bbs-cons-copy').pop(), txt: document.getElementById('bbsCons').textContent }));
    ok(cp.m && cp.m.org === 'hfd' && cp.m.event === 'h2' && cp.m.date === '2027-11-06' && /Copied as a draft/.test(cp.txt), tag + ': Copy sends event h2 and the date, says Copied as a draft');
    await page.click('#bbsCons [data-cs="clients"]'); await page.waitForTimeout(150);
    ok((await page.$$eval('#csClients .cs-ct', r => r.length)) === 2, tag + ': ← My Clients goes back to the client tiles');
    await page.click('#csClients .cs-ct:nth-child(2)'); await page.waitForTimeout(300);
    ok(/Consultants of this client only/.test(await page.textContent('#bbsCons')), tag + ': a client the backend refuses shows its reason');
    await page.click('#bbsCons [data-cs="clients"]'); await page.waitForTimeout(150);
    // SBS-006: Add client form
    await page.evaluate(() => { window.__ac = []; addEventListener('message', e => { const m = e.data || {}; if (m.type !== 'bbs-cons-addclient') return; window.__ac.push(m);
      setTimeout(() => postMessage(m.patch.name === 'Taken Name' ? { type: 'bbs-cons-added', ok: false, error: 'You already have a client with that name.' } : { type: 'bbs-cons-added', ok: true, id: 'bayou-kids', title: m.patch.name, eventId: 'ev9' }, '*'), 50); }); });
    await page.click('#bbsCons [data-cs="add"]'); await page.waitForTimeout(150);
    const af = await page.evaluate(() => { const el = document.getElementById('csAdd'); return { has: !!el, txt: el ? el.textContent : '', admins: el ? el.querySelectorAll('.csAN').length : 0, side: document.documentElement.scrollWidth > innerWidth + 1, low: el ? [...el.querySelectorAll('button,input,select')].filter(b => b.getBoundingClientRect().height < 44).length : 9, focus: document.activeElement && document.activeElement.id }; });
    ok(af.has && af.admins === 2 && /nothing is sent until Kevin says/.test(af.txt) && /hidden from Google/.test(af.txt) && af.focus === 'csCN', tag + ': Add client opens the form (2 admin rows, invites held note, focus on name)');
    ok(!af.side && !af.low, tag + ': Add client form fits, every box and button 44 px or more');
    await page.fill('#csCN', 'Bayou Kids'); await page.fill('#csCC', 'Pat Sample');
    await page.click('#bbsCons [data-cs="clsave"]'); await page.waitForTimeout(150);
    ok(/Pick the kind of client/.test(await page.textContent('#bbsCons')) && (await page.inputValue('#csCN')) === 'Bayou Kids' && !(await page.evaluate(() => window.__ac.length)), tag + ': no kind: asks for it, keeps what was typed, nothing sent');
    await page.selectOption('#csCK', 'charity'); await page.fill('#csAdd .csAN >> nth=0', 'Lee Sample'); await page.fill('#csAdd .csAE >> nth=0', 'lee@example.com');
    await page.click('#bbsCons [data-cs="admore"]'); await page.waitForTimeout(100);
    ok((await page.$$eval('#csAdd .csAN', r => r.length)) === 3 && (await page.inputValue('#csAdd .csAE >> nth=0')) === 'lee@example.com' && (await page.inputValue('#csCK')) === 'charity', tag + ': + Another admin adds a row and keeps what was typed');
    await page.fill('#csCN', 'Taken Name'); await page.click('#bbsCons [data-cs="clsave"]'); await page.waitForTimeout(300);
    ok(/already have a client with that name/.test(await page.textContent('#bbsCons')) && (await page.inputValue('#csCC')) === 'Pat Sample', tag + ': a refused add shows the reason and keeps the form');
    await page.fill('#csCN', 'Bayou Kids'); await page.click('#bbsCons [data-cs="clsave"]'); await page.waitForTimeout(400);
    const sent = await page.evaluate(() => window.__ac.pop());
    ok(sent && sent.patch.name === 'Bayou Kids' && sent.patch.type === 'charity' && sent.patch.contactName === 'Pat Sample' && sent.patch.admins[0].email === 'lee@example.com' && sent.patch.admins.length === 3, tag + ': Add client sends name, kind, contact and admins');
    const after = await page.evaluate(() => ({ asked: window.__cm.filter(m => m.type === 'bbs-cons-client').pop(), txt: document.getElementById('bbsCons').textContent }));
    ok(after.asked && after.asked.org === 'bayou-kids' && /Client added/.test(after.txt), tag + ': after adding, the desk opens the new client and says Client added');
    await page.click('#bbsCons [data-cs="clients"]'); await page.waitForTimeout(150);
    ok((await page.$$eval('#csClients .cs-ct', r => r.length)) === 3, tag + ': the new client is a tile under My Clients');
    const ev = await page.$$('.evcard'); if (ev.length) { await ev[0].click(); await page.waitForTimeout(300);
      ok(await page.evaluate(() => { const el = document.getElementById('bbsCons'); return !el || el.hidden; }), tag + ': bar hidden on an event screen'); }
  }
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
