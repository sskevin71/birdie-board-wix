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
  } else if (g.id === 'charity-one') { out.org.kind = 'charity'; out.charity = { status: 'open', fee: 150, teamFee: 600, cap: 144, sponsors: [], contests: [], schedule: [] }; out.players = PPL.slice(); }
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
  ownerSites: [], ownerAuditList: [], ownerClient: { clients: [] }, ownerBoardCheck: { rows: [] }
};
// What the page code answers besides gcall: the first `ready` gets the home data, `navq` the view in the address, `siteq` the site address.
var HOST = function (m, post) {
  if (m.type === 'ready') post({ bb: 1, type: 'data', ok: true, data: JSON.parse(JSON.stringify(HOME)) });
  else if (m.type === 'navq') post({ bb: 1, type: 'nav', view: window.__view || '' });
  else if (m.type === 'siteq') post({ bb: 1, type: 'site', base: 'https://example.invalid' });
  else if (m.type === 'publicEvents') post({ bb: 1, type: 'publicEvents', ok: true, data: { events: [] } });
  else if (m.type === 'view') window.__view = String(m.view || '');
};
