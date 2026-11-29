// Birdie Board Solutions — platform owner (Kevin). Build OWN-1, Nov 19 2026.
// The owner is keyed on his Wix member ID, never on a name or a typed email. Every check runs here,
// in backend code, against the signed-in member Wix itself reports — the browser can't fake it.
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';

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
  if (await isPlatformOwner()) await ownerAudit(action, orgId, detail, viewingAs);
}

/** Does an org show Kevin's owner badge / log to its own admins? Off unless Kevin turns it on. */
export function ownerVisibleTo(org) { return !!(org && org.settings && org.settings.showOwner); }
