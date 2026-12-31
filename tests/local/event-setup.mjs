// Kevin, Dec 31 2026: "middle of next year we go to $30 a man per day for skins, and we'll type in the $30. Do you capture that in this whenever we're
// figuring in the skins and who won and how much the pot is?" ... "any and all items that we measure for a tournament should come from the setup, right?"
// The real backend over the in-memory store, with a made-up club and made-up events: a $30 skins event (one day and two days), a price changed after
// some players were charged, a Ryder Cup with its own points and money, the points, places, ties and prize money of an event, the closest to the pin,
// the Hole-in-One fee, the rules sheet, and the record of every change.   usage: node tests/local/event-setup.mjs
await import('./wixsim/register.mjs');
const { db } = await import('./wixsim/store.mjs'), S = await import('./wixsim/mga-sample.mjs');
const B = await import('backend/board.web'), M = await import('backend/mga.web'), C = await import('backend/clients.web'), E = await import('backend/eventSetup'), P = await import('backend/payAmounts');
const { buildSheet, parseSheetText } = await import('backend/tournamentSheet');
const { ok, done } = S.checker('event set-up'), board = fn => S.as(S.who.board1, fn), board2 = fn => S.as(S.who.board2, fn), sheetText = ev => buildSheet(ev).rows.map(r => r.label + ': ' + r.lines.join(' ')).join('\n');
const fails = async fn => { try { await fn(); return ''; } catch (e) { return String(e.message); } };
const get = id => db.all('Events').find(e => e._id === id), lines = (ev, t = 'skins') => db.all('ClubCharges').filter(l => l.forEventId === ev && l.type === t);
const base = { title: 'Sample July Medal', startDate: '2027-07-10T12:00:00', endDate: '2027-07-10T12:00:00', courseId: 'sterling', courseName: 'Sample Course', startType: 'shotgun', startTime: '9:00 AM', entryFee: 50, teamSize: 1, format: 'Individual stroke play', status: 'open', countsForPOY: true, participationPoints: 2, pointsTable: 'standard',
  details: { moneyPlaces: 2, poyPlaces: 4, payoutSplit: [65, 35], points: '10, 7, 5, 3', tieRule: 'playoff', grossPrizes: true, netPrizes: true, flighted: true, skins: 'gross', skinsBuyIn: 30, skinsEntry: 'optin' } };
const make = async (over = {}, d = {}) => board(() => B.boardSaveEvent({ ...base, ...over, details: { ...base.details, ...d } }));
const field = (ev, n = 12, skins = true) => db.put('Entries', Array.from({ length: n }, (_, i) => ({ _id: ev._id + '-e' + (i + 1), organizationId: S.ORG, eventId: ev._id, memberId: 'm' + (i + 1), playerName: `Player ${i + 1}, Sam`, status: 'entered', tournamentHandicap: S.HCP(i), flightNumber: 1, teeChoice: 'White', skins })));
const cards = (ev, days = 1) => { db.put('Scores', [1, 2].slice(0, days).flatMap(day => Array.from({ length: 12 }, (_, i) => { const h = S.card(i, day), g = h.reduce((a, b) => a + b, 0); return { _id: `${ev._id}-d${day}-${i}`, organizationId: S.ORG, eventId: ev._id, day, entryId: `${ev._id}-e${i + 1}`, memberId: 'm' + (i + 1), gross: g, net: g - S.HCP(i), handicapUsed: S.HCP(i), holes: h }; })));
  for (let i = 0; i < 12; i++) { const e = db.all('Entries').find(x => x._id === `${ev._id}-e${i + 1}`); db.put('Entries', [{ ...e, holeScores: S.card(i, 1), holeRounds: days > 1 ? { d2: { holes: S.card(i, 2) } } : undefined }]); } };
S.club(); for (const b of ['b1', 'b2']) db.put('Members', [{ ...db.all('Members').find(m => m._id === b), email: b + '@example.invalid' }]);

