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
  handicapCard: { index: 12.4, asOf: iso(-2), competition: 11.8, tees: ['Black', 'Blue', 'White', 'Gold', 'Red'].map(function (t, i) { return { course: 'Sample Country Club', tee: t, color: ['#111', '#1d4ed8', '#fff', '#C9A86A', '#b91c1c'][i], ch: 16 - i * 2, comp: 14 - i * 2, mine: i === 2, play: Math.min(16 - i * 2, 14 - i * 2) }; }) },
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
// ---- Other /members screens (added for the B128 pass of the list screens). All made up. ----
var PN = function (i) { return 'Player ' + (i + 1) + ', Sample'; };
var RANGE = function (n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; };
var TEES = function (i) { return ['Black', 'Blue', 'White', 'Gold', 'Red'].map(function (t, k) { return { course: 'Sample Country Club', tee: t, color: ['#111', '#1d4ed8', '#fff', '#C9A86A', '#b91c1c'][k], ch: 20 - k * 2 - (i % 9), mine: k === 2, play: 14 - (i % 9) }; }); };
var HCP = RANGE(120, function (i) { return { name: PN(i), index: (4 + (i * 7) % 230 / 10), competition: (3 + (i * 5) % 220 / 10), tournament: i % 4 ? (3 + (i * 3) % 200 / 10) : null, tees: TEES(i) }; });
var DIR = RANGE(120, function (i) { var L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]; return { name: 'Sample ' + L + 'name' + (i + 1), lastFirst: L + 'name' + (i + 1) + ', Sample', nickname: i % 5 ? '' : 'Nick' + i, photo: '', ghinIndex: 5 + (i % 20), mgaHandicap: 4 + (i % 20), mgaCompetition: 3 + (i % 20), mgaCompetitionTee: 'White', mgaCompetitionTees: [['Blue', '#1d4ed8', 5], ['White', '#fff', 3], ['Gold', '#C9A86A', 1]].map(function (t) { return { tee: t[0], color: t[1], play: t[2] + (i % 20), mine: t[0] === 'White' }; }), spouse: i % 3 ? 'Sample Spouse' : '', address: (100 + i) + ' Sample Street, Sample Town', phone: i % 2 ? '555-01' + ('0' + (i % 100)).slice(-2) : '', cell: '555-02' + ('0' + (i % 100)).slice(-2), email: 'player' + (i + 1) + '@example.invalid' }; });
var PRES = function (n, kind) { return RANGE(n, function (i) { return { placeText: (i + 1) + (['st', 'nd', 'rd'][i] || 'th') + ' ' + kind, prize: i < 3 ? 90 - i * 20 : 0, points: 60 - i * 5, player: PN(i * 3 + (kind === 'Net' ? 1 : 0)), memberId: 'p' + i, score: (kind === 'Net' ? 66 : 74) + i }; }); };
var PEV = RANGE(11, function (i) { return { _id: 'evp' + (i + 1), title: 'Sample Past Event ' + (i + 1), startDate: iso(-20 - 25 * i), hasResults: i !== 4 }; });
var CAL = function (y, m) { return RANGE(m % 3 === 0 ? 3 : 2, function (i) { return { _id: 'c' + y + '_' + m + '_' + i, title: 'Sample ' + y + ' Event ' + (m + 1) + '.' + (i + 1), startDate: new Date(y, m, 5 + 9 * i, 8, 30).toISOString(), startTime: '8:30 AM', courseName: 'Sample Country Club', format: 'Stroke play', tentative: i === 1, summary: 'Sample one-line note', signupState: i ? 'none' : 'soon', signupLabel: 'Sign Up Opens Soon', onlineSignup: !i }; }); };
MOCK.handicapList = function (q) { q = String(q || '').toLowerCase(); return HCP.filter(function (m) { return m.name.toLowerCase().indexOf(q) >= 0; }); };
MOCK.directory = function (q) { q = String(q || '').toLowerCase(); return DIR.filter(function (m) { return m.name.toLowerCase().indexOf(q) >= 0; }); };
MOCK.resultSeasons = [2027, 2026, 2025, 2024, 2023];
MOCK.poy = function (yr) { return { official: true, asOf: iso(-20), cutoff: 16, myId: 'p13', addedEvents: [], list: RANGE(120, function (i) { return { memberId: 'p' + i, name: i === 13 ? 'Member, Sample' : PN(i), rankText: String(i + 1), events: 9 - (i % 5), money: Math.max(0, 900 - i * 9), points: 800 - i * 6.5 }; }) }; };
MOCK.seasonResults = function () { return PEV; };
MOCK.eventResults = function (id) { return { title: 'Sample Past Event', teamEvent: false, resultsPdf: '', horseRace: null, flights: RANGE(4, function (f) { return { number: f + 1, gross: PRES(5, 'Gross'), net: PRES(5, 'Net') }; }), sidePrizes: RANGE(6, function (i) { return { type: i < 4 ? 'Closest to the pin' : 'Skin', flightNumber: i < 4 ? 0 : i - 3, hole: 3 + i * 2, winnerNames: PN(i * 4), amount: 25 }; }) }; };
MOCK.eventRecap = { text: '', photos: [], canEdit: false };
MOCK.winningsSheet = { ok: false };
MOCK.memberEventContests = [];
MOCK.moneyListHistory = function () { return { name: 'Sample Member', admin: false, totals: { seasons: 12, events: 96, money: 4120, bestFinish: 3, wins: 4, top10: 5 }, seasons: RANGE(12, function (i) { return { season: 2027 - i, rank: String(10 + i), events: 8, money: 400 - i * 20, points: 500 - i * 15 }; }) }; };
MOCK.moneyListPlayers = function () { return RANGE(140, function (i) { return { who: 'nk:player' + i, name: PN(i), seasons: 12 - (i % 10), events: 90 - (i % 60), money: 9000 - i * 60, bestFinish: 1 + (i % 12), wins: i % 4, lastSeason: 2027 - (i % 6) }; }); };
MOCK.playerSeason = function () { return { name: 'Sample Member', season: 2027, official: { rank: 14, events: 7, money: 340, points: 412.5 }, totals: { earnings: 340, points: 412.5 }, events: RANGE(7, function (i) { return { eventId: 'evp' + (i + 1), date: iso(-20 - 25 * i), event: 'Sample Past Event ' + (i + 1), flight: 2, team: '', placeText: 'T' + (3 + i), status: 'played', gross: 80 + i, net: 69 + i, earnings: i < 3 ? 60 : 0, points: 55 - i * 3, finishPoints: 30, participationPoints: 25, pars: null, rounds: [] }; }) }; };
MOCK.whosPlaying = function () { return { event: { title: 'Sample Event 2', startDate: iso(20), teamSize: 2, fieldLimit: 60 }, count: 42, asOf: iso(0), spaceRemaining: 18, entrants: RANGE(42, function (i) { return { names: [PN(i * 2), PN(i * 2 + 1)], handicaps: [10 + (i % 9), 12 + (i % 7)], partnerPending: false }; }), waitlist: [] }; };
MOCK.subList = { ok: false, list: [] };
MOCK.newsList = RANGE(12, function (i) { return { title: 'Sample news item ' + (i + 1), updatedAt: iso(-3 * i), description: 'Sample news text for the test. A second sentence so the card is as tall as a real one would be on a phone.', attachment: i % 3 ? '' : 'https://example.invalid/n.pdf' }; });
MOCK.calendar = function (y, m) { return CAL(y, m); };
MOCK.contacts = { clubWebsite: 'https://example.invalid', list: RANGE(8, function (i) { return { name: 'Sample Officer ' + (i + 1), role: 'Sample role ' + (i + 1), phone: '555-03' + ('0' + i).slice(-2), email: 'officer' + (i + 1) + '@example.invalid' }; }) };
// ---- More /members screens (B128 pass of Dec 3: rules, live board, pairings, account, chat, election, handicap steps). All made up.
// A test turns the fuller answers on with window.__MV = { chat: 1, vote: 1, nominate: 1, tee: 1 } before it opens the screen.
var MV = function (k) { return !!(window.__MV && window.__MV[k]); };
var PARS = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4];
MOCK.liveLeaderboard = function () { return { event: { title: 'Sample Event 1' }, cardsIn: 30, players: 48, at: iso(0), pars: PARS, si: RANGE(18, function (i) { return (i * 7) % 18 + 1; }), isAdmin: false, official: [],
  flights: RANGE(4, function (f) { return { flight: f + 1, rows: RANGE(12, function (i) { var thru = i < 8 ? 18 : (i < 10 ? 9 + i : 0), n = f * 12 + i; return { entryId: 'en' + n, pos: thru ? (i + 1) : '', name: n === 14 ? 'Member, Sample' : PN(n), hcp: 6 + f * 5 + (i % 4), tee: 'White', thru: thru, status: i === 11 ? 'WD' : '', mine: n === 14, gross: thru ? 78 + f * 4 + i : null, net: thru === 18 ? 70 + i : null, netToPar: thru ? i - 3 : null, holes: RANGE(18, function (h) { return h < thru ? PARS[h] + ((h + i) % 3 === 0 ? 1 : 0) : null; }) }; }) }; }) }; };
