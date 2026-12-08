// B120 piece 1 (Dec 8 2026): src/backend/rosterImport.js — roster import for any event (pure). Made-up names only.
// usage: node tests/local/roster-import.mjs
import { parseRoster, nearDuplicates, importPlan, headerField } from '../../src/backend/rosterImport.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

const FIRST = ['Alan', 'Brett', 'Carl', 'Dale', 'Earl', 'Frank', 'Glen', 'Hank', 'Ivan', 'Jack', 'Kirk', 'Lyle'];
const LAST = ['Abbot', 'Barlow', 'Cotter', 'Dunmore', 'Ellery', 'Fenwick', 'Garrow', 'Hollis', 'Ingram', 'Jessup', 'Kendrick', 'Lowry'];
const people = []; // 144 made-up players
for (let i = 0; i < 144; i++) { const f = FIRST[i % 12], l = LAST[Math.floor(i / 12)];
  people.push({ first: f, last: l, email: (f + '.' + l + i).toLowerCase() + '@example.com', phone: '(555) ' + String(100 + i) + '-' + String(1000 + i), hcp: i % 30, team: String(Math.floor(i / 4) + 1) }); }

// 1. Any column order, CSV with quotes, 144 players
const csv = ['"Team #",Cell Phone,Handicap,E-mail Address,Name'].concat(people.map(p => [p.team, p.phone, p.hcp, p.email, '"' + p.last + ', ' + p.first + '"'].join(','))).join('\n');
const a = parseRoster(csv);
ok(a.header && a.rows.length === 144 && a.bad.length === 0, '144-player CSV: header read, 144 rows, no bad rows');
ok(a.columns.map(c => c.field + ':' + c.how).join(' ') === 'team:found phone:found hcp:found email:found name:found', 'columns found in any order: ' + a.columns.map(c => c.field + ':' + c.how).join(' '));
ok(a.missing.length === 0, 'nothing missing');
ok(a.rows[5].last === 'Abbot' && a.rows[5].first === 'Frank' && a.rows[5].phone.length === 10 && a.rows[5].email === 'frank.abbot5@example.com' && a.rows[5].hcp === 5 && a.rows[5].team === '2', 'row 6 read: name split, phone 10 digits, email, handicap, team');

// 2. Guessed headers, tab file, partner column
const tsv = ['Golfer First\tGolfer Last\tMobile #\tHdcp Index\tPartner'].concat(people.slice(0, 4).map(p => [p.first, p.last, p.phone, (p.hcp + 0.4).toFixed(1), 'Someone Else'].join('\t'))).join('\n');
const b = parseRoster(tsv);
ok(b.columns.map(c => c.field + ':' + c.how).join(' ') === 'first:guessed last:guessed phone:guessed index:guessed partner:found', 'guessed headers: ' + b.columns.map(c => c.field + ':' + c.how).join(' '));
ok(b.missing.join() === 'email' && b.rows.length === 4 && b.rows[1].index === 1.4 && b.rows[0].partner === 'Someone Else', 'missing email listed; index and partner read');

// 3. No header row: guessed from content
const nh = people.slice(0, 6).map(p => [p.first + ' ' + p.last, p.email, p.phone, p.hcp].join(',')).join('\n');
const c = parseRoster(nh);
ok(!c.header && c.columns.map(x => x.field).join() === 'name,email,phone,hcp' && c.columns.every(x => x.how === 'guessed') && c.rows.length === 6, 'no header: columns guessed from what is in them');

