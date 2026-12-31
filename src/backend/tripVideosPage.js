// How-to videos for someone who runs a golf trip (Kevin, Dec 31 2026), drawn on the server: /_functions/tripVideos.
// Each title opens the video itself (/_functions/tripVideo/<key> sends the phone on to the file), so it plays on any phone with no log-in
// and nothing on the page needs a script (Wix's rule for these pages blocks scripts and inline styles; see get_demo in http-functions.js).
// The list is backend/howToVideos.js. Search engines are asked to leave the page out.
export const TRIP_VIDEOS_PATH = '/_functions/tripVideos';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The address that plays a video on the phone. Wix's own download link says "save this file", so a tapped video asked to be downloaded
    instead of playing (seen live Dec 31 2026). '' when the file is not a Wix video. */
export const playUrl = fileUrl => { const m = /^wix:video:\/\/v1\/([A-Za-z0-9_~.-]+)\//.exec(String(fileUrl || '')); return m ? 'https://video.wixstatic.com/video/' + m[1].replace(/\.mp4$/i, '') + '/file' : ''; };

/** The page. list = screenList('trips', files); keep = a preview link's own query, already escaped. */
export function tripVideosHtml({ list, keep = '' }) {
  const q = keep ? '?' + keep : '';
  const row = v => v.ready ? '<li><a href="/_functions/tripVideo/' + v.key + q + '"><span class="pl" aria-hidden="true">▶</span><span class="tx"><b>' + v.n + '. ' + esc(v.title) + '</b><small>' + esc(v.about) + '</small></span><span class="ln">' + esc(v.length) + '</span></a></li>'
    : '<li><span class="off"><span class="tx"><b>' + v.n + '. ' + esc(v.title) + '</b><small>Coming soon</small></span></span></li>';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>How-to videos for your golf trip | Birdie Board Solutions</title><meta name="robots" content="noindex,nofollow">' +
    '<link rel="stylesheet" href="/_functions/tripVideosCss' + q + '"></head><body><header><a href="https://www.birdieboardsolutions.com/">Birdie Board Solutions</a></header><main><h1>How-to videos</h1><p>Each one is under a minute. Tap one to play it.</p>' +
    list.parts.map(p => '<h2>' + esc(p.part) + '</h2><ul>' + p.videos.map(row).join('') + '</ul>').join('') +
    '<p class="go"><a href="https://www.birdieboardsolutions.com/members?club=sterling-mga">Go to the log-in page</a></p></main></body></html>';
}
export const tripVideosCss = () => `*{box-sizing:border-box}
body{margin:0;background:#F8F6EF;color:#1B1F24;font:18px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
header{background:#0B1F33;border-bottom:3px solid #C9A86A;padding:10px 16px}
header a{color:#F8F6EF;font-weight:800;text-decoration:none;display:inline-block;min-height:44px;line-height:44px}
main{max-width:720px;margin:0 auto;padding:16px 16px 40px}
h1{font-size:28px;line-height:1.2;margin:6px 0;color:#0B1F33}p{margin:0 0 12px}h2{font-size:20px;margin:24px 0 8px;color:#0B1F33}
ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
li a,.off{display:flex;align-items:center;gap:14px;min-height:64px;padding:12px 14px;background:#fff;border:1.5px solid #0B1F33;border-left:6px solid #C9A86A;border-radius:12px;color:#0B1F33;text-decoration:none}
.off{border-color:#c9c4b5;color:#5b6470}
.pl{flex:0 0 40px;height:40px;border-radius:50%;background:#0B1F33;color:#fff;display:flex;align-items:center;justify-content:center;font-size:16px}
.tx{flex:1;min-width:0}.tx b{display:block;font-size:19px;line-height:1.25}.tx small{display:block;font-size:16px;color:#3d4652}
.ln{font-size:16px;color:#3d4652}a:focus-visible{outline:3px solid #C9A86A;outline-offset:2px}
.go{margin-top:28px}.go a{display:flex;align-items:center;justify-content:center;min-height:56px;padding:10px 16px;background:#0B1F33;color:#fff;border-radius:12px;font-weight:700;text-decoration:none}
`;
