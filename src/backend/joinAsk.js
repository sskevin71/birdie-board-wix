// "Not in the MGA? Want to be?" (Kevin, Dec 16 2026): a button under the Sterling MGA log-in box. Someone who is not in the
// MGA types a name, email and phone; the request is emailed to the MGA board's inbox (mgasccinfo@gmail.com, backend/askBoard.js)
// and kept for the board on MGA Admin (Board & roles). It never signs anyone in and never makes a log-in: the board talks to
// the club's membership office (Joaquina) and adds the member the usual way.
// The MGA voted (Kevin, Dec 16 2026) to let Sterling Country Club wait-list members join the MGA, so a wait-list membership on
// the club's list is a "can join" type now (backend/clubList.js NOT_ELIGIBLE_TYPES).
// Pure helpers only (no data calls), so tests/local/join-ask.mjs can run them in Node.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const digits = (s) => String(s == null ? '' : s).replace(/\D/g, '');
/** "(281) 555-0100" from any 10-digit US number (same as askBoard.js phoneText). */
const phoneText = (p) => { const d = digits(p).replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : clip(p, 30); };
const htmlEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const JOIN_ASK_SOURCE = 'Not in the MGA button';
/** Requests kept with this status are the board's to handle (they never go to the old director / president links). */
export const JOIN_ASK_STATUS = 'board';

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

/**
 * The email to the board. q: joinAskCheck's result; o: { club, clubLine, onRoster, when }.
 * The site sends from a no-reply address, so the email says plainly how to answer the person.
 */
export function joinAskEmail(q, { club = 'Sterling MGA', clubLine = '', onRoster = false, when = new Date() } = {}) {
  const whenText = new Date(when).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' });
  const subject = `Wants to join the ${club}: ${q.name}`.slice(0, 150);
  const roster = onRoster ? 'Note: this email is already on the MGA roster, so they may only need help logging in.' : '';
  const answer = `To answer, write to ${q.email} or call ${q.phone}. Replying to this email will not reach them: the site sends from a no-reply address.`;
  const body = [
    `${q.name} asked to join the ${club} with the "Not in the MGA? Want to be?" button on the log-in page.`,
    '',
    `Name: ${q.name}`,
    `Email: ${q.email}`,
    `Phone: ${q.phone}`,
    `When: ${whenText}`,
    clubLine,
    roster,
    '',
    'They were not signed in and no log-in was made. Check their club membership with the club office, then add them to the roster on MGA Admin if they can join.',
    '',
    answer
  ].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n').trim();
  const mailto = `mailto:${encodeURIComponent(q.email)}?subject=${encodeURIComponent('Your request to join the ' + club)}`;
  const row = (k, v) => v ? `<tr><td style="padding:4px 12px 4px 0;color:#555;vertical-align:top">${k}</td><td style="padding:4px 0">${v}</td></tr>` : '';
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1b1f1c">`
    + `<p style="margin:0 0 12px"><b>${htmlEsc(q.name)}</b> asked to join the ${htmlEsc(club)} with the &ldquo;Not in the MGA? Want to be?&rdquo; button on the log-in page.</p>`
    + `<table style="border-collapse:collapse;font-size:16px;margin:0 0 14px">${row('Name', htmlEsc(q.name))}${row('Email', `<a href="${htmlEsc(mailto)}">${htmlEsc(q.email)}</a>`)}${row('Phone', `<a href="tel:+1${digits(q.phone).slice(-10)}">${htmlEsc(q.phone)}</a>`)}${row('When', htmlEsc(whenText))}</table>`
    + (clubLine ? `<p style="margin:0 0 10px;padding:10px 12px;border-left:4px solid #C9A227;background:#FAF7EC">${htmlEsc(clubLine)}</p>` : '')
    + (roster ? `<p style="margin:0 0 10px">${htmlEsc(roster)}</p>` : '')
    + `<p style="margin:0 0 10px">They were not signed in and no log-in was made. Check their club membership with the club office, then add them to the roster on MGA Admin if they can join.</p>`
    + `<p style="margin:0 0 10px"><a href="${htmlEsc(mailto)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#0B1F33;color:#F8F6EF;text-decoration:none;font-weight:700">Reply to ${htmlEsc(q.firstName)}</a></p>`
    + `<p style="margin:0;color:#555">${htmlEsc(answer)}</p></div>`;
  return { subject, body, html };
}

/** What the person sees after sending. */
export function joinAskThanks(q, club = 'Sterling MGA') {
  return `Thanks, ${q.firstName}. Your request went to the ${club} board. They'll check your club membership with the club office and contact you at ${q.email} or ${q.phone}. This doesn't log you in.`;
}
