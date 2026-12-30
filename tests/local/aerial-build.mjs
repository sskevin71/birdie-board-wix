// Makes the tap-to-mark screen (tests/local/aerial-block.html + data/<club>/aerial/course.json):
//   node tests/local/aerial-build.mjs                 writes src/public/aerialApp.js, for the day a page on the site opens it (not made yet)
//   node tests/local/aerial-build.mjs <folder>        writes a page to try on its own: index.html and photos/ in that folder
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), dir = path.join(root, 'data/sterling/aerial');
export function aerialHtml(photos = 'photos/') {
  const course = JSON.stringify(JSON.parse(fs.readFileSync(path.join(dir, 'course.json'), 'utf8'))).replace(/</g, '\\u003c');
  return fs.readFileSync(path.join(root, 'tests/local/aerial-block.html'), 'utf8').replace(/\/\*COURSE\*\/null\/\*END\*\//, () => course).replace(/\/\*PHOTOS\*\/'photos\/'\/\*END\*\//, () => JSON.stringify(photos));
}
export function writePage(out) {
  fs.mkdirSync(path.join(out, 'photos'), { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), aerialHtml());
  for (const f of fs.readdirSync(dir).filter(f => /^hole-\d\d\.jpg$/.test(f))) fs.copyFileSync(path.join(dir, f), path.join(out, 'photos', f));
  return path.join(out, 'index.html');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2]) console.log(writePage(path.resolve(process.argv[2])));
  else { fs.writeFileSync(path.join(root, 'src/public/aerialApp.js'), '// Sterling hole map: tap where the ball went on an aerial photo (Kevin, Dec 30 2026). TEST COPY: no page opens it yet.\n// Made by tests/local/aerial-build.mjs from tests/local/aerial-block.html and data/sterling/aerial/course.json: edit those, not this file.\nexport const AERIAL_HTML = ' + JSON.stringify(aerialHtml()) + ';\n'); console.log('src/public/aerialApp.js'); }
}
