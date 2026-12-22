// SA-18 (APPROVED BY KEVIN Dec 21 2026): scoring stays locked until sign-up is closed and 5 minutes before the tee time;
// "Change scoring time" / "Open scoring now" override both; board tests and other clients are never locked.
// Pure: src/backend/scoringTime.js, no Wix, no network.  node tests/local/scoring-time.mjs
import assert from 'assert';
import * as T from '../../src/backend/scoringTime.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok  ', m); };
const C = (s) => new Date(s); // ISO with offset

// Jan 9 2027 (CST, UTC-6), 9:00 AM tee, sign-up closed Jan 6
const ev = { _id: 'jan9', organizationId: 'sterling-mga', title: '2-Man Modified Pinehurst', status: 'open', startDate: '2027-01-09T12:00:00Z', startTime: '0900', onlineSignup: true, deadline: '2027-01-06T23:00:00Z' };

ok(T.teeMinutes('0900') === 540 && T.teeMinutes('9:00 AM') === 540 && T.teeMinutes('9 AM') === 540 && T.teeMinutes('12:30 PM') === 750 && T.teeMinutes('1:30') === 810 && T.teeMinutes('') === null && T.teeMinutes('TBD') === null, 'tee time words read');
ok(T.centralToUtc(2027, 1, 9, 535).toISOString() === '2027-01-09T14:55:00.000Z', 'Central 8:55 AM in winter is 14:55 UTC');
ok(T.centralToUtc(2027, 7, 4, 535).toISOString() === '2027-07-04T13:55:00.000Z', 'Central 8:55 AM in summer is 13:55 UTC');

let s = T.scoringState(ev, 1, C('2027-01-08T20:00:00-06:00'));
ok(!s.open && s.label === 'Scoring opens at 8:55 AM on Sat, Jan 9.', 'the day before: locked with the line (' + s.label + ')');
ok(!T.scoringState(ev, 1, C('2027-01-09T08:54:00-06:00')).open, '8:54 AM: locked');
ok(T.scoringState(ev, 1, C('2027-01-09T08:55:00-06:00')).open, '8:55 AM: open');
assert.throws(() => T.assertScoringOpen(ev, 1, C('2027-01-09T07:00:00-06:00')), /Scoring opens at 8:55 AM on Sat, Jan 9\./); n++; console.log('ok   assertScoringOpen refuses with the line');

// sign-up still open: locked even after the tee time, until the board closes it or overrides
const so = Object.assign({}, ev, { deadline: '2027-01-10T00:00:00Z' });
s = T.scoringState(so, 1, C('2027-01-09T09:30:00-06:00'));
ok(!s.open && s.why === 'signup' && /once sign-up is closed/.test(s.label), 'sign-up still open: locked after the tee time');
ok(T.scoringState(Object.assign({}, so, { onlineSignup: false }), 1, C('2027-01-09T09:30:00-06:00')).open, 'online sign-up off counts as closed');
const nodl = Object.assign({}, ev, { deadline: null });
ok(T.signupStillOpen(nodl, C('2027-01-08T20:00:00-06:00')) && !T.signupStillOpen(nodl, C('2027-01-09T06:00:00-06:00')), 'no deadline: sign-up open until the event day');

// Change scoring time to 8:00 AM (weather); Open scoring now; reset
let st = T.applyChange(ev, 1, { time: '8:00 AM' }, 'Kurt Lilley', C('2027-01-08T18:00:00-06:00'));
const ev8 = Object.assign({}, ev, { scoringTime: st });
ok(!T.scoringState(ev8, 1, C('2027-01-09T07:59:00-06:00')).open && T.scoringState(ev8, 1, C('2027-01-09T08:00:00-06:00')).open, 'Change scoring time to 8:00 AM opens at 8:00');
ok(T.scoringState(ev8, 1, C('2027-01-09T07:00:00-06:00')).label === 'Scoring opens at 8:00 AM on Sat, Jan 9.', 'changed time shows in the line');
ok(T.scoringState(Object.assign({}, so, { scoringTime: st }), 1, C('2027-01-09T08:00:00-06:00')).open, 'changed time overrides the sign-up lock');
st = T.applyChange(ev, 1, { open: true }, 'Kurt Lilley');
ok(T.scoringState(Object.assign({}, so, { scoringTime: st }), 1, C('2027-01-08T12:00:00-06:00')).open, 'Open scoring now opens at once, sign-up lock too');
ok(st.d1.by === 'Kurt Lilley' && st.d1.changedAt, 'who changed it and when are kept');
ok(!T.applyChange(Object.assign({}, ev, { scoringTime: st }), 1, { reset: true }).d1, 'reset goes back to the automatic time');
assert.throws(() => T.applyChange(ev, 1, { time: 'soon' }), /Pick a time/); n++; console.log('ok   a bad time is refused');

