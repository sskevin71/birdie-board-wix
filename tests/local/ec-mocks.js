// Sample data for My Event Center (/dashboard, src/public/eventCenterApp.js). Every name, phone, address and
// amount here is made up for the local test: nothing is copied from the site's data.
// HOME is what the page sends as the `data` message (shape: backend organizerHome + the page's load()).
// MOCK answers the app's `gcall` messages (shape: backend myGroups, groupPage, tripRooms, ...).
var N = function (n) { return Array.from({ length: n }, function (_, i) { return 'Sample Player ' + (i + 1); }); };
var DAY = 864e5, NOW = Date.now();
var iso = function (d) { return new Date(NOW + d * DAY).toISOString(); };
var PPL = N(24);
var HOUSES = [0, 1, 2].map(function (h) {
  return { name: 'Sample House ' + (h + 1), kind: 'cabin', address: (100 + h) + ' Sample Rd, Sampletown', details: '4 bedrooms', totalCost: 4000, free: false, status: 'booked', url: '', amenities: ['Hot tub', 'Grill'], photos: [],
    rooms: [0, 1, 2, 3].map(function (r) { var a = PPL[h * 8 + r * 2], b = PPL[h * 8 + r * 2 + 1]; return { room: 'Room ' + (r + 1), floor: r < 2 ? 'Main' : 'Upstairs', bed: r % 2 ? 'King' : '2 Queens', guests: h === 2 && r === 3 ? [] : [a, b], owes: 1000, paid: r % 2 ? 1000 : 400, due: r % 2 ? 0 : 600, pickedBy: null }; }) };
});
var tripOut = function (id, title, season, d) {
  return { id: id, title: title, date: 'Jul 21, 2027', status: d < 0 ? 'complete' : 'planning', entered: 24, cap: null, horseRace: false, released: false, season: season, tripDates: 'Jul 21–26, 2027', location: 'Sampletown, NM',
    openItems: ['Book the last house', 'Collect balances'], game: { players: 24, tripCost: 900, deposit: 300, balance: 600 }, format: 'Four rounds, mixed teams',
    houses: HOUSES, people: PPL.map(function (n, i) { return { name: n, house: 'Sample House ' + (1 + Math.floor(i / 8)), room: 'Room ' + (1 + Math.floor((i % 8) / 2)), phone: '555-01' + String(10 + i), email: 'player' + (i + 1) + '@example.invalid', hci: 5 + i, golfDays: ['Thu · Course A', 'Fri · Course B'], notes: i === 3 ? 'Arrives late' : '' }; }),
    places: [1, 2, 3, 4].map(function (i) { return { name: 'Sample Place ' + i, kind: i % 2 ? 'golf' : 'food', address: i + ' Main St', notes: '' }; }) };
};
var HOME = {
  me: { name: 'Sample Organizer', mga: null }, limited: false, asOf: new Date(NOW).toISOString(), kurt: null, mga: null, ownerInfo: null,
  sterling: { title: 'Sample Country Club MGA', roster: 120, withEmail: 96, openSignups: 2, next: [1, 2, 3].map(function (i) { return { id: 'ev' + i, title: 'Sample Event ' + i, date: 'Mar ' + (i * 7) + ', 2027', status: 'open', entered: 20 + i, cap: 72, horseRace: false, released: false }; }) },
  ryder: { id: 'ry1', title: 'Sample Ryder Cup', date: 'Oct 9, 2027', status: 'draft', entered: 16, group: 'Sample Ryder', organizer: 'Sample Organizer', admins: [{ name: 'Sample Admin', email: 'admin@example.invalid' }], pending: [] },
  willett: { title: 'Sample 2-Man', events: [{ id: 'w1', title: 'Sample 2-Man 2027', date: '', status: 'planning', entered: 32 }] },
  barnett: { title: 'Sample Trip', events: [], admins: [{ name: 'Sample Admin', email: 'admin@example.invalid' }] },
  groupAdmins: { 'willett-2man': [], 'barnett-classic': [{ name: 'Sample Admin', email: 'admin@example.invalid' }], 'cox-classic': [] },
  barnettTrips: [tripOut('bt27', 'Sample Trip 2027', 2027, 200), tripOut('bt26', 'Sample Trip 2026', 2026, -160)],
  cox: { title: 'Sample Classic', events: [tripOut('cx27', 'Sample Classic 2027', 2027, 140)], admins: [], pending: [] },
  capture: [1, 2, 3].map(function (i) { return { id: 'ev' + i, title: 'Sample Event ' + i, date: 'Mar ' + (i * 7) + ', 2027', orgId: 'sterling-mga', group: 'Sample Country Club MGA', cards: i }; }),
  myTrips: [{ id: 'bt27', orgId: 'trip-one', group: 'Sample Trip', title: 'Sample Trip 2027', season: 2027, status: 'planning', tripDates: 'Jul 21–26, 2027', location: 'Sampletown, NM', viewer: false,
    me: { house: 'Sample House 1', room: 'Room 1', with: ['Sample Player 2'], address: '100 Sample Rd', owes: 900, paid: 300, due: 600, golfDays: ['Thu · Course A'] }, people: PPL.map(function (n) { return { name: n }; }), houses: HOUSES, places: [] }]
};
var gev = function (id, title, d) { return { id: id, title: title, startDate: iso(d), endDate: iso(d + 3), status: d < 0 ? 'complete' : 'open', format: 'Stroke play', course: 'Sample Golf Club', location: 'Sampletown', details: 'Sample details for the test.', logoUrl: null }; };
var GROUPS = [
  { id: 'ryder-one', title: 'Sample Ryder', sub: '', kind: 'ryder', role: 'admin', logoUrl: null, next: gev('ry1', 'Sample Ryder Cup', 60) },
  { id: 'willett-one', title: 'Sample 2-Man', sub: '', kind: 'willett', role: 'admin', logoUrl: null, next: gev('w1', 'Sample 2-Man 2027', 90) },
  { id: 'trip-one', title: 'Sample Trip', sub: '', kind: 'trip', role: 'admin', logoUrl: null, next: gev('bt27', 'Sample Trip 2027', 200) },
  { id: 'game-one', title: 'Sample Game Day', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: gev('gd1', 'Sample Game Day', 20) },
  { id: 'charity-one', title: 'Sample Charity Classic', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: gev('ch1', 'Sample Charity Classic', 120) }
];
var TEES = ['Black', 'Blue', 'White', 'Gold', 'Red'].map(function (t, i) { return { tee: t, yards: 7000 - i * 450, gender: i === 4 ? 'F' : 'M', rating: 74 - i * 1.6, slope: 138 - i * 6, par: 72, selected: i === 2, playingTo: 14 - i * 2 }; });
// A charity scramble as the backend groupPage returns it in `charity` (shape: what Set up / edit event saves). All made up.
var CH_LV = ['Title', 'Presenting', 'Eagle', 'Birdie', 'Par', 'Hole', 'Cart', 'Beverage', 'Lunch', 'In-kind'];
var CHARITY = { logoUrl: '', courseId: 'c1', courseName: 'Sample Golf Club', location: 'Sampletown, TX', startType: 'Shotgun', startTime: '08:30', checkIn: '07:00', fieldTeams: 36, playerFee: 150, teamFee: 600,
  signupOpens: iso(-20), deadline: iso(100), beneficiary: 'Sample Youth Fund', goal: 40000, payments: ['Check', 'Cash at check-in'],
  tiers: CH_LV.map(function (l, i) { return { level: l, price: 5000 - i * 450, slots: i < 2 ? 1 : 4 + i }; }),
  sponsors: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(function (i) { var l = i < 2 ? i : 2 + Math.floor((i - 2) / 3); return { level: CH_LV[l], company: 'Sample Sponsor ' + (i + 1), contact: 'Sample Contact ' + (i + 1), email: 'sponsor' + (i + 1) + '@example.invalid', phone: '555-02' + String(10 + i), amount: 5000 - l * 450, paid: i % 3 !== 1, logoUrl: '' }; }),
  extras: [{ name: 'Mulligans', price: 20 }, { name: 'Raffle tickets', price: 10 }, { name: 'String', price: 10 }, { name: 'Putting contest', price: 5 }],
  contests: [{ type: 'Closest to the pin', hole: 3, sponsor: 'Sample Sponsor 3' }, { type: 'Closest to the pin', hole: 8, sponsor: 'Sample Sponsor 4' }, { type: 'Long drive', hole: 5, sponsor: '' }, { type: 'Straightest drive', hole: 12, sponsor: 'Sample Sponsor 6' }, { type: 'Putting contest', hole: null, sponsor: '' }] };
