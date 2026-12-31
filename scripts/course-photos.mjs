// The hole map's aerial photos into the site's Media Manager (Kevin, Dec 30 2026: "put it live on Cox Classic"), so the live page
// does not lean on GitHub for them. Uploads data/<course>/aerial/hole-NN.jpg as public pictures into the folder "Hole map photos",
// each named <course>-hole-NN-<first 8 of its sha256>.jpg; one already there under that name is left alone. Never deletes anything.
// Prints one line per photo, `PHOTO <course> <hole> <media id>`: put those ids into data/<course>/aerial/media.json.
// A course whose photos are not in the repo (data/aerial-courses.json, photosInRepo false): they wait on the branch aerial-photos, one folder a
// course, and AERIAL_PHOTOS says where that branch was checked out.
// usage: WIX_API_KEY=... [AERIAL_PHOTOS=<folder>] node scripts/course-photos.mjs <course> [<course> ...] [--dry]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { SITE_ID, sha256 } from './media-sync.mjs';
const API = 'https://www.wixapis.com/site-media/v1/', FOLDER = 'Hole map photos', root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const key = process.env.WIX_API_KEY, dry = process.argv.includes('--dry'), courses = process.argv.slice(2).filter(a => !a.startsWith('--')), from = process.env.AERIAL_PHOTOS || '';
if (!key) { console.log('::error::WIX_API_KEY is not set; nothing uploaded.'); process.exit(1); }
const isPhoto = f => /^hole-\d\d\.jpg$/.test(f), dirOf = c => [from && path.join(from, c), path.join(root, 'data', c, 'aerial')].find(d => d && fs.existsSync(d) && fs.readdirSync(d).some(isPhoto));
for (const c of courses) if (!/^[a-z0-9-]+$/.test(c) || !dirOf(c)) { console.log('::error::No such course, or no photos: ' + c); process.exit(1); }
if (!courses.length) { console.log('::error::Name a course.'); process.exit(1); }
const req = async (method, url, body) => { const r = await fetch(url, { method, headers: { Authorization: key, 'wix-site-id': SITE_ID, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), t = await r.text(); if (!r.ok) throw new Error(r.status + ' ' + t.replace(/\s+/g, ' ').slice(0, 140)); return t ? JSON.parse(t) : {}; };
const idOf = f => { const u = String((f && f.media && f.media.image && f.media.image.image && f.media.image.image.url) || (f && f.url) || ''), m = u.match(/\/media\/([^/?#]+)/); return m ? m[1] : String((f && f.id) || ''); };
const folders = (await req('GET', API + 'folders?parentFolderId=media-root&paging.limit=100')).folders || [];
let folder = folders.find(f => f.displayName === FOLDER && (!f.state || f.state === 'OK'));
if (!folder) { if (dry) console.log('would make folder: ' + FOLDER); else { folder = (await req('POST', API + 'folders', { displayName: FOLDER, parentFolderId: 'media-root' })).folder; console.log('made folder: ' + FOLDER); } }
const there = new Map();
if (folder) for (let next = '', i = 0; i < 100; i++) { const r = await req('GET', API + 'files?parentFolderId=' + encodeURIComponent(folder.id) + '&paging.limit=100' + (next ? '&paging.cursor=' + encodeURIComponent(next) : '')); for (const f of r.files || []) there.set(f.displayName, f); next = ((r.nextCursor || {}).cursors || {}).next || ''; if (!next || !(r.files || []).length) break; }
console.log('in the folder now: ' + there.size);
let bad = 0;
// four at a time: one by one, 32 courses take 25 minutes
const jobs = courses.flatMap(course => fs.readdirSync(dirOf(course)).filter(isPhoto).sort().map(n => [course, n]));
const one = async ([course, n]) => {
  const buf = fs.readFileSync(path.join(dirOf(course), n)), hole = n.slice(5, 7), name = `${course}-hole-${hole}-${sha256(buf).slice(0, 8)}.jpg`;
  if (there.has(name)) { console.log('PHOTO', course, hole, idOf(there.get(name)), 'already there'); return; }
  if (dry) { console.log('would upload: ' + name + ' (' + Math.round(buf.length / 1000) + ' KB)'); return; }
  try {
    const g = await req('POST', API + 'files/generate-upload-url', { mimeType: 'image/jpeg', fileName: name, sizeInBytes: String(buf.length), parentFolderId: folder.id, private: false });
    const r = await fetch(g.uploadUrl + (g.uploadUrl.includes('?') ? '&' : '?') + 'filename=' + encodeURIComponent(name), { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: buf }), t = await r.text();
    if (!r.ok) throw new Error('upload ' + r.status + ' ' + t.slice(0, 120)); console.log('PHOTO', course, hole, idOf((JSON.parse(t) || {}).file), 'uploaded');
  } catch (e) { bad++; console.log('FAIL ' + name + ': ' + String(e.message || e).replace(/https?:\/\/\S+/g, '[link]').slice(0, 160)); }
};
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await one(jobs.shift()); }));
console.log((dry ? 'DRY RUN, nothing written. ' : '') + 'failures: ' + bad); process.exit(bad ? 1 : 0);
