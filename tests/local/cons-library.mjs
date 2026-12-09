// DESK-004 step 1a (Dec 7 2026): the consultants-only Library (src/backend/consLibrary.js rules + the Library screen in block
// bbs-cons1 on /signature-brand-strategies). Made-up sample rows only: Library rows and contacts never go in this repo.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js HOME_HTML /tmp/home.html && node tests/local/cons-library.mjs /tmp/home.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { libraryAccess, libraryAnswer, libraryLoadRows, libRowId, LIB_LOAD_MAX } from '../../src/backend/consLibrary.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e.message); } };

// Who may read
const CO = 'sample-consultancy';
ok(libraryAccess({ loggedIn: true, owner: false, consultancyId: CO }, CO, true) === true, 'a consultant of this company reads');
ok(libraryAccess({ loggedIn: true, owner: true }, CO, true) === true, 'Kevin (owner) reads');
ok(throws(() => libraryAccess({ loggedIn: true, owner: false, consultancyId: null }, CO, true), /consultants only/), 'a Sterling member is refused (error, not an empty list)');
ok(throws(() => libraryAccess({ loggedIn: true, owner: false, consultancyId: '' }, CO, true), /consultants only/), 'a client admin is refused');
ok(throws(() => libraryAccess({ loggedIn: true, owner: false, consultancyId: 'other-consultancy' }, CO, true), /consultants only/), 'a consultant of another company is refused');
ok(throws(() => libraryAccess({ loggedIn: false }, CO, true), /log in/), 'signed out is refused');
ok(throws(() => libraryAccess({ loggedIn: true, owner: true }, 'sterling-mga', false), /consulting company/), 'not a consultancy: refused, even for the owner');

// Answer: tabs, search, filters
const R = [
  { _id: 'c1', consultancyId: CO, kind: 'club', name: 'Sample Pines Club', city: 'Sampleton', state: 'TX', data: { m: 'Sample Management', ph: '555-0100', cs: [{ n: 'Pines', par: 72 }], src: ['https://example.com/pines'] } },
  { _id: 'c2', consultancyId: CO, kind: 'course', name: 'Bayou Sample Course', city: 'Otherville', state: 'TX', data: {} },
  { _id: 'p1', consultancyId: CO, kind: 'person', name: 'Pat Sample', data: { t: 'Event coordinator', org: 'Sample Pines Club', e: 'pat@example.com' } },
  { _id: 'p2', consultancyId: CO, kind: 'person', name: 'Lee Sample', data: { t: 'Golf director', org: 'Bayou Sample Course' } },
  { _id: 't1', consultancyId: CO, kind: 'tournament', name: 'Sample Charity Classic', data: { ty: 'Charity', crs: 'Sample Pines Club', dt: 'May 2027' } },
  { _id: 't2', consultancyId: CO, kind: 'tournament', name: 'Sample Corporate Cup', data: { ty: 'Corporate', crs: 'Bayou Sample Course' } },
  { _id: 's1', consultancyId: CO, kind: 'sponsor', name: 'Sample Bank', data: { ind: 'Banking', tier: 'Gold', route: 'https://example.com/sponsor' } },
  { _id: 's2', consultancyId: CO, kind: 'sponsor', name: 'Sample Roofing', data: { ind: 'Construction', route: 'to confirm' } },
  { _id: 'x1', consultancyId: CO, kind: 'secret', name: 'Not a kind' }];
