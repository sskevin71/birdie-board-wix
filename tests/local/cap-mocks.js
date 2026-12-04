// Sample data for the /scorecards app (src/public/captureApp.js). All names are made up.
// A test sets window.__CAPV before the page loads: { out: 1 } signed out, { ev: '' } no event picked (Play a round screens),
// { groups: N } number of tee groups (default 14), { admin: 0 } a player, not the organizer, { group: 'Hole 3A' } opened from a group's QR code.
var __CV = {}; function __cv() { __CV = window.__CAPV || {}; return __CV; }
var __FN = ['Al','Ben','Cal','Dan','Ed','Flip','Gus','Hal','Ike','Jay','Ken','Lou','Max','Ned','Ollie','Pat','Quin','Ray','Sam','Ted'];
var __LN = ['Archer','Bellamy','Corwin','Dufresne','Ellery','Fontenot','Guidry','Hebert','Istre','Jeansonne','Kibodeaux','Landry','Mouton','Naquin'];
var __PARS = [4,4,3,5,4,4,3,4,5,4,3,4,5,4,4,3,4,5];
var __SI = [7,3,15,1,9,5,17,11,13,8,16,4,2,10,6,18,12,14];
function __holes(seed, n) { var a = []; for (var i = 0; i < 18; i++) a.push(i < n ? __PARS[i] + ((seed * 7 + i * 3) % 5 === 0 ? -1 : (seed + i) % 3 === 0 ? 1 : (seed * i) % 11 === 0 ? 2 : 0) : null); return a; }
function __groups() { __cv(); var G = [], n = __CV.groups == null ? 14 : __CV.groups, k = 0;
  for (var g = 0; g < n; g++) { var P = []; for (var j = 0; j < 4; j++, k++) P.push({ entryId: 'e' + k, name: __FN[k % 20] + ' ' + __LN[(k * 3 + g) % 14], hcp: (k * 5) % 23, tee: ['Blue', 'White', 'Gold'][k % 3], status: k === 9 ? 'WD' : 'entered', holes: g < 5 ? __holes(k, 18) : g < 9 ? __holes(k, 11) : __holes(k, 0) });
    G.push({ key: 'Hole ' + (g + 1) + (g % 2 ? 'B' : 'A'), time: '8:30 AM shotgun', posted: g < 5, players: P }); }
  return G; }
function __live() { var G = __groups(), F = [{ flight: 'Championship', rows: [] }, { flight: 'First', rows: [] }, { flight: 'Second', rows: [] }, { flight: 'Senior', rows: [] }];
  G.forEach(function (g, gi) { g.players.forEach(function (p, pi) { F[(gi + pi) % 4].rows.push({ name: p.name, holes: p.holes, hcp: p.hcp, status: p.status, mine: gi === 11 && pi === 2 }); }); });
  return { event: { title: 'Sample Fall Classic', id: 'sample-event' }, pars: __PARS, flights: F }; }
var MOCK = {
  captureAccess: function () { __cv(); return { ok: true, isAdmin: __CV.admin !== 0 }; },
  captureInfo: function () { __cv(); return { event: { id: 'sample-event', title: 'Sample Fall Classic' }, isAdmin: __CV.admin !== 0, pars: __PARS, si: __SI, groups: __groups() }; },
  liveLeaderboard: function () { return __live(); },
  captureSave: function (ev, key, rows) { window.__saved = { ev: ev, key: key, rows: rows }; return { saved: rows.length }; },
  setEntryHandicap: function (ev, id, v) { return { hcp: v }; },
  // Hole by hole (block bbs-holes): what backend holesInfo() answers for one day of the event.
  holesInfo: function (ev, day) { var G = __groups(), P = [], k = 0;
    G.forEach(function (g) { g.players.forEach(function (p) { P.push({ key: p.entryId, name: p.name, tee: p.tee, hcp: p.hcp, gross: false, index: p.hcp, canIndex: true, mine: k === 46, holes: p.holes.slice(), stats: p.holes.map(function () { return null; }) }); k++; }); });
    return { event: { id: 'sample-event', title: 'Sample Fall Classic', format: 'Individual stroke play' }, day: day || 1, days: __CV.days || 1, dates: [], pars: __PARS, si: __SI,
      tees: [{ name: 'Blue', rating: 71.8, slope: 131, par: 72 }, { name: 'White', rating: 69.9, slope: 126, par: 72 }, { name: 'Gold', rating: 67.2, slope: 119, par: 72 }],
      groups: G.map(function (g) { return { name: g.key, time: g.time, keys: g.players.map(function (p) { return p.entryId; }) }; }), players: P }; },
  holesSave: function (ev, day, hole, rows) { (window.__holes = window.__holes || []).push({ day: day, hole: hole, rows: rows }); return { ok: true }; },
  holesSetTee: function () { return { ok: true }; },
  roundsMine: function () { return { rounds: [] }; },
  roundCourses: function () { return { courses: [] }; }
};
var HOST = function (m, post) { __cv();
  if (m.type === 'ready') post({ type: 'init', eventId: __CV.ev == null ? 'sample-event' : __CV.ev, loggedIn: !__CV.out, view: __CV.view || '', group: __CV.group || '', round: '', base: 'https://example.invalid' });
  if (m.type === 'review-get') post({ type: 'bbs-review', n: '' });
};
