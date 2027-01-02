// Makes block bbs-golfer from tests/local/golfer-app.js and src/public/golferName.js and puts it into every app that has a box for a golfer's name.
// Run it after editing either file, or after a rebase took the other side's app file. usage: node tests/local/golfer-build.mjs [--check]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), pub = path.join(here, '../../src/public'), NAME = 'golfer';
const core = fs.readFileSync(path.join(pub, 'golferName.js'), 'utf8').replace(/^\/\/.*\n/gm, '').replace(/^export /gm, '').trim();
const css = `<style id="bbs-golfer-css">
.gf{grid-column:1 / -1;display:grid;gap:8px;margin:2px 0 8px;font-size:16px;line-height:1.35;color:#0B1F33;font-weight:400}.gf:not(:has(.gf-b)):has(.gf-l[hidden]):has(.gf-h:empty){display:none}.gf [hidden]{display:none!important}.gf-form{margin:0;padding:0}
:is(.gf,#_#_#_) .gf-b.gf-b{display:block;width:100%;min-height:48px;border:2px solid #0B1F33;border-radius:12px;background:#fff;color:#0B1F33;font-family:inherit;font-weight:800;font-size:16px;line-height:1.25;padding:8px 12px;cursor:pointer}
:is(.gf,#_#_#_) .gf-l{border:2px solid #C9A86A;border-radius:12px;background:#fff;overflow:hidden}:is(.gf,#_#_#_) .gf-t{background:#FBF4E4;padding:6px 12px;font-weight:700}:is(.gf,#_#_#_) .gf-l button[data-i]{display:block;width:100%;min-height:56px;border:0;border-top:1.5px solid #E6DFCC;border-radius:0;background:#fff;color:#0B1F33;text-align:left;padding:8px 12px;margin:0;font-family:inherit;font-weight:400;font-size:16px;line-height:1.35;cursor:pointer}
:is(.gf,#_#_#_) .gf-l button[data-i]:focus,:is(.gf,#_#_#_) .gf-l button[data-i]:hover{background:#F8F6EF}:is(.gf,#_#_#_) .gf-l b{display:block;font-size:18px}:is(.gf,#_#_#_) .gf-l span{display:block;overflow-wrap:anywhere}
:is(.gf,#_#_#_) .gf-h:empty{display:none}:is(.gf,#_#_#_) .gf-h{background:#FBF4E4;border-radius:12px;padding:10px 14px}:is(.gf,#_#_#_) .gf-h p{margin:0 0 6px;font-size:16px}:is(.gf,#_#_#_) .gf-h p:last-child{margin:0}:is(.gf,#_#_#_) .gf-h ol{margin:0 0 8px;padding-left:24px;font-size:18px}:is(.gf,#_#_#_) .gf-h li{margin:0 0 4px}:is(.gf,#_#_#_) .gf-a{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}:is(.gf,#_#_#_) .gf-a button{min-height:44px;border:2px solid #0B1F33;border-radius:10px;background:#fff;color:#0B1F33;font-family:inherit;font-weight:700;font-size:16px;line-height:1.2;padding:6px 12px;overflow-wrap:anywhere;cursor:pointer}
@media(min-width:760px){.gf{max-width:560px}}@media print{.gf{display:none}}
</style>`;
export const block = () => css + '\n<script id="bbs-golfer">\n' + fs.readFileSync(path.join(here, 'golfer-app.js'), 'utf8').replace('/*NAMECASE*/', () => core).trim() + '\n</script>';
export const APPS = [['eventCenterApp.js'], ['captureApp.js'], ['charityApp.js'], ['clientApp.js', 'APP_HTML'], ['groupsApp.js'], ['membersApp.js'], ['mgApp.js'], ['mgaBoardApp.js'], ['rackApp.js'], ['ryderApp.js'], ['santaApp.js'], ['tripApp.js'], ['willettApp.js']];
const a = '<!--bbs-blk:' + NAME + '-->', b = '<!--/bbs-blk:' + NAME + '-->';
export function put(h) { const t = a + '\n' + block() + '\n' + b, i = h.indexOf(a), j = h.indexOf(b); if (i >= 0 && j > i) return h.slice(0, i) + t + h.slice(j + b.length); const k = h.lastIndexOf('</body>'); if (k < 0) throw new Error('no </body>'); return h.slice(0, k) + t + '\n' + h.slice(k); }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'); let old = 0;
  for (const [file, name] of APPS) {
    const f = path.join(pub, file), s = fs.readFileSync(f, 'utf8'), m = new RegExp('(export const ' + (name || '\\w+') + ' = )("(?:[^"\\\\]|\\\\.)*")').exec(s); if (!m) throw new Error('shape ' + file);
    const h = JSON.parse(m[2]), n = put(file === 'mgaBoardApp.js' ? h.replace("call('boardAddEntry', S.ev, null, n, null)", "call('boardAddEntry', S.ev, null, window.bbsNameCase ? window.bbsNameCase(n, { box: 'last' }) : n, null)") : h); if (n === h) continue; old++; if (check) { console.log('FAIL ' + file + ' has an older copy of the block'); continue; }
    fs.writeFileSync(f, s.slice(0, m.index) + m[1] + JSON.stringify(n) + s.slice(m.index + m[0].length)); console.log('applied', file, h.length, '->', n.length);
  }
  console.log(check ? (old ? 'FAIL' : 'PASS') : 'done'); process.exit(check && old ? 1 : 0);
}
