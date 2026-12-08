// B127 piece 2 (Dec 1 list): the public events page, drawn on the server at /_functions/events so it paints at once and
// search engines can read it (robots index,follow). Pure: no wix imports. Lists only what publicEvents already sends:
// the site's curated PublicEvents rows and events a group admin made public (backend/publicListing.js) — name, dates,
// course and place, organizer, the charity it benefits, how to register. Never players, scores, money or contact details.
// Wix blocks inline <style> and <script> on /_functions pages (B112): the style is its own file, /_functions/eventsCss;
// the page has no script at all.

const SITE = 'https://www.birdieboardsolutions.com';
export const EVENTS_PATH = '/_functions/events';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function day(ymd) {
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ''));
    if (!m && ymd) { const t = new Date(ymd); if (!isNaN(t)) m = [0, t.getUTCFullYear(), String(t.getUTCMonth() + 1), String(t.getUTCDate())]; }
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return { y: +m[1], mo: +m[2] - 1, d: +m[3], wd: d.getUTCDay() };
}
export function dateText(start, end) {
    const a = day(start), b = day(end);
    if (!a) return 'Date to be set';
    const one = (x, yr) => DAY[x.wd] + ', ' + MON[x.mo] + ' ' + x.d + (yr ? ', ' + x.y : '');
    if (!b || (b.y === a.y && b.mo === a.mo && b.d === a.d)) return one(a, true);
    return one(a, a.y !== b.y) + ' – ' + one(b, true);
}

function safeUrl(u) {
    const s = String(u || '').trim();
    return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : '';
}

function card(e) {
    const url = safeUrl(e.url);
    const own = url.startsWith(SITE + '/');
    const where = [e.venue, e.city, e.state].filter(Boolean).join(', ');
    const chips = [e.type, e.format].filter(Boolean).map(t => '<span class="chip">' + esc(t) + '</span>').join('');
    const how = e.howToRegister || (url ? '' : (e.organizer ? 'To play, ask ' + e.organizer : ''));
    const charityLine = e.charity ? '<p class="ch">Benefits <b>' + esc(e.charity) + '</b></p>' : '';
    const desc = !e.listed && e.description ? '<p class="ds">' + esc(String(e.description).slice(0, 280)) + '</p>' : '';
    return '<li class="ev"><h2>' + esc(e.title || 'Golf event') + '</h2>' +
        '<p class="dt">' + esc(dateText(e.startDate, e.endDate)) + (e.startTime ? ' · ' + esc(e.startTime) : '') + '</p>' +
        (where ? '<p class="wh">' + esc(where) + '</p>' : '') +
        (e.organizer ? '<p class="og">Run by ' + esc(e.organizer) + '</p>' : '') + charityLine + desc +
        (chips ? '<p class="chips">' + chips + '</p>' : '') +
        (url ? '<a class="go" href="' + esc(url) + '"' + (own ? '' : ' rel="nofollow noopener"') + '>' + (own ? 'Event page and sign-up ›' : 'Details and sign-up ↗') + '</a>'
            : (how ? '<p class="hw">' + esc(how) + '</p>' : '')) +
        '</li>';
}

/** events: the publicEvents list (already upcoming only and in order). keep: query string for the style address (previews). */
export function eventsHtml(opts) {
    const o = opts || {};
    const list = Array.isArray(o.events) ? o.events.slice(0, 200) : [];
    const title = 'Golf events you can join | Birdie Board Solutions';
    const desc = 'Upcoming golf tournaments, charity scrambles and outings open to players, listed by their organizers on Birdie Board Solutions.';
    const canon = SITE + EVENTS_PATH;
    const body = '<header class="top"><a class="brand" href="' + SITE + '/">Birdie Board Solutions</a></header>' +
        '<main class="wrap"><h1>Golf events you can join</h1>' +
        '<p class="lead">Tournaments, charity scrambles and outings whose organizers chose to list them here.</p>' +
        (list.length ? '<ul class="list">' + list.map(card).join('') + '</ul>'
            : '<p class="none">No public events are listed right now. Check back soon.</p>') +
        '<section class="org"><h2>Running an event?</h2><p>Events on this site are private unless the organizer lists them. Organizers: My Event Center → your event → <b>Public listing</b> → Make my event public. Only the name, date, course, your group, the charity and how to register are shown; players, scores and contact details never are.</p>' +
        '<p><a href="' + SITE + '/_functions/demo">See a live demo event ›</a> · <a href="' + SITE + '/dashboard">My Event Center ›</a></p></section></main>' +
        '<footer class="ft">© Birdie Board Solutions</footer>';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '"><meta name="robots" content="index,follow">' +
        '<link rel="canonical" href="' + canon + '"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + canon + '">' +
        '<link rel="stylesheet" href="/_functions/eventsCss' + (o.keep ? '?' + o.keep : '') + '"></head><body>' + body + '</body></html>';
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#F8F6EF;color:#1B1F24;font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:#0B1F33}
.top{background:#0B1F33;border-bottom:3px solid #C9A86A;padding:10px 16px}
.top .brand{color:#F8F6EF;font-weight:800;text-decoration:none;font-size:18px;display:inline-block;min-height:44px;line-height:44px}
.wrap{max-width:900px;margin:0 auto;padding:16px}
h1{font-size:26px;line-height:1.2;margin:4px 0 6px;color:#0B1F33}
.lead{margin:0 0 14px;color:#3d4652}
.list{list-style:none;margin:0;padding:0;display:grid;gap:12px}
@media(min-width:760px){.list{grid-template-columns:1fr 1fr}}
.ev{background:#fff;border:1.5px solid #d9d3c3;border-left:5px solid #C9A86A;border-radius:12px;padding:12px 14px}
.ev h2{font-size:19px;line-height:1.25;margin:0 0 4px;color:#0B1F33}
.ev p{margin:2px 0}
.dt{font-weight:700}
.wh,.og,.ds{color:#3d4652}
.ch b{color:#1F5E3A}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px!important}
.chip{font-size:16px;border:1px solid #0B1F33;border-radius:999px;padding:1px 10px;background:#F8F6EF}
.go{display:inline-flex;align-items:center;min-height:44px;margin-top:8px;padding:0 14px;border-radius:10px;background:#0B1F33;color:#F8F6EF;border:1.5px solid #C9A86A;font-weight:800;text-decoration:none}
.hw{font-weight:700;margin-top:8px!important}
.none{background:#fff;border:1.5px dashed #d9d3c3;border-radius:12px;padding:16px}
.org{margin-top:22px;padding:14px;border-radius:12px;background:#fff;border:1.5px solid #0B1F33}
.org h2{font-size:19px;margin:0 0 6px;color:#0B1F33}
.org a{display:inline-block;min-height:44px;line-height:44px;font-weight:700}
.ft{text-align:center;color:#3d4652;padding:18px 16px 28px}
`;
export function eventsCss() { return CSS; }
