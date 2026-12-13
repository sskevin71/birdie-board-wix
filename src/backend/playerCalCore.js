// KS-004 (Kevin's plan for Katie Schaefer's player page, docs/katie-player-queue.md): one calendar for every tour.
// Pure logic, no Wix calls, so tests/local/ks-cal.mjs checks it in Node. The player's picks are kept on her own
// Organizations row as settings.playerCal = { tours: [tourId], in: [eventId], eye: [eventId], added: [event], seen: { eventId: sig } }.
// "in" = she has entered (on her calendar); "eye" = watching (entry-open and entry-close dates show as reminders).
// "seen" remembers what a library event looked like when she last looked, so a moved date or new link is flagged.

const DAY = 864e5;
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T12:00:00Z'));
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const uniq = a => [...new Set(a)];

export function emptyCal() { return { tours: [], in: [], eye: [], added: [], seen: {}, feed: '', prep: {}, pack: null, trophy: [] }; }
/** KS-005: her calendar link's secret part (hex, made by the backend); a new one replaces the old, '' = no link. */
export function feedKeyOk(k) { return typeof k === 'string' && /^[a-f0-9]{32,64}$/.test(k); }
/** Player pages: Katie Schaefer's row, and any Organizations row of type "player". */
export const PLAYER_ORGS = ['cayti-shaffer'];
export function isPlayerOrg(org) { return !!org && (PLAYER_ORGS.includes(org._id) || String(org.type || '').toLowerCase() === 'player'); }
/** The name her screens use (Kevin's spelling for her row until he answers the spelling question). */
export function playerName(org) { return org && org._id === 'cayti-shaffer' ? 'Katie Schaefer' : str(org && org.title, 80) || 'Player'; }

export function cleanCal(c) {
    const x = c && typeof c === 'object' ? c : {};
    const arr = v => Array.isArray(v) ? v.map(s => str(s, 80)).filter(Boolean) : [];
    return { tours: uniq(arr(x.tours)), in: uniq(arr(x.in)), eye: uniq(arr(x.eye)), added: Array.isArray(x.added) ? x.added.filter(a => a && a.id && a.title && isDate(a.start)) : [],
        seen: x.seen && typeof x.seen === 'object' && !Array.isArray(x.seen) ? x.seen : {}, feed: feedKeyOk(x.feed) ? x.feed : '',
        prep: cleanPrep(x.prep), pack: Array.isArray(x.pack) ? uniq(x.pack.map(s => str(s, PACK_LEN)).filter(Boolean)).slice(0, PACK_MAX) : null,
        trophy: Array.isArray(x.trophy) ? x.trophy.map(cleanTrophy).filter(Boolean).slice(0, TROPHY_MAX) : [] };
}

/* KS-006 (Dec 13 2026): the event prep card. Her private notes and checklist per event, kept on her own row:
   settings.playerCal.prep[eventId] = { notes: { '0'..'18': text }, check: { item: true } } ('0' = general notes, 1-18 = holes),
   and one reusable packing list settings.playerCal.pack (null = the default list below). Never in the calendar feed. */
export const DEFAULT_PACK = ['Clubs (14 at most)', 'Golf balls (same model all round)', 'Tees and ball markers', 'Divot repair tool', 'Glove and a spare',
    'Rangefinder (if the event allows it)', 'Rain gear and umbrella', 'Water and snacks', 'Sunscreen and hat', 'Rules sheet and yardage book'];
const NOTE_LEN = 300, PACK_LEN = 60, PACK_MAX = 40, PREP_MAX = 300;
function cleanPrep(v) {
    const out = {};
    if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
    for (const id of Object.keys(v).slice(0, PREP_MAX)) {
        const e = v[id] || {}, notes = {}, check = {};
        for (const h of Object.keys(e.notes || {})) { const n = Number(h), t = str(e.notes[h], NOTE_LEN); if (Number.isInteger(n) && n >= 0 && n <= 18 && t) notes[String(n)] = t; }
        for (const k of Object.keys(e.check || {}).slice(0, PACK_MAX * 2)) { const t = str(k, PACK_LEN); if (t && e.check[k] === true) check[t] = true; }
        if (Object.keys(notes).length || Object.keys(check).length) out[str(id, 80)] = { notes, check };
    }
    return out;
}
/** Her packing list: what she saved, or the default list. */
export function packList(c) { return Array.isArray(c.pack) ? c.pack : DEFAULT_PACK.slice(); }

