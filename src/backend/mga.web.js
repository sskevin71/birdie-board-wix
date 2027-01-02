import { LOCAL_RULES as _bbsLocalRules, DEFAULT_DETAILS as _bbsSheetDefaults, competitionLines as _bbsCompLines, teeLines as _bbsTeeLines } from 'backend/tournamentSheet';
import { competitionForTee as _bbsCompForTee } from 'backend/handicaps';
import { alertKevin as _alertKevinHelp } from 'backend/messageCenter';
import { autoReadCard as _autoReadCard, identifyCards as _identifyCards } from 'backend/scorecards';
import { fetch as _bbsFetch } from 'wix-fetch';
import { getSecret as _bbsGetSecret } from 'wix-secrets-backend';
import { mediaManager as _bbsMedia } from 'wix-media-backend';
// Birdie Board Solutions — MGA member portal web methods (Velo).
// Called from page code; all reads/writes go through here so privacy and org rules are enforced server-side.
import { howToList as _howToList, howToLink as _howToLink } from 'backend/howToMedia';
import { MEMBER_VIDEOS as _HOWTO_MEMBER, JOIN_VIDEOS as _HOWTO_JOIN } from 'backend/howToVideos';
import { Permissions, webMethod } from 'wix-web-module';
import { heldPastDate as _heldPast } from 'backend/signupHold';
import wixData, { Say as _Say, Beaten as _Beaten, Unsure as _Unsure, swapStart as _swapStart, swapRows as _swapRows, swapFlights as _swapFlights, plain as _plain, changeRow } from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
import { saveCard as _saveCard, postFromCards as _postFromCards, holesOf as _cardHoles } from 'backend/cardSave'; // two phones, one player: both kept (Kevin, Dec 29 2026)
import { shownYears, latestBudgets, memberBudget } from 'backend/budgetView';
import { BIZ_KIND, shownBizDocs, membersBizView, finalMinutesText } from 'backend/bizDocs';
import { signupConfirmText } from 'backend/messages';
import { waitlistRules as _wlRules, signupFull as _wlFull, nextWaitPos as _wlNextPos, whoComesOff as _wlComesOff, renumber as _wlRenumber, offWaitlistMessage as _wlMsg, spotsLeft as _wlSpots, waitGroups as _wlGroups } from 'backend/waitlist'; // Kevin, Dec 15 2026: wait list on every MGA event
import { autoEmailsOff as _wlEmailsOff } from 'backend/emailIdentity';
import { SIGNUP_MONEY_BOXES as _moneyBoxes, DINING_ROOM as _diningRoom, joinWhere as _joinWhere } from 'backend/signupBoxes';
import { drivesText } from 'backend/drives';
import { authentication, currentMember } from 'wix-members-backend';
import { PLATFORM_OWNER_ID, ownerAudit, VIEW_AS_MSG, viewAsOf, viewAsRow, ownerRow } from 'backend/owner';
import { usesClubList, rosterMatcher, joinClubGate, lastKey as _clLastKey } from 'backend/clubList';
import { CODE_MINUTES as _LC_MIN, cleanEmail as _lcClean, emailOk as _lcEmailOk, ghinClean as _lcGhin, newCode as _lcNewCode, codeHash as _lcHash, findRow as _lcFindRow, canSend as _lcCanSend, checkCode as _lcCheck, codeEmail as _lcEmail } from 'backend/loginCode'; // email-code log-in (Kevin, Dec 15 2026)
import { roundsByDay as _roundsByDay, golfDay as _golfDay, teesOf as _teesOf } from 'backend/tripCore'; // a golf trip has a course for each day (Kevin, Dec 31 2026)
import { tripCourse as _tripCourse } from 'backend/tripCourses';
import { hcpNumber as _hcpNum, roundDate as _roundDate, roundHalfUp as _rhu } from 'backend/handicaps';
import { courseHandicap, tournamentHandicap, baseTee, competitionHandicap, partnerGapCheck, tuesdayBefore, handicapOnTee, applyAllowance as _applyAllow } from 'backend/handicaps';
// Handicap math audit (Kevin, Dec 8 2026): an individual's net uses the event's allowance on every save path (board, capture, hole by hole, admin change).
const _hcpPlay = (h, ev) => (h === null || h === undefined || h === '' ? null : (ev && ev.handicapAllowance && Number(ev.handicapAllowance) !== 100 ? _applyAllow(Number(h), Number(ev.handicapAllowance)) : h));
async function _bbsBaseTee(memberId) { try { const SAx = { suppressAuth: true }; const m = memberId ? await wixData.get('Members', memberId, SAx) : null; const org = m && m.organizationId ? await wixData.get('Organizations', m.organizationId, SAx) : null; const ts = (await wixData.query('Tees').limit(1000).find(SAx)).items; return baseTee(ts, m && m.chosenTee, org && org.homeCourse); } catch (err) { return null; } }
import { buildSheet } from 'backend/tournamentSheet';
import { teeRuleOn as _teeRuleOn, heldTee as _heldTee, teesForMember as _teesFor, teeRefusal as _teeNo } from 'backend/teeRule'; // Kevin, Dec 30 2026: tees by age as the bylaws have them
import { isJoinAsk as _jfAsk, joinView as _jfView, decideJoin as _jfDecide } from 'backend/joinFlow'; // Kevin, Dec 28 2026: Joaquina confirms, then the board approves
import { sendText, sendEmail as mjSendEmail, orgInfo as mjOrgInfo, tellSign as _tellSign, sendLoginCodeLive as _lcSendLive } from 'backend/messageCenter';
import { STERLING_BOARD_EMAIL as _sterlingBoardEmail } from 'backend/emailIdentity';
import { horseRaceStandings } from 'backend/horserace';
import { isFinalSeason, finalStandings } from 'backend/finalSeason'; // closed seasons: the MGA's final list is the record (Kevin, Dec 31 2026)
import { computeFlightResults, suggestFlights, poyStandings, standingGapText, rankPhrase, prizeForFlightSize, playoffPlacesFor, prizeFromPot, perPlayerPrize, scoringDays, combineDayScores } from 'backend/results';
import { electionForMember, electionNominate, electionRespond, electionVote } from 'backend/messageCenter';
import { pairingsContext as _bbsPairCtx } from 'backend/messageCenter';
import { scoreForHandicap, birdieManiaCounts, isBirdieMania } from 'backend/birdieMania';
import { skinsPrice, skinsOn, skinsDays, usd, placePoints, flightRules, ryderNumbers } from 'backend/eventSetup'; // an event's numbers come from its set-up (Kevin, Dec 31 2026)
import { hioRule, hioFee, hioEligible, hioSeasonEvents, hioMemberYear, hioPotRun, seasonOf as hioSeason } from 'backend/hioClub';
import { isTestEvent as _isTestEv, isBoardTest as _isBoardTest, visibleEvents as _visEvents, realEvents as _realEvents, isTestSeason as _isTestSeason, isBoardRow as _isBoardRow } from 'backend/testEvent'; // Kevin, Dec 17 2026: board test events
import { brandFor, eventBrandFor } from 'backend/clientBrand';
import { hcpMathView, hcpOnFile } from 'backend/hcpMath';
import { seasonList as _seasonList } from 'backend/mySeason';
import { memberDues, duesSentence, skinsDue } from 'backend/checkIn';
import { isEligibleFormat as _hcpEligible, roundAdjustedGross as _rAdj } from 'backend/handicaps';
import { flightPlan as _flPlan, savedPlan as _flSaved, flightOut as _flOut, isShotgun as _flShotgun, clockMinutes as _flMin, clockText as _flClock } from 'backend/flightPlan'; // Kevin, Dec 15 2026: Flights screen plan
import { teamHandicap as _teamHcp, isTeamEvent as _isTeamEv, ownHandicaps as _ownHcps, showsTeamHandicap as _showsTeamHcp, teamNet as _teamNet, teamHcps as _teamHcps, round2 as _round2 } from 'backend/teamHandicap';
import { formatNote as _formatNote, boardNote as _fmBoard, sideWant as _sideWant } from 'backend/golfFormats';
import { teamScoreFormat, teamUnits, teamLabel, collapseToTeams, toCaptains, teamFanOut } from 'backend/teamScore';
import { teamScore as _teamScore } from 'backend/teamBall';
import { SIDE_FORMATS as _sideFormats, sideOf as _sideOf, sharedSide as _sharedSide, cleanSides as _cleanSides, listedFormat as _listedFormat, sideKind as _sideKind, swapsTeeShots as _swapsTee, ownBallScore as _ownBall } from 'backend/playSides'; // one group, more than one format (Kevin, Jan 1 2027)
import { openTeams as _jtOpenTeams, enteredMemberIds as _jtEntered, joinCheck as _jtCheck, teamLabel as _jtLabel } from 'backend/joinTeam';

// Plus handicaps are stored as negatives (-3.7) but golfers write them "+3.7". Display only.
const hcpTxt = x => { if (x === null || x === undefined || x === '') return x; const n = Number(x); return isFinite(n) && n < 0 ? '+' + Math.abs(n) : x; };


const SA = { suppressAuth: true }, _FRESH = { suppressAuth: true, consistentRead: true }; // _FRESH: what is saved this second (other reads can be a few seconds behind)
const DEFAULT_ORG = 'sterling-mga';
// SA-18 (APPROVED BY KEVIN Dec 21 2026): scoring stays locked until sign-up is closed and 5 minutes before the tee time; the
// event's admins can change the time or open it now. Sterling MGA events only; board test events stay open (backend/scoringTime.js).
import { scoringState as _scState, assertScoringOpen as _scAssert, applyChange as _scChange } from 'backend/scoringTime';
import { knownGolfers as _knownGolfers } from 'backend/knownIndex'; // the index on file fills in by itself (Kevin, Jan 1 2027)
import { myEventsOn, runsByRecord } from 'backend/oneLogin'; // Kevin, Dec 31 2026: one MGA member runs his own trip from his MGA log-in
function _scView(st) { return { applies: !!st.applies, open: !!st.open, why: st.why, label: st.label || '', opensAt: st.opensAt || null, autoAt: st.autoAt || null, override: st.override ? { open: !!st.override.open, at: st.override.at || null, by: st.override.by || '', changedAt: st.override.changedAt || null } : null }; }
const ALL = async (q, o = SA) => { let r = await q.limit(1000).find(o); let items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };
// Team handicap (Kevin, Dec 7 2026, HANDICAP ALLOWANCES 2b): a team entry's Scores row uses the TEAM's handicap (backend/teamHandicap.js),
// worked out from every player on the team who started (entered or WD) and the event's method. null = not a team row (individual rules as before).
export async function teamHcpRow(ev, e) {
  if (!ev || !e || !e.teamId || !_isTeamEv(ev)) return null;
  const mates = await ALL(wixData.query('Entries').eq('eventId', ev._id).eq('teamId', e.teamId).hasSome('status', ['entered', 'WD']));
  const th = _teamHcp(_teamHcps(mates), ev);
  return Object.assign(th, { names: mates.map(m => m.playerName || m.guestName || '') });
}
/** What a Scores row keeps of it. */
export function teamHcpSaved(th) { return th ? { value: th.value, total: th.total, method: th.method, pct: th.pct, hcps: th.hcps, text: th.text } : null; }
export { _teamNet as teamNetOf };
/** Own-ball pairs and teams (teamHandicap.js ownHandicaps): the team's Scores row for a day from every player's own holes, the
 *  lowest gross and the lowest net on each hole. Nothing is saved until every player still playing has all 18. */
export async function saveOwnBallTeam(ev, e, day, by) {
  if (!ev || !e || !e.teamId || !_ownHcps(ev)) return null;
  // Read from the cards as they stand after the save, and again if a partner's card changes meanwhile (cardSave.js), so two phones finishing together cannot leave an older score.
  return (await _postCard(ev, day, e._id, by, await _evSi(ev))) ? wixData.get('Scores', ev._id + '-d' + day + '-' + e.teamId, _FRESH) : null;
}

/* ---------- horse race (no sign-up; the board releases the field) ---------- */
const hrOn = e => !!(e && ((e.details && e.details.horseRace) || /horse\s*race/i.test(String(e.format || '')) || /horse\s*race/i.test(String(e.title || ''))));
function hrInfo(e, memberId) {
  if (!hrOn(e)) return {};
  const hr = e.horseRace || {};
  const released = !!hr.releasedAt;
  const field = released ? (hr.field || []) : [];
  const mine = field.find(f => f.memberId === memberId || f.id === memberId);
  return { horseRace: true, fieldReleased: released, fieldSize: released ? field.length : (hr.cutoff || 24), qualifierName: hr.qualifierName || 'season points standings', inField: !!mine, myFieldRank: mine ? (mine.rankText || mine.rank || null) : null };
}

/* ---------- helpers ---------- */

async function getOrg(orgId = DEFAULT_ORG) {
  return wixData.get('Organizations', orgId, SA);
}

async function me(orgId = DEFAULT_ORG) {
  const m = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
  if (!m) return null;
  const email = (m.loginEmail || '').toLowerCase();
  let r = await wixData.query('Members').eq('organizationId', orgId).eq('wixMemberId', m._id).find(SA);
  if (!r.items.length && email) r = await wixData.query('Members').eq('organizationId', orgId).eq('email', email).find(SA);
  const row = r.items[0] || null;
  if (row && !row.wixMemberId) { row.wixMemberId = m._id; await wixData.update('Members', row, SA); }
  if (m._id === PLATFORM_OWNER_ID) {
    // View as (Dec 3 2026): while the owner is viewing as someone, every member screen answers as that person (view only).
    const k = row || await ownerRow();
    if (viewAsOf(k)) return (await viewAsRow(k, orgId)) || null;
  }
  if (row && m._id === PLATFORM_OWNER_ID) _OWN_ROWS.add(row); // platform owner, keyed on his Wix member ID (build OWN-1)
  return row;
}
/** View as is view only: the actions that save something stop here while the owner is viewing as someone. Everyone else passes straight through. */
async function _vaBlock() {
  const wm = await currentMember.getMember().catch(() => null);
  if (!wm || wm._id !== PLATFORM_OWNER_ID) return;
  if (viewAsOf(await ownerRow())) throw new Error(VIEW_AS_MSG);
}

async function requireMe(orgId) {
  const m = await me(orgId);
  if (!m) throw new Error('Not on this organization\'s roster. Use "Having trouble logging in?"');
  return m;
}

const _OWN_ROWS = new WeakSet(); // the platform owner's own row for this call (never saved)
function isAdmin(member) {
  if (member && _OWN_ROWS.has(member)) return true;
  return member && ['admin', 'board', 'owner'].includes(String(member.role || '').toLowerCase());
}

function fullName(m) { return m ? `${m.firstName || ''} ${m.lastName || ''}`.trim() : ''; }
function lastFirst(m) { return m ? `${m.lastName || ''}, ${m.firstName || ''}` : ''; }

async function latestHandicaps(orgId) {
  const rows = await ALL(wixData.query('Handicaps').eq('organizationId', orgId).descending('asOf'));
  const map = new Map();
  for (const h of rows) if (!map.has(h.memberId)) map.set(h.memberId, h);
  return map;
}

async function tees() {
  return ALL(wixData.query('Tees').ascending('sortOrder'));
}

/* Birdie Mania (Kevin, Dec 6 2026; backend/birdieMania.js): what a score needs to be moved to the White tee — the tees,
   the member's Handicaps rows (index on the day) and his entry (tee played). Loaded only when a counting Birdie Mania exists. */
async function _bmContext(orgId, evList) {
  const bm = (evList || []).filter(birdieManiaCounts);
  if (!bm.length) return { forScore: () => ({}) };
  const [allTees, hrows, entries] = await Promise.all([tees(), ALL(wixData.query('Handicaps').eq('organizationId', orgId)),
    ALL(wixData.query('Entries').hasSome('eventId', bm.map(e => e._id)))]);
  const hBy = new Map(); for (const h of hrows) { if (!hBy.has(h.memberId)) hBy.set(h.memberId, []); hBy.get(h.memberId).push(h); }
  const eBy = new Map(entries.map(e => [e._id, e])), eByMem = new Map(entries.filter(e => e.memberId).map(e => [e.eventId + '|' + e.memberId, e]));
  return { forScore: (s) => ({ tees: allTees, handicapRows: hBy.get(s.memberId) || [], entry: eBy.get(s.entryId) || eByMem.get(s.eventId + '|' + s.memberId) || null }) };
}

function signupState(ev, entry, now = new Date()) {
  if (_heldPast(ev, now)) return { state: 'notOpen', label: 'Sign Up opens soon' }; // waits for the board's release (backend/signupHold.js)
  if (!ev.onlineSignup) return { state: 'none', label: '' };
  // P1 item 8 (Dec 5 2026): "Sign Up opens Sun, Jan 10" (Central time) until the event's own sign-up open date
  if (ev.signupOpens && now < new Date(ev.signupOpens) && !_isBoardTest(ev)) return { state: 'notOpen', label: `Sign Up opens ${new Date(ev.signupOpens).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Chicago' })}` };
  const closed = ev.deadline && now > new Date(ev.deadline);
  if (entry && ['entered', 'waitlist'].includes(entry.status)) return closed ? { state: 'lockedIn', label: entry.status === 'waitlist' ? 'On Waitlist' : 'Signed Up' } : { state: 'cancel', label: 'Cancel Sign Up' };
  if (closed) return { state: 'closed', label: 'Sign Up Closed' };
  return { state: 'open', label: 'Sign Up' };
}

/* ---------- login (roster login: last name + GHIN) ---------- */

export const rosterLogin = webMethod(Permissions.Anyone, async (lastName, ghin, orgId = DEFAULT_ORG, email) => {
  orgId = orgId || DEFAULT_ORG; // web method args arrive as JSON, so an 'undefined' org comes through as null
  const digits = String(ghin || '').replace(/\D/g, '');
  const last = String(lastName || '').trim().toLowerCase();
  if (!digits || !last) return { ok: false, message: 'Enter your last name and GHIN number.' };
  // Kevin, Dec 15 2026 ("zero issues with this rollout"): a GHIN typed with leading zeros (0285010) still finds the
  // roster's 285010, and the other way round. The roster stores the number without them.
  const ghinKeys = [...new Set([digits, digits.replace(/^0+/, '')].filter(Boolean))];
  const r = await wixData.query('Members').eq('organizationId', orgId).hasSome('ghin', ghinKeys).find(SA);
  // Kevin, Dec 13 2026: ignore suffixes and punctuation, so "Kennedy" matches "Kennedy, Lord", "Demko" matches
  // "Demko, II", "Welch Jr." matches "Welch, JR" and "O'Callaghan" matches "OCallaghan". The GHIN number must still match.
  const lastK = _clLastKey(lastName);
  const row = r.items.find(m => m.active !== false && (String(m.lastName || '').trim().toLowerCase() === last || (lastK && _clLastKey(m.lastName) === lastK)));
  if (!row) return { ok: false, message: 'We could not match that last name and GHIN number to the roster.' };
  if (!row.email) {
    // First login for a member with no email on file (Kevin's call, Nov 10 2026): collect it once,
    // save it on the roster row, then sign in. After that they only need last name + GHIN.
    const e = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
      return { ok: false, needEmail: true, message: "First time logging in? Enter your email once to set up your account. After that it's just your last name and GHIN number." };
    }
    const taken = await wixData.query('Members').eq('organizationId', orgId).eq('email', e).find(SA);
    if (taken.items.some((x) => x._id !== row._id)) {
      return { ok: false, needEmail: true, message: 'That email is already on another member. Please use a different one, or use "Having trouble logging in?".' };
    }
    await wixData.update('Members', { ...row, email: e }, SA);
    row.email = e;
  }
  const sessionToken = await authentication.generateSessionToken(row.email.toLowerCase());
  return { ok: true, sessionToken, firstName: row.firstName };
});

/* ---------- email-code log-in (no GHIN number on file; Kevin, Dec 15 2026). Rules: backend/loginCode.js ---------- */
const _lcFind = async (orgId, lastName, email) => {
  const e = _lcClean(email);
  const r = await wixData.query('Members').eq('organizationId', orgId).eq('email', e).find(SA);
  return _lcFindRow(r.items, lastName, _clLastKey);
};
export const loginCodeSend = webMethod(Permissions.Anyone, async (lastName, email, orgId = DEFAULT_ORG) => {
  orgId = orgId || DEFAULT_ORG;
  if (!_clLastKey(lastName) || !_lcEmailOk(email)) return { ok: false, message: 'Enter your last name and the email the MGA has for you.' };
  const sent = { ok: true, message: `If that last name and email match a member with no GHIN number on file, we just emailed a 6-digit code. It works for ${_LC_MIN} minutes.` };
  const row = await _lcFind(orgId, lastName, email);
  if (!row) return sent; // same answer either way, so the form never says who is on the roster
  if (String(row.ghin || '').trim()) return { ok: false, message: 'You already have a GHIN number on file. Log in with your last name and GHIN number, or use "Having trouble logging in?".' };
  const gate = _lcCanSend(row.loginCodeSent);
  if (!gate.ok) return { ok: false, message: gate.message };
  const code = _lcNewCode();
  await wixData.update('Members', { ...row, loginCodeHash: _lcHash(row._id, code), loginCodeExp: new Date(Date.now() + _LC_MIN * 60e3), loginCodeTries: 0, loginCodeSent: [...gate.recent, new Date().toISOString()] }, SA);
  const org = await getOrg(orgId).catch(() => null);
  const msg = _lcEmail(row.firstName, code, (org && org.title) || 'MGA');
  const r = await _lcSendLive({ email: row.email, firstName: row.firstName, lastName: row.lastName, organizationId: orgId }, msg.subject, msg.text).catch(() => null);
  if (!r || !r.ok) return { ok: false, message: 'We could not send the email just now. Please try again in a minute, or use "Having trouble logging in?".' };
  return sent;
});
export const loginCodeVerify = webMethod(Permissions.Anyone, async (lastName, email, code, ghin, orgId = DEFAULT_ORG) => {
  orgId = orgId || DEFAULT_ORG;
  const g = _lcGhin(ghin);
  if (!g) return { ok: false, message: 'Enter your GHIN number (4 to 9 digits). It is on the GHIN app and your handicap card.' };
  const row = await _lcFind(orgId, lastName, email);
  if (!row || String(row.ghin || '').trim()) return { ok: false, message: 'That code did not work. Tap "Email me a new code" to get another.' };
  const c = _lcCheck(row, code);
  if (!c.ok) { if (c.tries) await wixData.update('Members', { ...row, loginCodeTries: c.tries }, SA); return { ok: false, message: c.message }; }
  const taken = await wixData.query('Members').eq('organizationId', orgId).hasSome('ghin', [g, g.padStart(7, '0')]).find(SA);
  if (taken.items.some(x => x._id !== row._id && x.active !== false)) return { ok: false, message: 'That GHIN number is already on another member. Please check it, or use "Having trouble logging in?".' };
  await wixData.update('Members', { ...row, ghin: g, loginCodeHash: null, loginCodeExp: null, loginCodeTries: 0 }, SA);
  const sessionToken = await authentication.generateSessionToken(String(row.email).toLowerCase());
  return { ok: true, sessionToken, firstName: row.firstName };
});

/* ---------- club landing link (Sterling queue S-002, Kevin Dec 5 2026) ----------
   /members?club=sterling-mga shows the club's own name and logo, signed in or out. Public and read only: it returns
   the club's title, logo address and two colours, nothing else. Only club ids starting "sterling-" are answered. */
// SBS-001 (Kevin, Dec 6 2026): also Signature Brand Strategies and the HFD Golf Classic (run by SBS), when the row has a logo.
// The rules live in backend/clientBrand.js (test tests/local/client-brand.mjs).
const _orgGet = (id) => wixData.get('Organizations', id, SA).catch(() => null);
export const clubBrand = webMethod(Permissions.Anyone, async (orgId) => brandFor(orgId, _orgGet));
/** The brand of the client that owns an event (the HFD live board on /scorecards). Sterling and other clubs: null. */
export const eventBrand = webMethod(Permissions.Anyone, async (eventId) => eventBrandFor(eventId, (id) => wixData.get('Events', id, SA).catch(() => null), _orgGet));
/** Kevin, Dec 21 2026 (no Birdie Board Solutions at the top of any MGA page): the club brand of the signed-in visitor when
 *  he is on the Sterling MGA roster, so plain /members drops the Birdie Board Solutions header before the page is drawn.
 *  Null for anyone else or signed out. Read only: title, logo address, two colours and the club id. */
export const myClubBrand = webMethod(Permissions.Anyone, async () => {
  try { const row = await me(DEFAULT_ORG); return row ? await brandFor(DEFAULT_ORG, _orgGet) : null; } catch (e) { return null; }
});

export const submitHelp = webMethod(Permissions.Anyone, async (form) => {
  await wixData.insert('HelpRequests', { organizationId: form.orgId || DEFAULT_ORG, title: form.name, email: form.email, phone: form.phone, message: form.message, status: 'new' }, SA);
  try { await _alertKevinHelp({ who: String(form.name || 'Someone'), page: 'Login help', url: 'https://www.birdieboardsolutions.com/members?club=sterling-mga', text: String(form.message || '') + (form.phone ? ' (phone ' + form.phone + ')' : ''), email: String(form.email || ''), title: '' }); } catch (e) {}
  return { ok: true };
});

/* ---------- dashboard ---------- */

/** Course website and pro shop phone for each course (falls back to the club's website), so players can reach the course from any event. */
async function courseLinks(org) {
  const cs = await ALL(wixData.query('Courses'));
  const map = new Map(cs.map(c => [c._id, { url: c.website || null, phone: c.phone || null, name: c.club || c.title }]));
  return (ev) => { const c = map.get(ev.courseId || (org && org.homeCourse) || 'sterling') || {}; return { courseUrl: c.url || (org && org.clubWebsite) || null, coursePhone: c.phone || null, clubName: c.name || null }; };
}

/** "Sun, Dec 13" (Central); with time, "Thu, Dec 10, 6 PM". */
function _ctDay(d, time) {
  const o = { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Chicago' };
  if (time) { o.hour = 'numeric'; o.minute = '2-digit'; }
  return new Date(d).toLocaleString('en-US', o).replace(':00', '');
}

/** The field of each upcoming event for the home (Kevin, Dec 8 2026): teams with names and handicaps, mine first. */
async function _homeFields(evs, myId) {
  const out = new Map();
  if (!evs.length) return out;
  const entries = await ALL(wixData.query('Entries').hasSome('eventId', evs.map(e => e._id)).hasSome('status', ['entered', 'waitlist']));
  for (const ev of evs) {
    const teams = new Map();
    for (const en of entries.filter(x => x.eventId === ev._id)) {
      const key = en.teamId || en._id;
      if (!teams.has(key)) teams.set(key, { players: [], waitlist: en.status === 'waitlist', mine: false, open: !!en.partnerPending });
      const tm = teams.get(key);
      tm.players.push({ name: en.playerName || en.guestName || '', hcp: en.tournamentHandicap ?? null, me: en.memberId === myId });
      if (en.memberId === myId) tm.mine = true;
    }
    const all = [...teams.values()];
    all.forEach(tm => tm.players.sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0) || String(a.name).localeCompare(String(b.name))));
    const last = (tm) => String((tm.players[0] || {}).name || '').split(/\s+/).pop();
    const field = all.filter(tm => !tm.waitlist).sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || last(a).localeCompare(last(b)));
    const players = field.reduce((n, tm) => n + tm.players.length, 0);
    const evE = entries.filter(x => x.eventId === ev._id), wr = _wlRules(ev); // Kevin, Dec 15 2026: wait list facts for the card
    const myW = _wlGroups(evE).findIndex(g => g.players.some(p => p.memberId === myId));
    out.set(ev._id, { field, players, waitCount: all.filter(tm => tm.waitlist).reduce((n, tm) => n + tm.players.length, 0),
      spotsLeft: _wlSpots(ev, evE), waitlistOn: wr.on, fieldCounts: wr.counts, full: !!_wlFull(ev, evE, 1).full, myWaitPos: myW >= 0 ? myW + 1 : null });
  }
  return out;
}

/** S-014 (Kevin, Dec 9 2026): the rules of an event for its home card, from the same Events row and words as the rules sheet
 *  (tournamentSheet.js buildSheet): start time, format (minimum drives, format notes, handicap allowance, flights and prizes),
 *  how it's played, tees, side games; then skins and the Hole-in-One Club option. [] when nothing is filled in. */
function _homeRules(e, cmS) {
  const out = [];
  try {
    const want = ['Time', 'Format', "How It's Played", 'Tees', 'Side Games'];
    for (const r of buildSheet(e).rows) if (want.includes(r.label)) { const l = (r.lines || []).map(String).filter(x => !/^Hole-in-One Club:/.test(x)); if (l.length) out.push({ label: r.label, lines: l }); } // skins and the Hole-in-One Club have their own lines below
  } catch (x) { /* an odd row: no rules shown */ }
  const d = e.details || {};
  if (out.length) {
    const ts = _isTeamEv(e) ? Number(e.teamSize) || 1 : 1, sp = skinsPrice(e, cmS && cmS.skinsPerDay), buy = sp.perDay, perD = sp.days > 1 ? ' a day' : ''; // the price he is charged (backend/eventSetup.js)
    const sk = ts > 1 && d.skins === 'gross' && buy > 0 ? `Gross team skins inside your flight, ${usd(buy * ts)} a team${perD} (${usd(buy)} each)${d.skinsEntry === 'all' ? '.' : ` (optional: ${_joinWhere()})`}` : sp.on ? `${d.skins === 'both' ? 'Gross and net' : String(d.skins).replace(/^./, c => c.toUpperCase())} skins${buy > 0 ? ', ' + usd(buy) + perD : ''}${d.skinsEntry === 'all' ? ' (every player)' : ` (optional: ${_joinWhere()})`}` : 'No skins at this event.';
    out.push({ label: 'Skins', lines: [sk] });
    if (cmS && cmS.h1On !== false) out.push({ label: 'Hole-in-One Club', lines: [_cmH1Eligible(e, cmS) && _cmFee(e, cmS) > 0 ? `Counts for the Hole-in-One Club: ${_cmMoney(_cmFee(e, cmS))} (${_joinWhere()}).` : 'Does not count for the Hole-in-One Club.'] });
  }
  return out;
}

export const getDashboard = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const [org, member] = await Promise.all([getOrg(orgId), me(orgId)]);
  if (!member) return { onRoster: false, org: { title: org.title } };
  const now = new Date();
  const season = now.getFullYear();
  const [hmap, allTees, events, myEntries, results, news] = await Promise.all([
    latestHandicaps(orgId), tees(),
    ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', new Date(now.getTime() - 86400000)).ascending('startDate')).then(x => _visEvents(x, member)),
    ALL(wixData.query('Entries').eq('organizationId', orgId).eq('memberId', member._id)),
    ALL(wixData.query('Results').eq('organizationId', orgId).eq('season', season)),
    wixData.query('News').eq('organizationId', orgId).eq('featured', true).descending('updatedAt').limit(1).find(SA),
  ]);
  const h = hmap.get(member._id);
  const index = h ? h.index : null;
  const linkFor = await courseLinks(org);
  // P1 item 2 (Dec 5 2026): every number on one tee. `mine` is the member's own tee at the home course (baseTee:
  // his chosen tee, else White), never a same-named tee at another course; `comp` is the Competition Handicap on that tee.
  const hcBase = baseTee(allTees, member.chosenTee, org && org.homeCourse);
  const handicapCard = {
    index, asOf: h ? h.asOf : null,
    competition: h ? h.competitionHandicap : null,
    baseTee: hcBase ? hcBase.title : null, homeCourse: hcBase ? (hcBase.courseName || null) : null,
    tees: allTees.map(t => { const n = handicapOnTee(index, h ? h.competitionHandicap : null, h ? (h.adjustment || 0) : 0, t, hcBase); return { course: t.courseName, tee: t.title, color: t.color, ch: n.ch, comp: n.comp, play: n.play, mine: hcBase ? t._id === hcBase._id : !!(member.chosenTee && String(member.chosenTee).toLowerCase() === String(t.title).toLowerCase()) } }),
  };
  const entryByEvent = new Map(myEntries.map(e => [e.eventId, e]));
  // Kevin, Dec 8 2026 10:38 PM: the home's Upcoming Events show the next few MGA events, a coming event still in draft
  // included when it has a sign-up open date ("Sign-up opens Sun, Dec 13"), and for each one the whole field (who is
  // playing, the teams, their handicaps) with my own team on top, so nothing needs a click.
  const upList = events.filter(e => e.status !== 'draft' || (e.signupOpens && !/^practice/i.test(String(e.title || '')))).slice(0, 3);
  const fieldBy = await _homeFields(upList.filter(e => e.status !== 'draft'), member._id);
  const cmS = await _cmSettings(orgId).catch(() => null); // S-014: Hole-in-One option on each card
  const nextEvents = upList.map(e => ({ ...(fieldBy.get(e._id) || {}), fieldLimit: e.fieldLimit || null, teamSize: e.teamSize || 1, draft: e.status === 'draft',
    opensLabel: e.signupOpens && now < new Date(e.signupOpens) ? 'Sign-up opens ' + _ctDay(e.signupOpens) : _heldPast(e, now) ? 'Sign-up opens soon' : '',
    closesLabel: e.deadline && now < new Date(e.deadline) ? 'Sign-up closes ' + _ctDay(e.deadline, true) : '',
    _id: e._id, title: e.title, startDate: e.startDate, endDate: e.endDate || null, courseName: e.courseName, startType: e.startType, startTime: e.startTime,
    description: e.description ? String(e.description).slice(0, 1500) : null, // S-003 (Dec 5 2026); S-014 (Dec 9): the whole description
    rules: _homeRules(e, cmS), // S-014 (Kevin, Dec 9 2026): the rules on each event card, from the rules sheet
    format: e.format, entryFee: e.entryFee, deadline: e.deadline, ...signupState(e, entryByEvent.get(e._id), now), ...linkFor(e), ...hrInfo(e, member._id),
    myEntry: entryByEvent.get(e._id) ? { status: entryByEvent.get(e._id).status, teeTime: entryByEvent.get(e._id).teeTime, startingHole: entryByEvent.get(e._id).startingHole, flight: entryByEvent.get(e._id).flightNumber } : null,
  }));
  const standings = poyStandings(results.filter(r => !r.isGuest).map(r => ({ memberId: r.memberId, name: r.playerName, eventId: r.eventId, points: r.points, money: r.prize })), { cutoff: (org.settings && org.settings.horseRaceCutoff) || 24 });
  const fin = isFinalSeason(orgId, season) ? await ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('season', season)) : []; // Dec 31 2026
  const mine = fin.length ? finalStandings(fin, (org.settings && org.settings.horseRaceCutoff) || 24).find(s => mlMine(s, member._id, mlKeysFor(member))) : standings.find(s => s.memberId === member._id);
  const lastPublished = results.reduce((d, r) => (r.eventDate && (!d || new Date(r.eventDate) > d) ? new Date(r.eventDate) : d), null);
  return {
    onRoster: true,
    org: { title: org.title, logoUrl: org.logoUrl || null, primaryColor: org.primaryColor, accentColor: org.accentColor, clubWebsite: linkFor({ courseId: org.homeCourse }).courseUrl || org.clubWebsite, clubName: linkFor({ courseId: org.homeCourse }).clubName, handbook: (org.settings && org.settings.handbook) || null },
    member: { _id: member._id, firstName: member.nickname || member.firstName, isAdmin: isAdmin(member) },
    ...(myEventsOn([member]) ? { myEvents: true } : {}), // Kevin, Dec 31 2026: My Events beside MGA Home, for a member whose roster row says so
    handicapCard,
    nextEvents,
    horseRaceNotices: events.filter(e => e.status !== 'draft').map(e => ({ e, i: hrInfo(e, member._id) })).filter(x => x.i.inField).map(({ e, i }) => ({ eventId: e._id, title: e.title, startDate: e.startDate, startType: e.startType || null, startTime: e.startTime || null, rank: i.myFieldRank, fieldSize: i.fieldSize, qualifierName: i.qualifierName })),
    season: mine ? {
      events: mine.events, money: mine.money, points: mine.points, rank: mine.rank, rankText: rankPhrase(mine),
      gap: standingGapText(mine), through: lastPublished,
    } : { events: 0, money: 0, points: 0, rank: null, rankText: 'not ranked yet', gap: '', through: lastPublished },
    latestResult: (() => { const mine = results.filter(r => r.memberId === member._id && r.eventDate).sort((a, b) => new Date(b.eventDate) - new Date(a.eventDate));
      const r = mine[0]; if (!r || Date.now() - new Date(r.eventDate) > 45 * 864e5) return null;
      const places = mine.filter(x => x.eventId === r.eventId && x.placeText);
      return { eventId: r.eventId, eventName: r.eventName, eventDate: r.eventDate, flight: r.flightNumber, gross: r.gross, net: r.net, finish: places.map(x => x.placeText).join(', ') || null,
        prize: mine.filter(x => x.eventId === r.eventId).reduce((t, x) => t + (Number(x.prize) || 0), 0), points: r.points ?? null }; })(),
    clubEvents: (await ALL(wixData.query('Promotions').eq('organizationId', orgId).eq('status', 'showing').ge('showUntil', now).ascending('date')))
      .map(p => ({ _id: p._id, host: p.host, title: p.title, date: p.date, price: p.price, details: p.details, registerUrl: p.registerUrl, flyerUrl: p.flyerUrl, flyerImage: p.flyerImage, registerBy: p.registerBy, contact: p.contact })),
    announcement: news.items[0] ? { title: news.items[0].title, description: news.items[0].description, updatedAt: news.items[0].updatedAt } : null,
    updatedAt: new Date(),
  };
});

