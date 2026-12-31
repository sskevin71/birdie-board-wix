// Makes the tap-to-mark screen (tests/local/aerial-block.html + data/<course>/aerial/course.json for each course in COURSES):
//   node tests/local/aerial-build.mjs                 writes src/public/aerialApp.js, for the day a page on the site opens it (not made yet)
//   node tests/local/aerial-build.mjs <folder>        writes a page to try on its own: index.html and photos/ in that folder
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const COURSES = ['sterling', 'diamondhead-cardinal'], dirOf = c => path.join(root, 'data', c, 'aerial');
export const courses = () => COURSES.map(c => JSON.parse(fs.readFileSync(path.join(dirOf(c), 'course.json'), 'utf8')));
export function aerialHtml(photos = 'photos/') {
  const list = JSON.stringify(courses()).replace(/</g, '\\u003c');
  return fs.readFileSync(path.join(root, 'tests/local/aerial-block.html'), 'utf8').replace(/\/\*COURSES\*\/\[\]\/\*END\*\//, () => list).replace(/\/\*PHOTOS\*\/'photos\/'\/\*END\*\//, () => JSON.stringify(photos));
}
export function writePage(out) {
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), aerialHtml());
  for (const c of COURSES) { fs.mkdirSync(path.join(out, 'photos', c), { recursive: true }); for (const f of fs.readdirSync(dirOf(c)).filter(f => /^hole-\d\d\.jpg$/.test(f))) fs.copyFileSync(path.join(dirOf(c), f), path.join(out, 'photos', c, f)); }
  return path.join(out, 'index.html');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2]) console.log(writePage(path.resolve(process.argv[2])));
  else { fs.writeFileSync(path.join(root, 'src/public/aerialApp.js'), '// Hole map: tap where the ball went on an aerial photo (Kevin, Dec 30 2026). TEST COPY: no page opens it yet.\n// Made by tests/local/aerial-build.mjs from tests/local/aerial-block.html and data/<course>/aerial/course.json: edit those, not this file.\nexport const AERIAL_HTML = ' + JSON.stringify(aerialHtml()) + ';\n'); console.log('src/public/aerialApp.js'); }
}