/* ---- $30 skins, one day ---- */
let ev = await make();
const q = await S.as(S.who.player(0), () => M.clubMoneyQuote(ev._id, true, false));
ok(q.skinsOffered && q.skinsRate === 30 && q.skinsAmt === 30 && /1 day × \$30 = \$30/.test(q.text), `$30 typed on the event: the sign-up charges $30 (${q.text})`);
field(ev); let sheet = await board(() => B.boardQuickTickSheet(ev._id)); ok(sheet.skins === 30, 'check-in asks for $30');
let r = await board(() => B.boardQuickTick(ev._id, ev._id + '-e1', 'skins', true)); ok(/\$30 paid/.test(r.message) && lines(ev._id)[0].amount === 30, 'ticking a player records $30');
let sk = await board(() => B.boardSkins(ev._id)); ok(sk.settings.buyIn === 30 && sk.games[0].pot === 360, `the pot is 12 players x $30 = $360 (${sk.games[0].pot})`);
ok(/\$50 entry \+ \$30 skins = \$80/.test((await board(() => B.boardChargeList(ev._id))).text), 'the pro shop charge list says $30 skins');
ok((await board(() => B.boardMoney(2027))).events.find(x => x._id === ev._id).skinsPot === 360, 'the money page has the same $360');
ok(/Skins: Gross skins: \$30 a player, optional\./.test(sheetText(get(ev._id))), 'the rules sheet prints $30');
cards(ev); sk = await board(() => B.boardSkins(ev._id)); const won = sk.games[0]; ok(won.totalSkins > 0 && Math.abs(won.value * won.totalSkins - 360) < 1 && won.winners.length > 0, `winners are paid from the $360: ${won.totalSkins} skins at $${won.value}`);
await board(() => B.boardPublishSkins(ev._id)); const posted = db.all('SidePrizes').filter(x => x.eventId === ev._id); ok(posted.length === won.holes.filter(h => h.winner).length && posted.every(x => x.pot === 360), 'posted skins carry the $360 pot');

/* ---- the price changes after some were charged ---- */
for (let i = 2; i <= 4; i++) await board(() => B.boardQuickTick(ev._id, `${ev._id}-e${i}`, 'skins', true));
const next = { ...get(ev._id), details: { ...get(ev._id).details, skinsBuyIn: 40 } };
let ch = await board(() => B.boardEventChanges(next));
ok(ch.changes.length === 1 && ch.changes[0].label === 'Skins price per player per day' && ch.changes[0].from === '$30' && ch.changes[0].to === '$40', 'before saving, it shows the one change: $30 to $40');
ok(ch.effects.some(t => /4 players already charged \$30 a day/.test(t) && /new charges are \$40/.test(t)) && ch.effects.some(t => /already posted/.test(t)), `and what it touches: ${ch.effects.join(' ')}`);
ok(get(ev._id).details.skinsBuyIn === 30, 'nothing is saved by looking');
await board2(() => B.boardSaveEvent(next));
ok(lines(ev._id).length === 4 && lines(ev._id).every(l => l.amount === 30 && l.rate === 30), 'the 4 charges already made stay $30');
sk = await board(() => B.boardSkins(ev._id)); ok(sk.games[0].pot === 4 * 30 + 8 * 40 && sk.otherPrice.length === 4, `the pot adds what each player pays: 4 x $30 + 8 x $40 = $${sk.games[0].pot}`);
ok(db.all('SidePrizes').filter(x => x.eventId === ev._id).every(x => x.pot === 360), 'skins already posted stay as posted');
await board(() => B.boardQuickTick(ev._id, ev._id + '-e5', 'skins', true)); ok(lines(ev._id).find(l => l.memberId === 'm5').amount === 40, 'the next player is charged $40');
let log = await board(() => B.boardSetupLog(ev._id));
ok(log.length === 2 && log[0].by === 'Lee Tester' && log[0].changes[0].from === '$30' && log[0].changes[0].to === '$40' && log[0].at && log[1].made && log[1].by === 'Pat Sample' && log[1].changes.some(c => c.label === 'Entry fee' && c.to === '$50'), 'the record: who, when, $30 to $40, and the set-up it started with');