/* ---------- signups ---------- */

export const listSignups = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const now = new Date();
  const [events, entries] = await Promise.all([
    ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', new Date(now.getTime() - 86400000)).ne('status', 'draft').ascending('startDate')).then(x => _visEvents(x, member)),
    ALL(wixData.query('Entries').eq('organizationId', orgId).eq('memberId', member._id)),
  ]);
  const byEvent = new Map(entries.map(e => [e.eventId, e]));
  const [allTees, hmap, linkFor] = await Promise.all([tees(), latestHandicaps(orgId), getOrg(orgId).then(courseLinks)]);
  const h = hmap.get(member._id);
  const year = await _teeYear(orgId, events, [member._id]);
  const teeInfo = (e) => {
    const all = eventTees(e, allTees), rule = teeRuleFor(e, member, all, year), mine = byEvent.get(e._id), def = defaultTee(e, all, member, year);
    const offered = rule ? all.filter(t => rule.titles.includes(t.title)) : all;
    return { playersChooseTee: playersChooseTee(e), myTee: mine && ['entered', 'waitlist'].includes(mine.status) ? mine.teeChoice || null : null, teeLocked: !!(mine && mine.teeLocked),
      defaultTee: def ? def.title : null, teeNote: rule ? rule.note : '', teeRule: (e.details && e.details.teeOptions) || null,
      tees: offered.map(t => { const ch = h ? courseHandicap(h.index, t) : null; return { title: t.title, color: t.color, rating: t.rating, slope: t.slope, par: t.par, courseHandicap: ch, playsTo: tournamentHandicap(ch, h ? h.competitionHandicap : null, h ? h.adjustment || 0 : 0, t, baseTee(allTees, member.chosenTee)) }; }),
      competition: h ? h.competitionHandicap : null, index: h ? h.index : null, ...skinsInfo(e, byEvent.get(e._id)) };
  };
  return events.map(e => ({ ...teeInfo(e), ...linkFor(e),
    _id: e._id, title: e.title, startDate: e.startDate, deadline: e.deadline, logoUrl: _evOwnLogo(e), startType: e.startType, startTime: e.startTime,
    courseName: e.courseName, entryFee: e.entryFee, format: e.format, teamSize: e.teamSize || 1, onlineSignup: !!e.onlineSignup,
    guestsAllowed: !!e.guestsAllowed, partnerHandicapLimit: e.partnerHandicapLimit || 8, sheet: buildSheet(e),
    moneyBoxes: _moneyBoxes, moneyBoxNote: _diningRoom,
    ...signupState(e, byEvent.get(e._id), now), ...hrInfo(e, member._id),
  }));
});

/** Approved members for the partner dropdown, with MGA (competition) and GHIN handicaps. */
export const partnerOptions = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const [members, hmap, entries] = await Promise.all([
    ALL(wixData.query('Members').eq('organizationId', orgId).eq('approvedForPartnerList', true).ne('active', false).ascending('lastName')),
    latestHandicaps(orgId),
    ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist'])),
  ]);
  // Kevin, Dec 8 2026: a member already in the event (alone, in a pair or a full team) is not offered as a new partner
  // (that made a second entry for him); a team that still needs players is joined from 'Join a team' (teamPickInfo).
  const taken = _jtEntered(entries);
  const ev = await wixData.get('Events', eventId, SA).catch(() => null);
  const pt = ev ? await _playsToMap(ev, members, hmap) : new Map();
  return members.filter(m => m._id !== member._id && !taken.has(m._id)).map(m => {
    const h = hmap.get(m._id), p = pt.has(m._id) ? pt.get(m._id) : null;
    return { _id: m._id, label: `${lastFirst(m)} — plays to ${p != null ? hcpTxt(p) : '–'} · Index ${h && h.index != null ? hcpTxt(h.index) : '–'}`, playsTo: p, mga: h ? h.competitionHandicap : null, ghin: h ? h.index : null };
  });
});

/** Plays-to handicap of each member for this event on his default tee (same rule as sign-up: playerTournamentHandicap). */
async function _playsToMap(ev, members, hmap) {
  const all = await tees(), offered = eventTees(ev, all);
  const org = ev.organizationId ? await wixData.get('Organizations', ev.organizationId, SA).catch(() => null) : null;
  const out = new Map(), year = await _teeYear(ev.organizationId, [ev], null);
  for (const m of members) {
    const h = hmap.get(m._id), tee = defaultTee(ev, offered, m, year);
    const ch = h && tee ? courseHandicap(h.index, tee) : null;
    out.set(m._id, tournamentHandicap(ch, h ? h.competitionHandicap : null, h ? h.adjustment : 0, tee, baseTee(all, m.chosenTee, org && org.homeCourse)));
  }
  return out;
}

/** Sign Up screen (Kevin, Dec 8 2026): my plays-to, the partner limit, and the teams in this event that still need players,
 *  each player with his plays-to handicap, so a member can join a single or a pair and see the gap before he confirms. */
export const teamPickInfo = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  if (!ev || (ev.organizationId && ev.organizationId !== orgId)) return { teams: [] };
  const [entries, hmap] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist'])), latestHandicaps(orgId)]);
  const me = (await _playsToMap(ev, [member], hmap)).get(member._id);
  const teams = _jtOpenTeams(entries, ev.teamSize || 1).filter(t => !t.memberIds.includes(member._id))
    .map(t => ({ teamId: t.teamId, spots: t.spots, status: t.status, players: t.players.map(p => ({ name: p.name, playsTo: p.playsTo, guest: p.guest })), label: _jtLabel(t) }));
  return { limit: ev.partnerHandicapLimit || 8, teamSize: ev.teamSize || 1, me: me != null ? me : null, teams };
});

// ---------- Open events: Sterling members who are not in the MGA, and players from another club (Kevin, Dec 3 2026) ----------
// The club's own member list is kept as roster rows under the organization id 'sterling-club' (never mixed into the MGA roster:
// every MGA screen reads organizationId 'sterling-mga'). Rows: firstName, lastName, index (Handicap Index, optional), active.
// Only Sterling groups see the list, and anyone on the group's own roster is left off it (backend/clubList.js).
const CLUB_LIST_ORG = 'sterling-club';
function _openHci(v) { if (v === '' || v === null || v === undefined) return null; const s = String(v).trim().replace(/^\+/, '-'); const n = Number(s); return Number.isFinite(n) && n >= -10 && n <= 54 ? Math.round(n * 10) / 10 : NaN; }
async function _openGuests(list, room, eventId, orgId) {
  const out = [];
  list = [].concat(list || []).filter(g => g && (g.clubId || String(g.name || '').trim()));
  if (list.length > room) return { error: 'That is more players than this team has room for.' };
  const taken = new Set((await ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist']))).map(e => e.guestClubMemberId).filter(Boolean));
  for (const g of list) {
    if (g.clubId) {
      const c = await wixData.get('Members', String(g.clubId), SA).catch(() => null);
      if (!c || !usesClubList(orgId) || c.organizationId !== CLUB_LIST_ORG || c.active === false) return { error: 'That Sterling member was not found on the club list. Type his name instead.' };
      if (taken.has(c._id) || out.some(o => o.clubId === c._id)) return { error: fullName(c) + ' is already signed up for this event.' };
      const onFile = c.index === undefined || c.index === null || c.index === '' ? null : Number(c.index), typed = _openHci(g.hci);
      if (Number.isNaN(typed)) return { error: 'Type ' + fullName(c) + '\u2019s Handicap Index as a number, like 12.4, or leave it empty.' };
      out.push({ name: fullName(c), clubId: c._id, hci: onFile !== null ? onFile : typed, hciTyped: onFile === null && typed !== null, from: 'Sterling member (not MGA)' });
    } else {
      // Sterling queue S-010 (Kurt Lilley, Dec 7 2026): only MGA members and Sterling members play in MGA tournaments, so a
      // Sterling group never takes a typed-in player from another club (checked here too, so it cannot be sent around the screen).
      if (usesClubList(orgId)) return { error: 'Only MGA members and Sterling members can play in MGA tournaments.' };
      const name = String(g.name || '').replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
      const hci = _openHci(g.hci);
      if (name.length < 3) return { error: 'Type the player\u2019s first and last name.' };
      if (Number.isNaN(hci)) return { error: 'Type ' + name + '\u2019s Handicap Index as a number, like 12.4, or leave it empty.' };
      out.push({ name, clubId: null, hci, from: String(g.club || '').replace(/[<>]/g, ' ').trim().slice(0, 60) || 'another club' });
    }
  }
  return out;
}
/** What the sign-up screen needs for an open event: whether guests are allowed and the Sterling (non-MGA) member list. */
export const openPartnerOptions = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  if (!ev || !ev.guestsAllowed || !((ev.teamSize || 1) > 1)) return { open: false, club: [] };
  if (!usesClubList(orgId) || (ev.organizationId && ev.organizationId !== orgId)) return { open: true, club: [], typed: true };
  const [club, entries, inGroup] = await Promise.all([
    ALL(wixData.query('Members').eq('organizationId', CLUB_LIST_ORG).ne('active', false).ascending('lastName')),
    ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist'])),
    rosterMatcher(orgId)
  ]);
  const taken = new Set(entries.map(e => e.guestClubMemberId).filter(Boolean));
  return { open: true, askIndex: true, typed: false, club: club.filter(c => !taken.has(c._id) && !inGroup(c)).map(c => ({ _id: c._id, label: lastFirst(c) + (c.index !== undefined && c.index !== null && c.index !== '' ? ' \u2014 Index ' + c.index : '') })) };
});

/** Tees the event offers (all tees of its course unless the board narrowed them) and the default tee for a member. */
function eventTees(ev, allTees) {
  const course = allTees.filter(t => t.courseId === (ev.courseId || 'sterling'));
  const offered = ev.details && Array.isArray(ev.details.teesOffered) && ev.details.teesOffered.length ? course.filter(t => ev.details.teesOffered.includes(t.title)) : course;
  return offered.length ? offered : course;
}
/** Sterling MGA tees by age (backend/teeRule.js): this year's MGA events and the members' entries in them, for the tee a player
 *  already moved up to. null when no event on the list goes by age. memberIds null = everybody. */
async function _teeYear(orgId, evs, memberIds) {
  const seasons = [...new Set((evs || []).filter(_teeRuleOn).map(e => e.season).filter(Boolean))];
  if (!seasons.length) return null;
  const events = await ALL(wixData.query('Events').eq('organizationId', orgId).hasSome('season', seasons));
  const ids = events.filter(_teeRuleOn).map(e => e._id);
  if (!ids.length) return null;
  let q = wixData.query('Entries').hasSome('eventId', ids).eq('status', 'entered');
  if (memberIds) q = q.hasSome('memberId', memberIds);
  return { events, entries: await ALL(q) };
}
const teeRuleFor = (ev, member, offered, year) => _teesFor(ev, member, offered.map(t => t.title), member ? _heldTee(ev, member._id, year) : null);
function defaultTee(ev, offered, member, year) {
  const rule = teeRuleFor(ev, member, offered, year);
  if (rule) { const t = offered.find(x => x.title === rule.def); if (t) return t; }
  const want = [member && member.chosenTee, ev.details && ev.details.teeBase, 'White'].filter(Boolean);
  for (const w of want) { const t = offered.find(x => String(x.title).toLowerCase() === String(w).toLowerCase()); if (t) return t; }
  return offered[0] || null;
}
const playersChooseTee = ev => !(ev.details && ev.details.teeSelection === 'admin');
/** Skins for an event: the game, buy-in, whether players opt in at sign up, and whether this member is in. */
function skinsInfo(ev, mine) {
  const d = ev.details || {};
  if (!skinsOn(ev)) return { skins: null };
  const optIn = d.skinsEntry !== 'all';
  return { skins: { game: d.skins, buyIn: skinsPrice(ev).perDay, days: skinsDays(ev), optIn, carryover: !!d.skinsCarryover }, mySkins: mine && ['entered', 'waitlist'].includes(mine.status) ? (optIn ? !!mine.skins : true) : null };
}

async function playerTournamentHandicap(memberId, ev, hmap, homeTee) {
  const h = hmap.get(memberId);
  const ch = h && homeTee ? courseHandicap(h.index, homeTee) : null;
  return tournamentHandicap(ch, h ? h.competitionHandicap : null, h ? h.adjustment : 0, homeTee, await _bbsBaseTee(memberId));
}

export const signUp = webMethod(Permissions.SiteMember, async (eventId, partnerIds = [], orgId = DEFAULT_ORG, teeTitle = null, extras = {}) => { await _vaBlock();
  // Site test, Dec 13 2026: the members app sends no org (undefined), and web method args arrive as JSON, so it comes
  // through as null and requireMe(null) found no roster row: every member's own Confirm Sign Up failed. Same fix as rosterLogin.
  orgId = orgId || DEFAULT_ORG; partnerIds = partnerIds || []; extras = extras || {};
  const member = await requireMe(orgId);
  // Board test event (Kevin, Dec 17 2026): only board members can sign up for it.
  if (!_isBoardRow(member)) { const tev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null); if (_isTestEv(tev)) throw new Error('This event is a board test. Sign-up is for Sterling MGA board members only.'); }
  return _signUpCore(member, eventId, partnerIds, orgId, teeTitle, extras, null);
});

/* P1 item 5 (Sterling MGA board plan, Dec 5 2026; board member Pete's request): a board admin signs a member (and his
   partners) up on the member's behalf, with the same rules and checks as the member's own Sign Up (_signUpCore).
   Called from board.web.js boardSignUpMember (which checks the board's "field" area); checks here too that the caller
   is a board admin of this organization, and View As cannot save. */
export const signUpForMember = webMethod(Permissions.SiteMember, async (eventId, memberId, partnerIds = [], orgId = DEFAULT_ORG, teeTitle = null, extras = {}) => { await _vaBlock();
  orgId = orgId || DEFAULT_ORG;
  const caller = await requireMe(orgId);
  if (!isAdmin(caller)) throw new Error('Board admins only.');
  const member = await wixData.get('Members', String(memberId || ''), SA).catch(() => null);
  if (!member || member.organizationId !== orgId) return { ok: false, message: 'That member was not found on this roster.' };
  if (member.active === false) return { ok: false, message: lastFirst(member) + ' is not an active member.' };
  const r = await _signUpCore(member, eventId, partnerIds, orgId, teeTitle, extras || {}, fullName(caller) || 'a board member');
  if (r && r.ok) r.message = r.waitlisted ? r.message.replace(/^The field is full\. You are/, 'The field is full. ' + fullName(member) + ' is') : r.message.replace(/^You are signed up/, fullName(member) + ' is signed up');
  return r;
});

async function _signUpCore(member, eventId, partnerIds, orgId, teeTitle, extras, byBoard) {
  const ev = await wixData.get('Events', eventId, SA);
  const now = new Date();
  const existing = await wixData.query('Entries').eq('eventId', eventId).eq('memberId', member._id).hasSome('status', ['entered', 'waitlist']).find(SA);
  const st = signupState(ev, existing.items[0], now);
  if (hrOn(ev)) return { ok: false, message: 'The horse race has no sign-up. The field is posted when the board releases results.' };
if (ev.status === 'draft') return { ok: false, message: 'This event is tentative until the board approves it. Sign-up opens on the date the board sets.' }; // Kevin, Nov 21
  if (st.state !== 'open') return { ok: false, message: st.label || 'Sign up is not open.' };

  const teamSize = ev.teamSize || 1;
  partnerIds = (partnerIds || []).filter(Boolean).slice(0, teamSize - 1);
  const hmap = await latestHandicaps(orgId);
  const offered = eventTees(ev, await tees());
  const teeYear = await _teeYear(orgId, [ev], [member._id, ...partnerIds]);
  const myRule = teeRuleFor(ev, member, offered, teeYear);
  if (myRule && teeTitle && playersChooseTee(ev) && offered.some(t => t.title === teeTitle) && !myRule.titles.includes(teeTitle)) return { ok: false, message: _teeNo(ev, teeTitle, myRule) };
  const memberTee = (m) => (m._id === member._id && teeTitle && playersChooseTee(ev) && offered.find(t => t.title === teeTitle)) || defaultTee(ev, offered, m, teeYear);
  const partnerMembers = new Map();
  for (const id of partnerIds) partnerMembers.set(id, await wixData.get('Members', id, SA));
  const teeOf = id => memberTee(id === member._id ? member : partnerMembers.get(id));

  // Kevin, Dec 8 2026: nobody already in the event is signed up a second time as someone's partner.
  const evEntries = await ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist']));
  const inEvent = _jtEntered(evEntries);
  for (const id of partnerIds) if (inEvent.has(id)) { const pm = partnerMembers.get(id); return { ok: false, message: (pm ? fullName(pm) : 'That player') + ' is already signed up. Pick his team under \u201cJoin a team that needs players\u201d.' }; }
  // Join a team that still needs players (extras.joinTeamId: a teamId, or 'entry:<id>' for a player signed up with no team).
  const joinId = teamSize > 1 && extras && extras.joinTeamId ? String(extras.joinTeamId) : null;
  const joinTeam = joinId ? _jtOpenTeams(evEntries, teamSize).find(t => t.teamId === joinId) || null : null;
  const guestCount = teamSize > 1 && ev.guestsAllowed ? [].concat((extras && extras.guests) || []).filter(g => g && (g.clubId || String(g.name || '').trim())).length : 0;
  if (joinId) {
    const mine = [];
    for (const id of [member._id, ...partnerIds]) mine.push(await playerTournamentHandicap(id, ev, hmap, teeOf(id)));
    const jc = _jtCheck(joinTeam, teamSize, 1 + partnerIds.length + guestCount, mine, ev.partnerHandicapLimit || 8);
    if (!jc.ok) return { ok: false, message: jc.message };
  } else if (partnerIds.length) {
    const hcps = [];
    for (const id of [member._id, ...partnerIds]) hcps.push(await playerTournamentHandicap(id, ev, hmap, teeOf(id)));
    const check = partnerGapCheck(hcps, ev.partnerHandicapLimit || 8);
    if (!check.ok) return { ok: false, message: `Handicap gap is ${check.gap} strokes; this event allows ${check.limit}. Pick another partner or sign up alone.` };
  }

  // Kevin, Dec 15 2026 (backend/waitlist.js): the field counts teams or players as the event says; a full field puts the
  // new sign-up on the wait list, or refuses it when the event has no wait list.
  // Joining a team takes no new spot in the field: the joiners get the team's own status (entered or waitlist).
  const wl = joinTeam ? { full: joinTeam.status === 'waitlist' } : _wlFull(ev, evEntries, 1 + partnerIds.length + guestCount);
  if (wl.refuse) return { ok: false, message: wl.refuse };
  const full = !!wl.full;
  const waitCount = full ? _wlNextPos(evEntries) - 1 : 0;
  const teamEntries = joinTeam ? evEntries.filter(e => (e.teamId || ('entry:' + e._id)) === joinTeam.teamId) : [];
  const teamId = teamSize > 1 ? (joinTeam && !joinTeam.teamId.startsWith('entry:') ? joinTeam.teamId : `${eventId}-${member._id}-${now.getTime()}`) : null;
  const ids = [member._id, ...partnerIds];
  const already = teamEntries.length, waitPos = joinTeam && teamEntries[0] && teamEntries[0].waitlistPosition ? teamEntries[0].waitlistPosition : waitCount + 1;
  // Open events (Kevin, Dec 3 2026): a team spot can also go to a Sterling member who is not in the MGA (picked from the
  // club list) or to a player from another club (name and Handicap Index typed in). Only when the event allows guests.
  const guestRows = teamSize > 1 && ev.guestsAllowed ? await _openGuests((extras && extras.guests) || [], teamSize - ids.length, eventId, orgId) : [];
  if (guestRows.error) return { ok: false, message: guestRows.error };
  const rows = [];
  for (const id of ids) {
    const m = id === member._id ? member : partnerMembers.get(id);
    rows.push({
      organizationId: orgId, eventId, teamId, memberId: id, playerName: lastFirst(m), signedUpAt: now,
      partnerPending: teamSize > 1 && already + ids.length + guestRows.length < teamSize, status: full ? 'waitlist' : 'entered',
      waitlistPosition: full ? waitPos : null, feeOwed: ev.entryFee || 0, feeCharged: false,
      tournamentHandicap: await playerTournamentHandicap(id, ev, hmap, teeOf(id)), teeChoice: teeOf(id) ? teeOf(id).title : null,
      courseHandicapUsed: teeOf(id) && hmap.get(id) ? courseHandicap(hmap.get(id).index, teeOf(id)) : null, isCaptain: id === member._id && !joinTeam,
      skins: id === member._id && !!(extras && extras.skins) && (!!skinsInfo(ev, null).skins || _cmSkinsOffered(ev)), // Kevin, Nov 28: skins tick box on every tournament
      ...(byBoard ? { addedByBoard: true, addedFrom: 'signed up by ' + byBoard + ' (board)' } : {}),
    });
    const last = rows[rows.length - 1]; // no GHIN handicap on file: default 36 until the board accepts or changes it
    if (last.tournamentHandicap == null && !hmap.get(id)) { last.tournamentHandicap = 36; last.handicapSource = 'default 36'; }
  }
  for (const g of guestRows) rows.push({
    organizationId: orgId, eventId, teamId, memberId: null, playerName: null, guestName: g.name, isGuest: true, guestFrom: g.from, guestClubMemberId: g.clubId || null, guestIndex: g.hci,
    signedUpAt: now, partnerPending: already + ids.length + guestRows.length < teamSize, status: full ? 'waitlist' : 'entered', waitlistPosition: full ? waitPos : null,
    feeOwed: ev.entryFee || 0, feeCharged: false, tournamentHandicap: g.hci != null ? _rhu(g.hci) : 36,
    handicapSource: g.hci != null ? 'Handicap Index ' + g.hci + (g.clubId && !g.hciTyped ? ' from the club list' : ' typed at sign-up') + '; the board confirms it' : 'default 36', addedFrom: 'signed up by ' + fullName(member)
  });
  await wixData.bulkInsert('Entries', rows, SA);
  if (joinTeam) { // the players already on the team: same teamId, and no longer waiting for partners once the team is full
    const nowFull = already + rows.length >= teamSize;
    for (const e of teamEntries) {
      const patch = {};
      if (e.teamId !== teamId) patch.teamId = teamId;
      if (!!e.partnerPending !== !nowFull) patch.partnerPending = !nowFull;
      if (Object.keys(patch).length) await wixData.update('Entries', { ...e, ...patch }, SA);
    }
  }
let _cmNote = ''; try { _cmNote = await _cmAfterSignup(ev, member, full, extras, orgId); } catch (e) { _cmNote = ''; } // Kevin, Nov 28: skins + Hole-in-One Club charges
  const myTee = teeOf(member._id);
  // Kevin, Dec 15 2026: a team that is now complete, or a spot that opened meanwhile, lets the wait list in at once.
  let stillWaiting = !!full;
  if (full) { try { await fillWaitlist(eventId); const now2 = (await wixData.query('Entries').eq('eventId', eventId).eq('memberId', member._id).hasSome('status', ['entered', 'waitlist']).find(SA)).items[0]; if (now2 && now2.status === 'entered') stillWaiting = false; } catch (err) {} }
  if (full && !stillWaiting) return { ok: true, clubMoney: _cmNote || null, waitlisted: false, tee: myTee ? myTee.title : null, handicap: rows[0].tournamentHandicap, message: signupConfirmText({ full: false, tee: myTee ? myTee.title : null, handicap: rows[0].tournamentHandicap }) };
  return { ok: true, clubMoney: _cmNote || null, waitlisted: !!full, tee: myTee ? myTee.title : null, handicap: rows[0].tournamentHandicap, message: signupConfirmText({ full: !!full, waitPos: waitPos, tee: myTee ? myTee.title : null, handicap: rows[0].tournamentHandicap }) };
}

/** A player changes his tee after signing up (until the handicap cutoff, unless the board locked his tee). */
export const changeMyTee = webMethod(Permissions.SiteMember, async (eventId, teeTitle, orgId = DEFAULT_ORG) => { await _vaBlock();
  const member = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  if (!playersChooseTee(ev)) return { ok: false, message: 'The board assigns tees for this event.' };
  const mine = (await wixData.query('Entries').eq('eventId', eventId).eq('memberId', member._id).hasSome('status', ['entered', 'waitlist']).find(SA)).items[0];
  if (!mine) return { ok: false, message: 'You are not signed up for this event.' };
  if (mine.teeLocked) return { ok: false, message: 'Your tee is locked by the board. Contact a board member to change it.' };
  if (ev.deadline && new Date() > new Date(ev.deadline)) return { ok: false, message: 'Sign up has closed. Contact a board member to change your tee.' };
  const offered = eventTees(ev, await tees()), tee = offered.find(t => t.title === teeTitle);
  if (!tee) return { ok: false, message: 'That tee is not offered for this event.' };
  const rule = teeRuleFor(ev, member, offered, await _teeYear(orgId, [ev], [member._id]));
  if (rule && !rule.titles.includes(tee.title)) return { ok: false, message: _teeNo(ev, tee.title, rule) };
  const h = (await latestHandicaps(orgId)).get(member._id);
  const ch = h ? courseHandicap(h.index, tee) : null;
  mine.teeChoice = tee.title; mine.courseHandicapUsed = ch;
  if (!mine.handicapLocked) mine.tournamentHandicap = tournamentHandicap(ch, h ? h.competitionHandicap : null, h ? h.adjustment || 0 : 0, tee, baseTee(await tees(), member.chosenTee));
  await wixData.update('Entries', mine, SA);
  return { ok: true, message: `You're now playing the ${tee.title} tees${mine.tournamentHandicap != null ? ` \u2014 you play to ${hcpTxt(mine.tournamentHandicap)}` : ''}${mine.handicapLocked ? ' (handicap already locked for this event)' : ''}.` };
});

/** A player joins or leaves the skins game (until sign up closes). */
export const setMySkins = webMethod(Permissions.SiteMember, async (eventId, on, orgId = DEFAULT_ORG) => { await _vaBlock();
  const member = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  const info = skinsInfo(ev, null).skins;
  if (!info || !info.optIn) return { ok: false, message: 'This event has no skins sign up.' };
  if (ev.deadline && new Date() > new Date(ev.deadline)) return { ok: false, message: 'Sign up has closed. See a board member about the skins.' };
  const mine = (await wixData.query('Entries').eq('eventId', eventId).eq('memberId', member._id).hasSome('status', ['entered', 'waitlist']).find(SA)).items[0];
  if (!mine) return { ok: false, message: 'Sign up for the event first.' };
  mine.skins = !!on; await wixData.update('Entries', mine, SA);
if (mine.status === 'entered') { try { await _cmSyncSkins(ev, mine.memberId, !!on, orgId); } catch (e) {} } // Kevin, Nov 28: skins ledger line
  return { ok: true, message: on ? `You're in the skins${info.buyIn ? ` ($${info.buyIn})` : ''}.` : 'You are out of the skins.' };
});

export const cancelSignup = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => { await _vaBlock();
  const member = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  if (ev.deadline && new Date() > new Date(ev.deadline)) return { ok: false, message: 'The deadline has passed. Please contact a board member; the entry fee is still owed.' };
  const mine = (await wixData.query('Entries').eq('eventId', eventId).eq('memberId', member._id).hasSome('status', ['entered', 'waitlist']).find(SA)).items[0];
  if (!mine) return { ok: false, message: 'You are not signed up for this event.' };
  const group = mine.teamId ? await ALL(wixData.query('Entries').eq('teamId', mine.teamId)) : [mine];
  for (const e of group) { e.status = 'cancelled'; await wixData.update('Entries', e, SA); }
try { await _cmVoidForEntries(eventId, group.map(e => e.memberId), 'Withdrew before the event'); } catch (e) {} // Kevin, Nov 28: void open skins / Hole-in-One Club lines
  try { await fillWaitlist(eventId); } catch (err) { /* the cancel stands; the board can move the next player in */ } // Kevin, Dec 15 2026
  return { ok: true, message: 'Your sign up is cancelled.' };
});

/** Kevin, Dec 15 2026: fill the open spots from the wait list (backend/waitlist.js whoComesOff: a singles event one
 *  player, a two-man event a team of two, a four-man event four players), renumber the rest, and text and email each
 *  player who came off it. Called after a cancel, a board remove, and a board save of the event (field size raised).
 *  Messages follow TEST MODE and autoEmailsOff (none for the practice January 2027 Sterling event). */
export async function fillWaitlist(eventId) {
  const ev = await wixData.get('Events', eventId, SA).catch(() => null);
  if (!ev) return { moved: [] };
  const entries = await ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist']));
  const groups = _wlComesOff(ev, entries);
  const teamSize = ev.teamSize || 1;
  for (const g of groups) {
    for (const e of g.players) { e.status = 'entered'; e.waitlistPosition = null; e.offWaitlistAt = new Date(); if (teamSize > 1) e.partnerPending = g.size < teamSize; await wixData.update('Entries', e, SA); }
    for (const e of g.players) if (e.cmWant) { try { await _cmChargeWant(ev, e.memberId, e.cmWant); } catch (err) {} } // Kevin, Nov 28: charge skins / Hole-in-One Club once off the waitlist
  }
  for (const r of _wlRenumber(entries, groups)) { const e = entries.find(x => x._id === r.id); if (e) { e.waitlistPosition = r.pos; await wixData.update('Entries', e, SA); } }
  const moved = groups.map(g => g.players.map(e => e.playerName || e.guestName || '').filter(Boolean));
  let notified = 0, held = '';
  if (groups.length) {
    const org = await wixData.get('Organizations', ev.organizationId || DEFAULT_ORG, SA).catch(() => null);
    held = _wlEmailsOff(ev, org);
    if (!held) {
      const info = await mjOrgInfo(ev.organizationId || DEFAULT_ORG).catch(() => ({}));
      for (const g of groups) for (const e of g.players) {
        if (!e.memberId) continue;
        const m = await wixData.get('Members', e.memberId, SA).catch(() => null);
        if (!m) continue;
        const mates = g.players.filter(x => x !== e).map(x => x.playerName || x.guestName).filter(Boolean);
        const msg = _wlMsg(ev, { firstName: m.nickname || m.firstName, teammates: mates, siteUrl: info.siteUrl, pageName: info.pageName, orgShort: info.orgShort, signOff: info.signOff });
        if (m.email) { const r = await mjSendEmail({ email: m.email, firstName: m.firstName, lastName: m.lastName, organizationId: ev.organizationId }, msg.subject, msg.text).catch(() => null); if (r && r.ok) notified++; }
        if (m.cell) await sendText(m.cell, msg.sms, ev.organizationId).catch(() => null);
      }
    }
  }
  return { moved, notified, held };
}

export const whosPlaying = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  const _wpMe = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  if (_isBoardTest(ev) && !_isBoardRow(_wpMe)) throw new Error('This event is a board test. Only board members see its field.'); // Dec 18 2026
  const entries = await ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist']).ascending('playerName'));
  const teams = new Map();
  for (const e of entries) {
    const key = e.teamId || e._id;
    if (!teams.has(key)) teams.set(key, { names: [], handicaps: [], status: e.status, partnerPending: e.partnerPending, pos: e.waitlistPosition ?? null });
    const t = teams.get(key);
    t.names.push(e.playerName || e.guestName);
    t.handicaps.push(e.tournamentHandicap);
  }
  const list = [...teams.values()].filter(t => t.status === 'entered');
  const waitlist = [...teams.values()].filter(t => t.status === 'waitlist').sort((a, b) => (a.pos ?? 1e9) - (b.pos ?? 1e9));
  const wr = _wlRules(ev); // Kevin, Dec 15 2026: wait list on or off; field counted in teams or players
  return {
    event: { title: ev.title, startDate: ev.startDate, fieldLimit: ev.fieldLimit, teamSize: ev.teamSize || 1, waitlistOn: wr.on, fieldCounts: wr.counts },
    count: list.length, spaceRemaining: _wlSpots(ev, entries), asOf: new Date(),
    entrants: list, waitlist,
  };
});

/* ---------- results, POY, player detail ---------- */

export const seasonResults = webMethod(Permissions.SiteMember, async (season, orgId = DEFAULT_ORG) => {
  const _me = await requireMe(orgId);
  const s = season || new Date().getFullYear();
  if (_isTestSeason(s) && !_isBoardRow(_me)) return [];
  // A board test runs before its date (Kevin, Dec 17 2026), so its season lists its events whatever their date.
  const _eq = wixData.query('Events').eq('organizationId', orgId).eq('season', s);
  const events = _visEvents(await ALL((_isTestSeason(s) ? _eq : _eq.le('startDate', new Date())).descending('startDate')), _me);
  return events.map(e => ({ _id: e._id, title: e.title, startDate: e.startDate, hasResults: !!e.resultsPublishedAt || !!e.skinsPublishedAt || !!e.resultsPdf || !!(e.horseRace && e.horseRace.publishedAt), resultsPdf: e.resultsPdf || null }));
});

