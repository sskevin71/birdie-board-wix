// LT-003 (Dec 7 2026): a Le Triomphe data file against the live row (saved from the Wix connector's query, data.dataItems[0].data or the row itself).
// usage: node tests/local/lt-data.mjs data/le-triomphe/cfb-2027.json <row.json>
import fs from 'fs';
const [, , file, live] = process.argv;
const f = JSON.parse(fs.readFileSync(file, 'utf8'));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const txt = JSON.stringify(f);
ok(!/@|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b|ghin\s*#?\s*\d/i.test(txt), 'no emails, phone numbers or GHIN numbers in the file');
ok(f.row && f.row._id === f.eventId && f.row.organizationId === f.organizationId, 'row id and organization match the file');
ok(Array.isArray(f.toConfirm) && f.toConfirm.every(x => f.row.description.includes(x)), 'every to-confirm item is in the description');
if (live) {
  let r = JSON.parse(fs.readFileSync(live, 'utf8')); if (r.dataItems) r = r.dataItems[0].data;
  Object.keys(f.row).forEach(k => ok(JSON.stringify(f.row[k]) === JSON.stringify(r[k]), k + ': ' + (JSON.stringify(f.row[k]) === JSON.stringify(r[k]) ? 'same' : 'differs (site ' + JSON.stringify(r[k]) + ')')));
  Object.keys(r).filter(k => !k.startsWith('_') && !(k in f.row)).forEach(k => console.log('note only on the site: ' + k));
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
