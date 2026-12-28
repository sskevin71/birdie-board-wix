// "Not in the MGA? Want to be?" (Kevin, Dec 16 2026): a button under the Sterling MGA log-in box. Someone who is not in the
// MGA types a name, email and phone; the request is emailed to the MGA board's inbox (mgasccinfo@gmail.com, backend/askBoard.js)
// and kept for the board on MGA Admin (Board & roles). It never signs anyone in and never makes a log-in: the board talks to
// the club's membership office (Joaquina) and adds the member the usual way.
// The MGA voted (Kevin, Dec 16 2026) to let Sterling Country Club wait-list members join the MGA, so a wait-list membership on
// the club's list is a "can join" type now (backend/clubList.js NOT_ELIGIBLE_TYPES).
// Kevin, Dec 28 2026: "Joaquina should get an email also when someone wants to join mga. She should get an approval button
// confirming they are eligible then she approves and it comes to the board for approval." So each request now goes:
//   'director'  the club's membership director (Organizations.settings.membershipDirector) is emailed Approve and Deny buttons
//               (Kevin, Dec 28 2026: "can the email itself have a voting button? So she can say approve or deny, versus having to
//               like log in"): one tap answers, with no log-in;
//   'board'     she confirmed: the board's inbox is emailed a link with the Approve button, and MGA Admin shows Approve / Decline;
//   'approved'  on the roster, and the person is emailed how to log in;   'declined'  closed (the board is told, the person is not).
// The steps themselves are in backend/joinFlow.js. Fetching an emailed link never decides anything, because mail scanners
// open links on their own: her answer is recorded by the page once it is open on her screen (block bbs-joinask), and only when the
// request is more than FRESH_MS old; before that, or if the page can't tell, she taps once more. She can change her answer until
// the board decides.
// Pure helpers only (no data calls), so tests/local/join-ask.mjs can run them in Node.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const digits = (s) => String(s == null ? '' : s).replace(/\D/g, '');
/** "(281) 555-0100" from any 10-digit US number (same as askBoard.js phoneText). */
const phoneText = (p) => { const d = digits(p).replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : clip(p, 30); };
const htmlEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const JOIN_ASK_SOURCE = 'Not in the MGA button';
/** A new request waits on the membership director first, then on the board (Kevin, Dec 28 2026). */
export const JOIN_ASK_STATUS = 'director';
export const JOIN_BOARD_STATUS = 'board';
/** Mail scanners open every link within moments of delivery; a vote link used this soon asks for one more tap. */
export const FRESH_MS = 3 * 60 * 1000;
/** Plain words for a request's stage. director: the membership director's name. */
export const joinStage = (status, director) => ({ director: `Waiting on ${director || 'the club’s membership director'}`, board: 'Waiting on the MGA board', approved: 'Approved and added to the roster', declined: 'Declined' }[status] || String(status || ''));

