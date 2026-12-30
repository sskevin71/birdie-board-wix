// The site goes live only after the tests pass (Kevin, Dec 29 2026, reliability item 2): in publish.yml the publish job needs the test
// job, the test job runs the tests in tests/gate.json, no step lets a failure through, and no other workflow publishes the site.
// usage: node tests/local/publish-waits.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), W = path.join(root, '.github/workflows');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const jobsOf = s => { const out = {}; let job = null; for (const l of s.slice(s.search(/^jobs:\s*$/m)).split('\n').slice(1)) { const m = l.match(/^  ([\w-]+):\s*$/); if (m) out[job = m[1]] = ''; else if (job) out[job] += l + '\n'; } return out; };
const pub = jobsOf(fs.readFileSync(path.join(W, 'publish.yml'), 'utf8')), tests = fs.readFileSync(path.join(W, 'tests.yml'), 'utf8');
ok(pub.publish && /^    needs: (test|\[[^\]]*\btest\b[^\]]*\])\s*$/m.test(pub.publish), 'publish.yml: the publish job waits for the test job');
ok(pub.publish && !/^    if:/m.test(pub.publish), 'publish.yml: the publish job has no condition that would start it after a failed test');
ok(pub.test && /uses: \.\/\.github\/workflows\/tests\.yml/.test(pub.test), 'publish.yml: the test job is tests.yml');
ok(/node tests\/run\.mjs --gate/.test(tests) && !/continue-on-error|\|\| true|\|\| :/.test(tests), 'tests.yml runs the gate and lets no failure through');
const others = fs.readdirSync(W).filter(f => f !== 'publish.yml' && /wix publish/.test(fs.readFileSync(path.join(W, f), 'utf8')));
ok(!others.length, 'no other workflow publishes the site' + (others.length ? ': ' + others.join(', ') : ''));
const G = JSON.parse(fs.readFileSync(path.join(root, 'tests/gate.json'), 'utf8')).groups;
for (const g of ['scoring', 'team scores', 'results', 'flights', 'sign-ups', 'event setup']) ok((G[g] || []).length >= 3, g + ': ' + (G[g] || []).length + ' tests in the gate');
console.log(bad ? 'FAIL ' + bad : 'PASS publishing waits for the tests'); process.exitCode = bad ? 1 : 0;
