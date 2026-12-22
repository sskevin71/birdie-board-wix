// Kurt Lilley via Kevin, Dec 21 2026: looking another member up shows his MGA Competition Handicap too.
// Backend checks: the Directory (mga.web.js directory) and the MGA Admin player look-up (board.web.js findPlayer) work it
// out with handicapOnTee from the member's own tee, the same call the Handicaps list (handicapList) makes, so the numbers
// on every screen match. Sample tees only. usage: node tests/local/hcp-lookup-backend.mjs
import fs from 'fs';
import { handicapOnTee, baseTee } from '../../src/backend/handicaps.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mga = fs.readFileSync(new URL('../../src/backend/mga.web.js', import.meta.url), 'utf8');
const board = fs.readFileSync(new URL('../../src/backend/board.web.js', import.meta.url), 'utf8');
const dir = mga.slice(mga.indexOf('export const directory'), mga.indexOf('export const myAccount'));
const list = mga.slice(mga.indexOf('export const handicapList'), mga.indexOf('export const directory'));
ok(/handicapOnTee\(idx, comp, adj, t, base\)\.play/.test(dir), 'Directory: per tee = handicapOnTee(index, MGA Tournament, adjustment, tee, own tee).play');
ok(/handicapOnTee\(idx, h \? h\.competitionHandicap : null, h \? h\.adjustment : 0, t, baseTee\(allTees, m\.chosenTee, home && home\.courseId\)\)\.play/.test(list), 'Handicaps list uses the same call (so both screens match)');
ok(/baseTee\(allTees, m\.chosenTee, home && home\.courseId\)/.test(dir), 'Directory: own tee found the same way as the Handicaps list');
ok(/mgaCompetition: own \? own\.play : null/.test(dir) && /mgaCompetitionTees: compTees/.test(dir), 'Directory returns the number on his own tee and one per tee');
ok(/mgaHandicap: comp/.test(dir) && /ghinIndex: idx/.test(dir), 'Directory keeps GHIN index and MGA Tournament Handicap as before');
ok(!/cell|phone|email/.test(dir.slice(dir.indexOf('const compTees'), dir.indexOf('const compTees') + 300)), 'the new numbers carry no contact details');
const fp = board.slice(board.indexOf('async function findPlayer'), board.indexOf('export const boardFind'));
ok(/\(m\.cell \|\| m\.phone\) \? ` · \$\{m\.cell \|\| m\.phone\}`/.test(fp), 'MGA Admin look-up shows the cell, else the phone on his row (Kevin, Dec 21: "so long as we can look them up")');
ok(/MGA Tournament \$\{hcpTxt\(h\.competitionHandicap\)/.test(fp) && /compLine\(m, h\)/.test(fp), 'MGA Admin look-up title: MGA Tournament and MGA Competition');
ok(/handicapOnTee\(h\.index \?\? null, h\.competitionHandicap \?\? null, h\.adjustment \|\| 0, t, base\)\.play/.test(fp), 'MGA Admin look-up per tee uses handicapOnTee from his own tee');
// Numbers: Sample tees. A Gold-tee member, index 18.4, MGA Tournament 12 (earned on Gold), board adjustment 0.
const tees = [
  { _id: 'b', courseId: 'sterling', title: 'Blue', slope: 131, rating: 72.6, par: 72 }, { _id: 'w', courseId: 'sterling', title: 'White', slope: 125, rating: 70.4, par: 72 },
  { _id: 'g', courseId: 'sterling', title: 'Gold', slope: 117, rating: 67.9, par: 72 }, { _id: 'r', courseId: 'sterling', title: 'Red', slope: 112, rating: 65.1, par: 72 }];
const base = baseTee(tees, 'Gold', 'sterling');
ok(base && base.title === 'Gold', 'own tee Gold');
const per = tees.map(t => handicapOnTee(18.4, 12, 0, t, base));
ok(per.every(n => n.play <= n.ch && n.play <= n.comp), 'each tee: MGA Competition is the lower of Course and MGA Tournament on that tee ' + JSON.stringify(per.map(n => n.play)));
ok(handicapOnTee(18.4, 12, 0, base, base).play === 12, 'on his own tee he plays to his MGA Tournament 12 (Course 16 is higher)');
ok(handicapOnTee(18.4, 12, 2, base, base).play === 14, 'a board adjustment of +2 is added');
ok(handicapOnTee(null, null, 0, base, base).play === null, 'nothing on file: no number (screen shows –)');
ok(handicapOnTee(-2.1, -1, 0, base, base).play < 0, 'plus handicaps stay plus (shown with a + on screen)');
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
