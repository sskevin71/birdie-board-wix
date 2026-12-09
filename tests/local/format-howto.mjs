// B116 (Kevin approved Dec 8 2026): tournamentSheet.js formatHowTo + the sheet's "How It's Played" row.
// usage: node tests/local/format-howto.mjs
import { formatHowTo, buildSheet, sheetText } from '../../src/backend/tournamentSheet.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const has = (f, re) => re.test(formatHowTo(f));
ok(has('3-Man Scramble', /team picks the best shot/), 'scramble');
ok(has("Santa's Revenge 3-Man Scramble", /records one score a hole/), 'Santa scramble');
ok(has('2-man shamble', /best drive/) && !has('2-man shamble', /every player plays the next shot/), 'shamble is not scramble');
ok(has('2-Man Modified Pinehurst', /keeps playing that ball until it is holed/), 'modified Pinehurst (the Sterling way)');
ok(has('Pinehurst', /take turns/) && has('Chapman', /take turns/), 'Pinehurst / Chapman');
ok(has('Alternate Shot', /odd-numbered holes/) && has('Foursomes', /odd-numbered/), 'alternate shot');
ok(has('2-Man Best Ball', /lowest score of its players/) && has('Four-Ball', /lowest score/) && has('better ball net', /lowest/), 'best ball');
ok(has('Stableford', /par 2, birdie 3/), 'Stableford points (Rule 21.1 table)');
ok(has('Individual Stroke Play', /counts every stroke/) && has('Medal play', /counts every stroke/), 'stroke play');
ok(formatHowTo('Match play') === '' && formatHowTo('Ryder Cup matches') === '' && formatHowTo('Horse race') === '' && formatHowTo('') === '' && formatHowTo(null) === '' && formatHowTo('Cajun format') === '', 'nothing for match play, horse race, unknown, empty');
const s = buildSheet({ title: 'T', format: '3-Man Scramble' });
const i = s.rows.findIndex(r => r.label === 'Format'), j = s.rows.findIndex(r => r.label === "How It's Played");
ok(j === i + 1 && /team picks the best shot/.test(s.rows[j].lines[0]), "sheet: How It's Played row right after Format");
ok(!buildSheet({ title: 'T', format: 'Match play' }).rows.some(r => r.label === "How It's Played") && !buildSheet({ title: 'T' }).rows.some(r => r.label === "How It's Played"), 'no row without a known format');
ok(/How It's Played:\n  Every player tees off/.test(sheetText({ title: 'T', format: 'scramble' })), 'plain-text sheet carries it');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