export const eventResults = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  const _erMe = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  if (ev && _isBoardTest(ev) && !_isBoardRow(_erMe)) throw new Error('This event is a board test. Only board members see its results.'); // Dec 18 2026
  const [rows, side] = await Promise.all([
    ALL(wixData.query('Results').eq('eventId', eventId).ascending('flightNumber').ascending('place')),
    ALL(wixData.query('SidePrizes').eq('eventId', eventId)),
  ]);
  const flights = new Map();
  for (const r of rows) {
    // Dec 8 2026: rows loaded from the old Sterling MGA site may carry flightTitle ('Championship Bracket', '1st') and
    // placeKind 'Overall' (one list, not gross / net: draws, brackets, quota points); team rows carry team: true.
    if (!flights.has(r.flightNumber)) flights.set(r.flightNumber, { number: r.flightNumber, title: r.flightTitle || null, gross: [], net: [], overall: [] });
    if (!r.placeKind) continue;
    const f = flights.get(r.flightNumber);
    const list = r.placeKind === 'Gross' ? f.gross : r.placeKind === 'Overall' ? f.overall : f.net;
    const key = r.unitId;
    const existing = list.find(x => x.unitId === key);
    if (existing) continue; // team rows: one line per team, prize and points "each"
    list.push({ unitId: key, memberId: r.memberId, team: !!r.team, player: r.unitName || r.playerName, placeText: r.placeText, place: r.place, prize: r.prize, points: r.finishPoints, score: r.placeKind === 'Net' ? r.net : r.gross });
  }
  return {
    title: `${String(ev.title || '').includes(String(new Date(ev.startDate).getFullYear())) ? '' : new Date(ev.startDate).getFullYear() + ' '}${ev.title} — Posted Tournament Results`, // no "2027 Test 2027 ..." (Dec 18 2026)
    teamEvent: (ev.teamSize || 1) > 1, oldSite: !!ev.oldSite, resultsPdf: ev.resultsPdf || null, logoUrl: _evOwnLogo(ev),
    horseRace: ev.horseRace && ev.horseRace.publishedAt ? (() => { const st = horseRaceStandings(ev.horseRace.field || [], ev.horseRace.log || [], (ev.details || {}).hrPrizes || []); return { finished: st.finished, winner: st.winner, order: st.order, log: (ev.horseRace.log || []).map(s => ({ hole: s.hole, names: s.out.map(o => (ev.horseRace.field.find(f => f.id === o.id) || {}).name || o.name), note: s.note })) }; })() : null,
    flights: [...flights.values()].map(f => ({ ...f, gross: f.gross.sort((a, b) => a.place - b.place), net: f.net.sort((a, b) => a.place - b.place), overall: f.overall.sort((a, b) => a.place - b.place) })),
    sidePrizes: side.sort((a, b) => String(a.type).localeCompare(String(b.type)) || (a.hole || 0) - (b.hole || 0)),
  };
});

/** Events published after the imported money list was loaded: their Results are added on top of it. */
async function _poyAfterMoneyList(orgId, season, ml) {
  if (isFinalSeason(orgId, season)) return { events: [], rows: [] }; // the final list stands as posted
  const loaded = ml.reduce((x, r) => Math.max(x, new Date(r._createdDate).getTime()), 0);
  const evs = await ALL(wixData.query('Events').eq('organizationId', orgId));
  const inSeason = evs.filter(e => (e.season || new Date(e.startDate).getFullYear()) === season);
  const covered = inSeason.filter(e => e.resultsPublishedAt && new Date(e.resultsPublishedAt).getTime() <= loaded);
  let through = covered.reduce((x, e) => Math.max(x, new Date(e.startDate).getTime()), 0);
  // A money list copied 'as of' a date (Kevin, Dec 8 2026: the old site's 11/16/2026 list already counts the Nov 14 Turkey Trot)
  // covers every event up to that date, so an event played by then is never added a second time when its results are published later.
  const batch = await wixData.get('PrizeImport', 'ml-' + season, SA).catch(() => null);
  if (batch && batch.asOf && !isNaN(new Date(batch.asOf).getTime())) through = Math.max(through, new Date(batch.asOf).getTime());
  const later = inSeason.filter(e => e.countsForPOY !== false && e.resultsPublishedAt && new Date(e.startDate).getTime() > through && new Date(e.resultsPublishedAt).getTime() > loaded);
  if (!later.length) return { events: [], rows: [] };
  const res = await ALL(wixData.query('Results').eq('organizationId', orgId).hasSome('eventId', later.map(e => e._id)));
  const rows = res.filter(r => !r.isGuest).map(r => { const p = String(r.playerName || '').split(','); return { memberId: r.memberId || null, nameKey: mlKey(p[0], (p[1] || '').trim()), name: p.length > 1 ? (p[1].trim() + ' ' + p[0].trim()) : r.playerName, played: ['played', 'WD', 'DQ'].includes(r.status || 'played'), money: Number(r.prize || 0), points: Number(r.points || 0) }; });
  return { events: later.map(e => ({ id: e._id, title: e.title, date: e.startDate })), rows };
}

export const poy = webMethod(Permissions.SiteMember, async (season, orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const org = await getOrg(orgId);
  const s = season || new Date().getFullYear();
  // Official MGA money list (2009 on): when the board's money list has this season, it is the standing of record.
  await ensureMoneyList().catch(() => 0);
  const ml = await ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('season', Number(s)).ascending('rank'));
  if (ml.length) {
    const keys = mlKeysFor(member);
    const add = await _poyAfterMoneyList(orgId, Number(s), ml);
    const rows = ml.map(r => ({ memberId: r.memberId || null, nameKey: r.nameKey, name: r.playerName, events: r.events || 0, money: Number(r.prize || 0), points: Number(r.points || 0), base: { events: r.events || 0, money: Number(r.prize || 0), points: Number(r.points || 0) } }));
    for (const a of add.rows) {
      let t = rows.find(x => (a.memberId && x.memberId === a.memberId) || x.nameKey === a.nameKey);
      if (!t) { t = { memberId: a.memberId, nameKey: a.nameKey, name: a.name, events: 0, money: 0, points: 0, base: { events: 0, money: 0, points: 0 } }; rows.push(t); }
      if (!t.memberId && a.memberId) t.memberId = a.memberId;
      t.events += a.played ? 1 : 0; t.money = Math.round((t.money + a.money) * 100) / 100; t.points = Math.round((t.points + a.points) * 100) / 100;
    }
    rows.sort((a, b) => b.points - a.points || b.money - a.money || a.name.localeCompare(b.name));
    let rank = 0, prev = null;
    rows.forEach((r, n) => { if (prev === null || r.points !== prev) rank = n + 1; prev = r.points; r.rank = rank; });
    rows.forEach(r => { r.tied = rows.filter(x => x.rank === r.rank).length > 1; });
    return { asOf: null, official: true, source: add.events.length ? 'Official MGA money list plus ' + add.events.map(e => e.title).join(', ') : 'Official MGA money list', addedEvents: add.events, myId: member._id, cutoff: (org.settings && org.settings.horseRaceCutoff) || 24,
      list: rows.map(r => ({ memberId: r.memberId || (keys.includes(r.nameKey) ? member._id : null), name: r.name, nameKey: r.nameKey, rankText: (r.tied ? 'T' : '') + r.rank, events: r.events, money: r.money, points: r.points, gain: add.events.length ? { money: Math.round((r.money - r.base.money) * 100) / 100, points: Math.round((r.points - r.base.points) * 100) / 100 } : null })) };
  }
  const rows = await ALL(wixData.query('Results').eq('organizationId', orgId).eq('season', s).ne('isGuest', true).ne('oldSite', true));
  const list = poyStandings(rows.map(r => ({ memberId: r.memberId, name: r.playerName, eventId: r.eventId, points: r.points, money: r.prize })), { cutoff: (org.settings && org.settings.horseRaceCutoff) || 24 });
  const asOf = rows.reduce((d, r) => (r.eventDate && (!d || new Date(r.eventDate) > d) ? new Date(r.eventDate) : d), null);
  return { asOf, myId: member._id, cutoff: (org.settings && org.settings.horseRaceCutoff) || 24, list: list.map(m => ({ memberId: m.memberId, name: m.name, rankText: m.rankText, events: m.events, money: m.money, points: m.points })) };
});

export const playerSeason = webMethod(Permissions.SiteMember, async (memberId, season, orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  const s = Number(season || new Date().getFullYear());
  let key = String(memberId || ''), nameKey = null, m = null;
  if (key.startsWith('nk:')) {
    nameKey = key.slice(3);
    const mem = await ALL(wixData.query('Members').eq('organizationId', orgId));
    m = mem.find(x => x.active !== false && mlKeysFor(x).includes(nameKey)) || mem.find(x => mlKeysFor(x).includes(nameKey)) || null;
  } else {
    m = await wixData.get('Members', key, SA).catch(() => null);
  }
  // 'past-...' is someone from the old lists who shares a last and first name with a current member (Jeff Welch and Jeffrey Welch JR)
  const mid = m ? m._id : (key.startsWith('past-') ? key : null);
  const keys = m ? mlKeysFor(m) : [nameKey];
  let rows;
  if (mid) rows = await ALL(wixData.query('Results').eq('memberId', mid).eq('season', s).ascending('eventDate'));
  else {
    const all = await ALL(wixData.query('Results').eq('organizationId', orgId).eq('season', s).ascending('eventDate'));
    rows = all.filter(r => { const p = String(r.playerName || '').split(','); return keys.includes(mlKey(p[0], (p[1] || '').trim())); });
  }
  const [scores, mlRows] = await Promise.all([
    mid ? ALL(wixData.query('Scores').eq('memberId', mid)) : [],
    ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('season', s)),
  ]);
  const ml = mlRows.find(r => mid && r.memberId === mid) || mlRows.find(r => mlMine(r, mid, keys)) || null;
  const evIds = [...new Set(rows.map(r => r.eventId))];
  const evs = await Promise.all(evIds.map(id => wixData.get('Events', id, SA).catch(() => null)));
  const cIds = [...new Set(evs.filter(e => e && e.courseId).map(e => e.courseId))];
  const courses = await Promise.all(cIds.map(id => wixData.get('Courses', id, SA).catch(() => null)));
  const cBy = new Map(courses.filter(Boolean).map(c => [c._id, c]));
  const eBy = new Map(evs.filter(Boolean).map(e => [e._id, e]));
  const events = rows.map(r => {
    const ev = eBy.get(r.eventId), c = ev && cBy.get(ev.courseId);
    const rounds = scores.filter(x => x.eventId === r.eventId).sort((a, b) => (a.day || 1) - (b.day || 1))
      .map(x => ({ day: x.day || 1, gross: x.gross, net: x.net, hcp: x.handicapUsed, holes: Array.isArray(x.holes) && x.holes.length === 18 ? x.holes : null }));
    return { eventId: r.eventId, date: r.eventDate, event: r.eventName, flight: r.flightNumber, gross: r.gross, net: r.net, status: r.status,
      earnings: r.prize || 0, points: r.points || 0, finishPoints: r.finishPoints || 0, participationPoints: r.participationPoints || 0, placeText: r.placeText,
      team: r.unitName && r.unitName.includes('/') ? r.unitName : null, rounds,
      pars: c && Array.isArray(c.holePars) && c.holePars.length === 18 ? c.holePars : null,
      si: c && Array.isArray(c.mensHoleHandicaps) && c.mensHoleHandicaps.length === 18 ? c.mensHoleHandicaps : null };
  });
  const final = !!ml && isFinalSeason(orgId, s); // the season total is the final list's, not the sum of the event rows (Kevin, Dec 31 2026)
  const name = m ? fullName(m) : (ml ? ml.playerName : (rows[0] ? String(rows[0].playerName || '').split(',').reverse().join(' ').trim() : ''));
  return {
    name, season: s, events,
    official: ml ? { rank: (ml.tied ? 'T' : '') + ml.rank, events: ml.events, money: ml.prize, points: ml.points } : null,
    final,
    totals: final ? { earnings: Number(ml.prize || 0), points: Number(ml.points || 0) } : { earnings: Math.round(events.reduce((x, e) => x + e.earnings, 0) * 100) / 100, points: Math.round(events.reduce((x, e) => x + e.points, 0) * 100) / 100 },
  };
});

/* Sterling queue S-003 (Kevin, Dec 5 2026): "My MGA Tournament Scores" on the Sterling MGA home. Every member's posted
   tournament scores (gross and net) for one season of the member's own MGA, newest event first; guests are left out.
   Read only; members of that MGA only (requireMe). */
/** Kevin, Dec 7 2026: the math behind his MGA Tournament Handicap, from the same rounds as the bylaws recalc
 *  (mgaAdmin.web recalcHandicapsBylaws): one round per event day, adjustedGross, Birdie Mania rule, last 12 months. */
/** Courses (pars, stroke index) for the events' rounds, by course id; events with no course use 'sterling'. */
async function _hcpCourses(evs) {
  const ids = [...new Set((evs || []).map(e => e.courseId || 'sterling'))];
  const list = ids.length ? await ALL(wixData.query('Courses').hasSome('_id', ids)) : [];
  return new Map(list.map(c => [c._id, c]));
}
async function _myHcpMath(memberId) {
  const scores = await ALL(wixData.query('Scores').eq('memberId', memberId));
  const evIds = [...new Set(scores.map(x => x.eventId).filter(Boolean))];
  const evs = evIds.length ? await ALL(wixData.query('Events').hasSome('_id', evIds)) : [];
  const byId = new Map(evs.map(e => [e._id, e]));
  const bm = await _bmContext(DEFAULT_ORG, evs);
  const nDays = new Map(); for (const x of scores) nDays.set(x.eventId, Math.max(nDays.get(x.eventId) || 1, x.day || 1));
  const asOf = new Date(), cut = new Date(asOf); cut.setMonth(cut.getMonth() - 12);
  const courses = await _hcpCourses(evs);
  const rounds = [], missing = [];
  for (const x of scores) {
    const ev = byId.get(x.eventId); if (!ev || !ev.startDate) continue;
    const d = new Date(ev.startDate); d.setDate(d.getDate() + (x.day || 1) - 1);
    const base = { eventId: ev._id, event: ev.title || '', day: x.day || 1, days: nDays.get(x.eventId) || 1, date: d, gross: x.gross ?? null, format: x.format || ev.format };
    const a = _rAdj(x, courses.get(ev.courseId || 'sterling')); // Kevin, Dec 7 2026: rounds scored on this site count too
    if (!a) continue;
    const v = scoreForHandicap(ev, x, a.value, bm.forScore(x));
    if (v.skip) continue;
    rounds.push(Object.assign(base, { adjustedGross: v.value, how: a.how }));
  }
  const res = competitionHandicap(rounds, { asOf });
  return Object.assign(hcpMathView(res, { missing }), { asOf });
}
export const tournamentScores = webMethod(Permissions.SiteMember, async (season, orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  // P1 item 3 (Dec 5 2026): season 'last12' = the 12 months to today, with `events` (every MGA event with results in
  // that time) so the member's own list can show the events he missed as "did not play".
  const last12 = season === 'last12';
  const since = new Date(); since.setFullYear(since.getFullYear() - 1);
  const s = last12 ? 'last12' : Number(season || new Date().getFullYear());
  const rows = (last12 ? await ALL(wixData.query('Results').eq('organizationId', orgId).ge('eventDate', since))
    : await ALL(wixData.query('Results').eq('organizationId', orgId).eq('season', s))).filter(r => !_isTestSeason(r.season) || _isBoardRow(member)); // board test results: board only
  const seen = new Set(), out = [], evs = new Map();
  for (const r of rows) {
    if (r.eventId && !evs.has(r.eventId)) evs.set(r.eventId, { eventId: r.eventId, event: r.eventName || '', date: r.eventDate || null });
    const own = !!(r.memberId && r.memberId === member._id);
    if (own && r.gross == null && r.net == null && /^(WD|NS|DQ|no.?show)/i.test(String(r.status || ''))) { // his WD / no-show line, no score
      const k0 = r.eventId + '|' + r.memberId;
      if (!seen.has(k0)) { seen.add(k0); out.push({ eventId: r.eventId, event: r.eventName || '', date: r.eventDate || null, memberId: r.memberId, name: '', gross: null, net: null, status: /^WD/i.test(r.status) ? 'WD' : /^DQ/i.test(r.status) ? 'DQ' : 'No show', mine: true }); }
      continue;
    }
    if (own && r.gross == null && r.net == null && !r.isGuest) { // Kevin, Dec 7 2026: he played (Ryder Cup match play, or no stroke score on file) - never "did not play"
      const k1 = r.eventId + '|' + r.memberId;
      if (!seen.has(k1)) { seen.add(k1); out.push({ eventId: r.eventId, event: r.eventName || '', date: r.eventDate || null, memberId: r.memberId, name: '', gross: null, net: null, noScore: true, mine: true }); }
      continue;
    }
    if (r.isGuest || (r.gross == null && r.net == null)) continue;
    const k = r.eventId + '|' + (r.memberId || r.playerName);
    if (seen.has(k)) continue; // team or prize rows repeat a player: one line each
    seen.add(k);
    const p = String(r.playerName || '').split(',');
    out.push({ eventId: r.eventId, event: r.eventName || '', date: r.eventDate || null, memberId: r.memberId || null, name: p.length > 1 ? (p[1].trim() + ' ' + p[0].trim()) : String(r.playerName || ''), gross: r.gross ?? null, net: r.net ?? null, mine: !!(r.memberId && r.memberId === member._id) });
  }
  // Kevin, Dec 6 2026: a 2027+ Birdie Mania score shows its gross and what it "counts as" toward the MGA Tournament
  // Handicap (moved to the White tee, backend/birdieMania.js).
  const bmIds = [...new Set(out.filter(x => x.gross != null && isBirdieMania({ title: x.event })).map(x => x.eventId))];
  if (bmIds.length) {
    const bmEvs = (await ALL(wixData.query('Events').hasSome('_id', bmIds))).filter(birdieManiaCounts);
    if (bmEvs.length) {
      const ctx = await _bmContext(orgId, bmEvs), byId = new Map(bmEvs.map(e => [e._id, e]));
      for (const x of out) {
        const ev = byId.get(x.eventId); if (!ev || x.gross == null || !x.memberId) continue;
        const v = scoreForHandicap(ev, { memberId: x.memberId, eventId: x.eventId }, Number(x.gross), ctx.forScore({ memberId: x.memberId, eventId: x.eventId }));
        if (!v.skip && v.countsAs != null) { x.countsAs = v.countsAs; x.countsNote = 'moved to the White tee'; }
      }
    }
  }
  // Kevin, Dec 7 2026: a 2-day event (MGA Masters, Member-Member, Club Championship) is two scores, Day 1 and Day 2, as the
  // handicap counts them, not the 2-day total of the results.
  const evIds = [...new Set(out.filter(x => x.gross != null).map(x => x.eventId))];
  const d2 = evIds.length ? await ALL(wixData.query('Scores').hasSome('eventId', evIds).eq('day', 2)) : [];
  const twoDay = [...new Set(d2.map(x => x.eventId))];
  if (twoDay.length) {
    const days = (await ALL(wixData.query('Scores').hasSome('eventId', twoDay))).filter(x => x.memberId && (x.gross != null || x.adjustedGross != null));
    const byKey = new Map(); for (const x of days) { const k = x.eventId + '|' + x.memberId; if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(x); }
    const exp = [];
    for (const x of out) {
      const ds = twoDay.includes(x.eventId) && x.memberId && x.gross != null ? (byKey.get(x.eventId + '|' + x.memberId) || []).sort((a, b) => (a.day || 1) - (b.day || 1)) : [];
      if (ds.length < 2) { exp.push(x); continue; }
      for (const d of ds) { const dd = x.date ? new Date(x.date) : null; if (dd) dd.setDate(dd.getDate() + (d.day || 1) - 1 - (ds.length - 1)); // results are dated on the last day
        exp.push(Object.assign({}, x, { day: d.day || 1, days: ds.length, date: dd || x.date, gross: d.gross ?? d.adjustedGross ?? null, net: d.net ?? null, used: d.adjustedGross ?? null, total: x.gross })); }
    }
    out.length = 0; out.push(...exp);
  }
  out.sort((a, b) => (new Date(b.date || 0) - new Date(a.date || 0)) || String(a.event).localeCompare(String(b.event)) || String(a.name).localeCompare(String(b.name)) || (b.day || 0) - (a.day || 0));
  const events = [...evs.values()].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  const math = last12 ? await _myHcpMathOnFile(member, orgId) : null;
  return { season: s, since: last12 ? since : null, myId: member._id, rows: out, events, math };
});

/** Kevin, Dec 8 2026 (for Kurt): the handicap math sits on the Sterling MGA home under My Handicap, big, before any click.
 *  Same working as Explain my handicap (tournamentScores 'last12' math) without loading every member's scores. */
export const myHandicapMath = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  return _myHcpMathOnFile(member, orgId);
});

async function _myHcpMathOnFile(member, orgId) {
  let math = null;
  try { math = await _myHcpMath(member._id); } catch (e) { math = null; }
  // Sterling queue S-007 (Kurt Lilley, Dec 7 2026) + S-008 (Kevin, 12:40 PM): the MGA Tournament Handicap shown is the home tile's,
  // the one ON FILE on his own tee, worked out exactly as the home tile (getDashboard handicapCard: baseTee + handicapOnTee), so both screens match; the scores' working stays under it.
  if (math) {
    try {
      const [org, hmap, allTees] = await Promise.all([getOrg(orgId), latestHandicaps(orgId), tees()]);
      const h = hmap.get(member._id) || null;
      const base = baseTee(allTees, member.chosenTee, org && org.homeCourse);
      const n = h && base ? handicapOnTee(h.index, h.competitionHandicap, h.adjustment || 0, base, base) : null;
      const onFile = h ? { own: h.competitionHandicap ?? null, comp: n ? n.comp : (h.competitionHandicap ?? null), ch: n ? n.ch : null, play: n ? n.play : null, adjustment: h.adjustment || 0, tee: base ? base.title : null, asOf: h.competitionAsOf || h.asOf || null } : null;
      const f = hcpOnFile(math, onFile);
      math = Object.assign(math, { onFile, shown: f.shown, live: f.live, same: f.same, head: f.head, lines: f.lines });
    } catch (e) { /* keep the working without the on-file line */ }
  }
  return math;
}

/* ---------- handicaps & directory ---------- */

export const handicapList = webMethod(Permissions.SiteMember, async (search = '', orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  const [members, hmap, allTees] = await Promise.all([
    ALL(wixData.query('Members').eq('organizationId', orgId).ne('active', false).ascending('lastName')), latestHandicaps(orgId), tees(),
  ]);
  const q = search.trim().toLowerCase();
  const home = allTees.find(t => t.courseId === 'sterling' && t.title === 'White');
  return members.filter(m => !q || `${m.firstName} ${m.lastName} ${m.nickname || ''}`.toLowerCase().includes(q)).map(m => {
    const h = hmap.get(m._id);
    const idx = h ? h.index : null;
    // P1 item 2 (Dec 5 2026): Competition and Tournament both on the White tee, so Tournament is never above Competition
    // (before, Competition was shown on the tee it was earned on). competitionOwnTee keeps the number as earned.
    const n = handicapOnTee(idx, h ? h.competitionHandicap : null, h ? h.adjustment : 0, home, baseTee(allTees, m.chosenTee, home && home.courseId));
    return {
      memberId: m._id, name: lastFirst(m), index: idx, asOf: h ? h.asOf : null, competition: home ? n.comp : (h ? h.competitionHandicap : null),
      competitionOwnTee: h ? h.competitionHandicap : null, course: n.ch, onTee: home ? home.title : null,
      tournament: home ? n.play : tournamentHandicap(null, h ? h.competitionHandicap : null, h ? h.adjustment : 0),
      // Kevin, Dec 15 2026: looking a player up on the MGA site shows his MGA Competition Handicap at each tee (play: the lower of
      // that tee's Course Handicap and his MGA Tournament Handicap moved to that tee, plus any board adjustment). ch stays the Course Handicap.
      tees: allTees.map(t => ({ course: t.courseName, tee: t.title, color: t.color, ch: courseHandicap(idx, t),
        play: handicapOnTee(idx, h ? h.competitionHandicap : null, h ? h.adjustment : 0, t, baseTee(allTees, m.chosenTee, home && home.courseId)).play })),
    };
  });
});

export const directory = webMethod(Permissions.SiteMember, async (search = '', orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  const [members, hmap, allTees] = await Promise.all([ALL(wixData.query('Members').eq('organizationId', orgId).ne('active', false).ascending('lastName')), latestHandicaps(orgId), tees()]);
  const q = search.trim().toLowerCase();
  // Kurt Lilley via Kevin, Dec 21 2026: looking another member up shows his MGA Competition Handicap too, per tee at the
  // home course, worked out exactly as the Handicaps list (handicapList) does: handicapOnTee from his own tee.
  const home = allTees.find(t => t.courseId === 'sterling' && t.title === 'White');
  const homeTees = home ? allTees.filter(t => t.courseId === home.courseId && t.slope && t.rating !== undefined && t.rating !== null) : [];
  return members.filter(m => !q || `${m.firstName} ${m.lastName} ${m.nickname || ''}`.toLowerCase().includes(q)).map(m => {
    const p = (m.preferences && m.preferences.privacyOnline) || {};
    const show = k => p[k] !== false; // default: shown unless the member hides it
    const h = hmap.get(m._id);
    const idx = h ? h.index : null, comp = h ? h.competitionHandicap : null, adj = h ? h.adjustment || 0 : 0;
    const base = baseTee(allTees, m.chosenTee, home && home.courseId);
    const compTees = homeTees.map(t => ({ tee: t.title, color: t.color, play: handicapOnTee(idx, comp, adj, t, base).play, mine: !!base && t._id === base._id }));
    const own = compTees.find(t => t.mine) || null;
    return {
      memberId: m._id, name: fullName(m), lastFirst: lastFirst(m), nickname: m.nickname, photo: m.photo,
      ghinIndex: idx, mgaHandicap: comp,
      mgaCompetition: own ? own.play : null, mgaCompetitionTee: own ? own.tee : null, mgaCompetitionTees: compTees,
      spouse: show('spouse') && m.spouse ? `${m.spouse.first || ''} ${m.spouse.last || ''}`.trim() || null : null,
      // Dec 8 2026 (Kevin): the spouse / +1 line also carries a phone and email, shown with the name
      spousePhone: show('spouse') && m.spouse && m.spouse.phone ? m.spouse.phone : null, spouseEmail: show('spouse') && m.spouse && m.spouse.email ? m.spouse.email : null,
      address: show('address') ? (show('street') ? [m.address, m.city, m.state, m.zip].filter(Boolean).join(', ') : [m.city, m.state].filter(Boolean).join(', ')) : null,
      phone: show('phone') ? m.phone : null, cell: show('cell') ? m.cell : null, email: show('email') ? m.email : null,
    };
  });
});

export const myAccount = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const m = await requireMe(orgId);
  const { _id, firstName, lastName, ghin, nickname, title, address, city, state, zip, phone, email, cell, carrier, shirtSize, spouse, preferences } = m;
  return { _id, firstName, lastName, ghin, nickname, title, address, city, state, zip, phone, email, cell, carrier, shirtSize, spouse, preferences, birthdate: _bdStr(m.birthdate), defaultTee: m.chosenTee || 'White' };
});

/* P1 item 6 (Sterling MGA board plan, Dec 5 2026): Birthday on My Account. Kept as 'YYYY-MM-DD' on the member's own
   row (field birthdate, type Date); only he and the board see it, never other members. */
function _bdStr(v) {
  if (!v) return '';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const d = new Date(v); if (isNaN(d)) return '';
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}
function _bdCheck(v) {
  if (v === '' || v === null || v === undefined) return { ok: true, value: null };
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { ok: false };
  const y = +m[1], mo = +m[2], d = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
  const now = new Date().getUTCFullYear();
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d || y < now - 110 || y > now - 10) return { ok: false };
  return { ok: true, value: m[0] };
}

export const updateMyAccount = webMethod(Permissions.SiteMember, async (changes, orgId = DEFAULT_ORG) => { await _vaBlock();
  const m = await requireMe(orgId);
  const allowed = ['firstName', 'nickname', 'title', 'address', 'city', 'state', 'zip', 'phone', 'email', 'cell', 'carrier', 'shirtSize', 'spouse', 'preferences'];
  for (const k of allowed) if (k in changes) m[k] = changes[k]; // last name and GHIN stay read-only
  if (changes && 'spouse' in changes) { // spouse / +1: { first, last, phone, email } (Dec 8 2026)
    const sp = changes.spouse && typeof changes.spouse === 'object' ? changes.spouse : {};
    const t = v => String(v == null ? '' : v).trim().slice(0, 120);
    const clean = { first: t(sp.first), last: t(sp.last), phone: t(sp.phone), email: t(sp.email) };
    m.spouse = Object.values(clean).some(Boolean) ? clean : null;
  }
  if (changes && 'birthdate' in changes) { const b = _bdCheck(changes.birthdate); if (!b.ok) return { ok: false, message: 'Please check your birthday (month, day and year).' }; m.birthdate = b.value; }
  await wixData.update('Members', m, SA);
  return { ok: true };
});

export const newsList = webMethod(Permissions.SiteMember, async (topOnly = false, orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  let q = wixData.query('News').eq('organizationId', orgId).descending('updatedAt');
  if (topOnly) q = q.eq('topHeadline', true);
  return (await q.limit(50).find(SA)).items.map(n => ({ title: n.title, description: n.description, updatedAt: n.updatedAt, attachment: n.attachment }));
});

export const calendar = webMethod(Permissions.SiteMember, async (year, month, orgId = DEFAULT_ORG) => {
  const _me = await requireMe(orgId);
  const start = new Date(year, month, 1), end = new Date(year, month + 1, 1);
  const events = _visEvents(await ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', start).lt('startDate', end).ascending('startDate')), _me);
// K2027 (Kevin, Nov 21): next season's events show while they're still drafts (marked tentative); 'Practice:' test events stay hidden.
const shown = events.filter(e => !/^practice:/i.test(String(e.title || '')));
  // Kevin, Nov 21: until the board approves an event (still a draft), members see only the basics — title, date, format
// (1-man, 2-man…) and a one-line note. Rules, fees and sign-up come after the board meeting.
const teamWord = (n) => (n > 1 ? `${n}-man` : 'Individual');
return shown.map(e => e.status === 'draft'
  ? { _id: e._id, title: `${e.title} (tentative)`, startDate: e.startDate, courseName: e.courseName, format: e.format || teamWord(Number(e.teamSize) || 1), teamSize: Number(e.teamSize) || 1, summary: 'Tentative — rules, fees and sign-up will be set once the board approves it.', onlineSignup: false, tentative: true }
  : (() => { const st = signupState(e, null); return { _id: e._id, title: e.title, startDate: e.startDate, startTime: e.startTime, logoUrl: _evOwnLogo(e), courseName: e.courseName, format: e.format, teamSize: Number(e.teamSize) || 1, onlineSignup: !!e.onlineSignup, signupState: st.state, signupLabel: st.label, tentative: false }; })());
// Approved events: members can always open them and read every detail; the Sign Up button follows the event's own sign-up opens / deadline dates (signupState).
});

export const contacts = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  const org = await getOrg(orgId);
  const list = await ALL(wixData.query('Contacts').eq('organizationId', orgId).ascending('sortOrder'));
  return { clubWebsite: org.clubWebsite, list: list.map(c => ({ name: c.title, role: c.role, phone: c.phone, email: c.email })) };
});

/* ---------- admin: handicaps, flights, publish results ---------- */

async function requireAdmin(orgId) {
  const m = await requireMe(orgId);
  if (!isAdmin(m)) throw new Error('Board admins only.');
  return m;
}

/** P4 item 20 (Sterling MGA board plan, Dec 5 2026): the date of the newest handicap load (Handicaps row asOf) and where it
 *  came from, for the "Handicaps loaded <date>" line on every handicap screen. Read only; a date, no member data. */
export const handicapsLoaded = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const r = await wixData.query('Handicaps').eq('organizationId', String(orgId || DEFAULT_ORG)).descending('asOf').limit(1).find(SA);
  const h = r.items[0];
  return h ? { asOf: h.asOf || h._createdDate || null, source: h.source || '' } : { asOf: null, source: '' };
});

/** Recompute every member's MGA Tournament Handicap from stored eligible scores. */
export const recalcCompetitionHandicaps = webMethod(Permissions.SiteMember, async (asOf, orgId = DEFAULT_ORG) => { await _vaBlock();
  await requireAdmin(orgId);
  const date = asOf ? new Date(asOf) : new Date();
  const [scores, hmap] = await Promise.all([ALL(wixData.query('Scores').eq('organizationId', orgId)), latestHandicaps(orgId)]);
  const events = new Map((await ALL(wixData.query('Events').eq('organizationId', orgId))).map(e => [e._id, e]));
  const bmCtx = await _bmContext(orgId, [...events.values()]); // Kevin, Dec 6 2026: 2027+ Birdie Mania counts, moved to the White tee
  const byMember = new Map();
  const courses = await _hcpCourses([...events.values()]);
  for (const s of scores) {
    if (!s.memberId) continue;
    const ev = events.get(s.eventId);
    const a = _rAdj(s, ev ? courses.get(ev.courseId || 'sterling') : null); // Kevin, Dec 7 2026: rounds scored on this site count too
    if (!a) continue;
    const v = ev ? scoreForHandicap(ev, s, a.value, bmCtx.forScore(s)) : { value: a.value };
    if (v.skip) continue;
    if (!byMember.has(s.memberId)) byMember.set(s.memberId, []);
    byMember.get(s.memberId).push({ date: ev ? _roundDate(ev.startDate, s.day) : s._createdDate, adjustedGross: v.value, format: s.format || (ev && ev.format) });
  }
  let updated = 0;
  for (const [memberId, rounds] of byMember) {
    const res = competitionHandicap(rounds, { asOf: date });
    const h = hmap.get(memberId);
    if (h) { h.competitionHandicap = res.handicap; h.competitionScoresUsed = res.used.map(r => r.adjustedGross); await wixData.update('Handicaps', h, SA); updated++; }
  }
  return { updated };
});

export const suggestEventFlights = webMethod(Permissions.SiteMember, async (eventId, targetSize, orgId = DEFAULT_ORG) => {
  await requireAdmin(orgId);
  const org = await getOrg(orgId);
  const entries = await ALL(wixData.query('Entries').eq('eventId', eventId).eq('status', 'entered'));
  const flights = suggestFlights(entries.map(e => ({ id: e._id, name: e.playerName || e.guestName || '', tournamentHandicap: e.tournamentHandicap })), {
    targetSize: targetSize || (org.settings && org.settings.flightTargetSize) || 12, maxSpread: (org.settings && org.settings.flightMaxSpread) || 4,
  });
  return flights.map(f => ({ number: f.number, low: f.low, high: f.high, spreadOk: f.spreadOk, players: f.players.map(p => ({ entryId: p.id, name: p.name, th: p.tournamentHandicap })) }));
});

/** Flights screen (Kevin, Dec 15 2026): the sign-up count, a suggested flight size, flights that keep teams together and a
 *  starting hole or tee time for each, from the live field. size / time / gap are what the board typed (blank = suggest).
 *  Saved flights come back as they stand (saved), so the screen opens on them; nothing is written here. */
