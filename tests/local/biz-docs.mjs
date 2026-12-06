// Checks src/backend/bizDocs.js (Sterling queue S-004, MGA Business documents). usage: node tests/local/biz-docs.mjs
import { bizArea, cleanBizDoc, finalMinutesText, shownBizDocs, membersBizView, bizDate } from '../../src/backend/bizDocs.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const thr = f => { try { f(); return ''; } catch (e) { return e.message; } };
ok(bizArea('statement') === 'money' && bizArea('agenda') === 'minutes' && bizArea('minutes') === 'minutes' && bizArea('x') === 'minutes', 'statements belong to money, the rest to minutes');
ok(bizDate('2026-11-30').year === 2026 && !bizDate('2026-13-01') && !bizDate('soon'), 'dates');
ok(/title/.test(thr(() => cleanBizDoc({ section: 'statement', date: '2026-11-30', url: 'https://x' }))), 'needs a title');
ok(/date/.test(thr(() => cleanBizDoc({ title: 'Nov', url: 'https://x' }))), 'needs a date');
ok(/file or paste/.test(thr(() => cleanBizDoc({ title: 'Nov', date: '2026-11-30' }))), 'needs a file or link');
ok(/https/.test(thr(() => cleanBizDoc({ title: 'Nov', date: '2026-11-30', url: 'http://x' }))), 'links must be https');
ok(/Upload/.test(thr(() => cleanBizDoc({ title: 'Nov', date: '2026-11-30', fileUrl: 'https://evil' }))), 'file must be a Wix media file');
const c = cleanBizDoc({ section: 'weird', title: ' Nov statement ', date: '2026-11-30', fileUrl: 'wix:document://v1/abc/x.pdf', fileName: 'x.pdf' });
ok(c.section === 'other' && c.title === 'Nov statement' && c.year === 2026, 'tidy: unknown section is other, title trimmed, year');
ok(finalMinutesText('notes\n=== FINAL MINUTES (built 12/4/2026) ===\nMINUTES — x\nline') === 'MINUTES — x\nline' && finalMinutesText('no final') === '', 'final minutes text');
const rows = [
  { _id: 'a', kind: 'bizdoc', organizationId: 'sterling-mga', section: 'statement', title: 'Oct', date: '2026-10-31', year: 2026, show: true },
  { _id: 'b', kind: 'bizdoc', organizationId: 'sterling-mga', section: 'statement', title: 'Nov', date: '2026-11-30', year: 2026, show: true },
  { _id: 'c', kind: 'bizdoc', organizationId: 'sterling-mga', section: 'statement', title: 'Secret', date: '2026-12-01', year: 2026, show: false },
  { _id: 'd', kind: 'bizdoc', organizationId: 'sterling-mga', section: 'minutes', title: 'Dec 3', date: '2026-12-03', year: 2026, show: true, removed: true },
  { _id: 'e', kind: 'bizdoc', organizationId: 'other-club', section: 'agenda', title: 'Theirs', date: '2026-12-03', year: 2026, show: true },
  { _id: 'f', kind: 'bizdoc', organizationId: 'sterling-mga', section: 'agenda', title: '2025 agenda', date: '2025-12-02', year: 2025, show: true },
  { _id: 'g', kind: 'bizdoc', organizationId: 'sterling-mga', section: 'minutes', title: 'Jan', date: '2027-01-05', year: 2027, show: true }
];
const sh = shownBizDocs(rows, 'sterling-mga');
ok(sh.map(r => r._id).join() === 'g,b,a,f', 'only shown, not taken down, own group, newest first ' + sh.map(r => r._id));
const v = membersBizView(sh, r => r._id === 'g' ? { text: 'MINUTES' } : { url: 'https://dl/' + r._id });
ok(v.map(s => s.key + s.count).join() === 'statement2,agenda1,minutes1', 'sections in order with counts');
ok(v[0].years[0].docs.map(d => d.title).join() === 'Nov,Oct' && v[2].years[0].docs[0].text === 'MINUTES', 'documents newest first; minutes as text');
ok(membersBizView(sh, () => null).length === 0, 'nothing to open → nothing listed');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
