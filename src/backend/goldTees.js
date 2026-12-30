// Birdie Board Solutions — Sterling MGA board plan, P1 item 6 part 2 (Dec 5 2026).
// Every Sterling MGA member plays from the white tees by default. 20 days before a member turns 65 the board sees an
// "Offer gold tees" line on /board Today with an email draft (the site never sends it); on a yes the board switches his
// default tee to Gold. Birthdays are kept on the member's own row and shown to him and the board only.
// Pure helpers (no Wix imports) so tests/local/gold-tees.mjs can run them in node.

export const GOLD_AGE = 65;
// SA-14 (APPROVED BY KEVIN Dec 22 2026): 20 days, the same day the 65th-birthday email goes out (GOLD_EMAIL_DAYS),
// so a member who answers the email yes can be switched at once. Was 14.
export const OFFER_DAYS = 20;
// The offer list started on Dec 5 2026. A member whose 65th birthday was more than two weeks before that day
// was already 65 before the list existed and is not put on it (the board can still set his tee on his member row).
// Kept at two weeks: SA-14 opens the offer earlier, it does not add members who were 65 before the list began.
export const OFFER_START = '2026-12-05';
const START_GRACE_DAYS = 14;

const DAY = 86400000;
function ymd(v) {
  if (!v) return null;
  if (typeof v === 'string') { const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return { y: +m[1], m: +m[2], d: +m[3] }; }
  const t = new Date(v); if (isNaN(t)) return null;
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
function utc(p) { return Date.UTC(p.y, p.m - 1, p.d); }
/** Today's date in Central time, as { y, m, d }. */
export function centralToday(now) {
  const s = new Date(now || Date.now()).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  return ymd(s);
}
/** The day the member turns `age` (Feb 29 birthdays: Mar 1 in a common year), as 'YYYY-MM-DD'. */
export function birthdayAt(birthdate, age) {
  const b = ymd(birthdate); if (!b) return null;
  const t = new Date(Date.UTC(b.y + age, b.m - 1, b.d)); // Date rolls Feb 29 over to Mar 1 by itself
  return t.toISOString().slice(0, 10);
}
/** Age in whole years on a day ({ y, m, d } or a date). */
export function ageOn(birthdate, day) {
  const b = ymd(birthdate), t = ymd(day && day.y ? `${day.y}-${String(day.m).padStart(2, '0')}-${String(day.d).padStart(2, '0')}` : day);
  if (!b || !t) return null;
  let a = t.y - b.y; if (t.m < b.m || (t.m === b.m && t.d < b.d)) a--; return a;
}
const isGold = (tee) => String(tee || '').trim().toLowerCase() === 'gold';
/**
 * Is a gold-tee offer due for this member today? Due from 20 days (OFFER_DAYS) before his 65th birthday until the board answers
 * (Yes or Not now). Not due when his default tee is already Gold, he has no birthday on file, or he turned 65 more than
 * two weeks before the list started.
 */
export function goldOfferDue(member, today) {
  const t = today && today.y ? today : centralToday(today);
  if (!member || member.active === false || isGold(member.chosenTee)) return null;
  if (member.goldOffer && member.goldOffer.answer) return null;
  const at65 = birthdayAt(member.birthdate, GOLD_AGE); if (!at65) return null;
  const d65 = utc(ymd(at65)), now = utc(t);
  const days = Math.round((d65 - now) / DAY);
  if (days > OFFER_DAYS) return null;
  if (d65 < utc(ymd(OFFER_START)) - START_GRACE_DAYS * DAY) return null;
  return { turns65: at65, days };
}
/** Tees the board can pick on a member row: by age (65+ Gold, 80+ Red), Gold also in the 20 days before 65, and his current tee. */
export function teeChoices(member, today) {
  const t = today && today.y ? today : centralToday(today);
  const age = ageOn(member && member.birthdate, t);
  const out = ['White'];
  const soon = member && member.birthdate ? Math.round((utc(ymd(birthdayAt(member.birthdate, GOLD_AGE))) - utc(t)) / DAY) <= OFFER_DAYS : false;
  if ((age != null && age >= GOLD_AGE) || soon) out.push('Gold');
  if (age != null && age >= 80) out.push('Red');
  const cur = String((member && member.chosenTee) || '').trim();
  if (cur && !out.some(x => x.toLowerCase() === cur.toLowerCase())) out.push(cur);
  return out;
}
function longDate(s) { const p = ymd(s); return new Date(Date.UTC(p.y, p.m - 1, p.d)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); }
/** The email draft the board copies or opens in its own email. The site never sends it. */
export function goldOfferDraft(member, turns65, orgTitle, replyTo) {
  const first = String((member && (member.nickname || member.firstName)) || '').trim() || 'there';
  const club = orgTitle || 'Sterling Country Club MGA';
  const subject = `${club}: gold tees from your 65th birthday`;
  const text = `Hi ${first},\n\nYou turn 65 on ${longDate(turns65)}. From then on you may play MGA events from the gold tees instead of the white tees.\n\nWould you like your default tee changed to gold? Reply yes or no ${replyTo ? 'to ' + replyTo : 'to this email'} and the board will set it on the MGA website. Your handicaps on the site follow the tee you play.\n\nThank you,\n${club} Board`;
  return { subject, text };
}

/* Kevin, Dec 18 2026, 5:57 PM Central ("yes, turn the birthday box on"; held item SA-7): the site emails the member himself
   20 days before he turns 65, in the board's wording above. The site sends from a no-reply address, so the email asks him to
   reply to the board's mailbox. One email per member per 65th birthday; the board's "Offer gold tees" line stays until it answers. */
export const GOLD_EMAIL_DAYS = 20;
export const BOARD_MAILBOX = 'mgasccinfo@gmail.com';
/** Is the 65th-birthday email due today? { turns65, days } from 20 days before up to the day itself, once. */
export function goldEmailDue(member, today) {
  const t = today && today.y ? today : centralToday(today);
  if (!member || member.active === false || isGold(member.chosenTee)) return null;
  if (!member.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(member.email).trim())) return null;
  const go = member.goldOffer || {};
  if (go.answer) return null;
  const at65 = birthdayAt(member.birthdate, GOLD_AGE); if (!at65) return null;
  if (go.emailedFor === at65) return null;
  const days = Math.round((utc(ymd(at65)) - utc(t)) / DAY);
  if (days < 0 || days > GOLD_EMAIL_DAYS) return null;
  return { turns65: at65, days };
}

