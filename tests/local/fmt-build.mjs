// Writes the format list of src/backend/golfFormats.js into the format box's block (fmt-src.html -> fmt-block.html), then puts the block in My
// Event Center. Run after changing either one. usage: node tests/local/fmt-build.mjs [--check]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), R = (...p) => path.join(here, '../..', ...p);
export function build() {
  const s = fs.readFileSync(R('src/backend/golfFormats.js'), 'utf8'), a = s.indexOf('/*fm-shared*/'), b = s.indexOf('/*fm-end*/');
  if (a < 0 || b < a) throw new Error('markers');
  const code = s.slice(a + 13, b).replace(/^export /gm, '').trim();
  return fs.readFileSync(path.join(here, 'fmt-src.html'), 'utf8').replace('/*SHARED*/', () => '/*SHARED*/\n' + code + '\n/*END SHARED*/').trim() + '\n';
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.join(here, 'fmt-block.html'), h = build();
  if (process.argv.includes('--check')) { const same = fs.readFileSync(out, 'utf8') === h; console.log(same ? 'same' : 'DIFFERENT: run node tests/local/fmt-build.mjs'); process.exit(same ? 0 : 1); }
  fs.writeFileSync(out, h);
  execFileSync('node', [path.join(here, 'block-apply.mjs'), R('src/public/eventCenterApp.js'), out, 'fmt'], { stdio: 'inherit' });
}