const a0 = libraryAnswer([], {});
ok(a0.ok && a0.empty && a0.total === 0 && a0.rows.length === 0, 'no rows: empty (the screen says being moved)');
const a1 = libraryAnswer(R, {});
ok(!a1.empty && a1.total === 8 && a1.tab === 'clubs' && a1.counts.clubs === 2 && a1.counts.people === 2 && a1.counts.events === 2 && a1.counts.sponsors === 2, 'four tabs, courses and clubs together, unknown kinds left out');
ok(a1.rows.map(r => r.name).join('|') === 'Bayou Sample Course|Sample Pines Club', 'open tab sorted by name');
ok(!('consultancyId' in a1.rows[0]) && !('_owner' in a1.rows[0]), 'rows carry only what the screen shows');
const a2 = libraryAnswer(R, { q: 'bayou', tab: 'people' });
ok(a2.counts.clubs === 1 && a2.counts.people === 1 && a2.counts.events === 1 && a2.counts.sponsors === 0 && a2.rows[0].name === 'Lee Sample', 'search covers all four tabs (org, course names)');
ok(libraryAnswer(R, { q: 'SAMPLÉ PINES', tab: 'clubs' }).rows.length === 1, 'search ignores case and accents');
const a3 = libraryAnswer(R, { contact: true, tab: 'sponsors' });
ok(a3.counts.clubs === 1 && a3.counts.people === 1 && a3.rows.length === 1 && a3.rows[0].name === 'Sample Bank', 'Has published contact');
ok(libraryAnswer(R, { type: 'Charity', tab: 'events' }).rows.map(r => r.name).join() === 'Sample Charity Classic', 'tournament type filter');
ok(libraryAnswer(R, { ind: 'Construction', tab: 'sponsors' }).rows.map(r => r.name).join() === 'Sample Roofing', 'sponsor industry filter');
ok(a1.types.join() === 'Charity,Corporate' && a1.industries.join() === 'Banking,Construction', 'filter choices');
ok(libraryAnswer(R, { tab: 'nope' }).tab === 'clubs', 'unknown tab: Courses & clubs');

// Step 1b (K-SBS-9): the Library file Kevin loads (made-up rows)
const F = [{ kind: 'club', deskId: 'k1', name: 'Sample Oaks', city: 'Sampleton', state: 'TX', data: { m: 'Sample Mgmt', cs: [{ n: 'Oaks' }] } },
  { kind: 'person', deskId: 'p 9/1', name: 'Sam Sample', data: { e: 'sam@example.com' } },
  { kind: 'tournament', deskId: 't1', name: 'Sample Open', data: { ty: 'Charity' } },
  { kind: 'sponsor', deskId: 's1', name: 'Sample Co', data: { ind: 'Banking' } },
  { kind: 'person', deskId: 'p 9/1', name: 'Sam Sample again', data: {} },
  { kind: 'secret', deskId: 'x', name: 'Not a kind' }, { kind: 'club', deskId: '', name: 'No id' }, { kind: 'club', deskId: 'k2', name: '  ' }];
const L = libraryLoadRows(F, CO);
ok(L.rows.length === 4 && L.skipped === 4 && L.kinds.club === 1 && L.kinds.person === 1 && L.kinds.tournament === 1 && L.kinds.sponsor === 1, 'load: four kinds kept, unknown kind / no id / no name / repeat skipped');
ok(L.rows.every(r => r.consultancyId === CO && /^lib-sample-consultancy-/.test(r._id)) && L.rows[1]._id === 'lib-sample-consultancy-person-p-9-1', 'load: fixed ids from company, kind and desk id');
ok(JSON.stringify(libraryLoadRows(F, CO).rows) === JSON.stringify(L.rows), 'load: the same file gives the same rows (a second load adds nothing)');
ok(libRowId(CO, 'club', 'a') !== libRowId('other-co', 'club', 'a'), 'load: ids differ by company');
ok(throws(() => libraryLoadRows(F, ''), /No company/) && throws(() => libraryLoadRows(new Array(LIB_LOAD_MAX + 1).fill(F[0]), CO), /Too many/), 'load: no company or too big a part is refused');
ok(libraryAnswer(L.rows, { tab: 'people' }).rows[0].name === 'Sam Sample', 'load: loaded rows show on the Library screen');