/* ---- two days, and the other ways to set skins ---- */
const two = await make({ title: 'Sample Two-Day', endDate: '2027-07-11T12:00:00', format: 'Individual stroke play (2 days)' }); field(two); cards(two, 2);
sk = await board(() => B.boardSkins(two._id)); sheet = await board(() => B.boardQuickTickSheet(two._id));
ok(sheet.skins === 60 && sk.games.length === 2 && sk.games.every(g => g.pot === 360), 'two days: $60 a player, $360 in each day\'s pot');
ok(/\$30 a player a day, \$60 for both days/.test(sheetText(get(two._id))) && /\$60 skins \(2 days\)/.test((await board(() => B.boardChargeList(two._id))).text), 'the sheet and the charge list say $30 a day, $60 in all');
const both = await make({ title: 'Sample Both' }, { skins: 'both', skinsGrossPct: 60 }); field(both, 10);
sk = await board(() => B.boardSkins(both._id)); ok((await board(() => B.boardQuickTickSheet(both._id))).skins === 30 && sk.games[0].pot === 180 && sk.games[1].pot === 120, 'gross and net from one $30: 60/40 makes $180 and $120');
const old = await make({ title: 'Sample Own Pots' }, { skins: 'both' }); db.put('Events', [{ ...get(old._id), details: { ...get(old._id).details, skinsGrossPct: undefined } }]); field(old, 10);
sk = await board(() => B.boardSkins(old._id)); ok((await board(() => B.boardQuickTickSheet(old._id))).skins === 60 && sk.games[0].pot + sk.games[1].pot === 600, 'two full buy-ins: charged $60, and $600 in the pots');
const none = await make({ title: 'Sample No Skins' }, { skins: undefined }); field(none, 6);
ok((await board(() => B.boardQuickTickSheet(none._id))).skins === 0 && !(await S.as(S.who.player(1), () => M.clubMoneyQuote(none._id, true, false))).skinsOffered && (await board(() => B.boardSkins(none._id))).games.length === 0, 'no skins game picked: nobody is charged');

/* ---- points, places, ties and prize money ---- */
await board(() => B.boardSaveFlights(ev._id, [{ number: 1, low: -2, high: 15, players: Array.from({ length: 12 }, (_, i) => ({ entryId: `${ev._id}-e${i + 1}` })), tieRule: '', published: true }]));
ok(!db.all('Flights').find(f => f.eventId === ev._id).tieRule, 'a flight keeps no copy of the event\'s places or tie rule');
let res = await board(() => B.boardPreviewResults(ev._id)), top = res.flights[0].rows;
const pts = rows => rows.filter(x => x.finishPoints > 0).map(x => x.finishPoints).sort((a, b) => b - a), money = rows => rows.reduce((t, x) => t + (x.money || 0), 0);
ok(pts(top).join() === '10,10,7,7,5,5,3,3' && Math.abs(money(top) - 600) <= 4 && top.every(x => x.participationPoints === 2), 'results: 10, 7, 5, 3 gross and net plus 2, and $600 paid out');
await board(() => B.boardPublishResults(ev._id)); const before = JSON.stringify(db.all('Results').filter(x => x.eventId === ev._id).map(x => [x.memberId, x.points, x.prize]));
await board(() => B.boardSaveEvent({ ...get(ev._id), entryFee: 60, details: { ...get(ev._id).details, points: [12, 9, 6], poyPlaces: 3, moneyPlaces: 3, payoutSplit: [50, 30, 20], tieRule: 'split' } }));
ok(JSON.stringify(db.all('Results').filter(x => x.eventId === ev._id).map(x => [x.memberId, x.points, x.prize])) === before, 'changing the set-up does not touch results already published');
res = await board(() => B.boardPreviewResults(ev._id)); top = res.flights[0].rows;
ok(pts(top)[0] <= 12 && pts(top).reduce((a, b) => a + b, 0) === 54 && res.flights[0].places.grossMoney === 3 && Math.abs(money(top) - 720) <= 6, 'worked out again: 12, 9, 6 and three places of $720, with no change on the Flights screen');
await board(() => B.boardSaveEvent({ ...get(ev._id), entryFee: null })); res = await board(() => B.boardPreviewResults(ev._id));
ok(money(res.flights[0].rows) === 0 && res.flights[0].notes.some(n => /entry fee is blank/i.test(n)), 'no entry fee: no prize money is made up, and it says why');
ok(/split has 2/.test(await fails(() => make({ title: 'Sample Bad' }, { moneyPlaces: 3 }))) && /only 2 numbers/.test(await fails(() => make({ title: 'Sample Bad' }, { points: '10, 7' }))) && !db.all('Events').some(e => e.title === 'Sample Bad'), 'numbers that do not fit together are not saved');
ok(E.wordClashes({ ...base, details: { ...base.details, sideGames: '$20 skins, closest to the pin' } }).length === 1 && !E.wordClashes({ ...base, details: { ...base.details, sideGames: 'Gross skins $30 a player' } }).length, 'words that name another skins price are pointed out');