/** Checks the form. Returns { ok:false, error } or { ok:true, firstName, lastName, name, email, phone }. */
export function joinAskCheck(form) {
  const f = form || {};
  const firstName = clip(f.firstName, 40), lastName = clip(f.lastName, 40);
  const email = String(f.email || '').trim().toLowerCase().slice(0, 120);
  const phone = String(f.phone || '').trim().slice(0, 30);
  if (!firstName || !lastName) return { ok: false, error: 'Add your first and last name.' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Add a good email address so the board can answer you.' };
  const d = digits(phone).replace(/^1(?=\d{10}$)/, '');
  if (d.length < 10) return { ok: false, error: 'Add your phone number, area code first.' };
  return { ok: true, firstName, lastName, name: `${firstName} ${lastName}`, email, phone: phoneText(phone) };
}

/**
 * What the club's member list says about the person, in words for the board.
 * c: the club list row (clubLookup): undefined = no list loaded on the site, null = not found, else the row.
 * eligible(type): backend/clubList.js typeEligible. Returns { clubCheck, clubMemberType, line }.
 */
export function joinAskClubLine(c, eligible) {
  if (c === undefined) return { clubCheck: 'no club list', clubMemberType: '', line: 'Club list: not loaded on the site, so check the membership with the club office.' };
  if (c === null) return { clubCheck: 'not on the club list', clubMemberType: '', line: 'Club list: not found on the club’s member list. Check with the club office.' };
  const type = clip(c.memberType, 60);
  if (!type) return { clubCheck: 'on the club list', clubMemberType: '', line: 'Club list: on the club’s member list, with no membership type.' };
  const wait = /wait/i.test(type);
  if (eligible(type)) return { clubCheck: 'eligible', clubMemberType: type, line: `Club list: ${type} member.${wait ? ' The MGA voted to let wait-list members join.' : ''}` };
  return { clubCheck: 'not eligible', clubMemberType: type, line: `Club list: ${type} member, a membership type the MGA has not opened (junior and prepaid golf).` };
}

const whenCentral = (when) => new Date(when).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' });
const tidy = (lines) => lines.filter((l, i, a) => l != null && (l !== '' || (i > 0 && a[i - 1] !== ''))).join('\n').trim();
const wrap = (inner) => `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1b1f1c">${inner}</div>`;
const para = (t) => `<p style="margin:0 0 12px">${htmlEsc(t)}</p>`;
const gold = (t) => t ? `<p style="margin:0 0 12px;padding:10px 12px;border-left:4px solid #C9A227;background:#FAF7EC">${htmlEsc(t)}</p>` : '';
const button = (href, label) => `<p style="margin:16px 0"><a href="${htmlEsc(href)}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#0B1F33;color:#F8F6EF;text-decoration:none;font-weight:700;font-size:18px">${htmlEsc(label)}</a></p>`;
/** Two buttons side by side, as a table so every mail app draws them. */
const voteButtons = (yes, no) => {
  const cell = (href, label, bg, fg, line) => `<td style="padding:0 12px 0 0"><a href="${htmlEsc(href)}" style="display:inline-block;white-space:nowrap;padding:14px 22px;border-radius:12px;border:2px solid ${line};background:${bg};color:${fg};text-decoration:none;font-weight:700;font-size:20px;line-height:1.2">${label}</a></td>`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:18px 0 14px"><tr>${cell(yes, '&#10003; Approve', '#1F5A33', '#FFFFFF', '#1F5A33')}${cell(no, '&#10007; Deny', '#FFFFFF', '#8A1F1F', '#8A1F1F')}</tr></table>`;
};
const plainLink = (href) => `<p style="margin:0 0 12px;color:#555;overflow-wrap:anywhere;word-break:break-word">If the button doesn’t open, copy this address into your browser:<br><a href="${htmlEsc(href)}">${htmlEsc(href)}</a></p>`;
const facts = (q, when) => {
  const row = (k, v) => v ? `<tr><td style="padding:4px 12px 4px 0;color:#555;vertical-align:top">${k}</td><td style="padding:4px 0">${v}</td></tr>` : '';
  return `<table style="border-collapse:collapse;font-size:16px;margin:0 0 14px">${row('Name', htmlEsc(q.name))}${row('Email', `<a href="mailto:${encodeURIComponent(q.email)}">${htmlEsc(q.email)}</a>`)}${row('Phone', `<a href="tel:+1${digits(q.phone).slice(-10)}">${htmlEsc(q.phone)}</a>`)}${row('Asked', htmlEsc(whenCentral(when)))}</table>`;
};
const factLines = (q, when) => [`Name: ${q.name}`, `Email: ${q.email}`, `Phone: ${q.phone}`, `Asked: ${whenCentral(when)}`];
/** Who can join, in the words the membership director and the site use (Kevin's rules of Dec 3 and Dec 16 2026). */
export const JOIN_WHO = 'Sterling Country Club golf members can join, and so can members on the club’s golf wait list. Junior and prepaid golf memberships can’t.';

/**
 * Step 1, to the membership director: vote in the email. link + &vote=yes / &vote=no records her answer. o: { club, clubLine, link, when }.
 */
export function joinDirectorEmail(q, { club = 'Sterling MGA', clubLine = '', link = '', when = new Date() } = {}) {
  const ask = `${q.name} asked to join the ${club}. Are they eligible?`;
  const how = 'Tap Approve or Deny. That’s all you do, and there’s no log-in. If you approve, it goes to the MGA board for the final OK.';
  const yes = `${link}&vote=yes`, no = `${link}&vote=no`;
  return {
    subject: `Approve or deny: is ${q.name} eligible to join the ${club}?`.slice(0, 150),
    body: tidy([ask, '', ...factLines(q, when), clubLine, '', JOIN_WHO, '', 'There’s no log-in. Open one of these to answer:', `Approve: ${yes}`, `Deny: ${no}`, '', 'If you approve, it goes to the MGA board for the final OK.']),
    html: wrap(para(ask) + facts(q, when) + gold(clubLine) + voteButtons(yes, no) + para(how) + para(JOIN_WHO)
      + `<p style="margin:0 0 12px;color:#555;overflow-wrap:anywhere;word-break:break-word">If the buttons don’t open, copy one of these addresses into your browser:<br>Approve: <a href="${htmlEsc(yes)}">${htmlEsc(yes)}</a><br>Deny: <a href="${htmlEsc(no)}">${htmlEsc(no)}</a></p>`)
  };
}

/**
 * Step 1, to the board: a heads-up. q: joinAskCheck's result;
 * o: { club, clubLine, onRoster, when, director, directorEmailed, directorLink }.
 * The site sends from a no-reply address, so the email says plainly how to answer the person.
 */
export function joinAskEmail(q, { club = 'Sterling MGA', clubLine = '', onRoster = false, when = new Date(), director = '', directorEmailed = true, directorLink = '' } = {}) {
  const who = director || 'the club’s membership director';
  const roster = onRoster ? 'Note: this email is already on the MGA roster, so they may only need help logging in.' : '';
  const next = directorEmailed
    ? `Nothing to do yet. ${who} was emailed to confirm they’re eligible. When that’s done, you’ll get another email with the Approve button.`
    : `${who} could not be emailed, so please send this link to confirm they’re eligible: ${directorLink}`;
  const answer = `To reach ${q.firstName}, write to ${q.email} or call ${q.phone}. Replying to this email will not reach them: the site sends from a no-reply address.`;
  const ask = `${q.name} asked to join the ${club} with the “Not in the MGA? Want to be?” button on the log-in page.`;
  return {
    subject: `Wants to join the ${club}: ${q.name}`.slice(0, 150),
    body: tidy([ask, '', ...factLines(q, when), clubLine, roster, '', next, '', answer]),
    html: wrap(para(ask) + facts(q, when) + gold(clubLine) + (roster ? para(roster) : '') + `<p style="margin:0 0 12px;font-weight:700">${htmlEsc(next)}</p>` + `<p style="margin:0;color:#555">${htmlEsc(answer)}</p>`)
  };
}

/** Step 2, to the board: she confirmed. o: { club, clubLine, link, director, note, when }. */
export function joinApproveEmail(q, { club = 'Sterling MGA', clubLine = '', link = '', director = '', note = '', changed = false, when = new Date() } = {}) {
  const ask = `${director || 'The club’s membership director'} ${changed ? 'changed the answer to yes and ' : ''}confirmed that ${q.name} is eligible. Should ${q.firstName} join the ${club}?`;
  const how = `Tap the button to open the request, then tap Approve or Decline. Approve adds ${q.firstName} to the roster and emails them how to log in. You can also do it on MGA Admin, under Board & roles, Membership requests.`;
  const said = note ? `Note from ${director || 'the club'}: ${note}` : '';
  return {
    subject: `Ready for board approval: ${q.name} wants to join the ${club}`.slice(0, 150),
    body: tidy([ask, '', ...factLines(q, when), clubLine, said, '', how, link]),
    html: wrap(para(ask) + facts(q, when) + gold(clubLine) + gold(said) + button(link, 'Approve or decline') + para(how) + plainLink(link))
  };
}

/** To the board when the membership director says no. The person is not emailed: how to tell them is the board's call. */
export function joinNotEligibleEmail(q, { club = 'Sterling MGA', director = '', note = '', changed = false } = {}) {
  const t = `${director || 'The club’s membership director'} ${changed ? 'changed the answer to no and ' : ''}said ${q.name} isn’t eligible to join the ${club} right now, so the request is closed.`;
  const said = note ? `Note from ${director || 'the club'}: ${note}` : '';
  const tell = `The site didn’t tell ${q.firstName}. To let them know, write to ${q.email} or call ${q.phone}.`;
  return { subject: `Not eligible: ${q.name}’s request to join the ${club}`.slice(0, 150), body: tidy([t, said, '', tell]), html: wrap(para(t) + gold(said) + para(tell)) };
}

/** Step 3, to the new member. loginUrl: the club's own log-in link; ghin: '' when the roster has none yet. */
export function joinWelcomeEmail(q, { club = 'Sterling MGA', loginUrl = '', ghin = '', boardEmail = '' } = {}) {
  const hi = `Welcome to the ${club}, ${q.firstName}! The board approved your request and you’re on the roster.`;
  const steps = ghin
    ? ['Open the link below and tap Log In.', 'Type your last name and your GHIN number.']
    : ['Open the link below and tap Log In.', 'Tap “No GHIN number on file? Log in with an email code”.', `Type your last name and this email address (${q.email}). We’ll email you a 6-digit code.`, 'Type the code and your GHIN number. After that, you log in with just your last name and GHIN number.'];
  const help = `Don’t have a GHIN number yet, or stuck? Write to the board${boardEmail ? ` at ${boardEmail}` : ''}.`;
  return {
    subject: `Welcome to the ${club}`,
    body: tidy([hi, '', 'How to log in the first time:', ...steps.map((x, i) => `${i + 1}. ${x}`), loginUrl, '', help]),
    html: wrap(para(hi) + `<p style="margin:0 0 6px;font-weight:700">How to log in the first time</p><ol style="margin:0 0 12px;padding-left:22px">${steps.map(x => `<li style="margin:0 0 6px">${htmlEsc(x)}</li>`).join('')}</ol>` + button(loginUrl, 'Open the MGA site') + plainLink(loginUrl) + para(help))
  };
}

/** What the person sees after sending. */
export function joinAskThanks(q, club = 'Sterling MGA') {
  return `Thanks, ${q.firstName}. The club’s membership office will confirm you’re eligible, then the ${club} board approves it. When you’re in, we’ll email ${q.email} with how to log in. This doesn't log you in yet.`;
}
