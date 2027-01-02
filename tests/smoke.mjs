// Birdie Board Solutions site check, run by GitHub Actions (no laptop, no browser in the agent).
// Usage: node tests/smoke.mjs <base-url>
//   <base-url> is https://www.birdieboardsolutions.com or a Wix preview link (wix.to/... is followed).
// For every page: loads at phone (390) and desktop (1280) width, waits for its app embed to show
// real content, and records page errors. Writes smoke-report.md and screenshots/; exits 1 on any failure.
import { chromium } from 'playwright';
import fs from 'node:fs';

const NOAPP = true;
const NOAPP_PATHS = [];
const PAGES = [
  // path, text the page's app must show when signed out (any one of them); [] = any real app content.
  // A third value NOAPP marks pages with no app embed (native text only): checked for HTTP, errors and sideways scroll.
  ['/', ['Individuals', 'Sign Up Free']],
  ['/members', ['Member Log In', 'Member Portal']],
  ['/members?club=sterling-mga', ['Sterling Country Club MGA', 'How to log in, step by step']], // Sterling queue S-002: the club's own link (club logo and name, sign-in pop-up)
  ['/dashboard', ['My Event Center']],
  ['/board', ['MGA Board', 'Board only', 'Log in on the Sterling MGA site']],
  ['/scorecards', []],
  ['/scorecards?event=2027-hfd-golf-classic', ['Powered by Birdie Board Solutions']], // SBS-001: the HFD live board carries Sheldra's logo and the small credit at the foot
  ['/scorecards?event=cfb-2027', ['Le Triomphe']], // Kevin, Dec 29 2026: a golf club's scores page carries the club's logo and name, not Birdie Board Solutions
  ['/scorecards?event=2026-christmas-scramble', ['Sterling Country Club MGA']], // Kevin, Dec 21 2026: a Sterling MGA event's scores page carries the club's name at the top, never "Birdie Board Solutions · A Higher Game"
  // client pages (HTML from src/public/*App.js through the embed loader)
  ['/cox-classic', ['Please sign in']], // signed out: the app's data answer (proves the page-code handshake finished)
  ['/willett-2man', []],
  ['/le-triomphe-club', ['Please sign in']], // signed out: the app's data answer (proves the page-code handshake finished)
  ['/barnett-classic', ['Please sign in']], // signed out: the app's data answer (proves the page-code handshake finished)
  ['/signature-brand-strategies', ['Powered by Birdie Board Solutions']], // SBS-001 (Dec 6 2026): the page code sends SBS's brand (logo at the top, this credit at the foot); proves the page-code handshake finished
  ['/ryder-cup', ['Please sign in to see this event']], // signed out: a plain sign-in note, not the red load error (Kevin, Dec 25 2026)
  ['/santas-revenge', []],
  ['/member-guest', []],
  ['/golf-trip', []],
  ['/group-game-day', []],
  ['/bill-henrys-rack', []],
  ['/hfd-golf-classic', ['Powered by Birdie Board Solutions']], // SBS-001: SBS logo at the top, credit at the foot
  ['/my-subscription', []],
  // marketing and info pages
  ['/how-it-works', [], NOAPP],
  ['/for-charity-events', [], NOAPP],
  ['/for-clubs-leagues', [], NOAPP],
  ['/for-golfers', [], NOAPP],
  ['/about', [], NOAPP],
  ['/contact', [], NOAPP],
  ['/faq', [], NOAPP],
  ['/_functions/events', [], NOAPP], // Dec 1 list B127 piece 2: public events page (src/backend/eventsPage.js); style checked below
  ['/_functions/learn', [], NOAPP], // Dec 1 list B126: golf basics list (src/backend/learnPage.js); style checked below
  ['/_functions/learn/lingo', [], NOAPP], // B126: golf lingo dictionary (one of the four basics pages)
  ['/_functions/learn/course?lang=es', [], NOAPP], // B125 piece 1: the basics pages in Spanish
  ['/_functions/learn/clubs?lang=fr', [], NOAPP], // B125 piece 2: and in French
  ['/_functions/learn/scramble', [], NOAPP], // B118 (part): Your first scramble, a golf basics page
  ['/_functions/learn/scramble-scoring?lang=es', [], NOAPP], // B119: How a scramble is scored (Spanish shown; EN/ES/FR)
  ['/_functions/events?lang=es', [], NOAPP], // B125 piece 3: public events page in Spanish
  ['/_functions/demo?lang=fr', [], NOAPP], // B125 piece 3: the live demo in French
  ['/_functions/demo', [], NOAPP], // Dec 1 list B112: always-on public demo (src/backend/demoPage.js); text checked by demoText below
  ['/privacy', [], NOAPP],
  ['/terms', [], NOAPP],
];
PAGES.forEach(p => { if (p[2] === NOAPP) NOAPP_PATHS.push(p[0]); });
// Feature blocks an app must carry (script ids inside the embed). These features show only to signed-in people
// (the owner, board members), so the check cannot see their screens; it proves the live page serves the app
// from this repo with the feature in it, not an older copy.
const BLOCKS = {
  '/members': ['bbs-a11y-m', 'bbs-nav-fix', 'bbs-owner-clients', 'bbs-compact', 'bbs-home1', 'bbs-rows1', 'bbs-res1', 'bbs-more1', 'bbs-va', 'bbs-open', 'bbs-clubland', 'bbs-sterhome', 'bbs-s014', 'bbs-s015', 'bbs-wide-css', 'bbs-biz', 'bbs-lhelp', 'bbs-hcdate', 'bbs-thmm', 'bbs-join1', 'bbs-howto'], // the GitHub copy of the member portal (page code points the embed at the loader)
  '/members?club=sterling-mga': ['bbs-clubland', 'bbs-lhelp', 'bbs-joinask'], // Sterling queue S-002 club link; P3 item 13 Log-in help
  '/dashboard': ['bbs-eclog', 'bbs-gjoin', 'bbs-ecclub', 'bbs-games', 'bbs-ecc', 'bbs-cardfmt', 'bbs-plyr1', 'bbs-nofine', 'bbs-ppl1', 'bbs-a11y-ec', 'bbs-pkt', 'bbs-rimp', 'bbs-pub', 'bbs-clients', 'bbs-golive2', 'bbs-compact', 'bbs-home1', 'bbs-findlist', 'bbs-aeform', 'bbs-rooms1', 'bbs-mg1', 'bbs-cl1', 'bbs-ched1', 'bbs-chview1', 'bbs-ct1', 'bbs-gv1', 'bbs-ee1', 'bbs-tp1', 'bbs-drives', 'bbs-thmec', 'bbs-consdesk', 'bbs-thf', 'bbs-fmt', 'bbs-mxf'], // owner's Clients tile (OWN-2, Dec 1 2026); compact home tiles and lists (B128, Dec 2 2026)
  '/cox-classic': ['bbs-clfix', 'bbs-cc1', 'bbs-nofine', 'bbs-a11y-cl', 'bbs-lang', 'bbs-lang-cl', 'bbs-holemap'], '/barnett-classic': ['bbs-clfix', 'bbs-cc1', 'bbs-nofine', 'bbs-a11y-cl', 'bbs-lang', 'bbs-lang-cl'], '/le-triomphe-club': ['bbs-clubbar', 'bbs-clfix', 'bbs-cc1', 'bbs-nofine', 'bbs-a11y-cl', 'bbs-cbrand', 'bbs-cbrand-app', 'bbs-ltclub-css', 'bbs-lang', 'bbs-lang-cl', 'bbs-ltcfb3', 'bbs-ltcfb4', 'bbs-ltcfb5', 'bbs-ltmev3'], // the shared client page app's compact screens (B128, Dec 3 2026); /willett-2man shows this app only with ?classic=1
  '/signature-brand-strategies': ['bbs-clfix', 'bbs-ho1', 'bbs-nofine', 'bbs-cbrand', 'bbs-a11y-cl', 'bbs-cons1', 'bbs-lang', 'bbs-lang-ho'], // the client home app's compact screens: About in three lines, one short row per event, short Edit my page (B128, Dec 3 2026)
  '/golf-trip': ['bbs-evtabs', 'bbs-signin', 'bbs-pe1', 'bbs-pe2', 'bbs-nofine', 'bbs-pe3-css', 'bbs-lang', 'bbs-lang-pe'], '/group-game-day': ['bbs-evtabs', 'bbs-signin', 'bbs-pe1', 'bbs-pe2', 'bbs-nofine', 'bbs-pe3-css', 'bbs-lang', 'bbs-lang-pe'], '/willett-2man': ['bbs-evtabs', 'bbs-signin', 'bbs-pe1', 'bbs-pe2', 'bbs-nofine', 'bbs-pe3-css', 'bbs-lang', 'bbs-lang-pe'], '/ryder-cup': ['bbs-evtabs', 'bbs-pe1', 'bbs-pe2', 'bbs-nofine', 'bbs-pe3-css', 'bbs-lang', 'bbs-lang-pe', 'bbs-signin'], '/santas-revenge': ['bbs-pe1', 'bbs-pe2', 'bbs-nofine', 'bbs-pe3-css', 'bbs-lang', 'bbs-lang-pe'], '/member-guest': ['bbs-pe1', 'bbs-pe2', 'bbs-nofine', 'bbs-pe3-css', 'bbs-lang', 'bbs-lang-pe', 'bbs-mgsc1'], // the six big event apps: one short top with a Tools button (pe1) and compact screens (pe2) (B128, Dec 3 2026)
  '/bill-henrys-rack': ['bbs-evtabs', 'bbs-signin', 'bbs-rk1', 'bbs-nofine', 'bbs-a11y-rk', 'bbs-lang', 'bbs-lang-rk'], // Bill Henry's Weekend Rack: compact screens (B128, Dec 3 2026)
  '/scorecards': ['bbs-clash', 'bbs-clubbar', 'bbs-sc1', 'bbs-nofine', 'bbs-wide-css', 'bbs-cbrand', 'bbs-a11y-sc', 'bbs-lang', 'bbs-lang-sc', 'bbs-tvraise', 'bbs-sclock', 'bbs-sides'], '/scorecards?event=2027-hfd-golf-classic': ['bbs-cbrand', 'bbs-lang-sc', 'bbs-tvraise'], // bbs-tvraise: B115 raised so far on a charity event's Clubhouse TV (Dec 10 2026)
  // the scorecards app's compact screens: a bar per tee group, short live board, one player open on Check the scores (B128, Dec 3 2026)
  '/hfd-golf-classic': ['bbs-chlogo', 'bbs-ch1', 'bbs-nofine', 'bbs-cbrand', 'bbs-a11y-ch', 'bbs-spv', 'bbs-pkg', 'bbs-raise', 'bbs-prt', 'bbs-past', 'bbs-lang', 'bbs-lang-ch'], // the charity event app's compact screens (B128, Dec 3 2026)
  '/board': ['bbs-evsetup', 'bbs-clash', 'bbs-joinaskb', 'bbs-flplan-css', 'bbs-wl1', 'bbs-nofine', 'bbs-nofine-b', 'bbs-fb', 'bbs-sustats', 'bbs-hadj', 'bbs-golive', 'bbs-clubhead', 'bbs-treasurer', 'bbs-owner-clients', 'bbs-sterling-directory', 'bbs-archive-check', 'bbs-compact', 'bbs-evmin', 'bbs-budget', 'bbs-btn1', 'bbs-ly1', 'bbs-va', 'bbs-club1', 'bbs-ev2', 'bbs-ef1', 'bbs-td1', 'bbs-bd1', 'bbs-wdns', 'bbs-adsu', 'bbs-wide-css', 'bbs-gold', 'bbs-sutest', 'bbs-drives', 'bbs-fb2', 'bbs-instr', 'bbs-hcdate', 'bbs-ctp', 'bbs-rchk', 'bbs-h1ci', 'bbs-bizdoc', 'bbs-scp1', 'bbs-fd1', 'bbs-tr2', 'bbs-el1', 'bbs-qa1', 'bbs-nw1', 'bbs-nw2', 'bbs-evact', 'bbs-lv1', 'bbs-evnav', 'bbs-fld1', 'bbs-mn1', 'bbs-sk2', 'bbs-sf1', 'bbs-ske', 'bbs-op1', 'bbs-ce1', 'bbs-hc1', 'bbs-rl1', 'bbs-fd2', 'bbs-rc1', 'bbs-bc1', 'bbs-tr3', 'bbs-pv1', 'bbs-qf1', 'bbs-el2', 'bbs-fl2', 'bbs-bc2', 'bbs-nt1', 'bbs-sr1', 'bbs-rc2', 'bbs-rl2', 'bbs-cd2', 'bbs-fd3', 'bbs-skp-css', 'bbs-ef2', 'bbs-sk3', 'bbs-mn2-css', 'bbs-or1-css', 'bbs-fl3-css', 'bbs-scp2-css', 'bbs-sk4', 'bbs-op2', 'bbs-pr2', 'bbs-rl3-css', 'bbs-evb1-css', 'bbs-mt1-css', 'bbs-cut1', 'bbs-ef3-css', 'bbs-h2t', 'bbs-fd4', 'bbs-rc3', 'bbs-cd3', 'bbs-ce2', 'bbs-fl4-css', 'bbs-qa3-css', 'bbs-sk5', 'bbs-sk6', 'bbs-mn3', 'bbs-ef4', 'bbs-a11y-b', 'bbs-door', 'bbs-thm', 'bbs-bres1', 'bbs-sk7', 'bbs-sk8', 'bbs-sk9', 'bbs-ef5', 'bbs-ef6-css', 'bbs-sk11-css', 'bbs-sk12-css', 'bbs-qa4-css', 'bbs-scp3-css', 'bbs-ci1', 'bbs-sk10', 'bbs-howtob', 'bbs-sctime'], // Food & Beverage order menu and Treasurer page (Dec 1 2026)
};
const CLIENT_TOPS = { '/le-triomphe-club': 'club', '/scorecards?event=cfb-2027': 'club', '/cox-classic': 'bbs', '/barnett-classic': 'bbs', '/willett-2man': 'bbs', '/golf-trip': 'bbs', '/group-game-day': 'bbs', '/ryder-cup': 'bbs', '/bill-henrys-rack': 'bbs', '/bill-henry': 'bbs', '/hfd-golf-classic': 'bbs', '/signature-brand-strategies': 'bbs' };
const WIDTHS = [390, 1280];
// Kevin's compact-screen rule (Dec 2 2026, B128): a screen should fit one phone screen (390 x 844) and one desktop
// screen (1280 x 800). Every screen's full height is measured (the Wix page plus whatever an app embed scrolls
// inside itself) and logged as "height <screen> <width> <n> screens"; taller than LONG screens is logged as
// WARN "long screen" with the screen name. A QA list, never a FAIL. Legal text pages are measured but not warned.
const SCREEN = { 390: 844, 1280: 800 };
const LONG = 1.5;
const LONG_ALLOWED = ['/privacy', '/terms'];
const screenHeight = async (page) => {
  let app = null; // the biggest app embed: how tall its content is and how tall the embed is on the page
  let h = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0));
  for (const f of page.frames()) {
    if (f === page.mainFrame()) continue;
    try {
      const r = await f.evaluate(() => {
        const de = document.documentElement, b = document.body;
        if (!b || de.clientHeight < 100 || de.clientWidth < 100) return null; // hidden or tiny frame (trackers, consent)
        // Where the app's content ends: the lowest edge of anything it shows (a fixed embed can be far taller).
        let content = 0;
        for (const el of b.children) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.position === 'fixed') continue; const q = el.getBoundingClientRect(); if (q.height) content = Math.max(content, Math.round(q.bottom + window.scrollY)); }
        let extra = 0;
        if (getComputedStyle(de).overflowY !== 'hidden' && getComputedStyle(b).overflowY !== 'hidden') extra = Math.max(0, Math.max(de.scrollHeight, b.scrollHeight) - de.clientHeight);
        // An app may scroll a panel inside itself instead of its document: count the tallest such panel.
        for (const el of b.querySelectorAll('*')) {
          const over = el.scrollHeight - el.clientHeight;
          if (over <= extra || over < 40 || el.clientHeight < 100 || el.clientWidth < 200) continue;
          const oy = getComputedStyle(el).overflowY;
          if (oy === 'auto' || oy === 'scroll') extra = over;
        }
        return { extra, content: content + extra, embed: window.innerHeight, text: b.innerText.trim().length };
      });
      if (!r) continue;
      h += r.extra;
      if (r.text > 20 && (!app || r.embed > app.embed)) app = { content: r.content, embed: r.embed };
    } catch {}
  }
  return { h, app };
};
// Dec 1 list B121 (run 2236 Dec 6): phone and accessibility check of every page, reported, never failed.
// At 390 px, in the page and in each app frame: text under 16 px, tap targets under 44 px (links inside a sentence
// are left out, as WCAG allows), buttons / links / boxes with no name a screen reader can read, and text whose
// colour against its background is under WCAG AA (4.5:1, or 3:1 for large text). Lines "a11y <page> <part> …".
const a11yRows = [];
const A11Y_PROBE = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0 && !(cs.position === 'absolute' && cs.clip === 'rect(0px, 0px, 0px, 0px)') && !(r.width <= 1 && r.height <= 1); };
  const say = (e) => (e.getAttribute('aria-label') || e.textContent || e.getAttribute('title') || e.getAttribute('placeholder') || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 30);
  const out = { small: [], taps: [], names: [], contrast: [] };
  const own = (e) => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
  const rgb = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (e) => { let base = { r: 255, g: 255, b: 255 }; const layers = []; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; const c = rgb(cs.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } } let col = base; for (const c of layers.reverse()) col = { r: c.r * c.a + col.r * (1 - c.a), g: c.g * c.a + col.g * (1 - c.a), b: c.b * c.a + col.b * (1 - c.a) }; return col; };
  for (const e of document.body ? document.body.querySelectorAll('*') : []) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH|OPTION|BR)$/i.test(e.tagName)) continue;
    if (!own(e) || !vis(e)) continue;
    const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
    if (fs < 15.5) out.small.push(fs + 'px "' + say(e) + '"');
    const fg = rgb(cs.color), bg = bgOf(e);
    if (fg && bg && fg.a > 0.5) { const a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), large = fs >= 24 || (fs >= 18.6 && +cs.fontWeight >= 700); if (ratio < (large ? 3 : 4.5)) out.contrast.push(ratio.toFixed(1) + ':1 "' + say(e) + '"'); }
  }
  for (const e of document.body ? document.body.querySelectorAll('button,a[href],[role=button],input:not([type=hidden]),select,textarea,summary') : []) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    const inSentence = e.tagName === 'A' && cs.display === 'inline' && e.parentElement && own(e.parentElement);
    if (!inSentence && !/^(checkbox|radio)$/.test(e.type || '') && (r.height < 43.5 || r.width < 24)) out.taps.push(Math.round(r.width) + 'x' + Math.round(r.height) + ' "' + say(e) + '"');
    let name = (e.getAttribute('aria-label') || '').trim() || (e.getAttribute('title') || '').trim();
    if (!name && e.getAttribute('aria-labelledby')) name = e.getAttribute('aria-labelledby').split(' ').map(i => (document.getElementById(i) || {}).textContent || '').join(' ').trim();
    if (!name && /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) { if (e.id) { const l = document.querySelector('label[for="' + CSS.escape(e.id) + '"]'); if (l) name = l.textContent.trim(); } if (!name && e.closest('label')) name = e.closest('label').textContent.trim(); if (!name && /^(button|submit|reset)$/.test(e.type)) name = e.value; }
    else if (!name) name = (e.innerText || e.textContent || '').trim() || [...e.querySelectorAll('img[alt]')].map(i => i.alt).join(' ').trim() || ((e.querySelector('svg title') || {}).textContent || '').trim();
    if (!name) out.names.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
  }
  return out;
};
const a11yCheck = async (page, path, width) => {
  const parts = [];
  for (const f of page.frames()) {
    let r = null; try { r = await f.evaluate(A11Y_PROBE); } catch {}
    if (!r || (f !== page.mainFrame() && !(r.small.length + r.taps.length + r.names.length + r.contrast.length) && !(await f.evaluate(() => (document.body ? document.body.innerText.trim().length : 0)).catch(() => 0)))) continue;
    const part = f === page.mainFrame() ? 'page' : 'app';
    if (part === 'app' && !(await f.evaluate(() => innerWidth > 100 && innerHeight > 100).catch(() => false))) continue;
    parts.push([part, r]);
  }
  for (const [part, r] of parts) {
    const n = (a) => a.length, ex = (a) => a.length ? ' (' + [...new Set(a)].slice(0, 4).join('; ') + ')' : '';
    const msg = `small text ${n(r.small)}${ex(r.small)} · small taps ${n(r.taps)}${ex(r.taps)} · no name ${n(r.names)}${ex(r.names)} · low contrast ${n(r.contrast)}${ex(r.contrast)}`;
    console.log(`a11y ${path} ${width} ${part}: ${msg.slice(0, 700)}`);
    a11yRows.push(`| ${path} | ${part} | ${n(r.small)} | ${n(r.taps)} | ${n(r.names)} | ${n(r.contrast)} |`);
  }
};
let longScreens = 0;
const heightRows = [];
const measure = async (page, path, width, name) => {
  try {
    const { h, app } = await screenHeight(page);
    const n = Math.round((h / SCREEN[width]) * 10) / 10;
    const long = n > LONG && !LONG_ALLOWED.includes(path);
    // The app's own content next to the embed that holds it: an embed much taller than its content is empty page to scroll.
    const appNote = app ? `; app content ${app.content} px in a ${app.embed} px embed` : '';
    const msg = `${long ? 'long screen: ' : ''}${name} ${n} screens (${h} px, one screen is ${SCREEN[width]} px${appNote})${LONG_ALLOWED.includes(path) && n > LONG ? ' – legal text, allowed' : ''}`;
    if (long) { longScreens++; console.log('WARN', path, width, msg); } else console.log('height', path, width, msg);
    heightRows.push(`| ${name.replace(/\|/g, '/')} | ${width} | ${n} | ${h} | ${app ? app.content : ''} | ${app ? app.embed : ''} | ${long ? 'WARN long screen' : 'ok'} |`);
  } catch {}
};
const STUCK = /^\s*Loading…?\s*$/;