/* ---- an old event saved as it is lists nothing ---- */
db.put('Events', [{ _id: 'ev-old', organizationId: S.ORG, title: 'Sample Older', startDate: new Date('2027-03-13T12:00:00Z'), season: 2027, format: 'Individual stroke play', courseId: 'sterling', courseName: 'Sample Course', status: 'draft', pointsTable: 'standard', countsForPOY: true, participationPoints: 2, entryFee: 50, details: { skins: 'gross', skinsBuyIn: 20 } }]);
ch = await board(() => B.boardEventChanges({ ...get('ev-old'), h1Eligible: true, handicapLockRule: 'default', endDate: '2027-03-13T12:00:00', details: { ...get('ev-old').details, points: '10, 7, 5, 3', moneyPlaces: 2, tieRule: 'playoff', payoutSplit: [65, 35], moneyPlayoffPlaces: 2, pointsPlayoffPlaces: 4 } }));
ok(!ch.changes.length, 'opening an older event and saving it lists no change ' + JSON.stringify(ch.changes));

/* ---- Hole-in-One fee, club prices, closest to the pin, horse race ---- */
let pr = await board(() => B.boardClubMoneySettingsSave({ skinsPerDay: 25, h1Fee: 7, h1On: true })), yr = (await board(() => B.boardClubMoney({}))).h1Year; ok(pr.ok && yr.fee === 7, 'the Hole-in-One price typed on Prices is the price charged');
ok((await board(() => B.boardSetupLog())).some(x => x.changes.some(c => /Hole-in-One price/.test(c.label) && c.from === '$5' && c.to === '$7')), 'and it is in the record');
const h1 = await make({ title: 'Sample Ten Dollar Ace' }, { h1Fee: 10, ctpHoles: [8, 13], ctpAmount: 75 }); field(h1, 4);
ok((await board(() => B.boardQuickTickSheet(h1._id))).hioFee === 10 && /Hole-in-One Club: \$10\./.test(sheetText(get(h1._id))), 'an event\'s own Hole-in-One fee is charged and printed');
const ctp = await board(() => B.boardCtp(h1._id)); ok(ctp.holes.join() === '8,13' && ctp.amount === 75 && /holes 8 and 13: \$75 each/.test(sheetText(get(h1._id))), 'closest to the pin: holes and prize from the set-up');
const { horseRaceStandings } = await import('backend/horserace'), hr = horseRaceStandings(['a', 'b', 'c', 'd'].map(id => ({ id, name: id })), [{ hole: 1, out: [{ id: 'd' }, { id: 'c' }] }, { hole: 2, out: [{ id: 'b' }] }], [400, 300, 200, 100]);
ok(hr.order.map(o => o.prize).join() === '400,300,150,150', 'horse race prizes follow the finish, ties share');

