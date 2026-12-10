// KS-004 (Kevin's plan for Katie Schaefer's player page, docs/katie-player-queue.md): one calendar for every tour.
// Pure logic, no Wix calls, so tests/local/ks-cal.mjs checks it in Node. The player's picks are kept on her own
// Organizations row as settings.playerCal = { tours: [tourId], in: [eventId], eye: [eventId], added: [event], seen: { eventId: sig } }.
// "in" = she has entered (on her calendar); "eye" = watching (entry-open and entry-close dates show as reminders).
// "seen" remembers what a library event looked like when she last looked, so a moved date or new link is flagged.

const DAY = 864e5;
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T12:00:00Z'));
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const uniq = a => [...new Set(a)];

export function emptyCal() { return { tours: [], in: [], eye: [], added: [], seen: {} }; }

export function cleanCal(c) {
    const x = c && typeof c === 'object' ? c : {};
    const arr = v => Array.isArray(v) ? v.map(s => str(s, 80)).filter(Boolean) : [];
    return { tours: uniq(arr(x.tours)), in: uniq(arr(x.in)), eye: uniq(arr(x.eye)), added: Array.isArray(x.added) ? x.added.filter(a => a && a.id && a.title && isDate(a.start)) : [],
        seen: x.seen && typeof x.seen === 'object' && !Array.isArray(x.seen) ? x.seen : {} };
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
    return { tours, library, calendar, reminders, changed: libE.filter(e => e.changed).map(e => e.id), libraryUpdated: lib.updated || '' };
}
