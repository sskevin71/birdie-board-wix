// Checks src/backend/birdieMania.js (Kevin, Dec 6 2026; P4 item 16): from the 2027 Birdie Mania (red tees) a score counts
// toward the MGA Tournament Handicap, moved to the White tee the GHIN way: gross + (Course Handicap White − Course
// Handicap on the tee played), both from his Handicap Index, rounded to whole strokes. Earlier Birdie Mania events do not count.
// usage: node tests/local/birdie-mania.mjs
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
// birdieMania.js imports 'backend/handicaps' (a Wix path): load a copy with that path pointed at the file.
const src = fs.readFileSync(path.join(here, '../../src/backend/birdieMania.js'), 'utf8')
  .replace("'backend/handicaps'", JSON.stringify(pathToFileURL(path.join(here, '../../src/backend/handicaps.js')).href));
const tmp = path.join(os.tmpdir(), 'bm-test-' + process.pid + '.mjs'); fs.writeFileSync(tmp, src);
const B = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// Kevin's example: 10 index, 70 from the reds, plays like a 4 from the reds, 10 from the whites: delta 6, counts as 76.
const red = { _id: 'r', courseId: 'sterling', title: 'Red', slope: 105, rating: 66.0, par: 72 };     // 10 x 105/113 - 6 = 3.29 -> 3 ... see below
const white = { _id: 'w', courseId: 'sterling', title: 'White', slope: 113, rating: 72.0, par: 72 }; // 10
const redK = { ...red, slope: 113, rating: 66.0 }; // 10 - 6 = 4 (Kevin's "plays like a 4")
const k = B.moveToWhite(70, 10, redK, white);
ok(k && k.chPlayed === 4 && k.chWhite === 10 && k.delta === 6 && k.countsAs === 76, "Kevin's example: 10 index, 70 from the reds counts as 76 (" + JSON.stringify(k) + ')');
const r2 = B.moveToWhite(70, 10, red, white);
ok(r2 && r2.chPlayed === 3 && r2.countsAs === 77, 'each Course Handicap rounded to whole strokes first (' + JSON.stringify(r2) + ')');
ok(B.moveToWhite(80, 0, white, white).countsAs === 80, 'from the White tee nothing changes');
ok(B.moveToWhite(70, null, red, white) === null && B.moveToWhite(70, 10, null, white) === null, 'no index or no tee: cannot be moved');
const plus = B.moveToWhite(68, -2, redK, white);
ok(plus && plus.chWhite === -2 && plus.chPlayed === -8 && plus.countsAs === 74, 'a plus handicap works the same way (' + JSON.stringify(plus) + ')');

const bm27 = { _id: 'bm', title: 'Birdie Mania', startDate: '2027-05-08T13:00:00Z', courseId: 'sterling' };
const bm26 = { _id: 'bm26', title: 'Birdie Mania', startDate: '2026-05-09T13:00:00Z', courseId: 'sterling' };
const rust = { _id: 'rb', title: 'Rust Buster', startDate: '2027-02-13T13:00:00Z' };
ok(B.isBirdieMania({ title: '2027 Birdie-Mania' }) && !B.isBirdieMania(rust), 'Birdie Mania found by its name');
ok(B.birdieManiaCounts(bm27) && !B.birdieManiaCounts(bm26) && !B.birdieManiaCounts(rust), 'counts from 2027 on; the 2026 one still does not');

const tees = [white, redK, { _id: 'g', courseId: 'sterling', title: 'Gold', slope: 113, rating: 69, par: 72 }];
const hrows = [{ index: 12, asOf: '2027-01-01' }, { index: 10, asOf: '2027-05-04' }, { index: 9, asOf: '2027-06-01' }];
ok(B.indexOn(hrows, bm27.startDate) === 10, 'the index on file before the event is used (10, not the later 9)');
ok(B.indexOn([{ index: 9, asOf: '2027-06-01' }], bm27.startDate) === 9, 'no row before the event: the first one after');
const s1 = B.scoreForHandicap(bm27, { teeId: null }, 70, { tees, handicapRows: hrows, entry: { teeChoice: 'Red' } });
ok(!s1.skip && s1.value === 76 && s1.gross === 70 && s1.countsAs === 76, '2027 Birdie Mania from the reds: 70 counts as 76 (' + JSON.stringify(s1) + ')');
const s2 = B.scoreForHandicap(bm27, { teeId: 'g' }, 70, { tees, handicapRows: hrows });
ok(s2.value === 73 && s2.delta === 3, 'the score\'s own tee (Gold) is used when it is on the score (' + JSON.stringify(s2) + ')');
const s3 = B.scoreForHandicap(bm27, {}, 70, { tees, handicapRows: hrows });
ok(s3.value === 76, 'no tee on the score or entry: Red (Birdie Mania is played from the reds)');
ok(B.scoreForHandicap(bm26, {}, 70, { tees, handicapRows: hrows }).skip, '2026 Birdie Mania: skipped as before');
ok(B.scoreForHandicap(bm27, {}, 70, { tees, handicapRows: [] }).skip, 'no index on file: skipped, never counted unmoved');
const s4 = B.scoreForHandicap(rust, {}, 81, { tees, handicapRows: hrows });
ok(s4.value === 81 && s4.countsAs === undefined, 'any other event: the score as it is');
ok(B.scoreForHandicap({ ...rust, countsForHandicap: false }, {}, 81, {}).skip, 'an event set not to count: skipped');
console.log(bad ? `FAIL ${bad}` : 'all ok');
process.exit(bad ? 1 : 0);
