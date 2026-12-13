// KS-004 (Kevin's plan for Katie Schaefer's player page, Dec 8 2026; docs/katie-player-queue.md): one calendar for every tour.
// The tour library is repo data (data/katie/tour-events.json -> backend/tourLibrary.js). The player's own picks (her tours,
// "I'm in", watching, events she added by hand) are kept on her own player Organizations row, settings.playerCal.
// Only that group's admins (the player herself) and the owner can read or change them. No money, no messages, nothing sent.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { isOwnerId } from 'backend/owner';
import { TOUR_LIBRARY } from 'backend/tourLibrary';
import { calView, applyCal, cleanCal, isPlayerOrg, playerName, matchCourses, courseSearchText, parseTees, rankingValue } from 'backend/playerCalCore';
import { autoReadCard } from 'backend/scorecards';
import crypto from 'crypto';

const SA = { suppressAuth: true };
// KS-005: her calendar link, /_functions/playerCal/<row id>/<secret>.ics (backend http-functions.js get_playerCal).
const SITE = 'https://www.birdieboardsolutions.com';
function withFeed(view, org) {
    const k = view.feed; delete view.feed;
    view.feedUrl = k ? SITE + '/_functions/playerCal/' + encodeURIComponent(org._id) + '/' + k + '.ics' : '';
    return view;
}

function todayCentral() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }); }

async function playerOrg(orgId) {
    const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
    if (!wm) throw new Error('Please sign in to Birdie Board Solutions.');
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Player page not found.');
    if (!isPlayerOrg(org)) throw new Error('This calendar is for player pages.');
    const st = org.settings || {};
    const email = String(wm.loginEmail || '').toLowerCase();
    const admin = [...(st.adminList || []), ...(st.viewers || [])].some(a => email && String(a.email || '').toLowerCase() === email);
    if (!isOwnerId(wm._id) && !admin) throw new Error('This calendar is for the player herself.');
    return org;
}

/** My Events: her tours, the library for her tours, her calendar, entry reminders and change flags. */
export const playerCalGet = webMethod(Permissions.SiteMember, async (orgId) => {
    const org = await playerOrg(orgId);
    return withFeed(calView((org.settings || {}).playerCal, TOUR_LIBRARY, todayCentral()), org);
});

/** One change: { tours: [...] } | { in: id, on } | { eye: id, on } | { seen: id } | { add: {...} } | { remove: id }
 *  | { feed: 'new' } (a new calendar link; the old one stops working) | { feed: 'off' }. Returns the new view. */
export const playerCalSave = webMethod(Permissions.SiteMember, async (orgId, patch) => {
    const org = await playerOrg(orgId);
    const fresh = await wixData.get('Organizations', org._id, SA);
    const st = fresh.settings || {};
    const p = patch || {};
    if (p.feed === 'new' || p.feed === 'off') { st.playerCal = cleanCal(st.playerCal); st.playerCal.feed = p.feed === 'new' ? crypto.randomBytes(20).toString('hex') : ''; }
    else st.playerCal = applyCal(cleanCal(st.playerCal), p, TOUR_LIBRARY, Date.now());
    fresh.settings = st;
    await wixData.update('Organizations', fresh, SA);
    return withFeed(calView(st.playerCal, TOUR_LIBRARY, todayCentral()), fresh);
});

/* KS-006 (Dec 13 2026): the event prep card's course part. Finds the event (tour library or one she added) and its course in the
   course library (BBCourses / Courses, read only): by the course she picked when she added it, else by name and town. Returns the
   tees with yardage, par, rating and slope (women's and men's when the library has them) and what the event is worth for her ranking.
   No match: { found: false } and the card says "to confirm". Nothing is written. */
export const playerPrepCourse = webMethod(Permissions.SiteMember, async (orgId, eventId) => {
    const org = await playerOrg(orgId);
    const id = String(eventId || '');
    const ev = TOUR_LIBRARY.events.find(e => e.id === id) || cleanCal((org.settings || {}).playerCal).added.find(a => a.id === id);
    if (!ev) throw new Error('That event is not on your calendar or in the tour library.');
    const out = { eventId: id, course: ev.course || '', city: ev.city || '', ranking: rankingValue(ev), found: false, choices: [] };
    const row = c => ({ id: c._id, name: c.name || c.club || '', club: c.club || '', city: c.city || '', state: c.state || '', par: Number(c.par) || null, holes: Number(c.holesCount) || null, tees: parseTees(c.tees, c.par) });
    let rows = [];
    const cid = String(ev.courseId || '');
    if (cid && cid.startsWith('courses:')) {
        const c = await wixData.get('Courses', cid.slice(8), SA).catch(() => null);
        if (c) {
            const t = (await wixData.query('Tees').eq('courseId', c._id).limit(50).find(SA).catch(() => ({ items: [] }))).items;
            rows = [{ id: cid, name: c.club || c.title || '', club: c.club || '', city: c.city || '', state: c.state || '', par: Number(c.par) || null, holes: null,
                tees: t.map(x => ({ tee: x.title || '', yards: x.yards || null, par: Number(x.par) || null, men: x.gender === 'W' ? null : { rating: Number(x.rating), slope: Number(x.slope) }, women: x.gender === 'W' ? { rating: Number(x.rating), slope: Number(x.slope) } : null })) }];
        }
    } else if (cid) {
        const c = await wixData.get('BBCourses', cid, SA).catch(() => null);
        if (c) rows = [row(c)];
    } else if (ev.course) {
        const q = courseSearchText(ev.course);
        if (q.length >= 3) {
            const found = await wixData.query('BBCourses').contains('name', q).or(wixData.query('BBCourses').contains('club', q)).limit(40).find(SA).then(r => r.items).catch(() => []);
            rows = matchCourses(ev.course, ev.city, found.map(row)).slice(0, 6);
        }
    }
    if (rows.length) { out.found = true; out.choices = rows; }
    return out;
});

/* KS-007 (Dec 13 2026): the Trophy Case's "Read my scorecard". Her photo of one round's card goes to the same card reader the
   scorecard capture uses (backend/scorecards.js autoReadCard) and the hole scores come back for her to check; nothing is saved
   here and the photo itself is not kept (the age question is open). She saves the round score herself with Save. */
export const playerTrophyRead = webMethod(Permissions.SiteMember, async (orgId, base64, mime) => {
    const org = await playerOrg(orgId);
    const b = String(base64 || '').replace(/^data:[^,]*,/, '');
    if (b.length < 1000) throw new Error('Take a photo of your scorecard first.');
    if (b.length > 8e6) throw new Error('That photo is too big. Take it again a little closer.');
    const m = /^image\/(jpeg|png|webp)$/.test(String(mime || '')) ? String(mime) : 'image/jpeg';
    const out = await autoReadCard(b, m, [{ entryId: 'me', name: playerName(org) }], null);
    if (out.error) throw new Error(out.error);
    const r = (out.read || [])[0];
    if (!r) throw new Error('Could not read the card. Retake it flat, close up, no glare - or type the score.');
    const holes = (r.holes || []).slice(0, 18).map(h => (Number.isInteger(h) ? h : null));
    const total = holes.every(h => h != null) ? holes.reduce((a, h) => a + h, 0) : (Number(r.total) || null);
    return { holes, unsure: r.unsure || [], total, notes: r.notes || [] };
});
