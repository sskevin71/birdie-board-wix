// Pro shop staff on MGA Admin (Kevin, Dec 15 2026: "we need to ensure that casey and kelly have their admin login also so
// they can adjust flights, pairings, times, etc on morning of as well as print score cards, so when lashbrook is done setting
// the teams, flights, etc he hits the icon that sends pairings and such to the pro shop").
//
// Pro shop staff are not MGA members, so their rows live in Members under organizationId PRO_ORG ('sterling-mga-proshop'):
// no member list, sign-up, standings, dues or member email reads that id. They log in on MGA Admin (/board) with their last
// name and email: the site emails a 6-digit code (the same code rules as backend/loginCode.js). On MGA Admin they see the
// tournament screens only (PRO_VIEW) and change only the areas on their row (flights, pairings and tee times to start; the board can
// tick handicaps or scores too on Board & roles). The board's "Send pairings to the pro shop" button emails (and texts) every
// active staff row the pairings, a link straight to Flights on MGA Admin and the approve link.
// Pure rules only (no wix imports) so tests/local/pro-shop.mjs can run them. Web methods: backend/board.web.js.

export const PRO_ORG = 'sterling-mga-proshop';
// Kevin, Dec 15 2026: "they should only see the rules, flights, pairings, tee times, be able to print score cards".
export const PRO_AREAS_DEFAULT = ['flights'];
export const PRO_AREA_CHOICES = ['flights', 'field', 'handicaps', 'scores'];
// Read-only board calls the pro shop may make (everything else under 'view' is the board's own: money, minutes, chat ...).
export const PRO_VIEW = ['boardInit', 'boardProShopHome', 'boardField', 'boardMemberSearch', 'boardEventTees', 'boardCourseTees',
  'boardFieldCsv', 'boardFieldImportPreview', 'boardScorecards', 'boardCourseHoles', 'boardSheetOptions', 'boardSheetPreview',
  'boardHowTo', 'boardHowToLink', 'boardTellKevin'];
// boardTellKevin is the "Ask the Board" button on every MGA Admin screen: it emails the board's inbox with the sender's name.
export const PRO_MAX = 12;

const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const cleanEmail = e => clean(e).toLowerCase();
const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail(e));

export function proRowOk(r) {
  return !!r && r.organizationId === PRO_ORG && r.active !== false && String(r.role || '').toLowerCase() === 'admin';
}

export function proSlug(first, last) {
  return 'ps-' + (clean(first) + '-' + clean(last)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

/** A cell number as 10 digits, '' when blank; null when it is not a US number. */
export function cleanCell(c) {
  const d = String(c || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (!d) return '';
  return /^\d{10}$/.test(d) ? d : null;
}

/** The row to save for one staff person typed on Board & roles. Throws a plain message when something is missing.
 *  old: the saved row (keeps its _id, wixMemberId and log-in code fields). */
export function proRowFrom(p, old) {
  const firstName = clean(p && p.firstName).slice(0, 40), lastName = clean(p && p.lastName).slice(0, 40);
  if (!firstName || !lastName) throw new Error('Type the first and last name.');
  const email = cleanEmail(p.email);
  if (!emailOk(email)) throw new Error(`Type an email for ${firstName}. ${firstName} logs in with it.`);
  const cell = cleanCell(p.cell);
  if (cell === null) throw new Error(`The cell number for ${firstName} needs 10 digits.`);
  const want = [].concat(p.areas || []).map(String).filter(a => PRO_AREA_CHOICES.includes(a));
  return Object.assign({}, old || {}, {
    _id: (old && old._id) || proSlug(firstName, lastName),
    organizationId: PRO_ORG,
    firstName, lastName, email, cell,
    boardTitle: clean(p.title).slice(0, 60) || 'Pro shop',
    boardAreas: want.length ? want : PRO_AREAS_DEFAULT.slice(),
    role: 'admin',
    staff: true,
    active: true
  });
}

/** The row with a last name and email, or null (rows already narrowed to PRO_ORG and the email). */
export function proFindRow(rows, lastName, email, lastKey) {
  const k = lastKey(lastName), e = cleanEmail(email);
  if (!k || !emailOk(e)) return null;
  return (rows || []).find(r => proRowOk(r) && cleanEmail(r.email) === e && lastKey(r.lastName) === k) || null;
}

export function proCodeEmail(firstName, code, minutes, title) {
  const club = title || 'Sterling MGA';
  return {
    subject: `Your ${club} MGA Admin log-in code`,
    text: `Hi ${firstName || 'there'},\n\nYour log-in code for ${club} MGA Admin is ${code}. It works for ${minutes} minutes.\n\nType it on the MGA Admin page. You can then change flights, pairings and tee times and print scorecards.\n\nIf you didn't ask for this code, you can ignore this email.\n\n${club}`
  };
}

/** The lines above the pairings in the pro shop email. */
export function proShopMail({ eventTitle, sender, boardLink, approveLink, note }) {
  return [
    `${sender || 'The MGA board'} has finished the flights and pairings for ${eventTitle}.`,
    note ? `Note: ${clean(note)}` : null,
    `To change flights, pairings or tee times, or to print scorecards, open MGA Admin:\n${boardLink}`,
    `First time? Tap "Pro shop log-in", type your last name and this email address, and we email you a 6-digit code.`,
    approveLink ? `To tell the board they look good, or that they need changes:\n${approveLink}` : null
  ].filter(Boolean).join('\n\n');
}

export function proShopText({ eventTitle, orgTitle, boardLink }) {
  return `${eventTitle} pairings from the ${orgTitle || 'MGA'} are ready. Change flights, tee times or print scorecards on MGA Admin: ${boardLink}`;
}

/** Who gets the pro shop send: active staff rows with an email or cell, in name order. */
export function proRecipients(rows) {
  return (rows || []).filter(r => proRowOk(r) && (emailOk(r.email) || cleanCell(r.cell)))
    .sort((a, b) => (clean(a.lastName) + clean(a.firstName)).localeCompare(clean(b.lastName) + clean(b.firstName)));
}
