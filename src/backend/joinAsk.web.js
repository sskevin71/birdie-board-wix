// "Not in the MGA? Want to be?" (Kevin, Dec 16 2026): the request from the Sterling MGA log-in page (block bbs-joinask in
// public/membersApp.js). No log-in is made and nobody is signed in. The request is:
//   - kept as a MembershipRequests row (status 'director', source 'Not in the MGA button') for MGA Admin, Board & roles;
//   - kept as a line in the board's chat ("Membership requests");
//   - emailed to the club's membership director with an approve button, and to the board's inbox (mgasccinfo@gmail.com unless
//     the group row names another, backend/askBoard.js askBoardTo) as a heads-up (Kevin, Dec 28 2026; backend/joinFlow.js).
// While the group's test mode is on, sendEmail sends the email to the test address instead (backend/messageCenter.js).
// No more than 6 requests are taken in 10 minutes, and an email address with an open request is not taken twice.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { ASK_BOARD_ORGS } from 'backend/askBoard';
import { clubLookup, typeEligible, usesClubList } from 'backend/clubList';
import { joinAskCheck, joinAskClubLine, joinAskThanks, JOIN_ASK_SOURCE, JOIN_ASK_STATUS, JOIN_BOARD_STATUS } from 'backend/joinAsk';
import { joinToken, startJoin } from 'backend/joinFlow';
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
  const open = (await wixData.query('MembershipRequests').eq('organizationId', orgId).eq('source', JOIN_ASK_SOURCE).eq('email', q.email).hasSome('status', [JOIN_ASK_STATUS, JOIN_BOARD_STATUS]).limit(1).find(SA).catch(() => ({ items: [] }))).items[0];
  if (open) return { ok: true, done: `We already have your request, ${q.firstName}. ${open.status === JOIN_BOARD_STATUS ? `The club confirmed you’re eligible, and it’s with the ${club} board now.` : 'It’s with the club’s membership office now.'}` };

  const onRoster = !!(await wixData.query('Members').eq('organizationId', orgId).eq('email', q.email).limit(1).find(SA).catch(() => ({ items: [] }))).items[0];
  let cl = { clubCheck: '', clubMemberType: '', line: '' };
  if (usesClubList(orgId)) {
    const row = await clubLookup({ firstName: q.firstName, lastName: q.lastName, email: q.email }).catch(() => undefined);
    cl = joinAskClubLine(row, typeEligible);
  }
  const req = await wixData.insert('MembershipRequests', {
    organizationId: orgId, firstName: q.firstName, lastName: q.lastName, email: q.email, phone: q.phone,
    status: JOIN_ASK_STATUS, source: JOIN_ASK_SOURCE, directorToken: joinToken(), presidentToken: joinToken(),
    clubCheck: cl.clubCheck, clubMemberType: cl.clubMemberType, onRoster, submittedAt: new Date()
  }, SA);
  const sent = await startJoin(req, org, { clubLine: cl.line });
  return { ok: true, emailed: sent.board, directorEmailed: sent.director, test: sent.test, done: joinAskThanks(q, club) };
});
