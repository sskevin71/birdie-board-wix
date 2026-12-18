// Birdie Board Solutions — who an email is from, where its link goes and who to ask, for each client (Kevin, Dec 13 2026:
// "update the emails for each tournament, automatic and manual push ... the wrong email address for the site is listed ...
// all email drafts are specific to the event"). Pure functions, no Wix imports, so Node can test them
// (tests/local/email-identity.mjs).
//
// Rules:
// - Links point at birdieboardsolutions.com, never the old sskevin71.wixstudio.com address.
// - Sterling MGA members get the Sterling MGA link (/members?club=sterling-mga), never the Birdie Board Solutions home page,
//   and are told to log in with last name + GHIN number.
// - Sterling MGA questions go to the MGA board: mgasccinfo@gmail.com (Kevin, Dec 15 2026; was sccmgaboard@gmail.com;
//   settings.boardEmail overrides it) and
//   the "Ask the MGA Board" button on the MGA page, not to Kevin (Dec 3 board minutes; Kevin, Dec 13: Tell Kevin becomes Ask the MGA Board).
// - Other clients: questions to settings.questionsEmail when set, else the Birdie Board Solutions events address.
// - The sender name is the client's own name, never "Sterling MGA" on another client's email.

export const SITE = 'https://www.birdieboardsolutions.com';
export const BBS_EMAIL = 'events@birdieboardsolutions.com';
export const STERLING = 'sterling-mga';
// The Sterling MGA board's own inbox for every member message about the MGA (Kevin, Dec 15 2026: "use mgasccinfo@gmail.com
// for all message the board or email the board or any other communications about the MGA"). settings.boardEmail overrides it.
export const STERLING_BOARD_EMAIL = 'mgasccinfo@gmail.com';

// Each client's own page (same list as the owner's Clients tile in board.web.js).
export const ORG_PAGES = {
  'sterling-mga': '/members?club=sterling-mga',
  'cox-classic': '/cox-classic',
  'willett-2man': '/willett-2man',
  'le-triomphe': '/le-triomphe-club',
  'barnett-classic': '/barnett-classic',
  'signature-brand-strategies': '/signature-brand-strategies',
  'hfd-golf-classic': '/hfd-golf-classic',
  'bill-henry-ryder-cup': '/bill-henry'
};

const OLD_HOST = /^https?:\/\/[^/]*wixstudio\.com\//i;
const okEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());

/** An MGA / LGA (members, handicaps, board) as opposed to a trip, a charity, a club event or one golfer's own games. */
export function isMGA(org) {
  if (!org) return false;
  const s = org.settings || {};
  return !s.notMGA && /\b(MGA|LGA)\b/.test(String(org.type || ''));
}

/** The address an email sends people to for this client. */
export function orgLink(org) {
  const s = (org && org.settings) || {};
  if (s.siteUrl && !OLD_HOST.test(String(s.siteUrl))) return String(s.siteUrl);
  const id = org && org._id;
  return SITE + (ORG_PAGES[id] || '/');
}

/** The site's own address with no page, for building /board, /members?pr=… and /_functions/… links. */
export function siteBase(org) { return orgLink(org).replace(/^(https?:\/\/[^/]+).*$/, '$1'); }

/** Swap the old wixstudio address for the client's link (text written before Dec 13 2026). */
export function fixOldLinks(text, org) {
  return String(text == null ? '' : text).replace(/https?:\/\/[^\s/]*wixstudio\.com\/my-site-3\/members[^\s]*/gi, () => orgLink(org))
    .replace(/https?:\/\/[^\s/]*wixstudio\.com\/my-site-3/gi, () => siteBase(org));
}

/** A From name of 50 characters at most, cut at a word and without a leading "21st Annual". */
export function fromName(t) {
  let n = String(t || 'Birdie Board Solutions').trim();
  if (n.length > 50) n = n.replace(/^\d+(st|nd|rd|th)\s+annual\s+/i, '');
  return n.length <= 50 ? n : n.slice(0, 51).replace(/\s+\S*$/, '');
}

