// KS-004 (Kevin's plan for Katie Schaefer's player page, Dec 8 2026; docs/katie-player-queue.md): one calendar for every tour.
// The tour library is repo data (data/katie/tour-events.json -> backend/tourLibrary.js). The player's own picks (her tours,
// "I'm in", watching, events she added by hand) are kept on her own player Organizations row, settings.playerCal.
// Only that group's admins (the player herself) and the owner can read or change them. No money, no messages, nothing sent.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { isOwnerId } from 'backend/owner';
import { TOUR_LIBRARY } from 'backend/tourLibrary';
import { calView, applyCal, cleanCal } from 'backend/playerCalCore';

const SA = { suppressAuth: true };
const PLAYER_ORGS = ['cayti-shaffer']; // Katie Schaefer's row (type "individual golfer"); any row of type "player" counts too

function todayCentral() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }); }

async function playerOrg(orgId) {
    const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
    if (!wm) throw new Error('Please sign in to Birdie Board Solutions.');
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Player page not found.');
    if (!PLAYER_ORGS.includes(org._id) && String(org.type || '').toLowerCase() !== 'player') throw new Error('This calendar is for player pages.');
    const st = org.settings || {};
    const email = String(wm.loginEmail || '').toLowerCase();
    const admin = [...(st.adminList || []), ...(st.viewers || [])].some(a => email && String(a.email || '').toLowerCase() === email);
    if (!isOwnerId(wm._id) && !admin) throw new Error('This calendar is for the player herself.');
    return org;
}

/** My Events: her tours, the library for her tours, her calendar, entry reminders and change flags. */
export const playerCalGet = webMethod(Permissions.SiteMember, async (orgId) => {
    const org = await playerOrg(orgId);
    return calView((org.settings || {}).playerCal, TOUR_LIBRARY, todayCentral());
});

/** One change: { tours: [...] } | { in: id, on } | { eye: id, on } | { seen: id } | { add: {...} } | { remove: id }. Returns the new view. */
export const playerCalSave = webMethod(Permissions.SiteMember, async (orgId, patch) => {
    const org = await playerOrg(orgId);
    const fresh = await wixData.get('Organizations', org._id, SA);
    const st = fresh.settings || {};
    st.playerCal = applyCal(cleanCal(st.playerCal), patch, TOUR_LIBRARY, Date.now());
    fresh.settings = st;
    await wixData.update('Organizations', fresh, SA);
    return calView(st.playerCal, TOUR_LIBRARY, todayCentral());
});
