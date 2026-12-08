// Birdie Board Solutions — consultant role (SBS-003, Kevin's plan Dec 7 2026, for Signature Brand Strategies).
// A consultant runs her own clients without being the platform owner. Pure helpers: no wix imports, so they run in the
// browser-free tests (tests/local/consultant-scope.mjs). Callers pass the Organizations rows and the signed-in Wix member id
// that Wix itself reports (currentMember in backend code), never a name or an email from the page.
//
// Shape on the consultancy's Organizations row only: settings.consultants = [{ wixMemberId, name, addedAt }] (no email).
// A consultant covers: the consultancy itself, plus every group whose settings.runBy is that consultancy id.
// It is an extra YES only: it never takes anything away from what a member already has.
// Never a Sterling group (ids starting 'sterling-'), whatever a runBy says.

const NEVER = /^sterling-/;

function _list(org) { const s = (org && org.settings) || {}; return Array.isArray(s.consultants) ? s.consultants : []; }

/** Consultancies (Organizations rows) that list this Wix member id in settings.consultants. */
export function consultanciesOf(orgs, wixMemberId) {
  const id = String(wixMemberId || '');
  if (!id) return [];
  return (orgs || []).filter(o => o && o._id && !NEVER.test(String(o._id)) && _list(o).some(c => c && String(c.wixMemberId || '') === id));
}

/** First consultancy of this member as { consultancyId, name } (name = the consultancy's title), or null. */
export function consultantOf(orgs, wixMemberId) {
  const c = consultanciesOf(orgs, wixMemberId)[0];
  return c ? { consultancyId: c._id, name: c.title || c._id } : null;
}

/** Ids of the consultancy itself and every group it runs (settings.runBy === consultancyId). Never a Sterling group. */
export function consultantClients(orgs, consultancyId) {
  const cid = String(consultancyId || '');
  if (!cid || NEVER.test(cid)) return [];
  const out = [cid];
  for (const o of orgs || []) {
    const id = String((o && o._id) || '');
    if (!id || id === cid || NEVER.test(id)) continue;
    if (String(((o.settings || {}).runBy) || '') === cid) out.push(id);
  }
  return out;
}

/** Every group id this member covers as a consultant (all consultancies that list him), without repeats. */
export function consultantOrgIds(orgs, wixMemberId) {
  const seen = new Set();
  for (const c of consultanciesOf(orgs, wixMemberId)) for (const id of consultantClients(orgs, c._id)) seen.add(id);
  return [...seen];
}

/** True when this member is a consultant whose client list holds orgId. */
export function consultantCovers(orgs, wixMemberId, orgId) {
  const id = String(orgId || '');
  if (!id || NEVER.test(id)) return false;
  return consultantOrgIds(orgs, wixMemberId).includes(id);
}

/** The check requireConsultantFor runs: owner, or a consultant of orgId; otherwise throws. */
export function checkConsultantFor(orgs, wixMemberId, orgId, isOwner) {
  if (isOwner) return true;
  if (consultantCovers(orgs, wixMemberId, orgId)) return true;
  throw new Error('Consultants of this client only.');
}

/** A role with the consultant's extra yes: 'admin' when covered, else the role the member already had (never less). */
export function roleWithConsultant(baseRole, orgs, wixMemberId, orgId) {
  if (baseRole === 'admin') return 'admin';
  return consultantCovers(orgs, wixMemberId, orgId) ? 'admin' : (baseRole || null);
}

/** The OwnerAudit row a consultant's write adds (same shape as ownerAudit's, plus who did it). */
export function consultantAuditRow(action, orgId, orgTitle, detail, viewingAs, actor, ownerId, ownerName, build) {
  return {
    title: String(action || '').slice(0, 120), action: String(action || '').slice(0, 120),
    orgId: orgId ? String(orgId) : '', orgTitle: String(orgTitle || ''),
    detail: typeof detail === 'string' ? detail.slice(0, 2000) : JSON.stringify(detail || {}).slice(0, 2000),
    viewingAs: viewingAs ? String(viewingAs).slice(0, 160) : '',
    ownerMemberId: ownerId, ownerName, at: new Date(), build,
    actorMemberId: String((actor && actor.wixMemberId) || ''), actorName: String((actor && actor.name) || '').slice(0, 80), actorRole: 'consultant'
  };
}

// SBS-007 (Dec 7 2026): a consultant can "View as" an admin of one of her own clients, to help them live.
// Pure rule; the caller (board.web.js consultantViewAs) passes the rows it read on the server and the signed-in member id.
// Allowed only when: the member is a consultant who covers orgId (never a Sterling group); the email is on THAT client's
// own adminList (read from the row, never trusted from the page); and the person is not the platform owner, not a
// consultant (herself or another), and not on any Sterling roster. Returns { orgId, email, name } or throws.
export const VIEW_AS_REFUSED = 'You can only view as an admin of one of your own clients.';
export function consultantViewAsCheck(p) {
  p = p || {};
  const orgs = p.orgs || [];
  const orgId = String(p.orgId || '');
  const email = String(p.email || '').trim().toLowerCase();
  if (!orgId || !email || !/^[^@\s]+@[^@\s]+$/.test(email)) throw new Error(VIEW_AS_REFUSED);
  if (NEVER.test(orgId) || !consultantCovers(orgs, p.wixMemberId, orgId)) throw new Error(VIEW_AS_REFUSED);
  const org = orgs.find(o => o && String(o._id) === orgId);
  const list = (org && org.settings && Array.isArray(org.settings.adminList)) ? org.settings.adminList : [];
  const hit = list.find(a => a && String(a.email || '').trim().toLowerCase() === email);
  if (!hit) throw new Error(VIEW_AS_REFUSED);
  const low = (xs) => new Set((xs || []).map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
  const nm = String(hit.name || '').trim().toLowerCase();
  if (low(p.ownerEmails).has(email) || (nm && low(p.ownerNames).has(nm))) throw new Error(VIEW_AS_REFUSED);
  if (low(p.sterlingEmails).has(email)) throw new Error(VIEW_AS_REFUSED);
  if (email === String(p.selfEmail || '').trim().toLowerCase()) throw new Error(VIEW_AS_REFUSED);
  const consNames = new Set();
  for (const o of orgs) for (const c of _list(o)) if (c && c.name) consNames.add(String(c.name).trim().toLowerCase());
  if (low(p.consultantEmails).has(email) || (nm && consNames.has(nm))) throw new Error(VIEW_AS_REFUSED);
  return { orgId, email, name: String(hit.name || '').trim() || email };
}

/** The group ids a consultant may see while viewing as someone: that person's admin groups that are also her clients. */
export function viewAsOrgIds(personOrgIds, consultantOrgIdList) {
  const mine = new Set((consultantOrgIdList || []).map(String));
  return (personOrgIds || []).map(String).filter(id => mine.has(id) && !NEVER.test(id));
}
