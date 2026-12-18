// SA-8 (Kevin, Dec 18 2026): src/backend/checkInRead.js reads the ticks off a photo of the printed check-in sheet.
// Checks the prompt numbers rows as printed and the parser keeps only real rows, never guesses. Made-up names only.
// usage: node tests/local/check-in-read.mjs
import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const R = await import(pathToFileURL(path.join(here, '../../src/backend/checkInRead.js')).href);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const P = ['Able, A', 'Baker, B', 'Cole, C', 'Dunn, D'].map((n, i) => ({ entryId: 'e' + i, name: n }));
const pr = R.ciReadPrompt(P);
ok(/1\. Able, A\n2\. Baker, B\n3\. Cole, C\n4\. Dunn, D/.test(pr), 'prompt lists the rows numbered as printed');
ok(/Paid HIO, Paid skins, Played/.test(pr) && /leave it out rather than guess/.test(pr), 'prompt names the three tick boxes and says not to guess');
const r = R.ciReadParse('Here you go:\n{"rows":[{"row":1,"hio":true,"skins":true,"played":true,"note":""},{"row":3,"hio":false,"skins":"yes","played":true,"note":"paid back pay"},{"row":3,"hio":true,"skins":true,"played":true},{"row":9,"hio":true}]}', P);
ok(r && r.rows.length === 2, 'two real rows kept (duplicate and out-of-range rows dropped)');
ok(r.rows[0].entryId === 'e0' && r.rows[0].hio && r.rows[0].skins && r.rows[0].played, 'row 1 ticks read');
ok(r.rows[1].entryId === 'e2' && r.rows[1].skins === false && r.rows[1].note === 'paid back pay', 'only true counts as ticked; note kept');
ok(JSON.stringify(r.unread) === JSON.stringify(['Baker, B', 'Dunn, D']), 'unread rows listed for ticking by hand');
ok(R.ciReadParse('not json', P) === null && R.ciReadParse('{"x":1}', P) === null, 'a reply with no rows gives nothing');
ok(R.ciReadParse('{"rows":[{"row":2,"note":"' + 'x'.repeat(300) + '"}]}', P).rows[0].note.length === 120, 'note cut to 120 characters');
// The sheet may be older than the field: names decide the row.
const n = R.ciReadParse('{"rows":[{"row":1,"name":"Baker, B","hio":true},{"row":2,"name":"Zane, Z","played":true},{"row":3,"name":"Cole, Chris","skins":true},{"row":4,"hio":true}]}', P);
ok(n.rows.length === 3 && n.rows[0].entryId === 'e1' && n.rows[0].hio, 'printed name wins over row number (Baker read on row 1)');
ok(!n.rows.some(x => x.name === 'Baker, B' && x.played), 'a name not in the field (Zane) is not put on another player');
ok(n.rows[1].entryId === 'e2' && n.rows[1].skins, 'same last name on that row still matches (Cole, Chris on Cole, C)');
ok(n.rows[2].entryId === 'e3' && n.rows[2].hio, 'no name read: row number used');
ok(R.ciReadPrompt(P).includes('"name"'), 'prompt asks for the printed name');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
