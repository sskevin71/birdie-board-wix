// Birdie Board Solutions — platform owner (Kevin). Build OWN-1, Nov 19 2026.
// The owner is keyed on his Wix member ID, never on a name or a typed email. Every check runs here,
// in backend code, against the signed-in member Wix itself reports — the browser can't fake it.
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { consultantOf, consultantOrgIds, checkConsultantFor, consultantAuditRow } from 'backend/consultant';

export const OWNER_BUILD = 'OWN-1.1 · Nov 19, 2026';
export const PLATFORM_OWNER_ID = '9c35bbb3-246f-4857-9698-109a0e9e7af9';
export const PLATFORM_OWNER = { wixMemberId: PLATFORM_OWNER_ID, name: 'Kevin Squyres', email: 'sskevin71@gmail.com', membersRowId: 'm-1176567' };
const SA = { suppressAuth: true };

/** True only when the signed-in Wix member is the platform owner. */
export async function isPlatformOwner() {
  const m = await currentMember.getMember().catch(() => null);
  return !!m && m._id === PLATFORM_OWNER_ID;
}
export function isOwnerId(wixMemberId) { return !!wixMemberId && wixMemberId === PLATFORM_OWNER_ID; }

/** Throws unless the caller is the platform owner. */
export async function requireOwner() {
  if (!(await isPlatformOwner())) throw new Error('Platform owner only.');
  return PLATFORM_OWNER;
}

/** The owner stamp every Organization carries (written by the Organizations data hook in backend/data.js). */
export function ownerStamp() { return { wixMemberId: PLATFORM_OWNER_ID, name: PLATFORM_OWNER.name, role: 'owner', addedAt: new Date().toISOString() }; }

/** One row per owner action on a client's group: who, what, when, which org (and who he was viewing as). Never throws. */
export async function ownerAudit(action, orgId, detail, viewingAs) {
  try {
    let orgTitle = '';
    if (orgId) { const o = await wixData.get('Organizations', String(orgId), SA).catch(() => null); orgTitle = (o && o.title) || ''; }
    await wixData.insert('OwnerAudit', {
      title: String(action || '').slice(0, 120), action: String(action || '').slice(0, 120),
      orgId: orgId ? String(orgId) : '', orgTitle, detail: typeof detail === 'string' ? detail.slice(0, 2000) : JSON.stringify(detail || {}).slice(0, 2000),
      viewingAs: viewingAs ? String(viewingAs).slice(0, 160) : '', ownerMemberId: PLATFORM_OWNER_ID, ownerName: PLATFORM_OWNER.name, at: new Date(), build: OWNER_BUILD
    }, SA);
  } catch (e) { /* the log never blocks the work */ }
}

/** Log only when the signed-in member is the owner. Use after any write on a client's group. */
export async function auditIfOwner(action, orgId, detail, viewingAs) {
  if (await isPlatformOwner()) return ownerAudit(action, orgId, detail, viewingAs);
  // SBS-007 (Dec 7 2026): a consultant's save on one of her clients is logged too, with who she was viewing as (if anyone).
  try {
    const m = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
    if (!m || !m._id || !orgId) return;
    const orgs = await _allOrgs();
    if (!consultantOrgIds(orgs, m._id).includes(String(orgId))) return;
    const cd = m.contactDetails || {};
    await consultantAudit(action, orgId, detail, viewingAs, { wixMemberId: m._id, name: [cd.firstName, cd.lastName].filter(Boolean).join(' ') || String(m.loginEmail || '') });
  } catch (e) { /* the log never blocks the work */ }
}

/** Does an org show Kevin's owner badge / log to its own admins? Off unless Kevin turns it on. */
export function ownerVisibleTo(org) { return !!(org && org.settings && org.settings.showOwner); }


