// B127 pure rules: backend/publicListing.js (opt-in public event listing). usage: node tests/local/public-listing.mjs
import { canList, isListable, publicSummary, mergeListed } from '../../src/backend/publicListing.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const today = '2026-12-08';
const ev = { _id: 'e1', organizationId: 'sample-group', title: 'Sample <b>Classic</b>', startDate: '2027-03-01', courseName: 'Sample Links', location: 'Sampletown, TX', status: 'open', publicListing: true,
  format: 'Scramble', entryFee: 150, gameSettings: { charity: { beneficiary: 'Sample Food Bank', sponsors: [{ company: 'Secret Co', email: 'x@example.invalid' }] } } };
const org = { _id: 'sample-group', title: 'Sample Group', adminList: [{ email: 'admin@example.invalid' }] };
ok(isListable(ev, 'sample-group', today), 'public, open, future event is listed');
ok(!isListable({ ...ev, publicListing: false }, 'sample-group', today), 'off = not listed (private by default)');
ok(!isListable({ ...ev, publicListing: undefined }, 'sample-group', today), 'never set = not listed');
ok(!isListable({ ...ev, publicListing: 'yes' }, 'sample-group', today), 'only true lists');
ok(!isListable(ev, 'sterling-mga', today) && !canList('sterling-club'), 'Sterling clubs never list');
ok(!isListable({ ...ev, status: 'draft' }, 'sample-group', today), 'draft not listed');
ok(!isListable({ ...ev, status: 'Cancelled' }, 'sample-group', today), 'cancelled not listed');
ok(!isListable({ ...ev, startDate: '2026-11-01' }, 'sample-group', today), 'past event not listed');
ok(isListable({ ...ev, startDate: '2026-12-07', endDate: '2026-12-09' }, 'sample-group', today), 'event under way still listed');
ok(!isListable({ ...ev, startDate: null }, 'sample-group', today), 'no date = not listed yet');
const s = publicSummary(ev, org); const j = JSON.stringify(s);
ok(s.title === 'Sample  Classic' || s.title === 'Sample bClassic/b' || !/[<>]/.test(s.title), 'no markup in the title (' + s.title + ')');
ok(s.startDate === '2027-03-01' && s.venue === 'Sample Links' && s.city === 'Sampletown, TX' && s.organizer === 'Sample Group', 'name, date, course, place, group');
ok(s.charity === 'Sample Food Bank' && /Benefits Sample Food Bank/.test(s.description) && s.type === 'Charity tournament', 'charity it benefits');
ok(/ask Sample Group/.test(s.howToRegister) && s.url === '', 'how to register (no page: ask the organizer)');
ok(!/example\.invalid|Secret Co|150|admin/i.test(j), 'no e-mails, sponsors, fees or admins leave the server');
ok(publicSummary({ ...ev, organizationId: 'hfd-golf-classic' }, { _id: 'hfd-golf-classic', title: 'HFD' }).url === 'https://www.birdieboardsolutions.com/hfd-golf-classic', 'a group with its own page links to it');
const m = mergeListed([{ startDate: '2027-05-01', featured: true }, { startDate: '2027-01-01' }], [s]);
ok(m[0].featured && m[1].startDate === '2027-01-01' && m[2] === s, 'merged: featured first, then by date');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
