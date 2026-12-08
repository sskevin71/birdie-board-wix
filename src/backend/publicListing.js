// B127 (Dec 1 list): opt-in public event listing. Pure rules, no wix imports, so tests can run them.
// An event is private unless a group admin turns "Make my event public" on (Events.publicListing true).
// While on, only the public summary leaves the server: name, dates, course / place, the group's name, the charity it
// benefits and how to register. Never players, scores, entries, fees owed, admins' names or e-mails, or any personal detail.
// Sterling clubs (group ids starting "sterling-") never list: their events have their own members' site.

// Groups whose events have their own public page on this site (how to register). Others say to ask the organizer.
export const GROUP_PAGES = {
    'hfd-golf-classic': '/hfd-golf-classic',
    'le-triomphe': '/le-triomphe-club',
    'willett-2man': '/willett-2man',
    'bill-henry-ryder-cup': '/bill-henry',
    'signature-brand-strategies': '/signature-brand-strategies',
};
const SITE = 'https://www.birdieboardsolutions.com';
const HIDDEN = /^(draft|hidden|cancel+ed|archived|closed|private)$/i;

export function canList(orgId) { return !!orgId && !/^sterling-/i.test(String(orgId)); }

function ymd(d) {
    if (!d) return '';
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
    const t = new Date(d);
    return isNaN(t) ? '' : t.toISOString().slice(0, 10);
}
const clip = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/** true when this event row may show in the public list today (today = 'YYYY-MM-DD'). */
export function isListable(ev, orgId, today) {
    if (!ev || ev.publicListing !== true) return false;
    if (!canList(orgId || ev.organizationId)) return false;
    if (HIDDEN.test(String(ev.status || '').trim())) return false;
    const start = ymd(ev.startDate), end = ymd(ev.endDate) || start;
    if (!start) return false; // no date yet: nothing to list
    return end >= String(today || '');
}

/** The public summary of one event, in the shape publicEvents already sends (bbsHosted: true). */
export function publicSummary(ev, org) {
    const gs = (ev && ev.gameSettings) || {};
    const ch = gs.charity || {};
    const charity = clip(ch.beneficiary || gs.beneficiary, 160);
    const orgId = String((org && org._id) || (ev && ev.organizationId) || '');
    const page = GROUP_PAGES[orgId] || '';
    const isCharity = !!charity || /charity/i.test(String((org && org.type) || '')) || ((org && org.settings) || {}).kind === 'charity';
    const how = page ? 'Register on the event page' : 'To play, ask ' + (clip(org && org.title, 80) || 'the organizer');
    return {
        id: 'ev-' + String(ev._id),
        title: clip(ev.title, 120),
        startDate: ymd(ev.startDate),
        endDate: ymd(ev.endDate) || null,
        startTime: clip(ev.startTime, 20),
        type: isCharity ? 'Charity tournament' : 'Golf event',
        format: clip(ev.format, 80),
        organizer: clip(org && org.title, 120),
        venue: clip(ev.courseName, 120),
        city: clip(ev.location, 120),
        state: '',
        area: '',
        lat: null,
        lng: null,
        url: page ? SITE + page : '',
        price: '',
        description: [charity ? 'Benefits ' + charity + '.' : '', how + '.'].filter(Boolean).join(' '),
        charity,
        howToRegister: how,
        featured: false,
        bbsHosted: true,
        listed: true,
    };
}

/** Merge listed events into the curated PublicEvents list, same order rule (featured first, then date). */
export function mergeListed(curated, listed) {
    const all = [...(curated || []), ...(listed || [])];
    return all.sort((a, b) => (Number(!!b.featured) - Number(!!a.featured)) || String(a.startDate).localeCompare(String(b.startDate)));
}