export const eventFlightPlan = webMethod(Permissions.SiteMember, async (eventId, size, time, gap, orgId = DEFAULT_ORG) => {
  await requireAdmin(orgId);
  const org = await getOrg(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  const [entries, rows] = await Promise.all([
    ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist']), _FRESH),
    ALL(wixData.query('Flights').eq('eventId', eventId).ascending('number'), _FRESH),
  ]);
  const teamHcp = hs => { const t = _teamHcp(hs, ev); return t ? t.value : null; };
  const maxSpread = (org.settings && org.settings.flightMaxSpread) || 4;
  const target = size || (org.settings && org.settings.flightTargetSize) || 12;
  const plan = _flPlan(entries, ev, { size: target, time, gap, teamHcp, maxSpread });
  const out = { event: { _id: ev._id, title: ev.title, teamSize: Number(ev.teamSize) || 1, startType: _flShotgun(ev) ? 'shotgun' : 'tee times', startTime: _flClock(_flMin(ev.startTime)) },
    field: plan.field, size: plan.size, start: plan.start, flights: plan.flights.map(_flOut), saved: null };
  if (rows.length) {
    const sv = _flSaved(entries, ev, { teamHcp, maxSpread });
    out.saved = { published: rows.some(r => r.published), flights: sv.flights.map(f => { const r = rows.find(x => x.number === f.number) || {};
      return Object.assign(_flOut(f), { tieRule: r.tieRule || '', pointsPlaces: r.grossPointsPlaces || null }); }), unplaced: sv.unplaced, size: sv.size };
  }
  return out;
});

/** Saves each sign-up's starting hole (shotgun, with the event's start time as its tee time) or tee time, in one call. */
export const saveEventStarts = webMethod(Permissions.SiteMember, async (eventId, rows, orgId = DEFAULT_ORG) => { await _vaBlock();
  await requireAdmin(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  const shotgun = _flShotgun(ev), startText = _flClock(_flMin(ev.startTime));
  let saved = 0;
  for (const r of rows || []) {
    const v = String((r && r.start) || '').trim(); if (!v || !r.entryId) continue;
    const e = await wixData.get('Entries', r.entryId, SA).catch(() => null);
    if (!e || e.eventId !== eventId) continue;
    if (/^\d{1,2}[A-F]?$/i.test(v)) { e.startingHole = v.toUpperCase(); if (shotgun && startText) e.teeTime = startText; }
    else e.teeTime = v;
    await wixData.update('Entries', e, SA); saved++;
  }
  return { saved };
});

/** Save flights (admin may have moved players), then assign entries to flights. */
export const saveFlights = webMethod(Permissions.SiteMember, async (eventId, flights, orgId = DEFAULT_ORG) => { await _vaBlock();
  await requireAdmin(orgId);
  const [old, field] = await Promise.all([ALL(wixData.query('Flights').eq('eventId', eventId), _FRESH), ALL(wixData.query('Entries').eq('eventId', eventId), _FRESH)]);
  const known = new Set(field.map(e => e._id)), places = new Map(), rows = [];
  for (const f of flights) {
    const was = old.find(o => o.number === f.number) || {};
    rows.push({ organizationId: orgId, eventId, number: f.number, low: f.low, high: f.high,
      // Kevin, Dec 31 2026: a flight holds a tie rule or places only when the board gave this flight its own. Blank = the event's set-up, read when
      // the results are worked out, so a later change to the event reaches the results.
      tieRule: f.tieRule || null, grossPointsPlaces: f.grossPointsPlaces || null, netPointsPlaces: f.netPointsPlaces || null, grossMoneyPlaces: f.grossMoneyPlaces || null, netMoneyPlaces: f.netMoneyPlaces || null, published: !!f.published,
      ...(was.prizeGross ? { prizeGross: was.prizeGross } : {}), ...(was.prizeNet ? { prizeNet: was.prizeNet } : {}) }); // a flight's own prize money stays with it
    const ids = (f.players || []).map(p => p.entryId);
    if (ids.some(id => !known.has(id))) throw new _Say('A player in flight ' + f.number + ' is no longer in this event, so nothing changed. Open Flights again, then save.');
    if (ids.length) places.set(f.number, ids);
  }
  // Kevin, Dec 29 2026: the new flights go in first and are checked; flights and every player's flight number change over together.
  try { await _swapFlights(eventId, rows, places); }
  catch (e) { if (e instanceof _Say) throw e; console.error('saveFlights', eventId, String(e && e.message)); throw new _Say(e instanceof _Unsure ? 'The connection dropped while saving. Open Flights again to see which flights are in, then save.' : 'The flights did not save, so nothing changed. The old flights are still there. Tap Save again.'); }
  return { ok: true };
});

/**
 * Compute and publish an event's results from Scores + Entries + Flights.
 * Returns per-flight balance checks. preview=true computes without saving.
 */
export const publishResults = webMethod(Permissions.SiteMember, async (eventId, preview = false, orgId = DEFAULT_ORG) => { if (!preview) await _vaBlock();
  await requireAdmin(orgId);
  if (preview) return _publishResults(eventId, true, orgId);
  // Kevin, Dec 29 2026: members see the old results until every new row is saved, then the new ones, never both and never none.
  // Two people publishing at once: the later one works it out again from what is saved now, so there is one set of results.
  for (let i = 0; i < 4; i++) {
    try { return await _publishResults(eventId, false, orgId); }
    catch (e) { if (e instanceof _Say) throw e; if (e instanceof _Beaten && i < 3) continue; console.error('publishResults', eventId, String(e && e.message)); throw new _Say(e instanceof _Unsure ? 'The connection dropped while saving. Members see one full set of results, but check which one, then tap Publish again.' : 'The results did not save, so nothing changed. Members still see what was posted before. Tap Publish again.'); }
  }
});
async function _publishResults(eventId, preview, orgId) {
  const _now = preview ? SA : _FRESH, start = preview ? null : await _swapStart('Results', eventId);
  const ev = await wixData.get('Events', eventId, SA);
  const org = await getOrg(orgId);
  const [entries, scores, flights, ptables, prizeRows, course] = await Promise.all([
    ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'WD', 'DQ', 'NS', 'late cancel']), _now),
    ALL(wixData.query('Scores').eq('eventId', eventId), _now),
    ALL(wixData.query('Flights').eq('eventId', eventId).ascending('number'), _now),
    ALL(wixData.query('PointsTables').eq('organizationId', orgId)),
    ALL(wixData.query('PrizeTables').eq('organizationId', orgId)),
    ev.courseId ? wixData.get('Courses', ev.courseId, SA) : null,
  ]);
  // Kevin, Dec 31 2026: "per tournament setup and rules should govern". Points, places, ties and prize money are read from the event's own
  // set-up (backend/eventSetup.js); nothing is filled in from a number kept in the code. What is blank is said in the notes.
  const pts = placePoints(ev, ptables), table = pts.places, own = Number(new Date(ev.startDate).getFullYear()) >= 2027;
  const prizeTable = prizeRows.filter(p => p.eventId === eventId || (!own && !p.eventId)); // from 2027 no entry fee = no prize money, never the old club table
  const si = course && course.mensHoleHandicaps && course.mensHoleHandicaps.length === 18 ? course.mensHoleHandicaps : null;
  const statusMap = { entered: 'played', WD: 'WD', DQ: 'DQ', NS: 'NS', 'late cancel': 'LC' };
  const scoreBy = new Map(scores.map(s => [s.teamId || s.entryId || s.memberId, s]));
  // Two-day events (Kevin, Dec 16 2026: "Fix it"): one Scores row a day; the results add every day up (backend/results combineDayScores).
  const nDays = Math.max(scoringDays(ev), ...scores.map(s => Number(s.day) || 1));
  const dayRows = new Map();
  for (const s of scores) { const k = s.teamId || s.entryId || s.memberId; if (!dayRows.has(k)) dayRows.set(k, []); dayRows.get(k).push(s); }
  const missingDays = [];

  const out = [];
  const po = playoffPlacesFor(orgId, ev.startDate, ev.details, org.settings);
  const flightNumbers = flights.length ? flights.map(f => f.number) : [...new Set(entries.map(e => e.flightNumber || 1))];
  /* Nov 24 2026: flights come back from the query in no set order; show and print them as Flight 1, 2, 3 … */
  flightNumbers.sort((a, b) => (Number(a) || 0) - (Number(b) || 0));
  for (const fnum of flightNumbers) {
    const fl = flights.find(f => f.number === fnum) || {};
    const fe = entries.filter(e => (e.flightNumber || 1) === fnum);
    const units = new Map();
    for (const e of fe) {
      const key = e.teamId || e._id;
      if (!units.has(key)) {
        let s = scoreBy.get(key) || scoreBy.get(e._id) || scoreBy.get(e.memberId);
        if (nDays > 1) {
          const seen = new Set(), mine = [];
          for (const k of [key, e._id, e.memberId]) for (const r of (dayRows.get(k) || [])) if (!seen.has(r._id)) { seen.add(r._id); mine.push(r); }
          s = combineDayScores(mine, nDays);
          if (s && s.missing.length && (statusMap[e.status] || 'played') === 'played') missingDays.push({ flight: fnum, name: e.playerName || e.guestName || '', days: s.missing });
        }
        units.set(key, { id: key, name: '', members: [], status: statusMap[e.status] || 'played', gross: s ? s.gross : null, net: s ? s.net : null, handicap: s && s.handicapUsed != null ? s.handicapUsed : e.tournamentHandicap, holes: s ? s.holes : null, netHoles: s && s.netHoles ? s.netHoles : null, perDay: s && s.perDay ? s.perDay.map(x => ({ day: x.day, gross: x.gross, net: x.net })) : null });
      }
      const u = units.get(key);
      u.members.push({ memberId: e.memberId, name: e.playerName || e.guestName, isGuest: !!e.isGuest });
    }
    for (const u of units.values()) {
      u.name = u.members.map(m => String(m.name || '').split(',')[0]).join('/');
      if (u.status === 'played' && (u.gross == null)) u.status = 'NS';
    }
    const unitList = [...units.values()];
    const entrants = unitList.filter(u => ['played', 'WD', 'DQ'].includes(u.status)).length; // prize table by entries (W/D still counts)
    // Kevin, Dec 5 2026: the flight's prize money is its players x the entry fee, half gross and half net, each 65/35.
    const potPlayers = fe.filter(e => ['entered', 'WD', 'DQ', 'NS'].includes(e.status)).length;
    // Kevin, Dec 15 2026 (Santa's Revenge: "go with the results"): a flight row's own prize money (Flights.prizeGross / prizeNet,
    // per team or player, 1st then 2nd) is what was really paid and wins over the worked-out pot.
    const fixedPrize = (Array.isArray(fl.prizeGross) && fl.prizeGross.length) || (Array.isArray(fl.prizeNet) && fl.prizeNet.length) ? { gross: (fl.prizeGross || []).map(Number), net: (fl.prizeNet || []).map(Number) } : null;
    const prize = perPlayerPrize(fixedPrize || prizeFromPot(ev, potPlayers), ev.teamSize) || prizeForFlightSize(prizeTable, entrants); // team prize shared by its players (Dec 6)
    const fr = flightRules(ev, fl, org.settings);
    const res = computeFlightResults(unitList, {
      pointsTable: table, prize, tieRule: fr.tieRule, strokeIndex: si,
      moneyPlayoffPlaces: po.money, pointsPlayoffPlaces: po.points, // P4 item 14: board policy Dec 3 2026 (backend/results playoffPlacesFor)
      participation: ev.participationPoints != null ? ev.participationPoints : 2, countsForPOY: ev.countsForPOY !== false,
      grossPointsPlaces: fr.grossPointsPlaces ?? undefined, netPointsPlaces: fr.netPointsPlaces ?? undefined,
      grossMoneyPlaces: fr.grossMoneyPlaces, netMoneyPlaces: fr.netMoneyPlaces,
      finishPoints: table.some(x => x > 0),
    });
    const notes = (res.notes || []).slice();
    if (ev.countsForPOY !== false && !table.some(x => x > 0)) notes.push('No points are typed for finishing places in this event\u2019s set-up, so players get only the points for playing.');
    if (own && !fixedPrize && !(Number(ev.entryFee) > 0) && (fr.grossMoneyPlaces || fr.netMoneyPlaces)) notes.push('The entry fee is blank in this event\u2019s set-up, so prize money is $0.');
    const paysN = Math.max(prize.gross.length, prize.net.length), wantN = Math.max(fr.grossMoneyPlaces, fr.netMoneyPlaces);
    if (own && paysN && wantN && paysN !== wantN) notes.push(`This event\u2019s set-up pays ${wantN} place${wantN === 1 ? '' : 's'} but its prize split has ${paysN}. Fix the split on the event, then publish.`);
    const miss = missingDays.filter(x => x.flight === fnum);
    if (miss.length) notes.unshift(`Day ${[...new Set(miss.flatMap(x => x.days))].sort().join(' and ')} not in yet for ${miss.map(x => String(x.name).split(',')[0]).join(', ')}. Their total stays blank until every day is entered.`);
    if (nDays > 1) { const pd = new Map(unitList.map(u => [u.id, u.perDay])); for (const r of res.rows) { const d = pd.get(r.unitId); if (d) r.days = d; } }
    out.push({ flight: fnum, size: res.flightSize, places: res.places, balance: res.balance, rows: res.rows, notes, days: nDays });
  }
  if (!preview && missingDays.length) throw new _Say(`Day ${[...new Set(missingDays.flatMap(x => x.days))].sort().join(' and ')} scores are not in yet for ${missingDays.length === 1 ? '1 player or team' : missingDays.length + ' players or teams'}: ${missingDays.slice(0, 8).map(x => String(x.name).split(',')[0]).join(', ')}${missingDays.length > 8 ? ' and more' : ''}. Enter them, or mark W/D on the Field tab, then publish.`);

  if (!preview) {
    if (!out.some(f => (f.rows || []).some(r => r.gross != null && r.gross !== '' && !isNaN(Number(r.gross))))) throw new _Say('No scores are entered for this event yet. Enter the gross scores and Save, then publish.');
    const season = ev.season || new Date(ev.startDate).getFullYear();
    const rows = [];
    for (const f of out) for (const r of f.rows) rows.push({
      organizationId: orgId, eventId, eventName: ev.title, eventDate: ev.startDate, season, flightNumber: f.flight,
      unitId: r.unitId, unitName: r.unitName, memberId: r.memberId, playerName: r.name, isGuest: r.isGuest, status: r.status,
      gross: r.gross, net: r.net, placeKind: r.placeKind, place: r.place, tied: r.tied, placeText: r.placeText, playoff: r.decidedByPlayoff, pointsPlayoff: r.pointsByPlayoff,
      finishPoints: r.finishPoints, participationPoints: r.participationPoints, points: r.points, prize: r.money,
    });
    // New rows first, unseen and counted; then the event names them as the live set in one write; only then the old rows go.
    await _swapRows('Results', eventId, rows, start, { resultsPublishedAt: new Date(), status: 'complete' });
    for (const e of entries.filter(x => x.status === 'NS')) await _logNoShow(ev, e, ev.startDate).catch(() => {});
  }
  return { preview, playoff: po, flights: out.map(f => ({ flight: f.flight, size: f.size, places: f.places, balance: f.balance, notes: f.notes, rows: preview ? f.rows : undefined })) };
}
/** One no-show line per player and event, however often the results are published or the status is saved. */
async function _logNoShow(ev, e, date) {
  const who = e.memberId || e._id;
  if (e.memberId && (await wixData.query('NoShowLog').eq('eventId', ev._id).eq('memberId', who).eq('kind', 'no-show').limit(1).find(_FRESH)).items.length) return;
  await wixData.insert('NoShowLog', { _id: 'ns-' + ev._id + '-' + who, organizationId: ev.organizationId, memberId: e.memberId, eventId: ev._id, date, kind: 'no-show' }, SA);
}

/** Index values import (CSV rows from the Pro Shop): [{ghin, index}] as of the Tuesday before an event. */
export const importIndexes = webMethod(Permissions.SiteMember, async (rows, eventDate, orgId = DEFAULT_ORG) => { await _vaBlock();
  await requireAdmin(orgId);
  const asOf = eventDate ? tuesdayBefore(eventDate) : new Date();
  const members = await ALL(wixData.query('Members').eq('organizationId', orgId));
  const byGhin = new Map(members.map(m => [String(m.ghin || '').replace(/\D/g, ''), m]));
  const hmap = await latestHandicaps(orgId);
  const inserts = [], unmatched = [];
  for (const r of rows) {
    const m = byGhin.get(String(r.ghin || '').replace(/\D/g, ''));
    if (!m) { unmatched.push(r); continue; }
    const prev = hmap.get(m._id);
    inserts.push({ organizationId: orgId, memberId: m._id, index: _hcpNum(r.index), asOf, // S-014: "+1.5" is a plus index (-1.5)
      competitionHandicap: prev ? prev.competitionHandicap : null, adjustment: prev ? prev.adjustment : 0, source: 'pro shop CSV' });
  }
  for (let i = 0; i < inserts.length; i += 900) await wixData.bulkInsert('Handicaps', inserts.slice(i, i + 900), SA);
  return { imported: inserts.length, unmatched };
});

/* ---------- Message the board (from the course, during play) ---------- */
export const chatSend = webMethod(Permissions.SiteMember, async (text, eventId = null, orgId = DEFAULT_ORG) => { await _vaBlock();
  const member = await requireMe(orgId);
  const t = String(text || '').trim().slice(0, 1000);
  if (!t) return { ok: false, message: 'Type a message first.' };
  const name = `${member.nickname || member.firstName} ${member.lastName}`;
  await wixData.insert('BoardChat', { organizationId: orgId, memberId: member._id, memberName: name, eventId, text: t, fromBoard: false, at: new Date(), seenByBoard: false, seenByPlayer: true }, SA);
  // a heads-up text to board members who have a cell on file (once texting is connected); never block the message
  try {
    const board = (await ALL(wixData.query('Members').eq('organizationId', orgId).hasSome('role', ['admin', 'board', 'owner', 'Admin', 'Board'])))
      .filter(b => (b.cell || b.phone) && b._id !== member._id && !(b.preferences && b.preferences.chatTexts === false));
    for (const b of board.slice(0, 8)) await sendText(b.cell || b.phone, `MGA chat \u2014 ${name}: ${t.slice(0, 140)}`);
  } catch (e) { /* texting not connected */ }
  // Sterling queue S-005 (Kevin, Dec 6 2026: "the email should come to me"): each member's Message the board message is
  // also emailed. To the group's boardInbox when one is set on its Organizations row, else (Sterling MGA) to the MGA's own
  // inbox, mgasccinfo@gmail.com (Kevin, Dec 15 2026; was Kevin's own member row). Never blocks or fails the message.
  try {
    const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
    let to = org && org.boardInbox ? String(org.boardInbox).trim() : '';
    if (!to && orgId === 'sterling-mga') to = _sterlingBoardEmail;
    if (to && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      const body = `${name} sent the board a message on the MGA site:\n\n${t}\n\nReply on the board page: https://www.birdieboardsolutions.com/board (Board chat).`;
      await mjSendEmail({ email: to, firstName: 'MGA', lastName: 'board' }, `MGA message from ${name}`, body);
    }
  } catch (e) { /* email not connected: the message is saved either way */ }
  return { ok: true };
});
export const chatMine = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const rows = (await wixData.query('BoardChat').eq('memberId', member._id).descending('at').limit(60).find(SA)).items.reverse();
  const unseen = rows.filter(r => r.fromBoard && !r.seenByPlayer);
  for (const r of unseen) await wixData.update('BoardChat', { ...r, seenByPlayer: true }, SA);
  return rows.map(r => ({ text: r.text, fromBoard: !!r.fromBoard, by: r.fromBoard ? r.by : 'You', at: r.at }));
});
export const chatUnread = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await me(orgId); if (!member) return 0;
  return wixData.query('BoardChat').eq('memberId', member._id).eq('fromBoard', true).ne('seenByPlayer', true).count(SA);
});

/** Seasons that have results (for the year picker): the whole club's, or one player's. */
export const resultSeasons = webMethod(Permissions.SiteMember, async (memberId = null, orgId = DEFAULT_ORG) => {
  const _me = await requireMe(orgId);
  const q = memberId ? wixData.query('Results').eq('memberId', memberId) : wixData.query('Results').eq('organizationId', orgId);
  const rows = await ALL(q);
  const ev = memberId ? [] : await ALL(wixData.query('Events').eq('organizationId', orgId).le('startDate', new Date()));
  // Test seasons (9000+) are listed for board members only (Kevin, Dec 18 2026, Test Masters sweep: the board could not find the
  // test's posted results or points); members never see them.
  const _bd = _isBoardRow(_me);
  const _tev = !memberId && _bd ? await ALL(wixData.query('Events').eq('organizationId', orgId).eq('testEvent', true)) : [];
  const set = new Set(rows.map(r => r.season).concat(ev.map(e => e.season), _tev.map(e => e.season)).filter(Boolean).map(Number).filter(x => !_isTestSeason(x) || _bd));
  if (memberId) {
    const keys = mlKeysFor(await wixData.get('Members', memberId, SA).catch(() => null));
    const [a, b] = await Promise.all([ALL(wixData.query('MoneyList').eq('memberId', memberId)), keys.length ? ALL(wixData.query('MoneyList').eq('organizationId', orgId).hasSome('nameKey', keys)) : []]);
    a.concat(b).filter(r => mlMine(r, memberId, keys)).forEach(r => set.add(Number(r.season)));
  }
  else { const d = await wixData.query('MoneyList').eq('organizationId', orgId).limit(1000).distinct('season', SA).catch(() => null); ((d && d.items) || []).forEach(x => set.add(Number(x))); }
  set.add(new Date().getFullYear());
  return [...set].sort((a, b) => b - a);
});


/* ---------- Join the MGA (public, no login) ----------
   The Members page shows the form at /members?join=1 and the director's / president's
   one-tap review at /members?mr=TOKEN. Wix won't serve web pages from backend links,
   so everything renders inside the Members page embed and calls these methods. */
const MJ_ORG = 'sterling-mga';
const mjTok = () => [1, 2, 3, 4].map(() => Math.random().toString(36).slice(2, 10)).join('');
const mjBase = async (orgId) => { const info = await mjOrgInfo(orgId).catch(() => ({})); return (info.siteUrl || 'https://www.birdieboardsolutions.com/members?club=sterling-mga').replace(/\/members.*$/, ''); };
async function mjOrg(orgId) {
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  const st = (org && org.settings) || {};
  const pres = (await wixData.query('Members').eq('organizationId', orgId).eq('boardTitle', 'President').find(SA)).items[0] || null;
  return { title: (org && org.title) || 'the MGA', director: st.membershipDirector || null, president: pres ? { name: `${pres.firstName} ${pres.lastName}`, firstName: pres.firstName, email: pres.email || '' } : null };
}
async function mjNotify(req, o, stage) {
  const base = await mjBase(req.organizationId);
  const name = `${req.firstName} ${req.lastName}`;
  const who = stage === 'director' ? o.director : o.president;
  const link = `${base}/members?mr=${stage === 'director' ? req.directorToken : req.presidentToken}`;
  let emailed = false;
  if (who && who.email) {
    const ask = stage === 'director' ? `Can you confirm ${name} has a full, 7-day club membership?` : `${name}'s club membership was confirmed by ${o.director ? o.director.name : 'the membership director'}. Please approve or decline adding him to the ${o.title}.`;
    emailed = !!(await mjSendEmail({ email: who.email, firstName: (who.firstName || who.name || '').split(' ')[0] }, `MGA membership request: ${name}`, `${ask}\n\nOne tap, no login:\n${link}`).catch(() => ({ ok: false }))).ok;
  }
  const whoName = who ? who.name : (stage === 'director' ? 'the membership director' : 'the president');
  await wixData.insert('BoardChat', { organizationId: req.organizationId, memberId: 'membership', memberName: 'Membership requests', eventId: null,
    text: `${name}${req.ghin ? ' (GHIN ' + req.ghin + ')' : ''} asked to join. Waiting on ${whoName}${emailed ? ' (emailed)' : ' (not emailed yet; send them this link)'}: ${link}`,
    fromBoard: false, by: 'Join form', at: new Date(), seenByBoard: false, seenByPlayer: true }, SA).catch(() => null);
}
async function mjFind(token) {
  const t = String(token || '');
  if (t.length < 20) return null;
  let r = (await wixData.query('MembershipRequests').eq('directorToken', t).find(SA)).items[0];
  if (r) return { r, role: 'director' };
  r = (await wixData.query('MembershipRequests').eq('presidentToken', t).find(SA)).items[0];
  return r ? { r, role: 'president' } : null;
}
const mjView = (o, r, role, message) => ({
  title: o.title, role, message: message || '',
  directorName: o.director ? o.director.name : 'the membership director',
  presidentName: o.president ? o.president.name : 'the MGA president',
  myTurn: r.status === role,
  status: r.status,
  request: { name: `${r.firstName} ${r.lastName}`, email: r.email, phone: r.phone || '', ghin: r.ghin || '', membershipType: r.membershipType || '', joinedClub: r.joinedClub || '', note: r.note || '' }
});

export const joinInfo = webMethod(Permissions.Anyone, async (orgId) => {
  const o = await mjOrg(orgId || MJ_ORG);
  return { title: o.title, directorName: o.director ? o.director.name : '' };
});

export const joinSubmit = webMethod(Permissions.Anyone, async (f) => {
  f = f || {};
  const orgId = MJ_ORG;
  const o = await mjOrg(orgId);
  const email = String(f.email || '').trim().toLowerCase();
  const ghin = String(f.ghin || '').replace(/\D/g, '').slice(0, 10);
  if (!String(f.firstName || '').trim() || !String(f.lastName || '').trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please fill in your name and a good email address.' };
  if (!f.confirm || !/^Full/.test(f.membershipType || '')) return { ok: false, error: "The MGA is open to full, 7-day club members. If you have that membership, check the box and pick it from the list. If you're not sure, ask the club's membership office." };
  if (ghin) {
    const onRoster = (await wixData.query('Members').eq('organizationId', orgId).eq('ghin', ghin).find(SA)).items[0];
    if (onRoster) return { ok: true, done: `Good news: GHIN ${ghin} is already on the ${o.title} roster. Log in on this page with your last name and GHIN number.` };
  }
  const gate = await joinClubGate(orgId, f, email, o.title);
  if (gate.blocked) return { ok: true, done: gate.message };
  const dupe = (await wixData.query('MembershipRequests').eq('organizationId', orgId).eq('email', email).ne('status', 'declined').find(SA)).items[0];
  if (dupe) return { ok: true, done: `We already have your request from ${new Date(dupe.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}. It's with ${dupe.status === 'president' ? 'the MGA president' : dupe.status === 'approved' ? 'nobody: you were approved' : 'the membership director'} now.` };
  const req = await wixData.insert('MembershipRequests', {
    organizationId: orgId, firstName: String(f.firstName).trim().slice(0, 40), lastName: String(f.lastName).trim().slice(0, 40), email,
    phone: String(f.phone || '').slice(0, 30), ghin, membershipType: String(f.membershipType || '').slice(0, 60), joinedClub: String(f.joinedClub || '').slice(0, 20),
    note: String(f.note || '').slice(0, 1000), status: 'director', directorToken: mjTok(), presidentToken: mjTok(), submittedAt: new Date(), ...gate.fields
  }, SA);
  await mjNotify(req, o, 'director');
  return { ok: true, done: `Request sent. Thanks, ${req.firstName}! The club's membership director will confirm your membership, then the MGA president approves it. You'll get an email when you're in, with how to log in.` };
});

export const membershipReview = webMethod(Permissions.Anyone, async (token) => {
  const x = await mjFind(token);
  if (!x) return { ok: false, error: 'This link is no longer valid. Ask the MGA board for a new one.' };
  if (_jfAsk(x.r)) return Object.assign({ ok: true }, await _jfView(x.r, x.role === 'director' ? 'director' : 'board'));
  return Object.assign({ ok: true }, mjView(await mjOrg(x.r.organizationId), x.r, x.role));
});

export const membershipDecide = webMethod(Permissions.Anyone, async (token, yes, note, change) => { await _vaBlock();
  const x = await mjFind(token);
  if (!x) return { ok: false, error: 'This link is no longer valid. Ask the MGA board for a new one.' };
  if (_jfAsk(x.r)) { // "Not in the MGA? Want to be?" (Kevin, Dec 28 2026): the emailed link's key says who is answering
    const jr = x.role === 'director' ? 'director' : 'board';
    const org = await wixData.get('Organizations', x.r.organizationId, SA).catch(() => null);
    const by = jr === 'director' ? ((((org && org.settings) || {}).membershipDirector || {}).name || 'The club’s membership director') : 'The MGA board (emailed link)';
    const d = await _jfDecide(x.r._id, jr, yes === true, note, by, change === true);
    return d.ok ? Object.assign({ ok: true }, await _jfView(d.r, jr, d.message)) : d;
  }
  const r = x.r, role = x.role;
  note = String(note || '').slice(0, 500);
  const o = await mjOrg(r.organizationId);
  const name = `${r.firstName} ${r.lastName}`;
  if (r.status !== role) return Object.assign({ ok: true }, mjView(o, r, role, 'This request was already decided.'));
  const byName = role === 'director' ? (o.director ? o.director.name : 'The membership director') : (o.president ? o.president.name : 'The president');
  const stamp = { yes: !!yes, note, by: byName, at: new Date() };
  let message, chat;
  if (role === 'director') {
    r.directorDecision = JSON.stringify(stamp);
    if (yes) { r.status = 'president'; message = `Thank you. ${o.president ? o.president.name : 'The MGA president'} has it now.`; }
    else { r.status = 'declined'; r.decidedAt = new Date(); message = 'Thank you. The request is closed.'; chat = `${byName} said ${name} is not a full 7-day member. Request closed.${note ? ' Note: ' + note : ''}`; }
  } else {
    r.presidentDecision = JSON.stringify(stamp);
    r.decidedAt = new Date();
    if (yes) {
      const id = r.ghin ? `m-${r.ghin}` : `m-new-${Date.now().toString(36)}`;
      const exists = await wixData.get('Members', id, SA).catch(() => null);
      const row = Object.assign(exists || { _id: id }, { organizationId: r.organizationId, firstName: r.firstName, lastName: r.lastName, email: r.email, cell: r.phone || (exists && exists.cell) || '', ghin: r.ghin || (exists && exists.ghin) || '', role: (exists && exists.role) || 'member', active: true, approvedForPartnerList: true, activeSeasons: [...new Set([...((exists && exists.activeSeasons) || []), new Date().getFullYear()])], joinedMga: new Date() });
      exists ? await wixData.update('Members', row, SA) : await wixData.insert('Members', row, SA);
      r.status = 'approved'; r.memberId = id;
      message = `${name} is on the roster.`;
      chat = `${byName} approved ${name}. Added to the roster${r.ghin ? '' : ' (no GHIN yet: add it on the Handicaps tab)'}.`;
      const base = await mjBase(r.organizationId);
      await mjSendEmail({ email: r.email, firstName: r.firstName }, `Welcome to the ${o.title}`, `Welcome aboard, ${r.firstName}!\n\nYou're on the ${o.title} roster. Log in on the Members page with your last name and GHIN number to sign up for events and see results:\n${base}/members?club=${r.organizationId || 'sterling-mga'}`).catch(() => null);
    } else { r.status = 'declined'; message = 'Declined. The request is closed.'; chat = `${byName} declined ${name}.${note ? ' Note: ' + note : ''}`; }
  }
  await wixData.update('MembershipRequests', r, SA);
  if (r.status === 'president') await mjNotify(r, o, 'president');
  if (chat) await wixData.insert('BoardChat', { organizationId: r.organizationId, memberId: 'membership', memberName: 'Membership requests', eventId: null, text: chat, fromBoard: false, by: byName, at: new Date(), seenByBoard: false, seenByPlayer: true }, SA).catch(() => null);
  return Object.assign({ ok: true }, mjView(o, r, role, message));
});


/* ---------- Golf pro's pairings approval, shown on the Members page (/members?pr=CODE) ----------
   Wix serves /_functions pages as plain text on this domain, so the pro saw raw code. Same fix as the join form. */
async function proReviewFind(code) {
  code = String(code || '');
  if (!/^[a-z0-9]{16,40}$/.test(code)) return null;
  return wixData.get('ProReviews', code, SA).catch(() => null);
}
function proReviewView(r, ev) {
  const day = ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' }) : '';
  const status = { sent: 'Waiting for your review', approved: 'Approved', changes: 'Changes requested' }[r.status] || r.status;
  return {
    title: ev.title, day, startTime: ev.startTime || '', shotgun: String(ev.startType || '').toLowerCase() === 'shotgun',
    sentBy: r.sentBy || 'the MGA board', status, statusCode: r.status, note: r.note || '', responseNote: r.responseNote || '',
    groups: (r.groups || []).map(g => ({ label: g.start || g.label || '', players: (g.players || []).map(p => ({ name: p.name, flight: p.flight || '', tee: p.tee || '', handicap: p.handicap != null ? hcpTxt(p.handicap) : '' })) }))
  };
}
export const proPairingsReview = webMethod(Permissions.Anyone, async (code) => {
  const r = await proReviewFind(code);
  if (!r) return { ok: false, error: 'This link is no longer valid. Ask the MGA board for a new one.' };
  const ev = await wixData.get('Events', r.eventId, SA);
  return Object.assign({ ok: true }, proReviewView(r, ev));
});
export const proPairingsDecide = webMethod(Permissions.Anyone, async (code, approve, note) => { await _vaBlock();
  const r = await proReviewFind(code);
  if (!r) return { ok: false, error: 'This link is no longer valid. Ask the MGA board for a new one.' };
  const action = approve ? 'approved' : 'changes';
  Object.assign(r, { status: action, responseNote: String(note || '').slice(0, 2000), respondedAt: new Date() });
  await wixData.update('ProReviews', r, SA);
  const ev = await wixData.get('Events', r.eventId, SA);
  // let the board see it in their chat too (same as the old /_functions/pairings page)
  await wixData.insert('BoardChat', { organizationId: r.organizationId, memberId: 'pro-' + r._id, memberName: r.proName || 'Golf pro', eventId: r.eventId,
    text: action === 'approved' ? `Approved the ${ev.title} pairings.${r.responseNote ? ' ' + r.responseNote : ''}` : `Requested changes to the ${ev.title} pairings: ${r.responseNote || '(no note)'}`,
    fromBoard: false, at: new Date(), seenByBoard: false }, SA).catch(() => null);
  return Object.assign({ ok: true, done: action === 'approved' ? 'Thanks — the board has your approval.' : 'Thanks — the board will make the changes and send you the pairings again.' }, proReviewView(r, ev));
});


/* ---------- MGA money list history (official CSV, 2009 to now) ----------
   The board's money list CSV is staged in PrizeImport as one batch per season ("(money list batch)") and loaded
   into MoneyList here, a few seasons per call, matching each name to the roster where it can. */
const ML_FIRST = { 'jimmy dollar': 'james', jimmy: 'james', jim: 'james', chapie: 'greg', ddub: 'david', 'd-dub': 'david', hefty: 'mike', michael: 'mike',
  joie: 'joe', joseph: 'joe', kurtis: 'kurt', 'oc mechanic': 'octavio', 'bogey bob': 'bob', robert: 'bob', jeffrey: 'jeff', mak: 'mukul', ramonito: 'ramon',
  william: 'bill', billy: 'bill', richard: 'dick', 'mr. mule': 'mule', crafty: 'dave', 'papa k': 'tom', 'papa joe': 'joe' };
function mlFirst(f) { const s = String(f || '').toLowerCase().replace(/["'.]/g, '').trim(); if (ML_FIRST[s]) return ML_FIRST[s]; const w = s.split(/\s+/)[0] || ''; return ML_FIRST[w] || w; }
function mlKey(last, first) { return String(last || '').toLowerCase().replace(/[^a-z]/g, '') + '|' + mlFirst(first); }
/* Kevin, Dec 29 2026 (past results for everyone who has played): a roster last name can carry an ending ("Welch, JR", "Demko, II",
   "Kennedy, Lord"); the money list never does. The last name without the ending comes first, the name as typed is kept as well. */
function mlLast(l) { return String(l || '').split(',')[0].trim().replace(/\s+(jr|sr|ii|iii|iv)\.?$/i, ''); }
function mlKeysFor(m) { if (!m) return []; const k = []; for (const f of [m.firstName, m.nickname]) if (f) k.push(mlKey(mlLast(m.lastName), f), mlKey(m.lastName, f)); return [...new Set(k)]; }
/** A money list row is this player's when it carries his id, or carries nobody's and has his name (never when it is another current member's). */
function mlMine(r, mid, keys) { return (!!mid && r.memberId === mid) || ((!r.memberId || String(r.memberId).startsWith('x-')) && keys.includes(r.nameKey)); }
const mlTitle = (s) => (s === s.toUpperCase() || s === s.toLowerCase()) ? s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()) : s;
async function ensureMoneyList() {
  const pend = await wixData.query('PrizeImport').eq('name', '(money list batch)').eq('status', 'pending').limit(3).find(SA);
  if (!pend.items.length) return 0;
  const members = await ALL(wixData.query('Members').eq('organizationId', DEFAULT_ORG));
  const byKey = new Map();
  members.sort((a, b) => (a.active === false) - (b.active === false)); // a player's switched-on row wins over an old switched-off one
  members.forEach(m => mlKeysFor(m).forEach(k => { if (!byKey.has(k)) byKey.set(k, m._id); }));
  for (const b of pend.items) {
    const season = Number(String(b.eventId).replace('money-list-', ''));
    const old = await ALL(wixData.query('MoneyList').eq('organizationId', DEFAULT_ORG).eq('season', season));
    if (old.length) await wixData.bulkRemove('MoneyList', old.map(o => o._id), SA);
    const items = (b.rows || []).map(([rank, tied, raw, events, prize, points]) => {
      let nm = String(raw || ''); try { nm = decodeURIComponent(nm); } catch (e) { /* keep raw */ }
      const [last, first = ''] = nm.split(',').map(x => x.trim());
      const key = mlKey(last, first);
      return { organizationId: DEFAULT_ORG, season, rank: Number(rank), tied: !!tied, playerName: mlTitle((first + ' ' + last).trim()), nameKey: key, memberId: byKey.get(key) || null,
        events: Number(events) || 0, prize: Number(prize) || 0, points: Number(points) || 0, source: 'money list CSV' };
    });
    for (let i = 0; i < items.length; i += 500) await wixData.bulkInsert('MoneyList', items.slice(i, i + 500), SA);
    await wixData.update('PrizeImport', { ...b, status: 'applied', note: JSON.stringify({ rows: items.length, matchedToRoster: items.filter(x => x.memberId).length, appliedAt: new Date() }) }, SA);
  }
  return pend.items.length;
}
const mlRowOut = (r) => ({ season: r.season, rank: (r.tied ? 'T' : '') + r.rank, rankNum: r.rank, events: r.events, money: r.prize, points: r.points, name: r.playerName });
function mlTotals(rows) { return { seasons: rows.length, events: rows.reduce((a, r) => a + (r.events || 0), 0), money: Math.round(rows.reduce((a, r) => a + (r.prize || 0), 0) * 100) / 100,
  bestFinish: rows.length ? Math.min(...rows.map(r => r.rank)) : null, wins: rows.filter(r => r.rank === 1).length, top10: rows.filter(r => r.rank <= 10).length }; }

/* A player's own year-by-year money list history. Board members can pass a memberId or a "key:" from moneyListPlayers to see anyone's. */
export const moneyListHistory = webMethod(Permissions.SiteMember, async (who = null, orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  await ensureMoneyList().catch(() => 0);
  const admin = isAdmin(member);
  let rows = []; let name = fullName(member);
  if (!who || !admin || who === member._id) {
    const keys = mlKeysFor(member);
    const [a, b] = await Promise.all([ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('memberId', member._id)), ALL(wixData.query('MoneyList').eq('organizationId', orgId).hasSome('nameKey', keys))]);
    const seen = new Set(); rows = a.concat(b).filter(r => mlMine(r, member._id, keys) && !seen.has(r._id) && seen.add(r._id));
  } else if (String(who).startsWith('key:')) {
    rows = await ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('nameKey', String(who).slice(4)));
    name = rows.length ? rows.slice().sort((x, y) => y.season - x.season)[0].playerName : '';
  } else {
    const m = await wixData.get('Members', who, SA).catch(() => null);
    const keys = mlKeysFor(m);
    const [a, b] = await Promise.all([ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('memberId', who)), keys.length ? ALL(wixData.query('MoneyList').eq('organizationId', orgId).hasSome('nameKey', keys)) : []]);
    const seen = new Set(); rows = a.concat(b).filter(r => mlMine(r, who, keys) && !seen.has(r._id) && seen.add(r._id)); name = m ? fullName(m) : (rows.length ? rows[0].playerName : '');
  }
  rows.sort((x, y) => y.season - x.season);
  return { name, admin, mine: !who || who === member._id, totals: mlTotals(rows), seasons: rows.map(mlRowOut) };
});

