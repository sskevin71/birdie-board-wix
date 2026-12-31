// Search for a group, ask to join, and the organizer's yes or no (Kevin, Dec 30 2026). Rules: backend/groupAccess.js.
// One BBSStore row per group, bbsJoin~<group id>; the public store paths cannot reach it (clients.web.js _stPath). Emails nobody.
import wixData from 'backend/safeData';
import { cleanBook, askState } from 'backend/groupAccess';
const SA = { suppressAuth: true }, FRESH = { suppressAuth: true, consistentRead: true }, COLL = 'BBSStore';
const idOf = org => 'bbsJoin~' + org;

export async function readJoin(orgId) { const r = await wixData.get(COLL, idOf(orgId), FRESH).catch(() => null); return cleanBook(r && r.data); }
export async function saveJoin(orgId, book, by) {
  await wixData.save(COLL, { _id: idOf(orgId), title: 'bbsJoin/' + orgId, path: 'bbsJoin/' + orgId, parent: 'bbsJoin', docId: orgId, scope: 'bbsJoin', data: book, updatedBy: String(by || '') }, SA);
}
/** Every group's join book: Map(group id -> book). */
export async function joinBooks() {
  const r = await wixData.query(COLL).eq('scope', 'bbsJoin').limit(1000).find(FRESH).catch(() => ({ items: [] }));
  return new Map(r.items.map(x => [String(x.docId), cleanBook(x.data)]));
}
/** board.web.js _gRole: did this group's organizer say yes to him? The books are read once per call. */
export async function letIn(orgId, me) {
  if (!me._joins) me._joins = await joinBooks();
  return askState(me._joins.get(orgId), { id: me.wm && me.wm._id, emails: me.emails }) === 'in';
}
