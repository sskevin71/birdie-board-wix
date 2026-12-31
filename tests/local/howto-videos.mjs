// How-to videos (Kevin, Dec 15 2026): the list (src/backend/howToVideos.js) and the repo's media sync (scripts/media-sync.mjs),
// with a made-up Media Manager. No browser, no network. usage: node tests/local/howto-videos.mjs
import { MEMBER_VIDEOS, BOARD_VIDEOS, TRIP_VIDEOS, HOWTO_FOLDERS, BOARD_PARTS, mediaName, keyOfName, pickFiles, screenList, videosFor } from '../../src/backend/howToVideos.js';
import { run, sha256 } from '../../scripts/media-sync.mjs';
import fs from 'fs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(MEMBER_VIDEOS.filter(v => !v.unlisted).length === 7 && MEMBER_VIDEOS.length === 8 && BOARD_VIDEOS.length === 22, 'seven member videos, one unlisted for the membership director, and the board\'s 22');
ok(BOARD_VIDEOS.map(v => v.n).join() === Array.from({ length: 22 }, (_, i) => i + 1).join(), 'board videos numbered 1 to 22 in order');
ok(new Set([...MEMBER_VIDEOS, ...BOARD_VIDEOS].map(v => v.key)).size === 30, 'every key is different');
ok(!MEMBER_VIDEOS.some(m => BOARD_VIDEOS.some(b => b.key === m.key)) && MEMBER_VIDEOS.every(v => v.key[0] === 'm') && BOARD_VIDEOS.every(v => v.key[0] === 'b'), 'member and board keys never cross');
ok(['b14-handicap-chairman', 'b19-treasurer', 'b20-food-and-beverage'].every(k => BOARD_VIDEOS.some(v => v.key === k)), 'Handicap Chairman, Treasurer and Food & beverage videos are on the board list');
ok(!/Lashbrook|Southern|Zip|Rodgers/i.test(JSON.stringify(BOARD_PARTS)), 'no board member is named on the screen');
ok(mediaName('b19-treasurer', 'ABCDEF0123456789') === 'b19-treasurer-abcdef01.mp4' && keyOfName('b19-treasurer-abcdef01.mp4') === 'b19-treasurer' && keyOfName('other.mp4') === '' && keyOfName('b19-treasurer.mp4') === '', 'file names: key + 8 hex');
const files = [{ originalFileName: 'm-log-in-11111111.mp4', _createdDate: '2026-12-15T10:00:00Z', fileUrl: 'old' }, { originalFileName: 'm-log-in-22222222.mp4', _createdDate: '2026-12-15T12:00:00Z', fileUrl: 'new' },
  { originalFileName: 'b19-treasurer-33333333.mp4', _createdDate: '2026-12-15T12:00:00Z', fileUrl: 'b' }, { originalFileName: 'random.mp4', fileUrl: 'r' }];
