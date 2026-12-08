// B120 piece 2 (Dec 8 2026): src/backend/rosterImport.js eventPeople + importPreview (what My Event Center's import preview shows).
// Made-up names only. usage: node tests/local/rimp-preview.mjs
import { eventPeople, importPreview, importActions, parseRoster, PREVIEW_MAX_ROWS } from '../../src/backend/rosterImport.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const entries = [
  { _id: 'e1', memberId: 'm1', playerName: 'Sample Alpha', status: 'entered', tournamentHandicap: 12 },
  { _id: 'e2', isGuest: true, guestName: 'Guest Bravo', guestEmail: 'BRAVO@example.invalid', guestPhone: '(555) 010-2000', status: 'entered', tournamentHandicap: 0, guestNoHandicap: true },
  { _id: 'e3', isGuest: true, guestName: 'Gone Charlie', status: 'cancelled' },
  { _id: 'e4', memberId: 'm2', status: 'entered', tournamentHandicap: '' },
  { _id: 'e5', memberId: 'm1', playerName: 'Sample Alpha', status: 'entered' },
];
const members = [{ _id: 'm1', firstName: 'Sample', lastName: 'Alpha', email: 'alpha@example.invalid', cell: '555-010-1000' }, { _id: 'm2', firstName: 'Mary Ann', lastName: 'Delta Jr.', email: '' }];
const ppl = eventPeople(entries, members);
ok(ppl.length === 3, 'cancelled entry and repeat entry left out (' + ppl.map(p => p.firstName + ' ' + p.lastName).join(', ') + ')');
const a = ppl.find(p => p._id === 'e1'), g = ppl.find(p => p._id === 'e2'), d = ppl.find(p => p._id === 'e4');
ok(a.email === 'alpha@example.invalid' && a.phone === '5550101000' && a.handicap === 12 && !a.guest, 'member entry takes the member row email and cell');
ok(g.email === 'bravo@example.invalid' && g.phone === '5550102000' && g.handicap === null && g.guest && g.lastName === 'Bravo', 'guest: own email / phone, plays gross = no handicap');
ok(d.firstName === 'Mary Ann' && d.lastName === 'Delta Jr.' && d.handicap === null, 'name from the member row when the entry has none');
const file = 'Name,Email,Phone,Handicap\nSample Alpha,alpha@example.invalid,5550101000,10\nGuest Bravo,,,\nNew Echo,echo@example.invalid,,8\nNew Echo,,,\nSampel Alpha,,,\nBad Row,not-an-email,,\n';
const add = importPreview(file, ppl, 'add');
ok(add.ok && add.mode === 'add' && add.rows === 5 && add.bad.length === 1, 'reads 5 people and lists the 1 bad row');
ok(add.counts.now === 3 && add.counts.add === 2 && add.counts.change === 1 && add.counts.same === 1 && add.counts.repeat === 1 && add.counts.after === 5, 'Add counts ' + JSON.stringify(add.counts));
ok(add.change[0].diffs.length === 1 && add.change[0].diffs[0].field === 'handicap' && add.change[0].diffs[0].to === 10, 'Sample Alpha: handicap 12 → 10 listed, nothing else');
ok(add.near.some(n => n.name === 'Sampel Alpha' && n.like === 'Sample Alpha' && n.where === 'group'), 'Did you mean Sampel / Sample against the event');
ok(add.add[0].name === 'New Echo' && add.add[0].hcp === 8 && add.add[0].hcpIs === 'handicap', 'new people carry handicap and kind');
const rep = importPreview(file, ppl, 'replace');
ok(rep.mode === 'replace' && rep.counts.off === 1 && rep.off[0].id === 'e4' && rep.counts.after === 4, 'Replace: Mary Ann Delta comes off, 4 after');
ok(importPreview('  ', ppl).ok === false && importPreview('x'.repeat(400001), ppl).ok === false, 'empty and too long are refused with a reason');
const big = 'Name\n' + Array.from({ length: PREVIEW_MAX_ROWS + 1 }, (_, i) => 'Sample Person' + i + ' Zed').join('\n');
ok(importPreview(big, []).ok === false, 'more than ' + PREVIEW_MAX_ROWS + ' people refused');
const L = 'abcdefghijklmnopqrstuvwxyz', nm = i => 'Golfer' + L[i % 12] + ' Sample' + L[Math.floor(i / 12)] + L[(i * 7) % 26] + 'ton'; // letters only: names are matched on letters
const f144 = 'Player,E-mail,Hdcp,Team\n' + Array.from({ length: 144 }, (_, i) => nm(i) + ',g' + i + '@example.invalid,' + (i % 30) + ',' + (1 + (i >> 2))).join('\n');
const p144 = importPreview(f144, ppl, 'add');
ok(p144.ok && p144.counts.add === 144 && p144.counts.after === 147 && !p144.bad.length, '144-player file: 144 new, 147 after');
ok(importPreview(file, ppl, 'nonsense').mode === 'add', 'unknown mode = add');
// ---- piece 3: importActions (what Apply writes) ----
const gm = [{ _id: 'm1', firstName: 'Sample', lastName: 'Alpha', email: 'alpha@example.invalid' }, { _id: 'm7', firstName: 'Golf', lastName: 'Foxtrot', email: 'fox@example.invalid' }, { _id: 'm2', firstName: 'Mary Ann', lastName: 'Delta Jr.', email: '' }];
const f2 = 'Name,Email,Phone,Handicap\nSample Alpha,alpha@example.invalid,,10\nGuest Bravo,bravo2@example.invalid,5550109999,14\nG Foxtrot,fox@example.invalid,,\nNew Echo,echo@example.invalid,5550103000,8\nNew Hotel,,,40\nNew India,,,9.4\n';
const rws = parseRoster(f2).rows;
const ad = importActions(rws, ppl, 'add', gm);
ok(ad.insert.length === 4 && ad.counts.members === 1 && ad.counts.guests === 3, 'Add: 1 member of the group (matched by email), 3 guests');
const fx = ad.insert.find(i => i.kind === 'member');
ok(fx.memberId === 'm7' && fx.name === 'Golf Foxtrot', 'member joins under his own member row and name');
const ec = ad.insert.find(i => i.name === 'New Echo');
ok(ec.kind === 'guest' && ec.hcp === 8 && ec.phone === '(555) 010-3000' && ec.email === 'echo@example.invalid', 'guest: handicap, phone written the Guests card way, email');
ok(ad.insert.find(i => i.name === 'New Hotel').hcp === null && ad.insert.find(i => i.name === 'New India').hcp === null && ad.noHcp.map(n => n.name).join() === 'New Hotel,New India', 'handicap 40 and 9.4 (not a whole number 0-36, the Guests card rule) not used: play gross, listed, never rounded');
ok(ad.update.length === 1 && ad.update[0].id === 'e2' && ad.update[0].set.email === 'bravo2@example.invalid' && ad.update[0].set.phone === '(555) 010-9999' && ad.update[0].set.hcp === 14, 'guest Bravo: new email, phone, handicap');
ok(ad.memberChanges.length === 1 && ad.memberChanges[0].name === 'Sample Alpha', 'member Alpha: different handicap only listed, never written');
const rp = importActions(rws, ppl, 'replace', gm);
ok(rp.cancel.length === 0 && rp.memberOff.length === 1 && /Delta/.test(rp.memberOff[0].name), 'Replace: a member not on the list is listed, not taken off');
const rp2 = importActions(parseRoster('Name\nSample Alpha\n').rows, ppl, 'replace', gm);
ok(rp2.cancel.length === 1 && rp2.cancel[0].id === 'e2' && rp2.memberOff.length === 1, 'Replace: the guest not on the list is taken off');
const pv2 = importPreview(f2, ppl, 'add', gm);
ok(pv2.apply && pv2.apply.counts.members === 1 && pv2.apply.counts.guests === 3 && importPreview(f2, ppl, 'add').apply === undefined, 'preview carries the Apply counts when the group is given');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