// two-day event: day 2 opens on its own date
const two = Object.assign({}, ev, { endDate: '2027-01-10T12:00:00Z' });
ok(T.scoringState(two, 1, C('2027-01-09T10:00:00-06:00')).open && !T.scoringState(two, 2, C('2027-01-09T10:00:00-06:00')).open, 'day 2 locked on day 1');
ok(T.scoringState(two, 2, C('2027-01-10T08:55:00-06:00')).open, 'day 2 opens 8:55 AM on its own date');
const two2 = Object.assign({}, two, { scoringTime: T.applyChange(two, 2, { open: true }, 'X') });
ok(!T.scoringState(two2, 1, C('2027-01-08T10:00:00-06:00')).open && T.scoringState(two2, 2, C('2027-01-08T10:00:00-06:00')).open, 'an override is for its own day');

// tee time from pairings; no tee time at all = 6:00 AM
const pg = Object.assign({}, ev, { startTime: '', gameSettings: { pairings: { days: { d1: { locked: true, groups: [{ time: '8:10 AM' }, { time: '7:50 AM' }] } } } } });
ok(T.scoringState(pg, 1, C('2027-01-09T07:44:00-06:00')).label === 'Scoring opens at 7:45 AM on Sat, Jan 9.', 'no start time: earliest group on the pairings, minus 5');
const none = Object.assign({}, ev, { startTime: '' });
ok(T.scoringState(none, 1, C('2027-01-09T05:00:00-06:00')).label === 'Scoring opens at 6:00 AM on Sat, Jan 9.', 'no tee time on file: 6:00 AM');

// never locked: board tests, other clients, complete / cancelled events
ok(T.scoringState(Object.assign({}, ev, { testEvent: true }), 1, C('2027-01-01T00:00:00-06:00')).open, 'board test events are not locked');
ok(T.scoringState(Object.assign({}, ev, { organizationId: 'ryder-cup-2026' }), 1, C('2027-01-01T00:00:00-06:00')).open, 'other clients are not locked');
ok(T.scoringState(Object.assign({}, ev, { status: 'complete' }), 1, C('2027-01-01T00:00:00-06:00')).open, 'a complete event is not locked (corrections)');
ok(T.scoringState(ev, 1, C('2027-01-01T00:00:00-06:00')).applies === true, 'applies on a Sterling MGA event');

// Wiring: every score save checks the lock on the server, before it writes (source checks; the Wix files cannot run here)
import fs from 'fs';
const mga = fs.readFileSync(new URL('../../src/backend/mga.web.js', import.meta.url), 'utf8');
const board = fs.readFileSync(new URL('../../src/backend/board.web.js', import.meta.url), 'utf8');
const body = (src, a) => { const i = src.indexOf(a); assert.ok(i >= 0, a); const j = src.indexOf('\nexport const ', i + 10); return src.slice(i, j < 0 ? undefined : j); };
const before = (b, x, y) => b.indexOf(x) >= 0 && b.indexOf(x) < b.indexOf(y);
ok(before(body(mga, 'export const captureSave'), '_scAssert(ev, cday)', "wixData.update('Entries'"), 'captureSave refuses before it writes');
ok(before(body(mga, 'export const captureUpload'), '_scAssert(ev, _capDay(ev))', '_bbsMedia.upload'), 'captureUpload refuses before the photo is stored');
ok(/_scAssert\(ev, _capDay\(ev\)\)/.test(body(mga, 'export const captureRead')), 'captureRead refuses');
ok(before(body(mga, 'export const holesSave'), '_scAssert(c.ev, c.day)', "wixData.update"), 'holesSave refuses before it writes');
ok(before(body(board, 'export const boardSaveScores'), '_scAssert(ev, d)', "wixData.get('Entries'"), 'boardSaveScores refuses before it writes');
ok(before(body(board, 'export const boardSaveHoleScores'), '_scAssert(ev, d)', "wixData.update('Entries'"), 'boardSaveHoleScores refuses before it writes');
ok(/scoring: _scView\(_scState\(ev, cday\)\)/.test(body(mga, 'export const captureInfo')) && /scoring: _scView\(_scState\(c\.ev, c\.day\)\)/.test(body(mga, 'export const holesInfo')), 'captureInfo and holesInfo tell the screen');
ok(/_isEventAdmin\(ev, meRow\)/.test(body(mga, 'export const captureScoringTime')), 'captureScoringTime: changes only for the event admins');
ok(/scores: 'boardScoringTime /.test(board), 'boardScoringTime is in the board scores area');
const pages = fs.readFileSync(new URL('../../src/pages/Scorecards.h5paf.js', import.meta.url), 'utf8');
ok(/'captureScoringTime'/.test(pages), 'Scorecards page lets the app call captureScoringTime');
console.log(n, 'checks passed');
