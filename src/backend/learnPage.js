// B126 (Dec 1 list): Golf basics pages, drawn on the server at /_functions/learn so they paint at once and search engines
// can read them (robots index,follow). Pure: no wix imports. Four pages: parts of a course, clubs guide, 9 / 18 / par-3,
// golf lingo dictionary; /_functions/learn is the list of them. Plain English, one simple drawing per section.
// Wix blocks inline <style> and <script> on /_functions pages (B112): the style is its own file, /_functions/learnCss;
// the drawings are inline SVG with presentation attributes only (no style=""); sections open with <details> (no script).
// Only general golf facts (Rules of Golf: 14 clubs, red / yellow penalty areas, white out-of-bounds stakes); no club's
// own rules, no prices, no names of real people.

const SITE = 'https://www.birdieboardsolutions.com';
export const LEARN_PATH = '/_functions/learn';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- drawings (48 x 48, brand colours: navy #0B1F33, gold #C9A86A, green #2E7D4F, ivory #F8F6EF) ----
const svg = (inner, label) => '<svg class="ic" viewBox="0 0 48 48" width="48" height="48" role="img" aria-label="' + esc(label) + '">' + inner + '</svg>';
const G = '#2E7D4F', LG = '#7BBF6A', N = '#0B1F33', GO = '#C9A86A', SAND = '#E8D7A8', W = '#3D8FD1', R = '#C0392B';
const ICON = {
    tee: svg('<rect x="6" y="30" width="36" height="12" rx="3" fill="' + LG + '"/><rect x="21" y="18" width="6" height="14" fill="' + GO + '"/><circle cx="24" cy="13" r="6" fill="#fff" stroke="' + N + '" stroke-width="2"/>', 'Tee box'),
    fairway: svg('<path d="M10 44 C14 30 30 22 22 4 L34 4 C40 22 26 32 30 44 Z" fill="' + LG + '" stroke="' + G + '" stroke-width="2"/>', 'Fairway'),
    rough: svg('<path d="M4 42 L8 26 L12 42 M14 42 L18 22 L22 42 M24 42 L28 24 L32 42 M34 42 L38 20 L42 42" fill="none" stroke="' + G + '" stroke-width="3" stroke-linecap="round"/>', 'Rough'),
    bunker: svg('<ellipse cx="24" cy="30" rx="20" ry="11" fill="' + SAND + '" stroke="#B89A55" stroke-width="2"/><path d="M12 30 h24 M16 35 h16" stroke="#B89A55" stroke-width="2" stroke-linecap="round"/>', 'Bunker'),
    water: svg('<rect x="4" y="12" width="40" height="28" rx="12" fill="' + W + '"/><path d="M10 24 q4 -4 8 0 t8 0 t8 0 M12 32 q4 -4 8 0 t8 0" fill="none" stroke="#fff" stroke-width="2"/><rect x="5" y="4" width="3" height="12" fill="' + R + '"/><rect x="40" y="4" width="3" height="12" fill="#E2B007"/>', 'Penalty area'),
    green: svg('<ellipse cx="24" cy="34" rx="20" ry="10" fill="' + G + '"/><circle cx="28" cy="34" r="2.5" fill="' + N + '"/><path d="M28 34 V6" stroke="' + N + '" stroke-width="2"/><path d="M28 6 L40 10 L28 14 Z" fill="' + GO + '"/>', 'Green and flag'),
    ob: svg('<rect x="6" y="8" width="4" height="34" fill="#fff" stroke="' + N + '" stroke-width="1.5"/><rect x="22" y="8" width="4" height="34" fill="#fff" stroke="' + N + '" stroke-width="1.5"/><rect x="38" y="8" width="4" height="34" fill="#fff" stroke="' + N + '" stroke-width="1.5"/><path d="M4 42 H44" stroke="' + N + '" stroke-width="2"/>', 'White out-of-bounds stakes'),
    cart: svg('<rect x="6" y="18" width="30" height="14" rx="3" fill="' + N + '"/><path d="M10 18 V8 H34 V18" fill="none" stroke="' + N + '" stroke-width="3"/><circle cx="14" cy="36" r="5" fill="' + GO + '"/><circle cx="32" cy="36" r="5" fill="' + GO + '"/>', 'Golf cart'),
    driver: svg('<path d="M30 4 L16 34" stroke="' + N + '" stroke-width="3" stroke-linecap="round"/><ellipse cx="13" cy="38" rx="9" ry="6" fill="' + N + '"/><ellipse cx="11" cy="37" rx="3" ry="2" fill="' + GO + '"/>', 'Driver'),
    wood: svg('<path d="M32 4 L18 34" stroke="' + N + '" stroke-width="3" stroke-linecap="round"/><ellipse cx="15" cy="38" rx="7" ry="5" fill="' + GO + '" stroke="' + N + '" stroke-width="2"/>', 'Fairway wood'),
    hybrid: svg('<path d="M32 4 L20 34" stroke="' + N + '" stroke-width="3" stroke-linecap="round"/><path d="M10 34 Q16 30 24 34 Q22 42 12 42 Z" fill="' + N + '"/>', 'Hybrid'),
    iron: svg('<path d="M32 4 L22 34" stroke="' + N + '" stroke-width="3" stroke-linecap="round"/><path d="M10 34 H26 L24 42 H10 Z" fill="#9AA5B1" stroke="' + N + '" stroke-width="2"/>', 'Iron'),
    wedge: svg('<path d="M32 4 L22 32" stroke="' + N + '" stroke-width="3" stroke-linecap="round"/><path d="M10 30 L26 32 L22 44 H10 Z" fill="#9AA5B1" stroke="' + N + '" stroke-width="2"/><path d="M12 36 H22 M12 40 H21" stroke="' + N + '" stroke-width="1.5"/>', 'Wedge'),
    putter: svg('<path d="M30 4 L22 36" stroke="' + N + '" stroke-width="3" stroke-linecap="round"/><rect x="10" y="36" width="20" height="6" rx="2" fill="' + N + '"/>', 'Putter'),
    bag: svg('<rect x="14" y="14" width="20" height="30" rx="6" fill="' + N + '"/><path d="M18 14 V4 M24 14 V2 M30 14 V6" stroke="' + GO + '" stroke-width="3" stroke-linecap="round"/><rect x="18" y="22" width="12" height="8" rx="2" fill="' + GO + '"/>', 'Golf bag'),
    nine: svg('<circle cx="24" cy="24" r="19" fill="' + LG + '" stroke="' + G + '" stroke-width="2"/><text x="24" y="31" text-anchor="middle" font-size="20" font-weight="800" fill="' + N + '" font-family="Arial,sans-serif">9</text>', '9 holes'),
    eighteen: svg('<circle cx="24" cy="24" r="19" fill="' + G + '"/><text x="24" y="31" text-anchor="middle" font-size="18" font-weight="800" fill="#fff" font-family="Arial,sans-serif">18</text>', '18 holes'),
    par3: svg('<rect x="4" y="30" width="40" height="12" rx="6" fill="' + LG + '"/><circle cx="10" cy="36" r="3" fill="#fff" stroke="' + N + '" stroke-width="1.5"/><path d="M36 36 V10" stroke="' + N + '" stroke-width="2"/><path d="M36 10 L46 14 L36 18 Z" fill="' + GO + '"/><text x="20" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="' + N + '" font-family="Arial,sans-serif">P3</text>', 'Par-3 course'),
    clock: svg('<circle cx="24" cy="24" r="19" fill="#fff" stroke="' + N + '" stroke-width="3"/><path d="M24 12 V24 L32 30" stroke="' + N + '" stroke-width="3" stroke-linecap="round" fill="none"/>', 'Clock'),
    card: svg('<rect x="6" y="6" width="36" height="36" rx="4" fill="#fff" stroke="' + N + '" stroke-width="2"/><path d="M6 16 H42 M6 26 H42 M18 6 V42 M30 6 V42" stroke="' + N + '" stroke-width="1.5"/>', 'Scorecard'),
    talk: svg('<path d="M6 8 H42 V32 H20 L10 42 V32 H6 Z" fill="' + GO + '" stroke="' + N + '" stroke-width="2"/><circle cx="16" cy="20" r="2.5" fill="' + N + '"/><circle cx="24" cy="20" r="2.5" fill="' + N + '"/><circle cx="32" cy="20" r="2.5" fill="' + N + '"/>', 'Golf talk'),
    star: svg('<path d="M24 4 L29 18 H44 L32 27 L37 42 L24 33 L11 42 L16 27 L4 18 H19 Z" fill="' + GO + '" stroke="' + N + '" stroke-width="2"/>', 'Scores'),
    flag: svg('<path d="M14 44 V4" stroke="' + N + '" stroke-width="3"/><path d="M14 4 L38 11 L14 18 Z" fill="' + GO + '"/>', 'Flag'),
};

// ---- the four pages ----
const PAGES = [
    {
        slug: 'course', title: 'Parts of a golf course', icon: 'green',
        intro: 'Each hole starts at a tee and ends in a cup on a green. Here is what you will walk past on the way.',
        sections: [
            ['tee', 'Tee box', 'Where each hole starts. Coloured markers show the different starting spots: forward tees make the hole shorter, back tees longer. Your first shot on a hole may be hit off a wooden or plastic tee.'],
            ['fairway', 'Fairway', 'The short, neatly mown grass between the tee and the green. It is where you want your ball to land: it sits up nicely and is easiest to hit from.'],
            ['rough', 'Rough', 'The longer grass along the sides of the fairway. The ball sits down in it, so shots from the rough are harder to control.'],
            ['bunker', 'Bunker (sand trap)', 'A hollow filled with sand, beside a fairway or a green. In a bunker you may not touch the sand with your club before your swing.'],
            ['water', 'Penalty area', 'Water, a creek or other ground marked with red or yellow stakes or lines. You may play the ball as it lies, or take a one-stroke penalty and drop a ball outside it.'],
            ['green', 'Green, cup and flag', 'The smoothest, shortest grass, around the hole (the cup). The flagstick shows where the cup is. On the green you putt the ball along the ground; you may mark your ball and pick it up to clean it.'],
            ['ob', 'Out of bounds', 'Land outside the course, usually marked with white stakes or a fence. A ball out of bounds costs a one-stroke penalty and you play again from where you last hit.'],
            ['cart', 'Cart path', 'The paved path for carts and walkers. Many courses ask carts to stay on the path near tees and greens, or on wet days.'],
        ],
    },
    {
        slug: 'clubs', title: 'Golf clubs guide', icon: 'bag',
        intro: 'A golfer may carry up to 14 clubs in a round. Longer clubs send the ball farther and lower; shorter clubs send it higher and shorter.',
        sections: [
            ['driver', 'Driver', 'The longest club with the biggest head. Used off the tee on longer holes to hit the ball as far as possible. It is also the hardest club to hit straight, so many beginners start with a fairway wood or hybrid instead.'],
            ['wood', 'Fairway woods (3-wood, 5-wood)', 'Smaller heads than the driver. Long shots off the tee or from a good lie in the fairway.'],
            ['hybrid', 'Hybrids', 'A mix of a wood and an iron. Easier to hit than long irons, so many players carry hybrids in place of their 3, 4 or 5 iron. Good from the rough too.'],
            ['iron', 'Irons (4 to 9)', 'Used for most shots into the green. The lower the number, the farther and lower the ball goes: a 5 iron goes farther than a 9 iron.'],
            ['wedge', 'Wedges', 'Pitching wedge, gap wedge, sand wedge and lob wedge: short, high shots near the green. The sand wedge is made to splash the ball out of bunkers.'],
            ['putter', 'Putter', 'Rolls the ball along the green toward the cup. Most players use it on every hole, which is why it is often called the most important club in the bag.'],
            ['bag', 'A starter set', 'You do not need 14 clubs to begin. A driver or fairway wood, a hybrid, a 7 iron, a 9 iron, a sand wedge and a putter will get a new player round the course. Many courses rent clubs.'],
        ],
    },
    {
        slug: 'rounds', title: '9 holes, 18 holes or a par-3 course?', icon: 'flag',
        intro: 'There is more than one way to play a round. Pick the one that fits your time and how long you have played.',
        sections: [
            ['eighteen', '18 holes', 'A full round. Par for most 18-hole courses is about 70 to 72, made up of par-3, par-4 and par-5 holes. Tournaments and handicaps are usually built on 18 holes.'],
            ['nine', '9 holes', 'Half a round: the front nine (holes 1 to 9) or the back nine (10 to 18). A good choice after work or for a first time on a full-size course. Nine-hole scores can count toward a handicap too.'],
            ['par3', 'Par-3 course', 'Every hole is a par 3: short holes you can reach with one shot, often with irons and wedges only. The friendliest place to learn, and quicker to play.'],
            ['flag', 'Executive course', 'Shorter than a full course: mostly par 3s with some short par 4s. A step up from a par-3 course.'],
            ['clock', 'How long it takes', 'As a rough guide, 18 holes take about four to four and a half hours, 9 holes about two hours, and a par-3 course less. Groups of four take longer than twos.'],
            ['card', 'What "par" means', 'Par is the number of strokes a good player is expected to need on a hole: a par 3 is one shot to the green and two strokes on it. Your score on each hole is compared with par (see the golf lingo dictionary).'],
        ],
    },
    {
        slug: 'lingo', title: 'Golf lingo dictionary', icon: 'talk',
        intro: 'Golfers have a word for everything. Here are the ones you will hear on the first tee and around the clubhouse.',
        groups: [
            ['star', 'Scores on a hole', [
                ['Par', 'The number of strokes expected on a hole (3, 4 or 5).'],
                ['Birdie', 'One under par on a hole, such as a 3 on a par 4.'],
                ['Eagle', 'Two under par on a hole, such as a 3 on a par 5.'],
                ['Albatross (double eagle)', 'Three under par on a hole: a 2 on a par 5. Very rare.'],
                ['Ace (hole-in-one)', 'Holing your tee shot in one stroke.'],
                ['Bogey', 'One over par on a hole.'],
                ['Double bogey', 'Two over par on a hole.'],
                ['Snowman', 'An 8 on a hole (the number looks like a snowman).'],
            ]],
            ['flag', 'Shots and the course', [
                ['Fore!', 'Shouted loudly when your ball may hit someone. If you hear it, cover your head.'],
                ['Dogleg', 'A hole that bends left or right, like a dog\'s back leg.'],
                ['Up and down', 'Getting the ball in the hole in two strokes from off the green: one chip or pitch, one putt.'],
                ['Three-putt', 'Needing three strokes on the green to hole out.'],
                ['Lip out', 'A putt that rolls round the edge of the cup and stays out.'],
                ['Fat (chunk)', 'Hitting the ground before the ball, so the shot goes short.'],
                ['Thin (skull)', 'Hitting the middle of the ball, so it shoots off low.'],
                ['Shank', 'A shot that comes off the inside of the clubhead and squirts sideways.'],
                ['Worm burner', 'A shot that never leaves the ground.'],
                ['Pin high', 'A ball that stops level with the flag, to one side of it.'],
            ]],
            ['talk', 'Friendly games and events', [
                ['Scramble', 'A team format: everyone hits, the team picks the best shot and all play from there. The most common charity event format.'],
                ['Shotgun start', 'Every group starts at the same time on a different hole, so the whole field finishes together.'],
                ['Handicap', 'A number that shows how many strokes a player usually takes above par, so players of different skill can play fairly against each other.'],
                ['Gross and net', 'Gross is the strokes you took; net is gross minus your handicap strokes.'],
                ['Mulligan', 'A do-over shot. Not allowed under the Rules of Golf, but some charity events sell them to raise money.'],
                ['Gimme', 'A short putt your playing partners agree you would make, so you pick it up. Fine in a friendly game, not in stroke play.'],
                ['Skins', 'A game where each hole is worth a prize; the lowest score on a hole wins it, and a tie usually carries it to the next hole.'],
                ['Closest to the pin', 'A contest on a par 3: the tee shot that stops nearest the hole wins.'],
                ['Sandbagger', 'A player whose handicap is higher than it should be, so he wins too often. Not a compliment.'],
            ]],
        ],
    },
    {
        // Dec 1 list B118 (part): the first-timer guide, as a golf basics page (a new Wix page /first-scramble needs the editor).
        slug: 'scramble', title: 'Your first scramble', icon: 'tee',
        intro: 'Playing in a charity scramble for the first time? Here is how the day works, what to bring and how to keep the pace.',
        sections: [
            ['flag', 'How a scramble works', 'Everyone in the team hits a tee shot. The team picks the best one, and every player hits the next shot from that spot. Keep doing that until the ball is in the hole: the team writes down one score for the hole.'],
            ['star', 'A, B, C and D players', 'Scramble teams are often made of an A, B, C and D player, from the strongest golfer to the newest, so every team has a mix. Nobody expects the D player to hit it like the A player.'],
            ['driver', 'Using everyone\'s drives', 'Some events ask that each player\'s tee shot is used a set number of times in the round. The event\'s rules sheet says how many, so check it before you tee off.'],
            ['bag', 'What to bring and wear', 'A collared shirt and comfortable shoes (golf shoes or flat soles: check what the course allows), a hat, sunscreen and water. A few golf balls, tees and a towel. Some cash if the event sells mulligans or raffle tickets.'],
            ['clock', 'Keeping the pace', 'Be ready when it is your turn, keep up with the group ahead and pick up when your team already has a better shot. In a scramble the team plays the best ball, so there is no need to finish every hole yourself.'],
            ['talk', 'Golf manners', 'Stand still and stay quiet while someone hits. Rake the bunker after you play from it and fix the mark your ball makes on the green. Shout "Fore!" if your ball may hit someone.'],
            ['cart', 'Not a golfer?', 'Many events welcome friends and family who do not play: helping at check-in or a hole contest, riding along to cheer, and joining the meal and raffle afterwards. Ask the organizer.'],
            ['card', 'Scores on a phone', 'At events run on Birdie Board Solutions, the scorer in your group enters the scores on a phone hole by hole, and the live board shows every team as the scores come in. Ask the organizer who scores for your group.'],
        ],
    },
    {
        // Dec 1 list B119 (Kevin, Dec 8 2026: YES): how a scramble is scored, worded from the site's own rules
        // (teamHandicap.js: % of the team total or the USGA split; results.js: gross / net, flights, scorecard playoff).
        slug: 'scramble-scoring', title: 'How a scramble is scored', icon: 'card',
        intro: 'Gross, net, the team handicap, flights and ties: how a scramble result is worked out, in plain English.',
        sections: [
            ['flag', 'One score a hole', 'The team writes down one score for each hole: the strokes it took with the best shot every time. The 18 hole scores added up are the team\'s gross score.'],
            ['star', 'Gross and net', 'Gross is the score as played. Net is the gross minus the team handicap, so a team of newer golfers can win too. Many events give prizes for both.'],
            ['card', 'The team handicap: a share of the total', 'Add up the players\' handicaps and take the share the event sets. For example, 25% of a team total of 40 (15 + 13 + 12) is 10 strokes. Halves round up.'],
            ['iron', 'The team handicap: the USGA split', 'Some events use the USGA way instead: each player gives a different share, lowest handicap first. Four players 25%, 20%, 15%, 10%; three players 30%, 20%, 10%; two players 35%, 15%. For 6, 12 and 20 that is 1.8 + 2.4 + 2 = 6.2, so 6 strokes.'],
            ['eighteen', 'Flights', 'A big field is split into flights of teams that score alike, and each flight has its own gross and net prizes.'],
            ['green', 'Ties', 'Some events break a tie for a prize with a scorecard playoff: the scores on the hardest hole (the No. 1 handicap hole) are compared, then the next hardest, until one team is ahead. Other events share the prize. The event\'s rules sheet says which.'],
            ['clock', 'Watching it live', 'At events run on Birdie Board Solutions, the live board shows every team\'s gross and net as the scorers enter each hole, and the results by flight when the round is over.'],
        ],
    },
];
export const LEARN_SLUGS = PAGES.map(p => p.slug);

// B125 piece 1: Spanish (?lang=es). T() returns the Spanish line when there is one, else the English.
// B125 piece 2: French too (?lang=fr). The tables (backend/learnEs.js LEARN_ES, backend/learnFr.js LEARN_FR) are passed in as opts.tr by the caller (http-functions.js), so this file imports nothing.
export const LEARN_LANGS = ['en', 'es', 'fr'];
const LANG_NAMES = [['en', 'English'], ['es', 'Español'], ['fr', 'Français']];
let L = 'en', TR = {};
const T = (s) => (L !== 'en' && TR[s]) || s;

function head(title, desc, canon, keep, alt) {
    return '<!doctype html><html lang="' + L + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '"><meta name="robots" content="index,follow">' +
        '<link rel="canonical" href="' + canon + '">' +
        '<link rel="alternate" hreflang="en" href="' + alt + '"><link rel="alternate" hreflang="es" href="' + alt + '?lang=es"><link rel="alternate" hreflang="fr" href="' + alt + '?lang=fr"><link rel="alternate" hreflang="x-default" href="' + alt + '">' +
        '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + canon + '">' +
        '<link rel="stylesheet" href="/_functions/learnCss' + (keep ? '?' + keep : '') + '"></head><body>';
}
const top = (slug, keep) => '<header class="top"><a class="brand" href="' + SITE + '/">Birdie Board Solutions</a>' +
    '<nav class="lang" aria-label="' + esc(T('Language')) + '">' +
    LANG_NAMES.map(([c, n]) => { const t = '<span class="ln">' + n + '</span><span class="lc" aria-hidden="true">' + c.toUpperCase() + '</span>';
        return c === L ? '<span class="on" lang="' + c + '" aria-label="' + n + '">' + t + '</span>'
            : '<a lang="' + c + '" hreflang="' + c + '" aria-label="' + n + '" href="' + LEARN_PATH + (slug ? '/' + slug : '') + qs(keep, c) + '">' + t + '</a>'; }).join('') + '</nav></header>';
const foot = '<footer class="ft">© Birdie Board Solutions</footer></body></html>';
const qs = (keep, lang) => { const q = [keep, lang && lang !== 'en' ? 'lang=' + lang : ''].filter(Boolean).join('&amp;'); return q ? '?' + q : ''; };
const href = (slug, keep) => LEARN_PATH + (slug ? '/' + slug : '') + qs(keep, L);

function section(icon, title, text, open) {
    return '<details class="sec"' + (open ? ' open' : '') + '><summary>' + (ICON[icon] || '') + '<span>' + esc(T(title)) + '</span></summary><p>' + esc(T(text)) + '</p></details>';
}

/** slug: one of LEARN_SLUGS, else the list of pages. lang: 'es' or 'fr' (with tr: { es: LEARN_ES, fr: LEARN_FR }), else English. keep: query string for the style and links (previews). */
export function learnHtml(opts) {
    const o = opts || {};
    const keep = o.keep || '';
    const tr = o.tr || (o.es ? { es: o.es } : {});
    L = (o.lang === 'es' || o.lang === 'fr') && tr[o.lang] ? o.lang : 'en'; TR = tr[L] || {};
    const p = PAGES.find(x => x.slug === o.slug);
    const canon = (slug) => SITE + LEARN_PATH + (slug ? '/' + slug : '') + (L !== 'en' ? '?lang=' + L : '');
    const alt = (slug) => SITE + LEARN_PATH + (slug ? '/' + slug : '');
    if (!p) {
        const title = T('Golf basics | Birdie Board Solutions');
        const desc = T('New to golf? Parts of a course, a clubs guide, 9 vs 18 holes vs par-3 courses, a golf lingo dictionary and your first scramble, in plain English.');
        return head(title, desc, canon(''), keep, alt('')) + top('', keep) +
            '<main class="wrap"><h1>' + esc(T('Golf basics')) + '</h1><p class="lead">' + esc(T('New to golf, or bringing a friend to a scramble? Start here. Plain English, no jargon (well, one page of it).')) + '</p>' +
            '<ul class="tiles">' + PAGES.map(x => '<li><a class="tile" href="' + href(x.slug, keep) + '">' + ICON[x.icon] + '<span>' + esc(T(x.title)) + '</span></a></li>').join('') + '</ul>' +
            more() + '</main>' + foot;
    }
    const title = T(p.title) + ' | ' + T('Golf basics') + ' | Birdie Board Solutions';
    let body = '';
    if (p.sections) body = p.sections.map((s) => section(s[0], s[1], s[2], false)).join('');
    else body = p.groups.map((g) => '<details class="sec"><summary>' + ICON[g[0]] + '<span>' + esc(T(g[1])) + ' (' + g[2].length + ')</span></summary><dl class="dict">' +
        g[2].map(t => '<dt>' + esc(T(t[0])) + '</dt><dd>' + esc(T(t[1])) + '</dd>').join('') + '</dl></details>').join('');
    const others = PAGES.filter(x => x !== p).slice(0, 3); // three tiles keep each page to 1.5 screens on a phone; the list page has all
    return head(title, T(p.intro), canon(p.slug), keep, alt(p.slug)) + top(p.slug, keep) +
        '<main class="wrap"><p class="crumb"><a href="' + href('', keep) + '">' + esc(T('‹ Golf basics')) + '</a></p><h1>' + esc(T(p.title)) + '</h1><p class="lead">' + esc(T(p.intro)) + '</p><div class="secs">' + body + '</div>' +
        '<nav class="next"><h2>' + esc(T('More golf basics')) + '</h2><ul class="tiles sm">' + others.map(x => '<li><a class="tile" href="' + href(x.slug, keep) + '">' + ICON[x.icon] + '<span>' + esc(T(x.title)) + '</span></a></li>').join('') + '</ul></nav>' +
        more() + '</main>' + foot;
}
function more() {
    return '<p class="links"><a href="' + SITE + '/_functions/events">' + esc(T('Golf events you can join ›')) + '</a> <a href="' + SITE + '/_functions/demo">' + esc(T('See a live demo event ›')) + '</a></p>';
}
/** Every English line of the pages (for the test: which have no Spanish yet). */
export function learnStrings() {
    const out = ['Golf basics', 'Golf basics | Birdie Board Solutions', 'New to golf? Parts of a course, a clubs guide, 9 vs 18 holes vs par-3 courses, a golf lingo dictionary and your first scramble, in plain English.',
        'New to golf, or bringing a friend to a scramble? Start here. Plain English, no jargon (well, one page of it).', '‹ Golf basics', 'More golf basics', 'Golf events you can join ›', 'See a live demo event ›', 'Language'];
    PAGES.forEach(p => { out.push(p.title, p.intro); (p.sections || []).forEach(s => out.push(s[1], s[2])); (p.groups || []).forEach(g => { out.push(g[1]); g[2].forEach(t => out.push(t[0], t[1])); }); });
    return out;
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#F8F6EF;color:#1B1F24;font:17px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:#0B1F33}
.top{background:#0B1F33;border-bottom:3px solid #C9A86A;padding:10px 16px}
.top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.lang{display:flex;gap:6px}
.lang a,.lang .on{display:inline-flex;align-items:center;min-height:44px;padding:0 12px;border-radius:10px;font-weight:700;color:#F8F6EF;text-decoration:none;border:1.5px solid #C9A86A}
.lang .on{background:#C9A86A;color:#0B1F33}
.lang .lc{display:none}
@media(max-width:519px){.lang .ln{display:none}.lang .lc{display:inline}.lang a,.lang .on{min-width:44px;justify-content:center;padding:0 8px}}
.top .brand{color:#F8F6EF;font-weight:800;text-decoration:none;font-size:18px;display:inline-block;min-height:44px;line-height:44px}
.wrap{max-width:900px;margin:0 auto;padding:16px}
h1{font-size:26px;line-height:1.2;margin:4px 0 6px;color:#0B1F33}
.lead{margin:0 0 14px;color:#3d4652}
.crumb{margin:0}
.crumb a{display:inline-block;min-height:44px;line-height:44px;font-weight:700;text-decoration:none}
.tiles{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(min-width:760px){.tiles{grid-template-columns:repeat(4,1fr)}}
.tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:120px;padding:12px 8px;text-align:center;background:#fff;border:1.5px solid #0B1F33;border-bottom:4px solid #C9A86A;border-radius:12px;text-decoration:none;font-weight:800;color:#0B1F33}
.tiles.sm{grid-template-columns:repeat(3,1fr)}
.tiles.sm .tile{min-height:84px;padding:8px 4px;font-size:16px;line-height:1.2}
.tiles.sm .ic{width:36px;height:36px}
.ic{flex:none}
.sec{background:#fff;border:1.5px solid #d9d3c3;border-left:5px solid #C9A86A;border-radius:12px;margin:0 0 8px}
.sec .ic{width:40px;height:40px}
@media(min-width:760px){.secs{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;align-items:start}}
.sec summary{display:flex;align-items:center;gap:12px;min-height:56px;padding:4px 12px;cursor:pointer;font-weight:800;font-size:18px;color:#0B1F33;list-style:none}
.sec summary::-webkit-details-marker{display:none}
.sec summary::after{content:"▾";margin-left:auto;color:#C9A86A;font-size:20px}
.sec[open] summary::after{content:"▴"}
.sec p{margin:0;padding:0 14px 14px}
.dict{margin:0;padding:0 14px 12px}
.dict dt{font-weight:800;color:#0B1F33;margin-top:8px}
.dict dd{margin:0 0 2px}
.next{margin-top:14px}
.next h2{font-size:19px;margin:0 0 8px;color:#0B1F33}
.links{margin-top:18px;display:flex;flex-wrap:wrap;gap:4px 18px}
.links a{display:inline-block;min-height:44px;line-height:44px;font-weight:700}
.ft{text-align:center;color:#3d4652;padding:18px 16px 28px}
`;
export function learnCss() { return CSS; }
