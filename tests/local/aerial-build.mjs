// Makes the tap-to-mark screen (tests/local/aerial-block.html + data/<course>/aerial/course.json for each course in COURSES):
//   node tests/local/aerial-build.mjs                 writes src/public/aerialApp.js, which the Cox Classic page opens: only the courses in LIVE, photos from the site's media
//   node tests/local/aerial-build.mjs <folder>        writes a page to try on its own: index.html and photos/ in that folder
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const COURSES = ['sterling', 'diamondhead-cardinal', 'grand-bear', 'the-preserve'], dirOf = c => path.join(root, 'data', c, 'aerial');
// On the live site: Diamondhead Cardinal (Kevin, Dec 30 2026: "put it live on Cox Classic"), The Grand Bear and The Preserve (Dec 31 2026: "Put both live"). Sterling stays a test copy until he says so.
// A course added here needs its photos in the site's media first (scripts/course-photos.mjs, data/<course>/aerial/media.json).
export const LIVE = ['diamondhead-cardinal', 'grand-bear', 'the-preserve'];
const media = c => { const m = JSON.parse(fs.readFileSync(path.join(dirOf(c), 'media.json'), 'utf8')).photos; return Array.from({ length: 18 }, (_, i) => 'https://static.wixstatic.com/media/' + m[String(i + 1).padStart(2, '0')]); };
export const courses = (list = COURSES) => list.map(c => JSON.parse(fs.readFileSync(path.join(dirOf(c), 'course.json'), 'utf8')));
export function aerialHtml(photos = 'photos/', only = COURSES) {
  const list = JSON.stringify(courses(only)).replace(/</g, '\\u003c');
  return fs.readFileSync(path.join(root, 'tests/local/aerial-block.html'), 'utf8').replace(/\/\*COURSES\*\/\[\]\/\*END\*\//, () => list).replace(/\/\*PHOTOS\*\/'photos\/'\/\*END\*\//, () => JSON.stringify(photos));
}
/** What the site serves: the live courses, the site's own photos, and no test copy words. */
export const liveHtml = () => aerialHtml(Object.fromEntries(LIVE.map(c => [c, media(c)])), LIVE).replace(/This is a test copy\. /g, '').replace(/<meta name="claude:search"[^>]*>\n?/, '');
export const liveFile = () => '// Hole map: tap where the ball went on an aerial photo (Kevin, Dec 30 2026: live on the Cox Classic page only).\n// Made by tests/local/aerial-build.mjs from tests/local/aerial-block.html and data/<course>/aerial: edit those, not this file.\nexport const AERIAL_HTML = ' + JSON.stringify(liveHtml()) + ';\n';
export function writePage(out) {
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), aerialHtml());
  for (const c of COURSES) { fs.mkdirSync(path.join(out, 'photos', c), { recursive: true }); for (const f of fs.readdirSync(dirOf(c)).filter(f => /^hole-\d\d\.jpg$/.test(f))) fs.copyFileSync(path.join(dirOf(c), f), path.join(out, 'photos', c, f)); }
  return path.join(out, 'index.html');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2]) console.log(writePage(path.resolve(process.argv[2])));
  else { fs.writeFileSync(path.join(root, 'src/public/aerialApp.js'), liveFile()); console.log('src/public/aerialApp.js'); }
}
