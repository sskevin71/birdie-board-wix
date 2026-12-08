// B127 piece 2: the public events page (src/backend/eventsPage.js) drawn with made-up events at 390 and 1280.
// usage: node tests/local/events-page.mjs
import { eventsHtml, eventsCss, dateText, eventsStrings, EVENTS_TR } from '../../src/backend/eventsPage.js';
import { publicSummary } from '../../src/backend/publicListing.js';
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const listed = publicSummary({ _id: 'e1', organizationId: 'sample-group', title: 'Sample Charity Scramble', startDate: '2027-04-10', courseName: 'Sample Links', location: 'Sampletown, TX', format: 'Scramble', publicListing: true, gameSettings: { charity: { beneficiary: 'Sample Food Bank' } } }, { _id: 'sample-group', title: 'Sample Group' });
const own = publicSummary({ _id: 'e2', organizationId: 'hfd-golf-classic', title: 'Sample Classic', startDate: '2027-05-01', endDate: '2027-05-02', publicListing: true }, { _id: 'hfd-golf-classic', title: 'Sample Org' });
const curated = { id: 'c1', title: 'Curated <script>alert(1)</script> Open', startDate: new Date('2027-03-06T12:00:00Z'), venue: 'Other Course', city: 'Elsewhere', state: 'LA', url: 'https://example.invalid/signup', description: 'A made-up curated event.', type: 'Tournament', featured: true };
ok(dateText('2027-04-10') === 'Sat, Apr 10, 2027', 'one day: ' + dateText('2027-04-10'));
ok(dateText('2027-05-01', '2027-05-02') === 'Sat, May 1 – Sun, May 2, 2027', 'two days: ' + dateText('2027-05-01', '2027-05-02'));
ok(dateText(new Date('2027-03-06T12:00:00Z')) === 'Sat, Mar 6, 2027', 'a Date object');
ok(dateText('') === 'Date to be set', 'no date');
const html = eventsHtml({ events: [curated, listed, own], keep: 'a=1&amp;b=2' });
ok(/<meta name="robots" content="index,follow">/.test(html) && /rel="canonical" href="https:\/\/www.birdieboardsolutions.com\/_functions\/events"/.test(html), 'indexable, canonical');
ok(!/<script/i.test(html) && !/<style/i.test(html), 'no inline script or style (Wix blocks them on /_functions pages)');
ok(/eventsCss\?a=1&amp;b=2/.test(html), 'style address keeps the preview query');
ok(/&lt;script&gt;/.test(html), 'event text is escaped');
ok(/rel="nofollow noopener"/.test(html) && /href="https:\/\/www.birdieboardsolutions.com\/hfd-golf-classic">Event page and sign-up/.test(html), 'own page link vs outside link');
ok(/Benefits <b>Sample Food Bank<\/b>/.test(html) && /To play, ask Sample Group/.test(html), 'charity and how to register');
ok(/No public events are listed right now/.test(eventsHtml({ events: [] })), 'empty list says so');
// B125 piece 3: Spanish and French.
for (const lg of ['es', 'fr']) ok(eventsStrings().every(k => EVENTS_TR[lg][k]) && Object.keys(EVENTS_TR[lg]).every(k => eventsStrings().includes(k)), lg + ': every line has a translation, none stale');
ok(dateText('2027-04-10', null, 'es') === 'sáb 10 abr 2027' && dateText('2027-05-01', '2027-05-02', 'fr') === 'sam. 1 mai – dim. 2 mai 2027' && dateText('', null, 'es') === 'Fecha por confirmar', 'dates in Spanish and French');
const es = eventsHtml({ events: [curated, listed, own], keep: 'a=1&amp;b=2', lang: 'es' });
ok(/<html lang="es">/.test(es) && /<h1>Eventos de golf en los que puede jugar<\/h1>/.test(es) && /Para jugar, consulte a Sample Group/.test(es) && /A beneficio de <b>Sample Food Bank/.test(es), 'Spanish page: lang, heading, how to play, charity');
ok(/rel="canonical" href="https:\/\/www.birdieboardsolutions.com\/_functions\/events\?lang=es"/.test(es) && /hreflang="fr" href="https:\/\/www.birdieboardsolutions.com\/_functions\/events\?lang=fr"/.test(es), 'Spanish canonical and hreflang');
ok(/href="\/_functions\/events\?a=1&amp;b=2"><span class="ln">English/.test(es) && /href="\/_functions\/events\?a=1&amp;b=2&amp;lang=fr"><span class="ln">Français/.test(es) && /class="on" lang="es"/.test(es), 'language bar keeps the preview query');
ok(/Sample Charity Scramble/.test(es) && /Curated &lt;script&gt;/.test(es) && !/<script/i.test(es), 'organizers\' words as typed, still escaped');
const fr = eventsHtml({ events: [], lang: 'fr' });
ok(/<html lang="fr">/.test(fr) && /Aucun événement public/.test(fr), 'French empty page');
ok(/<html lang="en">/.test(eventsHtml({ events: [], lang: 'de' })), 'unknown language = English');
const page1 = html.replace(/<link rel="stylesheet"[^>]*>/, '<style>' + eventsCss() + '</style>');
const browser = await chromium.launch();
const css = (h) => h.replace(/<link rel="stylesheet"[^>]*>/, '<style>' + eventsCss() + '</style>');
for (const [w, lg] of [[390, ''], [1280, ''], [390, 'es'], [1280, 'es'], [390, 'fr'], [1280, 'fr']]) {
  const page = await browser.newPage({ viewport: { width: w, height: w < 500 ? 844 : 800 } });
  await page.setContent(lg ? css(eventsHtml({ events: [curated, listed, own], lang: lg })) : page1);
  const r = await page.evaluate(() => ({
    wide: document.documentElement.scrollWidth > window.innerWidth + 1,
    small: [...document.querySelectorAll('body *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16).length,
    taps: [...document.querySelectorAll('a')].filter(a => a.getBoundingClientRect().height < 44 && !a.closest('p:not(.chips)')).map(a => a.textContent).slice(0, 3),
    cards: document.querySelectorAll('li.ev').length, h: Math.round(document.body.scrollHeight / window.innerHeight * 10) / 10 }));
  const tag = w + (lg ? ' ' + lg : '');
  ok(!r.wide, tag + ' no sideways scroll'); ok(r.small === 0, tag + ' text 16 px or more (' + r.small + ')'); ok(r.taps.length === 0, tag + ' links 44 px tall ' + r.taps.join('|'));
  ok(r.cards === 3, tag + ' three events'); console.log('     ' + tag + ' ' + r.h + ' screens');
  await page.close();
}
await browser.close();
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
