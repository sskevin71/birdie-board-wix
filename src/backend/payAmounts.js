// Birdie Board Solutions — the amount on each event page's "Pay" sheet comes from that event's Setup (Kevin, Dec 31 2026: "any and all items
// that we measure for a tournament should come from the setup"). Before this, Pay had its own built-in amounts, so changing the entry on
// Setup left Pay asking for the old one. An organizer can still type a different amount on the Pay sheet; that one is kept as his.
import wixData from 'wix-data';
import { ryderPageNumbers, cupSettings, RYDER_EVENT } from 'backend/ryderPoints';
import { isTeamMatch } from 'backend/eventSetup';

const OPTS = { suppressAuth: true }, COLL = 'BBSStore';
/** Pay key -> the event page that sets the amount. */
export const PAY_PAGE = { 'rc:bill': 'bill-henry-ryder-cup-2027', 'rc:sterling': 'sterling-mga-ryder-cup-2027', wl: 'willett-2man-2027', 'gt:cox': 'cox-classic-13-2027', 'gt:barnett': 'barnett-classic-2027', mg: 'sterling-member-guest-2027' };
const n = v => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Number(v)), usd = x => '$' + Number(x).toLocaleString('en-US');
/** One page's settings -> { amount, what }; null when its Setup does not say (the page then keeps the amount it was built with). */
export function payFrom(key, st) {
  const s = st || {};
  if (key.startsWith('rc:')) return n(s.entry) == null ? null : { amount: n(s.entry), what: (key === 'rc:bill' ? 'Bill Henry Ryder Cup' : 'Sterling MGA Ryder Cup') + ' entry' };
  if (key === 'wl') return n(s.buyIn) == null ? null : { amount: n(s.buyIn), what: 'Willett 2-Man buy-in (per man)' };
  if (key.startsWith('gt:')) return n(s.tripCost) > 0 ? { amount: n(s.tripCost), what: (key === 'gt:cox' ? 'Cox Classic' : 'Barnett Classic') + ' trip cost' } : null;
  if (key === 'mg') return n(s.entry) > 0 ? { amount: n(s.entry) / 2, what: `Member-Guest entry (${usd(s.entry)} a team, ${usd(n(s.entry) / 2)} each)` } : null;
  return null;
}
async function amounts() {
  const keys = Object.keys(PAY_PAGE), out = {};
  const docs = await Promise.all(keys.map(k => wixData.get(COLL, 'bbsEvents~' + PAY_PAGE[k], OPTS).catch(() => null)));
  await Promise.all(keys.map(async (k, i) => {
    let st = (docs[i] && docs[i].data && docs[i].data.settings) || null;
    if (k === 'rc:sterling') { const ev = await wixData.get('Events', RYDER_EVENT, OPTS).catch(() => null); if (ev) st = Object.assign({}, st || {}, await ryderPageNumbers(ev).catch(() => null) || {}, cupSettings(ev)); }
    const p = payFrom(k, st); if (p) out[k] = p;
  }));
  // another MGA Ryder Cup made on the board: its page asks for its own event's entry (public/cupPage.js)
  const evs = await wixData.query('Events').eq('organizationId', 'sterling-mga').ge('startDate', new Date(Date.now() - 90 * 864e5)).limit(200).find(OPTS).catch(() => ({ items: [] }));
  for (const ev of evs.items) if (ev._id !== RYDER_EVENT && isTeamMatch(ev) && n(ev.entryFee) != null) out['rc:sterling@' + ev._id] = { amount: n(ev.entryFee), what: (ev.title || 'MGA Ryder Cup') + ' entry' };
  return out;
}
/** The Pay document as the pages read it: an amount nobody typed by hand is the event's own. */
export async function payOverlay(data) {
  const set = await amounts(), d = Object.assign({}, data || {}), evs = Object.assign({}, d.events || {});
  for (const k of Object.keys(set)) if (evs[k] && evs[k].follows) evs[k] = Object.assign({}, evs[k], { amount: set[k].amount, what: set[k].what });
  return Object.assign(d, { events: evs, setup: set });
}
/** Before a save: an amount equal to the event's own is not stored as a copy, it follows the event from then on. */
export async function payFollow(data) {
  if (!data || !data.events) return data;
  const set = await amounts(), evs = {};
  for (const k of Object.keys(data.events)) { const e = data.events[k]; evs[k] = set[k] && e && n(e.amount) === set[k].amount ? Object.assign({}, e, { follows: true }) : e && e.follows ? Object.assign({}, e, { follows: false }) : e; }
  const out = Object.assign({}, data, { events: evs }); delete out.setup; return out;
}