MOCK.myAccount = { lastName: 'Member', ghin: '0000000', firstName: 'Sample', nickname: 'Sam', email: 'member@example.invalid', cell: '555-0100', carrier: 'Sample Mobile', phone: '555-0101', address: '100 Sample Street', city: 'Sample Town', state: 'LA', zip: '00000', shirtSize: 'L', preferences: { privacyOnline: { street: false }, email: { proShop: false } } };
MOCK.updateMyAccount = function (c) { window.__saved = c; return { ok: true }; };
var RULE_EVS = [EV(1, 'cancel'), EV(2, 'open'), EV(3, 'soon')];
MOCK.rulesHelp = function (id) { if (!id) return { events: RULE_EVS };
  return { events: RULE_EVS, event: { _id: id, title: 'Sample Event 2', startDate: iso(20), courseName: 'Sample Country Club', governingBody: 'USGA', committee: 'Sample committee',
    topics: RANGE(11, function (i) { return { label: 'Sample local rule ' + (i + 1), on: i < 8, text: i < 8 ? 'Sample wording for local rule ' + (i + 1) + '. It runs to a couple of lines so the opened row looks like a real one on a phone.' : '' }; }),
    custom: ['Sample other rule one.', 'Sample other rule two.'], format: ['Two-man best ball.', 'Flighted by team handicap.', 'Ties: sample tie line.'], tees: ['Under 65: White tees.', '65 and over: Gold tees.', '75 and over: Red tees.'] } }; };
