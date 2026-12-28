// The approval steps for "Not in the MGA? Want to be?" requests (Kevin, Dec 28 2026): the club's membership director confirms
// the person is eligible, then the MGA board approves. Used by joinAsk.web.js (a new request), mga.web.js (the emailed links,
// /members?club=...&mr=TOKEN, no log-in) and board.web.js (Approve / Decline on MGA Admin, Board & roles).
// Not web methods: each caller checks who is asking first. Words and emails are in joinAsk.js. Test: tests/local/join-flow.mjs.
import wixData from 'wix-data';
import crypto from 'crypto';
import { sendEmail, orgInfo } from 'backend/messageCenter';
import { askBoardTo, ASK_BOARD_ORGS } from 'backend/askBoard';
import { typeEligible } from 'backend/clubList';
import { joinAskClubLine, joinAskEmail, joinDirectorEmail, joinApproveEmail, joinNotEligibleEmail, joinWelcomeEmail, joinStage,
  JOIN_ASK_SOURCE, JOIN_ASK_STATUS, JOIN_BOARD_STATUS, FRESH_MS } from 'backend/joinAsk';

const SA = { suppressAuth: true };
/** A link's key: 40 hex characters from the server's random source. */
export const joinToken = () => crypto.randomBytes(20).toString('hex');
export const isJoinAsk = (r) => !!r && r.source === JOIN_ASK_SOURCE;

const orgRow = (id) => wixData.get('Organizations', id, SA).catch(() => null);
const clubName = (org, orgId) => ASK_BOARD_ORGS[orgId] || (org && org.title) || 'MGA';
const directorOf = (org) => ((org && org.settings) || {}).membershipDirector || null;
const directorName = (org) => (directorOf(org) || {}).name || '';
const person = (r) => ({ firstName: r.firstName, lastName: r.lastName, name: `${r.firstName} ${r.lastName}`, email: r.email, phone: r.phone || '' });
const parse = (t) => { try { return JSON.parse(t || 'null') || null; } catch (e) { return null; } };
/** What the club's list said when the person asked, or '' when there is no list on the site (nothing to tell anyone). */
const clubLineOf = (r) => {
  if (!r.clubCheck || r.clubCheck === 'no club list') return '';
  return joinAskClubLine(r.clubCheck === 'not on the club list' ? null : { memberType: r.clubMemberType || '' }, typeEligible).line;
};
const clubUrl = async (orgId) => {
  const info = await orgInfo(orgId).catch(() => ({}));
  const base = ((info && info.siteUrl) || 'https://www.birdieboardsolutions.com/members').replace(/\/members.*$/, '');
  return `${base}/members?club=${orgId}`;
};
const mail = (to, orgId, m) => sendEmail({ organizationId: orgId, ...to }, m.subject, m.body, m.html).catch((e) => ({ ok: false, reason: String((e && e.message) || e) }));
const boardMail = (org, orgId, m) => mail({ email: askBoardTo(org), firstName: clubName(org, orgId), lastName: 'board' }, orgId, m);
const chat = (orgId, text, by) => wixData.insert('BoardChat', {
  organizationId: orgId, memberId: 'membership', memberName: 'Membership requests', eventId: null,
  text: String(text).replace(/\s+/g, ' ').trim(), fromBoard: false, by, at: new Date(), seenByBoard: false, seenByPlayer: true
}, SA).catch(() => null);

/** A new request: email the membership director her Approve and Deny buttons, then tell the board. r: the saved MembershipRequests row. */
export async function startJoin(r, org, { clubLine = '' } = {}) {
  const orgId = r.organizationId, q = person(r), club = clubName(org, orgId), d = directorOf(org), url = await clubUrl(orgId);
  const directorLink = `${url}&mr=${r.directorToken}`;
  const line = clubLineOf(r);
  let sentD = { ok: false };
  if (d && d.email) sentD = await mail({ email: d.email, firstName: String(d.name || '').split(' ')[0], lastName: String(d.name || '').split(' ').slice(1).join(' ') }, orgId, joinDirectorEmail(q, { club, clubLine: line, link: directorLink, when: r.submittedAt }));
  const okD = !!(sentD && sentD.ok);
  const sentB = await boardMail(org, orgId, joinAskEmail(q, { club, clubLine: clubLine || line, onRoster: r.onRoster, when: r.submittedAt, director: directorName(org), directorEmailed: okD, directorLink }));
  await chat(orgId, `${q.name} (${q.email}, ${q.phone}) asked to join. ${clubLine || line}${r.onRoster ? ' This email is already on the MGA roster.' : ''} ${okD ? `${directorName(org) || 'The membership director'} was emailed to confirm they’re eligible.` : 'The membership director could not be emailed: open the request on Board & roles for the link to send.'}`, 'Join request');
  return { director: okD, board: !!(sentB && sentB.ok), test: !!(sentB && sentB.test) };
}

