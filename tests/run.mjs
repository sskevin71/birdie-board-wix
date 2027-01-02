// Runs the repo's local tests the way each one expects: it makes the page files (board.html, members.html ...) from src/public,
// passes them to the tests that take one, and turns every result into PASS or FAIL. Kevin, Dec 29 2026: these run before a publish.
//   node tests/run.mjs --gate            the tests a publish waits for (tests/gate.json): any FAIL (twice in a row) exits 1
//   node tests/run.mjs --all             every test in tests/local, for information (tools that write files are left out)
//   node tests/run.mjs two-day-scoring board-wdns        just these
//   options: --jobs 4   --out <folder for logs>   --root <another checkout>   --timeout <seconds>
// Browser tests need Playwright: NODE_PATH to a folder that holds it (see .github/workflows/tests.yml).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf('--' + n); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const flag = n => { const i = argv.indexOf('--' + n); if (i < 0) return false; argv.splice(i, 1); return true; };
const root = path.resolve(opt('root', path.join(here, '..')));
const jobs = Math.max(1, Number(opt('jobs', Math.max(1, Math.min(4, os.cpus().length)))));
const limit = Number(opt('timeout', 420)) * 1000;
const out = path.resolve(opt('out', fs.mkdtempSync(path.join(os.tmpdir(), 'bbs-tests-'))));
const gate = flag('gate'), all = flag('all');
fs.mkdirSync(out, { recursive: true });
const L = path.join(root, 'tests/local');

