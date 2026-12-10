// KS-004 (Kevin's plan for Katie Schaefer's player page, Dec 8 2026; docs/katie-player-queue.md): one calendar for every tour.
// The tour library is repo data (data/katie/tour-events.json -> backend/tourLibrary.js). The player's own picks (her tours,
// "I'm in", watching, events she added by hand) are kept on her own player Organizations row, settings.playerCal.
// Only that group's admins (the player herself) and the owner can read or change them. No money, no messages, nothing sent.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { isOwnerId } from 'backend/owner';
import { TOUR_LIBRARY } from 'backend/tourLibrary';
import { calView, applyCal, cleanCal, isPlayerOrg } from 'backend/playerCalCore';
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