/* Board only: every player who has ever been on the money list, searchable, with career totals. */
export const moneyListPlayers = webMethod(Permissions.SiteMember, async (search = '', orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  if (!isAdmin(member)) throw new Error('Board members only.');
  await ensureMoneyList().catch(() => 0);
  const all = await ALL(wixData.query('MoneyList').eq('organizationId', orgId));
  const by = new Map();
  for (const r of all) { const bk = String(r.memberId || '').startsWith('past-') ? r.memberId : r.nameKey; const g = by.get(bk) || { key: r.nameKey, name: r.playerName, memberId: r.memberId || null, rows: [], last: 0 }; g.rows.push(r); if (r.season > g.last) { g.last = r.season; g.name = r.playerName; } if (r.memberId) g.memberId = r.memberId; by.set(bk, g); }
  const q = String(search || '').toLowerCase().trim();
  return [...by.values()].filter(g => !q || g.name.toLowerCase().includes(q)).map(g => ({ who: g.memberId || ('key:' + g.key), name: g.name, lastSeason: g.last, ...mlTotals(g.rows) }))
    .sort((a, b) => b.money - a.money).slice(0, 400);
});

// ---- Board election (member side) ----
export const electionInfo = webMethod(Permissions.SiteMember, async () => electionForMember(await requireMe()));
export const electionNominateMembers = webMethod(Permissions.SiteMember, async (ids) => { await _vaBlock(); return electionNominate(await requireMe(), ids); });
export const electionRespondNomination = webMethod(Permissions.SiteMember, async (accept) => { await _vaBlock(); return electionRespond(await requireMe(), accept); });
export const electionCastVote = webMethod(Permissions.SiteMember, async (ids) => { await _vaBlock(); return electionVote(await requireMe(), ids); });


// ---------- My tee time: once sign-up closes, a member sees where and when he plays (his group + full pairings & flights) ----------
function _bbsNameKey(s) {
  s = String(s || '').trim();
  if (s.indexOf(',') > 0) { const [last, first] = s.split(','); s = (first || '').trim() + ' ' + (last || '').trim(); }
  return s.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
}
function _bbsVenue(ev) {
  const cn = String(ev.courseName || '');
  return (!cn || /sterling/i.test(cn)) ? 'Sterling Country Club' : cn;
}
export const myTeeTimes = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const now = new Date();
  const soon = new Date(now.getTime() + 10 * 86400000);
  const yesterday = new Date(now.getTime() - 36 * 3600000);
  const evs = (await wixData.query('Events').eq('organizationId', member.organizationId || orgId)
    .ge('startDate', yesterday).le('startDate', soon).ne('status', 'draft').find(SA)).items
    .concat(_isBoardRow(member) ? (await wixData.query('Events').eq('organizationId', member.organizationId || orgId).eq('testEvent', true).find(SA)).items.filter(e => new Date(e.startDate) > soon || new Date(e.startDate) < yesterday) : [])
    .filter(ev => ev.status !== 'complete' && ev.status !== 'cancelled' && (_isBoardTest(ev) || !ev.deadline || new Date(ev.deadline) < now) && (!_isTestEv(ev) || _isBoardRow(member))); // board test: tee times now, before its date and deadline
  const out = [];
  for (const ev of evs) {
    const mine = (await wixData.query('Entries').eq('eventId', ev._id).eq('memberId', member._id).eq('status', 'entered').find(SA)).items[0];
    if (!mine) continue;
    let ctx;
    try { ctx = await _bbsPairCtx(ev); } catch (e) { continue; }
    const cards = (ctx && ctx.cards) || [];
    if (!cards.length) continue;
    // Kevin, Dec 18 2026: a board test shows its tee times before its deadline, but only once pairings are made (a starting
    // hole or tee time on the entries). Before that the groups are the site's draft by handicap, not James's pairings.
    if (_isBoardTest(ev) && !cards.some(c => c.startHole || c.teeTime)) continue;
    const myKey = _bbsNameKey(mine.playerName || ((member.firstName || '') + ' ' + (member.lastName || '')));
    const isMe = p => (p.entryId && p.entryId === mine._id) || (p.memberId && p.memberId === member._id) || _bbsNameKey(p.name) === myKey;
    const teeLbl = l => { const c = String(l == null ? '' : l).replace(/^(starting\s+)?(tee|hole)\s*#?/i, '').trim(); return /^\d+[A-Za-z]?$/.test(c) ? '#' + c : String(l || ''); };
    // Dec 18 2026 (Test Masters sweep): the event's own start time reads "9:00 AM", not "0900", on the member's tee time card.
    const evStart = (() => { try { return _flClock(_flMin(ev.startTime)) || ev.startTime || ''; } catch (e) { return ev.startTime || ''; } })();
    const timeOf = s => (/\d{1,2}:\d{2}/.test(String(s || '')) ? String(s).match(/\d{1,2}:\d{2}\s*(am|pm)?/i)[0] : evStart);
    // Kevin, Nov 23 2026: each pairing carries the scorecard group key (the same key captureInfo uses), so a pairing's QR code opens that group on /scorecards.
    const keyBy = {};
    // Open events (Dec 3 2026): a guest signed up from the Sterling club list or from another club shows where he is from after his name.
    const fromBy = {}, fromByName = {};
    try { (await ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'WD', 'NS']))).forEach(en => { keyBy[en._id] = _grpKey(en); if (en.isGuest && en.guestFrom) { fromBy[en._id] = String(en.guestFrom); if (en.guestName) fromByName[_bbsNameKey(String(en.guestName))] = String(en.guestFrom); } }); } catch (e) { /* fall back to the pairing label */ }
    const fromOf = p => { const f = (p.entryId && fromBy[p.entryId]) || (p.memberId ? '' : fromByName[_bbsNameKey(String(p.name || ''))]) || ''; return f ? ' \u00b7 ' + (f === 'another club' ? 'guest' : f) : ''; };
    const grpKeyOf = c => { const q = (c.players || []).find(p => p.entryId && keyBy[p.entryId]); return q ? keyBy[q.entryId] : teeLbl(c.label); };
    const groups = cards.map(c => ({
      label: teeLbl(c.label), start: timeOf(c.start), key: grpKeyOf(c),
      players: (c.players || []).map(p => ({ name: String(p.name || '') + fromOf(p), handicap: p.handicap, flight: p.flight || null, tee: p.tee || null, me: isMe(p) }))
    }));
    groups.sort((a, b) => { const x = String(a.label).match(/(\d+)([A-Za-z]?)/), y = String(b.label).match(/(\d+)([A-Za-z]?)/); return (x && y) ? (Number(x[1]) - Number(y[1]) || x[2].localeCompare(y[2])) : 0; });
    const myGroup = groups.find(g => g.players.some(p => p.me)) || null;
    const meP = myGroup ? myGroup.players.find(p => p.me) : null;
    const flights = {};
    groups.forEach(g => g.players.forEach(p => { if (p.flight) (flights[p.flight] = flights[p.flight] || []).push({ name: p.name, handicap: p.handicap, me: p.me }); }));
    // Team handicap (Kevin, Dec 7 2026, 2b): on a team event, his team's number and working, and every team's for the pairings page.
    let teams = null, myTeam = null;
    if (_showsTeamHcp(ev)) {
      const ents = await ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'WD']));
      const by = new Map(); for (const en of ents) if (en.teamId) { if (!by.has(en.teamId)) by.set(en.teamId, []); by.get(en.teamId).push(en); }
      teams = [...by.entries()].map(([tid, list]) => { const th = _teamHcp(_teamHcps(list), ev); return { teamId: tid, names: list.map(x => x.playerName || x.guestName || ''), value: th.value, text: th.text, mine: tid === mine.teamId }; })
        .sort((a, b) => String(a.names[0] || '').localeCompare(String(b.names[0] || '')));
      myTeam = teams.find(t => t.mine) || null;
    }
    out.push({
      eventId: ev._id, title: ev.title, startDate: ev.startDate, startTime: evStart, startType: ev.startType || '',
      venue: _bbsVenue(ev),
      mine: myGroup ? { tee: myGroup.label, start: myGroup.start, flight: meP && meP.flight, teeBox: (meP && meP.tee) || mine.teeChoice || null, handicap: meP ? meP.handicap : mine.tournamentHandicap, group: myGroup.players, teamHcp: myTeam ? { value: myTeam.value, text: myTeam.text } : null } : null,
      groups, flights, teams
    });
  }
  return { ok: true, events: out };
});


// ---------- One login: what the MGA home page links to (Event Center for everyone, Admin for board members) ----------
export const myLinks = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  return { ok: true, board: ['admin', 'board', 'owner'].includes(String(member.role || '').toLowerCase()) };
});


/** Tell Kevin (site-wide button): a signed token saying who this signed-in person is, so notes land under their name on any page. */
export const tellToken = webMethod(Permissions.SiteMember, async () => {
  const m = await currentMember.getMember({ fieldsets: ['FULL'] });
  if (!m) return null;
  const email = String(m.loginEmail || '').toLowerCase();
  let row = null;
  try {
    row = (await wixData.query('Members').eq('wixMemberId', m._id).limit(1).find(SA)).items[0] || null;
    if (!row && email) row = (await wixData.query('Members').eq('email', email).limit(1).find(SA)).items[0] || null;
  } catch (e) {}
  const cd = m.contactDetails || {};
  const name = row ? `${row.nickname || row.firstName || ''} ${row.lastName || ''}`.trim() : ([cd.firstName, cd.lastName].filter(Boolean).join(' ') || (m.profile && m.profile.nickname) || email);
  return _tellSign({ w: m._id, r: row ? row._id : null, o: row ? row.organizationId : null, n: name, e: email, b: row ? (row.boardTitle || '') : '' });
});


// ================= Scorecard capture + live leaderboard (event day) =================
// Who can capture: board admins, or anyone listed on the event's captureMembers (Members _id).
/** Event logo (Kevin's design rule: a logo per event): the event's own logo, else its organization's logo, so MGA events default to the club logo.
 */
async function _evLogoUrl(ev) {
  const own = String((ev && (ev.logoUrl || ev.logo)) || '').trim();
  if (/^https:\/\//i.test(own)) return own;
  const org = ev && ev.organizationId ? await wixData.get('Organizations', ev.organizationId, SA).catch(() => null) : null;
  const u = String((org && org.logoUrl) || '').trim();
  return /^https:\/\//i.test(u) ? u : null;
}
/* Event logo on the members page (Kevin's design rule: the event logo shows on the event header, sign-up page and
   result printouts; MGA events default to the club logo). This returns the event's OWN logo address, or null. The
   members page already holds the club logo and uses it when this is null. */
function _evOwnLogo(ev) {
  const u = String((ev && (ev.logoUrl || ev.logo)) || '').trim();
  return /^https:\/\//i.test(u) ? u : null;
}
// Nov 25: group events keep the course picker's id ("courses:<id>" for a Courses row, otherwise a BBCourses id), so the scorecard
// screens asked Courses for an id that is not there and fell back to par 4 on every hole. This reads the Courses row either way.
async function _capCourse(ev) { const id = String((ev && ev.courseId) || (ev && ev.organizationId === DEFAULT_ORG ? 'sterling' : '')); if (!id) return null; return wixData.get('Courses', id.startsWith('courses:') ? id.slice(8) : id, SA).catch(() => null); }
async function _captureGate(eventId) {
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev) throw new Error('Event not found.');
  if (ev.organizationId !== DEFAULT_ORG) {
    // Group events (Ryder Cup, Willett, trips): the BBS owner or a group admin, signed in with their club login.
    const meG = await requireMe(DEFAULT_ORG).catch(() => null);
    const org = await wixData.get('Organizations', ev.organizationId, SA).catch(() => null);
    const em = String((meG && meG.email) || '').toLowerCase();
    const admins = ((org && org.settings) || {}).adminList || [];
    const okG = meG && (_OWN_ROWS.has(meG) || admins.some(a => String(a.email || '').toLowerCase() === em) || runsByRecord(org, [meG]) || (Array.isArray(ev.captureMembers) && ev.captureMembers.includes(meG._id)));
    let okEntrant = false;
    if (!okG && meG) { const mine = await wixData.query('Entries').eq('eventId', ev._id).eq('memberId', meG._id).limit(1).find(SA).catch(() => null); okEntrant = !!(mine && mine.items.length); }
    if (!okG && !okEntrant) throw new Error('Scorecard capture is turned on only for the event scorers.');
    return { ev, meRow: meG };
  }
  const meRow = await requireMe(ev.organizationId);
  const list = Array.isArray(ev.captureMembers) ? ev.captureMembers : [];
  if (!list.includes(meRow._id) && !isAdmin(meRow)) {
    const mine = await wixData.query('Entries').eq('eventId', ev._id).eq('memberId', meRow._id).limit(1).find(SA).catch(() => null);
    if (!mine || !mine.items.length) throw new Error('Scorecard capture is for players in this event.');
  }
  return { ev, meRow };
}
function _grpKey(e) { const h = String(e.startingHole || '').trim(); return h ? '#' + h.replace(/^#/, '') : (e.teeTime ? 'Tee ' + e.teeTime : 'Group'); }
function _grpSort(a, b) { const pa = String(a).match(/(\d+)\s*([A-Z]?)/i) || [], pb = String(b).match(/(\d+)\s*([A-Z]?)/i) || []; return (Number(pa[1] || 999) - Number(pb[1] || 999)) || String(pa[2] || '').localeCompare(String(pb[2] || '')); }
/** One player's or team's Scores rows, a row for each day of the event that has one (Kevin, Dec 16 2026: two-day events). */
async function _dayScoreRows(ev, key) {
  const out = [];
  for (let d = 1; d <= scoringDays(ev); d++) { const s = await wixData.get('Scores', ev._id + '-d' + d + '-' + key, SA).catch(() => null); if (s) out.push(s); }
  return out;
}
function _holes(arr) { return Array.from({ length: 18 }, (_, i) => { const x = (arr || [])[i]; return (x === '' || x === null || x === undefined || isNaN(Number(x)) || Number(x) <= 0) ? null : Number(x); }); }

export const captureAccess = webMethod(Permissions.SiteMember, async (eventId) => {
  try { await _captureGate(eventId); return { ok: true }; } catch (e) { return { ok: false }; }
});

/** Is this signed-in person an admin for this event? MGA board/admin/owner, the BBS owner, or a group admin on the event's organization. */
async function _isEventAdmin(ev, meRow) {
  if (!meRow) return false;
  const em = String(meRow.email || '').toLowerCase();
  if (_OWN_ROWS.has(meRow)) return true;
  if (isAdmin(meRow)) return true;
  const org = await wixData.get('Organizations', ev.organizationId, SA).catch(() => null);
  const admins = ((org && org.settings) || {}).adminList || [];
  return (!!em && admins.some(a => String(a.email || '').toLowerCase() === em)) || runsByRecord(org, [meRow]);
}

/** Admins only: change one player's tournament handicap for an event (e.g. playing from a different tee). Re-figures his posted net. */
export const setEntryHandicap = webMethod(Permissions.SiteMember, async (eventId, entryId, hcp, note) => { await _vaBlock();
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev) throw new Error('Event not found.');
  const meRow = (await me(DEFAULT_ORG).catch(() => null)) || (ev.organizationId !== DEFAULT_ORG ? await me(ev.organizationId).catch(() => null) : null);
  if (!(await _isEventAdmin(ev, meRow))) throw new Error('Only admins can change a handicap.');
  if (_OWN_ROWS.has(meRow)) await ownerAudit('Changed a handicap', ev.organizationId, (ev.title || ev._id) + ' · entry ' + entryId + ' → ' + hcp, '');
  const h = _hcpNum(hcp); // Kevin, Dec 21 2026: "+2" typed on the scorecards is a plus 2 (-2), not 2
  if (h === null || !isFinite(h) || Math.abs(h) > 54) throw new Error('Enter a handicap like 17, or +3 for a plus 3.');
  const hv = _round2(h); // two decimals (Kevin, Dec 13 2026; was one)
  const e = await wixData.get('Entries', String(entryId || ''), SA).catch(() => null);
  if (!e || e.eventId !== ev._id) throw new Error('That player is not in this event.');
  // Scramble (Kevin, Dec 13 2026): the card screens show one row a team, so the handicap typed there is the TEAM's. It is kept on
  // every teammate's row as teamHcpSet (backend/teamHandicap.js teamHcps) and no player's own handicap is touched.
  if (teamScoreFormat(ev) && e.teamId) {
    const mates = await ALL(wixData.query('Entries').eq('eventId', ev._id).eq('teamId', e.teamId));
    const by = fullName(meRow), at = new Date();
    for (const m of mates) { m.teamHcpSet = hv; m.teamHcpSetBy = by + (note ? ' - ' + String(note).slice(0, 80) : ''); m.teamHcpSetAt = at; await wixData.update('Entries', m, SA); }
    let tnet = null;
    for (const s of await _dayScoreRows(ev, e.teamId)) // every day of a two-day event (Kevin, Dec 16 2026)
      if (s.gross != null) { const th = await teamHcpRow(ev, e); s.handicapUsed = th.value; s.teamHandicap = teamHcpSaved(th); s.net = _teamNet(s.gross, th); tnet = tnet == null ? s.net : _round2(tnet + s.net); await wixData.update('Scores', s, SA); }
    return { ok: true, entryId: e._id, was: null, hcp: hv, net: tnet, team: true };
  }
  const was = e.tournamentHandicap;
  e.tournamentHandicap = hv;
  e.handicapSource = 'Set by admin ' + fullName(meRow) + (note ? ' - ' + String(note).slice(0, 80) : '') + ' (was ' + (was == null ? 'blank' : was) + ')';
  e.handicapLocked = true;
  e.handicapLockedAt = new Date();
  await wixData.update('Entries', e, SA);
  let net = null;
  if (!e.teamId) {
    for (const s of await _dayScoreRows(ev, e._id))
      if (s.gross != null) { s.handicapUsed = _hcpPlay(hv, ev); s.net = _round2(s.gross - s.handicapUsed); net = net == null ? s.net : _round2(net + s.net); await wixData.update('Scores', s, SA); }
  }
  else if (_ownHcps(ev)) { // own-ball pairs: his new handicap changes his net on each hole, so the team's net is worked out again from the cards
    for (let d = 1; d <= scoringDays(ev); d++) { const s = await saveOwnBallTeam(ev, e, d, fullName(meRow) + ' (handicap change)'); if (s && s.net != null) net = net == null ? s.net : _round2(net + s.net); }
  }
  else if (_isTeamEv(ev)) { // team event: the team's handicap moves with his (Kevin, Dec 7 2026)
    for (const s of await _dayScoreRows(ev, e.teamId))
      if (s.gross != null) { const th = await teamHcpRow(ev, e); s.handicapUsed = th.value; s.teamHandicap = teamHcpSaved(th); s.net = _teamNet(s.gross, th); net = net == null ? s.net : _round2(net + s.net); await wixData.update('Scores', s, SA); }
  }
  return { ok: true, entryId: e._id, was, hcp: hv, net };
});

// Kevin, Nov 24 2026: scorecards follow the Make groups pairings. When a group admin has LOCKED the groups for a day (gameSettings.pairings, saved by groupSavePairings in board.web.js),
// the scorecard groups are those foursomes: "Group 1", "Group 2", ... with the group's tee time. Additive: an event with no locked Make groups day is grouped exactly as before.
function _capLc(s) { return String(s == null ? '' : s).toLowerCase().trim(); }
function _capMgGroups(ev) {
  const days = ((ev.gameSettings || {}).pairings || {}).days || {};
  const keys = Object.keys(days).filter(k => days[k] && days[k].locked && Array.isArray(days[k].groups) && days[k].groups.length).sort((x, y) => Number(String(x).slice(1)) - Number(String(y).slice(1)));
  if (!keys.length) return null;
  let pick = keys[0]; // an event of several days: today's day when it is locked, otherwise the first locked day
  const start = ev.startDate ? new Date(ev.startDate).getTime() : NaN;
  if (!isNaN(start)) { const n = Math.floor((Date.now() - start) / 864e5) + 1; if (keys.includes('d' + n)) pick = 'd' + n; }
  const by = new Map();
  days[pick].groups.forEach((g, i) => ((g || {}).players || []).forEach(nm => by.set(_capLc(nm), { n: i + 1, time: String((g || {}).time || '') })));
  return { day: pick, by };
}

/** Two-day events (Kevin, Dec 16 2026: "Fix it"): which day a scorecard is for. A day the screen sends, else the event's day
 *  today in Central time (the day before the event counts as day 1, the days after as the last day). One-day events are day 1. */
function _capDay(ev, day) {
  const n = scoringDays(ev);
  if (n <= 1) return 1;
  if (Number(day) >= 1) return Math.min(n, Math.round(Number(day)));
  const ymd = d => { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d); const g = t => Number(p.find(x => x.type === t).value); return Date.UTC(g('year'), g('month') - 1, g('day')); };
  if (!ev.startDate) return 1;
  const k = Math.round((ymd(new Date()) - ymd(new Date(ev.startDate))) / 864e5) + 1;
  return Math.max(1, Math.min(n, k));
}
/** A player's 18 holes on one day: day 1 is Entries.holeScores, later days Entries.holeRounds.dN (as hole by hole keeps them). */
function _capHoles(e, day) { return day === 1 ? _holes(e.holeScores) : _holes(((e.holeRounds || {})['d' + day] || {}).holes); }
export const captureInfo = webMethod(Permissions.SiteMember, async (eventId, day) => {
  const { ev, meRow } = await _captureGate(eventId);
  const cday = _capDay(ev, day);
  const isEvAdmin = await _isEventAdmin(ev, meRow).catch(() => false);
  const [entries, photos, course] = await Promise.all([
    ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'WD', 'NS'])),
    ALL(wixData.query('ScorecardPhotos').eq('eventId', ev._id)),
    _capCourse(ev),
  ]);
  const groups = new Map();
  for (const e of entries) {
    const k = _grpKey(e);
    if (!groups.has(k)) groups.set(k, { key: k, time: e.teeTime || ev.startTime || '', players: [] });
    groups.get(k).players.push({ entryId: e._id, status: e.status || 'entered', name: e.playerName || e.guestName || '', hcp: e.tournamentHandicap, tee: e.teeChoice || '', flight: e.flightNumber || null, holes: _capHoles(e, cday), guest: !!e.isGuest, guestGross: !!e.guestNoHandicap });
  }
  const mgSet = _capMgGroups(ev);
  if (mgSet) {
    const all = [...groups.values()].flatMap(g => g.players.map(p => ({ p, was: g })));
    groups.clear();
    for (const { p, was } of all) {
      const hit = mgSet.by.get(_capLc(p.name));
      const k = hit ? 'Group ' + hit.n : (was.key === 'Group' ? 'Not in a group yet' : was.key);
      if (!groups.has(k)) groups.set(k, { key: k, time: hit ? (hit.time || was.time) : was.time, players: [] });
      groups.get(k).players.push(p);
    }
  }
  // Kevin, Dec 13 2026: a scramble has one score a team, so its card screens get one row a team (backend/teamScore.js).
  const teamScore = teamScoreFormat(ev);
  if (teamScore) {
    const units = teamUnits(entries), thc = new Map();
    if (_isTeamEv(ev)) for (const [capId, t] of units.teams) { try { thc.set(capId, _teamHcp(_teamHcps(t.members.filter(m => m.status === 'entered' || m.status === 'WD')), ev).value); } catch (e) {} }
    for (const g of groups.values()) g.players = collapseToTeams(g.players, units, thc, (arr, ent) => (ent ? _capHoles(ent, cday) : _holes(arr)));
  }
  const list = [...groups.values()].sort((a, b) => _grpSort(a.key, b.key));
  list.forEach(g => { g.players.sort((a, b) => String(a.name).localeCompare(String(b.name))); g.posted = g.players.every(p => p.status === 'WD' || p.status === 'NS' || p.holes.every(h => h != null)); });
  const ph = photos.map(p => ({ id: p._id, group: p.group || '', players: p.players || [], status: p.status || 'new', read: p.read || null, at: p._createdDate, by: p.uploadedBy || '' }));
  const fmt = _fmBoard(ev, [], entries.some(e => _sharedSide(e, 1)));
  return { isAdmin: isEvAdmin, scoring: _scView(_scState(ev, cday)), event: { id: ev._id, title: ev.title, startDate: ev.startDate, day: cday, days: scoringDays(ev), format: ev.format, teamScore, logoUrl: await _evLogoUrl(ev) }, ...(fmt ? { fmtNote: fmt } : {}), pars: (course && course.holePars) || null, si: (course && Array.isArray(course.mensHoleHandicaps) && course.mensHoleHandicaps.length === 18) ? course.mensHoleHandicaps : null, groups: list, photos: ph };
});

/** SA-18 (APPROVED BY KEVIN Dec 21 2026): "Change scoring time" / "Open scoring now" for the event's admins on /scorecards.
 *  change: undefined (just read), { open: true }, { time: '8:00 AM' } or { reset: true }; day: the event's day (two-day events).
 *  Saves Events.scoringTime with who changed it and when. Returns the scoring state for that day. */
export const captureScoringTime = webMethod(Permissions.SiteMember, async (eventId, day, change) => { await _vaBlock();
  const { ev, meRow } = await _captureGate(eventId);
  const cday = _capDay(ev, day);
  if (change) {
    if (!(await _isEventAdmin(ev, meRow).catch(() => false))) throw new Error('Only the board and the event\'s admins can change the scoring time.');
    const fresh = await wixData.get('Events', ev._id, SA);
    fresh.scoringTime = _scChange(fresh, cday, change, fullName(meRow));
    await wixData.update('Events', fresh, SA);
    return { day: cday, isAdmin: true, scoring: _scView(_scState(fresh, cday)) };
  }
  return { day: cday, isAdmin: await _isEventAdmin(ev, meRow).catch(() => false), scoring: _scView(_scState(ev, cday)) };
});

export const captureUpload = webMethod(Permissions.SiteMember, async (eventId, group, mime, base64, entryIds) => { await _vaBlock();
  const { ev, meRow } = await _captureGate(eventId);
  _scAssert(ev, _capDay(ev)); // SA-18: no card photos before scoring opens
  if (_OWN_ROWS.has(meRow) && ev.organizationId !== DEFAULT_ORG) await ownerAudit('Uploaded a scorecard', ev.organizationId, ev.title || ev._id, '');
  if (!/^image\/(png|jpe?g|webp|heic|heif)$/i.test(String(mime || ''))) throw new Error('Take or pick a photo (JPG or PNG).');
  const buf = Buffer.from(String(base64 || ''), 'base64');
  if (!buf.length || buf.length > 8e6) throw new Error('That photo is empty or too big.');
  const ext = /png/i.test(mime) ? 'png' : 'jpg';
  const fname = (String(ev._id) + '-' + String(group || 'card').replace(/[^\w]+/g, '') + '-' + Date.now() + '.' + ext).slice(0, 120);
  const up = await _bbsMedia.upload('/Scorecards', buf, fname, { mediaOptions: { mimeType: mime, mediaType: 'image' }, metadataOptions: { isPrivate: true, isVisitorUpload: false } });
  const row = await wixData.insert('ScorecardPhotos', { eventId: ev._id, organizationId: ev.organizationId, group: String(group || ''), players: Array.isArray(entryIds) ? entryIds.map(String).slice(0, 60) : [], namesOnCard: Array.isArray(entryIds) ? entryIds.length : null, fileUrl: up.fileUrl, fileName: fname, uploadedBy: fullName(meRow), status: 'new' }, SA);
  let auto = null;
  try {
    const ids = Array.isArray(entryIds) ? entryIds.map(String) : [];
    const ents = ids.length ? (await Promise.all(ids.map(id => wixData.get('Entries', id, SA).catch(() => null)))).filter(Boolean) : [];
    const course = await _capCourse(ev);
    auto = null; // reading happens in captureRead
    if (auto && auto.read && auto.read.length) { row.read = auto.read; row.readNote = 'Read automatically'; await wixData.update('ScorecardPhotos', row, SA); }
  } catch (e) { auto = { error: String((e && e.message) || e) }; }
  return { ok: true, photoId: row._id, read: auto && auto.read ? auto.read : null, readError: auto && auto.error ? auto.error : null };
});


/** When every card in a skins event is posted, text/email the skins checker (org setting skinsCheckerId, else the Treasurer) a link to check and send skins. Once per event. */
async function _skinsReadyCheck(ev) {
  const fresh = await wixData.get('Events', ev._id, SA).catch(() => null);
  if (!fresh || fresh.skinsReadyAt) return;
  const st = fresh.details || {};
  if (!st.skins || st.skins === 'none') return;
  const ents = await ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered'));
  const full = e => Array.isArray(e.holeScores) && e.holeScores.filter(x => Number(x) > 0).length === 18;
  if (!ents.length || !ents.every(full)) return;
  const org = await wixData.get('Organizations', ev.organizationId, SA).catch(() => null);
  const s = (org && org.settings) || {};
  let who = s.skinsCheckerId ? await wixData.get('Members', s.skinsCheckerId, SA).catch(() => null) : null;
  if (!who) { const t = await wixData.query('Members').eq('organizationId', ev.organizationId).eq('boardTitle', 'Treasurer').limit(1).find(SA).catch(() => null); who = t && t.items[0]; }
  fresh.skinsReadyAt = new Date();
  await wixData.update('Events', fresh, SA);
  if (!who) return;
  const info = await mjOrgInfo(ev.organizationId).catch(() => null);
  const base = String((info && info.siteUrl) || 'https://www.birdieboardsolutions.com/members?club=sterling-mga').replace(/\/members.*$/, '');
  const msg = 'All ' + ents.length + ' cards are posted for ' + fresh.title + '. Skins are figured by flight. Check the cards and payouts, then tap Send skin results: ' + base + '/board (Skins tab, Open the skins check)';
  if (who.cell) await sendText(who.cell, msg).catch(() => null);
  if (who.email) await mjSendEmail({ email: who.email, firstName: who.firstName || '' }, fresh.title + ': all scores are posted - check skins', msg).catch(() => null);
}

