// The Handicap Index the site already has for a golfer someone names (Kevin, Jan 1 2027). Used by the hole-by-hole set-up of an event, by
// Play a round now and by nothing of the Sterling MGA's own events, which keep the MGA handicap.
// Who sees what (Kevin, Dec 30 2026: nobody sees a group he is not in): only golfers of the groups the signed-in person belongs to or runs are
// looked at. The club's own member list (organization sterling-club) is private and is never read here.
import wixData from 'backend/safeData';
import { whoIs } from 'backend/knownNames';
import { hcpNumber } from 'backend/handicaps';
import { CLUB_LIST_ORG } from 'backend/clubList';

const SA = { suppressAuth: true };
const ALL = async q => { let r = await q.limit(1000).find(SA), out = r.items; while (r.hasNext()) { r = await r.next(); out = out.concat(r.items); } return out; };
const lc = v => String(v || '').trim().toLowerCase();

/** The groups whose golfers this person may see: [organization ids], or null = every group (the site's owner). viewer: { rows, email, owner }. */
export async function groupsOf(viewer) {
  const v = viewer || {};
  if (v.owner) return null;
  const ids = new Set((v.rows || []).filter(r => r && r.active !== false && r.organizationId).map(r => String(r.organizationId)));
  const email = lc(v.email);
  if (email) for (const o of await ALL(wixData.query('Organizations')).catch(() => [])) if ((((o.settings || {}).adminList) || []).some(a => a && lc(a.email) === email)) ids.add(o._id);
  ids.delete(CLUB_LIST_ORG);
  return [...ids];
}
/**
 * names: ['Pete Sampson', ...]. Returns a Map from each name to { hit, many }, both as { name, index, asOf }: hit when one golfer fits,
 * many when the person has to choose. index is null when he is on file without one. A plus 2 is -2.
 */
export async function knownGolfers(viewer, names) {
  const out = new Map(), list = [...new Set((names || []).map(n => String(n || '').trim()).filter(Boolean))].slice(0, 120);
  if (!list.length) return out;
  const orgs = await groupsOf(viewer);
  if (orgs && !orgs.length) return out;
  const q = c => (orgs ? wixData.query(c).hasSome('organizationId', orgs) : wixData.query(c));
  const [members, also] = await Promise.all([ALL(q('Members')), ALL(q('NameAliases')).catch(() => [])]);
  const as = new Map(); for (const a of also) if (a.memberId && a.title) as.set(a.memberId, (as.get(a.memberId) || []).concat(a.title));
  const golfers = members.filter(m => m.active !== false && m.organizationId !== CLUB_LIST_ORG && m.lastName && m.firstName).map(m => ({ id: m._id, first: m.firstName, last: m.lastName, nick: m.nickname || '', aliases: as.get(m._id) || [],
    same: [String(m.ghin || '').replace(/\D/g, ''), m.wixMemberId ? 'w' + m.wixMemberId : '', lc(m.email)] }));
  const found = list.map(n => [n, whoIs(n, golfers)]), ids = [...new Set(found.flatMap(([, r]) => (r.hit ? [r.hit] : r.many).flatMap(g => g.ids)))], latest = new Map();
  for (let i = 0; i < ids.length; i += 100) for (const h of await ALL(wixData.query('Handicaps').hasSome('memberId', ids.slice(i, i + 100)).descending('asOf'))) { if (hcpNumber(h.index) !== null && !latest.has(h.memberId)) latest.set(h.memberId, h); }
  const view = g => { const h = g.ids.map(i => latest.get(i)).filter(Boolean).sort((a, b) => new Date(b.asOf || 0) - new Date(a.asOf || 0))[0]; return { name: (String(g.first).trim() + ' ' + String(g.last).trim()).replace(/\s+/g, ' '), index: h ? hcpNumber(h.index) : null, asOf: h ? h.asOf || null : null }; };
  for (const [n, r] of found) out.set(n, { hit: r.hit ? view(r.hit) : null, many: r.many.slice(0, 8).map(view) });
  return out;
}
