// Email-code log-in for roster members with no GHIN number on file (Kevin, Dec 15 2026: "put their email address for the
// one-time sign up to get a code ... and then they can put in their GHIN number and last name"). The member types his last
// name and the email the roster has for him; the site emails a 6-digit code; he types the code and his GHIN number; the GHIN
// is saved on his roster row and he is signed in. From then on he logs in with last name + GHIN like everyone else.
// Pure rules only (no wix imports) so tests/local/login-code.mjs can run them. The web methods are in mga.web.js.
import crypto from 'crypto';

export const CODE_MINUTES = 15;   // a code works for 15 minutes
export const CODE_TRIES = 5;      // wrong codes allowed before a new one is needed
export const RESEND_SECONDS = 60; // no second code within a minute
export const MAX_PER_HOUR = 5;    // codes a row can be sent in an hour

export const cleanEmail = e => String(e || '').trim().toLowerCase();
export const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail(e));
/** The GHIN as the roster keeps it: digits only, no leading zeros. '' when it is not 4 to 9 digits. */
export function ghinClean(g) {
  const d = String(g || '').replace(/\D/g, '').replace(/^0+/, '');
  return /^\d{4,9}$/.test(d) ? d : '';
}
export const newCode = (randomInt = crypto.randomInt) => String(randomInt(0, 1000000)).padStart(6, '0');
export const codeHash = (rowId, code) => crypto.createHash('sha256').update(String(rowId) + ':' + String(code || '').replace(/\D/g, '')).digest('hex');

/** The active roster row for this last name and email (rows already filtered to the email), or null. */
export function findRow(rows, lastName, lastKey) {
  const k = lastKey(lastName);
  if (!k) return null;
  return (rows || []).find(m => m.active !== false && lastKey(m.lastName) === k) || null;
}

/** May a code be sent to this row now? { ok } or { ok: false, message }. sentAt: the row's recent send times. */
export function canSend(sentAt, now = new Date()) {
  const t = (sentAt || []).map(x => new Date(x).getTime()).filter(x => !isNaN(x) && now.getTime() - x < 3600e3);
  if (t.length && now.getTime() - Math.max(...t) < RESEND_SECONDS * 1000) return { ok: false, message: 'A code was just sent. Please check your email (and the spam folder) before asking for another.' };
  if (t.length >= MAX_PER_HOUR) return { ok: false, message: 'Too many codes this hour. Please try again later, or use "Having trouble logging in?".' };
  return { ok: true, recent: t.map(x => new Date(x).toISOString()) };
}

/** Check a typed code against the row. { ok } or { ok: false, message, tries } (tries: the row's new wrong-try count). */
export function checkCode(row, code, now = new Date()) {
  const again = ' Tap "Email me a new code" to get another.';
  if (!row || !row.loginCodeHash) return { ok: false, message: 'That code did not work.' + again };
  if (!row.loginCodeExp || new Date(row.loginCodeExp).getTime() < now.getTime()) return { ok: false, message: 'That code has run out.' + again };
  const tries = Number(row.loginCodeTries) || 0;
  if (tries >= CODE_TRIES) return { ok: false, message: 'Too many wrong codes.' + again };
  if (codeHash(row._id, code) !== row.loginCodeHash) return { ok: false, tries: tries + 1, message: tries + 1 >= CODE_TRIES ? 'That code is not right, and that was the last try.' + again : 'That code is not right. Please check the email and try again.' };
  return { ok: true };
}

export function codeEmail(firstName, code, title) {
  return {
    subject: `Your ${title} log-in code`,
    text: `Hi ${firstName || 'there'},\n\nYour log-in code is ${code}. It works for ${CODE_MINUTES} minutes.\n\nType it on the ${title} log-in page with your GHIN number. After that you log in with your last name and GHIN number.\n\nIf you didn't ask for this code, you can ignore this email.\n\n${title}`
  };
}