// ---------- View as, everywhere (Kevin, Dec 3 2026) ----------
// "When I am in viewing-as mode I should see exactly what they see", on every page and after every tap, until Exit.
// The person being viewed is kept on the owner's own roster row (viewAs: { rowId, name, email, until }), so it follows him
// from My Event Center to the MGA page and the MGA admin page. Only the owner's sign-in ever reads it. While it is on, the
// MGA and MGA admin pages answer as that person and change nothing (view only).
export const VIEW_AS_MSG = 'You are viewing as someone else, so nothing is changed. Tap Exit on the "Viewing as" bar to make changes as yourself.';
export function viewAsOf(ownerRow) {
  const v = ownerRow && ownerRow.viewAs;
  if (!v || !v.until) return null;
  const until = new Date(v.until && v.until.$date ? v.until.$date : v.until).getTime();
  return until > Date.now() ? v : null;
}
/** The owner's roster row (it carries the view-as note). */
export async function ownerRow() { return wixData.get('Members', PLATFORM_OWNER.membersRowId, SA).catch(() => null); }
/** The roster row being viewed as: undefined = not viewing as anyone; null = viewing as someone who is not on this roster. */
export async function viewAsRow(kevinRow, orgId) {
  const v = viewAsOf(kevinRow);
  if (!v) return undefined;
  if (!v.rowId) return null;
  const t = await wixData.get('Members', String(v.rowId), SA).catch(() => null);
  return t && t.organizationId === orgId && t._id !== kevinRow._id ? t : null;
}
/** Turn view-as on (target: { rowId, name, email }) or off (null). Owner only: the caller checks. */
export async function ownerViewSet(target) {
  const k = await ownerRow();
  if (!k) return null;
  if (target) k.viewAs = { rowId: target.rowId || null, name: String(target.name || '').slice(0, 120), email: String(target.email || '').toLowerCase().slice(0, 200), until: new Date(Date.now() + 12 * 3600 * 1000) };
  else if (k.viewAs) k.viewAs = null;
  else return null;
  await wixData.update('Members', k, SA);
  return k.viewAs;
}

// SBS-003 (Dec 7 2026): consultant role. Pure rules in backend/consultant.js; here the signed-in member Wix reports.
async function _allOrgs() {
  let r = await wixData.query('Organizations').limit(1000).find(SA); const out = r.items.slice();
  while (r.hasNext()) { r = await r.next(); out.push(...r.items); }
  return out;
}
/** The signed-in member's consultant scope: { wixMemberId, consultancy: {consultancyId,name}|null, orgIds: [...] }. Never throws. */
export async function consultantScope(wm) {
  try {
    const m = wm || await currentMember.getMember().catch(() => null);
    if (!m || !m._id) return { wixMemberId: '', consultancy: null, orgIds: [] };
    const orgs = await _allOrgs();
    return { wixMemberId: m._id, consultancy: consultantOf(orgs, m._id), orgIds: consultantOrgIds(orgs, m._id) };
  } catch (e) { return { wixMemberId: '', consultancy: null, orgIds: [] }; }
}
/** Throws "Consultants of this client only." unless the signed-in member is the owner or a consultant of orgId. */
export async function requireConsultantFor(orgId) {
  const m = await currentMember.getMember().catch(() => null);
  const orgs = m ? await _allOrgs() : [];
  return checkConsultantFor(orgs, m && m._id, orgId, !!m && m._id === PLATFORM_OWNER_ID);
}
/** A consultant's write on a client: one OwnerAudit row with who did it, so Kevin's owner log shows it. Never throws. */
export async function consultantAudit(action, orgId, detail, viewingAs, actor) {
  try {
    let orgTitle = '';
    if (orgId) { const o = await wixData.get('Organizations', String(orgId), SA).catch(() => null); orgTitle = (o && o.title) || ''; }
    await wixData.insert('OwnerAudit', consultantAuditRow(action, orgId, orgTitle, detail, viewingAs, actor, PLATFORM_OWNER_ID, PLATFORM_OWNER.name, OWNER_BUILD), SA);
  } catch (e) { /* the log never blocks the work */ }
}