/** She has answered and the board has not: she may still add a note or change her answer. */
const canChange = (r) => !!parse(r.directorDecision) && !r.presidentDecision && (r.status === JOIN_BOARD_STATUS || r.status === 'declined');

/** What the emailed link's page shows. role: 'director' or 'board'. */
export async function joinView(r, role, message) {
  const org = await orgRow(r.organizationId), d = parse(r.directorDecision);
  return {
    ask: true, title: clubName(org, r.organizationId), role, message: message || '', status: r.status,
    stage: joinStage(r.status, directorName(org)), directorName: directorName(org) || 'The club’s membership director',
    myTurn: r.status === role, fresh: Date.now() - new Date(r.submittedAt).getTime() < FRESH_MS,
    answer: role === JOIN_ASK_STATUS && d ? { yes: !!d.yes, at: d.at, note: d.note || '', canChange: canChange(r) } : null, clubLine: clubLineOf(r), confirmed: d && d.yes ? { at: d.at, note: d.note || '' } : null,
    request: { ...person(r), submittedAt: r.submittedAt, onRoster: !!r.onRoster }
  };
}

/** Put an approved person on the roster. Returns { id, ghin } or { error }. */
async function addToRoster(r) {
  const now = new Date(), yr = Number(now.toLocaleDateString('en-US', { year: 'numeric', timeZone: 'America/Chicago' })), mo = Number(now.toLocaleDateString('en-US', { month: 'numeric', timeZone: 'America/Chicago' }));
  const years = mo >= 11 ? [yr, yr + 1] : [yr]; // someone let in at the end of a season is in for the next one too
  const email = String(r.email || '').trim().toLowerCase();
  const same = (await wixData.query('Members').eq('organizationId', r.organizationId).eq('email', email).find(SA)).items;
  const nm = (x) => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
  const mine = same.find(m => nm(m.lastName) === nm(r.lastName));
  if (!mine && same.length) return { error: `${email} is already on ${same[0].firstName} ${same[0].lastName}’s roster line, and two members can’t share one log-in email. Ask ${r.firstName} for a different email, decline this one, and have them send the form again.` };
  const seasons = (m) => [...new Set([...((m && m.activeSeasons) || []), ...years])];
  if (mine) {
    const row = { ...mine, active: true, cell: mine.cell || r.phone || '', activeSeasons: seasons(mine), joinedMga: mine.joinedMga || now };
    await wixData.update('Members', row, SA);
    return { id: mine._id, ghin: String(mine.ghin || ''), already: mine.active !== false };
  }
  const id = `m-new-${String(r._id).replace(/[^A-Za-z0-9]/g, '').slice(0, 24)}`; // one roster row per request, however many times it is pressed
  const had = await wixData.get('Members', id, SA).catch(() => null);
  if (!had) await wixData.insert('Members', { _id: id, organizationId: r.organizationId, firstName: r.firstName, lastName: r.lastName, email, cell: r.phone || '', ghin: '', role: 'member', active: true, approvedForPartnerList: true, activeSeasons: seasons(null), joinedMga: now }, SA);
  return { id, ghin: String((had && had.ghin) || '') };
}

/**
 * One decision. requestId: the row; role: 'director' (is the person eligible?) or 'board' (approve?); by: who pressed it.
 * change: the director asked to switch the answer she already gave (allowed until the board decides).
 * Returns { ok, message, r } or { ok: false, error }. A request that has moved on is never decided twice.
 */