const pm = pickFiles(files, 'members'), pb = pickFiles(files, 'board');
ok(pm['m-log-in'].fileUrl === 'new' && !pm['b19-treasurer'] && Object.keys(pm).length === 1, 'members: newest file per video, board files never picked');
ok(pb['b19-treasurer'].fileUrl === 'b' && Object.keys(pb).length === 1, 'board: only board files');
const sl = screenList('members', pm);
ok(sl.total === 7 && !JSON.stringify(sl).includes('m-confirm-member') && sl.ready === 1 && sl.parts[0].videos[0].ready && sl.parts[0].videos[0].length === '1:18' && sl.parts[0].videos[1].n === 2, 'member screen list: ready flag, length, numbers');
const sb = screenList('board', {});
ok(sb.parts.map(p => p.part).join('|') === 'Set up a tournament|The week before|Tournament day|Board jobs|Keeping score|New members' && sb.total === 22 && sb.ready === 0, 'board screen list: four parts, nothing ready yet');
ok(screenList('nobody', pm).total === 0 && videosFor('x').length === 0, 'unknown side gets nothing');
// media sync with a made-up Media Manager
const disk = {}; const fileOf = (side, key) => '/m/' + side + '/' + key + '.mp4';
for (const v of MEMBER_VIDEOS) disk[fileOf('members', v.key)] = Buffer.from('member ' + v.key);
for (const k of ['b14-handicap-chairman', 'b19-treasurer', 'b20-food-and-beverage']) disk[fileOf('board', k)] = Buffer.from('board ' + k);
function site(folders, existing) {
  const calls = [], puts = [];
  const req = async (m, url, body) => { calls.push([m, url.replace('https://www.wixapis.com/site-media/v1/', ''), body]);
    if (m === 'GET' && /^https:\/\/www\.wixapis\.com\/site-media\/v1\/folders\?/.test(url)) return { folders };
    if (m === 'POST' && /folders$/.test(url)) { const f = { id: 'f' + folders.length, displayName: body.displayName }; folders.push(f); return { folder: f }; }
    if (m === 'GET' && /files\?parentFolderId=/.test(url)) return { files: existing };
    if (m === 'POST' && /generate-upload-url$/.test(url)) return { uploadUrl: 'https://upload.example/u?token=SECRET' };
    throw new Error('unexpected ' + m + ' ' + url); };
  const put = async (u, buf, mime, name) => { puts.push({ u, mime, name, len: buf.length }); };
  return { req, put, calls, puts };
}
let s = site([], []);
let r = await run({ dir: '/m', req: s.req, put: s.put, read: f => disk[f], exists: f => !!disk[f] });
ok(s.calls.filter(c => c[0] === 'POST' && c[1] === 'folders').map(c => c[2].displayName).join('|') === 'How-to videos - members|How-to videos - board|How-to videos - trips', 'makes the three folders when missing');
ok(r.uploaded === 11 && r.missing === 36 && r.failed === 0, 'uploads the 11 files it has, lists the 36 still to come ' + JSON.stringify([r.uploaded, r.missing, r.failed]));
const gens = s.calls.filter(c => /generate-upload-url/.test(c[1])).map(c => c[2]);
ok(gens.filter(g => g.private).length === 3 && gens.filter(g => g.private).every(g => /^b/.test(g.fileName)) && gens.filter(g => !g.private).every(g => /^m/.test(g.fileName)), 'board videos private, member videos public');
ok(gens.every(g => g.mimeType === 'video/mp4' && g.fileName === mediaName(g.fileName.replace(/-[0-9a-f]{8}\.mp4$/, ''), sha256(disk[fileOf(/^b/.test(g.fileName) ? 'board' : 'members', g.fileName.replace(/-[0-9a-f]{8}\.mp4$/, ''))]))), 'each upload is named by its sha256');
ok(!r.lines.some(l => /https?:|SECRET|token/i.test(l)), 'log lines carry no links');
const existing = gens.map(g => ({ displayName: g.fileName }));
s = site([{ id: 'a', displayName: 'How-to videos - members', state: 'OK' }, { id: 'b', displayName: 'How-to videos - board', state: 'OK' }, { id: 't', displayName: 'How-to videos - trips', state: 'OK' }], existing);
r = await run({ dir: '/m', req: s.req, put: s.put, read: f => disk[f], exists: f => !!disk[f] });
ok(r.uploaded === 0 && r.have === 11 && !s.calls.some(c => c[0] === 'POST'), 'second run: nothing new, nothing written');
disk[fileOf('board', 'b19-treasurer')] = Buffer.from('board treasurer re-cut');
s = site([{ id: 'a', displayName: 'How-to videos - members' }, { id: 'b', displayName: 'How-to videos - board' }], existing);
r = await run({ dir: '/m', req: s.req, put: s.put, read: f => disk[f], exists: f => !!disk[f] });
ok(r.uploaded === 1 && /b19-treasurer/.test(s.puts[0].name), 'a re-cut video uploads again under a new name');
s = site([], []);
r = await run({ dir: '/m', req: s.req, put: s.put, dry: true, read: f => disk[f], exists: f => !!disk[f] });
ok(!s.calls.some(c => c[0] !== 'GET') && !s.puts.length && r.lines.filter(l => /^would upload/.test(l)).length === 11, 'dry run writes nothing');
// the trip organizer's videos (Kevin, Dec 31 2026) and the page they are on
const { tripVideosHtml, tripVideosCss, playUrl } = await import('../../src/backend/tripVideosPage.js');
ok(TRIP_VIDEOS.length === 17 && TRIP_VIDEOS.map(v => v.n).join() === Array.from({ length: 17 }, (_, i) => i + 1).join() && TRIP_VIDEOS.every(v => v.key[0] === 't' && v.secs < 60), 'seventeen trip videos in order, each under a minute');
ok(new Set([...MEMBER_VIDEOS, ...BOARD_VIDEOS, ...TRIP_VIDEOS].map(v => v.key)).size === 47, 'trip keys never cross the others');
const tf = Object.fromEntries(TRIP_VIDEOS.slice(1).map(v => [v.key, {}])), th = tripVideosHtml({ list: screenList('trips', tf), keep: 'a=1' });
ok((th.match(/href="\/_functions\/tripVideo\/t[0-9a-z-]+\?a=1"/g) || []).length === 16 && /Log in for the first time<\/b><small>Coming soon/.test(th), 'the page links each video that is there and says Coming soon for one that is not');
ok(!/<style|<script|style=/.test(th) && /href="\/_functions\/tripVideosCss\?a=1"/.test(th) && /noindex/.test(th) && tripVideosCss().length > 500, 'no inline style or script (Wix blocks them), its style is its own file, left out of search');
ok(!/[$]|undefined|Coming soon/.test(tripVideosHtml({ list: screenList('trips', Object.fromEntries(TRIP_VIDEOS.map(v => [v.key, {}]))) })), 'all 17 there: no price, no gap');
const hf = fs.readFileSync(new URL('../../src/backend/http-functions.js', import.meta.url), 'utf8');
ok(/export async function get_tripVideos\(/.test(hf) && /export function get_tripVideosCss\(/.test(hf) && /TRIP_VIDEOS\.some\(v => v\.key === key\)\) return notFound/.test(hf) && /howToLink\('trips', key, true\)/.test(hf), 'only a trip video is ever opened without a log-in');
ok(playUrl('wix:video://v1/9c35bb_00aa11bb22cc/t01-log-in-1.mp4#posterUri=x&posterWidth=1') === 'https://video.wixstatic.com/video/9c35bb_00aa11bb22cc/file' && playUrl('wix:document://v1/x/y.pdf') === '' && playUrl('') === '', 'a tapped trip video opens where it plays, not where it downloads');
console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