MOCK.handicapExplain = { ok: true, index: 12.4, asOf: iso(-2), homeCourse: 'Sample Country Club', chosenTee: 'White', adjustment: -1, scores: { used: [84, 86, 83, 88, 85, 87], counted: [83, 84, 85], par: 72 },
  tees: ['Black', 'Blue', 'White', 'Gold', 'Red'].map(function (t, k) { return { tee: t, color: ['#111', '#1d4ed8', '#fff', '#C9A86A', '#b91c1c'][k], rating: 73.5 - k * 1.4, slope: 135 - k * 5, par: 72, ch: 16 - k * 2, comp: 14 - k * 2, lower: 14 - k * 2, play: 13 - k * 2, uses: 'competition', mine: k === 2 }; }) };
var CHAT = RANGE(14, function (i) { return { text: i % 2 ? 'Sample answer from the board, number ' + (i + 1) + '. It is a line or two long.' : 'Sample question ' + (i + 1) + ' about a tee time.', by: i % 2 ? 'Sample Board Member' : 'Sample Member', fromBoard: !!(i % 2), at: iso(-(14 - i) / 4) }; });
MOCK.chatMine = function () { return MV('chat') ? CHAT : []; };
MOCK.chatSend = { ok: true };
MOCK.electionInfo = function () { if (MV('vote')) return { stage: 'voting', title: 'Sample board election', seats: 3, voted: false, votingClose: iso(5), ballot: RANGE(9, function (i) { return { id: 'c' + i, name: 'Sample Nominee ' + (i + 1), incumbent: i < 2 }; }) };
  if (MV('nominate')) return { stage: 'nominations', title: 'Sample board election', seats: 3, incumbents: ['Sample Nominee 1', 'Sample Nominee 2'], myNominations: [], nominationsClose: iso(5), members: RANGE(120, function (i) { return { id: 'm' + i, name: PN(i) }; }) };
  return { open: false }; };
var TEE_EV = { eventId: 'ev1', title: 'Sample Event 1', startDate: iso(10), venue: 'Sample Country Club', startTime: '8:30 AM', startType: 'Shotgun',
  groups: RANGE(24, function (g) { return { label: (Math.floor(g / 2) + 1) + (g % 2 ? 'B' : 'A'), start: '8:30 AM', players: RANGE(4, function (i) { var n = g * 4 + i; return { name: n === 14 ? 'Member, Sample' : PN(n), me: n === 14, handicap: 5 + (n % 20) }; }) }; }),
  flights: (function () { var o = {}; for (var f = 1; f <= 4; f++) o[f] = RANGE(24, function (i) { var n = (f - 1) * 24 + i; return { name: n === 14 ? 'Member, Sample' : PN(n), me: n === 14, handicap: 5 + (n % 20) }; }); return o; })(),
  mine: { tee: '2B', start: '8:30 AM', flight: 1, teeBox: 'White', handicap: 12, group: ['Member, Sample', 'Player 13, Sample', 'Player 14, Sample', 'Player 16, Sample'].map(function (n, i) { return { name: n, me: !i, handicap: 10 + i }; }) } };
var TEE0 = MOCK.myTeeTimes;
MOCK.myTeeTimes = function () { return MV('tee') ? { events: [TEE_EV] } : TEE0; };
