// Ask the Board (Kevin, Dec 15 2026: "there should be an 'ask the board' button on each page and the message should go to
// mgasccinfo@gmail.com"). One button on every Sterling MGA member screen (/members, block bbs-askb) and every MGA Admin screen
// (/board, block bbs-askb-board). Each note is emailed to the board's inbox below with who sent it and how to answer them, and
// is also kept in the board's chat on /board. It replaces "Tell Kevin" / "Ask the MGA Board" on those screens.
// Pure helpers only (no data calls), so tests/local/ask-board.mjs can run them in Node.

export const ASK_BOARD_EMAIL = 'mgasccinfo@gmail.com';
export const ASK_BOARD_ORGS = { 'sterling-mga': 'Sterling MGA' };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const digits = (s) => String(s == null ? '' : s).replace(/\D/g, '');

/** Where a group's Ask the Board notes go: settings.askBoardEmail on its Organizations row when set, else mgasccinfo@gmail.com. */
export function askBoardTo(org) {
  const s = (org && org.settings) || {};
  const own = String(s.askBoardEmail || '').trim();
  return EMAIL_RE.test(own) ? own : ASK_BOARD_EMAIL;
}

/** "(281) 555-0100" from any 10-digit US number; anything else as typed. */
export function phoneText(p) {
  const d = digits(p).replace(/^1(?=\d{10}$)/, '');
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : clip(p, 30);
}

/**
 * Checks what the button sent. A signed-in member (member row given) needs only the text: his name, email and cell come
 * from his own row. Someone signed out must give a name and an email or phone so the board can answer.
 * Returns { ok, error } or { ok, text, name, email, phone }.
 */
export function askBoardCheck(form, member) {
  const f = form || {};
  const text = String(f.text || '').trim().slice(0, 4000);
  if (!text) return { ok: false, error: 'Type your question first.' };
  if (member) {
    const name = clip(`${member.nickname || member.firstName || ''} ${member.lastName || ''}`, 80) || 'A member';
    const email = EMAIL_RE.test(String(member.email || '').trim()) ? String(member.email).trim() : '';
    const phone = digits(member.cell || member.phone).length >= 10 ? phoneText(member.cell || member.phone) : '';
    return { ok: true, text, name, email, phone, signedIn: true, title: clip(member.boardTitle, 40) };
  }
  const name = clip(f.name, 80);
  const email = String(f.email || '').trim().slice(0, 120);
  const phone = String(f.phone || '').trim().slice(0, 30);
  if (!name) return { ok: false, error: 'Add your name so the board knows who is asking.' };
  if (email && !EMAIL_RE.test(email)) return { ok: false, error: 'That email address doesn’t look right. Check it and try again.' };
  if (phone && digits(phone).length < 10) return { ok: false, error: 'Add the whole phone number, area code first.' };
  if (!email && !phone) return { ok: false, error: 'Add your email or phone number so the board can answer you.' };
  return { ok: true, text, name, email, phone: phone ? phoneText(phone) : '', signedIn: false, title: '' };
}

const htmlEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * The email to the board. q: the result of askBoardCheck; club: 'Sterling MGA'; page: the screen it was sent from;
 * when: a Date; admin: true when a board admin sent it from MGA Admin.
 * The site sends from a no-reply address, so the email says plainly how to answer the person (reply address and phone).
 */
export function askBoardEmail(q, { club = 'Sterling MGA', page = '', when = new Date(), admin = false } = {}) {
  const whenText = new Date(when).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' });
  const who = q.name + (q.title ? ` (${q.title})` : '');
  const subject = `Ask the Board: ${q.name}${q.signedIn ? '' : ' (not signed in)'}`.slice(0, 150);
  const how = q.signedIn ? (admin ? 'Signed in on MGA Admin' : `Signed in as a ${club} member`) : 'Not signed in (name and contact typed by the sender)';
  const answer = q.email
    ? `To answer, write to ${q.email}${q.phone ? ' or call ' + q.phone : ''}. Replying to this email will not reach them: the site sends from a no-reply address.`
    : `To answer, call or text ${q.phone}. Replying to this email will not reach them: the site sends from a no-reply address.`;
  const lines = [
    `${who} asked the ${club} board a question on the MGA site.`,
    '',
    `From: ${who}`,
    q.email ? `Email: ${q.email}` : '',
    q.phone ? `Phone: ${q.phone}` : '',
    how,
    page ? `Page: ${page}` : '',
    `When: ${whenText}`,
    '',
    'Question:',
    q.text,
    '',
    answer,
    q.signedIn && !admin ? `You can also answer in Board chat on MGA Admin (https://www.birdieboardsolutions.com/board); the answer shows in their Message the board.` : ''
  ].filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i > 0));
  const body = lines.join('\n').trim();
  const mailto = q.email ? `mailto:${encodeURIComponent(q.email)}?subject=${encodeURIComponent('Re: your question to the ' + club + ' board')}` : '';
  const row = (k, v) => v ? `<tr><td style="padding:4px 12px 4px 0;color:#555;vertical-align:top">${k}</td><td style="padding:4px 0">${v}</td></tr>` : '';
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1b1f1c">`
    + `<p style="margin:0 0 12px"><b>${htmlEsc(who)}</b> asked the ${htmlEsc(club)} board a question on the MGA site.</p>`
    + `<div style="margin:0 0 14px;padding:12px 14px;border-left:4px solid #C9A227;background:#FAF7EC;white-space:pre-wrap">${htmlEsc(q.text)}</div>`
    + `<table style="border-collapse:collapse;font-size:16px;margin:0 0 14px">${row('From', htmlEsc(who))}${row('Email', q.email ? `<a href="${htmlEsc(mailto)}">${htmlEsc(q.email)}</a>` : '')}${row('Phone', q.phone ? `<a href="tel:+1${digits(q.phone).slice(-10)}">${htmlEsc(q.phone)}</a>` : '')}${row('Signed in', htmlEsc(how))}${row('Page', htmlEsc(page))}${row('When', htmlEsc(whenText))}</table>`
    + (mailto ? `<p style="margin:0 0 10px"><a href="${htmlEsc(mailto)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#0B1F33;color:#F8F6EF;text-decoration:none;font-weight:700">Reply to ${htmlEsc(q.name)}</a></p>` : '')
    + `<p style="margin:0;color:#555">${htmlEsc(answer)}</p></div>`;
  return { subject, body, html };
}
