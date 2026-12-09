// B122 (Dec 1 list; Kevin's answer Dec 8: "(a) film the demo code in GitHub's browser with its script on").
// Films the public demo (src/backend/demoPage.js, the same page as /_functions/demo, made-up teams and players only)
// in a real browser with its script running, and makes:
//   clips/home-loop.mp4    15 s, silent: phone score entry, then the clubhouse TV board updating (under 3 MB)
//   clips/home-loop.jpg    its poster (first frame)
//   clips/tour.mp4         about 60 s tour with captions: join by QR, enter a hole, fix a mistake, see the board
//   clips/tour.jpg, clips/tour.vtt, clips/tour-transcript.txt
// usage: node tests/clips/make-clips.mjs <out dir>     (needs playwright and ffmpeg)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.argv[2] || 'clips'); fs.mkdirSync(OUT, { recursive: true });
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'clips-'));
const tmp = path.join(WORK, 'demoPage.mjs'); fs.copyFileSync(path.join(here, '../../src/backend/demoPage.js'), tmp);
const { demoHtml } = await import(tmp);
const T0 = Date.UTC(2026, 11, 7, 3, 0) + 9 * 60000; // nine minutes into a 30-minute demo round: the board is moving
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]);

// a demo page with its script inline (as on a normal page) served from a local file
function pageFile(name, view) { const f = path.join(WORK, name + '.html'); fs.writeFileSync(f, demoHtml({ now: T0, view: view || '' })); return 'file://' + f; }
const PHONE = pageFile('phone', ''), TV = pageFile('tv', 'tv');

async function film(name, size, fn) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: size, deviceScaleFactor: 1, recordVideo: { dir: path.join(WORK, name), size } });
  const p = await ctx.newPage();
  await p.clock.install({ time: T0 });
  await fn(p);
  const v = p.video(); await ctx.close(); await b.close();
  return await v.path();
}
async function caption(p, text) {
  await p.evaluate(t => { let c = document.getElementById('__cap'); if (!c) { c = document.createElement('div'); c.id = '__cap';
    c.style.cssText = 'position:fixed;left:8px;right:8px;bottom:14px;z-index:99999;background:rgba(11,31,51,.92);color:#fff;font:600 20px/1.3 system-ui,sans-serif;padding:10px 14px;border-radius:12px;text-align:center;border:2px solid #C9A86A';
    document.body.appendChild(c); } c.textContent = t; c.style.display = t ? 'block' : 'none'; }, text);
}
async function tap(p, sel, n = 1, gap = 450) { for (let i = 0; i < n; i++) { await p.click(sel); await sleep(gap); } }
async function advance(p, minutes, steps, gap) { for (let i = 0; i < steps; i++) { await p.clock.runFor(minutes * 60000 / steps); await sleep(gap); } }

