// Writes the format list of src/backend/golfFormats.js into the format box's block (fmt-src.html -> fmt-block.html), then puts the block in My
// Event Center. Run after changing either one. usage: node tests/local/fmt-build.mjs [--check]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), R = (...p) => path.join(here, '../..', ...p);
const LIST = R('src/backend/golfFormats.js'), SWITCH = /^const SIDES_ON = (true|false);$/m;
/** The list file as it has to be: it says whether the side card (backend/playSides.js) is in the site, so the words under a format are true. */
export function listFile() { const s = fs.readFileSync(LIST, 'utf8'); if (!SWITCH.test(s)) throw new Error('no SIDES_ON line'); return s.replace(SWITCH, 'const SIDES_ON = ' + fs.existsSync(R('src/backend/playSides.js')) + ';'); }
export function build() {
  const s = listFile(), a = s.indexOf('/*fm-shared*/'), b = s.indexOf('/*fm-end*/');
  if (a < 0 || b < a) throw new Error('markers');
  const code = s.slice(a + 13, b).replace(/^export /gm, '').trim();
  return fs.readFileSync(path.join(here, 'fmt-src.html'), 'utf8').replace('/*SHARED*/', () => '/*SHARED*/\n' + code + '\n/*END SHARED*/').trim() + '\n';
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.join(here, 'fmt-block.html'), h = build();
  if (process.argv.includes('--check')) { const same = fs.readFileSync(out, 'utf8') === h && fs.readFileSync(LIST, 'utf8') === listFile(); console.log(same ? 'same' : 'DIFFERENT: run node tests/local/fmt-build.mjs'); process.exit(same ? 0 : 1); }
  fs.writeFileSync(LIST, listFile()); fs.writeFileSync(out, h);
  execFileSync('node', [path.join(here, 'block-apply.mjs'), R('src/public/eventCenterApp.js'), out, 'fmt'], { stdio: 'inherit' });
}
