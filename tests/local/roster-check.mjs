// Checks src/backend/rosterCheck.js (P4 item 19): the MGA roster against the club's member list. Sample names only.
// usage: node tests/local/roster-check.mjs
import { rosterCheck } from '../../src/backend/rosterCheck.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
// the same rules as src/backend/clubList.js
const lastKey = l => String(l || '').split(',')[0].toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/\s+(jr|sr|ii|iii|iv)$/, '').replace(/ /g, '');
const firstKey = f => String(f || '').toLowerCase().replace(/[^a-z]/g, '');
const sameName = (al, af, bl, bf) => { al = lastKey(al); bl = lastKey(bl); if (!al || al !== bl) return false; const a = firstKey(af), b = firstKey(bf); if (!a || !b) return false; if (a === b || a.startsWith(b) || b.startsWith(a)) return true; if (a.length >= 3 && b.length >= 3 && a.slice(0, 3) === b.slice(0, 3)) return true; return (a.length <= 2 || b.length <= 2) && a[0] === b[0]; };
const typeEligible = t => !['junior', 'golf waitlist', 'waitlist', 'par prepaid golf', 'prepaid golf', 'prepaid'].includes(String(t || '').trim().toLowerCase());
const roster = [
  { _id: 'a', firstName: 'Sam', lastName: 'Sample', email: 'sam@x.invalid', ghin: '111' },
  { _id: 'b', firstName: 'Jeff', lastName: 'Tester', email: '', ghin: '222' },
  { _id: 'c', firstName: 'Bob', lastName: 'Example', email: 'bob@x.invalid', ghin: '' },
  { _id: 'd', firstName: 'Ned', lastName: 'Nobody', email: '', ghin: '444' },
  { _id: 'e', firstName: 'Will', lastName: 'Waiting', email: '', ghin: '555' },
  { _id: 'f', firstName: 'Ina', lastName: 'Active', active: false },
];
const club = [
  { firstName: 'Sam', lastName: 'Sample', clubEmail: 'sam@x.invalid', memberType: 'Golf', memberStatus: 'Active' },
  { firstName: 'Jeffrey', lastName: 'Tester', memberType: 'Golf', memberStatus: 'Inactive' },
  { firstName: 'Robert', lastName: 'Exampel', clubEmail: 'bob@x.invalid', memberType: 'Golf', memberStatus: 'Active' },
  { firstName: 'Will', lastName: 'Waiting', memberType: 'Golf Waitlist', memberStatus: 'Active' },
  { firstName: 'Old', lastName: 'Row', active: false },
];
const r = rosterCheck(roster, club, { sameName, lastKey, typeEligible });
ok(r.members === 5 && r.clubRows === 4, 'counts: 5 active MGA members, 4 club rows on the list');
ok(r.notOnList.map(x => x.name).join() === 'Ned Nobody', 'not on the club list: Ned Nobody');
ok(r.nameDiffers.map(x => x.name + '=' + x.clubName + '/' + x.how).join() === 'Bob Example=Robert Exampel/same email,Jeff Tester=Jeffrey Tester/close name', 'names that differ: by email, and a short first name ' + JSON.stringify(r.nameDiffers));
ok(r.cannotJoin.map(x => x.name + ':' + x.clubType).join() === 'Will Waiting:Golf Waitlist', 'club type that cannot join');
ok(r.notActive.map(x => x.name + ':' + x.clubStatus).join() === 'Jeff Tester:Inactive', 'club status not active');
ok(r.noGhin.map(x => x.name).join() === 'Bob Example', 'no GHIN number on his row');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