// ---------- 15 s home loop
const phoneSize = { width: 390, height: 844 }, tvSize = { width: 1280, height: 720 };
const a = await film('a', phoneSize, async p => {
  await p.goto(PHONE); await sleep(600);
  await p.click('#tsBtn'); await sleep(300);
  await p.evaluate(() => document.getElementById('ts').scrollIntoView({ block: 'start' })); await sleep(700);
  await tap(p, '#pls button[data-i="0"][data-d="-1"]', 1); await tap(p, '#pls button[data-i="1"][data-d="1"]', 1); await tap(p, '#pls button[data-i="2"][data-d="-1"]', 2);
  await tap(p, '#hx', 1, 500); await tap(p, '#pls button[data-i="0"][data-d="-1"]', 1); await tap(p, '#pls button[data-i="3"][data-d="1"]', 1);
  await sleep(2200);
});
const bv = await film('b', tvSize, async p => {
  await p.goto(TV); await sleep(900);
  await advance(p, 6, 12, 560);
  await sleep(1500);
});
// phone part 7 s centred on a 1280x720 navy frame, TV part 8 s, then one file
ff(['-i', a, '-vf', 'fps=24,scale=-2:720,pad=1280:720:(ow-iw)/2:0:color=0x0B1F33,setsar=1', '-t', '7', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', path.join(WORK, 'a.mp4')]);
ff(['-i', bv, '-vf', 'fps=24,scale=1280:720,setsar=1', '-ss', '0.8', '-t', '8', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', path.join(WORK, 'b.mp4')]);
fs.writeFileSync(path.join(WORK, 'list.txt'), "file 'a.mp4'\nfile 'b.mp4'\n");
ff(['-f', 'concat', '-safe', '0', '-i', path.join(WORK, 'list.txt'), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, 'home-loop.mp4')]);
ff(['-i', path.join(OUT, 'home-loop.mp4'), '-frames:v', '1', '-q:v', '4', path.join(OUT, 'home-loop.jpg')]);

// ---------- 60 s tour with captions (phone)
const CAPS = [];
let t0 = 0; const mark = async (p, text) => { const t = (Date.now() - t0) / 1000; if (CAPS.length) CAPS[CAPS.length - 1].end = t; CAPS.push({ start: t, end: null, text }); await caption(p, text); };
const tv = await film('tour', phoneSize, async p => {
  await p.goto(PHONE); t0 = Date.now();
  await mark(p, 'A live demo: made-up teams in a charity scramble.'); await sleep(6500);
  await p.evaluate(() => { const f = document.getElementById('fw'); f.open = true; f.scrollIntoView({ block: 'start' }); }); await sleep(400);
  await mark(p, '1. Join: golfers scan the QR code on the cart sign. No app to install.'); await sleep(8500);
  await p.evaluate(() => { document.getElementById('fw').open = false; window.scrollTo(0, 0); }); await sleep(500);
  await p.click('#tsBtn'); await p.evaluate(() => document.getElementById('ts').scrollIntoView({ block: 'start' })); await sleep(400);
  await mark(p, '2. Enter a hole: tap − or + for each player.'); await sleep(1200);
  await tap(p, '#pls button[data-i="0"][data-d="-1"]', 1, 700); await tap(p, '#pls button[data-i="1"][data-d="1"]', 1, 700); await tap(p, '#pls button[data-i="2"][data-d="-1"]', 1, 700); await tap(p, '#pls button[data-i="3"][data-d="1"]', 1, 700);
  await sleep(1500);
  await mark(p, 'Next hole: tap the arrow.'); await tap(p, '#hx', 1, 1200);
  await tap(p, '#pls button[data-i="0"][data-d="1"]', 2, 700); await sleep(1200);
  await mark(p, '3. Fix a mistake: one tap on − puts it right.'); await sleep(1200);
  await tap(p, '#pls button[data-i="0"][data-d="-1"]', 2, 900); await sleep(2500);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.click('#tsBtn'); await sleep(300);
  await p.evaluate(() => document.getElementById('bd').scrollIntoView({ block: 'start' }));
  await mark(p, '4. See the board: every score shows up for everyone.'); await advance(p, 4, 8, 700);
  await mark(p, 'Gross or net, one flight at a time.'); await p.evaluate(() => window.scrollTo(0, 0)); await sleep(300);
  await p.click('#mN'); await sleep(2500); await p.click('#mG'); await sleep(2500);
  await mark(p, 'The clubhouse TV shows the same board, full screen.'); await p.goto(TV); await caption(p, CAPS[CAPS.length - 1].text); await advance(p, 4, 8, 800);
  await mark(p, 'Birdie Board Solutions · see the live demo on our site.'); await sleep(6000);
  CAPS[CAPS.length - 1].end = (Date.now() - t0) / 1000;
});
ff(['-i', tv, '-vf', 'fps=24,setsar=1', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, 'tour.mp4')]);
ff(['-ss', '2', '-i', path.join(OUT, 'tour.mp4'), '-frames:v', '1', '-q:v', '4', path.join(OUT, 'tour.jpg')]);
const ts = s => { const ms = Math.max(0, Math.round(s * 1000)); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60, r = ms % 1000; return [h, m, sec].map(x => String(x).padStart(2, '0')).join(':') + '.' + String(r).padStart(3, '0'); };
fs.writeFileSync(path.join(OUT, 'tour.vtt'), 'WEBVTT\n\n' + CAPS.map(c => ts(c.start) + ' --> ' + ts(c.end) + '\n' + c.text).join('\n\n') + '\n');
fs.writeFileSync(path.join(OUT, 'tour-transcript.txt'), 'Birdie Board Solutions: scoring tour (made-up event; every name is invented)\n\n' + CAPS.map(c => c.text).join('\n') + '\n');
const dur = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
for (const f of ['home-loop.mp4', 'tour.mp4']) console.log(f, (fs.statSync(path.join(OUT, f)).size / 1e6).toFixed(2) + ' MB', dur(path.join(OUT, f)).toFixed(1) + ' s');
