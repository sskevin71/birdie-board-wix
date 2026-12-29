// The 2027 rules files (data/sterling/rules-2027-*.json) and the data sync's `rules` step. Made-up live rows, no network.
// usage: node tests/local/rules-2027.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { ruleFields, RULE_FIELDS, run } from '../../scripts/data-sync.mjs';
import { sheetText, LOCAL_RULES } from '../../src/backend/tournamentSheet.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const now = new Date('2026-12-30T12:00:00Z'), until = '2027-03-01T06:00:00Z';
let f = ruleFields({ fieldLimit: 124, details: { skins: 'none' } }, { fieldLimit: { was: 124, is: 72 }, 'details.skins': { was: 'none', is: 'gross' } }, until, now);
ok(JSON.stringify(f.out) === '{"fieldLimit":72,"details.skins":"gross"}', 'writes the rules that still have the value compared');
f = ruleFields({ fieldLimit: 100 }, { fieldLimit: { was: 124, is: 72 } }, until, now); ok(!Object.keys(f.out).length && /changed on the site/.test(f.notes[0]), 'a rule the board changed since is left alone');
f = ruleFields({ fieldLimit: 72 }, { fieldLimit: { was: 124, is: 72 } }, until, now); ok(!Object.keys(f.out).length && !f.notes.length, 'already right: nothing to do');
f = ruleFields({ deadline: { $date: '2027-01-08T00:00:00Z' } }, { deadline: { was: { $date: '2027-01-08T00:00:00.000Z' }, is: { $date: '2027-01-07T00:00:00.000Z' } } }, until, now); ok(f.out.deadline && f.out.deadline.$date.startsWith('2027-01-07'), 'dates compare as times and stay dates');
ok(!Object.keys(ruleFields({ fieldLimit: 124 }, { fieldLimit: { was: 124, is: 72 } }, until, new Date('2027-03-02')).out).length && !Object.keys(ruleFields({ fieldLimit: 124 }, { fieldLimit: { was: 124, is: 72 } }, null, now).out).length, 'nothing after until, and nothing without one');
ok(/cannot/.test(ruleFields({}, { status: { was: null, is: 'open' }, organizationId: { was: null, is: 'x' } }, until, now).notes.join()) && !['status', 'onlineSignup', 'countsForPOY', 'organizationId', 'title', 'startDate'].some(k => RULE_FIELDS.has(k)), 'never the status, sign-up switch, points, title or dates of play');
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data/sterling'), files = fs.readdirSync(dir).filter(x => /^rules-2027-/.test(x));
ok(files.length === 16, 'one file for each of the 16 events: ' + files.length);
const keys = new Set(LOCAL_RULES.map(r => r.key)), ids = new Set();
for (const n of files) { const j = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); ids.add(j.eventId);
  const live = { details: {} }; for (const [k, v] of Object.entries(j.rules)) { const p = k.split('.'); if (p[1]) live.details[p[1]] = v.was; else live[k] = v.was; }
  const r = ruleFields(live, j.rules, j.until, now); ok(Object.keys(r.out).length === Object.keys(j.rules).length && !r.notes.length, n + ': ' + Object.keys(j.rules).length + ' rules, all settable');
  const lr = j.rules['details.localRules']; if (lr) ok(Object.keys(lr.is).every(k => keys.has(k)) && lr.is.embeddedBall && !lr.is.liftCleanPlace, n + ': the old rules card (embedded ball, no lift clean and place)'); }
ok(ids.size === 16, 'no event twice');
// the sheet the members read
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r27-')); fs.mkdirSync(path.join(tmp, 'sterling')); fs.copyFileSync(path.join(dir, 'rules-2027-pinehurst.json'), path.join(tmp, 'sterling/rules-2027-pinehurst.json'));
const pj = JSON.parse(fs.readFileSync(path.join(dir, 'rules-2027-pinehurst.json'), 'utf8')), live = { _id: pj.eventId, title: '2-Man Modified Pinehurst', format: '2-man Modified Pinehurst', teamSize: 2, details: { flighted: true } }, sent = [];
for (const [k, v] of Object.entries(pj.rules)) { const p = k.split('.'); if (p[1]) live.details[p[1]] = v.was; else live[k] = v.was; }
const req = async (m, u, b) => { if (m === 'GET') return { dataItem: { data: live } }; sent.push(b); return {}; };
let o = await run({ dir: tmp, req, now }); ok(o.failed === 0 && sent.length === 1 && sent[0].patch.fieldModifications.some(x => x.fieldPath === 'details.localRules'), 'the publish writes them, each as its own field');
ok(!/72|Wednesday|bunker/.test(o.lines.join()), 'the log names fields, never values');
o = await run({ dir: tmp, req, now, switchesOnly: true }); ok(sent.length === 1, 'the hourly sign-up run never touches rules');
for (const m of sent[0].patch.fieldModifications) { const p = m.fieldPath.split('.'), v = m.setFieldOptions.value, x = v && v.$date ? v.$date : v; if (p[1]) live.details[p[1]] = x; else live[p[0]] = x; }
const t = sheetText(live); ok(/72 teams \(144 players\)/.test(t) && /Wednesday, January 6 at 6:00 PM/.test(t) && /MGA Tee Markers \(composite tees\)/.test(t) && /Embedded ball rule is in effect through the green/.test(t) && /MGA bunker rule/.test(t) && !/Lift, clean/.test(t) && /Golf Professional Staff/.test(t) && !/% of the team/.test(t), 'the Pinehurst sheet reads like the old site\'s page');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
