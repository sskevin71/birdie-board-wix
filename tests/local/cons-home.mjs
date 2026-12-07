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
    ok(s.tiles.length === 5 && /My Clients/.test(s.tiles[0]) && /Add client/.test(s.tiles[1]) && /My Events/.test(s.tiles[2]) && /Library/.test(s.tiles[3]) && /Tell Kevin/.test(s.tiles[4]), tag + ': five tiles My Clients, Add client, My Events, Library, Tell Kevin');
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
    await page.evaluate(() => { window.__go = null; });
    await page.click('#csClients .cs-ct'); await page.waitForTimeout(200);
    const g2 = await page.evaluate(() => window.__go);
    ok(g2 && g2.org === 'hfd' && g2.event === '', tag + ': a client tile opens that client (' + JSON.stringify(g2) + ')');
    const ev = await page.$$('.evcard'); if (ev.length) { await ev[0].click(); await page.waitForTimeout(300);
      ok(await page.evaluate(() => { const el = document.getElementById('bbsCons'); return !el || el.hidden; }), tag + ': bar hidden on an event screen'); }
  }
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
