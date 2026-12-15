/* Made-up field for the phone Skins & HIO sign-up (board-qt.mjs): 64 players, 16 tee times from 8:00 AM, 4 flights, plus a guest. */
(function () {
  var LN = ['Able', 'Baker', 'Cole', 'Dunn', 'Eads', 'Fox', 'Gray', 'Hale', 'Irby', 'Jett', 'Kemp', 'Lowe', 'Mace', 'Nash', 'Oakes', 'Pike', 'Quinn', 'Rowe', 'Sams', 'Toll', 'Upton', 'Vance', 'Wiggins', 'Yates', 'Zane', 'Ames', 'Bloom', 'Crane', 'Drake', 'Ewing', 'Frost', 'Glenn', 'Hurst', 'Ingle', 'Judd', 'Kerr', 'Lund', 'Moss', 'Noble', 'Orr', 'Platt', 'Reese', 'Shaw', 'Tate', 'Usher', 'Voss', 'Wade', 'York', 'Abbott', 'Boyd', 'Cobb', 'Dale', 'Eagle', 'Flint', 'Grove', 'Hayes', 'Irons', 'Jewel', 'Knox', 'Lyle', 'Marsh', 'Neal', 'Oliver', 'Penn'];
  var FN = ['Sam', 'Pat', 'Lee', 'Chris', 'Terry', 'Jordan', 'Casey', 'Drew'];
  var P = LN.map(function (n, i) {
    var t = Math.floor(i / 4), m = 8 * 60 + (t % 8) * 8, tee = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' AM';
    return { entryId: 'e' + (i + 1), memberId: 'mm' + (i + 1), name: n + ', ' + FN[i % 8], guest: false, teamId: 't' + Math.floor(i / 2), flight: 1 + Math.floor(i / 16), tee: tee, hole: t < 8 ? 1 : 10,
      skinsHere: true, skAmt: 20, hioHere: true, hioAmt: 5, backAmt: i === 8 ? 10 : 0, backN: i === 8 ? 2 : 0,
      state: { sk: i < 2, skBy: i < 2 ? 'Pat' : '', hio: i === 6 ? 'ahead' : i < 2, hioBy: i < 2 ? 'Pat' : '', skOnline: i === 3, hioOnline: false } };
  });
  P.push({ entryId: 'g1', memberId: null, name: 'Guest, Sample', guest: true, teamId: '', flight: 4, tee: '9:00 AM', hole: 10, skinsHere: true, skAmt: 20, hioHere: false, hioAmt: 0, backAmt: 0, backN: 0, state: { sk: false, hio: false } });
  window.__qt = { calls: [], polls: 0, refuse: '', P: P,
    other: function (id, st) { P.forEach(function (p) { if (p.entryId === id) p.state = Object.assign({}, p.state, st); }); },
    addPlayer: function () { P.push({ entryId: 'e99', memberId: 'mm99', name: 'Late, Added', guest: false, teamId: 't99', flight: 4, tee: '9:00 AM', hole: 10, skinsHere: true, skAmt: 20, hioHere: true, hioAmt: 5, backAmt: 0, backN: 0, state: { sk: false, hio: false } }); } };
  var EV1 = { _id: 'ev1', title: 'Sample 2-Man Modified Pinehurst', startDate: '2027-01-09T15:00:00Z' };
  MOCK.boardQuickTickSheet = function (id) { return { event: Object.assign({}, EV1, { _id: id }), skins: 20, hioOn: true, hioFee: 5, players: P, at: Date.now() }; };
  MOCK.boardQuickTickState = function () { window.__qt.polls++; var rows = {}; P.forEach(function (p) { rows[p.entryId] = p.state; }); return { at: Date.now(), rows: rows }; };
  MOCK.boardQuickTick = function (ev, id, box, on) { window.__qt.calls.push([ev, id, box, on]);
    if (window.__qt.refuse) return { ok: false, message: window.__qt.refuse };
    var p = P.filter(function (x) { return x.entryId === id; })[0];
    if (box === 'skins') p.state = Object.assign({}, p.state, { sk: on, skBy: on ? 'Sample' : '' }); else p.state = Object.assign({}, p.state, { hio: on, hioBy: on ? 'Sample' : '' });
    return { ok: true, message: p.name + ': ' + (box === 'skins' ? (on ? 'skins $20 paid.' : 'skins taken off.') : (on ? 'Hole-in-One $5 paid.' : 'Hole-in-One taken off.')), state: p.state, at: Date.now() }; };
})();
