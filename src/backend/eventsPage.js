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

// B125 piece 3 (Dec 1 list): the page in Spanish (?lang=es) and French (?lang=fr), as the golf basics pages.
// Only the page's own words and the dates change; what organizers typed (event names, places, charity, type) is shown as they wrote it.
export const EVENTS_LANGS = ['en', 'es', 'fr'];
const LANG_NAMES = [['en', 'English'], ['es', 'Español'], ['fr', 'Français']];
const DATES = {
    es: { mon: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], day: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] },
    fr: { mon: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], day: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'] },
};
export const EVENTS_TR = {
    es: {
        'Language': 'Idioma',
        'Golf events you can join | Birdie Board Solutions': 'Eventos de golf en los que puede jugar | Birdie Board Solutions',
        'Upcoming golf tournaments, charity scrambles and outings open to players, listed by their organizers on Birdie Board Solutions.': 'Próximos torneos de golf, scrambles benéficos y salidas abiertas a jugadores, publicados por sus organizadores en Birdie Board Solutions.',
        'Golf events you can join': 'Eventos de golf en los que puede jugar',
        'Tournaments, charity scrambles and outings whose organizers chose to list them here.': 'Torneos, scrambles benéficos y salidas cuyos organizadores decidieron publicarlos aquí.',
        'No public events are listed right now. Check back soon.': 'Ahora mismo no hay eventos públicos. Vuelva pronto.',
        'Running an event?': '¿Organiza un evento?',
        'Events on this site are private unless the organizer lists them. Organizers:': 'Los eventos de este sitio son privados salvo que el organizador los publique. Organizadores:',
        'My Event Center → your event →': 'My Event Center → su evento →',
        'Public listing': 'Public listing',
        '→ Make my event public. Only the name, date, course, your group, the charity and how to register are shown; players, scores and contact details never are.': '→ Make my event public (el sitio de organizadores está en inglés). Solo se muestran el nombre, la fecha, el campo, su grupo, la causa benéfica y cómo inscribirse; nunca los jugadores, los resultados ni los datos de contacto.',
        'See a live demo event ›': 'Ver un evento de demostración en vivo ›',
        'My Event Center ›': 'My Event Center ›',
        'Golf event': 'Evento de golf',
        'Date to be set': 'Fecha por confirmar',
        'Run by': 'Organiza',
        'Benefits': 'A beneficio de',
        'To play, ask': 'Para jugar, consulte a',
        'the organizer': 'el organizador',
        'Event page and sign-up ›': 'Página del evento e inscripción ›',
        'Details and sign-up ↗': 'Detalles e inscripción ↗',
    },
    fr: {
        'Language': 'Langue',
        'Golf events you can join | Birdie Board Solutions': 'Tournois de golf ouverts aux joueurs | Birdie Board Solutions',
        'Upcoming golf tournaments, charity scrambles and outings open to players, listed by their organizers on Birdie Board Solutions.': 'Prochains tournois de golf, scrambles caritatifs et sorties ouverts aux joueurs, publiés par leurs organisateurs sur Birdie Board Solutions.',
        'Golf events you can join': 'Tournois de golf ouverts aux joueurs',
        'Tournaments, charity scrambles and outings whose organizers chose to list them here.': 'Tournois, scrambles caritatifs et sorties que leurs organisateurs ont choisi de publier ici.',
        'No public events are listed right now. Check back soon.': 'Aucun événement public pour le moment. Revenez bientôt.',
        'Running an event?': 'Vous organisez un événement ?',
        'Events on this site are private unless the organizer lists them. Organizers:': 'Les événements de ce site sont privés sauf si l’organisateur les publie. Organisateurs :',
        'My Event Center → your event →': 'My Event Center → votre événement →',
        'Public listing': 'Public listing',
        '→ Make my event public. Only the name, date, course, your group, the charity and how to register are shown; players, scores and contact details never are.': '→ Make my event public (l’espace organisateurs est en anglais). Seuls le nom, la date, le parcours, votre groupe, l’œuvre caritative et la façon de s’inscrire sont affichés ; jamais les joueurs, les scores ni les coordonnées.',
        'See a live demo event ›': 'Voir un événement de démonstration en direct ›',
        'My Event Center ›': 'My Event Center ›',
        'Golf event': 'Événement de golf',
        'Date to be set': 'Date à confirmer',
        'Run by': 'Organisé par',
        'Benefits': 'Au profit de',
        'To play, ask': 'Pour jouer, contactez',
        'the organizer': 'l’organisateur',
        'Event page and sign-up ›': 'Page de l’événement et inscription ›',
        'Details and sign-up ↗': 'Détails et inscription ↗',
    },
};
let L = 'en';
const T = (s) => (L !== 'en' && EVENTS_TR[L] && EVENTS_TR[L][s]) || s;
/** Every English line the page uses (the test checks each has Spanish and French). */
export function eventsStrings() { return Object.keys(EVENTS_TR.es); }

