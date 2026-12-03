// Sample data for the MGA members portal (/members, src/public/membersApp.js). Every name, number and amount is
// made up for the local test: nothing is copied from the site's data. Shapes follow backend/mga.web.js getDashboard etc.
var DAY = 864e5, NOW = Date.now();
var iso = function (d) { return new Date(NOW + d * DAY).toISOString(); };
var EV = function (i, state) { return { _id: 'ev' + i, title: 'Sample Event ' + i, startDate: iso(10 * i), startTime: '8:30 AM', startType: 'Shotgun', courseName: 'Sample Country Club', format: 'Two-man best ball', entryFee: 60, deadline: iso(10 * i - 3), state: state, label: 'Sign Up Opens Soon', courseUrl: 'https://example.invalid/course', coursePhone: '555-0100', skins: { game: 'both', buyIn: 20, optIn: true }, mySkins: state === 'cancel' ? true : null, myTee: state === 'cancel' ? 'White' : '', teeLocked: false, playersChooseTee: true, myEntry: state === 'cancel' ? { teeTime: '8:30 AM', startingHole: '4A', flight: 2 } : null,
  sheet: { rows: [{ label: 'Format', lines: ['Two-man best ball', 'Flighted by team handicap'] }, { label: 'Entry', lines: ['Sample entry line'] }], rulesHeading: 'Rules', rules: ['Sample rule one', 'Sample rule two'], committee: 'Sample committee', closing: 'Good luck' } }; };
var DASH = {
  onRoster: true, updatedAt: iso(0), org: { title: 'Sample Country Club MGA', clubWebsite: 'https://example.invalid', clubName: 'Sample Country Club', homeCourseName: 'Sample Country Club', logoUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='240'%3E%3Crect width='200' height='240' fill='%230B1F33'/%3E%3C/svg%3E" },
  member: { _id: 'm1', firstName: 'Sample', lastName: 'Member' },
  clubEvents: [{ host: 'Sample Country Club', date: iso(40), title: 'Sample Club Event', price: 'Sample price line', registerBy: iso(30), details: 'Sample details line one\nSample details line two', registerUrl: 'https://example.invalid/r', flyerUrl: '', flyerImage: '' }],
  handicapCard: { index: 12.4, asOf: iso(-2), competition: 11.8, tees: ['Black', 'Blue', 'White', 'Gold', 'Red'].map(function (t, i) { return { course: 'Sample Country Club', tee: t, color: ['#111', '#1d4ed8', '#fff', '#C9A86A', '#b91c1c'][i], ch: 16 - i * 2, mine: i === 2, play: 12 }; }) },
  season: { events: 7, money: 340, points: 412.5, rankText: '14th of 120', through: iso(-20), gap: '38 points behind 13th' },
  nextEvents: [EV(1, 'cancel'), EV(2, 'open'), EV(3, 'soon')],
  horseRaceNotices: [], announcement: { title: 'Sample announcement', description: 'Sample announcement text for the test.' },
  latestResult: { eventId: 'evp1', eventDate: iso(-20), eventName: 'Sample Past Event', finish: 'T3', flight: 2, gross: 82, net: 70, prize: 60, points: 55 }
};
var MOCK = {
  getDashboard: DASH, chatUnread: 2, myLinks: { board: false }, ownerStatus: { owner: false },
  myTeeTimes: { events: [{ eventId: 'ev1', title: 'Sample Event 1', startDate: iso(10), venue: 'Sample Country Club', startTime: '8:30 AM', startType: 'Shotgun', groups: [], flights: {},
    mine: { tee: '4A', start: '8:30 AM', flight: 2, teeBox: 'White', handicap: 12, group: ['Member, Sample', 'Player 2, Sample', 'Player 3, Sample', 'Player 4, Sample'].map(function (n, i) { return { name: n, me: !i, handicap: 10 + i }; }) } }] },
  electionInfo: { open: false }, eventDayEvents: [], captureAccess: { ok: false },
  chatMine: [], handicapList: [], partnerOptions: [],
  listSignups: [EV(1, 'cancel'), EV(2, 'open'), EV(3, 'soon')], calendar: [], resultSeasons: [2027, 2026, 2025], clubMoneyMine: null
};
