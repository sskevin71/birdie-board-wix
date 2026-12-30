// Weather changes to a rule sheet and tees by age (Kevin, Dec 30 2026). usage: node tests/local/day-rules.mjs
//  1. The pro shop switches the ball up or down on the morning of an event: the sheet says one thing, never both.
//  2. Sterling MGA tees by age: the age group's tee is set; only a Gold player may pick White, and his handicap follows.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
import { buildSheet, normDayRules } from '../../src/backend/tournamentSheet.js';
import { memberTees, teeNote } from '../../src/backend/goldTees.js';
const here = path.dirname(fileURLToPath(import.meta.url)), src = f => path.join(here, '../../src/backend', f);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const up = /play the ball up/i, down = /^play the ball down\.$/i;
const pine = { organizationId: 'sterling-mga', title: 'Sample', teeRule: 'by age', details: { customRules: ['Play the ball up in the fairway and in the rough.', 'The MGA bunker rule is in effect.', 'Play the ball down in penalty areas.'], localRules: { clubLimit: true, liftCleanPlace: true } } };
const withDay = r => ({ ...pine, details: { ...pine.details, dayRules: r } });
const plain = buildSheet(pine).rules;
ok(plain.filter(x => up.test(x)).length === 1 && plain.some(x => /Lift, clean/.test(x)), 'no weather change: the sheet is as the board wrote it');
let r = buildSheet(withDay({ ball: 'down' })).rules;
ok(down.test(r[0]) && !r.some(x => up.test(x)) && !r.some(x => /Lift, clean/.test(x)) && r.includes('The MGA bunker rule is in effect.') && r.some(x => /14-club/.test(x)), 'switched to down: first rule says down, nothing says up, the other rules stay');
r = buildSheet(withDay({ ball: 'up' })).rules;
ok(up.test(r[0]) && r.filter(x => /play the ball|lift, clean/i.test(x)).length === 1, 'switched to up: said once');
r = buildSheet(withDay({ cartPath: true, note: '  Free relief   from standing water. ' })).rules;
ok(/cart path only/i.test(r[0]) && r[1] === 'Free relief from standing water.' && r.some(x => up.test(x)), 'carts and a note are added; the ball rule stays as written');
ok(normDayRules({ ball: 'sideways', cartPath: 'yes', note: '' }) === null && normDayRules(null) === null && normDayRules({ note: 'x'.repeat(400) }).note.length === 200, 'odd values are ignored, a note is kept short');

const T = [{ _id: 'w', courseId: 'sterling', title: 'White', slope: 122, rating: 71.8, par: 72 }, { _id: 'g', courseId: 'sterling', title: 'Gold', slope: 117, rating: 69, par: 72 }, { _id: 'r', courseId: 'sterling', title: 'Red', slope: 112, rating: 66.5, par: 72 }];
const ev = { organizationId: 'sterling-mga', teeRule: 'by age', format: 'Individual stroke play', title: 'Rust Buster', startDate: '2027-02-13T12:00:00Z', courseId: 'sterling' };
const names = (e, m) => memberTees(e, T, m, T[0]).map(t => t.title).join();
ok(names(ev, { chosenTee: 'White' }) === 'White' && names(ev, {}) === 'White', 'a White player, or one with no tee on file, gets White only');
ok(names(ev, { chosenTee: 'Gold' }) === 'White,Gold', 'a Gold player may pick Gold or White');
ok(names(ev, { chosenTee: 'Red' }) === 'Red', 'a Red player gets Red');
ok(names({ ...ev, teeRule: 'fixed' }, { chosenTee: 'White' }) === 'White,Gold,Red' && names({ ...ev, organizationId: 'other-club' }, {}) === 'White,Gold,Red', 'an event with one tee for all, and other clubs, are not changed');
ok(memberTees(ev, [T[2]], { chosenTee: 'Gold' }, T[2]).map(t => t.title).join() === 'Red', 'his tee is not offered: he gets the event\'s tee, never nothing');
ok(/may play White/.test(teeNote(ev, { chosenTee: 'Gold' })) && /ask the board/.test(teeNote(ev, {})) && teeNote({ ...ev, teeRule: 'fixed' }, {}) === '', 'the sign-up screen says why');
const tees = buildSheet({ ...ev, details: {} }).rows.find(x => x.label === 'Tees').lines;
ok(tees.length === 3 && /64 and under.*White/.test(tees[0]) && /65 to 79.*Gold.*may choose the White/.test(tees[1]) && /80 and older.*Red/.test(tees[2]), 'the sheet: ' + tees.join(' | '));
ok(/may elect/.test(buildSheet({ ...ev, organizationId: 'other-club', details: {} }).rows.find(x => x.label === 'Tees').lines[1]), 'another club\'s sheet keeps its wording');

// handicap: a Gold player's White round
const tmp = path.join(os.tmpdir(), 'dr-' + process.pid + '.mjs');
fs.writeFileSync(tmp, fs.readFileSync(src('birdieMania.js'), 'utf8').replace("'backend/handicaps'", JSON.stringify(pathToFileURL(src('handicaps.js')).href)));
const B = await import(pathToFileURL(tmp).href), H = await import(pathToFileURL(src('handicaps.js')).href); fs.unlinkSync(tmp);
const ctx = (chosenTee, teeChoice) => ({ tees: T, handicapRows: [{ index: 12, asOf: '2027-01-01' }], entry: { teeChoice }, chosenTee });
const d = H.courseHandicap(12, T[1]) - H.courseHandicap(12, T[0]);
const v = B.scoreForHandicap(ev, {}, 85, ctx('Gold', 'White'));
ok(d < 0 && v.value === 85 + d && v.movedTo === 'Gold' && v.gross === 85, 'a Gold player who shoots 85 from White counts as ' + v.value + ' (Gold)');
ok(B.scoreForHandicap(ev, {}, 85, ctx('Gold', 'Gold')).value === 85 && B.scoreForHandicap(ev, {}, 85, ctx('White', 'White')).value === 85 && B.scoreForHandicap(ev, {}, 85, {}).value === 85, 'on his own tee, a White player, or nothing on file: not moved');
ok(B.scoreForHandicap({ ...ev, startDate: '2026-11-14T12:00:00Z' }, {}, 85, ctx('Gold', 'White')).value === 85, 'rounds before 2027 stay as they are');
ok(!B.needsEntryTee({ ...ev, format: '2-man shamble' }) && B.needsEntryTee(ev) && B.needsEntryTee({ ...ev, title: 'Birdie Mania' }), 'team formats never count, so they are left out');
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