function day(ymd) {
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ''));
    if (!m && ymd) { const t = new Date(ymd); if (!isNaN(t)) m = [0, t.getUTCFullYear(), String(t.getUTCMonth() + 1), String(t.getUTCDate())]; }
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return { y: +m[1], mo: +m[2] - 1, d: +m[3], wd: d.getUTCDay() };
}
export function dateText(start, end, lang) {
    const a = day(start), b = day(end);
    const D = DATES[lang];
    if (!a) return D ? EVENTS_TR[lang]['Date to be set'] : 'Date to be set';
    const one = D ? (x, yr) => D.day[x.wd] + ' ' + x.d + ' ' + D.mon[x.mo] + (yr ? ' ' + x.y : '')
        : (x, yr) => DAY[x.wd] + ', ' + MON[x.mo] + ' ' + x.d + (yr ? ', ' + x.y : '');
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
    let how = e.howToRegister || (url ? '' : (e.organizer ? 'To play, ask ' + e.organizer : ''));
    if (L !== 'en' && /^To play, ask /.test(how)) { const who = how.slice(13); how = T('To play, ask') + ' ' + (who === 'the organizer' ? T('the organizer') : who); }
    const charityLine = e.charity ? '<p class="ch">' + esc(T('Benefits')) + ' <b>' + esc(e.charity) + '</b></p>' : '';
    const desc = !e.listed && e.description ? '<p class="ds">' + esc(String(e.description).slice(0, 280)) + '</p>' : '';
    return '<li class="ev"><h2>' + esc(e.title || T('Golf event')) + '</h2>' +
        '<p class="dt">' + esc(dateText(e.startDate, e.endDate, L)) + (e.startTime ? ' · ' + esc(e.startTime) : '') + '</p>' +
        (where ? '<p class="wh">' + esc(where) + '</p>' : '') +
        (e.organizer ? '<p class="og">' + esc(T('Run by')) + ' ' + esc(e.organizer) + '</p>' : '') + charityLine + desc +
        (chips ? '<p class="chips">' + chips + '</p>' : '') +
        (url ? '<a class="go" href="' + esc(url) + '"' + (own ? '' : ' rel="nofollow noopener"') + '>' + esc(T(own ? 'Event page and sign-up ›' : 'Details and sign-up ↗')) + '</a>'
            : (how ? '<p class="hw">' + esc(how) + '</p>' : '')) +
        '</li>';
}

const qs = (keep, lang) => { const q = [keep, lang && lang !== 'en' ? 'lang=' + lang : ''].filter(Boolean).join('&amp;'); return q ? '?' + q : ''; };