// ---- the page files the tests open
const PAGES = { board: ['mgaBoardApp.js'], members: ['membersApp.js'], ec: ['eventCenterApp.js'], capture: ['captureApp.js'], client: ['clientApp.js', 'APP_HTML'], home: ['clientApp.js', 'HOME_HTML'], ryder: ['ryderApp.js'], rack: ['rackApp.js'], trip: ['tripApp.js'], willett: ['willettApp.js'] };
const made = {};
function page(k) {
  if (made[k]) return made[k];
  const [file, name] = PAGES[k];
  const src = fs.readFileSync(path.join(root, 'src/public', file), 'utf8');
  const re = name ? new RegExp('export const ' + name + ' = ("(?:[^"\\\\]|\\\\.)*")') : /export const \w+ = ("(?:[^"\\]|\\.)*")/;
  const m = src.match(re); if (!m) throw new Error('No page text in ' + file);
  const f = path.join(out, k + '.html'); fs.writeFileSync(f, JSON.parse(m[1]));
  return (made[k] = f);
}
// ---- how to start one test: read from its own usage line
const TOOL = /(^|-)(apply|patch|texts|shot|probe|explore|html|h2list|build|codec2?|harness|look)$|^(codec2?|harness|client-harness|test-masters-sweep|ks-college-sync|board-heights)$/;
const NEEDS_FILE = new Set(['board-evmin', 'board-evmin-pdf', 'lt-data', 'no-fine-print']); // take a document that is not in the repo (no-fine-print is a tool that changes a file you name)
const NEEDS_WIX = new Set(['board-message', 'login-email']); // import backend/... files, which only the stand-in's loader finds
export function plan(name) {
  const file = path.join(L, name + '.mjs');
  const head = fs.readFileSync(file, 'utf8').split('\n').slice(0, 14).join('\n');
  const use = (head.match(new RegExp('tests/local/' + name.replace(/[-]/g, '[-]') + '\\.mjs([^\\n]*)', 'g')) || []).join(' ') || '';
  const args = [];
  for (const m of use.matchAll(/(board|members|mem|ec|client|home|capture|cap|ryder|rack|trip|willett)\.html|<mocks\.js>|(src\/public\/tripApp\.js)/g)) {
    if (m[2]) args.push(m[2]);
    else if (m[0] === '<mocks.js>') args.push(path.join(L, 'board-mocks.js'));
    else { const p = page({ mem: 'members', cap: 'capture' }[m[1]] || m[1]); if (!args.includes(p)) args.push(p); }
  }
  if (!args.length && /process\.argv\[2\]/.test(fs.readFileSync(file, 'utf8')) && /^(board|mem|ec)-/.test(name)) args.push(page({ board: 'board', mem: 'members', ec: 'ec' }[name.split('-')[0]]));
  if (name === 'sc-multi') for (let i = 0; i < 3; i++) { const f = path.join(out, 'picture' + i + '.png'); fs.writeFileSync(f, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')); args.push(f); }
  if (name === 'ks-tours-sync') args.push('--check');
  const wix = NEEDS_WIX.has(name) || /wixsim\//.test(fs.readFileSync(file, 'utf8')) ? ['--import', './tests/local/wixsim/register.mjs'] : [];
  return { name, argv: [...wix, 'tests/local/' + name + '.mjs', ...args] };
}
function runOne(p) {
  return new Promise(done => {
    const t = Date.now(); let text = '', dead = false;
    const c = spawn(process.execPath, p.argv, { cwd: root, env: process.env });
    const timer = setTimeout(() => { dead = true; c.kill('SIGKILL'); }, limit);
    c.stdout.on('data', d => { text += d; }); c.stderr.on('data', d => { text += d; });
    c.on('close', code => { clearTimeout(timer);
      // Some tests print FAIL lines and still exit 0; a printed FAIL counts as a failure either way.
      const lines = text.split('\n').filter(x => /^\s*(FAIL|not ok)\b/.test(x) && !/^\s*FAIL(S|ED)?:?\s*0\b/.test(x));
      const pass = !dead && code === 0 && !lines.length;
      fs.writeFileSync(path.join(out, p.name + '.txt'), text + '\n[exit ' + (dead ? 'timed out' : code) + ']\n');
      done({ name: p.name, pass, code: dead ? 'timed out' : code, lines, oks: (text.match(/^\s*(ok|PASS)\b/gm) || []).length, secs: Math.round((Date.now() - t) / 1000), tail: text.trim().split('\n').slice(-3) }); });
  });
}
const G = JSON.parse(fs.existsSync(path.join(here, 'gate.json')) ? fs.readFileSync(path.join(here, 'gate.json'), 'utf8') : '{"groups":{}}');
let names;
if (gate) names = [...new Set(Object.values(G.groups).flat())];
else if (all) names = fs.readdirSync(L).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)).filter(n => !TOOL.test(n) && !NEEDS_FILE.has(n));
else names = argv.map(a => path.basename(a).replace(/\.mjs$/, ''));
const missing = names.filter(n => !fs.existsSync(path.join(L, n + '.mjs')));
if (missing.length) { console.log('FAIL these tests are listed but are not in tests/local: ' + missing.join(', ')); process.exit(1); }
if (!names.length) { console.log('FAIL no tests to run'); process.exit(1); }
const queue = names.map(plan), res = [];
await Promise.all(Array.from({ length: jobs }, async () => { while (queue.length) { const p = queue.shift(); let r = await runOne(p);
  // A screen test can miss a tap when the machine is slow, so a failing screen test gets one more try (never the scoring, save or publish checks); a real fault fails both times. It says so when that happened.
  if (!r.pass && gate && p.argv.some(a => a.endsWith('.html'))) { const again = await runOne(p); if (again.pass) { again.second = true; console.log('note ' + p.name + ' failed once, then passed: ' + String(r.lines[0] || r.tail[0] || '').trim().slice(0, 160)); } r = again; }
  res.push(r);
  console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + '  (' + r.secs + ' s' + (r.oks ? ', ' + r.oks + ' checks' : '') + (r.second ? ', second try' : '') + ')');
  if (!r.pass) for (const x of (r.lines.length ? r.lines.slice(0, 6) : r.tail)) console.log('       ' + x.slice(0, 220)); } }));
const bad = res.filter(r => !r.pass);
fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(res, null, 1));
console.log('\n' + (res.length - bad.length) + ' of ' + res.length + ' test files passed.' + (bad.length ? ' Failed: ' + bad.map(r => r.name).sort().join(', ') : ''));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Tests: ' + (res.length - bad.length) + ' of ' + res.length + ' passed\n' + (bad.length ? bad.map(r => '- FAIL ' + r.name + (r.lines[0] ? ': ' + r.lines[0].slice(0, 160) : '')).join('\n') + '\n' : ''));
// pictures branch only: the pictures as text in the log
if (process.env.SHOTS && fs.existsSync(process.env.SHOTS)) for (const f of fs.readdirSync(process.env.SHOTS)) { const b = fs.readFileSync(path.join(process.env.SHOTS, f)).toString('base64'); console.log('@@' + f); for (let i = 0; i < b.length; i += 20000) console.log(b.slice(i, i + 20000)); } console.log('@@end');
process.exitCode = bad.length ? 1 : 0;
