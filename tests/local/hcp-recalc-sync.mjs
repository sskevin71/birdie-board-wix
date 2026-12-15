// scripts/hcp-recalc.mjs (Kevin, Dec 15 2026 "Run it"): the /board handicap recalculation from the repo, with the live REST shapes
// ($date dates) for Kurt Lilley's and Chapie Chapman's real rounds. usage: node tests/local/hcp-recalc-sync.mjs
import { backend, planRecalc, runRecalc } from '../../scripts/hcp-recalc.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const F = await backend();
const dt = (s) => ({ $date: s + 'T17:00:00Z' });
const events = [
  { _id: '2026-turkey-trot', title: 'Turkey Trot', startDate: dt('2026-11-14'), format: 'Individual Stroke Play' },
  { _id: '2026-fall-classic', title: 'Fall Classic', startDate: dt('2026-09-26'), format: 'Individual stroke play' },
  { _id: '2026-birdie-mania', title: 'Birdie Mania', startDate: dt('2026-05-09'), format: 'Individual stroke play' },
  { _id: '2026-senior', title: 'Senior Club Championship', startDate: dt('2026-05-02'), format: 'Individual stroke play' },
  { _id: '2026-masters', title: 'MGA Masters', startDate: dt('2026-04-11'), format: 'Individual stroke play (2 days)' },
  { _id: '2026-st-patrick', title: "St. Patrick's", startDate: dt('2026-03-14'), format: 'Individual stroke play' },
  { _id: '2026-rust-buster', title: 'Rust Buster', startDate: dt('2026-02-14'), format: 'Individual stroke play' },
  { _id: '2026-red-white-blue', title: 'RWB', startDate: dt('2026-07-11'), format: '2-man shamble' },
];
const K = 'm-7285853', C = 'm-4100551';
const scores = [
  { memberId: C, eventId: '2026-turkey-trot', day: 1, gross: 71, net: 75, handicapUsed: -4 },
  { memberId: C, eventId: '2026-fall-classic', day: 1, gross: 68, adjustedGross: 68 },
  { memberId: C, eventId: '2026-birdie-mania', day: 1, gross: 70, net: 71, handicapUsed: -1 },
  { memberId: C, eventId: '2026-senior', day: 1, adjustedGross: 68 }, { memberId: C, eventId: '2026-senior', day: 2, adjustedGross: 74 },
  { memberId: C, eventId: '2026-masters', day: 1, adjustedGross: 67 }, { memberId: C, eventId: '2026-masters', day: 2, adjustedGross: 70 },
  { memberId: C, eventId: '2026-rust-buster', day: 1, adjustedGross: 70 },
  { memberId: C, eventId: '2026-red-white-blue', day: 1, gross: 62, teamId: 't1' },
  { memberId: K, eventId: '2026-senior', day: 1, adjustedGross: 76 }, { memberId: K, eventId: '2026-senior', day: 2, adjustedGross: 72 },
  { memberId: K, eventId: '2026-masters', day: 1, adjustedGross: 71 }, { memberId: K, eventId: '2026-masters', day: 2, adjustedGross: 76 },
  { memberId: K, eventId: '2026-st-patrick', day: 1, adjustedGross: 70 }, { memberId: K, eventId: '2026-rust-buster', day: 1, adjustedGross: 78 },
];
const hcps = [
  { _id: 'hk', memberId: K, index: 0.2, asOf: dt('2026-12-07'), competitionHandicap: -1, competitionScoresUsed: [72, 76, 76, 71, 70] },
  { _id: 'hc', memberId: C, index: 0.5, asOf: dt('2026-12-07'), competitionHandicap: -4, competitionScoresUsed: [68, 74, 68, 70, 67] },
];
const live = { scores, events, hcps, courses: [], tees: [], bmEntries: [] };
const plan = planRecalc(live, new Date('2026-12-15T18:00:00Z'), F);
const k = plan.find(p => p.id === 'hk'), c = plan.find(p => p.id === 'hc');
ok(k && k.now === -2 && k.was === -1, 'Kurt: +1 on file becomes +2 ' + JSON.stringify(k && k.set));
ok(k && k.set.workbookCompetitionHandicap === -1, 'Kurt: the old +1 is kept as workbookCompetitionHandicap (as /board does)');
ok(c && c.now === -4 && JSON.stringify(c.set.competitionScoresUsed) === '[71,68,74,68,70]', 'Chapman: stays +4; scores used now 71, 68, 74, 68, 70 ' + JSON.stringify(c && c.set.competitionScoresUsed));
ok(c && !('workbookCompetitionHandicap' in c.set), 'Chapman: number unchanged, no old number kept');
// a second run on the updated rows changes nothing
const again = planRecalc({ ...live, hcps: hcps.map(h => { const p = plan.find(x => x.id === h._id); return p ? { ...h, ...p.set } : h; }) }, new Date('2026-12-15T18:00:00Z'), F);
ok(again.length === 0, 'second run: nothing to change');
// runRecalc with a fake REST: writes only changed rows, logs counts only, stops after until
const calls = [];
const req = async (m, url, body) => {
  calls.push([m, url]);
  if (m === 'POST') { const c = body.dataCollectionId; const rows = c === 'Scores' ? scores : c === 'Events' ? events : c === 'Handicaps' ? hcps : c === 'Members' ? [{ _id: K }, { _id: C }] : []; return { dataItems: (body.query.paging.offset ? [] : rows).map(d => ({ data: d })) }; }
  return {};
};
const json = { recalc: 'mga-tournament-handicaps', asOf: '2026-12-15T18:00:00Z', until: '2026-12-16T06:00:00Z' };
const r = await runRecalc({ json, req, dry: false, now: new Date('2026-12-15T17:00:00Z'), tag: 'x' });
ok(r.done === 2 && r.failed === 0 && calls.filter(c => c[0] === 'PATCH').length === 2, 'live run: 2 rows patched ' + r.lines.join(' | '));
ok(!r.lines.join(' ').match(/Lilley|Chapman|m-\d/), 'logs carry no names or ids');
const late = await runRecalc({ json, req, dry: false, now: new Date('2026-12-16T07:00:00Z'), tag: 'x' });
ok(late.done === 0 && /ended/.test(late.lines[0]), 'after until: left alone');
const dry = await runRecalc({ json, req, dry: true, now: new Date('2026-12-15T17:00:00Z'), tag: 'x' });
ok(dry.done === 0 && /would update/.test(dry.lines.join(' ')), 'dry run writes nothing');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
