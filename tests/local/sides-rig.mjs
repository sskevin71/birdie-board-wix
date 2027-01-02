// The Scorecards page in a real browser, joined to the site's real server code (wixsim store): a tap on the screen runs holesInfo, holesSides, holesSave ... as live.
// Used by sides-screens.mjs. Made-up names only. Needs Playwright (NODE_PATH) and node --import ./tests/local/wixsim/register.mjs.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { db } from './wixsim/store.mjs';
import { club, as, who } from './wixsim/mga-sample.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
export const GR = 'sample-golfer', EV = 'ev-practice', HOST = who.player(3);
export const M = await import('../../src/backend/mga.web.js');
const page0 = fs.readFileSync(new URL('../../src/pages/Scorecards.h5paf.js', import.meta.url), 'utf8');
const ALLOWED = JSON.parse('[' + page0.match(/const ALLOWED = \[([^\]]*)\]/)[1].replace(/'/g, '"') + ']'); // only what the page lets through
const html = JSON.parse(fs.readFileSync(new URL('../../src/public/captureApp.js', import.meta.url), 'utf8').match(/export const \w+ = ("(?:[^"\\]|\\.)*")/)[1]);
/** A golfer's own practice event the way the games page makes one: three names, no member ids. */
export function game(format, extra, names = ['Sam Dunn', 'Lee Partner', 'Pat Ownball']) {
  club();
  db.put('Tees', [{ _id: 't-w', courseId: 'sterling', courseName: 'Sample Course', title: 'White', color: 'White', par: 72, rating: 71.8, slope: 122, yards: 6300, sortOrder: 1 }, { _id: 't-g', courseId: 'sterling', courseName: 'Sample Course', title: 'Gold', color: 'Gold', par: 72, rating: 69, slope: 119, yards: 5800, sortOrder: 2 }]);
  db.put('Organizations', [{ _id: GR, title: 'Sam Dunn', type: 'individual golfer', settings: { games: true, notMGA: true, adminList: [{ name: 'Sam Dunn', email: HOST.email }] } }]);
  db.put('Events', [{ _id: EV, organizationId: GR, title: 'January practice', format, courseId: 'courses:sterling', courseName: 'Sample Course', teeName: 'White', status: 'open', season: 2027, startDate: new Date('2027-01-02T12:00:00Z'), endDate: new Date('2027-01-02T12:00:00Z'), ...extra }]);
  db.put('Entries', names.map((n, i) => ({ _id: 'kg-' + i, organizationId: GR, eventId: EV, memberId: null, playerName: null, guestName: n, isGuest: true, teamId: null, status: 'entered', tournamentHandicap: 0, guestNoHandicap: true, hhTee: ['White', 'Gold', ''][i] ?? 'White', hhIndex: (i < 3 ? [15, 17, null][i] : 10) })));
}
let browser;
export async function start() { browser = browser || await chromium.launch(); return browser; }
export async function stop() { if (browser) await browser.close(); browser = null; }
/** opt: { ev, round, view, mgaClub, width, person }. Gives the page, its errors and the calls it made. */
export async function open(opt = {}) {
  const b = await start(), w = opt.width || 390, ctx = await b.newContext({ viewport: { width: w, height: w < 700 ? 844 : 900 }, deviceScaleFactor: opt.scale || 1 }), page = await ctx.newPage(), errs = [], calls = [], st = { round: opt.round || '' };
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errs.push(String(e.message)));
  await page.route('**/*', r => (/^https?:\/\/sample\.invalid\//.test(r.request().url()) ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }) : /^(data|blob)/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.exposeFunction('__host', async m => {
    if (m.type === 'round') { st.round = m.id || ''; return null; }
    if (m.type === 'ready') return { type: 'init', eventId: opt.ev === undefined ? EV : opt.ev, loggedIn: true, view: opt.view || '', group: '', round: st.round, mgaClub: !!opt.mgaClub, base: 'https://sample.invalid' };
    if (m.type !== 'call') return null;
    calls.push({ fn: m.fn, args: m.args });
    if (!ALLOWED.includes(m.fn)) return { type: 'result', id: m.id, ok: m.fn === 'storeSterlingLookup' || m.fn === 'charityTvRaised', data: m.fn === 'charityTvRaised' ? { charity: false } : [], error: 'Unknown action' };
    try { return { type: 'result', id: m.id, ok: true, data: JSON.parse(JSON.stringify((await as(opt.person || HOST, () => M[m.fn](...(m.args || [])))) ?? null)) }; } catch (e) { return { type: 'result', id: m.id, ok: false, error: String(e.message || e) }; }
  });
  await page.addInitScript(() => { addEventListener('message', async e => { const m = e.data || {}; if (!m.bb || m.__in) return; const r = await window.__host(JSON.parse(JSON.stringify(m))); if (r) postMessage({ ...r, __in: 1 }, '*'); }); });
  await page.goto('http://sample.invalid/scorecards'); await page.waitForFunction(() => { const c = document.getElementById('bbsHH'); return c ? !/Loading/.test(c.textContent) : document.querySelector('#main .card, table.lb'); }, null, { timeout: 15000 }); await page.waitForTimeout(250);
  return { page, errs, calls, st, ctx };
}
/** What is wrong on the screen now: sideways scroll, words under 16px, buttons under 42px high, text cut off in a card cell. */
export const faults = page => page.evaluate(() => {
  const out = [], c = document.getElementById('bbsHH') || document.body; if (document.documentElement.scrollWidth > innerWidth + 1) out.push('scrolls sideways ' + document.documentElement.scrollWidth + ' > ' + innerWidth);
  const seen = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(), p = n.parentElement; if (!t || !p || p.closest('style,script,svg') || !seen(p)) continue; const f = parseFloat(getComputedStyle(p).fontSize); if (f < 15.9) out.push('small ' + f + 'px: ' + t.slice(0, 40)); }
  c.querySelectorAll('button,select,input:not([type=checkbox]):not([hidden])').forEach(b => { if (seen(b) && b.getBoundingClientRect().height < 37.5) out.push('low button ' + Math.round(b.getBoundingClientRect().height) + ': ' + (b.textContent || b.id).slice(0, 30)); });
  c.querySelectorAll('table.sdt td').forEach(d => { if (d.scrollWidth > d.clientWidth + 1) out.push('cell cut: ' + d.textContent); });
  return [...new Set(out)];
});