function GP(orgId) {
  var g = GROUPS.filter(function (x) { return x.id === orgId; })[0]; if (!g) throw new Error('Group not found.');
  var evs = [g.next].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (i) { return gev(g.next.id + '-p' + i, g.title + ' ' + (2027 - i), -365 * i); }));
  var out = { org: { id: g.id, title: g.title, type: '', kind: g.kind, logoUrl: null }, role: 'admin', events: evs, event: g.next, viewerIsOwner: false,
    admins: [{ name: 'Sample Admin', email: 'admin@example.invalid' }, { name: 'Sample Admin Two', email: 'admin2@example.invalid' }],
    playingTo: { course: 'Sample Golf Club', courseId: 'c1', tee: 'White', index: 12.4, asOf: iso(-3), tees: TEES } };
  if (g.kind === 'ryder') out.ryder = { total: 24, teams: { Red: PPL.slice(0, 12).map(function (n, i) { return { name: n, captain: i === 0, me: false }; }), Blue: PPL.slice(12).map(function (n, i) { return { name: n, captain: i === 0, me: false }; }) } };
  else if (g.kind === 'willett') {
    var teams = Array.from({ length: 16 }, function (_, i) { return { id: 't' + i, no: i + 1, title: PPL[i] + ' / ' + PPL[(i + 8) % 24], players: [{ name: PPL[i], hcp: 8 + i, me: false }, { name: PPL[(i + 8) % 24], hcp: 12, me: false }], status: i % 4 ? 'alive' : 'out', reached: 'Round 1' }; });
    var rounds = { 1: [], 2: [] }; for (var i = 0; i < 8; i++) rounds[1].push({ no: i + 1, a: teams[i * 2].title, b: teams[i * 2 + 1].title, winner: i % 2 ? 'a' : 'b', result: '2 & 1', status: 'final', callOut: false, deadline: null });
    for (i = 0; i < 4; i++) rounds[2].push({ no: i + 1, a: teams[i * 4].title, b: teams[i * 4 + 2].title, winner: null, result: '', status: 'open', callOut: false, deadline: iso(20) });
    out.willett = { teams: teams, rounds: rounds };
  } else if (g.id === 'charity-one') { out.org.kind = 'charity'; out.charity = CHARITY; out.players = N(72); }
  else {
    out.trip = { members: PPL.map(function (n, i) { return { name: n, house: 'Sample House ' + (1 + Math.floor(i / 8)), room: 'Room ' + (1 + Math.floor((i % 8) / 2)), golfer: i % 6 !== 5, me: i === 0, owes: 900, paid: i % 3 ? 900 : 300 }; }),
      houses: HOUSES.map(function (h) { return { name: h.name, kind: h.kind, address: h.address, details: h.details, status: h.status }; }), places: HOME.barnettTrips[0].places };
    out.players = PPL.slice();
  }
  return out;
}
var MOCK = {
  myGroups: GROUPS,
  groupPage: function (orgId) { return GP(orgId); },
  tripRooms: function () {
    return { role: 'admin', publicBalances: false, me: PPL[0], myRoom: { house: 'Sample House 1', room: 'Room 1', roommates: [PPL[1]] }, unpaired: PPL.slice(22), house: { name: 'Sample House 1', address: '100 Sample Rd' },
      rooms: HOUSES.reduce(function (a, h) { return a.concat(h.rooms.map(function (r) { return { house: h.name, room: r.room, guests: r.guests, pickedBy: null }; })); }, []),
      houses: HOUSES.map(function (h) { return { name: h.name, kind: h.kind, address: h.address, status: h.status, url: '', amenities: h.amenities, photos: [] }; }),
      tiles: HOUSES.reduce(function (a, h) { return a.concat(h.rooms.map(function (r) { return { house: h.name, room: r.room, bed: r.bed, floor: r.floor, due: r.due, paid: r.due ? [] : r.guests }; })); }, []),
      people: PPL.map(function (n, i) { return { name: n, email: 'player' + (i + 1) + '@example.invalid', phone: '555-01' + String(10 + i), golfer: i % 6 !== 5, due: i % 3 ? 0 : 600 }; }) };
  },
  tripSetPublicBalances: { ok: true },
  groupContests: { canEdit: true, charity: false, types: ['Closest to the pin', 'Long drive', 'Longest putt', 'Straightest drive'], contests: [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return { type: i % 2 ? 'Closest to the pin' : 'Long drive', hole: i * 2, sponsor: 'Sample Sponsor ' + i, winner: i < 4 ? PPL[i] : '' }; }) },
  groupPairings: { canEdit: true, trip: true, days: ['Thu', 'Fri', 'Sat', 'Sun'], dates: {}, tee: 'White', ladiesTee: 'Red', sets: {}, ladies: PPL.slice(20), people: PPL.map(function (n, i) { return { name: n, hcp: 6 + i, ladiesHcp: null, house: 'Sample House ' + (1 + Math.floor(i / 8)) }; }) },
  groupGuests: { canEdit: true, off: false, max: 36, guests: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (i) { return { id: 'g' + i, name: 'Sample Guest ' + i, hcp: i % 3 ? 10 + i : null, gross: !(i % 3), email: '', phone: '' }; }) },
  groupPlayingTo: function () { return { course: 'Sample Golf Club', courseId: 'c1', city: 'Sampletown', state: 'TX', eventCourse: true, tee: 'White', tees: TEES, players: PPL.map(function (n, i) { return { name: n, index: 4 + i * 0.9, asOf: iso(-3), playingTo: TEES.map(function (t, k) { return Math.round(6 + i - k * 2); }) }; }) }; },
  courseHandicapAt: function () { return { course: 'Sample Golf Club', courseId: 'c1', city: 'Sampletown', state: 'TX', index: 12.4, asOf: iso(-3), tees: TEES }; },
  groupCourseList: [1, 2, 3, 4, 5].map(function (i) { return { id: 'c' + i, name: 'Sample Golf Club ' + i, city: 'Sampletown', state: 'TX' }; }),
  groupCourseSearch: [],
  groupAddEvent: function (org, ev) { window.__added = [org, ev]; return { eventId: 'new1' }; },
  groupPickRoommate: { ok: true },
  groupSaveEvent: function (org, id, data) { window.__saved = [org, id, data]; return { ok: true }; },
  groupUploadImage: { url: '' },
  groupSaveContests: function (org, ev, list) { window.__ct = [org, ev, list]; return { contests: list }; },
  ownerSites: [], ownerAuditList: [], ownerClient: { clients: [] }, ownerBoardCheck: { rows: [] }
};
// ---- The owner's Clients screens (bbs-clients; B128 pass of Dec 3). All made up. A test makes the signed-in person the
// owner by posting the home data again with ownerInfo set: postMessage({ bb: 1, type: 'data', ok: true, data: Object.assign({}, window.__HOME, { ownerInfo: { name: 'Sample Owner' } }) }).
var CL_N = function (n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; };
MOCK.ownerSites = function () { return { sites: CL_N(12, function (i) { return { id: 'cl' + i, title: i ? 'Sample Client ' + (i + 1) : 'Sample Country Club MGA', type: i ? 'Golf group' : 'Club association', organizer: 'Sample Organizer ' + (i + 1), events: i === 1 ? 1 : 3 + i, admins: [{}, {}], next: i % 3 ? { title: 'Sample Event', startDate: iso(10 + i) } : null, status: i === 5 ? 'paused' : 'active', logoUrl: i % 4 === 2 ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' fill='%230B1F33'/%3E%3C/svg%3E" : '' }; }) }; };
MOCK.ownerClient = function (id) { var mga = id === 'cl0'; return { id: id, title: mga ? 'Sample Country Club MGA' : 'Sample Client', type: mga ? 'Club association' : 'Golf group', organizer: 'Sample Organizer', status: 'active', logoUrl: '', kind: mga ? 'mga' : 'group',
  pages: [{ path: '/sample-page', label: 'Sample page' }, { path: '/sample-page-2', label: 'Second sample page' }], eventCount: 14,
  events: CL_N(12, function (i) { return { id: 'e' + i, title: 'Sample Event ' + (i + 1), startDate: iso(10 * i), status: 'open', format: 'Stroke play', course: 'Sample Golf Club', own: true }; }),
  people: CL_N(130, function (i) { return { name: 'Sample Person ' + (i + 1), email: i % 7 ? 'person' + (i + 1) + '@example.invalid' : '', roles: i < 3 ? ['admin'] : ['player'], title: i === 0 ? 'President' : '', events: ['e0', 'e1'] }; }) }; };
MOCK.ownerBoardCheck = function () { return { ready: 7, total: 8, people: CL_N(8, function (i) { return { name: 'Sample Board Member ' + (i + 1), title: i ? '' : 'President', email: 'board' + (i + 1) + '@example.invalid', canSignIn: i !== 6, fullAccess: i !== 6, signedInBefore: i < 4, tiles: i !== 6 ? ['Sample MGA', 'My Events', 'Sample MGA Admin'] : [], foodBeverage: i === 2, treasurer: i === 3, owner: false, missing: i === 6 ? ['GHIN number'] : [] }; }) }; };
window.__HOME = HOME;
// What the page code answers besides gcall: the first `ready` gets the home data, `navq` the view in the address, `siteq` the site address.
var HOST = function (m, post) {
  if (m.type === 'ready') post({ bb: 1, type: 'data', ok: true, data: JSON.parse(JSON.stringify(HOME)) });
  else if (m.type === 'navq') post({ bb: 1, type: 'nav', view: window.__view || '' });
  else if (m.type === 'siteq') post({ bb: 1, type: 'site', base: 'https://example.invalid' });
  else if (m.type === 'publicEvents') post({ bb: 1, type: 'publicEvents', ok: true, data: { events: [] } });
  else if (m.type === 'view') window.__view = String(m.view || '');
};
// ---- B120 piece 2 (Dec 8 2026): roster import preview. The mock runs the made-up text through a tiny stand-in; the real
// answer comes from src/backend/rosterImport.js importPreview (tested on its own in roster-import.mjs / rimp-preview.mjs).
MOCK.groupImportPreview = function (org, ev, text, mode) {
  window.__rimp = [org, ev, String(text).length, mode];
  var lines = String(text).split(/\r?\n/).filter(function (l) { return l.trim(); });
  if (!lines.length) return { ok: false, why: 'The list is empty. Choose a file or paste the names.' };
  var body = lines.slice(1), bad = [], add = [];
  body.forEach(function (l, i) { var c = l.split(/,|\t/); if (!c[0].trim()) bad.push({ line: i + 2, raw: l, why: 'no name' }); else add.push({ line: i + 2, name: c[0].trim(), email: (c[1] || '').trim(), phone: '', hcp: c[3] ? Number(c[3]) : null, hcpIs: c[3] ? 'handicap' : '', team: (c[4] || '').trim() }); });
  var off = mode === 'replace' ? [{ id: 'g1', name: 'Sample Guest 1' }] : [];
  return { ok: true, mode: mode, header: true, rows: add.length, bad: bad, missing: ['phone'],
    columns: [{ index: 0, header: 'Player', field: 'name', how: 'found' }, { index: 1, header: 'E-mail', field: 'email', how: 'found' }, { index: 2, header: 'Notes', field: null, how: 'unused' }, { index: 3, header: 'Hdcp', field: 'hcp', how: 'guessed' }, { index: 4, header: 'Team', field: 'team', how: 'found' }],
    near: [{ line: 3, name: 'Jon Sample', like: 'John Sample', likeId: null, where: 'file' }],
    counts: { now: 10, bad: bad.length, near: 1, add: add.length, same: 1, change: 1, off: off.length, repeat: 0, after: mode === 'replace' ? add.length + 2 : 10 + add.length },
    apply: { counts: { members: 2, guests: add.length - 2, update: 1, cancel: off.length, memberChanges: 0, memberOff: mode === 'replace' ? 1 : 0, noHcp: 1, repeat: 0 }, tooMany: false, memberChanges: [], memberOff: [], noHcp: [{ line: 4, name: add[2] ? add[2].name : '' }], members: [] },
    add: add, same: [{ line: 9, name: 'Sample Guest 2' }], change: [{ id: 'g3', name: 'Sample Guest 3', line: 10, diffs: [{ field: 'handicap', from: 13, to: 11 }] }], off: off, repeat: [] };
};
MOCK.groupImportApply = function (org, ev, text, mode, expect, va) {
  window.__rapply = [org, ev, String(text).length, mode, expect, va];
  return { ok: true, added: 144, members: 2, guests: 142, updated: 1, removed: mode === 'replace' ? 1 : 0, memberChanges: [], memberOff: mode === 'replace' ? [{ name: 'Sample Member 9' }] : [], noHcp: [{ name: 'Sample Golfer 3' }] };
};
// ---- Kevin, Dec 30 2026: search for a group, ask to join, the organizer's yes or no (block bbs-gjoin)
window.__asks = [{ org: 'willett-one', group: 'Sample 2-Man', id: 'p1', name: 'Sample Asker', email: 'asker@example.invalid', at: iso(-1), in: false }, { org: 'willett-one', group: 'Sample 2-Man', id: 'p2', name: 'Sample Joined', email: 'joined@example.invalid', at: iso(-9), in: true }];
MOCK.groupAsks = function () { return window.__asks; };
MOCK.groupFind = function (q) { window.__gjq = q; return /none/i.test(q) ? [] : [{ id: 'a', title: 'Sample 2-Man', sub: '', state: 'in' }, { id: 'b', title: 'Sample Trip Two', sub: '', state: 'asked' }, { id: 'c', title: 'Sample Friday Group', sub: '', state: '' }, { id: 'd', title: 'Sample Long Name Weekend Challenge', sub: 'Sample Cup', state: 'no' }]; };
MOCK.groupAsk = function (o) { window.__gjask = o; return { state: 'asked' }; };
MOCK.groupAskAnswer = function (o, i, y) { window.__gjans = [o, i, y]; return { ok: true }; };