export async function decideJoin(requestId, role, yes, note, by, change) {
  const r = await wixData.get('MembershipRequests', requestId, { ...SA, consistentRead: true });
  if (!isJoinAsk(r)) return { ok: false, error: 'That request is no longer here.' };
  if (role !== JOIN_ASK_STATUS && role !== JOIN_BOARD_STATUS) return { ok: false, error: 'That request is no longer here.' };
  const was = role === JOIN_ASK_STATUS && canChange(r) ? parse(r.directorDecision) : null;
  const changed = !!was && change === true && was.yes !== !!yes;
  if (was && !changed && was.yes === !!yes) { // the same answer again: only a new note is kept
    const more = String(note || '').trim().slice(0, 500);
    if (!more || more === was.note) return { ok: true, r, message: `Thank you. You already ${was.yes ? 'approved' : 'denied'} this request.` };
    r.directorDecision = JSON.stringify({ ...was, note: more });
    await wixData.update('MembershipRequests', r, SA);
    await chat(r.organizationId, `${by} added a note about ${r.firstName} ${r.lastName}: ${more}`, by);
    return { ok: true, r, message: 'Thank you. The MGA board can see your note.' };
  }
  if (r.status !== role && !changed) return { ok: true, r, message: r.status === JOIN_ASK_STATUS ? 'The club hasn’t confirmed this person yet.' : 'This request was already answered.' };
  note = String(note || '').trim().slice(0, 500);
  const orgId = r.organizationId, org = await orgRow(orgId), club = clubName(org, orgId), q = person(r), url = await clubUrl(orgId);
  const stamp = JSON.stringify({ yes: !!yes, note, by, at: new Date() });
  let message;
  if (role === JOIN_ASK_STATUS) {
    r.directorDecision = stamp;
    r.status = yes ? JOIN_BOARD_STATUS : 'declined';
    r.decidedAt = yes ? null : new Date();
    await wixData.update('MembershipRequests', r, SA);
    const m = yes
      ? joinApproveEmail(q, { club, clubLine: clubLineOf(r), link: `${url}&mr=${r.presidentToken}`, director: by, note, changed, when: r.submittedAt })
      : joinNotEligibleEmail(q, { club, director: by, note, changed });
    const s = await boardMail(org, orgId, m);
    message = yes ? `Thank you. You approved ${q.name}, and the ${club} board has it now.` : `Thank you. You denied ${q.name}’s request. It’s closed, and the ${club} board was told.`;
    await chat(orgId, yes ? `${by} ${changed ? 'changed the answer and ' : ''}confirmed ${q.name} is eligible. Waiting on the board: approve or decline on Board & roles, Membership requests.${note ? ' Note: ' + note : ''}${s && s.ok ? '' : ' (The email to the board did not go out.)'}`
      : `${by} ${changed ? 'changed the answer and ' : ''}said ${q.name} isn’t eligible. The request is closed and ${q.firstName} has not been told.${note ? ' Note: ' + note : ''}`, by);
    return { ok: true, r, message };
  }
  if (yes) {
    const m = await addToRoster(r);
    if (m.error) return { ok: false, error: m.error };
    r.presidentDecision = stamp; r.decidedAt = new Date(); r.status = 'approved'; r.memberId = m.id;
    await wixData.update('MembershipRequests', r, SA);
    const s = await mail({ email: r.email, firstName: r.firstName, lastName: r.lastName }, orgId, joinWelcomeEmail(q, { club, loginUrl: url, ghin: m.ghin, boardEmail: askBoardTo(org) }));
    const told = s && s.ok ? `We emailed ${q.firstName} how to log in.` : `The welcome email did not go out, so please send ${q.firstName} the log-in link: ${url}`;
    message = `${q.name} is ${m.already ? 'already ' : ''}on the roster. ${told}`;
    await chat(orgId, `${by} approved ${q.name}. ${m.already ? 'Already' : 'Added'} on the roster${m.ghin ? '' : ' with no GHIN yet: they add it the first time they log in'}. ${told}`, by);
    return { ok: true, r, message };
  }
  r.presidentDecision = stamp; r.decidedAt = new Date(); r.status = 'declined';
  await wixData.update('MembershipRequests', r, SA);
  message = `Declined. The request is closed. The site didn’t tell ${q.firstName}, so that’s yours to do: ${q.email} or ${q.phone}.`;
  await chat(orgId, `${by} declined ${q.name}. ${q.firstName} has not been told.${note ? ' Note: ' + note : ''}`, by);
  return { ok: true, r, message };
}

/** The list for MGA Admin. can: may this admin decide? */
export async function joinAsksForBoard(rows, orgId, can) {
  const org = await orgRow(orgId), url = await clubUrl(orgId), dn = directorName(org);
  return rows.map(r => {
    const d = parse(r.directorDecision), p = parse(r.presidentDecision);
    return {
      _id: r._id, name: `${r.firstName} ${r.lastName}`, firstName: r.firstName, email: r.email, phone: r.phone || '', submittedAt: r.submittedAt,
      status: r.status, stage: joinStage(r.status, dn), club: clubLineOf(r).replace(/^Club list: /, ''), onRoster: !!r.onRoster,
      confirmed: d ? { yes: !!d.yes, by: d.by || dn, at: d.at, note: d.note || '' } : null,
      decided: p ? { yes: !!p.yes, by: p.by || '', at: p.at, note: p.note || '' } : null, decidedAt: r.decidedAt || null,
      directorLink: can && r.status === JOIN_ASK_STATUS && r.directorToken ? `${url}&mr=${r.directorToken}` : null
    };
  });
}
