// Ask the Board from the Sterling MGA member screens (/members, block bbs-askb in public/membersApp.js).
// Kevin, Dec 15 2026: the message goes to mgasccinfo@gmail.com (backend/askBoard.js). A signed-in member's note carries his
// name, email and cell from his own roster row, and lands in his own Message the board thread on /board so the board can
// answer there too. Someone signed out (the log-in screen) types a name and an email or phone; those notes share one
// "Ask the Board" thread on /board, and no more than 6 of them are taken in 10 minutes.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { askBoardCheck, ASK_BOARD_ORGS } from 'backend/askBoard';
import { sendBoardAsk } from 'backend/askBoardSend';
const SA = { suppressAuth: true };
const DEFAULT_ORG = 'sterling-mga';
export const ASK_VISITOR_LIMIT = 6;

async function rosterRow(orgId) {
  const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
  if (!wm) return null;
  const email = String(wm.loginEmail || '').toLowerCase();
  let r = await wixData.query('Members').eq('organizationId', orgId).eq('wixMemberId', wm._id).limit(1).find(SA);
  if (!r.items.length && email) r = await wixData.query('Members').eq('organizationId', orgId).eq('email', email).limit(1).find(SA);
  return r.items[0] || null;
}

export const askTheBoard = webMethod(Permissions.Anyone, async (form) => {
  const f = form || {};
  const c = String(f.club || '').trim().toLowerCase();
  const orgId = ASK_BOARD_ORGS[c] ? c : DEFAULT_ORG;
  const member = await rosterRow(orgId).catch(() => null);
  const q = askBoardCheck(f, member);
  if (!q.ok) return Object.assign({ needContact: !member }, q);
  const page = String(f.page || 'MGA site').replace(/\s+/g, ' ').trim().slice(0, 120);
  let chatRow;
  if (member) {
    chatRow = { organizationId: orgId, memberId: member._id, memberName: q.name, eventId: null, text: q.text, fromBoard: false, by: q.name, at: new Date(), seenByBoard: false, seenByPlayer: true };
  } else {
    const since = new Date(Date.now() - 10 * 60000);
    const recent = await wixData.query('BoardChat').eq('memberId', 'ask-board').ge('at', since).count(SA).catch(() => 0);
    if (recent >= ASK_VISITOR_LIMIT) return { ok: false, error: 'The board has a lot of questions right now. Try again in a few minutes.' };
    chatRow = { organizationId: orgId, memberId: 'ask-board', memberName: 'Ask the Board', eventId: null,
      text: `${q.name} (not signed in)${q.email ? ' <' + q.email + '>' : ''}${q.phone ? ' ' + q.phone : ''}, on ${page}: ${q.text}`.slice(0, 4000),
      fromBoard: false, by: q.name, at: new Date(), seenByBoard: false, seenByPlayer: true };
  }
  const r = await sendBoardAsk(orgId, q, { page, admin: false, chatRow });
  return { ok: true, emailed: r.emailed, test: r.test, signedIn: !!member, name: q.name };
});
