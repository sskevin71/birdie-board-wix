// Ask the Board (Kevin, Dec 15 2026): sends one note to the board's inbox (mgasccinfo@gmail.com, see backend/askBoard.js)
// and keeps it in the board's chat on /board. Used by askTheBoard (member screens, backend/askBoard.web.js) and
// boardTellKevin (MGA Admin screens, backend/board.web.js). Goes through sendEmail, so while the group's test mode is on
// (Organizations.settings.testMode) the email goes to the test address instead, marked "[TEST for mgasccinfo@gmail.com]".
import wixData from 'wix-data';
import { sendEmail } from 'backend/messageCenter';
import { askBoardTo, askBoardEmail, ASK_BOARD_ORGS } from 'backend/askBoard';
const SA = { suppressAuth: true };

/** q: askBoardCheck's result. chatRow: the BoardChat row to keep (or null). Returns { ok, emailed, test }. */
export async function sendBoardAsk(orgId, q, { page = '', admin = false, chatRow = null } = {}) {
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  const club = ASK_BOARD_ORGS[orgId] || (org && org.title) || 'MGA';
  const to = askBoardTo(org);
  if (chatRow) await wixData.insert('BoardChat', chatRow, SA).catch(() => null);
  const m = askBoardEmail(q, { club, page, admin, when: new Date() });
  const r = await sendEmail({ email: to, organizationId: orgId, firstName: club, lastName: 'board' }, m.subject, m.body, m.html)
    .catch((e) => ({ ok: false, reason: String((e && e.message) || e) }));
  return { ok: true, emailed: !!(r && r.ok), test: !!(r && r.test) };
}
