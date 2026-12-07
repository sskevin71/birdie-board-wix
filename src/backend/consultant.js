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
