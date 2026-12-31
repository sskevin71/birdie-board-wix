// How-to videos (Kevin, Dec 15 2026): finds the video files the repo's media sync put in the Media Manager and makes a
// short-lived link to play one. Who may see which side is checked by the callers (mga.web.js for members,
// board.web.js for the board) before anything here runs. The list itself is in backend/howToVideos.js.
import { mediaManager } from 'wix-media-backend';
import { HOWTO_FOLDERS, pickFiles, screenList } from 'backend/howToVideos';
import { playUrl } from 'backend/tripVideosPage';

const CACHE_MS = 5 * 60 * 1000;
const _cache = {};

const folderId = f => (f && (f.folderId || f._id || f.id)) || '';
const folderName = f => String((f && (f.folderName || f.displayName || f.name)) || '');

async function filesIn(side) {
  const want = HOWTO_FOLDERS[side]; if (!want) return [];
  const c = _cache[side]; if (c && Date.now() - c.at < CACHE_MS) return c.files;
  let folders = [];
  try { folders = await mediaManager.listFolders({}, undefined, { limit: 100 }); } catch (e) { folders = []; }
  const f = (folders || []).find(x => folderName(x) === want);
  let files = [];
  if (f) {
    const id = folderId(f), seen = new Set();
    // public (members) and private (board) files: ask for both so neither is missed
    for (const filt of [{ parentFolderId: id }, { parentFolderId: id, isPrivate: true }, { parentFolderId: id, isPrivate: false }]) {
      let got = [];
      try { got = await mediaManager.listFiles(filt, { order: 'desc', field: '_createdDate' }, { limit: 100 }); } catch (e) { got = []; }
      for (const x of got || []) { const k = x.fileUrl || x._id || x.originalFileName; if (k && !seen.has(k)) { seen.add(k); files.push(x); } }
    }
  }
  _cache[side] = { at: Date.now(), files };
  return files;
}

/** The screen list for one side, each video marked ready when its file is in the Media Manager. */
export async function howToList(side) {
  const files = await filesIn(side);
  return screenList(side, pickFiles(files, side));
}

/** A link to play one video of that side, good for two hours, or an error the screen shows. */
export async function howToLink(side, key, play) { // play: the open address that plays on tap (the trip videos, which need no log-in)
  let have = pickFiles(await filesIn(side), side);
  if (!have[key]) { delete _cache[side]; have = pickFiles(await filesIn(side), side); }
  const f = have[key];
  if (f && play && playUrl(f.fileUrl)) return { key, url: playUrl(f.fileUrl) };
  if (!f || !f.fileUrl) throw new Error('That video is not on the site yet.');
  const url = await mediaManager.getDownloadUrl(f.fileUrl, 120, undefined, 'inline');
  return { key, url };
}
