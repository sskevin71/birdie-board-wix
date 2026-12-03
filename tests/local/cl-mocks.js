// Sample data for the shared client page app (src/public/clientApp.js). Every name, phone, address and amount
// here is made up for the local test: nothing is copied from the site's data. Shape: backend clientData().
var N = function (n) { return Array.from({ length: n }, function (_, i) { return 'Sample Player ' + (i + 1); }); };
var PPL = N(24);
var TRIP_EV = { _id: 'trip27', title: 'Sample Classic 2027', status: 'planning', format: 'Four rounds, two-man teams, A and B players', fieldLimit: 24, publicBalances: false,
  gameSettings: { tripDates: 'Apr 22–25, 2027', location: 'Sampletown, MS', tripCost: 900, deposit: 300, payTo: 'Sample Organizer (check or cash)', teamDraft: 'B players draft the teams on arrival', teamPayouts: [400, 200, 100], dailySkins: '$10 a day', gameMoneyOnArrival: 100,
    rounds: [['Thu', 'Sample Links', 'White'], ['Fri', 'Sample Bear', 'Blue'], ['Sat', 'Sample Preserve', 'White'], ['Sun', 'Sample Links', 'White']].map(function (r) { return { day: r[0], course: r[1], tees: r[2] }; }),
    openItems: ['Book tee times for Sunday', 'Collect balances', 'Order shirts', 'Confirm the last room'],
    contests: [{ type: 'Closest to the pin', hole: 7, sponsor: 'Sample Sponsor', winner: '' }, { type: 'Long drive', hole: 12, sponsor: '', winner: '' }] } };
var TRIP = { ok: true, kind: 'trip', org: { _id: 'sample-classic', title: 'Sample Classic', destination: 'Sampletown, MS', organizer: 'Sample Organizer' },
  viewer: { loggedIn: true, admin: true, name: 'Sample Organizer' },
  events: [TRIP_EV, { _id: 'trip26', title: 'Sample Classic 2026', status: 'complete', format: 'Four rounds', gameSettings: {} }],
  members: PPL.map(function (n, i) { return { _id: 'm' + i, tripId: 'trip27', name: n, room: i < 22 ? 'Room ' + (101 + Math.floor(i / 2)) : '', golfDays: ['Thu', 'Fri', 'Sat', 'Sun'], owes: 900, paid: i % 3 === 0 ? 900 : (i % 3 === 1 ? 300 : 0), notes: i === 4 ? 'Arrives Friday' : '', email: 'player' + (i + 1) + '@example.invalid', phone: '555-01' + String(10 + i) }; }),
  houses: [{ _id: 'h1', tripId: 'trip27', name: 'Sample Hotel', kind: 'hotel', address: '1 Sample Blvd, Sampletown', status: 'booked', url: '', amenities: ['Breakfast', 'Pool'], photos: [],
    rooms: Array.from({ length: 12 }, function (_, r) { return { room: 'Room ' + (101 + r), floor: r < 6 ? '1st floor' : '2nd floor', bed: '', guests: r < 11 ? [PPL[r * 2], PPL[r * 2 + 1]] : [], owes: 1800, paid: r % 2 ? 1800 : 600 }; }) }],
  places: [1, 2, 3, 4, 5].map(function (i) { return { _id: 'p' + i, tripId: 'trip27', name: 'Sample Place ' + i, kind: i < 4 ? 'Golf course' : 'Hotel', address: i + ' Main St, Sampletown', notes: i === 2 ? 'Cart path only after rain' : '' }; }) };
