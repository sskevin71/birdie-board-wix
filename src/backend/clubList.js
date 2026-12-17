// Sterling Country Club member list (Kevin, Dec 3 2026).
// The club's own list is kept in the site's private member data as rows under the organization id 'sterling-club':
// firstName, lastName, index (optional), memberType, memberStatus, clubEmail, active. It is never kept in this repo
// (the repo is public) and it is only ever read for Sterling groups. It does two jobs:
//   1. Open events: a member can pick a Sterling member who is not in the MGA from a drop-down.
//   2. Join requests: the site knows the membership types that cannot join the MGA and tells the board.
// The email is kept as `clubEmail`, not `email`, so a club row can never be mistaken for a login row.
import wixData from 'wix-data';

const SA = { suppressAuth: true };
const ALL = async (q) => { let r = await q.limit(1000).find(SA); let items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };

export const CLUB_LIST_ORG = 'sterling-club';
/** Membership types that cannot join the MGA (Kevin, Dec 3 2026: junior, waitlist and pre-pay). Kevin, Dec 16 2026: the MGA
 *  voted to let wait-list members join, so 'golf waitlist' and 'waitlist' came off this list (they can ask to join; the
 *  board decides). Junior and prepaid golf stay. */
export const NOT_ELIGIBLE_TYPES = ['junior', 'par prepaid golf', 'prepaid golf', 'prepaid'];
/** Only Sterling groups (MGA, LGA, FGA) see or use the club list. */
export const usesClubList = orgId => /^sterling-/.test(String(orgId || '')) && String(orgId) !== CLUB_LIST_ORG;
export const typeEligible = t => !NOT_ELIGIBLE_TYPES.includes(String(t || '').trim().toLowerCase());

const _strip = s => String(s == null ? '' : s).replace(/\([^)]*\)/g, ' ').replace(/"[^"]*"/g, ' ');
export const lastKey = l => _strip(l).split(',')[0].toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/\s+(jr|sr|ii|iii|iv)$/, '').replace(/ /g, '');
export const firstKey = f => _strip(f).toLowerCase().replace(/[^a-z]/g, '');
const _mail = e => String(e || '').trim().toLowerCase();

/** True when two names are the same man: same last name and the same first name, a short form of it (Jeff / Jeffrey, Geno / Gene), or initials (LC / Larry). */
export function sameName(aLast, aFirst, bLast, bFirst) {
  const al = lastKey(aLast), bl = lastKey(bLast);
  if (!al || al !== bl) return false;
  const a = firstKey(aFirst), b = firstKey(bFirst);
  if (!a || !b) return false;
  if (a === b || a.startsWith(b) || b.startsWith(a)) return true;
  if (a.length >= 3 && b.length >= 3 && a.slice(0, 3) === b.slice(0, 3)) return true;
  return (a.length <= 2 || b.length <= 2) && a[0] === b[0];
}

export const clubRows = () => ALL(wixData.query('Members').eq('organizationId', CLUB_LIST_ORG));

/** Returns a test: is this club row someone on the group's active roster (same email, or the same name)? */
export async function rosterMatcher(orgId) {
  const roster = (await ALL(wixData.query('Members').eq('organizationId', orgId))).filter(m => m.active !== false);
  const mails = new Set(roster.map(m => _mail(m.email)).filter(Boolean));
  const byLast = new Map();
  for (const m of roster) { const k = lastKey(m.lastName); if (!byLast.has(k)) byLast.set(k, []); byLast.get(k).push(m); }
  return c => (c.clubEmail && mails.has(_mail(c.clubEmail))) || (byLast.get(lastKey(c.lastName)) || []).some(m => sameName(m.lastName, m.firstName, c.lastName, c.firstName));
}

/** Finds a person on the club list by email first, then by name. null when not found (or the list is empty). */
export async function clubLookup(who) {
  const email = _mail(who && who.email);
  if (email) {
    const hit = (await wixData.query('Members').eq('organizationId', CLUB_LIST_ORG).eq('clubEmail', email).limit(5).find(SA)).items;
    if (hit.length) return hit.find(c => sameName(c.lastName, c.firstName, who.lastName, who.firstName)) || hit[0];
  }
  const rows = await clubRows();
  if (!rows.length) return undefined; // no list loaded: nothing to check against
  return rows.find(c => sameName(c.lastName, c.firstName, who.lastName, who.firstName)) || null;
}

/**
 * The join form's check against the club list. Returns
 *   { blocked: true, message }  the club's list has him under a type that cannot join: the request is recorded as closed and the board is told;
 *   { fields }                  fields to keep on the request (clubCheck, clubMemberType) so the director and the board can see what the list says.
 */
export async function joinClubGate(orgId, f, email, orgTitle) {
  if (!usesClubList(orgId)) return { fields: {} };
  const firstName = String(f.firstName || '').trim().slice(0, 40), lastName = String(f.lastName || '').trim().slice(0, 40);
  const c = await clubLookup({ firstName, lastName, email }).catch(() => undefined);
  if (c === undefined) return { fields: {} };
  if (c === null) return { fields: { clubCheck: 'not on the club list' } };
  const type = String(c.memberType || '').trim();
  if (!type) return { fields: { clubCheck: 'on the club list' } };
  if (typeEligible(type)) return { fields: { clubCheck: 'eligible', clubMemberType: type } };
  const name = `${firstName} ${lastName}`;
  const message = `The club's member list shows a ${type} membership for ${name}. The ${orgTitle || 'MGA'} is not open to junior or prepaid golf memberships, so this request cannot go forward. The MGA board has been told you asked. If the club's list is wrong, please see the membership office and then send this form again.`;
  const before = (await wixData.query('MembershipRequests').eq('organizationId', orgId).eq('email', email).eq('clubCheck', 'not eligible').limit(1).find(SA)).items[0];
  if (!before) {
    await wixData.insert('MembershipRequests', {
      organizationId: orgId, firstName, lastName, email, phone: String(f.phone || '').slice(0, 30), ghin: String(f.ghin || '').replace(/\D/g, '').slice(0, 10),
      membershipType: String(f.membershipType || '').slice(0, 60), joinedClub: String(f.joinedClub || '').slice(0, 20), note: String(f.note || '').slice(0, 1000),
      status: 'declined', clubCheck: 'not eligible', clubMemberType: type, submittedAt: new Date(), decidedAt: new Date()
    }, SA);
    await wixData.insert('BoardChat', {
      organizationId: orgId, memberId: 'membership', memberName: 'Membership requests', eventId: null,
      text: `${name} asked to join but is not eligible: the club's member list has him as a ${type} member. The request was closed and did not go to the membership director. If the club's list is out of date, load the new one (Events, Sterling member list) and ask him to send the form again.`,
      fromBoard: false, by: 'Join form', at: new Date(), seenByBoard: false, seenByPlayer: true
    }, SA).catch(() => null);
  }
  return { blocked: true, message };
}
