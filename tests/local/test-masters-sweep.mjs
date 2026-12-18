// Test 2027 MGA Masters sweep (Kevin, Dec 18 2026): checks that run without the site.
// usage: node tests/local/test-masters-sweep.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
// messages.js imports Wix paths (backend/...): load a copy pointed at the files, as email-identity.mjs does.
fs.writeFileSync('/tmp/tms-messages.mjs', fs.readFileSync(path.join(here, '../../src/backend/messages.js'), 'utf8').replace(/from 'backend\/(\w+)'/g, (m, f) => "from '" + path.join(here, '../../src/backend/' + f + '.js') + "'"));
const { chargeListMessage } = await import('/tmp/tms-messages.mjs');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ev = { title: 'Sample Two-Day', startDate: new Date('2027-04-10T12:00:00Z') };
const ents = [{ playerName: 'Sample, A', status: 'entered', skins: true }, { playerName: 'Sample, B', status: 'entered', skins: false }];
const two = chargeListMessage(ev, ents, { skinsBuyIn: 20, skinsGames: 1, skinsDays: 2 });
ok(two.total === 40 && /\$40 skins \(2 days\)/.test(two.text), 'two-day skins bill $40 (2 days) ' + two.total);
const one = chargeListMessage(ev, ents, { skinsBuyIn: 20, skinsGames: 1 });
ok(one.total === 20 && /\$20 skins\n|\$20 skins$/m.test(one.text) && !/days\)/.test(one.text), 'one-day skins still bill $20 ' + one.total);
const read = f => fs.readFileSync(path.join(here, '../../src', f), 'utf8');
const mga = read('backend/mga.web.js'), board = read('backend/board.web.js');
ok(/_isBoardTest\(ev\) && !cards\.some\(c => c\.startHole \|\| c\.teeTime\)\) continue/.test(mga), 'tee times: a board test shows no draft groups before pairings are made');
ok(/evStart = \(\(\) =>/.test(mga), 'tee times: the start time reads 9:00 AM, not 0900');
ok(/_isBoardTest\(ev\) && !_isBoardRow\(_wpMe\)/.test(mga) && /_isBoardTest\(ev\) && !_isBoardRow\(_erMe\)/.test(mga), "members can't open a board test's field or results");
ok(/filter\(x => !_isTestSeason\(x\) \|\| _bd\)/.test(mga), 'board members get the board test season in Results and POY');
ok(/if \(day === 1\) e\.holeScores = holes;/.test(board) && /holes, day \}\)/.test(board), 'board Skins card saves day 2 on its own (no write over day 1)');
ok(/'DAY ' \+ \(f\.day \|\| 1\)/.test(board), 'skins results message names the day');
ok(/order\.test === true \|\| _fbOrderIsTest/.test(board) && /testEvents: \(await ALL/.test(board), 'food order: board test order box while a board test runs');
const mem = JSON.parse(read('public/membersApp.js').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
ok(/var h=app\.querySelector\('h2'\);if\(html&&h&&\/\^Welcome\/\.test/.test(mem), "home tee card goes in only while Home is showing (no 'Your group' table on Who's playing after a refresh)");
ok(/signUp\|cancelSignup\|setMySkins\|changeMyTee\|setMySub/.test(mem), 'home tee card refreshes after a sign-up or cancel');
ok(/const seasonLbl = y => Number\(y\) >= 9000 \? 'Board test'/.test(mem), 'Results and POY call the test season "Board test"');
const bd = JSON.parse(read('public/mgaBoardApp.js').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
ok(/Day \$\{i \+ 1\} cards/.test(bd) && /day: S\.skN > 1 \? S\.skDay : 1/.test(bd), 'board Skins screen: Day 1 / Day 2 cards');
ok(/id="f2Test"/.test(bd), 'food order: Board test order box on the form');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
