// MGA template (client parity, Kevin Dec 16 2026): "the MGA stuff that we've set up now, let's make that kind of the template.
// And so that the next MGA we sign up, they can see this, they can set up like this ... See all these functions."
// Pure module (no wix-* imports; tests/local/mga-template.mjs). It holds:
//   MGA_FEATURES  - what the Sterling MGA site and MGA Admin do today, each with where it lives and the per-MGA setting it reads
//   MGA_DEFAULTS  - the Sterling MGA's working rules as defaults (no Sterling names, people, addresses, rules text or data)
//   MGA_ASK       - what a new MGA fills in at set-up (its own names, addresses, course, colours, board)
//   newMgaRow()   - the Organizations row for a new MGA: template defaults + what it filled in, hidden, in test mode
//   mgaSettings() - an MGA's settings with the template defaults under them (what code reads instead of Sterling constants)
// Kurt's own Sterling requests stay Sterling's: they are settings here (clubName, signupWhere, hioRules ...), not defaults.

const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;
const COLOR = /^#[0-9a-fA-F]{6}$/;

/** What every MGA gets (the Sterling MGA build as published through Dec 16 2026). setting = the per-MGA setting it reads. */
export const MGA_FEATURES = [
  { area: 'Member site', name: 'Own MGA front door: club logo, colours, Log In box (last name + GHIN), never the Birdie Board Solutions home page', where: '/members?club=<id>', setting: 'title, logoUrl, primaryColor, accentColor' },
  { area: 'Member site', name: 'Log-in ignores name suffixes and punctuation; GHIN with leading zeros; email code for members with no GHIN; log-in video', where: '/members', setting: 'rosterLogin' },
  { area: 'Member site', name: 'Home: next two events as short cards (Details, Who\'s playing), Welcome and news under the calendar on a phone', where: '/members', setting: '' },
  { area: 'Member site', name: 'My Season box: Player of the Year points and place, Hole in One Club table (paid / owed)', where: '/members', setting: 'countsForPOY, hioClub' },
  { area: 'Member site', name: 'My MGA Tournament Scores; the four handicap numbers (GHIN Index, Course Handicap, MGA Tournament Handicap, MGA Competition Handicap); plus handicaps round .5 away from zero', where: '/members', setting: 'competitionPar' },
  { area: 'Member site', name: 'Sign up, Cancel Sign Up, join a team that needs players, wait list on every event', where: '/members', setting: 'partnerHandicapLimit, waitlist (per event)' },
  { area: 'Member site', name: 'Ask the Board button on every screen, emailing the board', where: '/members, /board', setting: 'askBoardEmail' },
  { area: 'Member site', name: 'How-to videos tile (member videos)', where: '/members', setting: 'howToVideos' },
  { area: 'Member site', name: 'Score entry: every player\'s score kept in every team format; one team score for a scramble; several photos at once', where: '/members, /scorecards', setting: '' },
  { area: 'MGA Admin', name: 'Events, sign-up and field, wait list fill, flights (sign-up count first, suggested flight size, teams kept together), pairings', where: '/board', setting: 'flightTargetSize, flightMaxSpread' },
  { area: 'MGA Admin', name: 'Printed scorecards in six layouts by format; pairings and flight sheets laid out like the club\'s old print-outs', where: '/board', setting: 'scorecard' },
  { area: 'MGA Admin', name: 'Handicaps: loads, locks, MGA Tournament Handicap recalculation, board adjustment, gold tees', where: '/board', setting: 'handicapLock, handicapLockTime, teeEligibility' },
  { area: 'MGA Admin', name: 'Skins, closest to the hole, horse race, results, prize money per flight worked out by the site', where: '/board', setting: 'horseRaceCutoff, tieRule' },
  { area: 'MGA Admin', name: 'Club money: check-in sheet, phone Skins & Hole-in-One sign-up for several board members at once, Treasurer page', where: '/board', setting: 'hioClub, signupWhere' },
  { area: 'MGA Admin', name: 'Tournament emails specific to each event with the board\'s address; test mode', where: '/board', setting: 'boardEmail, testMode, emails' },
  { area: 'MGA Admin', name: 'Minutes, MGA business documents, sign-up stats, roster check, board roles', where: '/board', setting: '' },
  { area: 'MGA Admin', name: 'How-to videos tile (board videos)', where: '/board', setting: 'howToVideos' }
];

