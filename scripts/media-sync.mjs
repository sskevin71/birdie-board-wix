// Repo-to-Wix media sync for the how-to videos (Kevin, Dec 15 2026: how-to video sections on the Sterling MGA home and
// MGA Admin; all site changes go through the repo). Puts each video listed in src/backend/howToVideos.js into the site's
// Media Manager, in the folder for its side ("How-to videos - members" / "How-to videos - board"), as
// <key>-<first 8 of the file's sha256>.mp4. A file already there under that name is left alone, so running it again does
// nothing; a re-cut video gets a new name and the site plays the newest. Member videos are public files; board videos are
// private files (the site opens them only for board members, through a short-lived link). Never deletes anything.
// The video files live on branch `howto-media` (media/members/<key>.mp4, media/board/<key>.mp4), not on main.
// Logs video keys and counts only (this repo and its Action logs are public), never links.
// usage: WIX_API_KEY=... node scripts/media-sync.mjs <media dir> [--dry]
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { pathToFileURL } from 'url';
import { HOWTO_FOLDERS, videosFor, mediaName } from '../src/backend/howToVideos.js';

export const SITE_ID = 'd4c74191-75fd-4a99-9b0f-b807d3e5c836'; // My Site 3 (BUILD-AGENT.md)
const MEDIA = 'https://www.wixapis.com/site-media/v1/';
export const SIDES = ['members', 'board', 'trips'];

export const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');

/** One pass. req(method, url, body) -> parsed JSON; put(uploadUrl, buffer, mime) uploads the bytes. */
export async function run({ dir, req, put, dry, read = f => fs.readFileSync(f), exists = f => fs.existsSync(f) }) {
  const lines = []; let uploaded = 0, failed = 0, have = 0, missing = 0;
  const top = await req('GET', MEDIA + 'folders?parentFolderId=media-root&paging.limit=100');
  const folders = (top && top.folders) || [];
  for (const side of SIDES) {
    const want = HOWTO_FOLDERS[side];
    let folder = folders.find(f => f.displayName === want && (!f.state || f.state === 'OK'));
    if (!folder) {
      if (dry) { lines.push('would make folder: ' + want); folder = { id: '' }; }
      else { const r = await req('POST', MEDIA + 'folders', { displayName: want, parentFolderId: 'media-root' }); folder = r.folder; lines.push('made folder: ' + want); }
    }
    let names = new Set();
    if (folder.id) {
      const r = await req('GET', MEDIA + 'files?parentFolderId=' + encodeURIComponent(folder.id) + '&paging.limit=100');
      names = new Set(((r && r.files) || []).map(f => f.displayName));
    }
    for (const v of videosFor(side)) {
      const file = path.join(dir, side, v.key + '.mp4');
      if (!exists(file)) { missing++; lines.push('no file yet: ' + side + '/' + v.key); continue; }
      const buf = read(file), name = mediaName(v.key, sha256(buf));
      if (names.has(name)) { have++; lines.push('already there: ' + side + '/' + v.key); continue; }
      if (dry) { lines.push('would upload: ' + side + '/' + v.key + ' (' + Math.round(buf.length / 1e5) / 10 + ' MB)'); continue; }
      try {
        const g = await req('POST', MEDIA + 'files/generate-upload-url', { mimeType: 'video/mp4', fileName: name, sizeInBytes: String(buf.length), parentFolderId: folder.id, private: side === 'board' });
        if (!g || !g.uploadUrl) throw new Error('no upload link');
        await put(g.uploadUrl, buf, 'video/mp4', name);
        uploaded++; lines.push('uploaded: ' + side + '/' + v.key + (side === 'board' ? ' (private)' : ''));
      } catch (e) { failed++; lines.push('FAIL ' + side + '/' + v.key + ': ' + String(e.message || e).replace(/https?:\/\/\S+/g, '[link]').slice(0, 160)); }
    }
  }
  return { lines, uploaded, failed, have, missing };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.WIX_API_KEY, dry = process.argv.includes('--dry');
  const dir = process.argv.slice(2).find(a => !a.startsWith('--'));
  if (!key) { console.log('::error::WIX_API_KEY is not set; nothing synced.'); process.exit(1); }
  if (!dir || !fs.existsSync(dir)) { console.log('::error::No media folder given (the checkout of branch howto-media).'); process.exit(1); }
  const req = async (method, url, body) => {
    const r = await fetch(url, { method, headers: { Authorization: key, 'wix-site-id': SITE_ID, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text();
    if (!r.ok) throw new Error(r.status + ' ' + t.replace(/\s+/g, ' ').slice(0, 140));
    return t ? JSON.parse(t) : {};
  };
  const put = async (uploadUrl, buf, mime, name) => {
    const u = uploadUrl + (uploadUrl.includes('?') ? '&' : '?') + 'filename=' + encodeURIComponent(name);
    const r = await fetch(u, { method: 'PUT', headers: { 'Content-Type': mime }, body: buf });
    if (!r.ok) throw new Error('upload ' + r.status + ' ' + (await r.text()).replace(/\s+/g, ' ').slice(0, 120));
  };
  const out = await run({ dir, req, put, dry });
  out.lines.forEach(l => console.log(l));
  const sum = (dry ? 'DRY RUN, nothing written. ' : '') + `uploaded: ${out.uploaded}, already there: ${out.have}, no file yet: ${out.missing}, failures: ${out.failed}`;
  console.log(sum);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### How-to videos media sync' + (dry ? ' (dry run)' : '') + '\n' + out.lines.map(l => '- ' + l).join('\n') + '\n\n' + sum + '\n');
  process.exit(out.failed ? 1 : 0);
}
