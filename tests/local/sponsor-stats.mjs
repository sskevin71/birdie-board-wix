// Checks src/backend/sponsorStats.js (Dec 1 list B113, sponsor tracking): batches checked, counts added per sponsor
// and placement, unique viewers, name-only sponsors, the report lines.
// usage: node tests/local/sponsor-stats.mjs
import { cleanBatch, sponsorStats, sponsorReport, sponsorKey, PLACEMENTS, rateOk, viewRow, RATE_MAX } from '../../src/backend/sponsorStats.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const V1 = 'viewer-aaaa1111', V2 = 'viewer-bbbb2222', V3 = 'viewer-cccc3333';
ok(cleanBatch({ eventId: 'ev', viewer: 'short', placement: 'tv', items: [{ sponsor: 'A', views: 1 }] }) === null, 'viewer id too short: dropped');
ok(cleanBatch({ eventId: 'ev', viewer: V1, placement: 'billboard', items: [{ sponsor: 'A', views: 1 }] }) === null, 'unknown placement: dropped');
ok(cleanBatch({ eventId: 'ev', viewer: V1, placement: 'tv', items: [{ sponsor: '', views: 3 }, { sponsor: 'A', views: 0 }] }) === null, 'no sponsor name or no counts: dropped');
let b = cleanBatch({ eventId: 'ev', viewer: V1, placement: 'tv', items: [{ sponsor: 'Acme  Golf', views: 9999, clicks: 3 }, { sponsor: 'acme golf', views: 2 }] });
ok(b && b.items.length === 1 && b.items[0].views === 500 && b.items[0].clicks === 3, 'same sponsor twice in one batch is one line; views capped at 500 ' + JSON.stringify(b));
ok(sponsorKey(' Acme   GOLF ') === 'acme golf', 'sponsor key ignores case and spacing');
const SP = [{ company: 'Acme Golf', level: 'Title', logoUrl: 'x.png' }, { company: 'Bluebonnet Bakery', level: 'Hole' }, { company: 'Quiet Co', level: 'Hole' }];
const R = [
  { eventId: 'ev', viewer: V1, placement: 'tv', items: [{ sponsor: 'Acme Golf', views: 10 }, { sponsor: 'Bluebonnet Bakery', views: 10 }] },
  { eventId: 'ev', viewer: V1, placement: 'tv', items: [{ sponsor: 'Acme Golf', views: 5 }] },
  { eventId: 'ev', viewer: V2, placement: 'leaderboard', items: [{ sponsor: 'acme golf', views: 2, clicks: 1 }] },
  { eventId: 'ev', viewer: V3, placement: 'web', items: [{ sponsor: 'Old Sponsor', views: 1 }] },
  { eventId: 'ev', viewer: 'bad', placement: 'web', items: [{ sponsor: 'Acme Golf', views: 100 }] }
];
const st = sponsorStats(R, SP);
const acme = st.sponsors.find(x => x.sponsor === 'Acme Golf');
ok(acme && acme.total.views === 17 && acme.total.viewers === 2 && acme.total.clicks === 1, 'Acme: 17 views, 2 viewers, 1 click (bad row left out) ' + JSON.stringify(acme && acme.total));
ok(acme.by.tv.views === 15 && acme.by.tv.viewers === 1 && acme.by.leaderboard.viewers === 1 && !acme.by.hole, 'by placement: TV 15 views from one viewer; leaderboard 1 viewer; no hole line');
const blue = st.sponsors.find(x => x.sponsor === 'Bluebonnet Bakery');
ok(blue && !blue.hasLogo && blue.total.views === 10, 'name-only sponsor counted the same way');
const quiet = st.sponsors.find(x => x.sponsor === 'Quiet Co');
ok(quiet && quiet.total.views === 0 && quiet.total.viewers === 0, 'sponsor with no views shows zeros');
ok(st.sponsors.some(x => x.sponsor === 'Old Sponsor' && x.total.views === 1), 'a sponsor no longer on the list keeps its own counts');
ok(st.sponsors[0].sponsor === 'Acme Golf' && st.totals.views === 28 && st.totals.viewers === 3, 'most views first; totals 28 views, 3 viewers ' + JSON.stringify(st.totals));
ok(JSON.stringify(st.placements) === JSON.stringify(['leaderboard', 'tv', 'web']) && PLACEMENTS.length === 5, 'placements in use, in the fixed order');
const rep = sponsorReport(st, { title: 'Demo Charity Scramble', date: 'Sat, Apr 10, 2027', field: 72 }, 'acme golf');
ok(rep.length === 1 && rep[0].event === 'Demo Charity Scramble' && rep[0].field === 72 && rep[0].lines.map(l => l.placement).join() === 'Leaderboard,Clubhouse TV', 'report for one sponsor: event, field size, a line per placement ' + JSON.stringify(rep[0]));
const all = sponsorReport(st, { title: 'X' });
ok(all.length === 4 && all.find(r => r.sponsor === 'Quiet Co').note === 'No views counted yet for this sponsor.' && !JSON.stringify(all).includes('$'), 'report for every sponsor; zero sponsor says so; no prices');
// piece 2: rate limit and the stored row
ok(rateOk(0) && rateOk(RATE_MAX - 1) && !rateOk(RATE_MAX), 'a viewer may send ' + RATE_MAX + ' batches per event in the window, not more');
{ const bb = cleanBatch({ eventId: 'ev', viewer: V1, placement: 'tv', items: [{ sponsor: 'Acme Golf', views: 3, clicks: 1, extra: 'x' }], email: 'a@b.c' });
  const row = viewRow(bb, new Date('2026-12-07T09:00:00Z'));
  ok(JSON.stringify(Object.keys(row)) === '["eventId","viewer","placement","items","at"]' && !('extra' in row.items[0]) && row.items[0].views === 3 && row.at.toISOString() === '2026-12-07T09:00:00.000Z', 'stored row keeps only event, viewer id, placement, counts and time ' + JSON.stringify(row)); }
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