/** The Sterling MGA's working rules, as defaults for any MGA (Organizations.settings, read Dec 16 2026, private data left out). */
export const MGA_DEFAULTS = Object.freeze({
  testMode: true, // a new MGA sends nothing to members until Kevin turns it off
  hidden: true, // kept out of search and public lists
  countsForPOY: true,
  competitionPar: 72,
  partnerHandicapLimit: 8,
  flightTargetSize: 12,
  flightMaxSpread: 4,
  tieRule: 'playoff',
  horseRaceCutoff: 24,
  participationPoints: 2,
  noShowReviewAfter: 2,
  handicapLock: 'tuesday',
  handicapLockTime: '12:00',
  handicapAppeal: { notify: 'Wednesday morning', appealBy: 'Thursday 17:00', answerBy: 'Friday 12:00' },
  signupOpens: 'day after previous MGA tournament',
  signupDeadline: { weekday: 'Wednesday', time: '17:00' },
  emails: { signupInvite: 'second Sunday 08:00', pairings: 'Friday before event 14:00' },
  scorecard: { paper: 'letter', w: 4.25, h: 11, fill: true, yards: true },
  hioClub: { on: true, feePerEvent: 5, backPay: true },
  skinsPerDay: 20,
  howToVideos: true,
  teeEligibility: {}, // each club's own tees and ages
  signupWhere: '', // e.g. Sterling: "the main dining room"
  hioRules: '' // each MGA's own Hole in One Club rules text
});

/** What a new MGA fills in at set-up. */
export const MGA_ASK = [
  { key: 'name', label: 'MGA name', example: 'Sample Country Club MGA', need: true },
  { key: 'clubName', label: 'Club name for print-outs', example: 'Sample Country Club', need: true },
  { key: 'homeCourse', label: 'Home course (Courses id)', example: 'sample-cc', need: false },
  { key: 'boardEmail', label: 'Board email (Ask the Board, event emails)', example: 'board@example.org', need: true },
  { key: 'primaryColor', label: 'Main colour', example: '#1F3A2B', need: false },
  { key: 'accentColor', label: 'Second colour', example: '#C9A227', need: false },
  { key: 'admins', label: 'Board members (name, email)', example: 'President, Treasurer ...', need: false }
];

/** A short id for a new MGA: lower-case words joined by '-', ending in '-mga', never one already taken. */
export function mgaSlug(name, takenIds) {
  let base = s(name, 120).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 44).replace(/-+$/, '') || 'club';
  if (!/-(mga|lga)$/.test(base)) base += '-mga';
  const taken = new Set((takenIds || []).map(x => String(x).toLowerCase()));
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) { const id = base + '-' + i; if (!taken.has(id)) return id; }
  throw new Error('Could not make a new id for this MGA.');
}

/** The Organizations row for a new MGA. form: MGA_ASK keys. Throws a plain-words reason. Nothing is sent from here. */
export function newMgaRow(form, takenIds, ownerEmail, now) {
  const f = form || {};
  const name = s(f.name, 120), clubName = s(f.clubName, 120), boardEmail = s(f.boardEmail, 120).toLowerCase();
  if (name.length < 2) throw new Error('Give the MGA a name.');
  if (clubName.length < 2) throw new Error('Give the club name for print-outs.');
  if (!EMAIL.test(boardEmail)) throw new Error('Check the board email.');
  const admins = [];
  (Array.isArray(f.admins) ? f.admins : []).slice(0, 20).forEach(a => {
    const nm = s(a && a.name, 80), em = s(a && a.email, 120).toLowerCase();
    if (!nm && !em) return;
    if (!nm) throw new Error('Give each board member a name.');
    if (!EMAIL.test(em)) throw new Error('Check the email for ' + nm + '.');
    if (!admins.some(x => x.email === em)) admins.push({ name: nm, email: em });
  });
  const id = mgaSlug(name, takenIds);
  const at = (now || new Date()).toISOString();
  const settings = JSON.parse(JSON.stringify(MGA_DEFAULTS));
  Object.assign(settings, {
    clubName, boardEmail, askBoardEmail: boardEmail, template: 'sterling-mga', templateAt: at,
    adminList: [{ email: String(ownerEmail || '').toLowerCase(), name: 'Kevin Squyres' }].filter(x => x.email).concat(admins.map(a => ({ ...a, inviteStatus: 'hold - do not send until Kevin says' }))),
    setupLog: [{ at, what: 'Made from the Sterling MGA template' }]
  });
  return {
    _id: id, slug: id, title: name, type: 'MGA/LGA', status: 'setup', rosterLogin: true, plan: 'Club (trial)', feeHandling: 'club account',
    homeCourse: s(f.homeCourse, 80).replace(/^courses:/, ''),
    primaryColor: COLOR.test(String(f.primaryColor || '')) ? f.primaryColor : '#1F3A2B',
    accentColor: COLOR.test(String(f.accentColor || '')) ? f.accentColor : '#C9A227',
    settings
  };
}

/** An MGA's settings with the template defaults under them: what the MGA has set wins, field by field (one level deep). */
export function mgaSettings(org) {
  const own = (org && org.settings) || {};
  const out = JSON.parse(JSON.stringify(MGA_DEFAULTS));
  for (const [k, v] of Object.entries(own)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = { ...out[k], ...v };
    else out[k] = v;
  }
  return out;
}