/* KS-007 (Dec 13 2026): the Trophy Case. One entry per event she played, kept on her own row (settings.playerCal.trophy, at most 120):
   { id, eventId, name, start, end, course, par, rounds: [scores], field, finish ('3', 'T3', 'WD', 'DQ', 'MC' or ''), honors: [...], note, link }.
   The site works out the total, to par, "T3 of 84" and the season numbers. No photos are kept (the age question is open). Never in the feed. */
export const HONORS = ['Medalist', 'Top 5', 'Top 10', 'All-Tournament', 'Low round', 'Team title', 'Other honor'];
const TROPHY_MAX = 120;
const FINISH_CODES = { WD: 'Withdrew', DQ: 'Disqualified', MC: 'Missed cut' };
function cleanFinish(v) {
    const f = String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '');
    if (FINISH_CODES[f]) return f;
    const m = f.match(/^(T?)(\d{1,3})$/);
    if (m && +m[2] >= 1 && +m[2] <= 300) return (+m[2] === 1 && m[1] ? 'T1' : m[1] + (+m[2]));
    return '';
}
function cleanTrophy(t) {
    if (!t || typeof t !== 'object') return null;
    const name = str(t.name, 100), start = str(t.start, 10), end = str(t.end, 10);
    if (!name || !isDate(start)) return null;
    const rounds = (Array.isArray(t.rounds) ? t.rounds : []).slice(0, 4).map(n => Number(n)).filter(n => Number.isInteger(n) && n >= 50 && n <= 160);
    const field = Number(t.field), par = Number(t.par);
    return { id: str(t.id, 40), eventId: str(t.eventId, 80), name, start, end: isDate(end) && end >= start ? end : '', course: str(t.course, 120),
        par: Number.isInteger(par) && par >= 54 && par <= 76 ? par : null, rounds, field: Number.isInteger(field) && field >= 1 && field <= 500 ? field : null,
        finish: cleanFinish(t.finish), honors: uniq((Array.isArray(t.honors) ? t.honors : []).map(String).filter(h => HONORS.includes(h))), note: str(t.note, NOTE_LEN), link: httpsLink(t.link) };
}
/** "T3 of 84", "Won (of 40)", "Withdrew" ... worked out from the finish and field size. */
export function finishText(t) {
    const f = t.finish || '';
    if (!f) return '';
    if (FINISH_CODES[f]) return FINISH_CODES[f];
    const n = +f.replace('T', ''), of = t.field ? ' of ' + t.field : '';
    if (n === 1 && f === '1') return 'Won' + (t.field ? ' (field of ' + t.field + ')' : '');
    return f + of;
}
/** One entry with the site's math: total, to par (rounds x par), finish text. */
export function trophyRow(t) {
    const total = t.rounds.length ? t.rounds.reduce((a, b) => a + b, 0) : null;
    const toPar = total != null && t.par ? total - t.par * t.rounds.length : null;
    const place = /^T?\d+$/.test(t.finish) ? +t.finish.replace('T', '') : null;
    return Object.assign({}, t, { total, toPar, place, finishText: finishText(t) });
}
/** Golf seasons run August to July: "2026–27". */
export function seasonOf(d) { const y = +d.slice(0, 4), m = +d.slice(5, 7); const a = m >= 8 ? y : y - 1; return a + '–' + String(a + 1).slice(2); }
/** Her trophy case: entries newest first, and per season the events, rounds, stroke average, best finish, wins and top 10s. */
export function trophyView(list) {
    const rows = (list || []).map(trophyRow).sort((a, b) => b.start.localeCompare(a.start) || a.name.localeCompare(b.name));
    const by = new Map();
    for (const r of rows) { const k = seasonOf(r.start); if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    const seasons = [...by.entries()].map(([season, L]) => {
        const sc = [].concat(...L.map(r => r.rounds)), places = L.map(r => r.place).filter(n => n != null);
        const best = places.length ? Math.min(...places) : null, bestRow = best == null ? null : L.find(r => r.place === best);
        const tp = L.filter(r => r.toPar != null);
        return { season, events: L.length, rounds: sc.length, strokeAvg: sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length * 10) / 10 : null,
            lowRound: sc.length ? Math.min(...sc) : null, best: bestRow ? bestRow.finish : '', wins: L.filter(r => r.finish === '1').length, top10: places.filter(n => n <= 10).length,
            toParAvg: tp.length ? Math.round(tp.reduce((a, r) => a + r.toPar / r.rounds.length, 0) / tp.length * 10) / 10 : null, ids: L.map(r => r.id) };
    });
    return { entries: rows, seasons, honors: HONORS };
}
function trophyIn(t, c, lib, id) {
    const e = cleanTrophy(Object.assign({}, t, { id }));
    if (!str(t && t.name, 100)) throw new Error('Give the event a name.');
    if (!e) throw new Error('Pick the first day of the event.');
    if (t.end && !e.end) throw new Error('The last day cannot be before the first day.');
    if (t.finish && !e.finish) throw new Error('Pick a finish from the list.');
    if (e.finish && /^T?\d+$/.test(e.finish) && e.field && +e.finish.replace('T', '') > e.field) throw new Error('The finish cannot be lower than the field size.');
    if ((Array.isArray(t.rounds) ? t.rounds.filter(x => x !== '' && x != null).length : 0) !== e.rounds.length) throw new Error('Each round score must be between 50 and 160.');
    if (e.eventId && !(lib.events || []).some(x => x.id === e.eventId) && !c.added.some(a => a.id === e.eventId)) e.eventId = '';
    return e;
}

