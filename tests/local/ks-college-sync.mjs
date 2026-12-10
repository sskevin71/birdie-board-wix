// KS-002: writes the College tab data (var COLLEGE in tests/local/plyr1-block.html) from data/katie/hardin-simmons.json.
// usage: node tests/local/ks-college-sync.mjs           (write the block, then: node tests/local/block-apply.mjs src/public/eventCenterApp.js tests/local/plyr1-block.html plyr1)
//        node tests/local/ks-college-sync.mjs --check   (exit 1 if the block or eventCenterApp.js is out of date)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const d = JSON.parse(fs.readFileSync(path.join(root, 'data/katie/hardin-simmons.json'), 'utf8'));
const keep = { checked: d.checked, school: d.school, team: d.team, town: d.town, level: d.level, conf: d.conf, from: d.from, team_facts: d.team_facts, results: d.results, home: d.home, nearby_note: d.nearby_note, nearby: d.nearby, also_nearby: d.also_nearby };
const line = '/*ks-college*/var COLLEGE=' + JSON.stringify(keep).replace(/</g, '\\u003c') + ';/*/ks-college*/';
const blockFile = path.join(root, 'tests/local/plyr1-block.html');
const src = fs.readFileSync(blockFile, 'utf8');
const re = /\/\*ks-college\*\/[\s\S]*?\/\*\/ks-college\*\//;
if (!re.test(src)) { console.log('FAIL no /*ks-college*/ marker in plyr1-block.html'); process.exit(1); }
const out = src.replace(re, () => line);
if (process.argv.includes('--check')) {
  const same = out === src;
  const app = fs.readFileSync(path.join(root, 'src/public/eventCenterApp.js'), 'utf8');
  const inApp = app.includes(JSON.stringify(line).slice(1, -1));
  console.log((same ? 'ok   ' : 'FAIL ') + 'plyr1-block.html COLLEGE matches data/katie/hardin-simmons.json');
  console.log((inApp ? 'ok   ' : 'FAIL ') + 'eventCenterApp.js carries the same COLLEGE data');
  process.exit(same && inApp ? 0 : 1);
}
fs.writeFileSync(blockFile, out); console.log('wrote COLLEGE into', blockFile, line.length, 'chars');