/* Kevin, Dec 30 2026: "We will lock in those that are in their age group. But if a gold player at sign up chooses to play the
   white tees, then they may elect to do so." The age group is the tee the board keeps on the member's row (Handicaps > Member
   tees & birthdays); most rows have no birthday, so an age is never guessed here. Sterling MGA events with tees by age only. */
export const TEE_LOCK_ORG = 'sterling-mga';
export function teesLocked(ev) { return !!ev && ev.organizationId === TEE_LOCK_ORG && ev.teeRule === 'by age'; }
/** The tees this member may pick at sign-up, from the tees the event offers. fallback: the tee he gets when his own is not offered. */
export function memberTees(ev, offered, member, fallback) {
  if (!teesLocked(ev)) return offered || [];
  const own = String((member && member.chosenTee) || 'White').trim().toLowerCase();
  const may = own === 'gold' ? ['gold', 'white'] : [own];
  const out = (offered || []).filter(t => may.includes(String(t && t.title).trim().toLowerCase()));
  return out.length ? out : [fallback].filter(Boolean);
}
/** The line over the tee choice on the sign-up screen. '' when the event's tees are not locked. */
export function teeNote(ev, member) {
  if (!teesLocked(ev)) return '';
  const own = String((member && member.chosenTee) || 'White').trim().toLowerCase();
  if (own === 'gold') return 'Your age group plays the Gold tees. You may play White in this event instead. Your handicap changes to match.';
  if (own === 'red') return 'Your age group plays the Red tees.';
  return 'Your age group plays the White tees. If you are 65 or older, ask the board to move you to Gold.';
}