/** Course names to compare: lower case, no punctuation, without the words every course name has. */
const COURSE_WORDS = new Set(['the', 'golf', 'course', 'courses', 'club', 'country', 'cc', 'gc', 'and', 'links', 'at']);
export function courseKey(name) {
    return String(name || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/&/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !COURSE_WORDS.has(w)).join(' ');
}
/** The words to look the course up by in the course library (the first two that are not "golf", "club" ...). */
export function courseSearchText(name) {
    const w = String(name || '').replace(/\(.*?\)/g, ' ').replace(/[^A-Za-z0-9' ]/g, ' ').split(/\s+/).filter(x => x && !COURSE_WORDS.has(x.toLowerCase()));
    return w.slice(0, 2).join(' ');
}
/** Which course-library rows are this event's course: same name (and same town when the event names one). Best first. */
export function matchCourses(course, city, rows) {
    const k = courseKey(course), town = String(city || '').toLowerCase().trim();
    if (!k) return [];
    const hit = (rows || []).filter(r => { const a = courseKey(r.name), b = courseKey(r.club); return a === k || b === k || (a && (a.startsWith(k + ' ') || k.startsWith(a + ' '))) || (b && (b.startsWith(k + ' ') || k.startsWith(b + ' '))); });
    const inTown = town ? hit.filter(r => String(r.city || '').toLowerCase().includes(town)) : hit;
    const list = inTown.length ? inTown : (town ? [] : hit);
    return list.sort((x, y) => (courseKey(y.name) === k) - (courseKey(x.name) === k) || String(x.name).localeCompare(String(y.name)));
}
/** The course library's tee line ("Blue 6,606 yds · M 71.7/123 · W 77.4/135 | Red ...") as rows. */
export function parseTees(text, par) {
    return String(text || '').split('|').map(s => s.trim()).filter(Boolean).map(s => {
        const parts = s.split('·').map(x => x.trim());
        const head = parts.shift() || '';
        const ym = head.match(/^(.*?)\s+([\d,]+)\s*yds$/);
        const t = { tee: (ym ? ym[1] : head).trim(), yards: ym ? Number(ym[2].replace(/,/g, '')) : null, par: Number(par) || null, men: null, women: null };
        for (const p of parts) { const m = p.match(/^([MW])\s*([\d.]+)\/(\d+)$/); if (m) t[m[1] === 'W' ? 'women' : 'men'] = { rating: Number(m[2]), slope: Number(m[3]) }; }
        return t;
    }).filter(t => t.tee);
}
/** What the event is worth for her ranking, worked out from its tour and days. */
export function rankingValue(e) {
    const tour = String(e && e.tour || ''), days = e && e.start ? daysTo(e.start, e.end || e.start) + 1 : 0;
    const out = [];
    if (tour === 'ajga') out.push({ k: 'AJGA', v: 'An AJGA event: a good finish earns AJGA Performance Stars toward invitational exemptions.' });
    if (!days) out.push({ k: 'Junior Golf Scoreboard', v: 'Dates to confirm, so the number of rounds is not known yet.', confirm: true });
    else if (days >= 2) out.push({ k: 'Junior Golf Scoreboard', v: days + ' days, so 36 holes or more: counts toward your Junior Golf Scoreboard ranking.' });
    else out.push({ k: 'Junior Golf Scoreboard', v: 'One day: counts only if 36 holes are played (most one-day events are 18 holes).', confirm: true });
    if (tour === 'tapps') out.push({ k: 'TAPPS', v: 'School golf: team and individual places for your school.' });
    return out;
}

/** What a library event looks like, for the change flag: dates, course, entry dates, practice round and links. */
export function sig(e) {
    const l = e.links || {};
    return [e.start, e.end, e.course, e.city, e.entryOpens, e.entryCloses, e.practice, l.event, l.app, l.leaderboard, l.pairings, l.hardCard].map(v => v == null ? '' : String(v)).join('|');
}

/** Whole days from today (YYYY-MM-DD) to d (YYYY-MM-DD); negative = past. */
export function daysTo(today, d) { return Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / DAY); }

function httpsLink(v) { const s = str(v, 300); return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : ''; }

/** Apply one change from the page. Throws a plain-English error for a bad change. Returns the new saved picks. */
export function applyCal(saved, patch, lib, now) {
    const c = cleanCal(saved);
    const p = patch || {};
    const tourIds = new Set((lib.tours || []).map(t => t.id));
    const libEv = new Map((lib.events || []).map(e => [e.id, e]));
    const known = id => libEv.has(id) || c.added.some(a => a.id === id);
    if (Array.isArray(p.tours)) { c.tours = uniq(p.tours.map(String).filter(t => tourIds.has(t))); return c; }
    if (p.in != null || p.eye != null) {
        const key = p.in != null ? 'in' : 'eye', other = key === 'in' ? 'eye' : 'in', id = str(p[key], 80);
        if (!known(id)) throw new Error('That event is not in the tour library any more.');
        c[key] = c[key].filter(x => x !== id); if (p.on !== false) { c[key].push(id); c[other] = c[other].filter(x => x !== id); }
        if (c.in.length > 300 || c.eye.length > 300) throw new Error('That is a lot of events. Take a few off first.');
        if (libEv.has(id)) c.seen[id] = sig(libEv.get(id));
        return c;
    }
    if (p.seen != null) { const id = str(p.seen, 80); if (libEv.has(id)) c.seen[id] = sig(libEv.get(id)); return c; }
    if (p.add) {
        const a = p.add, title = str(a.title, 100), start = str(a.start, 10), end = str(a.end, 10);
        if (!title) throw new Error('Give the event a name.');
        if (!isDate(start)) throw new Error('Pick the first day of the event.');
        if (end && (!isDate(end) || end < start)) throw new Error('The last day cannot be before the first day.');
        if (c.added.length >= 200) throw new Error('You have 200 events of your own. Remove an old one first.');
        const id = 'my-' + (now || Date.now()).toString(36) + Math.floor(Math.random() * 1e4).toString(36);
        c.added.push({ id, title, start, end: end || null, course: str(a.course, 120), courseId: str(a.courseId, 200), city: str(a.city, 60),
            tour: tourIds.has(String(a.tour || '')) ? String(a.tour) : '', link: httpsLink(a.link), notes: str(a.notes, 300) });
        c.in = c.in.filter(x => x !== id).concat(id);
        return c;
    }
    if (p.prepNote) {
        const n = p.prepNote, id = str(n.id, 80), hole = Number(n.hole);
        if (!known(id)) throw new Error('That event is not on your calendar or in the tour library.');
        if (!Number.isInteger(hole) || hole < 0 || hole > 18) throw new Error('Pick a hole (or General).');
        const e = c.prep[id] || { notes: {}, check: {} }, t = str(n.text, NOTE_LEN);
        if (t) e.notes[String(hole)] = t; else delete e.notes[String(hole)];
        c.prep[id] = e;
        if (Object.keys(c.prep).length > PREP_MAX) throw new Error('Notes for 300 events are kept. Clear an old event first.');
        return c;
    }
    if (p.prepCheck) {
        const k = p.prepCheck, id = str(k.id, 80), item = str(k.item, PACK_LEN);
        if (!known(id)) throw new Error('That event is not on your calendar or in the tour library.');
        if (!item) throw new Error('Pick an item.');
        const e = c.prep[id] || { notes: {}, check: {} };
        if (k.on === false) delete e.check[item]; else e.check[item] = true;
        c.prep[id] = e;
        return c;
    }
    if (Array.isArray(p.pack)) {
        const list = uniq(p.pack.map(s => str(s, PACK_LEN)).filter(Boolean));
        if (list.length > PACK_MAX) throw new Error('A packing list holds 40 items. Take one off first.');
        c.pack = list;
        return c;
    }
    if (p.trophyAdd) {
        if (c.trophy.length >= TROPHY_MAX) throw new Error('Your trophy case holds 120 events. Remove an old one first.');
        const id = 'tr-' + (now || Date.now()).toString(36) + Math.floor(Math.random() * 1e4).toString(36);
        const e = trophyIn(p.trophyAdd, c, lib, id);
        if (e.eventId && c.trophy.some(x => x.eventId === e.eventId)) throw new Error('That event is already in your trophy case. Edit it there.');
        c.trophy.push(e);
        return c;
    }
    if (p.trophyEdit) {
        const id = str(p.trophyEdit.id, 40), i = c.trophy.findIndex(x => x.id === id);
        if (i < 0) throw new Error('That trophy case entry is gone. Refresh the page.');
        c.trophy[i] = trophyIn(Object.assign({}, p.trophyEdit, { eventId: c.trophy[i].eventId }), c, lib, id);
        return c;
    }
    if (p.trophyDel != null) {
        const id = str(p.trophyDel, 40);
        if (!c.trophy.some(x => x.id === id)) throw new Error('That trophy case entry is gone. Refresh the page.');
        c.trophy = c.trophy.filter(x => x.id !== id);
        return c;
    }
    if (p.remove != null) { const id = str(p.remove, 80); if (!c.added.some(a => a.id === id)) throw new Error('Only events you added yourself can be removed.');
        c.added = c.added.filter(a => a.id !== id); c.in = c.in.filter(x => x !== id); c.eye = c.eye.filter(x => x !== id); return c; }
    throw new Error('Nothing to change.');
}

/** What the My Events tab shows. today = YYYY-MM-DD (Central time, worked out by the caller). */
export function calView(saved, lib, today) {
    const c = cleanCal(saved);
    const mineT = new Set(c.tours), inS = new Set(c.in), eyeS = new Set(c.eye);
    const tours = (lib.tours || []).map(t => ({ id: t.id, name: t.name, full: t.full || '', what: t.what || '', app: t.app || '', appUrl: t.appUrl || '', scheduleUrl: t.scheduleUrl || '', loaded: !!t.loaded,
        mine: mineT.has(t.id), count: (lib.events || []).filter(e => e.tour === t.id).length }));
    const tName = new Map(tours.map(t => [t.id, t.name]));
    const one = (e, mine) => {
        const s = sig(e), was = c.seen[e.id];
        const ev = { id: e.id, tour: e.tour || '', tourName: tName.get(e.tour) || '', title: e.title, level: e.level || '', start: e.start || null, end: e.end || null, course: e.course || '', courseId: e.courseId || '',
            city: e.city || '', entryOpens: e.entryOpens || null, entryCloses: e.entryCloses || null, practice: e.practice || '', notes: e.notes || '', links: mine ? { event: e.link || '' } : (e.links || {}),
            mine: !!mine, in: inS.has(e.id), eye: eyeS.has(e.id), changed: !mine && (inS.has(e.id) || eyeS.has(e.id)) && was != null && was !== s, source: e.source || '', checked: e.checked || '' };
        if (ev.start) { ev.days = daysTo(today, ev.start); ev.done = daysTo(today, ev.end || ev.start) < 0; }
        return ev;
    };
    const libE = (lib.events || []).map(e => one(e, false));
    const added = c.added.map(a => one(a, true));
    const byDate = (a, b) => String(a.start || '9999').localeCompare(String(b.start || '9999')) || String(a.title).localeCompare(String(b.title));
    const library = libE.filter(e => mineT.has(e.tour)).sort(byDate);
    const calendar = libE.filter(e => e.in).concat(added).sort(byDate);
    const reminders = [];
    for (const e of libE.filter(x => x.eye)) {
        for (const [k, word] of [['entryOpens', 'Entry opens'], ['entryCloses', 'Entry closes']]) {
            if (!e[k]) continue; const d = daysTo(today, e[k]);
            if (d >= 0 || (k === 'entryOpens' && !e.entryCloses && e.start && daysTo(today, e.start) > 0 && d >= -60)) reminders.push({ id: e.id, title: e.title, tourName: e.tourName, kind: k, word: d < 0 ? 'Entry opened' : word, date: e[k], days: d });
        }
    }
    reminders.sort((a, b) => a.date.localeCompare(b.date));
    return { tours, library, calendar, reminders, changed: libE.filter(e => e.changed).map(e => e.id), libraryUpdated: lib.updated || '', feed: c.feed,
        prep: c.prep, pack: packList(c), trophy: trophyView(c.trophy) };
}

/* KS-005: her calendar as a subscription feed (iCalendar, RFC 5545). Her "I'm in" events and the events she added, as all-day
   events; for events she watches, the entry-open and entry-close days. No money, no contact details, nothing about anyone else. */
function icsText(v) { return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function icsDate(d) { return d.replace(/-/g, ''); }
function nextDay(d) { const t = new Date(Date.parse(d + 'T12:00:00Z') + DAY); return t.toISOString().slice(0, 10); }
/** Fold a content line at 75 octets (UTF-8), continuation lines start with one space. */
export function icsFold(line) {
    const out = []; let cur = '', n = 0;
    for (const ch of line) {
        const cp = ch.codePointAt(0), b = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
        if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
        cur += ch; n += b;
    }
    out.push(cur);
    return out.join('\r\n ');
}
export function icsFeed(saved, lib, opts) {
    const o = opts || {}, now = new Date(o.now || Date.now());
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const v = calView(saved, lib, now.toISOString().slice(0, 10));
    const name = str(o.name, 80) || 'Player';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Birdie Board Solutions//Player calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'X-WR-CALNAME:' + icsText(name + ' golf · Birdie Board Solutions'), 'X-WR-TIMEZONE:America/Chicago',
        'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
    const ev = (uid, start, end, summary, loc, desc, url) => {
        L.push('BEGIN:VEVENT', 'UID:' + uid + '@birdieboardsolutions.com', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + icsDate(start), 'DTEND;VALUE=DATE:' + icsDate(nextDay(end && end >= start ? end : start)),
            'SUMMARY:' + icsText(summary), 'TRANSP:TRANSPARENT');
        if (loc) L.push('LOCATION:' + icsText(loc));
        if (desc) L.push('DESCRIPTION:' + icsText(desc));
        if (url) L.push('URL:' + url);
        L.push('END:VEVENT');
    };
    const okUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : '';
    for (const e of v.calendar) {
        if (!e.start) continue;
        const l = e.links || {}, url = okUrl(l.event) || okUrl(l.leaderboard) || okUrl(l.app);
        const desc = [e.tourName || (e.mine ? 'Added by you' : ''), e.level, e.practice ? 'Practice round: ' + e.practice : '', e.notes,
            okUrl(l.app) && l.app !== url ? 'Tour app: ' + l.app : '', okUrl(l.leaderboard) && l.leaderboard !== url ? 'Leaderboard: ' + l.leaderboard : '',
            okUrl(l.pairings) ? 'Pairings: ' + l.pairings : '', okUrl(l.hardCard) ? 'Rules sheet: ' + l.hardCard : '',
            'From her player page on Birdie Board Solutions'].filter(Boolean).join('\n');
        ev(e.id, e.start, e.end, '⛳ ' + e.title, [e.course, e.city].filter(Boolean).join(', '), desc, url);
    }
    const watched = new Set(cleanCal(saved).eye);
    for (const e of (lib.events || []).filter(x => watched.has(x.id))) {
        const link = okUrl((e.links || {}).event);
        if (e.entryOpens) ev(e.id + '-entry-opens', e.entryOpens, null, 'Entry opens: ' + e.title, '', 'Enter on the tour\'s own site or app.', link);
        if (e.entryCloses) ev(e.id + '-entry-closes', e.entryCloses, null, 'Entry closes: ' + e.title, '', 'Last day to enter on the tour\'s own site or app.', link);
    }
    L.push('END:VCALENDAR');
    return L.map(icsFold).join('\r\n') + '\r\n';
}