// Screen
const html = process.argv[2];
if (html) {
  const base = fs.readFileSync(new URL('./cl-mocks.js', import.meta.url), 'utf8');
  const cons = { ok: true, owner: false, name: 'Sample consultant', brand: { title: 'Sample Brand Company', logoUrl: '', primaryColor: '', accentColor: '' }, clientCount: 0, next: [], events: [], help: 0, clients: [] };
  const f = path.join(os.tmpdir(), 'cons-lib-mocks.js');
  fs.writeFileSync(f, base + '\nCLIENT.c_lib = JSON.parse(JSON.stringify(CLIENT.home)); CLIENT.c_lib.cons = ' + JSON.stringify(cons) + ';\n');
  for (const [mode, rows] of [['empty', []], ['rows', R], ['refused', null]]) for (const w of [390, 1280]) {
    const tag = mode + ' ' + w;
    const { browser, page, errs } = await openClient(html, f, 'c_lib', w);
    await page.waitForTimeout(400);
    const asked = [];
    await page.exposeFunction('__lib', o => { asked.push(o); return rows ? libraryAnswer(rows, o) : { ok: false, error: 'The Library is for this company\'s consultants only.' }; });
    await page.evaluate(() => addEventListener('message', async e => { const m = e.data || {}; if (m.type === 'bbs-cons-lib' && m.opts) postMessage({ type: 'bbs-cons-lib', data: await window.__lib(m.opts) }, '*'); }));
    const t = await page.$eval('#bbsCons [data-cs="library"]', b => ({ off: b.getAttribute('aria-disabled'), txt: b.textContent }));
    ok(t.off !== 'true' && !/coming/.test(t.txt), tag + ': Library tile is on');
    await page.click('#bbsCons [data-cs="library"]'); await page.waitForTimeout(400);
    const s = await page.evaluate(() => ({ txt: (document.getElementById('csLout') || {}).textContent || '', tabs: document.querySelectorAll('#csLtabs [data-cslt]').length, n: document.querySelectorAll('#csLout details').length, side: document.documentElement.scrollWidth > innerWidth + 1, search: !!document.getElementById('csLq') }));
    ok(s.search && asked.length === 1 && !s.side, tag + ': opens with search, asks the page once, no sideways scroll');
    if (mode === 'empty') ok(/being moved from your desk/.test(s.txt) && s.tabs === 0, tag + ': empty: being moved, no tabs');
    if (mode === 'refused') ok(/consultants only/.test(s.txt) && s.n === 0, tag + ': refused: the error shows, no rows');
    if (mode === 'rows') {
      ok(s.tabs === 4 && s.n === 2, tag + ': four tabs, two rows on Courses & clubs');
      await page.click('#csLtabs [data-cslt="sponsors"]'); await page.waitForTimeout(300);
      ok(asked[asked.length - 1].tab === 'sponsors' && (await page.$$('#csLout details')).length === 2, tag + ': Sponsors tab');
      await page.fill('#csLq', 'bank'); await page.waitForTimeout(600);
      ok(asked[asked.length - 1].q === 'bank' && (await page.$$eval('#csLout details', d => d.map(x => x.textContent))).join().includes('Sample Bank') && (await page.$$('#csLout details')).length === 1, tag + ': search');
      await page.fill('#csLq', ''); await page.waitForTimeout(600);
      await page.selectOption('#csLty', 'Charity'); await page.waitForTimeout(300);
      ok(asked[asked.length - 1].type === 'Charity' && (await page.$eval('#csLtabs [aria-selected="true"]', b => b.getAttribute('data-cslt'))) === 'events', tag + ': type filter goes to Tournaments');
      await page.click('#bbsCons [data-cs="libclear"]'); await page.waitForTimeout(300);
      await page.click('#csLtabs [data-cslt="clubs"]'); await page.waitForTimeout(300);
      await page.click('#csLout details[data-lid="c1"] summary'); await page.waitForTimeout(150);
      await page.click('#csLout details[data-lid="c2"] summary'); await page.waitForTimeout(150);
      const o = await page.$$eval('#csLout details[open]', d => d.map(x => x.getAttribute('data-lid')));
      ok(o.join() === 'c2', tag + ': one row open at a time');
      await page.click('#csLout details[data-lid="c1"] summary'); await page.waitForTimeout(150);
      const d1 = await page.$eval('#csLout details[data-lid="c1"]', x => x.textContent);
      ok(/Management/.test(d1) && /Courses: Pines \(par 72\)/.test(d1) && /source 1/.test(d1), tag + ': a row opens to its details');
      ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), tag + ': no sideways scroll with a row open');
    }
    ok((await page.$$('#csLload')).length === 0, tag + ': a consultant does not see the Library file loader');
    ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
    await browser.close();
  }
  // Kevin (owner): the loader, parts of 300, done line, the Library asked again
  const fo = path.join(os.tmpdir(), 'cons-lib-mocks-owner.js');
  fs.writeFileSync(fo, base + '\nCLIENT.c_lib = JSON.parse(JSON.stringify(CLIENT.home)); CLIENT.c_lib.cons = ' + JSON.stringify(Object.assign({}, cons, { owner: true })) + ';\n');
  const big = []; for (let i = 0; i < 650; i++) big.push({ kind: i % 2 ? 'club' : 'person', deskId: 'd' + i, name: 'Sample ' + i, data: {} });
  const ff = path.join(os.tmpdir(), 'bbs-library-sample.json'); fs.writeFileSync(ff, JSON.stringify({ format: 'bbs-library-1', consultancyId: CO, rows: big }));
  const fbad = path.join(os.tmpdir(), 'not-library.json'); fs.writeFileSync(fbad, JSON.stringify({ rows: [] }));
  for (const w of [390, 1280]) {
    const { browser, page, errs } = await openClient(html, fo, 'c_lib', w);
    await page.waitForTimeout(400);
    const parts = []; let asks = 0;
    await page.exposeFunction('__load', (part, rows) => { parts.push([part, rows.length]); const p = libraryLoadRows(rows, CO); return { ok: true, inserted: p.rows.length, updated: 0, failed: 0, skipped: p.skipped, kinds: p.kinds }; });
    await page.exposeFunction('__lib2', o => { asks++; return libraryAnswer([], o); });
    await page.evaluate(() => addEventListener('message', async e => { const m = e.data || {};
      if (m.type === 'bbs-cons-lib' && m.opts) postMessage({ type: 'bbs-cons-lib', data: await window.__lib2(m.opts) }, '*');
      if (m.type === 'bbs-cons-libload') postMessage({ type: 'bbs-cons-libloaded', part: m.part, data: await window.__load(m.part, m.rows) }, '*'); }));
    await page.click('#bbsCons [data-cs="library"]'); await page.waitForTimeout(400);
    ok((await page.$$('#csLload')).length === 1, 'owner ' + w + ': Kevin sees the Library file loader');
    await page.click('#csLload summary'); await page.waitForTimeout(150);
    await page.setInputFiles('#csLfile', fbad); await page.waitForTimeout(300);
    ok(/not the Library file/.test(await page.$eval('#csLlmsg', e => e.textContent)) && parts.length === 0, 'owner ' + w + ': a wrong file is refused, nothing sent');
    await page.setInputFiles('#csLfile', ff); await page.waitForTimeout(1200);
    const msg = await page.$eval('#csLlmsg', e => e.textContent);
    ok(parts.map(p => p.join(':')).join() === '0:300,300:300,600:50', 'owner ' + w + ': sent in three parts of up to 300, one after another');
    ok(/Done: 650 rows read, 650 new/.test(msg) && /person 325/.test(msg) && /club 325/.test(msg) && asks >= 2, 'owner ' + w + ': done line with counts per kind, Library asked again');
    ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'owner ' + w + ': no sideways scroll');
    ok(!errs.length, 'owner ' + w + ': no page errors ' + errs.join(' | '));
    await browser.close();
  }
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