export const captureSave = webMethod(Permissions.SiteMember, async (...a) => _plain(_captureSave(...a)));
async function _captureSave(eventId, group, rows, photoId, day) { await _vaBlock();
  const { ev, meRow } = await _captureGate(eventId);
  const cday = _capDay(ev, day); // two-day events (Kevin, Dec 16 2026): day 2 cards no longer write over day 1
  _scAssert(ev, cday); // SA-18: "Scoring opens at 8:55 AM on Sat, Jan 9." until it opens (checked here, on the server)
  if (_OWN_ROWS.has(meRow) && ev.organizationId !== DEFAULT_ORG) await ownerAudit('Saved scorecard scores', ev.organizationId, ev.title || ev._id, '');
  let saved = 0; const conflicts = [], off = [], by = fullName(meRow), si = await _evSi(ev);
  for (const r of rows || []) {
    const e = await wixData.get('Entries', String(r.entryId || ''), SA).catch(() => null);
    if (!e || e.eventId !== ev._id) continue;
    const st = ['WD', 'NS', 'entered'].includes(r.status) ? r.status : null, name = e.playerName || e.guestName || '', team = teamScoreFormat(ev) && e.teamId;
    const card = { day: cday, typed: { ..._holes(r.holes) }, was: Array.isArray(r.was) ? { ..._holes(r.was) } : null, by, note: ' (capture)', status: st, wasStatus: r.wasStatus || null, clear: st === 'NS' && r.wasStatus !== 'NS' };
    const x = await _saveCard('Entries', e._id, card);
    if (!x) continue;
    if (x.status === 'NS' && x.wasStatus !== 'NS') await _logNoShow(ev, e, new Date()).catch(() => {});
    if (x.status !== 'entered' && x.status !== st) off.push({ key: e._id, name, status: x.status });
    for (const c of x.conflicts) conflicts.push({ key: e._id, name, hole: c.i + 1, theirs: c.theirs, mine: c.mine, by: c.by });
    // Scramble (Kevin, Dec 13 2026): the team's one score is every entered teammate's score.
    if (team && x.status === 'entered') {
      const mates = await ALL(wixData.query('Entries').eq('eventId', ev._id).eq('teamId', e.teamId), _FRESH);
      for (const m of teamFanOut(e, mates, (rows || []).map(y => y && y.entryId))) await _saveCard('Entries', m._id, { day: cday, typed: { ...x.holes }, force: true, by, note: ' (capture)' });
    }
    await _postCard(ev, cday, e._id, by + ' (capture)', si);
    saved++;
  }
  if (photoId) { const p = await wixData.get('ScorecardPhotos', String(photoId), SA).catch(() => null); if (p) { p.status = 'posted'; p.group = p.group || group; p.postedBy = fullName(meRow); await wixData.update('ScorecardPhotos', p, SA); } }
  if (cday === 1) { try { await _skinsReadyCheck(ev); } catch (e) {} }
  return { ok: true, saved, day: cday, conflicts, off };
}
/** The course's stroke index for an event (18 numbers), or null. */
async function _evSi(ev) { const c = await _capCourse(ev).catch(() => null); return c && Array.isArray(c.mensHoleHandicaps) && c.mensHoleHandicaps.length === 18 ? c.mensHoleHandicaps : null; }
/** Works out the posted score of a player's (or his team's) day from the saved cards. */
const _postCard = (ev, day, entryId, by, si) => _postFromCards({ ev, day, entryId, by, si, isTeam: _isTeamEv(ev), hcpOf: r => _hcpPlay(r.tournamentHandicap, ev), teamHcp: r => teamHcpRow(ev, r), teamHcpSaved, round2: _round2 });

/** Live leaderboard: anyone with the link. Names and scores only. Official places/prizes/points appear for board admins once every card is in. */
/** Handicap strokes a player gets (or gives, plus handicap) on hole i, by the course's hole handicaps. Without them, spread evenly. */
function _strokesOnHole(hcp, si, i, thru) {
  const h = Number(hcp || 0);
  if (!h) return 0;
  if (!si) return h / 18;
  const a = Math.abs(h), full = Math.floor(a / 18), rem = a % 18;
  if (h > 0) return full + (si[i] <= rem ? 1 : 0);
  return -(full + (si[i] > 18 - rem ? 1 : 0));
}

/** The live board of an event where who plays what is set: { flights: Map(part -> rows), names: Map(part -> format) }, or null when nobody shares a card. */
function _sideBoard(ev, entries, flights, course, pars) {
  const sides = new Map(); for (const e of entries) { const s = _sharedSide(e, 1); if (s) { if (!sides.has(s.id)) sides.set(s.id, { ...s, list: [] }); sides.get(s.id).list.push(e); } }
  if (!sides.size) return null;
  const rowOf = new Map([...flights.values()].flat().map(r => [r.entryId, r])), si = course && Array.isArray(course.mensHoleHandicaps) && course.mensHoleHandicaps.length === 18 ? course.mensHoleHandicaps : null, parts = new Map(), names = new Map();
  const put = (name, row) => { let k = [...names.entries()].find(x => x[1] === name); k = k ? k[0] : names.size + 1; names.set(k, name); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(row); };
  const add = (a, f) => a.reduce((t, v, i) => t + (v == null ? 0 : f(v, i)), 0);
  for (const s of sides.values()) {
    const ts = _teamScore(s.list.map(e => ({ entryId: e._id, name: e.playerName || e.guestName || '', status: e.status, holes: _holes(e.holeScores), hcp: e.guestNoHandicap ? 0 : e.tournamentHandicap })), { format: s.format, si }), thru = ts.holes.filter(h => h != null).length, nets = ts.netHoles && ts.netHoles.some(h => h != null);
    put(s.format, { status: 'entered', entryId: s.id, tee: '', holes: ts.holes, mine: s.list.some(e => (rowOf.get(e._id) || {}).mine), name: s.list.map(e => e.playerName || e.guestName || '').join(' / '), hcp: null, thru, gross: thru ? add(ts.holes, v => v) : null, net: ts.net, grossToPar: thru ? add(ts.holes, (v, i) => v - pars[i]) : null, netToPar: !thru ? null : nets ? add(ts.netHoles, (v, i) => v - pars[i]) : add(ts.holes, (v, i) => v - pars[i]), group: (rowOf.get(s.list[0]._id) || {}).group || '', guest: false, guestGross: !nets });
  }
  for (const e of entries) if (!_sharedSide(e, 1)) put('Own ball', rowOf.get(e._id));
  return { flights: parts, names };
}

export const liveLeaderboard = webMethod(Permissions.Anyone, async (eventId) => {
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev) throw new Error('Event not found.');
  const meRow = await me(ev.organizationId || DEFAULT_ORG).catch(() => null);
  const [entries, course] = await Promise.all([
    ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'WD', 'NS'])),
    _capCourse(ev),
  ]);
  const pars = (course && course.holePars) || Array(18).fill(4);
  const flights = new Map();
  let cardsIn = 0;
  for (const e of entries) {
    const holes = _holes(e.holeScores);
    const thru = holes.filter(h => h != null).length;
    const gross = holes.reduce((a, b) => a + (b || 0), 0);
    const parThru = holes.reduce((a, b, i) => a + (b != null ? pars[i] : 0), 0);
    const hcp = Number(e.tournamentHandicap || 0);
    const si = (course && Array.isArray(course.mensHoleHandicaps) && course.mensHoleHandicaps.length === 18) ? course.mensHoleHandicaps : null;
    const strokesThru = holes.reduce((a, b, i) => a + (b != null ? _strokesOnHole(hcp, si, i, thru) : 0), 0);
    const netToPar = thru ? Math.round(((gross - parThru) - strokesThru) * 10) / 10 : null;
    const wdns = e.status === 'WD' || e.status === 'NS';
    if (thru === 18 || wdns) cardsIn++;
    const f = e.flightNumber || 1;
    if (!flights.has(f)) flights.set(f, []);
    flights.get(f).push({ status: e.status || 'entered', entryId: e._id, tee: e.teeChoice || '', holes, mine: !!(meRow && e.memberId && e.memberId === meRow._id), name: e.playerName || e.guestName || '', hcp: e.tournamentHandicap, thru, gross: thru ? gross : null, net: thru === 18 && !wdns ? Math.round((gross - hcp) * 10) / 10 : null, grossToPar: thru ? gross - parThru : null, netToPar: wdns ? null : netToPar, group: _grpKey(e), guest: !!e.isGuest, guestGross: !!e.guestNoHandicap });
  }
  // Who plays what (Kevin, Jan 1 2027): a pair shows as one line with its best ball, and each format has its own part of the board.
  const sided = ev.organizationId === DEFAULT_ORG ? null : _sideBoard(ev, entries, flights, course, pars);
  const names = sided ? sided.names : null; if (sided) { flights.clear(); sided.flights.forEach((rows, k) => flights.set(k, rows)); }
  const out = [...flights.entries()].sort((a, b) => a[0] - b[0]).map(([f, rows]) => {
    const isOut = r => (r.status === 'WD' || r.status === 'NS') ? 1 : 0;
    rows.sort((a, b) => isOut(a) - isOut(b) || (a.thru ? 0 : 1) - (b.thru ? 0 : 1) || (a.netToPar ?? 999) - (b.netToPar ?? 999) || b.thru - a.thru || String(a.name).localeCompare(String(b.name)));
    let pos = 0, last = null;
    rows.forEach((r, i) => { if (!r.thru) { r.pos = ''; return; } if (r.netToPar !== last) { pos = i + 1; last = r.netToPar; } r.pos = pos; });
    rows.forEach(r => { if (r.thru && rows.filter(x => x.thru && x.netToPar === r.netToPar).length > 1) r.pos = 'T' + r.pos; });
    rows.forEach(r => { if (isOut(r)) r.pos = r.status; });
    return { flight: f, ...(names ? { name: names.get(f) } : {}), rows };
  });
  // Kevin, Jan 1 2027: a format the site does not score never looks scored. Only an event whose format came from the new format box has a note.
  const fmt = _fmBoard(ev, out, !!sided); // sided: the partners are picked, so a format the side card works out is scored
  let official = null;
  if (!fmt && !sided && cardsIn === entries.length && entries.length) {
    try {
      const o = await publishResults(ev._id, true, ev.organizationId);
      const fl = Array.isArray(o) ? o : (o && (o.flights || o.out || o.results)) || null;
      if (fl) official = fl.map(f => ({ flight: f.flight, rows: (f.rows || []).filter(r => r.placeText || r.place || r.money || r.points).map(r => ({ name: r.name || r.unitName, place: r.placeText || r.place, kind: r.placeKind || '', gross: r.gross, net: r.net, prize: r.money || 0, points: r.points || 0 })) }));
    } catch (e) { official = null; }
  }
  const isEvAdmin = meRow ? await _isEventAdmin(ev, meRow).catch(() => false) : false;
  // Kevin, Dec 13 2026: live scoring can be turned off per event (Events.liveBoard === 'off', the switch on the board's Edit event form).
  // Off: players and visitors get no live board until the board publishes the results; the board still sees it.
  if (_liveOff(ev) && !isEvAdmin && !ev.resultsPublishedAt) return { isAdmin: false, liveOff: true, event: { id: ev._id, title: ev.title, startDate: ev.startDate, logoUrl: await _evLogoUrl(ev) }, pars, si: null, cardsIn: 0, players: entries.length, flights: [], official: [], at: new Date() };
  return { isAdmin: isEvAdmin, event: { id: ev._id, title: ev.title, startDate: ev.startDate, logoUrl: await _evLogoUrl(ev) }, pars, si: (course && Array.isArray(course.mensHoleHandicaps) && course.mensHoleHandicaps.length === 18) ? course.mensHoleHandicaps : null, cardsIn, players: entries.length, flights: out, official, ...(fmt ? { fmtNote: fmt } : {}), at: new Date() };
});


/** Event-day buttons on the member home: events from yesterday through the next 3 days, with whether this person can capture cards. */
function _liveOff(ev) { return !!ev && String(ev.liveBoard || '').toLowerCase() === 'off'; }
export const eventDayEvents = webMethod(Permissions.SiteMember, async () => {
  const meRow = await requireMe(DEFAULT_ORG).catch(() => null);
  if (!meRow) return [];
  const now = Date.now();
  const evs = _visEvents(await ALL(wixData.query('Events').eq('organizationId', meRow.organizationId || DEFAULT_ORG).ne('status', 'draft')), meRow);
  // Kevin, Dec 17 2026: the board runs a board test now, each at his own pace, not on its date: it stays on event day until it is complete.
  return evs.filter(e => { if (_isBoardTest(e)) return e.status !== 'complete' && e.status !== 'cancelled'; const t = new Date(e.startDate).getTime(); return t && t > now - 36 * 3600e3 && t < now + 4 * 864e5; })
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
    .map(e => { const list = Array.isArray(e.captureMembers) ? e.captureMembers : []; return { id: e._id, title: e.title, startDate: e.startDate, canCapture: true, liveOff: _liveOff(e) }; });
});


/** Optional instant card reading. Needs an Anthropic API key saved in Secrets Manager as ANTHROPIC_API_KEY; without it, nothing happens and Claude/the scorer fills the boxes. */
/** Read a just-taken card photo (separate call so the photo is always saved first). */
/** 5+ cards: find every player whose card is in the photo, from the whole field. Returns who and which group. */
export const captureIdentify = webMethod(Permissions.SiteMember, async (eventId, mime, base64) => {
  const { ev } = await _captureGate(eventId);
  const field = await ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered'));
  let idx = [];
  try { idx = await _identifyCards(String(base64 || ''), mime, field.map(x => x.playerName || x.guestName || '')); } catch (e) { return { error: String((e && e.message) || e), players: [] }; }
  return { players: idx.map(i => field[i]).filter(Boolean).map(x => ({ entryId: x._id, name: x.playerName || x.guestName || '', group: _grpKey(x) })) };
});
export const captureRead = webMethod(Permissions.SiteMember, async (eventId, photoId, mime, base64, entryIds, onlyThese) => {
  const { ev } = await _captureGate(eventId);
  _scAssert(ev, _capDay(ev)); // SA-18
  const ids = Array.isArray(entryIds) ? entryIds.map(String).slice(0, 60) : [];
  const field = await ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered'));
  const byId = new Map(field.map(x => [x._id, x]));
  const course = await _capCourse(ev);
  const photo = photoId ? await wixData.get('ScorecardPhotos', String(photoId), SA).catch(() => null) : null;
  const t0 = Date.now();
  // Find every card in the photo against the WHOLE field, so a card filed in the wrong envelope/group still goes to the right player.
  let found = [];
  if (!onlyThese) try { found = (await _identifyCards(String(base64 || ''), mime, field.map(x => x.playerName || x.guestName || ''))).map(i => field[i]).filter(Boolean); } catch (e) { found = []; }
  const targets = [];
  const seen = new Set();
  // Scramble (Kevin, Dec 13 2026): a card is a team's card. Whoever's name is found on it, the row read is the team's (its captain's).
  const tUnits = teamScoreFormat(ev) ? teamUnits(field) : null;
  const capIds = tUnits ? toCaptains(ids.map(i => byId.get(i)).filter(Boolean).concat(found).map(x => x._id), tUnits) : null;
  for (const x of (capIds ? capIds.map(i => byId.get(i)).filter(Boolean) : ids.map(i => byId.get(i)).filter(Boolean).concat(found))) { if (!seen.has(x._id)) { seen.add(x._id); targets.push(x); } }
  const tName = x => (tUnits && tUnits.teams.has(x._id)) ? teamLabel(tUnits.teams.get(x._id)) : (x.playerName || x.guestName || '');
  let auto;
  try { auto = await _autoReadCard(String(base64 || ''), mime, targets.map(x => ({ entryId: x._id, name: tName(x) })), course && course.holePars); }
  catch (e) { auto = { error: String((e && e.message) || e) }; }
  const here = String((photo && photo.group) || '');
  const inGroup = [], elsewhere = [];
  for (const rr of auto.read || []) {
    const ent = byId.get(rr.entryId); const g = ent ? _grpKey(ent) : '';
    if (!here || !g || g === here || (!onlyThese && ids.includes(rr.entryId))) inGroup.push(rr); else elsewhere.push({ ...rr, group: g });
  }
  // Cards that belong to another group: save the read on that group, as if the photo were taken there.
  const moved = [];
  if (photo && elsewhere.length) {
    const byGroup = new Map(); for (const rr of elsewhere) { if (!byGroup.has(rr.group)) byGroup.set(rr.group, []); byGroup.get(rr.group).push(rr); }
    for (const [g, list] of byGroup) {
      const olds = await ALL(wixData.query('ScorecardPhotos').eq('eventId', ev._id).eq('group', g));
      const last = olds.sort((x, y) => new Date(y._createdDate).getTime() - new Date(x._createdDate).getTime())[0];
      if (last) {
        const keep = (Array.isArray(last.read) ? last.read : []).filter(x => !list.some(n => n.entryId === x.entryId));
        last.read = keep.concat(list.map(({ group, ...x }) => x));
        last.players = [...new Set((last.players || []).concat(list.map(x => x.entryId)))];
        last.readNote = 'Card(s) found in the ' + here + ' photo: ' + list.map(x => x.name).join(', ');
        await wixData.update('ScorecardPhotos', last, SA).catch(() => null);
      } else {
        await wixData.insert('ScorecardPhotos', { eventId: ev._id, organizationId: ev.organizationId, group: g, players: list.map(x => x.entryId), fileUrl: photo.fileUrl, fileName: photo.fileName,
          uploadedBy: photo.uploadedBy, status: photo.status, read: list.map(({ group, ...x }) => x), readNote: 'Card(s) found in the ' + here + ' photo' }, SA).catch(() => null);
      }
      list.forEach(x => moved.push({ name: x.name, group: g, entryId: x.entryId }));
    }
  }
  if (photo) {
    if (inGroup.length) photo.read = (onlyThese && Array.isArray(photo.read) ? photo.read.filter(x => !inGroup.some(n => n.entryId === x.entryId)) : []).concat(inGroup);
    photo.readNote = auto.error ? 'Read failed: ' + auto.error : 'Read automatically in ' + Math.round((Date.now() - t0) / 1000) + 's' + (moved.length ? '; moved to their groups: ' + moved.map(x => x.name + ' ' + x.group).join(', ') : '');
    await wixData.update('ScorecardPhotos', photo, SA).catch(() => null);
  }
  return { read: inGroup.length ? inGroup : null, elsewhere: moved, error: (!inGroup.length && !moved.length) ? (auto.error || 'Could not read the card.') : null, partial: !!auto.partial };
});

/** Year-to-date points before this event, per member (official money list plus events published after it, this event left out). */
export const ytdBasePoints = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  await requireAdmin(orgId);
  const ev = await wixData.get('Events', String(eventId || ''), SA);
  const season = Number(ev.season || new Date(ev.startDate).getFullYear());
  const ml = await ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('season', season));
  const byKey = {};
  let covered = false;
  if (ml.length) {
    for (const r of ml) byKey[r.nameKey] = Number(r.points || 0);
    const add = await _poyAfterMoneyList(orgId, season, ml);
    const res = add.events.length ? await ALL(wixData.query('Results').eq('organizationId', orgId).hasSome('eventId', add.events.map(e => e._id || e.id).filter(id => id !== eventId))) : [];
    for (const r of res) { if (r.isGuest) continue; const p = String(r.playerName || '').split(','); const k = mlKey(p[0], (p[1] || '').trim()); byKey[k] = Math.round(((byKey[k] || 0) + Number(r.points || 0)) * 100) / 100; }
    const loaded = ml.reduce((x, r) => Math.max(x, new Date(r._createdDate).getTime()), 0);
    covered = !!(ev.resultsPublishedAt && new Date(ev.resultsPublishedAt).getTime() <= loaded);
  } else {
    const res = await ALL(wixData.query('Results').eq('organizationId', orgId).eq('season', season).ne('eventId', ev._id));
    for (const r of res) { if (r.isGuest) continue; const p = String(r.playerName || '').split(','); const k = mlKey(p[0], (p[1] || '').trim()); byKey[k] = Math.round(((byKey[k] || 0) + Number(r.points || 0)) * 100) / 100; }
  }
  const mem = await ALL(wixData.query('Members').eq('organizationId', orgId));
  const byMember = {};
  for (const m of mem) { const k = mlKeysFor(m).find(x => byKey[x] != null); byMember[m._id] = k ? byKey[k] : 0; }
  return { season, covered, byMember, byKey };
});


/** Winnings sign-out sheet (Kevin, Nov 23 2026): everyone who won money at one event and what for, so each winner can
 * sign for it. Read only; built from the posted Results and SidePrizes, the same figures the event's results page shows. */
export const winningsSheet = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  const ev = await wixData.get('Events', String(eventId || ''), SA);
  if (!ev) throw new Error('That event was not found.');
  const [rows, side] = await Promise.all([
    ALL(wixData.query('Results').eq('eventId', ev._id).ascending('flightNumber').ascending('place')),
    ALL(wixData.query('SidePrizes').eq('eventId', ev._id)),
  ]);
  const cents = (n) => Math.round(Number(n || 0) * 100);
  const by = new Map();
  for (const r of rows) {
    const c = cents(r.prize);
    if (!(c > 0)) continue;
    const name = String(r.playerName || r.unitName || '').trim();
    const key = r.memberId || ('n:' + name.toLowerCase());
    if (!by.has(key)) by.set(key, { name, guest: !!r.isGuest, cents: 0, items: [] });
    const w = by.get(key);
    w.cents += c;
    w.items.push({ what: [r.flightNumber != null ? 'Flight ' + r.flightNumber : '', r.placeText || ''].filter(Boolean).join(' · '), amount: c / 100 });
  }
  const winners = [...by.values()].map(w => ({ name: w.name, guest: w.guest, total: w.cents / 100, items: w.items }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const sidePrizes = side.filter(p => cents(p.amount) > 0)
    .sort((a, b) => String(a.type).localeCompare(String(b.type)) || (a.hole || 0) - (b.hole || 0))
    .map(p => ({ type: p.type || '', hole: p.hole || null, flightNumber: p.flightNumber || null, winnerNames: p.winnerNames || '', amount: cents(p.amount) / 100 }));
  return {
    title: ev.title, date: ev.startDate, teamEvent: (ev.teamSize || 1) > 1, winners, sidePrizes, logoUrl: _evOwnLogo(ev),
    total: [...by.values()].reduce((x, w) => x + w.cents, 0) / 100,
  };
});

/** Sub list (Kevin, Nov 23 2026): a member who is not in an event's field can put his own name down as available to
 * fill in if a spot opens. Kept on the event row (subList: [{ memberId, name, at }]). It makes no entry, owes no fee
 * and notifies nobody. Members add and remove only themselves; anyone who later signs up drops off the shown list. */
async function _subCtx(eventId, orgId) {
  const member = await requireMe(orgId);
  const id = String(eventId || '');
  const ev = id ? await wixData.get('Events', id, SA) : null;
  if (!ev || ev.organizationId !== orgId) throw new Error('That event was not found.');
  const entries = await ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'waitlist']));
  const inField = new Set(entries.map(e => e.memberId));
  const over = !!ev.startDate && new Date(ev.startDate).getTime() < Date.now() - 86400000;
  const open = !['draft', 'complete'].includes(String(ev.status || '')) && !over && !hrOn(ev);
  const list = (Array.isArray(ev.subList) ? ev.subList : []).filter(s => s && s.memberId);
  return { member, ev, inField, open, list };
}

export const subList = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  orgId = orgId || DEFAULT_ORG;
  const { member, inField, open, list } = await _subCtx(eventId, orgId);
  const hmap = await latestHandicaps(orgId);
  const shown = list.filter(s => !inField.has(s.memberId));
  return {
    open, admin: isAdmin(member), inField: inField.has(member._id), onList: shown.some(s => s.memberId === member._id),
    subs: shown.map(s => { const h = hmap.get(s.memberId); return { name: s.name || '', since: s.at || null, mga: h && h.competitionHandicap != null ? hcpTxt(h.competitionHandicap) : null, me: s.memberId === member._id, id: isAdmin(member) ? s.memberId : undefined }; }),
  };
});

export const setMySub = webMethod(Permissions.SiteMember, async (eventId, on, orgId = DEFAULT_ORG) => { await _vaBlock();
  orgId = orgId || DEFAULT_ORG;
  const { member, ev, inField, open, list } = await _subCtx(eventId, orgId);
  const has = list.some(s => s.memberId === member._id);
  if (on) {
    if (inField.has(member._id)) return { ok: false, message: 'You are already signed up for this event.' };
    if (!open) return { ok: false, message: 'The sub list is not open for this event.' };
    if (has) return { ok: true, message: 'You are on the sub list for this event.' };
    await wixData.update('Events', { ...ev, subList: [...list, { memberId: member._id, name: lastFirst(member), at: new Date().toISOString() }] }, SA);
    return { ok: true, message: 'You are on the sub list for this event.' };
  }
  if (!has) return { ok: true, message: 'You are not on the sub list for this event.' };
  await wixData.update('Events', { ...ev, subList: list.filter(s => s.memberId !== member._id) }, SA);
  return { ok: true, message: 'You are off the sub list for this event.' };
});


/** Recap and photos (Kevin, Nov 23 2026): once an event has been played, the board can post a short written recap and any
 * signed-in member can add photos from the day. Both are kept on the event's own row (recap: { text, by, memberId, at },
 * photos: [{ id, fileUrl, memberId, name, at }]). Nobody is notified. A member can take down his own photo; the board can take down any. */
const _RECAP_MAX = 4000;
const _PHOTO_MAX = 60;
const _photoUrl = (u) => { const m = /^wix:image:\/\/v1\/([^/#?]+)/.exec(String(u || '')); return m ? 'https://static.wixstatic.com/media/' + m[1] : ''; };
async function _recapCtx(eventId, orgId) {
  const member = await requireMe(orgId);
  const id = String(eventId || '');
  const ev = id ? await wixData.get('Events', id, SA) : null;
  if (!ev || ev.organizationId !== orgId) throw new Error('That event was not found.');
  const played = String(ev.status || '') !== 'draft' && !!ev.startDate && new Date(ev.startDate).getTime() <= Date.now();
  const photos = (Array.isArray(ev.photos) ? ev.photos : []).filter(p => p && p.id && p.fileUrl);
  return { member, ev, played, photos };
}
function _recapView(member, ev, played, photos) {
  const admin = isAdmin(member);
  const rc = ev.recap && String(ev.recap.text || '').trim() ? { text: String(ev.recap.text), by: ev.recap.by || '', at: ev.recap.at || null } : null;
  return {
    title: ev.title, date: ev.startDate, open: played, canEdit: admin && played, maxPhotos: _PHOTO_MAX, maxText: _RECAP_MAX, recap: rc,
    photos: photos.map(p => ({ id: p.id, url: _photoUrl(p.fileUrl), by: p.name || '', at: p.at || null, canRemove: admin || p.memberId === member._id })).filter(p => p.url),
  };
}

export const eventRecap = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  orgId = orgId || DEFAULT_ORG;
  const { member, ev, played, photos } = await _recapCtx(eventId, orgId);
  return _recapView(member, ev, played, photos);
});

export const saveEventRecap = webMethod(Permissions.SiteMember, async (eventId, text, orgId = DEFAULT_ORG) => { await _vaBlock();
  orgId = orgId || DEFAULT_ORG;
  const { member, ev, played, photos } = await _recapCtx(eventId, orgId);
  if (!isAdmin(member)) throw new Error('Only the board can post the recap.');
  if (!played) throw new Error('The recap opens once the event has been played.');
  const t = String(text == null ? '' : text).replace(/\r\n/g, '\n').trim();
  if (t.length > _RECAP_MAX) throw new Error('That recap is too long. Keep it under ' + _RECAP_MAX + ' characters.');
  const saved = await wixData.update('Events', { ...ev, recap: t ? { text: t, by: fullName(member), memberId: member._id, at: new Date().toISOString() } : null }, SA);
  return { ok: true, ..._recapView(member, saved, played, photos) };
});

export const addEventPhoto = webMethod(Permissions.SiteMember, async (eventId, mime, base64, orgId = DEFAULT_ORG) => { await _vaBlock();
  orgId = orgId || DEFAULT_ORG;
  const { member, ev, played, photos } = await _recapCtx(eventId, orgId);
  if (!played) throw new Error('Photos open once the event has been played.');
  if (!/^image\/(png|jpe?g|webp)$/i.test(String(mime || ''))) throw new Error('Pick a photo (JPG or PNG).');
  if (photos.length >= _PHOTO_MAX) throw new Error('This event already has ' + _PHOTO_MAX + ' photos.');
  const buf = Buffer.from(String(base64 || ''), 'base64');
  if (!buf.length || buf.length > 6e6) throw new Error('That photo is empty or too big.');
  const ext = /png/i.test(mime) ? 'png' : /webp/i.test(mime) ? 'webp' : 'jpg';
  const pid = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fname = (String(ev._id).replace(/[^\w-]+/g, '') + '-' + pid + '.' + ext).slice(0, 120);
  const up = await _bbsMedia.upload('/EventPhotos', buf, fname, { mediaOptions: { mimeType: String(mime).toLowerCase(), mediaType: 'image' }, metadataOptions: { isPrivate: false, isVisitorUpload: false } });
  if (!_photoUrl(up && up.fileUrl)) throw new Error('That photo could not be saved. Please try again.');
  const fresh = await wixData.get('Events', ev._id, SA);
  const list = (Array.isArray(fresh.photos) ? fresh.photos : []).filter(p => p && p.id && p.fileUrl);
  list.push({ id: pid, fileUrl: up.fileUrl, memberId: member._id, name: fullName(member), at: new Date().toISOString() });
  const saved = await wixData.update('Events', { ...fresh, photos: list }, SA);
  return { ok: true, ..._recapView(member, saved, played, list) };
});

export const removeEventPhoto = webMethod(Permissions.SiteMember, async (eventId, photoId, orgId = DEFAULT_ORG) => { await _vaBlock();
  orgId = orgId || DEFAULT_ORG;
  const { member, ev, played, photos } = await _recapCtx(eventId, orgId);
  const p = photos.find(x => x.id === String(photoId || ''));
  if (!p) throw new Error('That photo was not found.');
  if (!isAdmin(member) && p.memberId !== member._id) throw new Error('You can only take down your own photos.');
  const list = photos.filter(x => x.id !== p.id);
  const saved = await wixData.update('Events', { ...ev, photos: list }, SA);
  return { ok: true, ..._recapView(member, saved, played, list) };
});

/* ---------- "How did I get this handicap?" (Kevin, Nov 23 2026) ----------
   The signed-in member's own numbers, step by step, worked out with the same
   backend/handicaps functions the handicap card uses. Read only; saves nothing. */
export const handicapExplain = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  orgId = orgId || DEFAULT_ORG;
  const member = await requireMe(orgId);
  const [org, hmap, allTees] = await Promise.all([getOrg(orgId), latestHandicaps(orgId), tees()]);
  const h = hmap.get(member._id) || null;
  const index = h ? h.index : null;
  const comp = h ? h.competitionHandicap : null;
  const adjRaw = h ? (h.adjustment || 0) : 0;
  const base = baseTee(allTees, member.chosenTee, org && org.homeCourse);
  const num = (x) => (x === null || x === undefined || x === '' || isNaN(Number(x)) ? null : Number(x));
  const list = base ? allTees.filter((t) => t && t.courseId === base.courseId && t.slope && t.rating !== undefined && t.rating !== null) : [];
  const row = (t) => {
    const ch = num(courseHandicap(index, t));
    const compHere = num(_bbsCompForTee(comp, t, base));
    const lower = num(tournamentHandicap(ch, comp, 0, t, base));
    const play = num(tournamentHandicap(ch, comp, adjRaw, t, base));
    const uses = ch === null && compHere === null ? null : (compHere === null ? 'course' : (ch === null ? 'competition' : (compHere < ch ? 'competition' : (ch < compHere ? 'course' : 'same'))));
    return { course: t.courseName || null, tee: t.title, color: t.color || null, slope: num(t.slope), rating: num(t.rating), par: num(t.par), ch, comp: compHere, lower, play, uses, mine: t._id === base._id };
  };
  // The scores behind the Competition Handicap are shown only when the same function gives the number on file.
  const used = h && Array.isArray(h.competitionScoresUsed) ? h.competitionScoresUsed.map(Number).filter((n) => isFinite(n)) : [];
  let scores = null;
  if (used.length && num(comp) !== null) {
    const now = new Date();
    const res = competitionHandicap(used.map((g) => ({ date: now, adjustedGross: g, eligible: true })), { asOf: now, months: null });
    if (res.handicap === num(comp)) scores = { used, counted: res.counted.map((r) => r.adjustedGross), par: 72 };
  }
  return {
    ok: true, name: fullName(member), index: num(index), asOf: h ? (h.asOf || null) : null,
    chosenTee: member.chosenTee || null, homeCourse: base ? (base.courseName || null) : null, baseTee: base ? base.title : null,
    competition: num(comp), adjustment: Number(adjRaw) || 0, scores, tees: list.map(row),
  };
});
/* ---------- Rules helper (Kevin, Nov 23 2026) ----------
One upcoming event's rules, topic by topic, in the tournament sheet's own words
(backend/tournamentSheet: LOCAL_RULES and the event's own settings). Same events as the
Sign Up list (approved, not yet played). Read only; saves nothing. */
export const rulesHelp = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
orgId = orgId || DEFAULT_ORG;
const _me = await requireMe(orgId);
const now = new Date();
const events = _visEvents(await ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', new Date(now.getTime() - 86400000)).ne('status', 'draft').ascending('startDate')), _me);
const list = events.map((e) => ({ _id: e._id, title: e.title || '', startDate: e.startDate || null, courseName: e.courseName || '' }));
const ev = eventId ? events.find((e) => e._id === String(eventId)) : null;
if (eventId && !ev) return { ok: false, message: 'That event is not on the upcoming list any more.', events: list };
if (!ev) return { ok: true, events: list, event: null };
const d = { ..._bbsSheetDefaults, ...(ev.details || {}) };
const lr = d.localRules || {};
const str = (a) => [].concat(a || []).filter(Boolean).map(String);
const topics = _bbsLocalRules.map((r) => {
const v = lr[r.key];
const on = !(v === undefined || v === false || v === null || v === '');
return { key: r.key, label: r.label, on, text: on ? String(r.text(v === true ? (r.def || '') : v)) : null };
});
return {
ok: true, events: list,
event: {
_id: ev._id, title: ev.title || '', startDate: ev.startDate || null, courseName: ev.courseName || '',
governingBody: d.governingBody || 'U.S.G.A.', committee: d.rulesCommittee || '',
topics, custom: str(d.customRules),
format: str([ev.format ? 'The format is ' + ev.format : '', drivesText(ev.minDrives), ...str(d.formatNotes), ..._bbsCompLines(ev, d)]),
tees: str(_bbsTeeLines(ev, d)),
},
};
});


/** Sub list, board control (Kevin's build list, C7e): the board can take a name off an event's sub list.
 * Nobody is notified. subList tells the page who is on the board (admin) and gives the board an id per sub. */
export const removeSub = webMethod(Permissions.SiteMember, async (eventId, subMemberId, orgId = DEFAULT_ORG) => { await _vaBlock();
  orgId = orgId || DEFAULT_ORG;
  const { member, ev, list } = await _subCtx(eventId, orgId);
  if (!isAdmin(member)) throw new Error('Only the board can take a name off the sub list.');
  const id = String(subMemberId || '');
  if (!id || !list.some(s => s.memberId === id)) return { ok: true, message: 'That name is not on the sub list.' };
  await wixData.update('Events', { ...ev, subList: list.filter(s => s.memberId !== id) }, SA);
  return { ok: true, message: 'Taken off the sub list.' };
});