/** What an email from this client says about itself. */
export function emailIdentity(org) {
  const id = (org && org._id) || '';
  const s = (org && org.settings) || {};
  const mga = isMGA(org);
  const sterling = id === STERLING;
  const title = (org && org.title) || 'Birdie Board Solutions';
  const short = mga ? (s.shortName || (sterling ? 'MGA' : title)) : title;
  const board = [s.boardEmail, s.questionsEmail, sterling ? STERLING_BOARD_EMAIL : null].find(okEmail) || null;
  const help = [s.supportEmail].find(okEmail) || null;
  let questionsEmail, supportEmail, questionsLine, supportLine;
  if (mga) {
    questionsEmail = board;
    supportEmail = help || board;
    questionsLine = board ? `Questions about the ${short} or this event? Email the ${short} board at ${board} or tap Ask the ${short} Board on the ${short} page.`
      : `Questions about the ${short} or this event? Tap Ask the ${short} Board on the ${short} page.`;
    supportLine = supportEmail ? `Trouble logging in? Tap Log-in help on the ${short} page or email ${supportEmail}. You log in with your last name and GHIN number.`
      : `Trouble logging in? Tap Log-in help on the ${short} page. You log in with your last name and GHIN number.`;
  } else {
    questionsEmail = board || BBS_EMAIL;
    supportEmail = help || BBS_EMAIL;
    questionsLine = `Questions about this event? Email ${questionsEmail}.`;
    supportLine = supportEmail === questionsEmail ? '' : `Trouble with the website? Email ${supportEmail}.`;
  }
  return {
    organizationId: id,
    isMGA: mga,
    isSterling: sterling,
    orgTitle: title,
    orgShort: short,
    clubName: mga ? (s.clubName || (sterling ? 'Sterling Country Club' : '')) : '',
    // Sterling MGA: the same From name, greeting and sign-off as the board's own member emails (its Dec 11 2026 email).
    senderName: fromName(s.emailFrom || (sterling ? 'Sterling Country Club Men\u2019s Golf Association' : title)),
    greeting: mga ? `Dear ${short} Members,` : 'Hi everyone,',
    signOff: s.signOff || (sterling ? 'Sterling Country Club MGA Board' : title),
    siteUrl: orgLink(org),
    siteBase: siteBase(org),
    pageName: mga ? `${short} page` : 'event page',
    questionsEmail,
    supportEmail,
    questionsLine,
    supportLine,
    loginLine: mga ? 'Log in with your last name and GHIN number.' : ''
  };
}

// Kevin, Dec 13 2026: the Sterling MGA goes live with the February 2027 tournament. Members use the site for January as
// practice (sign-up and scoring on), but the old site sends January's member emails, so automatic emails for Sterling
// events start with events on or after this date. settings.autoEmailsFrom overrides it ('' turns the limit off).
export const STERLING_AUTO_EMAILS_FROM = '2027-02-01';

/** Why automatic emails are off for an event, or '' when they are on. Push-button sends from the board are not affected. */
export function autoEmailsOff(ev, org) {
  // A board test event (testEvent: true, Kevin Dec 17 2026) sends its automatic emails, to board members only (messageCenter).
  if (ev && ev.testEvent === true) return '';
  if (isPracticeEvent(ev, org)) return 'Practice or test event: automatic emails are not sent.';
  const s = (org && org.settings) || {};
  const from = s.autoEmailsFrom !== undefined ? s.autoEmailsFrom : ((org && org._id) === STERLING ? STERLING_AUTO_EMAILS_FROM : '');
  if (from && ev && ev.startDate && new Date(ev.startDate) < new Date(from + 'T00:00:00-06:00'))
    return `Automatic emails start with events on or after ${new Date(from + 'T12:00:00-06:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' })}; members get this event's emails from the old site.`;
  return '';
}

/** Practice and test events never send automatic emails (a practice event's handicap email was set to go out Jan 5 2027). */
export function isPracticeEvent(ev, org) {
  const s = (org && org.settings) || {};
  return !!(s.testData || (ev && (ev.practice || ev.testData)) || /^(practice|qa test|test)\b/i.test(String((ev && ev.title) || '')));
}
