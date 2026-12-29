// scripts/score-fix.mjs, src/backend/hcpRecalc.js and the never-counts rule (Kevin, Dec 29 2026). Made-up players only.
// usage: node tests/local/hcp-score-fix.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
import { planFixes, runFixes } from '../../scripts/score-fix.mjs';
import { backend, planRecalc } from '../../scripts/hcp-recalc.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const members = [
  { _id: 'a1', lastName: 'Sample, II', firstName: 'Al', active: true }, { _id: 'a0', lastName: 'Sample', firstName: 'Al', active: false, chosenTee: 'Gold' },
  { _id: 'b1', lastName: 'Tester', firstName: 'Bo', active: true, chosenTee: 'White' },
];
const E = 'ev'; const scores = [
  { _id: 's1', eventId: E, day: 1, memberId: 'b1', gross: 80, adjustedGross: 72 }, { _id: 's2', eventId: E, day: 2, memberId: 'b1', gross: 72, adjustedGross: 78 },
  { _id: 's3', eventId: 'ev2', day: 1, memberId: 'a0', gross: 90 },
];
const json = { until: '2030-01-01T00:00:00Z', scoreFixes: { scores: [{ name: 'Tester, Bo', eventId: E, day: 1, from: 72, to: 78 }, { name: 'Tester, Bo', eventId: E, day: 2, from: 78, to: 72 }],
  moves: [{ name: 'Sample, II, Al', eventId: 'ev2', day: 1 }], tees: [{ name: 'Sample, II, Al', tee: 'Gold' }, { name: 'Tester, Bo', tee: 'Gold' }] } };
const p = planFixes(json, { members, scores });
ok(p.counts.scores === 2 && p.counts.moves === 1 && p.counts.tees === 1 && p.counts.alreadyDone === 1, 'two scores, one round moved to the active row, a blank tee filled, a tee already set left alone ' + JSON.stringify(p.counts));
for (const o of p.ops) Object.assign((o.coll === 'Scores' ? scores : members).find(x => x._id === o.id), o.set);
ok(planFixes(json, { members, scores }).ops.length === 0, 'a second run does nothing');
const q = (s) => planFixes({ scoreFixes: { scores: [s] } }, { members, scores }).counts;
ok(q({ name: 'Tester, Bo', eventId: E, day: 1, from: 70, to: 75 }).refused === 1, 'a score someone has changed since is left alone');
ok(q({ name: 'Tester, Bo', eventId: E, day: 1, from: 78, to: 81 }).refused === 1, 'a handicap score above the gross is refused');
ok(q({ name: 'Nobody, X', eventId: E, day: 1, from: 78, to: 77 }).notFound === 1, 'a name that is not one active member is left alone');
const calls = []; const req = async (m, u, b) => { calls.push(m); return m === 'POST' ? { dataItems: [] } : {}; };
const late = await runFixes({ json: { ...json, until: '2026-01-01T00:00:00Z' }, req, now: new Date('2026-12-30T00:00:00Z'), tag: 'x' });
ok(late.done === 0 && !calls.length, 'after until: nothing read or written');

const F = await backend();
const ev = (id, title, d) => ({ _id: id, title, startDate: { $date: d + 'T12:00:00Z' }, format: 'Individual stroke play' });
const events = [ev('1', 'Rust Buster', '2026-02-14'), ev('2', 'Sterling MGA Ryder Cup', '2026-08-08'), ev('3', 'Practice: Client Setup (Individual Stroke Play)', '2026-09-01'), ev('4', 'MGA Match Play Championship', '2026-10-01')];
const live = { events, scores: [{ memberId: 'b1', eventId: '1', day: 1, gross: 80 }, { memberId: 'b1', eventId: '2', day: 1, gross: 60 }, { memberId: 'b1', eventId: '3', day: 1, gross: 61 }, { memberId: 'b1', eventId: '4', day: 1, gross: 62 }],
  hcps: [{ _id: 'h', memberId: 'b1', competitionHandicap: null, competitionScoresUsed: [] }], courses: [], tees: [], bmEntries: [] };
ok(planRecalc(live, new Date('2026-12-30T12:00:00Z'), F)[0].now === 8, 'Ryder Cup, match play and practice rounds never count: 80 stands alone, 8');
ok(planRecalc({ ...live, hcps: [{ _id: 'h', memberId: 'b1', competitionHandicap: 8, competitionScoresUsed: [80] }] }, new Date('2027-02-15T12:00:00Z'), F)[0].now === null, 'the day a round passes 12 months it drops off');

// the backend's daily recalculation gives the same numbers as the repo's
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbs-hr-'));
fs.writeFileSync(dir + '/wd.mjs', 'export default {}');
for (const f of ['handicaps', 'birdieMania', 'hcpRecalc']) fs.writeFileSync(path.join(dir, f + '.mjs'), fs.readFileSync(path.join(ROOT, 'src/backend', f + '.js'), 'utf8').replace(/from 'backend\/(\w+)'/g, (m, x) => "from './" + x + ".mjs'").replace("from 'wix-data'", "from './wd.mjs'"));
const N = await import(pathToFileURL(path.join(dir, 'hcpRecalc.mjs')).href);
const d2 = { ...live, events: events.map(e => ({ ...e, startDate: new Date(e.startDate.$date) })) };
const r = N.planHandicaps(d2, new Date('2026-12-30T12:00:00Z'))[0];
ok(r.handicap === 8 && r.was === null && !r.same, 'daily job: same number, marked as changed');
const row = N.applyLine(r, new Date()); ok(row.competitionHandicap === 8 && row.competitionScoresUsed[0] === 80 && row.competitionRule === N.RULE, 'the row gets the number, the scores used and the rule');
const sync = fs.readFileSync(path.join(ROOT, 'src/backend/handicapSync.js'), 'utf8');
ok(sync.indexOf("dailyRecalc('sterling-mga', now)") < sync.indexOf('const d = await load(now)') && /kind === 'daily' && !ghins/.test(sync), 'the daily job recalculates before the sign-ups are refreshed');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