// ===== Hole-by-hole scoring with shot stats, for every event, every format and every player (Kevin, Nov 27 2026) =====
// "We need to be able to enter hole by hole scores on every format, every event, every anybody ... with stats."
// The Scorecards page lets anyone playing in an event (or running it) key each hole as it is played: the score, plus putts,
// chips, sand shots, penalty strokes and the tee shot. It does not use the scorecard-capture gate, which only knows the
// Sterling roster: a player is anyone on the event's entries or its trip list, matched by member, email or name.
// Where the numbers are kept (no new collection, one row per player so two groups never overwrite each other):
//   an entry, round 1      -> Entries.holeScores + Entries.holeStats (and Scores once all 18 are in), so the live board follows;
//   an entry, later rounds -> Entries.holeRounds.d2, d3 ...   a trip traveler -> TripMembers.holeRounds.d1, d2 ...
// The stats change no result.
function _hhInt(v, max) { if (v === '' || v === null || v === undefined) return null; const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; }
function _hhStat(s) {
  if (!s || typeof s !== 'object') return null;
  const o = { putts: _hhInt(s.putts, 9), chips: _hhInt(s.chips, 9), sand: _hhInt(s.sand, 9), pen: _hhInt(s.pen, 9), fw: ['hit', 'left', 'right', 'bl', 'br', 'pen', 'ob'].includes(s.fw) ? s.fw : null,
    // KS-003 (Dec 9 2026): the stats round's extra taps: approach, up-and-down, sand save, first-putt length (backend/statsRollup.js reads them).
    app: ['green', 'short', 'long', 'left', 'right', 'bunker'].includes(s.app) ? s.app : null, ud: s.ud === true || s.ud === false ? s.ud : null,
    ss: s.ss === true || s.ss === false ? s.ss : null, fpl: ['0-3', '3-6', '6-10', '10-20', '20-35', '35+'].includes(s.fpl) ? s.fpl : null };
  return Object.values(o).some(x => x !== null) ? o : null;
}
function _hhStatList(list) { return Array.from({ length: 18 }, (_, i) => _hhStat(Array.isArray(list) ? list[i] : null)); }
function _hhDays(ev) {
  const a = ev.startDate ? new Date(ev.startDate).getTime() : NaN, b = ev.endDate ? new Date(ev.endDate).getTime() : NaN;
  if (isNaN(a) || isNaN(b) || b <= a) return 1;
  return Math.max(1, Math.min(10, Math.floor((b - a) / 864e5) + 1));
}
async function _hhMe() {
  const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
  if (!wm) throw new Error('Please sign in to Birdie Board Solutions.');
  const email = String(wm.loginEmail || '').toLowerCase();
  let rows = (await wixData.query('Members').eq('wixMemberId', wm._id).limit(50).find(SA).catch(() => ({ items: [] }))).items;
  if (email) rows = rows.concat((await wixData.query('Members').eq('email', email).limit(50).find(SA).catch(() => ({ items: [] }))).items);
  const cd = wm.contactDetails || {};
  const own = String((cd.firstName || '') + ' ' + (cd.lastName || '')).trim();
  const names = new Set(rows.map(r => _capLc(fullName(r))).concat([_capLc(own)]).filter(Boolean));
  return { wm, email, rows, ids: new Set(rows.map(r => r._id)), names, owner: wm._id === PLATFORM_OWNER_ID, display: (rows[0] && fullName(rows[0])) || own || email || 'A player' };
}
async function _hhCtx(eventId, day, show) {
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev) throw new Error('Event not found.');
  const who = await _hhMe();
  const [ents, trav, org] = await Promise.all([
    ALL(wixData.query('Entries').eq('eventId', ev._id)).catch(() => []),
    ALL(wixData.query('TripMembers').eq('tripId', ev._id)).catch(() => []),
    wixData.get('Organizations', String(ev.organizationId || ''), SA).catch(() => null),
  ]);
  const days = _hhDays(ev);
  const byDay = ev.organizationId !== DEFAULT_ORG && !ents.length ? _roundsByDay(ev) : null, trip = byDay && byDay.length === days ? byDay : null; // a golf trip: each day's own course and tees
  let d = trip ? _golfDay(trip, ev, day) : Math.round(Number(day));
  if (!(d >= 1 && d <= days)) { const st = ev.startDate ? new Date(ev.startDate).getTime() : NaN; d = isNaN(st) ? 1 : Math.max(1, Math.min(days, Math.floor((Date.now() - st) / 864e5) + 1)); }
  const people = [], off = new Map(); // off: a player marked W/D, DQ or no-show since a phone opened the card (that phone is told)
  const seen = new Set();
  for (const e of ents) {
    if (['WD', 'DQ', 'NS'].includes(e.status)) off.set(e._id, { key: e._id, kind: 'entry', row: e, name: String(e.playerName || e.guestName || '').trim(), status: e.status });
    if ((e.status || 'entered') !== 'entered') continue;
    const name = String(e.playerName || e.guestName || '').replace(/\s+/g, ' ').trim();
    if (!name) continue;
    seen.add(_capLc(name));
    const none = !!e.guestNoHandicap || e.tournamentHandicap === null || e.tournamentHandicap === undefined || e.tournamentHandicap === '' || isNaN(Number(e.tournamentHandicap));
    people.push({ key: e._id, kind: 'entry', row: e, name, hcp: none ? null : Number(e.tournamentHandicap), gross: !!e.guestNoHandicap, teamId: String(e.teamId || ''), mine: !!(e.memberId && who.ids.has(e.memberId)) || who.names.has(_capLc(name)) });
  }
  for (const t of trav) {
    if (t.golfer === false) continue;
    const name = String(t.name || '').replace(/\s+/g, ' ').trim();
    if (!name || seen.has(_capLc(name))) continue;
    seen.add(_capLc(name));
    people.push({ key: 'tm:' + t._id, kind: 'trip', row: t, name, hcp: null, gross: false, teamId: '', mine: (!!who.email && String(t.email || '').toLowerCase() === who.email) || who.names.has(_capLc(name)) });
  }
  const admins = ((org && org.settings) || {}).adminList || [];
  const admin = who.owner || (!!who.email && admins.some(a => String(a.email || '').toLowerCase() === who.email)) || runsByRecord(org, who.rows) || who.rows.some(r => r.organizationId === ev.organizationId && isAdmin(r));
  const scorer = Array.isArray(ev.captureMembers) && ev.captureMembers.some(id => who.ids.has(id));
  if (_liveOff(ev) && !admin) throw new _Say('Live scoring is turned off for this event. Turn in your scorecard as usual; the board posts the results.');
  if (!admin && !scorer && !people.some(p => p.mine)) throw new _Say('Hole-by-hole scoring is for the players and organizers of this event. If you are playing, ask your organizer to add you to the event.');
  // Tee boxes inside events (Kevin, Nov 28 2026: "any round ... we must select tee box"). The event's course and its rated tees are
  // looked up here; each player's tee is his own pick (hhTee), else his sign-up tee, else the tee the event was set up on. A player
  // with no handicap on the event gets what he plays to from that tee and his Handicap Index on file. Sterling MGA events keep the
  // MGA tournament handicap and the sign-up tee untouched: nothing here changes them.
  const mga = ev.organizationId === DEFAULT_ORG;
  const rd = trip ? trip[d - 1] : null, card = rd ? _tripCourse(rd.course) : null, cid = trip ? String((rd && rd.courseId) || '') : String(ev.courseId || (mga ? 'courses:sterling' : ''));
  let course = card, ckey = '';
  if (cid && !card) {
    if (cid.startsWith('courses:')) { ckey = cid; course = await _prCourse(cid); }
    else { course = await wixData.get('Courses', cid, SA).catch(() => null); if (course) ckey = 'courses:' + cid; else { course = await _prCourse(cid); ckey = cid; } }
  }
  const tees = card ? card.tees.map(t => ({ name: t.name, yards: t.yards, rating: t.rating, slope: t.slope, par: t.par, gender: t.gender })) : course ? await _prTees(ckey, course) : [];
  const mids = [...new Set(people.filter(p => p.kind === 'entry' && p.row.memberId).map(p => p.row.memberId))];
  const idx = new Map();
  for (let i = 0; i < mids.length; i += 100) {
    const hs = await ALL(wixData.query('Handicaps').hasSome('memberId', mids.slice(i, i + 100)).descending('asOf')).catch(() => []);
    for (const h of hs) { if (h.index === null || h.index === undefined || h.index === '' || isNaN(Number(h.index))) continue; if (!idx.has(h.memberId)) idx.set(h.memberId, Number(h.index)); }
  }
  const num = v => _hcpNum(v); // S-014 (Dec 9 2026): "+1.5" typed or imported is a plus handicap (-1.5)
  // The index on file (Kevin, Jan 1 2027: "you already have Pete's information ... why are you asking us for a handicap index"): a golfer added by
  // name only is found on the lists this person may see (backend/knownIndex.js). It fills an empty box, never over a typed index or handicap.
  const blank = p => num(p.row.hhIndex) === null && !p.row.hhNoIndex && p.hcp === null && !(p.gross && p.row.handicapLocked) && (p.kind === 'entry' ? num(p.row.indexUsed) === null && !idx.has(p.row.memberId) : num(p.row.hci) === null);
  const ask = mga ? [] : people.filter(p => show || blank(p)), known = ask.length ? await _knownGolfers(who, ask.map(p => p.name)).catch(() => new Map()) : new Map();
  for (const p of people) {
    const r = p.row, k = known.get(p.name) || null;
    p.file = (k && k.hit) || null; p.many = (k && k.many) || [];
    p.index = num(r.hhIndex) !== null ? num(r.hhIndex) : (p.kind === 'entry' ? (num(r.indexUsed) !== null ? num(r.indexUsed) : (idx.has(r.memberId) ? idx.get(r.memberId) : null)) : num(r.hci));
    if (r.hhNoIndex && num(r.hhIndex) === null) p.index = null; // somebody emptied his box: plays gross
    else if (blank(p) && p.file && p.file.index !== null) { p.index = p.file.index; p.auto = true; }
    if (!mga && p.gross && (p.auto || num(r.hhIndex) !== null)) p.gross = false; // added with no handicap, and now there is an index: he gets his strokes
    const tn = trip ? String((r.hhTees || {})['d' + d] || _teesOf(rd && rd.tees).tee || '') : String(r.hhTee || (p.kind === 'entry' ? r.teeChoice : '') || ev.teeName || '');
    const t = tees.find(x => x.name === tn) || null;
    p.tee = t ? t.name : (mga ? String(r.teeChoice || '') : '');
    if (!mga && !p.gross) {
      if (!trip && r.hhTee && num(r.hhHcp) !== null) p.hcp = num(r.hhHcp);
      else if (p.hcp === null && t && p.index !== null) p.hcp = _prPlays(p.index, t);
    }
    p.keep = !mga && (p.auto || (p.kind === 'entry' && !!r.guestNoHandicap && !p.gross)); // shown here, not on his row yet (_hhKeep)
  }
  return { ev, who, people, off, days, day: d, admin, mga, course, tees, trip };
}
function _hhRound(p, d) {
  const r = p.row;
  if (p.kind === 'entry' && d === 1) return { holes: _holes(r.holeScores), stats: _hhStatList(r.holeStats) };
  const x = ((r.holeRounds || {})['d' + d]) || {};
  return { holes: _holes(x.holes), stats: _hhStatList(x.stats) };
}
/** The index the screen showed goes on the player's own row when scoring starts, so the live board and the results use the same strokes, and a later list does not move a round under way. */
async function _hhKeep(c) {
  for (const p of c.people) {
    if (!p.keep) continue;
    const row = p.row, t = c.tees.find(x => x.name === p.tee) || null;
    if (p.kind === 'entry') {
      const plays = t ? _prPlays(p.index, t) : null; if (plays === null) continue; // no rated tee: nothing to work strokes out from
      Object.assign(row, { hhIndex: p.index, hhTee: t.name, hhHcp: plays, tournamentHandicap: plays, teeChoice: t.name, guestNoHandicap: false, handicapSource: (p.auto ? 'Handicap Index on file: ' : 'Handicap Index typed for hole-by-hole scoring: ') + t.name + ', index ' + p.index });
    } else row.hhIndex = p.index;
    await wixData.update(p.kind === 'entry' ? 'Entries' : 'TripMembers', row, SA);
    p.keep = false;
  }
}
/** Everything the hole-by-hole screen needs for one round of an event: the players, the groups (when set), pars, and what is keyed so far. */
export const holesInfo = webMethod(Permissions.SiteMember, async (eventId, day) => {
  const c = await _hhCtx(eventId, day, true);
  const course = c.course || (c.trip ? null : await _capCourse(c.ev));
  const ok18 = a => (Array.isArray(a) && a.length === 18 ? a.map(Number) : null);
  const byName = new Map(c.people.map(p => [_capLc(p.name), p]));
  const groups = [];
  const set = (((c.ev.gameSettings || {}).pairings || {}).days || {})['d' + c.day];
  if (set && set.locked && Array.isArray(set.groups)) {
    set.groups.forEach((g, i) => { const keys = (((g || {}).players) || []).map(n => byName.get(_capLc(n))).filter(Boolean).map(p => p.key); if (keys.length) groups.push({ name: 'Group ' + (i + 1), time: String((g || {}).time || ''), keys }); });
  } else if (c.day === 1) {
    const m = new Map();
    c.people.filter(p => p.kind === 'entry').forEach(p => { const e = p.row; const k = (e.startingHole || e.teeTime) ? _grpKey(e) : (e.teamId ? 'team:' + e.teamId : ''); if (!k) return; if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
    let tn = 0;
    [...m.entries()].forEach(([k, list]) => groups.push({ name: k.startsWith('team:') ? 'Team ' + (++tn) : k, time: '', keys: list.map(p => p.key) }));
  }
  const st = c.ev.startDate ? new Date(c.ev.startDate).getTime() : NaN;
  const dates = Array.from({ length: c.days }, (_, i) => (isNaN(st) ? null : new Date(st + i * 864e5)));
  const players = c.people.map(p => ({ key: p.key, name: p.name, hcp: p.hcp, gross: p.gross, teamId: p.teamId, mine: p.mine, tee: p.tee || '', index: p.index === undefined ? null : p.index, canIndex: !!(c.admin || p.mine), side: c.mga ? null : _sideOf(p.row, c.day), ...(c.mga ? {} : { auto: !!p.auto, ...(c.admin || p.mine ? { file: p.file, many: p.many } : {}) }), ..._hhRound(p, c.day) })).sort((a, b) => a.name.localeCompare(b.name));
  return { scoring: _scView(_scState(c.ev, c.day)), event: { id: c.ev._id, title: c.ev.title || '', format: String(c.ev.format || ''), ...((_formatNote(c.ev) || {}).ball ? { ball: _formatNote(c.ev).ball } : {}), teamSize: Number(c.ev.teamSize || 1), ...(c.mga ? {} : { course: String(c.ev.courseName || '') }) }, isAdmin: c.admin, days: c.days, day: c.day, dates, pars: ok18(course && course.holePars), si: ok18(course && course.mensHoleHandicaps), groups, players, tees: c.mga ? [] : c.tees, teeLocked: c.mga, ...(c.mga ? {} : { sides: _sidesView(c.ev, c.admin) }), ...(c.trip ? { rounds: c.trip.map(x => (x ? String(x.course || 'Golf') : '')) } : {}) };
});
/** What the "Who plays what" screen needs: may this person set it, the formats, and the one the event's own format means. Never sent for a Sterling MGA event. */
function _sidesView(ev, can) { const gs = (ev && ev.gameSettings) || {}; return { can: !!can, mixed: gs.mixedFormats === true, want: _sideWant(ev, _listedFormat), formats: _sideFormats.map(f => ({ name: f.name, kind: _sideKind(f.name), size: f.size, how: f.how, swap: _swapsTee(f.name) })) }; }
/** Who plays what in an event (Kevin, Jan 1 2027): sides = [{ format, keys }]; everybody else plays an own ball on an own card. Organizers only. */
export const holesSides = webMethod(Permissions.SiteMember, async (...a) => _plain(_holesSides(...a)));
async function _holesSides(eventId, day, sides) { await _vaBlock();
  const c = await _hhCtx(eventId, day);
  if (c.mga) throw new _Say('The board sets the format of a Sterling MGA event.');
  if (!c.admin) throw new _Say('Only an organizer of this event can change who plays what.');
  const now = _cleanSides(sides, c.people), old = new Set(), dk = 'd' + c.day;
  for (const p of c.people) { if (p.kind === 'entry') { const s = _sharedSide(p.row, c.day); old.add(s ? s.id : p.key); } }
  for (const p of c.people) await changeRow(p.kind === 'entry' ? 'Entries' : 'TripMembers', p.row._id, 'sideRev', r => { const s = now.get(p.key); if (JSON.stringify((r.playSides || {})[dk]) === JSON.stringify(s)) return false; r.playSides = { ...(r.playSides || {}), [dk]: s }; return true; });
  for (const p of c.people) { // an index typed before for a golfer added by name only now counts (see holesSetTee)
    const t = p.kind === 'entry' && p.row.guestNoHandicap && p.index !== null && p.row.hhIndex != null ? c.tees.find(x => x.name === p.tee) : null, plays = t ? _prPlays(p.index, t) : null;
    if (plays !== null) await changeRow('Entries', p.row._id, 'sideRev', r => { if (!r.guestNoHandicap) return false; Object.assign(r, { hhHcp: plays, tournamentHandicap: plays, teeChoice: t.name, guestNoHandicap: false, handicapSource: 'tee box picked for hole-by-hole scoring: ' + t.name + ', index ' + p.index }); return true; });
  }
  // Totals posted from the cards under the old sides are taken down, and worked out again for the new ones.
  if (c.people.some(p => p.kind === 'entry') && c.day <= scoringDays(c.ev)) {
    for (const k of old) { const id = c.ev._id + '-' + dk + '-' + k, row = await wixData.get('Scores', id, _FRESH).catch(() => null); if (row && /\(hole by hole\)|\(capture\)/.test(String(row.enteredBy || ''))) await wixData.remove('Scores', id, SA).catch(() => {}); }
    const si = c.course && Array.isArray(c.course.mensHoleHandicaps) && c.course.mensHoleHandicaps.length === 18 ? c.course.mensHoleHandicaps : null, done = new Set();
    for (const p of c.people) { if (p.kind !== 'entry') continue; const s = now.get(p.key), u = s.id === 'own' ? p.key : s.id; if (done.has(u)) continue; done.add(u); await _postCard(c.ev, c.day, p.row._id, c.who.display + ' (hole by hole)', si); }
  }
  return { ok: true };
}
/** Save one hole of one round: rows = [{key, score (1-20 or blank), stats}]. Only that hole is changed, for those players only. */
export const holesSave = webMethod(Permissions.SiteMember, async (...a) => _plain(_holesSave(...a)));
async function _holesSave(eventId, day, hole, rows) { await _vaBlock();
  const c = await _hhCtx(eventId, day);
  _scAssert(c.ev, c.day); // SA-18: hole by hole waits for scoring to open too
  const i = Math.round(Number(hole)) - 1;
  if (!(i >= 0 && i <= 17)) throw new Error('Pick a hole from 1 to 18.');
  await _hhKeep(c);
  const byKey = new Map([...c.off.values(), ...c.people].map(p => [p.key, p]));
  const list = [];
  for (const r of (Array.isArray(rows) ? rows.slice(0, 12) : [])) {
    const p = byKey.get(String((r && r.key) || ''));
    if (!p) continue;
    let v = null;
    if (!(r.score === '' || r.score === null || r.score === undefined)) {
      v = Math.round(Number(r.score));
      if (!(v >= 1 && v <= 20)) throw new _Say('Type a score from 1 to 20 for ' + p.name + '.');
    }
    list.push({ p, card: { typed: { [i]: v }, was: 'was' in r ? { [i]: r.was } : null, stats: 'stats' in r ? { [i]: _hhStat(r.stats) } : undefined } });
  }
  if (i === 0 && list.length && c.who.owner && c.ev.organizationId !== DEFAULT_ORG) await ownerAudit('Scored hole by hole', c.ev.organizationId, c.ev.title || c.ev._id, '');
  const by = c.who.display, conflicts = [], off = [], now = {}, posts = new Map(), si = c.course && Array.isArray(c.course.mensHoleHandicaps) && c.course.mensHoleHandicaps.length === 18 ? c.course.mensHoleHandicaps : null;
  // Kevin, Dec 29 2026: only this hole is written, on the row as it stands this second; nobody else's hole or a W/D is touched.
  for (const { p, card } of list) {
    const x = await _saveCard(p.kind === 'entry' ? 'Entries' : 'TripMembers', p.row._id, { day: c.day, first: p.kind === 'entry', by, note: ' (hole by hole)', ...card });
    if (!x) continue;
    now[p.key] = x.holes;
    for (const y of x.conflicts) conflicts.push({ key: p.key, name: p.name, hole: y.i + 1, theirs: y.theirs, mine: y.mine, by: y.by });
    if (p.kind === 'entry' && x.status !== 'entered') off.push({ key: p.key, name: p.name, status: x.status });
    // Two-day events (Kevin, Dec 16 2026: "Fix it"): a full card on any day is that day's Scores row (-d1-, -d2-), so the results add both days.
    // A team's row comes from EVERY partner's own card and keeps every player's holes, gross and net, counted or not (Kevin, Dec 13 2026).
    if (p.kind === 'entry' && c.day <= scoringDays(c.ev)) { const sd = c.mga ? null : _sharedSide(p.row, c.day); posts.set(sd ? 'side:' + sd.id : p.row.teamId || p.row._id, p.row._id); }
  }
  let full = false;
  for (const id of posts.values()) if (await _postCard(c.ev, c.day, id, by + ' (hole by hole)', si) && c.day === 1) full = true; // skins stay a day-1 check, as before
  if (full) { try { await _skinsReadyCheck(c.ev); } catch (e) {} }
  return { ok: true, saved: list.length, conflicts, off, now };
}


// ===== Play a round now: a round of your own, outside any event (Kevin, Nov 27 2026) =====
// "If I wanted to play by myself right now, I want to be able to do that. Anybody ... that is signed up ... one person by
// himself or with two or three or four or 30, doesn't matter." Any signed-in member starts a round, names who is playing
// (just himself, or up to 40), and keys it hole by hole with the same screen events use. Kept in the PlayerRounds
// collection, one row per player per round, so several phones can key the same round without overwriting each other.
// A round is opened by its own id (in the page address): whoever the starter shares the link with can key scores too.
// Nothing here touches events, entries, handicaps, results or money.
const _PR_MAX = 40;
function _prName(v) { return String(v === null || v === undefined ? '' : v).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }
/** The handicap typed for a round: 12, or +2 for a plus 2 (kept as -2, so he gives 2 back; Kevin, Dec 21 2026). */
function _prHcp(v) {
  const h = _hcpNum(v), n = h === null || h === undefined ? NaN : _rhu(h);
  return Number.isFinite(n) && n >= -10 && n <= 54 ? n || 0 : null;
}
async function _prMe() {
  const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
  if (!wm) throw new Error('Please sign in to Birdie Board Solutions.');
  const cd = wm.contactDetails || {};
  let name = String((cd.firstName || '') + ' ' + (cd.lastName || '')).trim();
  if (!name) { const rows = (await wixData.query('Members').eq('wixMemberId', wm._id).limit(1).find(SA).catch(() => ({ items: [] }))).items; name = rows[0] ? fullName(rows[0]) : ''; }
  return { id: wm._id, name: _prName(name) };
}
async function _prCourse(id) {
  id = String(id || '');
  if (!id) return null;
  return id.startsWith('courses:') ? wixData.get('Courses', id.slice(8), SA).catch(() => null) : wixData.get('BBCourses', id, SA).catch(() => null);
}
async function _prRows(roundId) {
  const id = String(roundId || '').slice(0, 80);
  const rows = id ? await ALL(wixData.query('PlayerRounds').eq('roundId', id)) : [];
  if (!rows.length) throw new Error('That round was not found. It may have been removed.');
  return rows.sort((a, b) => (a.sort || 0) - (b.sort || 0));
}
/** Every course, A to Z, for the new-round course box. */
export const roundCourses = webMethod(Permissions.SiteMember, async () => {
  await _prMe();
  const [a, b] = await Promise.all([ALL(wixData.query('BBCourses')).catch(() => []), ALL(wixData.query('Courses')).catch(() => [])]);
  const out = b.map(c => ({ id: 'courses:' + c._id, name: c.club || c.title || '', city: c.city || '', state: c.state || '' })).concat(a.map(c => ({ id: c._id, name: c.name || c.club || '', city: c.city || '', state: c.state || '' })));
  const seen = new Set();
  return out.filter(c => c.name).filter(c => { const k = (c.name + '|' + c.city).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => x.name.localeCompare(y.name));
});
/** The rounds this member started, newest first. */
export const roundsMine = webMethod(Permissions.SiteMember, async () => {
  const me = await _prMe();
  const rows = await ALL(wixData.query('PlayerRounds').eq('ownerId', me.id));
  const by = new Map();
  for (const r of rows) {
    if (!by.has(r.roundId)) by.set(r.roundId, { id: r.roundId, title: r.title || 'Round', date: r.date || r._createdDate, made: r._createdDate, players: 0, thru: 0 });
    const x = by.get(r.roundId);
    x.players++;
    x.thru = Math.max(x.thru, _holes(r.holeScores).filter(h => h != null).length);
  }
  const rounds = [...by.values()].sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.made) - new Date(a.made)).slice(0, 40).map(({ made, ...x }) => x);
  return { me: { name: me.name }, rounds, sides: _sidesView(null, true) }; // sides: the formats the New round form asks about (Kevin, Jan 1 2027)
});
/** Start a round: { courseId, courseName, date, players: [{ name, hcp }] }. Returns its id. */
export const roundStart = webMethod(Permissions.SiteMember, async (...a) => _plain(_roundStart(...a)));
async function _roundStart(opts) { await _vaBlock();
  const me = await _prMe();
  const o = opts && typeof opts === 'object' ? opts : {};
  const seen = new Set();
  const players = (Array.isArray(o.players) ? o.players : []).map(p => ({ name: _prName(p && p.name), hcp: _prHcp(p && p.hcp), tee: _prName(p && p.tee), index: _prIndex(p && p.index) })).filter(p => p.name.length >= 2 && !seen.has(p.name.toLowerCase()) && seen.add(p.name.toLowerCase())).slice(0, _PR_MAX);
  if (!players.length) throw new Error('Type at least one player’s name.');
  const course = await _prCourse(o.courseId);
  const courseName = _prName(course ? (course.club || course.title || course.name) : o.courseName);
  let date = /^\d{4}-\d{2}-\d{2}$/.test(String(o.date || '')) ? new Date(String(o.date) + 'T12:00:00') : new Date();
  if (isNaN(date.getTime())) date = new Date();
  // Tee boxes (Nov 28 2026): when the course has rated tees, every player picks one, and a typed Handicap Index is turned into what he plays to from that tee.
  const tees = await _prTees(o.courseId, course);
  for (const p of players) {
    const t = tees.find(x => x.name === p.tee);
    if (tees.length && !t) throw new Error('Pick a tee box for ' + p.name + '.');
    p.teeName = t ? t.name : '';
    if (t && p.index !== null) p.hcp = _prPlays(p.index, t);
  }
  const sides = Array.isArray(o.sides) ? _cleanSides(o.sides.map(x => ({ format: x && x.format, keys: (Array.isArray(x && x.names) ? x.names : []).map(n => _prName(n).toLowerCase()) })), players.map(p => ({ key: p.name.toLowerCase(), name: p.name }))) : null; // who plays what (Kevin, Jan 1 2027)
  const roundId = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const head = { roundId, ownerId: me.id, ownerName: me.name, title: courseName || 'Round', courseId: course ? String(o.courseId) : '', courseName, teeName: '', date };
  for (let i = 0; i < players.length; i++) await wixData.insert('PlayerRounds', { ...head, teeName: players[i].teeName || '', index: players[i].index, name: players[i].name, hcp: players[i].hcp, sort: i, ...(sides ? { playSides: { d1: sides.get(players[i].name.toLowerCase()) } } : {}), holeScores: Array(18).fill(null), holeStats: Array(18).fill(null) }, SA);
  return { ok: true, id: roundId };
}
/** Who plays what in a round that is already started. Anyone keying the round can set it, the same as adding a player. */
export const roundSides = webMethod(Permissions.SiteMember, async (...a) => _plain(_roundSides(...a)));
async function _roundSides(roundId, sides) { await _vaBlock();
  await _prMe();
  const all = await _prRows(roundId), now = _cleanSides(sides, all.map(r => ({ key: r._id, name: r.name || 'this player' })));
  for (const r of all) await changeRow('PlayerRounds', r._id, 'sideRev', x => { if (JSON.stringify((x.playSides || {}).d1) === JSON.stringify(now.get(r._id))) return false; x.playSides = { d1: now.get(r._id) }; return true; });
  return { ok: true };
}
/**
 * Where drives go (Kevin, Jan 1 2027: "where my drives normally go", and his partner's): every tee shot keyed in the rounds this member
 * started and in the games and events he played in, for him and the players with him. Never the Sterling MGA's events. In a field of more than eight it is only
 * his own and his side's. { people: [{ name, me, rounds: [{ id, title, course, date, tee: [18 of hit/left/right/bl/br/pen/ob or null] }] }] }
 */
export const teeShots = webMethod(Permissions.SiteMember, async () => {
  const who = await _hhMe(), names = [...new Set(who.rows.map(fullName).concat([who.display]).map(n => String(n || '').trim()).filter(n => n && n.indexOf('@') < 0))], people = new Map();
  const pars = new Map(), parsOf = async (id, pre) => { const k = id ? (pre ? 'courses:' + id : id) : ''; if (!k) return null; if (!pars.has(k)) { let c = await _prCourse(k); if (!c && pre) c = await _prCourse(id); pars.set(k, c && Array.isArray(c.holePars) && c.holePars.length === 18 ? c.holePars.map(Number) : null); } return pars.get(k); };
  const add = (name, me, round, stats, par) => {
    const tee = _hhStatList(stats).map((s, i) => (s && s.fw && !(par && par[i] === 3) ? s.fw : null)), nm = String(name || '').replace(/\s+/g, ' ').trim(), k = nm.toLowerCase();
    if (!nm || !tee.some(Boolean)) return;
    if (!people.has(k)) people.set(k, { name: nm, me: false, rounds: [] });
    const p = people.get(k); if (me) p.me = true; p.rounds.push({ ...round, tee });
  };
  const isMe = n => who.names.has(_capLc(n));
  for (const r of await ALL(wixData.query('PlayerRounds').eq('ownerId', who.wm._id))) add(r.name, isMe(r.name), { id: r.roundId, title: r.title || 'Round', course: r.courseName || '', date: r.date || r._createdDate || null }, r.holeStats, await parsOf(r.courseId));
  const mine = [], ids = [...who.ids];
  if (ids.length) mine.push(...await ALL(wixData.query('Entries').hasSome('memberId', ids)).catch(() => []));
  if (names.length) mine.push(...await ALL(wixData.query('Entries').hasSome('guestName', names)).catch(() => []));
  const evIds = [...new Set(mine.filter(e => e.organizationId !== DEFAULT_ORG).map(e => e.eventId).filter(Boolean))].slice(-100);
  const evs = evIds.length ? (await ALL(wixData.query('Events').hasSome('_id', evIds))).filter(e => e.organizationId !== DEFAULT_ORG && !_liveOff(e)) : [];
  const ents = evs.length ? await ALL(wixData.query('Entries').hasSome('eventId', evs.map(e => e._id))) : [];
  for (const ev of evs) {
    const all = ents.filter(e => e.eventId === ev._id && (e.status || 'entered') === 'entered'), nm = e => e.playerName || e.guestName, meIn = e => !!(e.memberId && who.ids.has(e.memberId)) || isMe(nm(e)), par = await parsOf(ev.courseId, !String(ev.courseId || '').startsWith('courses:')), st = ev.startDate ? new Date(ev.startDate).getTime() : NaN;
    for (let d = 1; d <= _hhDays(ev); d++) { const my = all.filter(meIn).map(e => _sharedSide(e, d)).filter(Boolean).map(s => s.id);
      for (const e of all) { const s = _sharedSide(e, d); if (all.length > 8 && !meIn(e) && !(s && my.includes(s.id))) continue; add(nm(e), meIn(e), { id: ev._id, title: ev.title || '', course: ev.courseName || '', date: isNaN(st) ? null : new Date(st + (d - 1) * 864e5) }, _hhRound({ kind: 'entry', row: e }, d).stats, par); } }
  }
  const when = r => new Date(r.date || 0).getTime() || 0;
  return { people: [...people.values()].map(p => ({ ...p, rounds: p.rounds.sort((a, b) => when(b) - when(a)).slice(0, 60) })).sort((a, b) => b.me - a.me || b.rounds.length - a.rounds.length || a.name.localeCompare(b.name)).slice(0, 60) };
});
/** One round, in the shape the hole-by-hole screen uses for an event. */
export const roundInfo = webMethod(Permissions.SiteMember, async (roundId) => {
  const me = await _prMe();
  const rows = await _prRows(roundId);
  const h = rows[0];
  const course = await _prCourse(h.courseId);
  const ok18 = a => (Array.isArray(a) && a.length === 18 && a.every(x => Number(x) > 0) ? a.map(Number) : null);
  const mine = me.name.toLowerCase(), noIx = r => r.index === null || r.index === undefined || r.index === '';
  const known = rows.some(noIx) && h.courseId ? await _hhMe().then(w => _knownGolfers(w, rows.filter(noIx).map(r => r.name))).catch(() => new Map()) : new Map(); // offered beside the empty box; a round already started is never changed by itself
  return {
    round: true, isOwner: h.ownerId === me.id, isAdmin: h.ownerId === me.id, event: { id: h.roundId, title: h.title || 'Round', format: '', teamSize: 1, course: h.courseName || '' }, days: 1, day: 1, dates: [h.date || null],
    pars: ok18(course && course.holePars), si: ok18(course && course.mensHoleHandicaps), groups: [], max: _PR_MAX, sides: _sidesView(null, true), tees: await _prTees(h.courseId, course),
    players: rows.map(r => ({ key: r._id, name: r.name || '', hcp: r.hcp === null || r.hcp === undefined || r.hcp === '' ? null : Number(r.hcp), tee: r.teeName || '', index: (r.index === null || r.index === undefined || r.index === '') ? null : Number(r.index), gross: false, teamId: '', side: _sideOf(r, 1), canIndex: true, file: (known.get(r.name) || {}).hit || null, many: (known.get(r.name) || {}).many || [], mine: !!mine && String(r.name || '').toLowerCase() === mine, holes: _holes(r.holeScores), stats: _hhStatList(r.holeStats) })),
  };
});
/** Save one hole of a round: rows = [{key, score (1-20 or blank), stats}]. */
export const roundSave = webMethod(Permissions.SiteMember, async (...a) => _plain(_roundSave(...a)));
async function _roundSave(roundId, hole, rows) { await _vaBlock();
  const me = await _prMe();
  const all = await _prRows(roundId);
  const i = Math.round(Number(hole)) - 1;
  if (!(i >= 0 && i <= 17)) throw new Error('Pick a hole from 1 to 18.');
  const byKey = new Map(all.map(r => [r._id, r]));
  const list = [];
  for (const r of (Array.isArray(rows) ? rows.slice(0, 12) : [])) {
    const row = byKey.get(String((r && r.key) || ''));
    if (!row) continue;
    let v = null;
    if (!(r.score === '' || r.score === null || r.score === undefined)) {
      v = Math.round(Number(r.score));
      if (!(v >= 1 && v <= 20)) throw new _Say('Type a score from 1 to 20 for ' + (row.name || 'this player') + '.');
    }
    list.push({ row, card: { typed: { [i]: v }, was: 'was' in r ? { [i]: r.was } : null, stats: 'stats' in r ? { [i]: _hhStat(r.stats) } : undefined } });
  }
  const conflicts = [], now = {}, by = me.name;
  for (const { row, card } of list) {
    const x = await _saveCard('PlayerRounds', row._id, { by, ...card }); if (!x) continue;
    now[row._id] = x.holes;
    for (const y of x.conflicts) conflicts.push({ key: row._id, name: row.name || '', hole: y.i + 1, theirs: y.theirs, mine: y.mine, by: y.by });
  }
  return { ok: true, saved: list.length, conflicts, now };
}
/** Add one more player to a round. */
export const roundAddPlayer = webMethod(Permissions.SiteMember, async (roundId, name, hcp, tee, index) => { await _vaBlock();
  await _prMe();
  const all = await _prRows(roundId);
  const nm = _prName(name);
  if (nm.length < 2) throw new Error('Type the player’s name.');
  if (all.length >= _PR_MAX) throw new Error('A round holds up to ' + _PR_MAX + ' players.');
  if (all.some(r => String(r.name || '').toLowerCase() === nm.toLowerCase())) throw new Error(nm + ' is already in this round.');
  const h = all[0];
  const tl = await _prTees(h.courseId, await _prCourse(h.courseId));
  const tt = tl.find(x => x.name === _prName(tee));
  if (tl.length && !tt) throw new Error('Pick a tee box for ' + nm + '.');
  const ix = _prIndex(index);
  const plays = tt && ix !== null ? _prPlays(ix, tt) : _prHcp(hcp);
  const row = await wixData.insert('PlayerRounds', { roundId: h.roundId, ownerId: h.ownerId, ownerName: h.ownerName, title: h.title, courseId: h.courseId, courseName: h.courseName, teeName: tt ? tt.name : '', index: ix, date: h.date, name: nm, hcp: plays, sort: Math.max(...all.map(r => Number(r.sort) || 0)) + 1, holeScores: Array(18).fill(null), holeStats: Array(18).fill(null) }, SA);
  return { ok: true, key: row._id };
});
/** Remove a round. Only the member who started it. */
export const roundRemove = webMethod(Permissions.SiteMember, async (roundId) => { await _vaBlock();
  const me = await _prMe();
  const all = await _prRows(roundId);
  if (all[0].ownerId !== me.id) throw new Error('Only the person who started this round can remove it.');
  for (const r of all) await wixData.remove('PlayerRounds', r._id, SA);
  return { ok: true };
});


// ---- Tee boxes for Play a round now (Kevin, Nov 28 2026) ----
// "Any round that we set up ... when they select their tee, only then can you compute what they are getting from that tee.
// So we must select tee box." A course's tees come from the Tees collection (MGA courses) or from the course library's tee
// line ("White 6,493 yds · M 71.8/122 · W 75.3/132 | ..."). What a player plays to is the usual course handicap:
// index x slope / 113 + (rating - par), from backend/handicaps courseHandicap.
function _prBBTees(text, par) {
  const out = [];
  String(text || '').split('|').forEach(seg => {
    const parts = seg.split('·').map(x => x.trim()).filter(Boolean);
    if (!parts.length) return;
    const m0 = parts[0].match(/^(.*?)(?:\s+([\d,]+)\s*yds)?$/i);
    const name = _prName(m0 ? m0[1] : parts[0]);
    const yards = m0 && m0[2] ? Number(m0[2].replace(/,/g, '')) : null;
    if (!name) return;
    parts.slice(1).forEach(p => {
      const m = p.match(/^([MW])\s+([\d.]+)\s*\/\s*(\d+)/i);
      if (!m || !(Number(m[2]) > 0) || !(Number(m[3]) > 0)) return;
      const w = m[1].toUpperCase() === 'W';
      out.push({ name: w ? name + ' (W)' : name, yards, rating: Number(m[2]), slope: Number(m[3]), par, gender: w ? 'W' : 'M' });
    });
  });
  return out;
}
async function _prTees(courseId, course) {
  const id = String(courseId || '');
  if (!id || !course) return [];
  if (id.startsWith('courses:')) {
    const rows = await ALL(wixData.query('Tees').eq('courseId', id.slice(8))).catch(() => []);
    return rows.filter(t => Number(t.rating) > 0 && Number(t.slope) > 0 && t.title).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || (b.yards || 0) - (a.yards || 0))
      .map(t => ({ name: _prName(t.title), yards: t.yards || null, rating: Number(t.rating), slope: Number(t.slope), par: Number(t.par || course.par || 72), gender: t.gender || 'M' }));
  }
  return _prBBTees(course.tees, Number(course.par) || 72);
}
function _prIndex(v) {
  if (v === '' || v === null || v === undefined) return null;
  const s = String(v).trim();
  const n = Number(s.replace(/^\+/, ''));
  if (!Number.isFinite(n) || n < 0 || n > 54) return null;
  return /^\+/.test(s) ? -n : n;
}
function _prPlays(index, tee) {
  if (index === null || index === undefined || !tee) return null;
  const h = courseHandicap(Number(index), tee);
  return h === null || h === undefined || isNaN(h) ? null : Number(h);
}
/** A course for the new-round form: its par, whether hole pars and handicap holes are on file, its tees, and the member's own index. */
export const roundCourseInfo = webMethod(Permissions.SiteMember, async (courseId) => {
  const me = await _prMe();
  let myIndex = null;
  try {
    const rows = (await wixData.query('Members').eq('wixMemberId', me.id).limit(20).find(SA)).items;
    const ids = rows.map(r => r._id);
    if (ids.length) {
      const hs = (await wixData.query('Handicaps').hasSome('memberId', ids).descending('asOf').limit(50).find(SA)).items;
      const hit = hs.find(x => !(x.index === null || x.index === undefined || x.index === '' || isNaN(Number(x.index))));
      if (hit) myIndex = Number(hit.index);
    }
  } catch (e) { myIndex = null; }
  const course = await _prCourse(courseId);
  if (!course) return { found: false, tees: [], myIndex };
  const ok18 = a => Array.isArray(a) && a.length === 18 && a.every(x => Number(x) > 0);
  return { found: true, name: course.club || course.title || course.name || '', par: Number(course.par) || null, hasPars: ok18(course.holePars), hasSi: ok18(course.mensHoleHandicaps), tees: await _prTees(courseId, course), myIndex };
});
/** The Handicap Index on file for a name typed on the new-round screen or under Add a player: { hit, many } (backend/knownIndex.js). */
export const golferIndex = webMethod(Permissions.SiteMember, async (name) => {
  const nm = _prName(name);
  return (await _knownGolfers(await _hhMe(), [nm]).catch(() => new Map())).get(nm) || { hit: null, many: [] };
});
/** Set or change one player's tee box and Handicap Index in a round; what he plays to is worked out again. */
export const roundSetTee = webMethod(Permissions.SiteMember, async (roundId, key, tee, index) => { await _vaBlock();
  await _prMe();
  const all = await _prRows(roundId);
  const row = all.find(r => r._id === String(key || ''));
  if (!row) throw new Error('That player is not in this round.');
  const tl = await _prTees(row.courseId, await _prCourse(row.courseId));
  const tt = tl.find(x => x.name === _prName(tee));
  if (!tt) throw new Error('Pick a tee box for ' + (row.name || 'this player') + '.');
  const ix = _prIndex(index);
  row.teeName = tt.name;
  row.index = ix;
  row.hcp = ix !== null ? _prPlays(ix, tt) : null;
  await wixData.update('PlayerRounds', row, SA);
  return { ok: true, tee: row.teeName, index: row.index, hcp: row.hcp };
});