/** events: the publicEvents list (already upcoming only and in order). keep: query string for the style address (previews). lang: 'es' | 'fr', else English. */
export function eventsHtml(opts) {
    const o = opts || {};
    L = o.lang === 'es' || o.lang === 'fr' ? o.lang : 'en';
    const keep = o.keep || '';
    const list = Array.isArray(o.events) ? o.events.slice(0, 200) : [];
    const title = T('Golf events you can join | Birdie Board Solutions');
    const desc = T('Upcoming golf tournaments, charity scrambles and outings open to players, listed by their organizers on Birdie Board Solutions.');
    const alt = SITE + EVENTS_PATH;
    const canon = alt + (L !== 'en' ? '?lang=' + L : '');
    const bar = '<nav class="lang" aria-label="' + esc(T('Language')) + '">' +
        LANG_NAMES.map(([c, n]) => { const t = '<span class="ln">' + n + '</span><span class="lc" aria-hidden="true">' + c.toUpperCase() + '</span>';
            return c === L ? '<span class="on" lang="' + c + '" aria-label="' + n + '">' + t + '</span>'
                : '<a lang="' + c + '" hreflang="' + c + '" aria-label="' + n + '" href="' + EVENTS_PATH + qs(keep, c) + '">' + t + '</a>'; }).join('') + '</nav>';
    const body = '<header class="top"><a class="brand" href="' + SITE + '/">Birdie Board Solutions</a>' + bar + '</header>' +
        '<main class="wrap"><h1>' + esc(T('Golf events you can join')) + '</h1>' +
        '<p class="lead">' + esc(T('Tournaments, charity scrambles and outings whose organizers chose to list them here.')) + '</p>' +
        (list.length ? '<ul class="list">' + list.map(card).join('') + '</ul>'
            : '<p class="none">' + esc(T('No public events are listed right now. Check back soon.')) + '</p>') +
        '<section class="org"><h2>' + esc(T('Running an event?')) + '</h2><p>' + esc(T('Events on this site are private unless the organizer lists them. Organizers:')) + ' ' + esc(T('My Event Center → your event →')) + ' <b>' + esc(T('Public listing')) + '</b> ' + esc(T('→ Make my event public. Only the name, date, course, your group, the charity and how to register are shown; players, scores and contact details never are.')) + '</p>' +
        '<p><a href="' + SITE + '/_functions/demo' + (L !== 'en' ? '?lang=' + L : '') + '">' + esc(T('See a live demo event ›')) + '</a> · <a href="' + SITE + '/dashboard">' + esc(T('My Event Center ›')) + '</a></p></section></main>' +
        '<footer class="ft">© Birdie Board Solutions</footer>';
    return '<!doctype html><html lang="' + L + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '"><meta name="robots" content="index,follow">' +
        '<link rel="canonical" href="' + canon + '">' +
        '<link rel="alternate" hreflang="en" href="' + alt + '"><link rel="alternate" hreflang="es" href="' + alt + '?lang=es"><link rel="alternate" hreflang="fr" href="' + alt + '?lang=fr"><link rel="alternate" hreflang="x-default" href="' + alt + '">' +
        '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + canon + '">' +
        '<link rel="stylesheet" href="/_functions/eventsCss' + (keep ? '?' + keep : '') + '"></head><body>' + body + '</body></html>';
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#F8F6EF;color:#1B1F24;font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:#0B1F33}
.top{background:#0B1F33;border-bottom:3px solid #C9A86A;padding:10px 16px}
.top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.top .brand{color:#F8F6EF;font-weight:800;text-decoration:none;font-size:18px;display:inline-block;min-height:44px;line-height:44px}
.lang{display:flex;gap:6px}
.lang a,.lang .on{display:inline-flex;align-items:center;min-height:44px;padding:0 12px;border-radius:10px;font-weight:700;color:#F8F6EF;text-decoration:none;border:1.5px solid #C9A86A}
.lang .on{background:#C9A86A;color:#0B1F33}
.lang .lc{display:none}
@media(max-width:519px){.lang .ln{display:none}.lang .lc{display:inline}.lang a,.lang .on{min-width:44px;justify-content:center;padding:0 8px}}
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
