// scripts/games-people.mjs against a stand-in site with made-up people. usage: node tests/local/games-people.mjs
import { runPeople } from '../../scripts/games-people.mjs';
import { keyOk } from '../../src/backend/gamesCore.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const DB = { Organizations: { 'sample-golfer': { _id: 'sample-golfer', type: 'individual golfer', settings: { notMGA: true } }, 'sample-ann': { _id: 'sample-ann', type: 'individual golfer', settings: { adminList: [{ name: 'Host', email: 'h@example.invalid' }, { name: 'Ann S', cell: '555-010-0100', email: 'ann@example.invalid', addedBy: 'Host' }] } }, club: { _id: 'club', type: 'MGA/LGA', settings: {} } }, BBSStore: {} };
let writes = 0; const req = async (m, url, b) => { const c = DB[b.dataCollectionId]; if (url.endsWith('/query')) { const r = c[b.query.filter._id.$eq]; return { dataItems: r ? [{ data: JSON.parse(JSON.stringify(r)) }] : [] }; } writes++; c[b.dataItem.id] = b.dataItem.data; return {}; };
const input = { group: 'sample-golfer', host: 'Sample Golfer', people: [{ name: 'Sample Ann', from: 'sample-ann' }, { name: 'Sample Bob' }] };
let r = await runPeople({ input, req, mode: 'dryrun' }); ok(!r.failed && writes === 0 && !/Ann|Bob|Golfer|555|@/.test(r.lines.join()), 'dry run writes nothing and prints no name, phone or email');
r = await runPeople({ input, req, mode: 'apply' }); const b = DB.BBSStore['bbsGames~sample-golfer'].data;
ok(b.people.length === 2 && b.people[0].phone === '555-010-0100' && b.people[0].email === 'ann@example.invalid' && b.people[1].phone === '' && keyOk(b.key) && DB.Organizations['sample-golfer'].settings.games === true && DB.Organizations['sample-golfer'].settings.notMGA === true, 'golfers on, contact copied from the golfer\'s own group, link made, page on, other settings kept');
const k = b.key; writes = 0; r = await runPeople({ input, req, mode: 'apply' }); ok(writes === 0 && DB.BBSStore['bbsGames~sample-golfer'].data.key === k, 'a second run changes nothing');
r = await runPeople({ input: { ...input, people: input.people.concat({ name: 'Sample Cal' }) }, req, mode: 'apply' }); ok(DB.BBSStore['bbsGames~sample-golfer'].data.people.length === 3 && DB.BBSStore['bbsGames~sample-golfer'].data.key === k, 'a new golfer is added, the link stays');
ok((await runPeople({ input: { ...input, group: 'club' }, req, mode: 'apply' })).failed && (await runPeople({ input: { ...input, group: 'nobody' }, req, mode: 'apply' })).failed && (await runPeople({ input: { ...input, people: [{ name: 'X', phone: '555-010-0100' }] }, req, mode: 'apply' })).failed, 'refused: another kind of client, a group not on the site, a phone in the input');
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