const input = process.argv[2] || 'https://www.birdieboardsolutions.com';
// Quick re-check of one page: add "#only=/members" to the URL.
const only = decodeURIComponent(((input.split('#')[1] || '').match(/only=([^&]+)/) || [])[1] || '');
if (only) PAGES.splice(0, PAGES.length, ...PAGES.filter(p => p[0] === only));
fs.mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch();

// Follow a preview short link to find the site origin and the preview query string.
let origin, query = '';
{
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(input, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const u = new URL(p.url());
  origin = u.origin; query = u.search;
  await ctx.close();
}

// A page path may carry its own query (the club link): a preview's query is added after it with '&'.
const pageUrl = (p) => origin + (query && p.includes('?') ? p + '&' + query.slice(1) : p + query);
// Kevin, Dec 29 2026 (club logo on top for MGAs and golf clubs): My Event Center drops the Birdie Board Solutions header on a club's
// screen and puts it back when the club's screen is left, and a club page's look never sticks to the next page. Signed out, nothing is
// saved: the app's own "view" message is sent to the page. Only this check: add "#clublook" to the URL.
if (!only) {
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage();
    const top = () => p.evaluate(() => { const h = document.querySelector('.header, header'), f = [...document.querySelectorAll('iframe')].filter(i => i.getBoundingClientRect().height > 250)[0]; return { head: h ? Math.round(h.getBoundingClientRect().height) : 0, app: f ? Math.round(f.getBoundingClientRect().top + scrollY) : -1, y: Math.round(scrollY), title: document.title }; });
    const view = async (v) => { for (const f of p.frames()) if (f.parentFrame() === p.mainFrame()) { try { await f.evaluate((x) => parent.postMessage({ bb: 1, type: 'view', view: x }, '*'), v); } catch (e) { } } await p.waitForTimeout(4000); };
    const say = (ok, what, t) => { console.log(`note club look ${ok ? 'ok' : 'PROBLEM'}: ${what} ${JSON.stringify(t)}`); if (!ok) failed0++; };
    let failed0 = 0, t; const CLUB = 'g~le-triomphe~cfb-2027', isClub = (x) => x.head === 0 && x.app <= 12 && /Le Triomphe/.test(x.title), isBbs = (x) => x.head > 50 && !/Le Triomphe/.test(x.title);
    await p.goto(pageUrl('/dashboard'), { timeout: 60000 }); await p.waitForTimeout(7000); t = await top(); say(isBbs(t), 'My Event Center home has the header', t);
    await view(CLUB); t = await top(); say(isClub(t), 'the club screen opened from the home drops it', t);
    await view(''); t = await top(); say(isBbs(t), 'back on the home the header is back', t);
    await p.goto(pageUrl('/dashboard?view=' + CLUB), { timeout: 60000 }); await p.waitForTimeout(7000); t = await top(); say(isClub(t), 'the club screen opened by a link drops it', t);
    await view(''); t = await top(); say(isBbs(t), 'leaving it brings the header back', t);
    const raw = await (await ctx.request.get(pageUrl('/le-triomphe-club'))).text(); say(/bbs-clubtop/.test(raw.replace(/<style[\s\S]*?<\/style>/g, '')), 'the club page is sent with the club top already set', { len: raw.length });
    await p.goto(pageUrl('/le-triomphe-club'), { timeout: 60000 }); await p.waitForTimeout(7000); t = await top(); say(isClub(t), 'the club page has no Birdie Board Solutions header', t);
    await p.evaluate(() => scrollTo(0, 700)); await p.evaluate(() => { const a = [...document.querySelectorAll('a')].find(x => /\/dashboard/.test(x.href)); if (a) a.click(); else location.href = '/dashboard'; }); await p.waitForTimeout(7000); t = await top(); say(isBbs(t), 'going on to My Event Center the header is there', t);
    if (failed0) console.log('WARN club look ' + failed0 + ' of 8 not right');
    await ctx.close();
  } catch (e) { console.log('note club look not checked', String(e).slice(0, 160)); }
  if (/#clublook/.test(input)) { await browser.close(); process.exit(0); }
}
// Kevin, Dec 30 2026 (the hole map on the Cox Classic page): signed out, the map is opened with the app's own button code. It must fill the
// screen, show every photo of the course and close again; every course on the site (data/aerial-courses.json) once, on a phone (after a publish only the newest four), and Le Triomphe's on
// its own page too. Nothing is saved. Only this check: add "#holemap" to the URL.
if (!only) {
  const { readFileSync } = await import('node:fs'), all = JSON.parse(readFileSync((process.env.GITHUB_WORKSPACE || new URL('..', import.meta.url).pathname) + '/data/aerial-courses.json', 'utf8')).filter(c => c.live).map(c => c.id), CC = '/cox-classic', LTP = '/le-triomphe-club';
  const list = [[390, 844, 'diamondhead-cardinal', 'White', CC], [390, 844, 'grand-bear', 'Brown', CC], [844, 390, 'the-preserve', 'Blue', CC], [1280, 800, 'the-preserve', 'Blue', CC], [390, 844, 'le-triomphe', 'White', LTP], [1280, 800, 'le-triomphe', 'White', LTP], ...(/#holemap/.test(input) ? all : all.slice(-4)).filter(c => !['diamondhead-cardinal', 'grand-bear', 'le-triomphe'].includes(c)).map(c => [390, 844, c, '', CC])];
  // a page is loaded once and used for up to 40 courses: loading it again for each one made the site turn the check away after about 20 (Dec 31 2026)
  await Promise.all([0, 1, 2].map(async () => { let p = null, f = null, key = '', used = 0; for (let one; (one = list.shift());) { const [w, h, course, tee, at] = one; try {
    if (key !== at + w + 'x' + h || used >= 40) { if (p) await p.context().close(); p = f = null; key = at + w + 'x' + h; used = 0; p = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
      await p.goto(pageUrl(at), { waitUntil: 'load', timeout: 60000 }); await p.addStyleTag({ content: '#usercentrics-cmp-ui{display:none!important}' });
      for (let i = 0; i < 25 && !f; i++) { await p.waitForTimeout(1000); for (const q of p.frames()) if (await q.$('#bbs-holemap').catch(() => null)) f = q; } if (!f) throw new Error('the app did not open'); await p.waitForTimeout(2500); }
    used++;
    const box = () => p.evaluate(() => { const r = [...document.querySelectorAll('main iframe')].map(i => i.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return [r.left, r.top, r.width, r.height].map(Math.round).join(); }), before = await box();
    await f.evaluate(([course, tee]) => { const b = document.createElement('button'); b.setAttribute('data-holemap', course); b.setAttribute('data-day', 'Check'); b.setAttribute('data-tee', tee); document.body.appendChild(b); b.click(); b.remove(); }, [course, tee]);
    let g = null; for (let i = 0; i < 15 && !g; i++) { await p.waitForTimeout(800); g = p.frames().find(q => q.name().startsWith('aerial:')); } if (!g) throw new Error('the map did not open'); await g.click('#begin', { timeout: 10000 }); await g.waitForFunction(() => document.getElementById('pic').naturalWidth > 0, null, { timeout: 20000 });
    const open = await box(), text = (await g.textContent('#ttl')) + ', ' + (await g.textContent('#stl')), wide = await g.evaluate(async () => { const u = [...new Set(document.documentElement.outerHTML.match(/https:\/\/static\.wixstatic\.com\/media\/[\w~.]+\.jpg/g))]; return (await Promise.all(u.map(s => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = s; })))).join(); });
    await p.screenshot({ path: `screenshots/holemap-${w}-${course}.png` }); await g.click('#shut'); await p.waitForTimeout(1500); const after = await box();
    const good = open === [0, 0, w, h].join() && after === before && wide.split(',').length === 18 && new RegExp('^Hole 1 +' + (tee || '\\w')).test(text) && !/(^|,)0(,|$)/.test(wide);
    console.log(`${good ? 'ok' : 'WARN'} hole map ${at} ${course} ${w}x${h}: ${text}; box ${before} -> ${open} -> ${after}; photos ${wide.split(',').length}, ${[...new Set(wide.split(','))].join()} wide`);
  } catch (e) { key = ''; console.log(`WARN hole map ${at} ${course} ${w}x${h}: ` + String(e).slice(0, 200)); } } }));
  if (/#holemap/.test(input)) { await browser.close(); process.exit(0); }
}
// Kevin, Dec 6 2026 (texting): is the MGA_SMS secret in place? /_functions/bbsDelivery says only yes or no (never the secret).
try {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  const r = await p.goto(origin + '/_functions/bbsDelivery' + query, { timeout: 60000 });
  const j = r && r.ok() ? JSON.parse(await r.text()) : null;
  console.log(j ? `note texting ${j.text ? 'ON (MGA_SMS secret found)' : 'off (no MGA_SMS secret yet)'} · email ${j.email ? 'on' : 'off'}` : `note texting status not available (HTTP ${r ? r.status() : '?'})`);
  await ctx.close();
} catch (e) { console.log('note texting status not available', String(e).slice(0, 100)); }
// B113 piece 3 (run 0436 Dec 7 2026): the sponsor count endpoint answers (nothing is written: an empty batch and a batch for
// an event that does not exist are both turned away). Reported, never failed.
try {
  const ctx = await browser.newContext();
  const u = origin + '/_functions/sponsorViews' + query, h = { 'Content-Type': 'text/plain' };
  const a = await ctx.request.post(u, { data: '{}', headers: h });
  const b = await ctx.request.post(u, { data: JSON.stringify({ eventId: 'no-such-event-bbs-check', viewer: 'bbscheck0000000000', placement: 'web', items: [{ sponsor: 'Check', views: 1 }] }), headers: h });
  const ta = (await a.text()).slice(0, 80), tb = (await b.text()).slice(0, 80);
  const good = a.status() === 400 && /Nothing to count/.test(ta) && b.status() === 404 && /No such event/.test(tb);
  console.log(`note sponsor counts endpoint ${good ? 'ok' : 'NOT ok'} (empty ${a.status()} ${ta} · unknown event ${b.status()} ${tb})`);
  await ctx.close();
} catch (e) { console.log('note sponsor counts endpoint not checked', String(e).slice(0, 100)); }
const LOGIN_PROBE = ['/signature-brand-strategies', '/hfd-golf-classic']; // SBS-008
const rows = [];
let failed = 0;
const links = new Map(); // site path -> first page that links to it
for (const [path, markers, noApp] of PAGES) {
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
    const consoleErr = [];
    page.on('console', m => { if (m.type() === 'error') consoleErr.push(m.text().slice(0, 200)); });
    // Failed or refused requests (e.g. Wix 429 on page-code bundles or web methods) explain a stuck app.
    const netBad = [];
    page.on('response', r => { const s = r.status(); if (s >= 400) netBad.push(s + ' ' + r.url().replace(/\?.*$/, '').slice(0, 140)); });
    page.on('requestfailed', r => netBad.push('failed ' + ((r.failure() || {}).errorText || '') + ' ' + r.url().replace(/\?.*$/, '').slice(0, 140)));
    const url = pageUrl(path);
    let status = 'ok', note = '', rateLimited = false;
    try {
      // Wix answers 429 when pages are opened too fast: wait and try again (up to 3 times).
      let resp, tries = 0;
      while (true) {
        // A page that does not answer in time (net::ERR_TIMED_OUT or the 60 s limit; seen on the live check after a
        // publish, 2026-12-03, on two untouched pages) is opened again, up to 2 more times. Three in a row still fails.
        try { resp = await page.goto(url, { waitUntil: 'load', timeout: 60000 }); }
        catch (e) { const em = String(e && e.message || e); if (/ERR_TIMED_OUT|ERR_CONNECTION|ERR_NETWORK|Timeout \d+ms exceeded/.test(em) && tries < 2) { tries++; console.log(`note ${path} ${width} the page did not answer in time, opening it again (try ${tries + 1})`); netBad.length = 0; consoleErr.length = 0; await page.waitForTimeout(20000); continue; } throw e; }
        // A single 502/503/504 from Wix's servers (seen right after a publish, 2026-12-02, on a different page each time)
        // is not a page fault: open the page again, up to 2 more times. Three in a row still fails below.
        const st = resp ? resp.status() : 0;
        if (st >= 502 && st <= 504 && tries < 2) { tries++; console.log(`note ${path} ${width} HTTP ${st} from the server, opening the page again (try ${tries + 1})`); netBad.length = 0; consoleErr.length = 0; await page.waitForTimeout(20000); continue; }
        if (!resp || st !== 429 || tries >= 3) break;
        tries++;
        await page.waitForTimeout(45000);
      }
      if (resp && resp.status() === 429) { rateLimited = true; throw new Error('HTTP 429 (Wix rate limit, not a page fault)'); }
      if (!resp || resp.status() >= 400) throw new Error('HTTP ' + (resp && resp.status()));
      // Find app text inside any embed frame (wait up to 45 s for it to stop saying "Loading…").
      const waitForApp = async () => {
        let t = '', deadline = Date.now() + 45000;
        while (Date.now() < deadline) {
          t = '';
          for (const f of page.frames()) {
            if (f === page.mainFrame()) continue;
            try { t += '\n' + (await f.evaluate(() => document.body ? document.body.innerText : '')); } catch {}
          }
          const ready = markers.length ? markers.some(m => t.includes(m)) : t.replace(/\s+/g, ' ').trim().length > 40 && !STUCK.test(t);
          if (ready) return { t, ready };
          await page.waitForTimeout(1500);
        }
        return { t, ready: false };
      };
      let text = '';
      if (!noApp) {
        let r = await waitForApp();
        const r0t = r.t;
        if (!r.ready) {
          // One reload before calling it broken; a page that only loads the second time is reported as WARN.
          await page.reload({ waitUntil: 'load', timeout: 60000 });
          r = await waitForApp();
          if (r.ready) { status = 'WARN'; note = 'app loaded only after a reload'; }
          // Which stage stuck: the embed loader never got its app HTML from page code, or the app never got its data.
          const stage = !/Menu|Back|BIRDIE/i.test(r0t) ? 'loader (page code never sent the app)' : 'app (data never arrived)';
          note += (note ? '; ' : '') + 'first load stuck at ' + stage;
          if (netBad.length) note += '; bad requests: ' + [...new Set(netBad)].slice(0, 4).join(' , ');
        }
        text = r.t;
      }
      let missingBlocks = [];
      // The page code may first show an older embed copy for a moment and then switch it to the loader: wait up to 25 s.
      for (let until = Date.now() + 25000; ;) {
        missingBlocks = [];
        for (const id of (BLOCKS[path] || [])) {
          let has = false;
          for (const f of page.frames()) {
            if (f === page.mainFrame()) continue;
            try { if (await f.evaluate((i) => !!document.getElementById(i), id)) { has = true; break; } } catch {}
          }
          if (!has) missingBlocks.push(id);
        }
        if (!missingBlocks.length || Date.now() > until) break;
        await page.waitForTimeout(1500);
      }
      if ((BLOCKS[path] || []).length && !missingBlocks.length) { const r2 = await waitForApp(); text = r2.t || text; }
      // S-014 (Kevin, Dec 9 2026): the members app has the Who's playing screen, My Season list, and no "MGA Score Average" words.
      if (path.startsWith('/members') && !missingBlocks.length) {
        let s14 = null;
        for (const f of page.frames()) { if (f === page.mainFrame()) continue; try { const r = await f.evaluate(() => (document.getElementById('bbs-s014') ? { who: typeof routes !== 'undefined' && typeof routes.shWho === 'function', sa: /score average/i.test(document.documentElement.outerHTML) } : null)); if (r) { s14 = r; break; } } catch {} }
        if (s14 && (!s14.who || s14.sa)) missingBlocks.push('S-014 check (' + (!s14.who ? "no Who's playing screen" : '"score average" words still on the page') + ')');
        // S-015 (Kevin, Dec 9 2026, 2:47 PM): short event cards open their Details screen.
        let s15 = null;
        for (const f of page.frames()) { if (f === page.mainFrame()) continue; try { const r = await f.evaluate(() => (document.getElementById('bbs-s015') ? { det: typeof routes !== 'undefined' && typeof routes.shDet === 'function' } : null)); if (r) { s15 = r; break; } } catch {} }
        if (s15 && !s15.det) missingBlocks.push('S-015 check (no event Details screen)');
        // Kurt Lilley's sketch (Dec 16 2026, via Kevin): the My Season box has the Hole in One Club list (Events | Entry | Paid | Owed).
        let kh = null;
        for (const f of page.frames()) { if (f === page.mainFrame()) continue; try { const r = await f.evaluate(() => { const b = document.getElementById('bbs-sterhome'); return b ? { hio: /sh-hio/.test(b.textContent) && /Hole in One Club/.test(b.textContent) } : null; }); if (r) { kh = r; break; } } catch {} }
        if (kh && !kh.hio) missingBlocks.push('My Season check (no Hole in One Club list)');
      }
      const mainText = await page.evaluate(() => document.body.innerText);
      const all = text + '\n' + mainText;
      if (noApp) { /* native page: no app to wait for */ }
      else if (markers.length && !markers.some(m => all.includes(m))) { status = 'FAIL'; note = 'expected text not shown: ' + markers.join(' / ') + (note ? '; ' + note : ''); }
      else if (!markers.length && /Loading…/.test(text) && text.replace(/Loading…|\s/g, '').length < 40) { status = 'FAIL'; note = 'app stuck on Loading…' + (note ? '; ' + note : ''); }
      if (missingBlocks.length && status !== 'FAIL') { status = 'FAIL'; note = 'app is missing its feature block: ' + missingBlocks.join(', ') + (note ? '; ' + note : ''); }
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      if (wide && width < 500) { status = 'FAIL'; note += (note ? '; ' : '') + 'sideways scroll at phone width'; }
      await measure(page, path, width, path);
      if (width < 500 && !LONG_ALLOWED.includes(path)) await a11yCheck(page, path, width);
      if (path.startsWith('/_functions/events')) {
        // B127 piece 2: the page's style is its own file (/_functions/eventsCss); no style rules = plain text.
        try {
          const st = await page.evaluate(() => ({ rules: [...document.styleSheets].reduce((n, s) => { try { return n + s.cssRules.length; } catch { return n; } }, 0), h1: (document.querySelector('h1') || {}).textContent || '', n: document.querySelectorAll('li.ev').length, robots: (document.querySelector('meta[name=robots]') || {}).content || '' }));
          console.log(`note ${path} ${width} events listed ${st.n} · robots ${st.robots} · style rules ${st.rules}`);
          if (!/Golf events you can join|Eventos de golf en los que puede jugar|Tournois de golf ouverts aux joueurs/.test(st.h1)) { status = 'FAIL'; note += (note ? '; ' : '') + 'events page heading missing'; }
          else if (!st.rules) { status = 'FAIL'; note += (note ? '; ' : '') + 'events page has no style (blocked or missing /_functions/eventsCss)'; }
        } catch (e) {}
      }
      if (path.startsWith('/_functions/learn')) {
        // B126: golf basics pages; style is its own file (/_functions/learnCss); no style rules = plain text.
        try {
          const st = await page.evaluate(() => ({ rules: [...document.styleSheets].reduce((n, s) => { try { return n + s.cssRules.length; } catch { return n; } }, 0), h1: (document.querySelector('h1') || {}).textContent || '', secs: document.querySelectorAll('details.sec').length, tiles: document.querySelectorAll('a.tile').length }));
          console.log(`note ${path} ${width} learn "${st.h1}" · sections ${st.secs} · tiles ${st.tiles} · style rules ${st.rules}`);
          if (!/Golf basics|Golf lingo dictionary|Las partes de un campo de golf|Guide des clubs de golf|Your first scramble|Cómo se puntúa un scramble/.test(st.h1)) { status = 'FAIL'; note += (note ? '; ' : '') + 'learn page heading missing'; }
          else if (!st.rules) { status = 'FAIL'; note += (note ? '; ' : '') + 'learn page has no style (blocked or missing /_functions/learnCss)'; }
        } catch (e) {}
      }
      if (path.startsWith('/_functions/demo')) {
        // B112 demo: GitHub's browser measured it taller than a local browser (1416 px vs about 1100 at 390). List what
        // takes the room (each part of the page and its height) and the fonts in use, so the next change aims at the right part.
        try {
          const parts = await page.evaluate(() => {
            const out = [];
            const name = (c) => c.tagName.toLowerCase() + (c.id ? '#' + c.id : '') + (c.className && typeof c.className === 'string' ? '.' + c.className.split(' ')[0] : '');
            for (const c of document.body.children) {
              const h = Math.round(c.getBoundingClientRect().height); if (h < 20) continue;
              const kids = [...c.querySelectorAll(':scope > *, :scope > .wrap > *')].map(k => [k, Math.round(k.getBoundingClientRect().height)]).filter(x => x[1] >= 30).map(x => name(x[0]) + ' ' + x[1]);
              out.push(name(c) + ' ' + h + (kids.length ? ' [' + kids.join(', ') + ']' : ''));
            }
            const f = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).fontFamily.slice(0, 40) + ' ' + Math.round(e.getBoundingClientRect().height) + 'px' : '-'; };
            return out.join(' · ') + ' | h1 ' + f('h1') + ' | body ' + f('#st');
          });
          console.log(`note ${path} ${width} parts: ${parts.slice(0, 900)}`);
          // Is the page's own style and script running? (Times New Roman above means its <style> was not applied.)
          const st = await page.evaluate(() => ({ styles: document.styleSheets.length, rules: [...document.styleSheets].reduce((n, s) => { try { return n + s.cssRules.length; } catch { return n; } }, 0), script: typeof window.demoSim, tags: document.querySelectorAll('style').length + ' style / ' + document.querySelectorAll('script').length + ' script' }));
          const hr = await page.request.get(page.url()); const hd = hr.headers();
          console.log(`note ${path} ${width} style/script: ${JSON.stringify(st)} | csp: ${(hd['content-security-policy'] || 'none').slice(0, 300)} | type: ${hd['content-type'] || ''}`);
          // Run 2236 Dec 6: the page's style is its own file (/_functions/demoCss); no style rules means the page shows as plain text.
          if (!st.rules) { status = 'FAIL'; note += (note ? '; ' : '') + 'demo page has no style (blocked or missing /_functions/demoCss)'; }
          else if (st.script !== 'function') console.log(`WARN ${path} ${width} demo script did not run (the page still works by links)`);
        } catch (e) {}
      }
      if (/^\/members/.test(path) && width < 500) {
        // Contact us (Kevin, Dec 6 2026): the site-wide button (Wix Custom Code) reads "Contact us" on the Sterling MGA club link
        // once the add-on in docs/custom-code/contact-us-addon.html is pasted; everywhere else "Tell Kevin". Reported, not failed.
        try { const lab = await page.evaluate(() => { const b = document.getElementById('bbsTk'); return b ? b.textContent.trim() : '(no button)'; }); console.log(`note ${path} ${width} site-wide button "${lab}"`); } catch (e) {}
      }
      if (path === '/' && width > 1000) {
        // Dec 1 list B106c / B106b (reported, not failed): old text of the 7 hidden Home sections still in the server HTML, and the H2 headings
        // the server sends as text versus those drawn only inside embeds.
        try {
          const raw = await (await page.request.get(url)).text();
          const OLD = ["Run your whole golf event from players", 'Sterling CC MGA', 'Willett 2-Man Challenge', 'Cox Classic 13', 'iPhone', 'Android', 'Every logo placement is tracked'];
          const vis = await page.evaluate((OLD) => OLD.map(s => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, seen = false, shown = false;
            while ((n = w.nextNode())) { if (!n.textContent.includes(s.slice(0, 20))) continue; seen = true; const e = n.parentElement, r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden') shown = true; }
            return seen ? (shown ? 'shown' : 'hidden') : 'not in page'; }), OLD);
          console.log(`note / ${width} B106c old Home text: ` + OLD.map((s, i) => `"${s.slice(0, 24)}" server ${raw.includes(s) ? 'yes' : 'no'}/${vis[i]}`).join(' | '));
          const h2s = [...raw.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
          console.log(`note / ${width} B106b server H2s (${h2s.length}): ` + h2s.slice(0, 20).map(t => '"' + t.slice(0, 40) + '"').join(', '));
        } catch (e) { console.log('note / home text check failed', String(e).slice(0, 120)); }
      }
      if (width < 500 && (path === '/' || path === '/faq')) {
        // Dec 1 list B110b (reported, not failed): open each FAQ answer (aria-expanded toggles and <details>, in the page and its embeds)
        // at 390 and 768 px; an answer is 'cut' when its box clips it or the embed's box is shorter than the content, 'covered' when
        // something else lies over its last line.
        const faqPass = async (w) => {
          const res = [];
          for (const f of page.frames()) {
            let r = null;
            try {
              r = await f.evaluate(async () => {
                const vis = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
                const tg = [...document.querySelectorAll('[aria-expanded="false"]:not(nav *):not(header *), details:not([open]) > summary')].filter(vis).filter(e => e.tagName !== 'A' && !e.closest('a,[role=dialog]')).filter(e => !/menu|navigation|cookie/i.test((e.getAttribute('aria-label') || '') + ' ' + e.className)).slice(0, 12);
                const out = [];
                for (const t of tg) {
                  const q = (t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 34);
                  t.scrollIntoView({ block: 'start' }); t.click(); await new Promise(z => setTimeout(z, 800));
                  let reg = t.getAttribute('aria-controls') && document.getElementById(t.getAttribute('aria-controls'));
                  if (!reg && t.tagName === 'SUMMARY') reg = t.parentElement;
                  if (!reg) reg = t.nextElementSibling || t.parentElement.nextElementSibling;
                  let st = 'ok';
                  if (!reg || !vis(reg)) st = 'did not open';
                  else {
                    const b = reg.getBoundingClientRect();
                    if (reg.scrollHeight > reg.clientHeight + 2 && /hidden|clip/.test(getComputedStyle(reg).overflowY)) st = 'cut (' + (reg.scrollHeight - reg.clientHeight) + ' px)';
                    reg.scrollIntoView({ block: 'end' }); const b2 = reg.getBoundingClientRect();
                    const y = Math.min(innerHeight - 2, b2.bottom - 6), x = b2.left + Math.min(40, b2.width / 2);
                    const hit = document.elementFromPoint(x, y);
                    if (st === 'ok' && hit && !reg.contains(hit) && !t.contains(hit) && !hit.contains(reg)) st = 'covered by ' + hit.tagName.toLowerCase() + (hit.id ? '#' + hit.id : '');
                  }
                  out.push(q + ': ' + st);
                  t.click(); await new Promise(z => setTimeout(z, 300));
                }
                return { out, over: Math.max(0, document.documentElement.scrollHeight - innerHeight) };
              });
            } catch (e) { continue; }
            if (!r || !r.out.length) continue;
            const inEmbed = f !== page.mainFrame();
            res.push((inEmbed ? 'embed' + (r.over > 2 ? ' (content ' + r.over + ' px taller than its box)' : '') + ': ' : '') + r.out.join(' | '));
          }
          if (!res.length) { // tell what the FAQ is made of, so the check can learn it
            for (const f of page.frames()) {
              try {
                const d = await f.evaluate(() => { const qs = [...document.querySelectorAll('body *')].filter(e => !e.children.length && /\?\s*$/.test(e.textContent.trim()) && e.textContent.trim().length > 12).slice(0, 3);
                  return { url: location.host + location.pathname.slice(0, 30), acc: document.querySelectorAll('[class*="ccordion" i],[data-hook*="ccordion" i],[data-testid*="ccordion" i]').length, rb: document.querySelectorAll('[role=button]').length, det: document.querySelectorAll('details').length,
                    qs: qs.map(e => { const c = []; let x = e; for (let i = 0; i < 4 && x; i++, x = x.parentElement) c.push(x.tagName.toLowerCase() + (x.getAttribute('role') ? '[' + x.getAttribute('role') + ']' : '') + (x.getAttribute('data-hook') ? '{' + x.getAttribute('data-hook') + '}' : '') + '.' + String(x.className || '').slice(0, 24)); return e.textContent.trim().slice(0, 30) + ' <' + c.join(' < '); }) }; });
                if (d.qs.length || d.acc) console.log(`note ${path} ${w} B110b structure ${JSON.stringify(d)}`);
              } catch (e) {}
            }
          }
          console.log(`note ${path} ${w} B110b FAQ answers: ` + (res.length ? res.join(' || ') : 'no accordion found'));
        };
        try {
          const vp = page.viewportSize();
          await faqPass(vp.width);
          await page.setViewportSize({ width: 768, height: 1024 }); await page.waitForTimeout(1500);
          await faqPass(768);
          await page.setViewportSize(vp); await page.waitForTimeout(1000);
        } catch (e) { console.log(`note ${path} B110b check failed`, String(e).slice(0, 120)); }
      }
      if (width > 1000 && (path === '/' || NOAPP_PATHS.includes(path)) && !['/privacy', '/terms'].includes(path)) {
        // Dec 1 list B108b truth check (reported, not failed): claims the site must not make as features, client names and prices,
        // in the page's own text (shown or hidden) and in its embeds.
        try {
          const CLAIMS = /GHIN|USGA|App Store|Google Play|iPhone|Android|pay online|online payment|every logo|fundraising total|raised so far|shot tracking|fairways|putts|merchandise|\$\s?\d|Sterling|Willett|Cox Classic|Le Triomphe|Barnett|Bill Henry|HFD|Signature Brand|email and text members/gi;
          const hits = [];
          for (const f of page.frames()) {
            let items = [];
            try {
              items = await f.evaluate((src) => { const re = new RegExp(src, 'gi'), out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
                while ((n = w.nextNode())) { const t = n.textContent; if (!t.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName)) continue; re.lastIndex = 0; let m;
                  while ((m = re.exec(t))) { const e = n.parentElement, r = e.getBoundingClientRect(); const shown = r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
                    out.push((shown ? 'shown' : 'hidden') + ' "' + t.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ').trim() + '"'); } }
                return out; }, CLAIMS.source);
            } catch (e) { continue; }
            items.forEach(x => hits.push((f === page.mainFrame() ? '' : 'embed ') + x));
          }
          const uniq = [...new Set(hits)];
          console.log(`note ${path} ${width} B108b claims (${uniq.length}): ` + (uniq.length ? uniq.slice(0, 25).join(' | ') : 'none'));
        } catch (e) { console.log(`note ${path} B108b check failed`, String(e).slice(0, 120)); }
      }
      // Kevin, Dec 29 2026: on a golf club's page the club leads (no Birdie Board Solutions strip); the other client pages keep it, with no
      // empty gap under it; each has its own tab title and stays out of search engines.
      if (CLIENT_TOPS[path]) {
        try {
          await page.evaluate(() => scrollTo(0, 0));
          const c = await page.evaluate(() => { const h = document.querySelector('.header, header, #SITE_HEADER'), r = h && h.getBoundingClientRect(), f = [...document.querySelectorAll('iframe')].map(i => i.getBoundingClientRect()).filter(q => q.width > 250 && q.height > 250)[0]; const m = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '';
            return { head: r ? Math.round(r.height) : 0, bottom: r ? Math.round(r.bottom) : 0, app: f ? Math.round(f.top) : -1, robots: m('robots'), top: !!document.querySelector('[class*="bbs-clubtop"]'), page: !!document.querySelector('[class*="bbs-clientpage"]'), tell: !![...document.querySelectorAll('button')].find(b => /^Tell Kevin/.test(b.getAttribute('aria-label') || '') && b.getBoundingClientRect().height > 0) }; });
          const t = await page.title(), club = CLIENT_TOPS[path] === 'club', bad = [];
          if (club && (c.head > 0 || c.app > 12)) bad.push('the Birdie Board Solutions strip still takes room at the top');
          if (!club && c.app - c.bottom > 12) bad.push('empty gap under the header');
          if (/^(Golf Trip|Group Game Day|Ryder Cup|Bill Henry's Rack|Willett 2-Man|Cox Classic \| Birdie|Le Triomphe) \| Birdie/.test(t) && !/^Cox Classic|^Group Game Day/.test(t)) bad.push('tab title "' + t + '"');
          console.log(`note ${path} ${width} client top: ${JSON.stringify(c)} tab "${t}"` + (bad.length ? ' PROBLEM ' + bad.join('; ') : ' ok'));
          if (bad.length) console.log('note ' + path + ' ' + width + ' dom ' + await page.evaluate(() => { const tag = (e) => '<' + e.tagName.toLowerCase() + [...e.attributes].filter(a => a.name !== 'srcdoc').map(a => ' ' + a.name + '="' + String(a.value).slice(0, 90) + '"').join('') + '>'; const f = [...document.querySelectorAll('iframe')].filter(i => i.getBoundingClientRect().height > 250)[0]; const up = []; for (let e = f; e && e !== document.documentElement; e = e.parentElement) up.push(tag(e) + '@' + Math.round(e.getBoundingClientRect().top)); const h = document.querySelector('.header, header'); return up.join(' < ') + ' HEADER ' + (h ? h.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').slice(0, 2500) : 'none'); }).catch(() => ''));
          if (bad.length && status === 'ok') { status = 'WARN'; note += (note ? '; ' : '') + bad.join('; '); }
        } catch (e) { console.log('note client top check failed', String(e).slice(0, 120)); }
      }
      if (/[?&]club=/.test(path)) {
        // Club link: report the tab title and what the site's own header shows (the Birdie Board Solutions strip should be hidden).
        try {
          const hd = await page.evaluate(() => { const v = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
            const h = document.querySelector('header, #SITE_HEADER'); const imgs = [...document.querySelectorAll('img')].filter(i => v(i) && i.getBoundingClientRect().top < 160 && !i.closest('iframe')).map(i => (i.alt || '').slice(0, 40) + ' ' + (i.src || '').replace(/\?.*$/, '').slice(-40));
            return { header: h ? (h.id || h.tagName) + ' ' + Math.round(h.getBoundingClientRect().height) + 'px ' + (v(h) ? 'shown' : 'hidden') : 'none', imgs: imgs.slice(0, 4), og: (document.querySelector('meta[property="og:image"]') || {}).content || '' }; });
          console.log(`note ${path} ${width} tab title "${await page.title()}" | site header ${hd.header} | images at top: ${JSON.stringify(hd.imgs)} | og:image ${hd.og.slice(0, 90)}`);
          if (!/Sterling/.test(await page.title()) && status === 'ok') { status = 'WARN'; note += (note ? '; ' : '') + 'tab title is not the club name'; }
        } catch (e) { console.log('note club header check failed', String(e).slice(0, 120)); }
      }
      if (width < 500 && status !== 'FAIL') {
        // App content wider than its embed also scrolls sideways for the visitor.
        for (const f of page.frames()) {
          if (f === page.mainFrame()) continue;
          let w = false;
          try { w = await f.evaluate(() => !!document.body && document.documentElement.clientWidth > 0 && document.documentElement.scrollWidth > document.documentElement.clientWidth + 2); } catch {}
          if (w) {
            // Say what sticks out, so it can be fixed without guessing (Dec 29 2026).
            try { console.log(`note ${path} ${width} sticks out: ` + (await f.evaluate(() => { const W = document.documentElement.clientWidth, o = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 2) o.push(`${e.tagName}#${e.id}.${String(e.getAttribute('class') || '').slice(0, 40)} ${Math.round(r.left)}-${Math.round(r.right)} "${(e.textContent || '').trim().slice(0, 24)}"`); } return `width ${W}, content ${document.documentElement.scrollWidth}: ` + o.slice(0, 12).join(' | '); })).slice(0, 1500)); } catch (e) { }
            status = 'WARN'; note += (note ? '; ' : '') + 'app content scrolls sideways at phone width'; break; }
        }
      }
    } catch (e) { status = 'FAIL'; note = String(e.message || e).slice(0, 200); }
    const own = errors.filter(e => !/usercentrics|google|facebook|analytics|thunderbolt|wix-?bi/i.test(e));
    if (own.length && status !== 'FAIL') { status = 'WARN'; note += (note ? '; ' : '') + 'page errors: ' + own.slice(0, 3).join(' | '); }
    if (width >= 500) {
      for (const f of page.frames()) {
        try {
          const hrefs = await f.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map(a => a.href));
          for (const h of hrefs) {
            try { const u = new URL(h); if (u.origin === origin && !/^\/_/.test(u.pathname)) { const k = u.pathname.replace(/\/$/, '') || '/'; if (!links.has(k)) links.set(k, path); } } catch {}
          }
        } catch {}
      }
    }
    // B113 (run 0436 Dec 7 2026): with ?bbscount=1 on the input URL, say what the charity page's sponsor counter did.
    if (/bbscount=1/.test(input) && path === '/hfd-golf-classic') {
      await page.waitForTimeout(5000);
      for (const f of page.frames()) {
        try { const st = await f.evaluate(() => window.__spv ? JSON.stringify({ q: window.__BBS_Q, pub: document.documentElement.dataset.spv || '', seen: Object.keys(window.__spv.seen), sent: window.__spv.sent(), batch: (window.__spv.batch || '').slice(0, 200), beacon: typeof navigator.sendBeacon }) : ''); if (st) console.log('note spv', width, st); } catch {}
      }
      for (const e of consoleErr.slice(0, 5)) console.log('  console', e);
    }
    const shot = `screenshots/${(path.replace(/\W+/g, '_') || 'home')}_${width}.png`;
    try { await page.screenshot({ path: shot }); } catch {}
    if (status === 'FAIL' && !rateLimited) {
      // Diagnostics for the log: what the frames show and what went wrong in the browser.
      try {
        for (const f of page.frames()) {
          if (f === page.mainFrame()) continue;
          let t = ''; try { t = await f.evaluate(() => document.body ? document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) : '(no body)'); } catch (e) { t = '(not readable)'; }
          console.log('  frame', f.url().slice(0, 120), '|', t);
        }
      } catch {}
      for (const e of errors.slice(0, 5)) console.log('  pageerror', e);
      for (const e of consoleErr.slice(0, 8)) console.log('  console', e);
      for (const e of [...new Set(netBad)].slice(0, 12)) console.log('  request', e);
    }
    if (status === 'FAIL' && rateLimited) status = 'WARN';
    if (status === 'FAIL') failed++;
    rows.push(`| ${path} | ${width} | ${status} | ${note.replace(/\|/g, '/')} |`);
    console.log(status, path, width, note);
    // SBS-008 (Dec 7 2026): does the site header's Log In open Wix's sign-in box? Once at 390 on the SBS and HFD pages: tap
    // Log In, wait up to 8 s for a visible dialog, print 'ok|FAIL login <page> 390' and any 403 seen, then press Escape.
    // Never types into it and never taps a button inside it. Reported only: it never fails the site check.
    if (LOGIN_PROBE.includes(path) && width < 500 && status !== 'FAIL') {
      try {
        const before = netBad.length;
        const btn = page.locator('header button, header [role="button"], header a, #SITE_HEADER button, #SITE_HEADER [role="button"]').filter({ hasText: /^\s*log ?in\s*$/i }).first();
        if (!(await btn.count())) console.log(`FAIL login ${path} ${width} no Log In in the site header`);
        else {
          await btn.click({ timeout: 8000 });
          const t0 = Date.now(); let seen = '';
          while (Date.now() - t0 < 8000 && !seen) {
            seen = await page.evaluate(() => { const v = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 150 && r.height > 150 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
              const d = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], [id*="memberLoginDialog" i], [id*="signUpDialog" i], [data-testid*="login" i], [data-testid*="signup" i], iframe[src*="login" i], iframe[src*="signup" i]')].find(v);
              return d ? (d.getAttribute('role') || d.tagName.toLowerCase()) + ' ' + ((d.id || d.getAttribute('data-testid') || '') + ' ' + (d.innerText || '').replace(/\s+/g, ' ').slice(0, 60)).trim() : ''; }).catch(() => '');
            if (!seen) await page.waitForTimeout(400);
          }
          const f403 = [...new Set(netBad.slice(before))].filter(x => /^40[13] /.test(x)).slice(0, 4);
          console.log(`${seen ? 'ok' : 'FAIL'} login ${path} ${width} ${seen ? 'sign-in box opened (' + seen.slice(0, 90) + ')' : 'no sign-in box within 8 s'}${f403.length ? ' · ' + f403.join(' | ') : ''}`);
          await page.keyboard.press('Escape').catch(() => {});
        }
      } catch (e) { console.log(`FAIL login ${path} ${width} check error ${String(e).slice(0, 120)}`); }
    }
    await ctx.close();
    await new Promise(r => setTimeout(r, 3000)); // pace page loads so Wix does not rate-limit the check
  }
}
// Every site link found on any page must open (no 404). Paced so Wix does not rate-limit the check.
{
  const ctx = await browser.newContext();
  const checked = new Set(PAGES.map(p => p[0]));
  for (const [link, from] of links) {
    if (checked.has(link)) continue;
    let code = 0, tries = 0;
    while (true) {
      try { code = (await ctx.request.get(origin + link + query, { timeout: 60000, maxRedirects: 5 })).status(); } catch (e) { code = -1; }
      if (code !== 429 || tries >= 3) break;
      tries++; await new Promise(r => setTimeout(r, 45000));
    }
    const status = code === 404 || code === 410 ? 'FAIL' : (code >= 200 && code < 400) ? 'ok' : 'WARN';
    if (status === 'FAIL') failed++;
    const note = `link from ${from}: HTTP ${code}`;
    rows.push(`| ${link} (link) | – | ${status} | ${note} |`);
    console.log(status, link, 'link', note);
    await new Promise(r => setTimeout(r, 1500));
  }
  await ctx.close();
  console.log('links found on pages:', links.size, '(beyond the page list:', [...links.keys()].filter(k => !checked.has(k)).length + ')');
}
// QA sweep (signed out): at phone width, tap every safe button/tile inside each page's app and check that
// the screen is not left blank, the app shows no new errors, the new screen starts at the top of the page,
// and the app's own Back returns exactly one screen. Runs only when TAPS=1 (site-check input "taps").
// Findings are WARN (QA list), not FAIL, so a publish is never blocked by them.
// Never taps anything that could send, save, pay, sign in/up, print, upload or contact anyone.
const SKIP = /send|submit|save|delete|remove|pay|checkout|subscribe|buy|sign ?up|join|register|log ?(in|out)|sign ?(in|out)|e-?mail|\btext\b|sms|call|print|tell kevin|upload|request|approve|reset|clear|post|share|download|copy|install|confirm|yes|ok\b/i;
const BACK = /^\s*(‹|←|<)?\s*back\s*$/i;
if (process.env.TAPS === '1') {
  const MAXTAPS = 20;
  for (const [path, markers, noApp] of PAGES) {
    if (noApp) continue;
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
    page.on('dialog', d => d.dismiss().catch(() => {}));
    // The site's cookie banner (first visit only) lies over the bottom of a phone screen, where the app's floating
    // Back button sits, until the visitor answers it. The tap pass tests the app as a visitor who has answered it:
    // the banner is hidden here (never clicked). Found Dec 1 2026: it was why Back on /members "did not go back".
    await page.addInitScript(() => {
      if (window.top !== window) return;
      const add = () => { const st = document.createElement('style'); st.textContent = '#usercentrics-cmp-ui{display:none!important}'; (document.head || document.documentElement).appendChild(st); };
      if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
    });
    page.on('popup', p => p.close().catch(() => {}));
    const url = pageUrl(path);
    const appFrames = () => page.frames().filter(f => f !== page.mainFrame());
    const frameText = async () => {
      let t = '';
      for (const f of appFrames()) { try { t += '\n' + (await f.evaluate(() => document.body ? document.body.innerText : '')); } catch {} }
      return t.replace(/\s+/g, ' ').trim();
    };
    const open = async () => {
      for (let i = 0; i < 4; i++) {
        const r = await page.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => null);
        if (r && r.status() === 429) { await page.waitForTimeout(45000); continue; }
        break;
      }
      // The page code may first show an older embed copy for a moment and then switch it to the loader. Wait
      // (up to 25 s) for the repo app's feature blocks, so the taps land on the app people get, not the old copy.
      const ids = BLOCKS[path] || [];
      for (const until = Date.now() + 25000; ids.length && Date.now() < until;) {
        let n = 0;
        for (const id of ids) for (const f of appFrames()) { try { if (await f.evaluate((i) => !!document.getElementById(i), id)) { n++; break; } } catch {} }
        if (n === ids.length) break;
        await page.waitForTimeout(1500);
      }
      const deadline = Date.now() + 45000;
      while (Date.now() < deadline) {
        const t = await frameText();
        if (markers.length ? markers.some(m => t.includes(m)) : t.length > 40 && !STUCK.test(t)) break;
        await page.waitForTimeout(1500);
      }
      await page.waitForTimeout(1000);
      // Let the app finish drawing (late tiles and counts) so every run scans the same controls: wait until
      // two reads 1.2 s apart match, up to 9 s.
      for (let i = 0, last = await frameText(); i < 7; i++) {
        await page.waitForTimeout(1200);
        const t = await frameText();
        if (t === last) break;
        last = t;
      }
      // Never let a tap print, open a window or leave a dialog open.
      for (const f of appFrames()) { try { await f.evaluate(() => { window.print = () => {}; window.open = () => null; window.alert = () => {}; window.confirm = () => false; window.prompt = () => null; }); } catch {} }
    };
    // Visible tappable controls in the app frames, in page order: [frameIndex, index, label].
    const controls = async () => {
      const out = [];
      const fs_ = appFrames();
      for (let fi = 0; fi < fs_.length; fi++) {
        let list = [];
        try {
          list = await fs_[fi].evaluate(() => {
            // Clear old tags first: a control hidden since the last scan would keep its number and be found
            // before the visible control that now has it (the click then fails as "could not be tapped").
            document.querySelectorAll('[data-bbs-tap]').forEach(el => el.removeAttribute('data-bbs-tap'));
            const els = Array.from(document.querySelectorAll('button, [role=button], a[href^="#"], a:not([href]), [onclick], .tile, .card[data-go], [data-go], [data-page]'));
            const seen = new Set(); const res = [];
            els.forEach((el) => {
              if (seen.has(el)) return; seen.add(el);
              const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
              if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none' || el.disabled) return;
              const label = (el.innerText || el.getAttribute('aria-label') || el.title || '').replace(/\s+/g, ' ').trim().slice(0, 40);
              if (!label) return;
              el.setAttribute('data-bbs-tap', String(res.length));
              res.push(label);
            });
            return res;
          });
        } catch {}
        list.forEach((label, i) => out.push([fi, i, label]));
      }
      return out;
    };
    // Tap a tagged control. Some apps re-draw their screen every few seconds (the tagged element is replaced),
    // so when the tag is gone, scan again and tap the control with the same label (up to 3 tries).
    const clickTag = async (f, idx, label) => {
      let err;
      for (let t = 0; t < 3; t++) {
        try { await f.click(`[data-bbs-tap="${idx}"]`, { timeout: t < 2 ? 2500 : 5000 }); return; } catch (e) { err = e; }
        const again = (await controls()).find(x => x[2] === label);
        if (!again) break;
        f = appFrames()[again[0]]; idx = again[1];
      }
      console.log('  click detail', label, '|', String(err && err.message || err).split('\n').slice(0, 8).map(l => l.trim()).join(' / ').slice(0, 400));
      // Fallback, like a finger: tap the control's centre with the mouse where it is drawn right now. A floating
      // control (the Back button) follows the visible part of the page, so after any scroll wait for it to settle
      // and measure again instead of tapping where it used to be.
      try {
        const vh = (page.viewportSize() || { height: 844 }).height;
        for (let k = 0; k < 4; k++) {
          const pt = await f.evaluate((i) => {
            const el = document.querySelector(`[data-bbs-tap="${i}"]`); if (!el) return null;
            const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
            const hit = document.elementFromPoint(x, y);
            return { x, y, free: !!hit && (hit === el || el.contains(hit)) };
          }, idx);
          const box = pt && await (await f.frameElement()).boundingBox();
          if (!pt || !box) break;
          const y = box.y + pt.y;
          if (y >= 10 && y <= vh - 10) {
            if (!pt.free) break;
            // What the Wix page itself has at that point: the app's frame, or something lying over it.
            const top = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); if (!e) return 'nothing'; return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.tagName === 'IFRAME' ? '' : ' "' + (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 30) + '"'); }, [box.x + pt.x, y]).catch(() => '?');
            const got = await f.evaluate((i) => { const el = document.querySelector(`[data-bbs-tap="${i}"]`); if (!el) return; window.__bbsGot = 0; el.addEventListener('click', () => { window.__bbsGot = 1; }, { once: true, capture: true }); }, idx).then(() => true).catch(() => false);
            await page.mouse.click(box.x + pt.x, y);
            await page.waitForTimeout(150);
            const reached = got ? await f.evaluate(() => window.__bbsGot === 1).catch(() => null) : null;
            console.log('  click detail', label, `| tapped by mouse at its centre instead (${Math.round(box.x + pt.x)},${Math.round(y)}; page has ${top} there; the control ${reached === false ? 'did NOT get the tap' : reached ? 'got the tap' : 'was replaced'})`);
            return;
          }
          if (k === 0) await f.evaluate((i) => { const el = document.querySelector(`[data-bbs-tap="${i}"]`); if (el) el.scrollIntoView({ block: 'center', inline: 'center' }); }, idx);
          else await page.evaluate((dy) => window.scrollBy(0, dy), Math.round(y - vh / 2));
          await page.waitForTimeout(700);
        }
      } catch {}
      throw err;
    };
    let taps = 0, warns = 0;
    const note = (msg) => { warns++; rows.push(`| ${path} (tap) | 390 | WARN | ${msg.replace(/\|/g, '/')} |`); console.log('WARN', path, 'tap', msg); };
    // Print views: tap a Print control with window.print stubbed (no print box ever opens), and the moment
    // the app asks to print, read what the print stylesheet shows (print media emulated). Checks it is not
    // blank and holds no undefined/NaN/[object Object]. printFound = [screen label or '', print label].
    const printFound = [];
    let printsRead = 0;
    const readPrint = async (screenLabel, printLabel) => {
      const where = (screenLabel ? `"${screenLabel}" → ` : '') + `"${printLabel}"`;
      const stub = async () => { for (const fr of appFrames()) { try { await fr.evaluate(() => { window.__bbsPrinted = 0; window.__bbsOpened = 0; window.print = () => { window.__bbsPrinted++; }; window.open = () => { window.__bbsOpened++; return null; }; }); } catch {} } };
      const pwWhy = (e) => String(e.message || e).split('\n').find(l => /waiting|not |intercept|outside|detached|unstable|visible/i.test(l)) || String(e.message || e).split('\n')[0];
      let f, printed = false, opened = false, seen = [];
      // Up to two levels: a "Print preview" control may open a preview with its own Print button.
      for (let level = 0, want = printLabel; level < 2 && !printed; level++) {
        const ctl = await controls();
        const c = level === 0 ? ctl.find(x => x[2] === want) : ctl.find(x => isPrint(x[2]) && !seen.includes(x[2]));
        if (level === 0) seen = ctl.map(x => x[2]);
        if (!c) { note(`print ${where}: ${level === 0 ? 'control not found again' : 'nothing printed and no Print button in what it opened (shows: ' + (await frameText()).slice(0, 80) + ')'}`); return; }
        f = appFrames()[c[0]];
        await stub();
        try { await clickTag(f, c[1], c[2]); } catch (e) { note(`print ${where}${level ? ' → "' + c[2] + '"' : ''} could not be tapped: ${pwWhy(e).trim().slice(0, 90)}`); return; }
        for (let i = 0; i < 40 && !printed; i++) {
          await page.waitForTimeout(100);
          for (const fr of appFrames()) { try { const s = await fr.evaluate(() => [window.__bbsPrinted || 0, window.__bbsOpened || 0]); if (s[0]) { printed = true; f = fr; } if (s[1]) opened = true; } catch {} }
        }
      }
      if (!printed) { note(`print ${where}: nothing printed${opened ? ' (tried to open a new window)' : ''} – may need sign-in or a choice first`); return; }
      await page.emulateMedia({ media: 'print' });
      let txt = '';
      try { txt = (await f.evaluate(() => document.body ? document.body.innerText : '')).replace(/\s+/g, ' ').trim(); } catch {}
      await page.emulateMedia({ media: 'screen' });
      printsRead++;
      const bad = txt.match(/\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b/);
      if (txt.replace(/Loading…/g, '').length < 30) note(`print ${where}: print view is blank (${txt.length} chars)`);
      else if (bad) note(`print ${where}: print view shows "${bad[0]}": …${txt.slice(Math.max(0, bad.index - 40), bad.index + 20)}…`);
      else console.log('ok', path, 'print', `${where}: ${txt.length} chars – ${txt.slice(0, 70)}`);
      await page.waitForTimeout(1800);
    };
    const isPrint = (l) => /print/i.test(l) && !/send|e-?mail|\btext\b|share|upload|pay|delete|post|submit/i.test(l);
    try {
      await open();
      const home = await controls();
      for (const c of home) if (isPrint(c[2]) && !printFound.some(p => p[1] === c[2])) printFound.push(['', c[2]]);
      const all = home.filter(c => !SKIP.test(c[2]) && !BACK.test(c[2]) && !/menu/i.test(c[2]));
      const labels = [...new Set(all.map(c => c[2]))].slice(0, MAXTAPS);
      let dirty = false;
      const skipped = [];
      if (all.length && new Set(all.map(c => c[2])).size > MAXTAPS) console.log('skip', path, 'tap', `more than ${MAXTAPS} controls on the first screen; not tapped: ${[...new Set(all.map(c => c[2]))].slice(MAXTAPS).join(' · ').slice(0, 300)}`);
      for (const label of labels) {
        if (dirty) { await open(); dirty = false; await page.waitForTimeout(1500); }
        const now = await controls();
        const c = now.find(x => x[2] === label);
        if (!c) { skipped.push(label); console.log('skip', path, 'tap', `"${label}" was not on the screen when the page was opened again`); continue; }
        const f = appFrames()[c[0]];
        const before = await frameText();
        const errN = errors.length;
        const mainUrl = page.url();
        try { await clickTag(f, c[1], c[2]); } catch (e) {
          // Say what is in the way: the element found at the control's centre once it is scrolled into view.
          const pw = (String(e.message || e).split('\n').find(l => /waiting|not |intercept|outside|detached|unstable|visible/i.test(l)) || '').trim().slice(0, 80);
          let why = String(e.message || e).split('\n')[0].slice(0, 60);
          try {
            why = (pw ? pw + ' – ' : '') + await f.evaluate((i) => {
              const el = document.querySelector(`[data-bbs-tap="${i}"]`); if (!el) return 'control gone';
              el.scrollIntoView({ block: 'center', inline: 'center' });
              const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
              if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return `off screen at ${Math.round(x)},${Math.round(y)} (inside a scroll strip?)`;
              const hit = document.elementFromPoint(x, y);
              if (!hit || hit === el || el.contains(hit)) return 'nothing in the way (slow to settle)';
              return 'covered by ' + (hit.tagName.toLowerCase() + (hit.id ? '#' + hit.id : '') + (hit.className && typeof hit.className === 'string' ? '.' + hit.className.split(' ')[0] : '')) + ' "' + (hit.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 30) + '"';
            }, c[1]);
          } catch {}
          note(`"${label}" could not be tapped: ${why}`); dirty = true; continue;
        }
        taps++;
        await page.waitForTimeout(2000);
        if (page.url() !== mainUrl) { console.log('ok', path, 'tap', `"${label}" opens ${new URL(page.url()).pathname}`); dirty = true; continue; }
        const after = await frameText();
        if (after.replace(/Loading…|‹ Back|💬 Tell Kevin|☰ Menu/g, '').trim().length < 10) note(`"${label}" leaves a blank or Loading… screen`);
        if (errors.length > errN) note(`"${label}" app error: ${errors.slice(errN, errN + 2).join(' / ')}`);
        if (after === before) { console.log('ok', path, 'tap', `"${label}" (same screen)`); continue; }
        dirty = true;
        await measure(page, path, 390, `${path} → "${label}"`);
        // Note Print controls on the new screen; they are read after the tap loop.
        const nowCtl = await controls();
        for (const pc of nowCtl) if (isPrint(pc[2]) && !printFound.some(p => p[1] === pc[2])) printFound.push([label, pc[2]]);
        // The app's Back should return exactly one screen (to what was shown before the tap).
        const back = nowCtl.find(x => BACK.test(x[2]));
        // A new screen (one that shows Back) should start at the top of the page: the embed's top edge in view.
        // Tabs and toggles that switch content in place (no Back) may stay where they are.
        if (back) {
          try {
            const box = await (await f.frameElement()).boundingBox();
            if (box && box.y < -80) note(`"${label}" opens a new screen without returning to the top (embed top at ${Math.round(box.y)} px)`);
          } catch {}
        }
        if (back) {
          const bf = appFrames()[back[0]];
          const u2 = page.url();
          try { await clickTag(bf, back[1], back[2]); } catch {}
          await page.waitForTimeout(2000);
          if (page.url() !== u2) note(`after "${label}", Back leaves the page (to ${new URL(page.url()).pathname}) instead of going back one screen`);
          else {
            // Say what Back showed: the first place the screen differs from the one before the tap.
            const now = await frameText();
            let d = 0; while (d < now.length && d < before.length && now[d] === before[d]) d++;
            if (now !== before) note(`after "${label}", Back does not return to the previous screen (was: …${before.slice(Math.max(0, d - 20), d + 60)}… now: …${now.slice(Math.max(0, d - 20), d + 60)}…)`);
            else { dirty = false; console.log('ok', path, 'tap', `"${label}" and Back`); }
          }
        } else console.log('ok', path, 'tap', `"${label}" (switches in place, no Back shown)`);
      }
      // Read each Print view found (up to 4 per page): fresh page, open its screen, tap Print.
      for (const [screenLabel, printLabel] of printFound.slice(0, 4)) {
        await open(); await page.waitForTimeout(1500);
        if (screenLabel) {
          const sc = (await controls()).find(x => x[2] === screenLabel);
          if (!sc) { note(`print "${printLabel}": screen "${screenLabel}" not found again`); continue; }
          try { await clickTag(appFrames()[sc[0]], sc[1], sc[2]); } catch { note(`print "${printLabel}": could not open "${screenLabel}"`); continue; }
          await page.waitForTimeout(2000);
        }
        await readPrint(screenLabel, printLabel);
      }
      console.log(`tap pass ${path}: ${labels.length} controls, ${taps} tapped, ${printFound.length} print views found, ${printsRead} read, ${warns} warnings${skipped.length ? `, not found again: ${skipped.join(' · ').slice(0, 200)}` : ''}`);
      if (!warns) rows.push(`| ${path} (tap) | 390 | ok | ${taps} of ${labels.length} controls tapped; ${printsRead} print views read |`);
    } catch (e) { note('tap pass stopped: ' + String(e.message || e).slice(0, 120)); }
    await ctx.close();
    await new Promise(r => setTimeout(r, 3000));
  }
}
await browser.close();

const report = [`# Site check — ${new Date().toISOString()}`, '', `Base: ${origin}${query ? ' (preview ' + query + ')' : ''}`, '',
  '| Page | Width | Result | Note |', '|---|---|---|---|', ...rows, '', failed ? `**${failed} failed**` : '**All passed**', '',
  `## Screen heights (compact-screen rule: over ${LONG} screens is a long screen) — ${longScreens} long`, '',
  '| Screen | Width | Screens | Height px | App content px | Embed px | Result |', '|---|---|---|---|---|---|---|', ...heightRows, '',
  '## Phone and accessibility (B121, 390 px; reported, never failed)', '', 'Small text = under 16 px; small taps = under 44 px tall (links inside a sentence left out); no name = nothing a screen reader can read; low contrast = under WCAG AA.', '',
  '| Page | Part | Small text | Small taps | No name | Low contrast |', '|---|---|---|---|---|---|', ...a11yRows].join('\n');
console.log(`long screens: ${longScreens} of ${heightRows.length} measured`);
fs.writeFileSync('smoke-report.md', report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n');
process.exit(failed ? 1 : 0);