// 4. Bad rows listed, not dropped
const withBad = ['Name,Email,Phone,Handicap', 'Abbot, Alan,alan@example.com,5550100100,12', 'Barlow Brett,not-an-email,5550100101,9', 'Cotter Carl,carl@example.com,12345,7', 'Dunmore Dale,dale@example.com,5550100103,abc', ',x@example.com,5550100104,3', 'Earl Ellery,earl@example.com,,+2', 'Totals,,,'].join('\n');
const d = parseRoster(withBad);
ok(d.rows.length === 2 && d.bad.length === 4, 'bad rows listed (' + d.bad.length + '), good rows kept (' + d.rows.length + '), totals line skipped');
ok(/email/.test(d.bad[0].why) && /phone/.test(d.bad[1].why) && /handicap/.test(d.bad[2].why) && /no name/.test(d.bad[3].why) && d.bad[0].line === 3, 'each bad row says why, with its line');
ok(d.rows[0].last === 'Abbot' && d.rows[0].first === 'Alan' && d.rows.find(r => r.last === 'Ellery').hcp === -2, '"Last, First" without quotes joined back; plus handicap +2 = -2');

// 5. Did you mean
const group = [{ _id: 'm1', firstName: 'Robert', lastName: 'Fenwick' }, { _id: 'm2', firstName: 'Glen', lastName: 'Garrow' }];
const rows = [{ line: 2, first: 'Rob', last: 'Fenwick' }, { line: 3, first: 'Glenn', last: 'Garrow' }, { line: 4, first: 'Hank', last: 'Hollis' }, { line: 5, first: 'Hank', last: 'Holis' }, { line: 6, first: 'Glen', last: 'Garrow' }, { line: 7, first: 'Ivan', last: 'Ingram' }];
const nd = nearDuplicates(rows, group);
ok(nd.length === 3 && nd[0].likeId === 'm1' && nd[0].where === 'group' && nd[1].like === 'Glen Garrow' && nd[2].where === 'file' && nd[2].like === 'Hank Hollis', 'Did you mean: Rob/Robert, Glenn/Glen against the group, Holis/Hollis in the file; exact match and unrelated names not listed');

// 6. Plan: add or replace, counts first, changes listed, nothing applied
const existing = [{ _id: 'e1', firstName: 'Alan', lastName: 'Abbot', email: 'alan.abbot0@example.com', phone: '(555) 100-1000', handicap: 0 },
  { _id: 'e2', firstName: 'Brett', lastName: 'Abbot', email: 'old@example.com', phone: '', handicap: 4 },
  { _id: 'e3', firstName: 'Zed', lastName: 'Notinfile', email: 'zed@example.com', handicap: 10 }];
const rs = a.rows.concat([a.rows[0]]);
const pa = importPlan(rs, existing, 'add');
ok(pa.counts.add === 142 && pa.counts.same + pa.counts.change === 2 && pa.counts.repeat === 1 && pa.counts.off === 0 && pa.counts.after === 145, 'add: 142 new, 2 already in, 1 repeat, nobody off, 145 after (' + JSON.stringify(pa.counts) + ')');
const ch = pa.change.find(x => x.id === 'e2');
ok(ch && ch.diffs.some(x => x.field === 'email' && x.to === 'brett.abbot1@example.com') && ch.diffs.some(x => x.field === 'handicap' && x.from === 4 && x.to === 1), 'add: changes for someone already in are listed (email, handicap)');
const pr = importPlan(rs, existing, 'replace');
ok(pr.counts.off === 1 && pr.off[0].id === 'e3' && pr.counts.after === 144, 'replace: the one not in the file is listed as coming off; 144 after');
ok(JSON.stringify(existing[1]) === JSON.stringify({ _id: 'e2', firstName: 'Brett', lastName: 'Abbot', email: 'old@example.com', phone: '', handicap: 4 }), 'nothing changed on the group rows');

// 7. headerField spot checks
ok(headerField('Handicap Index').field === 'index' && headerField('Partner Name').field === 'partner' && headerField('Team Name').field === 'team' && headerField('Notes') === null, 'header words: Handicap Index = index, Partner Name = partner, Team Name = team, Notes unused');
ok(parseRoster('').rows.length === 0 && parseRoster('').missing.length === 5, 'empty file: no rows, all five listed as missing');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
