// "Not in the MGA? Want to be?" (Kevin, Dec 16 2026): the request from the Sterling MGA log-in page (block bbs-joinask in
// public/membersApp.js). No log-in is made and nobody is signed in. The request is:
//   - kept as a MembershipRequests row (status 'board', source 'Not in the MGA button') for MGA Admin, Board & roles;
//   - kept as a line in the board's chat ("Membership requests");
//   - emailed to the board's inbox (mgasccinfo@gmail.com unless the group row names another, backend/askBoard.js askBoardTo).
// While the group's test mode is on, sendEmail sends the email to the test address instead (backend/messageCenter.js).
// No more than 6 requests are taken in 10 minutes, and one email address is taken once a day.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { sendEmail } from 'backend/messageCenter';
import { askBoardTo, ASK_BOARD_ORGS } from 'backend/askBoard';
import { clubLookup, typeEligible, usesClubList } from 'backend/clubList';
import { joinAskCheck, joinAskClubLine, joinAskEmail, joinAskThanks, JOIN_ASK_SOURCE, JOIN_ASK_STATUS } from 'backend/joinAsk';
const SA = { suppressAuth: true };
const DEFAULT_ORG = 'sterling-mga';
export const JOIN_ASK_LIMIT = 6;

export const askToJoinMga = webMethod(Permissions.Anyone, async (form) => {
  const f = form || {};
  const c = String(f.club || '').trim().toLowerCase();
  const orgId = ASK_BOARD_ORGS[c] ? c : DEFAULT_ORG;
  const q = joinAskCheck(f);
  if (!q.ok) return q;
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  const club = ASK_BOARD_ORGS[orgId] || (org && org.title) || 'MGA';

  const since = new Date(Date.now() - 10 * 60000);
  const recent = await wixData.query('MembershipRequests').eq('source', JOIN_ASK_SOURCE).ge('submittedAt', since).count(SA).catch(() => 0);
  if (recent >= JOIN_ASK_LIMIT) return { ok: false, error: 'The board has a lot of requests right now. Please try again in a few minutes.' };
  const day = new Date(Date.now() - 24 * 3600000);
  const dupe = (await wixData.query('MembershipRequests').eq('organizationId', orgId).eq('source', JOIN_ASK_SOURCE).eq('email', q.email).ge('submittedAt', day).limit(1).find(SA).catch(() => ({ items: [] }))).items[0];
  if (dupe) return { ok: true, done: `We already have your request from today, ${q.firstName}. The ${club} board will contact you.` };

  const onRoster = !!(await wixData.query('Members').eq('organizationId', orgId).eq('email', q.email).limit(1).find(SA).catch(() => ({ items: [] }))).items[0];
  let cl = { clubCheck: '', clubMemberType: '', line: '' };
  if (usesClubList(orgId)) {
    const row = await clubLookup({ firstName: q.firstName, lastName: q.lastName, email: q.email }).catch(() => undefined);
    cl = joinAskClubLine(row, typeEligible);
  }
  await wixData.insert('MembershipRequests', {
    organizationId: orgId, firstName: q.firstName, lastName: q.lastName, email: q.email, phone: q.phone,
    status: JOIN_ASK_STATUS, source: JOIN_ASK_SOURCE, clubCheck: cl.clubCheck, clubMemberType: cl.clubMemberType,
    onRoster, submittedAt: new Date()
  }, SA);
  await wixData.insert('BoardChat', {
    organizationId: orgId, memberId: 'membership', memberName: 'Membership requests', eventId: null,
    text: `${q.name} (${q.email}, ${q.phone}) asked to join with the "Not in the MGA? Want to be?" button. ${cl.line}${onRoster ? ' This email is already on the MGA roster.' : ''} The request was emailed to the board.`.replace(/\s+/g, ' ').trim(),
    fromBoard: false, by: 'Join request', at: new Date(), seenByBoard: false, seenByPlayer: true
  }, SA).catch(() => null);
  const m = joinAskEmail(q, { club, clubLine: cl.line, onRoster, when: new Date() });
  const r = await sendEmail({ email: askBoardTo(org), organizationId: orgId, firstName: club, lastName: 'board' }, m.subject, m.body, m.html)
    .catch((e) => ({ ok: false, reason: String((e && e.message) || e) }));
  return { ok: true, emailed: !!(r && r.ok), test: !!(r && r.test), done: joinAskThanks(q, club) };
});