/* ---- a new Ryder Cup with its own points and money ---- */
const cupBase = { title: 'Sample Fall Ryder Cup', format: 'Ryder Cup', teamSize: 2, entryFee: 90, startDate: '2027-10-09T12:00:00', endDate: '2027-10-10T12:00:00' };
ok(/points for the winning team/.test(await fails(() => make(cupBase, { skins: 'none', ryder: {} }))) , 'a new Ryder Cup cannot be saved until its points and money are typed');
const cup = await make(cupBase, { skins: 'none', points: [], ryder: { winPoints: 12, losePoints: 5, payout: 'fixed', winPay: 180, matchWin: 2, matchHalf: 1 } }), path = 'bbsEvents/cup-' + cup._id;
let page = await board(() => C.storeGet(path)); ok(page.settings.entry === 90 && page.settings.poyWin === 12 && page.settings.poyLose === 5 && page.settings.winPay === 180 && page.settings.matchWin === 2 && page.name === 'Sample Fall Ryder Cup', 'its page opens with the event\'s numbers: $90 entry, 12 and 5 points, $180 each');
ok(/12 to each player on the winning team, 5 to each player on the other team/.test(sheetText(get(cup._id))) && /winning team gets \$180/.test(sheetText(get(cup._id))) && !/for playing/.test(sheetText(get(cup._id))), 'and so does its rules sheet');
page.players = [{ id: 'x' }]; await board(() => C.storeSet(path, page));
await board(() => B.boardSaveEvent({ ...get(cup._id), details: { ...get(cup._id).details, ryder: { ...get(cup._id).details.ryder, winPoints: 14 } } }));
await board(() => C.storeSet(path, { ...page, scores: { r1m1: 1 } })); ok(get(cup._id).details.ryder.winPoints === 14 && (await board(() => C.storeGet(path))).settings.poyWin === 14, 'a page opened earlier cannot put an old number back');
page = await board(() => C.storeGet(path)); await board(() => C.storeSet(path, { ...page, settings: { ...page.settings, winPay: 200 } }));
ok(get(cup._id).details.ryder.winPay === 200, 'a number changed on the page\'s Setup goes to the event');
log = await board(() => B.boardSetupLog(cup._id)); ok(log.some(x => /page Setup/.test(x.where) && x.changes.some(c => c.from === '$180' && c.to === '$200')) && log.some(x => x.changes.some(c => /winning team/.test(c.label) && c.from === '12' && c.to === '14')), 'both are in the record');
page = await board(() => C.storeGet(path)); await board(() => C.storeSet(path, { ...page, posted: { at: 'x', winner: 'A', per: 1, poy: [{ name: 'Sam Able', team: 'Blue', won: true, points: 1 }, { name: 'Sam Baker', team: 'Red', won: false, points: 1 }] } }));
const row = n => db.all('Results').find(x => x.eventId === cup._id && x.playerName.includes(n)); ok(row('Able').points === 16 && row('Able').prize === 200 && row('Baker').points === 7 && row('Baker').prize === 0, 'posted: the winner gets 14 plus 2 and $200, the other team 5 plus 2');
ok(/admins/.test(await fails(() => S.as(S.who.player(3), () => C.storeSet(path, page)))), 'only the board can change it');

/* ---- the other groups' pages ---- */
db.put('Organizations', [{ _id: 'willett-2man', title: 'Sample Two-Man', admins: [] }]);
db.put('BBSStore', [{ _id: 'bbsEvents~willett-2man-2027', parent: 'bbsEvents', docId: 'willett-2man-2027', data: { name: 'Sample Two-Man', settings: { buyIn: 100 }, players: [] } }]);
ok(P.payFrom('mg', { entry: 1200 }).amount === 600 && P.payFrom('gt:cox', { tripCost: 1400 }).amount === 1400, 'Pay amounts are worked out from each page\'s Setup');
const pay = await P.payFollow({ events: { wl: { on: true, amount: 100 }, 'rc:bill': { on: true, amount: 55 } } }); ok(pay.events.wl.follows && !pay.events['rc:bill'].follows, 'an amount equal to Setup is not kept as a copy');
db.put('BBSStore', [{ _id: 'bbsEvents~willett-2man-2027', parent: 'bbsEvents', docId: 'willett-2man-2027', data: { settings: { buyIn: 130 } } }]);
ok((await P.payOverlay(pay)).events.wl.amount === 130 && (await P.payOverlay(pay)).events['rc:bill'].amount === 55, 'the buy-in goes to $130 and Pay asks for $130; a typed amount is left alone');
ok(E.pageDiff({ buyIn: 100, cap: 40 }, { buyIn: 130, cap: 40 })[0].to === '$130', 'and the change is recorded in words');
const ps = parseSheetText('Course: Sample Course\nEntry Fee: $50.00\nSkins: Gross skins, $40 a player per day\nTime: 9:00 AM Shotgun Start'); ok(ps.details.skins === 'gross' && ps.details.skinsBuyIn === 40, '"$40 skins" on a pasted rules sheet fills the skins price');
done();
