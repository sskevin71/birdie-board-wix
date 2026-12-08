// B126: the golf basics pages (src/backend/learnPage.js) drawn at 390 and 1280.
// usage: node tests/local/learn-page.mjs
import { learnHtml, learnCss, LEARN_SLUGS, learnStrings } from '../../src/backend/learnPage.js';
import { LEARN_ES } from '../../src/backend/learnEs.js';
// B125 piece 1: every page in English and in Spanish (?lang=es).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(LEARN_SLUGS.join(',') === 'course,clubs,rounds,lingo', 'four pages: ' + LEARN_SLUGS.join(','));
const KEEP_EN = ['Par', 'Birdie', 'Eagle', 'Bogey', 'Scramble'];
const missing = learnStrings().filter(x => !LEARN_ES[x] && !KEEP_EN.includes(x));
ok(missing.length === 0, 'every line has Spanish (' + missing.length + ' missing) ' + missing.slice(0, 3).join(' | '));
const unused = Object.keys(LEARN_ES).filter(k => !learnStrings().includes(k));
ok(unused.length === 0, 'no stale Spanish lines ' + unused.slice(0, 3).join(' | '));
const es = learnHtml({ slug: 'course', lang: 'es', es: LEARN_ES, keep: 'a=1&amp;b=2' });
ok(/<html lang="es">/.test(es) && /<h1>Las partes de un campo de golf<\/h1>/.test(es), 'Spanish page: lang and heading');
ok(/rel="canonical" href="https:\/\/www.birdieboardsolutions.com\/_functions\/learn\/course\?lang=es"/.test(es) && /hreflang="es"/.test(es), 'Spanish canonical and hreflang');
ok(/href="\/_functions\/learn\/clubs\?a=1&amp;b=2&amp;lang=es"/.test(es), 'links keep Spanish and the preview query');
ok(/href="\/_functions\/learn\/course\?a=1&amp;b=2">English/.test(es) && /class="on" lang="es">Español/.test(es), 'language bar: English link, Español current');
ok(/class="on" lang="en">English/.test(learnHtml({ slug: 'course' })), 'English page: English current');
ok(/<html lang="en">/.test(learnHtml({ slug: 'course', lang: 'es' })), 'no Spanish table = English');
const pages = [''].concat(LEARN_SLUGS);
for (const s of pages) {
  const h = learnHtml({ slug: s, keep: 'a=1&amp;b=2' });
  ok(/<meta name="robots" content="index,follow">/.test(h) && /rel="canonical" href="https:\/\/www.birdieboardsolutions.com\/_functions\/learn/.test(h), (s || 'list') + ' indexable, canonical');
  ok(!/<script/i.test(h) && !/<style/i.test(h) && !/ style="/i.test(h), (s || 'list') + ' no inline script, style element or style attribute');
  ok(/learnCss\?a=1&amp;b=2/.test(h), (s || 'list') + ' style address keeps the preview query');
  ok(!/\$\d/.test(h), (s || 'list') + ' no prices');
}
ok(learnHtml({ slug: 'nope' }).includes('<h1>Golf basics</h1>'), 'unknown slug shows the list');
ok(/href="\/_functions\/learn\/clubs\?a=1&amp;b=2"/.test(learnHtml({ slug: 'course', keep: 'a=1&amp;b=2' })), 'links between pages keep the query');
ok(/up to 14 clubs/.test(learnHtml({ slug: 'clubs' })), 'clubs: 14-club limit');
ok(/red or yellow stakes/.test(learnHtml({ slug: 'course' })) && /white stakes/.test(learnHtml({ slug: 'course' })), 'course: penalty area and OB markings');
const browser = await chromium.launch();
for (const lg of ['en', 'es']) for (const s of pages) for (const w of [390, 1280]) {
  const page = await browser.newPage({ viewport: { width: w, height: w < 500 ? 844 : 800 } });
  await page.setContent(learnHtml({ slug: s, lang: lg, es: LEARN_ES }).replace(/<link rel="stylesheet"[^>]*>/, '<style>' + learnCss() + '</style>'));
  const r = await page.evaluate(() => ({
    wide: document.documentElement.scrollWidth > window.innerWidth + 1,
    small: [...document.querySelectorAll('body *')].filter(e => !e.closest('svg') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.tagName + ':' + e.textContent.slice(0, 20)).slice(0, 3),
    taps: [...document.querySelectorAll('a, summary')].filter(a => a.getBoundingClientRect().height < 44).map(a => a.textContent).slice(0, 3),
    svg: document.querySelectorAll('svg.ic').length, secs: document.querySelectorAll('details.sec').length,
    h: Math.round(document.body.scrollHeight / window.innerHeight * 100) / 100 }));
  ok(!r.wide, lg + ' ' + (s || 'list') + ' ' + w + ' no sideways scroll');
  ok(r.small.length === 0, lg + ' ' + (s || 'list') + ' ' + w + ' text 16 px or more ' + r.small.join('|'));
  ok(r.taps.length === 0, lg + ' ' + (s || 'list') + ' ' + w + ' taps 44 px tall ' + r.taps.join('|'));
  ok(r.svg >= 4, (s || 'list') + ' ' + w + ' a drawing per section (' + r.svg + ')');
  ok(r.h <= 1.5, lg + ' ' + (s || 'list') + ' ' + w + ' fits 1.5 screens (' + r.h + ', sections ' + r.secs + ')');
  await page.close();
}
await browser.close();
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