/** Hole-by-hole in an event: set one player's tee box (and, for himself or by an organizer, his Handicap Index). Not for Sterling MGA events. */
export const holesSetTee = webMethod(Permissions.SiteMember, async (eventId, key, tee, index, day) => { await _vaBlock();
  const c = await _hhCtx(eventId, day || 0);
  if (c.mga) throw new Error('Sterling MGA events take your tee from your sign-up. Change it on the Sign Up page.');
  const p = c.people.find(x => x.key === String(key || ''));
  if (!p) throw new Error('That player is not in this event.');
  const t = c.tees.find(x => x.name === _prName(tee));
  if (!t) throw new Error('Pick a tee box for ' + p.name + '.');
  let ix = p.index === undefined ? null : p.index;
  const none = index === 'none' && (c.admin || p.mine); // the box was emptied on purpose: he plays gross
  if (none) ix = null;
  else if (!(index === '' || index === null || index === undefined)) {
    const v = _prIndex(index);
    if (v !== null && v !== ix) {
      if (!(c.admin || p.mine)) throw new Error('Only ' + p.name + ' or an organizer can change that Handicap Index.');
      ix = v;
    }
  }
  const row = p.row;
  // A golfer added by name only "plays gross" until somebody types an index here; typing one used to change nothing (found Jan 1 2027 on Kevin's own game).
  const typed = !(index === '' || index === null || index === undefined) && _prIndex(index) !== null;
  const plays = ix !== null && (!p.gross || typed) ? _prPlays(ix, t) : null;
  if (c.trip) row.hhTees = { ...(row.hhTees || {}), ['d' + c.day]: t.name }; // another course, other tees: kept for that day only
  else { row.hhTee = t.name; row.hhHcp = plays; }
  row.hhIndex = ix; row.hhNoIndex = none;
  if (none && p.kind === 'entry' && !(row.handicapLocked && !c.admin)) { row.tournamentHandicap = 0; row.guestNoHandicap = true; row.handicapSource = 'no Handicap Index: plays gross'; }
  // An entry's own handicap follows the tee, so the live board's net matches. A handicap an organizer typed and locked stays unless an organizer changes it here.
  if (p.kind === 'entry' && plays !== null && !(row.handicapLocked && !c.admin)) { row.tournamentHandicap = plays; row.teeChoice = t.name; row.guestNoHandicap = false; row.handicapSource = 'tee box picked for hole-by-hole scoring: ' + t.name + ', index ' + ix; }
  await wixData.update(p.kind === 'entry' ? 'Entries' : 'TripMembers', row, SA);
  return { ok: true, tee: t.name, index: ix, hcp: plays };
});


/* ===================================================================================================
   Skins + MGA Hole-in-One Club charges at sign-up (Kevin, Nov 28 2026).
   - Two tick boxes on the sign-up: "Skins" and "MGA Hole-in-One Club".
   - Prices are board settings (ClubMoneySettings): skins $ per player per tournament day (default 20),
     Hole-in-One Club $ per eligible tournament (default 3). The price typed on the event (its skins price) is the one charged and the one in the pot (backend/eventSetup.js); the club price only fills a blank.
   - Hole-in-One Club back pay: every eligible tournament since season start that the member was not in the club
     for is charged at the club fee, plus this tournament. Skins never has back pay.
   - One ClubCharges line per charge, rate kept on the line; a fee change never rewrites old lines.
   - 100% of the money goes to the members who signed up and won. Nothing is held back. The pro shop has no part in it.
   - Payment collection: not connected yet (planned: a supervised account). Nothing here moves money.
   =================================================================================================== */
const _CM_DEF = { skinsPerDay: 20, h1Fee: 3, h1On: true };
const _CM_PAY = 'Payment collection: not connected yet';
async function _cmSettings(orgId) {
  const r = await wixData.query('ClubMoneySettings').eq('organizationId', orgId).limit(1).find(SA).catch(() => ({ items: [] }));
  const row = r.items[0] || {};
  const out = Object.assign({}, _CM_DEF);
  if (row.skinsPerDay != null && row.skinsPerDay !== '') out.skinsPerDay = Number(row.skinsPerDay) || 0;
  if (row.h1Fee != null && row.h1Fee !== '') out.h1Fee = Number(row.h1Fee) || 0;
  if (row.h1On === false) out.h1On = false;
  if (row.seasonStart) out.seasonStart = row.seasonStart;
  out.rule = hioRule(orgId, row); // P4 item 15: start date, MGA tournaments only, fee by season
  return out;
}
function _cmFee(ev, s) { return hioFee(ev, s && s.rule, s ? s.h1Fee : 0); }
function _cmMoney(n) { n = Math.round(Number(n || 0) * 100) / 100; return '$' + (Number.isInteger(n) ? String(n) : n.toFixed(2)); }
function _cmDays(ev) { return skinsDays(ev); }
function _cmSkinsOffered(ev) { return skinsOn(ev) && !hrOn(ev); } // no charge unless the event's set-up picks a skins game
function _cmH1Eligible(ev, s) {
  if (s && s.rule) return hioEligible(ev, s.rule); // P4 item 15 (Sterling MGA board, Dec 3 2026)
  if (!ev || ev.status === 'cancelled') return false;
  if (ev.h1Eligible === false) return false;
  if (ev.h1Eligible === true) return true;
  return !hrOn(ev); // default ON for every tournament; the board can switch an event off
}
function _cmSkinsRate(ev, s) { return skinsPrice(ev, s && s.skinsPerDay).perDay; } // the event's own price (backend/eventSetup.js)
function _cmSeasonStart(ev, s) {
  if (s.seasonStart) { const d = new Date(s.seasonStart); if (!isNaN(d.getTime())) return d; }
  return new Date(new Date(ev.startDate || Date.now()).getFullYear(), 0, 1);
}
function _cmSeason(ev) { return hioSeason(ev); } // a board test event's charges go to its own test season (backend/hioClub seasonOf)
function _cmKey(type, memberId, forEventId) { return type + '|' + memberId + '|' + forEventId; }
async function _cmActive(memberId) {
  return ALL(wixData.query('ClubCharges').eq('memberId', memberId).ne('status', 'void'));
}

/** What a sign-up would charge (new lines only). */
async function _cmQuote(ev, member, wantSkins, wantH1, orgId, s) {
  s = s || await _cmSettings(orgId);
  const active = await _cmActive(member._id);
  const has = new Set(active.map(c => c.chargeKey));
  const lines = [];
  const parts = [];
  let skinsAmt = 0, backPay = 0, h1This = 0, missed = 0, h1Already = false;
  if (wantH1 && s.h1On !== false && _cmH1Eligible(ev, s) && _cmFee(ev, s) > 0) {
    const fee = _cmFee(ev, s);
    const start = _cmSeasonStart(ev, s);
    const evStart = new Date(ev.startDate || Date.now());
    const evs = _isBoardTest(ev) ? [] : _realEvents(await ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', start).lt('startDate', evStart).ne('status', 'draft').ascending('startDate')));
    const covered = new Set(active.filter(c => /^h1_/.test(c.type)).map(c => c.forEventId));
    for (const e of evs) {
      if (e._id === ev._id || !_cmH1Eligible(e, s) || covered.has(e._id)) continue;
      const bf = _cmFee(e, s);
      missed++; backPay += bf;
      lines.push({ type: 'h1_back_pay', qty: 1, rate: bf, amount: bf, forEventId: e._id, forEventTitle: e.title, label: 'Back pay: ' + e.title });
    }
    if (covered.has(ev._id)) h1Already = true;
    else { h1This = fee; lines.push({ type: 'h1_event_fee', qty: 1, rate: fee, amount: fee, forEventId: ev._id, forEventTitle: ev.title, label: 'This event: ' + ev.title }); }
    if (h1Already && !missed) parts.push('Hole-in-One Club: already paid for this event');
    else if (missed) parts.push('Hole-in-One Club: ' + missed + ' missed event' + (missed === 1 ? '' : 's') + (backPay === missed * fee ? ' × ' + _cmMoney(fee) + ' = ' : ' = ') + _cmMoney(backPay) + ' back pay' + (h1This ? ' + ' + _cmMoney(h1This) + ' this event' : ''));
    else parts.push('Hole-in-One Club: ' + _cmMoney(h1This) + ' this event');
  }
  if (wantSkins && _cmSkinsOffered(ev)) {
    const rate = _cmSkinsRate(ev, s), days = _cmDays(ev);
    if (rate > 0) {
      if (has.has(_cmKey('skins', member._id, ev._id))) parts.push('Skins: already in for this event');
      else { skinsAmt = rate * days; lines.push({ type: 'skins', qty: days, rate, amount: skinsAmt, forEventId: ev._id, forEventTitle: ev.title, label: 'Skins: ' + days + ' day' + (days === 1 ? '' : 's') + ' × ' + _cmMoney(rate) }); parts.push('Skins: ' + days + ' day' + (days === 1 ? '' : 's') + ' × ' + _cmMoney(rate) + ' = ' + _cmMoney(skinsAmt)); }
    }
  }
  const total = skinsAmt + backPay + h1This;
  return { lines, missed, backPay, h1This, h1Already, skinsAmt, total, text: parts.length ? parts.join('; ') + '; Total ' + _cmMoney(total) : '' };
}

/** Write the lines. Idempotent: each line has a fixed id per member + event + type, so a re-submit or a double tap never charges twice. */
async function _cmPost(ev, member, lines, orgId, by) {
  let added = 0;
  for (const l of lines) {
    const key = _cmKey(l.type, member._id, l.forEventId);
    const voided = await wixData.query('ClubCharges').eq('chargeKey', key).eq('status', 'void').count(SA).catch(() => 0);
    const live = await wixData.query('ClubCharges').eq('chargeKey', key).ne('status', 'void').count(SA).catch(() => 0);
    if (live) continue;
    const row = { _id: ('cm-' + l.type + '-' + member._id + '-' + l.forEventId + '-' + voided).slice(0, 180), organizationId: orgId, season: _cmSeason(ev), memberId: member._id,
      playerName: lastFirst(member), eventId: ev._id, eventTitle: ev.title, forEventId: l.forEventId, forEventTitle: l.forEventTitle, type: l.type,
      qty: l.qty, rate: l.rate, amount: Math.round(l.amount * 100) / 100, status: 'open', chargeKey: key, createdBy: by || 'sign-up' };
    try { await wixData.insert('ClubCharges', row, SA); added++; } catch (e) { /* same id already written by a double tap */ }
  }
  return added;
}

/** Called by signUp after the entry is saved. Waitlisted players are not charged until they get in. */
async function _cmAfterSignup(ev, member, full, extras, orgId) {
  const wantSkins = !!(extras && extras.skins), wantH1 = !!(extras && extras.h1);
  if (!wantSkins && !wantH1) return '';
  if (full) {
    const mine = (await wixData.query('Entries').eq('eventId', ev._id).eq('memberId', member._id).eq('status', 'waitlist').find(SA)).items[0];
    if (mine) { mine.cmWant = { skins: wantSkins, h1: wantH1 }; await wixData.update('Entries', mine, SA); }
    return 'You are on the waitlist, so nothing is charged yet. Your skins and Hole-in-One Club choices are saved for when you get in.';
  }
  const q = await _cmQuote(ev, member, wantSkins, wantH1, orgId);
  await _cmPost(ev, member, q.lines, orgId, 'sign-up');
  return q.text ? 'Charged: ' + q.text + '. ' + _CM_PAY + '.' : '';
}

async function _cmChargeWant(ev, memberId, want, orgId) {
  const m = await wixData.get('Members', memberId, SA).catch(() => null);
  if (!m || !want) return;
  const q = await _cmQuote(ev, m, !!want.skins, !!want.h1, orgId || ev.organizationId || DEFAULT_ORG);
  await _cmPost(ev, m, q.lines, orgId || ev.organizationId || DEFAULT_ORG, 'off the waitlist');
}

/** Withdrawals before the event: open lines charged at this event are voided. Collected money stays for the treasurer to refund. */
async function _cmVoidForEntries(eventId, memberIds, reason, types) {
  let n = 0;
  for (const id of memberIds) {
    const rows = await ALL(wixData.query('ClubCharges').eq('eventId', eventId).eq('memberId', id).eq('status', 'open'));
    for (const r of rows) {
      if (types && !types.some(t => (t === 'h1' ? /^h1_/.test(r.type) : r.type === t))) continue;
      r.status = 'void'; r.voidReason = reason; r.changedBy = 'system'; await wixData.update('ClubCharges', r, SA); n++;
    }
  }
  return n;
}

async function _cmSyncSkins(ev, memberId, on, orgId) {
  if (on) return _cmChargeWant(ev, memberId, { skins: true }, orgId);
  return _cmVoidForEntries(ev._id, [memberId], 'Took himself out of the skins before the deadline', ['skins']);
}

/** Sign-up screen: what the tick boxes would cost right now. */
export const clubMoneyQuote = webMethod(Permissions.SiteMember, async (eventId, skins = false, h1 = false, orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  const s = await _cmSettings(orgId);
  const q = await _cmQuote(ev, member, !!skins, !!h1, orgId, s);
  delete q.lines;
  return Object.assign(q, { skinsOffered: _cmSkinsOffered(ev) && _cmSkinsRate(ev, s) > 0, skinsRate: _cmSkinsRate(ev, s), days: _cmDays(ev),
    h1Offered: s.h1On !== false && _cmH1Eligible(ev, s) && _cmFee(ev, s) > 0, h1Fee: _cmFee(ev, s), payment: _CM_PAY, moneyBoxes: _moneyBoxes, moneyBoxNote: _diningRoom });
});

/** After sign-up and before the deadline: turn skins or the Hole-in-One Club on or off for this event. */
export const clubMoneyUpdate = webMethod(Permissions.SiteMember, async (eventId, skins, h1, orgId = DEFAULT_ORG) => { await _vaBlock();
  const member = await requireMe(orgId);
  const ev = await wixData.get('Events', eventId, SA);
  if (ev.deadline && new Date() > new Date(ev.deadline)) return { ok: false, message: 'Sign up has closed. See a board member.' };
  const mine = (await wixData.query('Entries').eq('eventId', eventId).eq('memberId', member._id).hasSome('status', ['entered', 'waitlist']).find(SA)).items[0];
  if (!mine) return { ok: false, message: 'Sign up for the event first.' };
  if (mine.status === 'waitlist') { mine.cmWant = { skins: !!skins, h1: !!h1 }; await wixData.update('Entries', mine, SA); return { ok: true, message: 'Saved. Nothing is charged until you get in off the waitlist.' }; }
  if (skins != null && !!mine.skins !== !!skins && _cmSkinsOffered(ev)) { mine.skins = !!skins; await wixData.update('Entries', mine, SA); }
  const q = await _cmQuote(ev, member, !!skins, !!h1, orgId);
  await _cmPost(ev, member, q.lines, orgId, 'member change');
  if (skins === false) await _cmVoidForEntries(eventId, [member._id], 'Took himself out of the skins before the deadline', ['skins']);
  if (h1 === false) await _cmVoidForEntries(eventId, [member._id], 'Left the Hole-in-One Club before the deadline', ['h1']);
  return { ok: true, message: q.text ? 'Charged: ' + q.text + '.' : 'Saved.' };
});

/** Member home card: Hole-in-One Club status, events paid, anything owed, the pot and the next event's skins pool. */
export const clubMoneyMine = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const s = await _cmSettings(orgId);
  const now = new Date();
  const [mine, orgLines, nextList] = await Promise.all([
    ALL(wixData.query('ClubCharges').eq('memberId', member._id).descending('_createdDate')),
    ALL(wixData.query('ClubCharges').eq('organizationId', orgId).ne('status', 'void')),
    wixData.query('Events').eq('organizationId', orgId).ge('startDate', new Date(now.getTime() - 86400000)).ne('status', 'draft').ascending('startDate').limit(8).find(SA).then(r => _realEvents(r.items).slice(0, 6)).catch(() => []),
  ]);
  const live = mine.filter(c => c.status !== 'void');
  const season = String(now.getFullYear());
  const h1Mine = live.filter(c => /^h1_/.test(c.type) && c.season === season);
  const h1Pot = orgLines.filter(c => /^h1_/.test(c.type) && (c.status === 'open' || c.status === 'collected') && !_isTestSeason(c.season)); // test-season money never in the real pot
  const pot = h1Pot.reduce((t, c) => t + (Number(c.amount) || 0), 0);
  const potCollected = h1Pot.filter(c => c.status === 'collected').reduce((t, c) => t + (Number(c.amount) || 0), 0);
  const nextEv = nextList.find(e => !hrOn(e)) || null;
  const skinsPool = nextEv ? orgLines.filter(c => c.type === 'skins' && c.eventId === nextEv._id).reduce((t, c) => t + (Number(c.amount) || 0), 0) : 0;
  const nextH1 = nextList.find(e => _cmH1Eligible(e, s)) || null;
  let rejoin = null;
  if (nextH1 && s.h1On !== false && _cmFee(nextH1, s) > 0) { const q = await _cmQuote(nextH1, member, false, true, orgId, s); rejoin = { eventId: nextH1._id, eventTitle: nextH1.title, missed: q.missed, backPay: q.backPay, thisEvent: q.h1This, total: q.total, text: q.text }; }
  const covered = new Set(h1Mine.map(c => c.forEventId));
  // P4 item 15: the member's Hole-in-One year (paid through, owed, what the year costs). Drafts count: the 2027 schedule is still in draft.
  let year = null, livePot = null;
  try {
    const all = _realEvents(await ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', new Date(now.getFullYear(), 0, 1)).ne('status', 'cancelled')));
    const up = all.filter(e => _cmH1Eligible(e, s) && new Date(e.endDate || e.startDate) >= new Date(now.getTime() - 86400000)).sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0];
    const ys = up ? hioSeason(up) : String(now.getFullYear());
    const evs = hioSeasonEvents(all, ys, s.rule);
    if (evs.length) year = Object.assign(hioMemberYear(mine, evs, s.rule, s.h1Fee, now), { season: ys, fee: _cmFee(evs[0], s), startsOn: s.rule && s.rule.starts, first: { title: evs[0].title, startDate: evs[0].startDate } });
    // Kevin, Dec 18 2026, 6:50 PM Central: the Hole-in-One pot on MGA Home is live at all times: everything paid in for the
    // events so far plus the next event, set back to $0 after a hole-in-one wins it, and never carried into the next year.
    if (evs.length) {
      const side = await ALL(wixData.query('SidePrizes').hasSome('eventId', evs.map(e => e._id))).catch(() => []);
      const aces = side.filter(x => x.type === 'Hole-in-one').map(x => ({ eventId: x.eventId, memberId: (x.winnerMemberIds || [])[0] || null, name: x.winnerNames || '' }));
      const run = hioPotRun(evs, orgLines, aces, s.rule, { today: now.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }) });
      livePot = run.next ? run.next.pot : 0;
    }
  } catch (e) { year = null; }
  return {
    year, potCash: potCollected, potStart: Number(s.rule && s.rule.potStart) || 0, potNow: livePot != null ? livePot : (Number(s.rule && s.rule.potStart) || 0) + potCollected, // Kurt, Dec 17 2026: current HIO pot in plain view
    h1On: s.h1On !== false, h1Fee: nextH1 ? _cmFee(nextH1, s) : (year ? year.fee : Number(s.h1Fee) || 0), skinsPerDay: Number(s.skinsPerDay) || 0,
    inClub: !!(nextH1 && covered.has(nextH1._id)) || (!!h1Mine.length && !(rejoin && rejoin.missed)),
    eventsCharged: covered.size, eventsPaid: new Set(h1Mine.filter(c => c.status === 'collected' || c.status === 'paid_out').map(c => c.forEventId)).size,
    owed: live.filter(c => c.status === 'open').reduce((t, c) => t + (Number(c.amount) || 0), 0),
    lines: mine.slice(0, 25).map(c => ({ type: c.type, eventTitle: c.forEventTitle || c.eventTitle, amount: c.amount, qty: c.qty, rate: c.rate, status: c.status, date: c._createdDate })),
    pot, potCollected, potMembers: new Set(h1Pot.map(c => c.memberId)).size,
    nextEvent: nextEv ? { _id: nextEv._id, title: nextEv.title, startDate: nextEv.startDate, skinsPool, skinsPlayers: new Set(orgLines.filter(c => c.type === 'skins' && c.eventId === nextEv._id).map(c => c.memberId)).size } : null,
    moneyBoxes: _moneyBoxes, moneyBoxNote: _diningRoom,
    rejoin, payment: _CM_PAY, note: '100% of the money goes to the members who signed up and won. Nothing is held back.'
  };
});


/** S-014 item 7 (Kevin, Dec 9 2026): My Season — one row per MGA tournament of the Hole-in-One season (2027 from Jan 9):
 *  signed up, played, Hole-in-One paid, skins paid, amount paid; skipped / not-paid rows flagged; the owe sentence from
 *  hioMemberYear. Read only, the member's own rows only (backend/mySeason.js seasonList). */
export const mySeasonList = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  const member = await requireMe(orgId);
  const s = await _cmSettings(orgId);
  const now = new Date();
  const start = s.rule && s.rule.starts ? new Date(s.rule.starts + 'T00:00:00Z') : null;
  const season = String(start && start > now ? start.getUTCFullYear() : now.getFullYear());
  const y0 = new Date(Date.UTC(Number(season), 0, 1)), y1 = new Date(Date.UTC(Number(season) + 1, 0, 1));
  const evs = (await ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', y0).lt('startDate', y1))).filter(e => e.status !== 'cancelled' && !hrOn(e) && !_isTestEv(e));
  const ids = evs.map(e => e._id);
  const [entries, results, charges, side] = await Promise.all([
    ALL(wixData.query('Entries').eq('memberId', member._id)).then(r => r.filter(x => ids.includes(x.eventId))).catch(() => []),
    ALL(wixData.query('Results').eq('memberId', member._id)).then(r => r.filter(x => ids.includes(x.eventId))).catch(() => []),
    ALL(wixData.query('ClubCharges').eq('memberId', member._id)).catch(() => []),
    ids.length ? ALL(wixData.query('SidePrizes').hasSome('eventId', ids)).catch(() => []) : [],
  ]);
  let year = null, he = [];
  try { he = hioSeasonEvents(evs, season, s.rule); if (he.length) year = hioMemberYear(charges, he, s.rule, s.h1Fee, now); } catch (x) { year = null; }
  // S-015 (Kevin, Dec 9 2026, 2:47 PM): the My Season banner and My Results' red rows come from the check-in dues of the next
  // qualifying tournament (backend/checkIn.js memberDues: hioMemberYear for the Hole-in-One back pay; skins have none).
  const skinsWon = side.filter(p => /^skins/i.test(String(p.type || '')) && Array.isArray(p.winnerMemberIds) && p.winnerMemberIds.includes(member._id))
    .map(p => (p.winnerMemberIds.length > 1 ? { ...p, amount: Math.round((Number(p.amount) || 0) / p.winnerMemberIds.length * 100) / 100 } : p)); // a team's skin is shared by its players
  const first = _seasonList({ events: evs, entries, results, charges, h1Eligible: ev => s.h1On !== false && _cmH1Eligible(ev, s), skinsOffered: ev => _cmSkinsOffered(ev), hioYear: year, now });
  const playedIds = first.rows.filter(r => ['yes', 'WD', 'DQ'].includes(r.played)).map(r => r.eventId);
  const today = now.toISOString().slice(0, 10);
  const target = he.find(e => new Date(e.endDate || e.startDate).toISOString().slice(0, 10) >= today) || null;
  let dues = null, banner = '';
  try {
    dues = memberDues({ seasonEvents: he, target, charges, rule: s.rule, h1Fee: s.h1Fee, h1On: s.h1On !== false, skinsAmount: ev => skinsDue(ev, s.skinsPerDay), playedIds });
    banner = duesSentence(dues, target, he.some(e => new Date(e.endDate || e.startDate).toISOString().slice(0, 10) < today));
  } catch (x) { dues = null; }
  const out = _seasonList({ events: evs, entries, results, charges, h1Eligible: ev => s.h1On !== false && _cmH1Eligible(ev, s), skinsOffered: ev => _cmSkinsOffered(ev), hioYear: year, now, skinsWon, dues });
  return Object.assign({ season, banner, next: target ? { _id: target._id, title: target.title, startDate: target.startDate } : null,
    dues: dues ? { total: dues.total, backTotal: dues.backTotal, why: dues.why, thisHio: dues.thisHio, thisSkins: dues.thisSkins, played: dues.played, qualifying: dues.qualifying } : null }, out);
});

// ---- P1 item 7 (Sterling MGA board plan, Dec 5 2026): MGA Business for members ----
// Each year's budget and actual against budget (month totals of the P&L), only for the years a board member has switched
// "Show to members" on (/board → Treasurer → Budget). The detailed monthly statement stays board-only. Sterling MGA only.
export const mgaBusiness = webMethod(Permissions.SiteMember, async (orgId = DEFAULT_ORG) => {
  await requireMe(orgId);
  if (orgId !== 'sterling-mga') return { budgets: [], docs: [] };
  const mb = (kind) => ALL(wixData.query('MoneyBook').eq('organizationId', orgId).eq('kind', kind).descending('_createdDate')).catch(() => []);
  const [budgets, shows, pnl, bizRows] = await Promise.all([mb('budget'), mb('budget-show'), mb('pnl'), mb(BIZ_KIND)]);
  const on = shownYears(shows);
  // Sterling queue S-004: documents the board switched "Show to members" on (never the others: they do not leave here).
  const shown = shownBizDocs(bizRows, orgId), opened = new Map();
  await Promise.all(shown.map(async r => {
    if (r.minutesId) { const mr = await wixData.get('Minutes', r.minutesId, SA).catch(() => null); const t = mr && mr.organizationId === orgId ? finalMinutesText(mr.notes) : ''; if (t) { opened.set(r._id, { text: t }); return; } }
    if (r.fileUrl) { try { opened.set(r._id, { url: await _bbsMedia.getDownloadUrl(r.fileUrl, 600, r.fileName || undefined) }); return; } catch (e) { /* fall through to the link */ } }
    if (r.url) opened.set(r._id, { url: r.url });
  }));
  return { budgets: latestBudgets(budgets).filter(b => on[b.year]).sort((a, b) => b.year - a.year).map(b => memberBudget(b, pnl)),
    docs: membersBizView(shown, r => opened.get(r._id) || null) };
});

// ---- How-to videos (Kevin, Dec 15 2026): "the MGA players site should have their videos and the MGA Admin should have the
// admin videos." The member (player) videos for the Sterling MGA home; the board's videos are on /board only and never here.
// The files are put in the Media Manager from the repo (branch howto-media, workflow "Media sync"); see backend/howToVideos.js.
export const howToVideos = webMethod(Permissions.SiteMember, async (orgId) => {
  orgId = orgId || DEFAULT_ORG;
  await requireMe(orgId);
  if (orgId !== 'sterling-mga') return { parts: [], total: 0, ready: 0 };
  return _howToList('members');
});
/** A link (good for two hours) to play one member video. */
export const howToVideoLink = webMethod(Permissions.SiteMember, async (key, orgId) => {
  orgId = orgId || DEFAULT_ORG;
  await requireMe(orgId);
  key = String(key || '');
  if (orgId !== 'sterling-mga' || !_HOWTO_MEMBER.some(v => v.key === key)) throw new Error('That video is not on the site.');
  return _howToLink('members', key);
});

/** Kevin, Dec 15 2026 ("send the email to sign up with the one how-to video of how to sign up"): the log-in video plays on the
 *  log-in page before a member has logged in, from the link in the log-in email (?video=log-in) or the button on the page.
 *  Only the log-in video; the other member videos still need a log-in. */
/** The join video (the form) and the membership director's video (her approval page): no log-in, these two only (Kevin, Dec 28 2026). */
export const howToJoinVideo = webMethod(Permissions.Anyone, async (key) => {
  if (!_HOWTO_JOIN.includes(key)) throw new Error('That video is not on the site.');
  return _howToLink('members', key);
});
export const howToLoginVideo = webMethod(Permissions.Anyone, async () => _howToLink('members', 'm-log-in'));

// ---- P1 item 9 (Sterling MGA board plan, Dec 5 2026): test sign-up messages with sample members (board only) ----
// What a sign-up would show two made-up sample members (never real ones): the Sign Up confirmation, in the field and on the
// waitlist, and the skins / Hole-in-One Club charge line (worked out as for a member with nothing paid yet). Nothing is
// saved, charged or sent. /board shows it with the event's reminder messages (boardSignupTest).
export const signupTestPreview = webMethod(Permissions.SiteMember, async (eventId, orgId = DEFAULT_ORG) => {
  orgId = orgId || DEFAULT_ORG;
  const caller = await requireMe(orgId);
  if (!isAdmin(caller)) throw new Error('Board admins only.');
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev || ev.organizationId !== orgId) throw new Error('Event not found.');
  const samples = [{ _id: 'sample-member-1', firstName: 'Sample', lastName: 'Golfer One', chosenTee: 'White', hcp: 14 }, { _id: 'sample-member-2', firstName: 'Sample', lastName: 'Golfer Two', chosenTee: 'Gold', hcp: 21 }];
  const out = [];
  for (const m of samples) {
    let money = '', moneyWait = '';
    try { const q = await _cmQuote(ev, m, true, true, orgId); if (q && q.text) { money = 'Charged: ' + q.text + '. ' + _CM_PAY + '.'; moneyWait = 'You are on the waitlist, so nothing is charged yet. Your skins and Hole-in-One Club choices are saved for when you get in.'; } } catch (e) { money = ''; }
    out.push({ name: m.firstName + ' ' + m.lastName, tee: m.chosenTee, handicap: m.hcp,
      entered: signupConfirmText({ full: false, tee: m.chosenTee, handicap: m.hcp }), waitlist: signupConfirmText({ full: true, waitPos: out.length + 1 }),
      money, moneyWait });
  }
  return { event: { _id: ev._id, title: ev.title }, samples: out };
});
