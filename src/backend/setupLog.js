// Birdie Board Solutions — the change record of an event's set-up (Kevin, Dec 31 2026: "a way that we can track things and change things,
// and you understand that it's tracked"). One BBSStore row per save, never edited and never removed: who, when, where, and each number from
// what to what. BBSStore is closed to visitors, and the event pages' own store calls cannot reach these rows (their path is not on that list).
import wixData from 'wix-data';

const SA = { suppressAuth: true, suppressHooks: true }, COLL = 'BBSStore', PARENT = 'bbsEventLog';
/** Writes one record. Returns true when it is saved; a save of the event never fails because of it, the caller says so instead. */
export async function logSetup({ eventId, title, organizationId, by, where, changes, made }) {
  if (!eventId || (!made && !(changes || []).length)) return true;
  const at = new Date().toISOString(), id = `${PARENT}~${eventId}~${at.replace(/\D/g, '')}-${Math.random().toString(36).slice(2, 7)}`;
  const row = { _id: id, title: `${title || eventId}: set-up change`, path: id.replace(/~/g, '/'), parent: PARENT, docId: String(eventId), scope: String(eventId), updatedBy: by || '',
    data: { at, by: by || '', where: where || '', made: !!made, title: title || '', organizationId: organizationId || '', changes: (changes || []).slice(0, 120).map(c => ({ key: c.key || '', label: c.label, from: String(c.from == null ? '' : c.from).slice(0, 400), to: String(c.to == null ? '' : c.to).slice(0, 400) })) } };
  for (let i = 0; i < 2; i++) { try { await wixData.insert(COLL, row, SA); return true; } catch (e) { if (/already exists|WD_ITEM_ALREADY/i.test(String(e && e.message))) return true; if (i) console.error('setup log', eventId, String(e && e.message)); } }
  return false;
}
/** The record of one event (or of a club's prices, eventId 'club-<org>'), newest first. */
export async function setupLog(eventId, limit = 200) {
  const r = await wixData.query(COLL).eq('parent', PARENT).eq('docId', String(eventId || '-')).limit(1000).find(SA);
  return r.items.map(x => x.data).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, limit);
}