var TRIP_PLAYER = JSON.parse(JSON.stringify(TRIP)); TRIP_PLAYER.viewer = { loggedIn: true, admin: false, name: 'Sample Player 3' };
var W_ENT = N(32).map(function (n, i) { return { _id: 'e' + i, playerName: n, tournamentHandicap: 4 + (i % 14), memberId: i % 5 ? 'mm' + i : '' }; });
var W_TEAMS = Array.from({ length: 16 }, function (_, i) { return { _id: 't' + i, teamNo: i + 1, title: 'Sample Team ' + (i + 1), player1EntryId: 'e' + (i * 2), player2EntryId: 'e' + (i * 2 + 1), roundReached: i % 2 ? 'Round 1' : 'Round 2' }; });
var WILLETT = { ok: true, kind: 'willett', org: { _id: 'sample-2man', title: 'Sample 2-Man Challenge', homeCourse: 'Sample Country Club' }, viewer: { loggedIn: true, admin: true, name: 'Sample Organizer' },
  events: [{ _id: 'w27', title: 'Sample 2-Man Challenge 2027', status: 'Round 1', format: 'Two-man best ball match play', partnerHandicapLimit: 8,
    gameSettings: { buyInPerMan: 100, admins: ['Sample Organizer', 'Sample Helper'], handicapAllowanceByRound: { 1: '90%', 2: '90%', horseRace: '50% combined' }, scoreEntry: 'Winners text the result', callOutPenaltyPerMan: 20, paybackPerManRound1: 50, paybackPerManRound2: 100,
      knockoutSchedule: [1, 2, 3, 4, 5, 6, 7, 8].map(function (h) { return { hole: h, out: 1 }; }), hole9: 'Last two teams play for first', defaultSplit: { first: 70, second: 30 } } }],
  entries: W_ENT, teams: W_TEAMS,
  matches: Array.from({ length: 8 }, function (_, i) { return { _id: 'x' + i, round: 1, matchNo: i + 1, teamAId: 't' + (i * 2), teamBId: 't' + (i * 2 + 1), winnerTeamId: i < 3 ? 't' + (i * 2) : '', result: i < 3 ? '2 & 1' : '', status: i < 3 ? 'final' : 'drawn' }; })
    .concat(Array.from({ length: 4 }, function (_, i) { return { _id: 'y' + i, round: 2, matchNo: i + 1, teamAId: 't' + (i * 4), teamBId: 't' + (i * 4 + 2), winnerTeamId: '', result: '', status: 'drawn' }; })),
  ledger: W_ENT.map(function (e, i) { return { _id: 'l' + i, playerName: e.playerName, amount: 100, paid: i % 3 !== 0, method: i % 3 === 1 ? 'Cash' : '' }; }) };
var LT_CAL = Array.from({ length: 18 }, function (_, i) { return { _id: 'c' + i, year: i < 4 ? 2026 : 2027, title: i === 6 ? 'Sample Four Ball' : 'Sample Club Event ' + (i + 1), dateLabel: 'Mar ' + (i + 1) + '–' + (i + 2), eventType: i % 3 ? 'Member event' : 'Invitational', status: i % 4 ? 'Confirmed' : 'Tentative', organizer: i % 5 ? '' : 'Sample Pro', featured: i === 6 }; });
var LT_RES = []; [2026, 2025].forEach(function (y) { ['Championship', 'First', 'Second'].forEach(function (f) { for (var i = 0; i < 8; i++) LT_RES.push({ _id: 'r' + y + f + i, year: y, event: 'Sample Four Ball', flight: f, place: i + 1, placeLabel: String(i + 1), title: 'Sample Player ' + (i * 2 + 1) + ' / Sample Player ' + (i * 2 + 2), round1: 62 + i, round2: 63 + i, total: 125 + 2 * i, prize: i < 3 ? 'Pro shop credit' : '' }); }); });
var LETRIOMPHE = { ok: true, kind: 'letriomphe', org: { _id: 'sample-club', title: 'Sample Golf & Country Club' }, viewer: { loggedIn: true, admin: true, name: 'Sample Pro' }, events: [], calendar: LT_CAL, results: LT_RES,
  questions: [1, 2, 3, 4, 5, 6].map(function (i) { return { _id: 'q' + i, order: i, title: 'Sample question ' + i + '?', detail: 'A made-up detail line for question ' + i + '.', status: i < 3 ? 'Answered' : 'Open', answer: i < 3 ? 'Sample answer' : '' }; }) };
var CLIENT = { trip: TRIP, tripPlayer: TRIP_PLAYER, willett: WILLETT, letriomphe: LETRIOMPHE };
