// The event apps are never drawn without their styles, however slowly the site answers who is signed in, so nothing (the club logo) is
// wider than the phone while a page loads. Dec 29 2026. Sample data only.   usage: node tests/local/style-first.mjs [folder with older apps]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright'); const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const APPS = [['santaApp', 'SANTA_HTML', '.sr', '{"tab":""}'], ['mgApp', 'MG_HTML', '.mg', '{"tab":""}'], ['ryderApp', 'RYDER_HTML', '.rc', '{"cup":"mga","tab":""}'], ['tripApp', 'TRIP_HTML', '.gt', '{"trip":"cox","tab":""}'], ['groupsApp', 'GROUPS_HTML', '.ig', '{"kind":"game","tab":""}'], ['willettApp', 'WILLETT_HTML', '.wl', '{"tab":""}']];
const LOGO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><rect width="640" height="640" fill="#1f3a2b"/></svg>');
const from = process.argv[2] || path.join(root, 'src/public'); let bad = 0; const b = await chromium.launch();
await Promise.all(APPS.flatMap(([file, name, cls, q]) => [390, 820, 1280].map(async (w) => {
  const html = (await import(pathToFileURL(path.join(from, file + '.js')).href))[name].replace('"__BBS_Q__"', q).replace(/\^https:\\\/\\\//g, '^(https:\\/\\/|data:)');
  const p = await b.newPage({ viewport: { width: w, height: 844 } });
  await p.route('http://x/**', r => r.fulfill({ contentType: 'text/html', body: r.request().url().endsWith('/app') ? html : `<body style="margin:0"><iframe src="/app" style="width:100%;height:1800px;border:0"></iframe><script>addEventListener('message',e=>{const m=e.data||{};if(m.bb&&m.type==='call')setTimeout(()=>e.source.postMessage({type:'result',id:m.id,ok:false,error:'Please sign in'},'*'),2000);if(m.type==='bbs-mgaq'&&${/sr|mg|rc/.test(cls)})e.source.postMessage({type:'bbs-mgaev',ev:{org:'sterling-mga',title:'Sterling',logoUrl:${JSON.stringify(LOGO)},loggedIn:false}},'*')})</script>` }));
  await p.goto('http://x/'); let drawn = 0, plain = 0, wide = 0;
  for (let i = 0; i < 70; i++) { try { const r = await p.frames()[1].evaluate((c) => { const e = document.querySelector(c + '[role=dialog]'); return e ? [getComputedStyle(e).position === 'fixed' || getComputedStyle(e).zIndex !== 'auto', document.documentElement.scrollWidth - innerWidth, Math.max(0, ...[...e.querySelectorAll('[class$="-crest"]')].map(x => x.getBoundingClientRect().width))] : null; }, cls); if (r) { drawn++; if (!r[0]) plain++; if (r[1] > 1 || r[2] > 60) wide++; } } catch (e) { } await p.waitForTimeout(50); }
  const ok = drawn > 5 && !plain && !wide; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${file} ${w}: seen ${drawn} times, plain ${plain}, logo or page too wide ${wide}`); await p.close();
})));
await b.close(); console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
