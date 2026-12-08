// Public events list (My Event Center "Find golf events" and the public page /_functions/events): the curated PublicEvents
// rows plus events a group admin made public (B127, backend/publicListing.js). Upcoming only; private lead notes and
// anything personal never leave the server. Moved out of board.web.js publicEvents (B127 piece 2) so both can use it.
import wixData from 'wix-data';
import { isListable, publicSummary, mergeListed } from 'backend/publicListing';
const SA = { suppressAuth: true };
const ALL = async (q) => { let r = await q.limit(1000).find(SA); let items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };
const orgOf = async (id) => (id ? await wixData.get('Organizations', id, SA).catch(() => null) : null);

export async function loadPublicEvents() {
    const today = new Date().toISOString().slice(0, 10);
    const rows = await ALL(wixData.query('PublicEvents').ne('status', 'hidden'));
    const list = rows.filter(r => String(r.endDate || r.startDate || '') >= today).map(r => ({
        id: r._id,
        title: r.title,
        startDate: r.startDate,
        endDate: r.endDate || null,
        startTime: r.startTime || '',
        type: r.eventType || '',
        format: r.format || '',
        organizer: r.organizer || '',
        venue: r.venue || '',
        city: r.city || '',
        state: r.state || '',
        area: r.area || '',
        lat: r.lat == null ? null : Number(r.lat),
        lng: r.lng == null ? null : Number(r.lng),
        url: r.url || '',
        price: r.price || '',
        description: r.description || '',
        featured: !!r.featured,
        bbsHosted: !!r.bbsHosted,
    })).sort((a, b) => (b.featured - a.featured) || String(a.startDate).localeCompare(String(b.startDate)));
    let listed = []; // B127: events a group admin made public (summary only; see backend/publicListing.js)
    try {
        const evs = await ALL(wixData.query('Events').eq('publicListing', true));
        const orgs = new Map();
        for (const ev of evs) {
            const oid = String(ev.organizationId || '');
            if (!isListable(ev, oid, today)) continue;
            if (!orgs.has(oid)) orgs.set(oid, await orgOf(oid));
            listed.push(publicSummary(ev, orgs.get(oid)));
        }
    } catch (e) { listed = []; }
    const all = mergeListed(list, listed);
    const areas = [...new Set(all.map(e => e.area).filter(Boolean))].sort();
    return { events: all, areas };
}
