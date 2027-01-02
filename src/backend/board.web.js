import { fetch as __skFetch } from 'wix-fetch';
import { ciReadPrompt, ciReadParse } from 'backend/checkInRead';
import { canList } from 'backend/publicListing'; // B127 opt-in public event listing
import { loadPublicEvents } from 'backend/publicEventsData'; // B127 piece 2
import { getSecret as __skSecret } from 'wix-secrets-backend';
import { alertKevin as _alertKevin } from 'backend/messageCenter';
import { askBoardCheck as _askCheck } from 'backend/askBoard'; // Ask the Board (Kevin, Dec 15 2026)
import { sendBoardAsk as _sendBoardAsk } from 'backend/askBoardSend';
// Birdie Board Solutions — MGA board admin web methods. Every call checks the signed-in member is a board admin.
import { Permissions, webMethod } from 'wix-web-module';
import wixData, { plain as _plain, Say as _Say, replaceRows as _replaceRows } from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
import { saveCard as _saveCard, saveScore as _saveScore, netFromCards as _netFromCards } from 'backend/cardSave'; // two people scoring one player: both kept
import { currentMember, authentication as _psAuth } from 'wix-members-backend';
import { cleanEmail as _psClean, emailOk as _psEmailOk, newCode as _psNewCode, codeHash as _psHash, canSend as _psCanSend, checkCode as _psCheck, CODE_MINUTES as _PS_MIN } from 'backend/loginCode';
import { sendLoginCodeLive as _psSendCode } from 'backend/messageCenter';
import { PRO_ORG, PRO_AREAS_DEFAULT, PRO_AREA_CHOICES, PRO_VIEW, PRO_MAX, proRowOk, proRowFrom, proFindRow, proCodeEmail, proShopMail, proShopText, proRecipients } from 'backend/proShop'; // pro shop staff log-in (Kevin, Dec 15 2026)
import { invitedByEmail } from 'backend/games';
import { ownEntry, findGroups, askState, addAsk, answerAsk, waiting, joined } from 'backend/groupAccess'; // Kevin, Dec 30 2026: nobody sees a group he did not join
import { readJoin, saveJoin, joinBooks, letIn } from 'backend/groupJoin';
import { myEventsOn, runsByRecord } from 'backend/oneLogin'; // Kevin, Dec 31 2026: one MGA member runs his own trip from his MGA log-in
import { PLATFORM_OWNER_ID, PLATFORM_OWNER, OWNER_BUILD, ownerAudit, auditIfOwner, VIEW_AS_MSG, viewAsOf, viewAsRow, ownerRow, ownerViewSet, consultantScope, consultantAudit } from 'backend/owner';
import { usesClubList, rosterMatcher, typeEligible, sameName as _clSameName, lastKey as _clLastKey } from 'backend/clubList';
import { JOIN_ASK_SOURCE } from 'backend/joinAsk';
import { joinAsksForBoard, decideJoin } from 'backend/joinFlow';
import { rosterCheck } from 'backend/rosterCheck';
import { familyList, familyYears, oldEventRow, seasonList, memberSearch, signupTimeline, familyOf } from 'backend/signupStats';
import { consultantViewAsCheck, viewAsOrgIds } from 'backend/consultant';
import { applyAllowance } from 'backend/handicaps';
import { suggestEventFlights, eventFlightPlan, saveEventStarts, saveFlights, publishResults, ytdBasePoints, winningsSheet, signUpForMember, signupTestPreview, teamHcpRow, teamHcpSaved, saveOwnBallTeam, fillWaitlist } from 'backend/mga.web';
import { recalcHandicapsBylaws } from 'backend/mgaAdmin.web';
import { runSync, syncOverview, upcomingLocks } from 'backend/handicapSync';
import { lockDateFor, lockRuleFor } from 'backend/syncRules';
import { buildSheet, parseSheetText, LOCAL_RULES, DEFAULT_DETAILS, reminderEmail } from 'backend/tournamentSheet';
import { parseFieldText, matchRows } from 'backend/fieldImport';
import { eventPeople as _riPeople, importPreview as _riPreview, importActions as _riActions, parseRoster as _riParse, APPLY_MAX as _riMax } from 'backend/rosterImport';
import { courseHandicap, tournamentHandicap, baseTee, handicapOnTee, hcpNumber as _hcpNum } from 'backend/handicaps';
import { shownYears } from 'backend/budgetView';
import { BIZ_KIND, BIZ_SECTIONS, bizArea, bizSection, cleanBizDoc, finalMinutesText } from 'backend/bizDocs';
import { normDrives } from 'backend/drives';
import { TripSay as _TripSay, TRIP_KINDS as _TRIP_KINDS, tripKind as _tripKind, roundsByDay as _roundsByDay, golfDay as _golfDay, tripDays as _tripDays, teesOf as _teesOf, playsOn as _playsOn, dayName as _dayName } from 'backend/tripCore'; // running a golf trip (Kevin, Dec 31 2026)
import { tripCourse as _tripCourse } from 'backend/tripCourses';
import { deskRead as _deskRead, deskDo as _deskDo, DESK_LOG as _DESK_LOG } from 'backend/tripDesk';
import { teamBallKind } from 'backend/teamBall';
import { teamHandicap, isTeamEvent, ownHandicaps, showsTeamHandicap, normTeamHcpMethod, teamHcpForm, applyTeamHcpForm, teamHcpMethod as _thMethod } from 'backend/teamHandicap';
import { teamHcps, round2 } from 'backend/teamHandicap';
import { ctpOf, ctpUnits, ctpRows, CTP_TYPE } from 'backend/ctp';
import { goldOfferDue, goldOfferDraft, teeChoices, centralToday, ageOn } from 'backend/goldTees';
import { memberTeeFill, importTee } from 'backend/teeFill';
async function _bbsBaseTee(memberId) { try { const SAx = { suppressAuth: true }; const m = memberId ? await wixData.get('Members', memberId, SAx) : null; const org = m && m.organizationId ? await wixData.get('Organizations', m.organizationId, SAx) : null; const ts = (await wixData.query('Tees').limit(1000).find(SAx)).items; return baseTee(ts, m && m.chosenTee, org && org.homeCourse); } catch (err) { return null; } }
import { mediaManager } from 'wix-media-backend';
import { ensureEventMessages, deliveryStatus, playerNumbers, sendMessage, quickSend, audienceCount, orgInfo, sendEmail, sendText, promoMessage, sendPromo } from 'backend/messageCenter';
import { sendLoginEmailLive as _leSend, loginEmailSentTo as _leSentTo } from 'backend/messageCenter';
import { loginEmail as _leText, loginEmailPlan as _lePlan, BATCH as _LE_BATCH } from 'backend/loginEmail'; // one-tap log-in email (Kevin, Dec 15 2026)
import { sendBoardMessageLive as _bmSend, boardMessagesSent as _bmSent, markLoginEmailSent as _bmMarkLogin } from 'backend/messageCenter';
import { boardRecipients as _bmTo, loginInfoMessage as _bmLoginMsg, cleanMessage as _bmClean } from 'backend/boardMessage'; // Message the board (Kevin, Dec 15 2026)
import { stepsFor as _stFor, stepPress as _stPress, stepsReset as _stReset } from 'backend/eventStepsStore'; // the board's step list (Kevin, Dec 29 2026)
import { signupHeld as _signupHeld, SIGNUP_MAIL as _SIGNUP_MAIL } from 'backend/signupHold';
import { fillPlayer, resultsMessage, pairingsMessage, suggestedMessages, fieldMessage, courseAlertMessage, chargeListMessage } from 'backend/messages';
import { detectFlags, extractActions, eventForMonth, minutesEmail } from 'backend/minutes';
import { buildCards, PAPERS, playingHandicap } from 'backend/scorecards';
import { skinTeams, computeSkins, skinGames } from 'backend/skins';
import { parseQuery, matchEvents, FIND_CHIPS, dateFromFileName } from 'backend/find';
import { skinsPrice, skinsSplit, skinsShare, skinsCharged, skinsDays, skinsOn, numberList, setupDiff, pageDiff, setupEffects, setupProblems, placePoints, isTeamMatch, ryderNumbers, usd } from 'backend/eventSetup'; // every number of an event comes from its set-up (Kevin, Dec 31 2026)
import { logSetup, setupLog } from 'backend/setupLog';
import { ryderPageNumbers, cupPage } from 'backend/ryderPoints';
import { storePagesOf } from 'backend/storePages';
import { knownFormat, formatInfo, formatNote, SCORE_WORDS } from 'backend/golfFormats'; // the format box (Kevin, Jan 1 2027)
import { groupFormats, keepFormat, groupLookUp } from 'backend/formatBook';
import { poyStandings, scoringDays, combineDayScores, playoffPlacesFor } from 'backend/results';
import { isFinalSeason, finalStandings } from 'backend/finalSeason'; // closed seasons: the MGA's final list is the record (Kevin, Dec 31 2026)
import { hioRule, hioFee, hioEligible, hioSeasonEvents, hioMemberYear, hioCheckInPlan, hioPotRun, seasonOf as hioSeason } from 'backend/hioClub';
import { memberDues, skinsDue, money as ciMoney } from 'backend/checkIn';
import { howToList as _howToList, howToLink as _howToLink } from 'backend/howToMedia';
import { BOARD_VIDEOS as _HOWTO_BOARD } from 'backend/howToVideos';
import { horseRaceStandings } from 'backend/horserace';
// SA-18 (APPROVED BY KEVIN Dec 21 2026): scoring locked until sign-up is closed and 5 minutes before the tee time (Sterling MGA
// events only; board tests stay open). backend/scoringTime.js
import { scoringState as _scState, assertScoringOpen as _scAssert, applyChange as _scChange } from 'backend/scoringTime';
import { isBoardTest as _isBoardTest, testRecipient as _testRecipient, fbOrderIsTest as _fbOrderIsTest } from 'backend/testEvent'; // Kevin, Dec 17 2026: board test events
/** A board test event's pro shop / club mail goes to the board member in Events.testRouteTo (James Lashbrook for the Test 2027 MGA
 *  Masters), never to the pro shop or the club; no texts. Any other event: the pro as given. */
async function _proFor(ev, pro) {
    if (!_isBoardTest(ev)) return pro;
    const m = ev.testRouteTo ? await wixData.get('Members', ev.testRouteTo, SA).catch(() => null) : null;
    const t = _testRecipient(ev, m);
    return { name: t.name, email: t.email, cell: '', test: true };
}
import { electionBoardView, electionSave, electionNomineeAction, electionAnnounce } from 'backend/messageCenter';

// Plus handicaps are stored as negatives (-3.7) but golfers write them "+3.7". Display only.
const hcpTxt = x => { if (x === null || x === undefined || x === '') return x; const n = Number(x); return isFinite(n) && n < 0 ? '+' + Math.abs(n) : x; };

const SA = { suppressAuth: true };
const ORG = 'sterling-mga';
const ALL = async (q) => { let r = await q.limit(1000).find(SA); let items = r.items; while (r.hasNext()) { r = await r.next();
        items = items.concat(r.items); } return items; };
const orgOf = async (id) => (id ? await wixData.get('Organizations', id, SA).catch(() => null) : null);
const lastFirst = m => `${m.lastName || ''}, ${m.firstName || ''}`;

// ---------- Board roles: who can change what ----------
// Every board action names itself when it calls admin(fn). AREA_OF says which area it belongs to;
// 'view' is open to any board officer. Anything not listed needs full access, so new actions start locked.
const AREA_LABEL = { events: 'events', field: 'the field', flights: 'flights and pairings', handicaps: 'handicaps and GHIN', scores: 'scores and results', messages: 'member messages', money: 'money', minutes: 'minutes', members: 'membership requests', roles: 'board roles', all: 'this' };
const AREAS = ['events', 'field', 'flights', 'handicaps', 'scores', 'messages', 'money', 'minutes', 'members'];
const AREA_OF = {
    view: 'boardHioPot boardHowTo boardHowToLink boardBizDocs boardYtd boardCardPhotos boardEventCardPhotos boardMoneyNotice boardInit boardField boardMemberSearch boardScores boardPreviewResults boardContacts boardNewsList boardSyncOverview boardSheetOptions boardSheetPreview boardParseSheet boardFieldImportPreview boardEventTees boardCourseTees boardFieldCsv boardMessages boardMessagePreview boardScorecards boardCourseHoles boardSkins boardQuickActions boardTellKevin boardChatThreads boardChatUnread boardChatThread boardPromos boardChargeList boardMinutesList boardMinutesCheck boardPostedSheets boardFind boardHorseRace boardMatchResultFiles boardRoles boardMembershipRequests boardMoney boardClubMoney boardClubMoneyCsv boardH1CheckIn boardCheckInSheet boardQuickTickSheet boardQuickTickState boardLastYear boardClubList boardEventMinutes boardMinutesSearch boardGoldTees boardMemberTee boardHcpAdjust boardSignupTest boardHandicapsLoaded boardCtp boardRosterCheck boardSignupStats boardEventChanges boardSetupLog',
    events: 'boardClubListSave boardSaveEvent boardSetHandbook boardToggleAction boardSaveCourseHoles boardSaveTee boardSetH1Eligible',
    field: 'boardSignUpMember boardUpdateEntry boardAddEntry boardRemoveEntry boardFieldImport boardSetTee boardLockAllTees',
    flights: 'boardSuggestFlights boardFlightPlan boardSaveStarts boardSaveFlights boardSendToPro',
    handicaps: 'boardHcpAdjustSave boardMemberTeeSave boardGoldAnswer boardAssignHandicap boardRecalcHandicaps boardSendHandicaps boardSyncNow boardSaveCutoffDefault',
    scores: 'boardScoringTime boardCtpSave boardSaveScores boardPublishResults boardSetSkins boardReadSkinsList boardSaveHoleScores boardPublishSkins boardSaveCardPrefs boardSetResultsPdf boardHorseRaceReset boardHorseRaceSave boardHorseRaceRelease',
    messages: 'boardSaveMessage boardDeleteMessage boardSendMessageNow boardQuickDraft boardQuickSend boardPostNews boardSavePromo boardDeletePromo boardUploadFlyer boardPromoDraft boardSendPromo boardCancelPromoMessage boardEventEmail boardChatReply boardSaveContact',
    money: 'boardH1CheckInSave boardCheckInSave boardQuickTick boardSendChargeList boardSaveMoney boardImportPnl boardClubMoneySet boardClubMoneyAdjust boardClubMoneySettingsSave boardHioAceSave boardHioDrawSet',
    minutes: 'boardSaveMinutes boardApproveMinutes boardDeleteMinutes boardSendMinutes boardAgendaSave boardAgendaItem boardAgendaFile boardMeetingSave boardMeetingFinal',
    members: 'boardDecideMembership',
    roles: 'boardSaveRoles boardProShopSave'
};
AREA_OF.view += ' boardProShopList boardProShopHome';
AREA_OF.view += ' boardSteps boardStepDo boardStepsReset'; // each press checks whose job it is (backend/eventSteps.js)
const AREA_BY_FN = {};
for (const [area, list] of Object.entries(AREA_OF))
    for (const fn of list.split(' ')) AREA_BY_FN[fn] = area;
const _OWN_ROWS = new WeakSet(); // the platform owner's board row for this call (never saved)
const _PRO_ROWS = new WeakSet(); // a pro shop staff row for this call (Kevin, Dec 15 2026)
const _VA_ROWS = new WeakSet(); // the row the owner is viewing as, for this call: view only
const _VA_WRITES = ['boardTellKevin', 'boardStepDo', 'boardStepsReset']; // listed under 'view' but they save or send something
function _vaNoWrite(m) { if (m && _VA_ROWS.has(m)) throw new Error(VIEW_AS_MSG); }
function areasOf(m) {
    if (_OWN_ROWS.has(m)) return ['all'];
    if (_PRO_ROWS.has(m)) return (Array.isArray(m.boardAreas) && m.boardAreas.length ? m.boardAreas : PRO_AREAS_DEFAULT).filter(a => a !== 'all' && a !== 'roles' && AREAS.includes(a));
    if (Array.isArray(m.boardAreas)) return m.boardAreas.includes('all') ? ['all'] : m.boardAreas.filter(a => AREAS.includes(a));
    return String(m.role || '').toLowerCase() === 'owner' ? ['all'] : [];
}

function canDo(m, area) { const a = areasOf(m); return area === 'view' || a.includes('all') || (area !== 'roles' && a.includes(area)); }

async function admin(fn) {
    const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
    if (!wm) throw new Error('Please log in.');
    const email = (wm.loginEmail || '').toLowerCase();
    let r = await wixData.query('Members').eq('organizationId', ORG).eq('wixMemberId', wm._id).find(SA);
    if (!r.items.length && email) r = await wixData.query('Members').eq('organizationId', ORG).eq('email', email).find(SA);
    let m = r.items[0];
    const _isOwn = wm._id === PLATFORM_OWNER_ID; // platform owner (Kevin): every board permission, keyed on his Wix member ID
    if (_isOwn) { if (!m) m = (await wixData.get('Members', PLATFORM_OWNER.membersRowId, SA).catch(() => null)) || { _id: PLATFORM_OWNER.membersRowId, organizationId: ORG, firstName: 'Kevin', lastName: 'Squyres', role: 'admin' };
        // View as (Dec 3 2026): while the owner is viewing as someone, the board answers as that person, with that person's
        // board areas, and changes nothing. Someone who is not a Sterling board member gets what that person would get.
        const _va = viewAsOf(m);
        if (_va) {
            const t = await viewAsRow(m, ORG);
            if (!t || !['admin', 'board', 'owner'].includes(String(t.role || '').toLowerCase())) { const e = new Error('Board admins only.'); e.viewAs = _va; throw e; }
            if (fn && ((AREA_BY_FN[fn] || 'all') !== 'view' || _VA_WRITES.includes(fn))) throw new Error(VIEW_AS_MSG);
            _VA_ROWS.add(t);
            return t;
        }
        _OWN_ROWS.add(m); }
    // Pro shop staff (Kevin, Dec 15 2026: "casey and kelly have their admin login also so they can adjust flights, pairings,
    // times, etc on morning of as well as print score cards"). Their rows sit under organizationId PRO_ORG, so no member list,
    // sign-up, standings or member email ever counts them. They reach the tournament screens only (PRO_VIEW) and change only
    // the areas on their row (flights, pairings and tee times to start). Rules: backend/proShop.js.
    if (!_isOwn && (!m || !['admin', 'board', 'owner'].includes(String(m.role || '').toLowerCase()))) {
        let pr = await wixData.query('Members').eq('organizationId', PRO_ORG).eq('wixMemberId', wm._id).find(SA);
        if (!pr.items.length && email) pr = await wixData.query('Members').eq('organizationId', PRO_ORG).eq('email', email).find(SA);
        const p = pr.items.find(proRowOk);
        if (p) {
            if (!fn) throw new Error('The pro shop sees the tournament screens only: rules, flights and tee times, and scorecards.');
            if ((AREA_BY_FN[fn] || 'all') === 'view' && !PRO_VIEW.includes(fn)) throw new Error('The pro shop sees the tournament screens only: rules, flights and tee times, and scorecards.');
            if (!p.wixMemberId) { p.wixMemberId = wm._id; await wixData.update('Members', p, SA).catch(() => null); }
            // The board's screens read the caller's club from organizationId: hand them a copy that says Sterling (never saved).
            m = Object.assign({}, p, { organizationId: ORG, proShopRowId: p._id });
            _PRO_ROWS.add(m);
        }
    }
    if (!m || (!_isOwn && !_PRO_ROWS.has(m) && !['admin', 'board', 'owner'].includes(String(m.role || '').toLowerCase()))) throw new Error('Board admins only.');
    if (fn) {
        const area = AREA_BY_FN[fn] || 'all';
        if (_isOwn && area !== 'view') await ownerAudit(fn, m.organizationId || ORG, 'MGA board action', '');
        if (!canDo(m, area)) throw new Error(`🔒 ${m.boardTitle || 'Your board role'} can't change ${AREA_LABEL[area] || 'this'}. Kurt can change what each officer handles on the Board & roles page.`);
    }
    return m;
}
// Each export calls webMethod directly (Wix only exposes web methods written as `export const x = webMethod(...)`).

export const boardInit = webMethod(Permissions.SiteMember, async () => {
    await admin('boardInit');
    return (async () => {
        const m = await admin('boardInit');
        const [events, tables, courses] = await Promise.all([
            ALL(wixData.query('Events').eq('organizationId', ORG).descending('startDate')),
            ALL(wixData.query('PointsTables').eq('organizationId', ORG)), ALL(wixData.query('Courses')),
        ]);
        const org = await orgOf(m.organizationId);
        events.forEach(e => { e.cutoff = lockDateFor(e, org);
            e.cutoffFrom = lockRuleFor(e, org).from; });
        const club = await _cmbSettings(), extra = await _setupExtras(events, club); events.forEach((e, i) => Object.assign(e, extra[i]));
        return { me: { name: `${m.firstName} ${m.lastName}`, title: m.boardTitle || '', areas: areasOf(m), allAreas: AREAS, proShop: _PRO_ROWS.has(m) }, org: { _id: org ? org._id : m.organizationId, title: org ? org.title : '', clubWebsite: org ? org.clubWebsite : null, logoUrl: org ? (org.logoUrl || null) : null, primaryColor: org ? (org.primaryColor || null) : null, accentColor: org ? (org.accentColor || null) : null, handicapLock: (org && org.settings && org.settings.handicapLock) || 'tuesday', handicapLockTime: (org && org.settings && org.settings.handicapLockTime) || '12:00' }, events, clubPrices: { skinsPerDay: club.s.skinsPerDay, h1On: club.s.h1On !== false }, pointsTables: tables.map(t => ({ _id: t._id, title: t.title, places: t.places || [] })), courses: courses.map(c => ({ _id: c._id, title: c.title, club: c.club, website: c.website || null, phone: c.phone || null })) };
    })();
});

/** What the event form shows beside the saved row: whether it counts for the Hole-in-One Club and at what fee, and a Ryder Cup's numbers
 *  that still live on its page (shown so the board can save them on the event). */
async function _setupExtras(events, club) {
    club = club || await _cmbSettings();
    return Promise.all((events || []).map(async e => { const r = isTeamMatch(e) && !ryderNumbers(e) ? await ryderPageNumbers(e).catch(() => null) : null;
        const po = playoffPlacesFor(e.organizationId, e.startDate, e.details || {}, {});
        return { setup: { club: { skinsPerDay: club.s.skinsPerDay, h1Fee: hioFee({ season: e.season, startDate: e.startDate }, club.s.rule, club.s.h1Fee), h1On: club.s.h1On !== false }, playoff: { money: po.money, points: po.points }, ...(isTeamMatch(e) ? { cupPage: cupPage(e) } : {}), hio: _cmbEligible(e, club.s), hioFee: hioFee(e, club.s.rule, club.s.h1Fee), hioFrom: e.details && e.details.h1Fee != null && e.details.h1Fee !== '' ? 'event' : 'club', skins: skinsPrice(e, club.s.skinsPerDay), ...(r ? { ryderPage: r } : {}) } }; }));
}
const EVENT_FIELDS = ['minDrives', 'title', 'season', 'startDate', 'endDate', 'courseId', 'courseName', 'startType', 'startTime', 'entryFee', 'fieldLimit', 'teamSize', 'format', 'partnerHandicapLimit', 'handicapAllowance', 'signupOpens', 'deadline', 'pointsTable', 'participationPoints', 'countsForPOY', 'h1Eligible', 'guestsAllowed', 'onlineSignup', 'teeRule', 'visibility', 'liveBoard', 'description', 'status', 'handicapLockRule', 'handicapLockTime', 'handicapLockDate', 'details'];
/** The event row as it would be saved: the form's fields over what is there. A setting the form did not send is kept, never dropped. */
function _mergeEvent(was, ev) {
        const row = was ? Object.assign({}, was) : { organizationId: ORG, feeHandling: 'club account' };
        const old = was && was.details && typeof was.details === 'object' ? was.details : {};
        for (const k of EVENT_FIELDS)
            if (k in ev) row[k] = ev[k];
        if (ev.details && typeof ev.details === 'object') {
            row.details = Object.assign({}, old, ev.details);
            if (row.details.skins !== 'both') delete row.details.skinsGrossPct;
            if (ev.details.points !== undefined) row.details.points = numberList(ev.details.points);
            if (ev.details.hrPrizes !== undefined) row.details.hrPrizes = numberList(ev.details.hrPrizes);
        }
        if ('minDrives' in ev) row.minDrives = normDrives(ev.minDrives); // Kevin, Dec 5 2026: minimum drives per player
        if ('teamHcpMethod' in ev) row.details = Object.assign({}, (row.details && typeof row.details === 'object') ? row.details : {}, { teamHcpMethod: normTeamHcpMethod(ev.teamHcpMethod) }); // Kevin, Dec 7 2026: team handicap method
        // Event logo (Kevin's design rule: a logo per event; no logo = the club logo). Same check as groupSaveEvent.
        if (ev.logoUrl !== undefined) { const lu = String(ev.logoUrl || '').trim(); if (lu && !/^https:\/\/static\.wixstatic\.com\/media\//.test(lu)) throw new Error('Upload the logo picture first.'); row.logo = lu.slice(0, 500); row.logoUrl = row.logo; }
        for (const k of ['startDate', 'endDate', 'signupOpens', 'deadline', 'handicapLockDate'])
            if (row[k]) row[k] = new Date(row[k]);
        if (!row.season && row.startDate) row.season = row.startDate.getFullYear();
        row.unit = (row.teamSize || 1) > 1 ? 'team' : 'player';
        return row;
}
/** What is already charged, posted or picked for an event: the facts a change is checked against. */
async function _setupFacts(ev) {
    if (!ev || !ev._id) return {};
    const [entries, lines, flights] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', ev._id)), ALL(wixData.query('ClubCharges').eq('forEventId', ev._id).ne('status', 'void')).catch(() => []), ALL(wixData.query('Flights').eq('eventId', ev._id)).catch(() => [])]);
    const by = {}; for (const v of skinsCharged(ev, lines).values()) by[v] = (by[v] || 0) + 1;
    return { players: entries.filter(e => e.status === 'entered').length, skinsPaid: Object.keys(by).map(k => ({ perDay: Number(k), n: by[k] })), hioPaid: new Set(lines.filter(l => /^h1_(event_fee|back_pay)$/.test(l.type)).map(l => l.memberId)).size,
        feeCharged: entries.filter(e => e.feeCharged).length, resultsAt: ev.resultsPublishedAt || null, skinsAt: ev.skinsPublishedAt || null, ownFlights: flights.filter(f => f.tieRule || f.grossPointsPlaces || f.netPointsPlaces || f.grossMoneyPlaces || f.netMoneyPlaces).length };
}
/** An older event as it already behaves: blanks read as the rule in use, so opening and saving it is not listed as a change. */
function _asForm(was, tables, club) {
    if (!was) return null;
    const d = Object.assign({}, DEFAULT_DETAILS, { payoutSplit: [65, 35], skins: 'none', skinsEntry: 'optin', skinsAllowance: 100, skinsCarryover: false, horseRace: false, teeSelection: 'player', payoutSplitNote: undefined, waitlist: true, waitlistFill: 'whole', fieldCounts: 'teams', teamHcpMethod: 'pct' }, was.details || {});
    if (!(was.details || {}).poyPlaces && (was.details || {}).poyPlaces !== 0) delete d.poyPlaces;
    delete d.payoutSplitNote;
    if (d.points === undefined) d.points = placePoints(was, tables).places;
    const po = playoffPlacesFor(was.organizationId, was.startDate, d, {}); if (d.moneyPlayoffPlaces == null) d.moneyPlayoffPlaces = po.money; if (d.pointsPlayoffPlaces == null) d.pointsPlayoffPlaces = po.points;
    const o = { handicapLockRule: 'default', handicapLockTime: '12:00', partnerHandicapLimit: 8, startType: 'shotgun', teeRule: 'by age', teamSize: 1, onlineSignup: false, guestsAllowed: false }, out = Object.assign({}, was, { details: d });
    for (const k of Object.keys(o)) if (out[k] === undefined || out[k] === null || out[k] === '') out[k] = o[k];
    if (!out.endDate) out.endDate = out.startDate;
    if (typeof out.h1Eligible !== 'boolean') out.h1Eligible = _cmbEligible(was, club);
    return out;
}
const _setupBy = m => ((m.firstName || '') + ' ' + (m.lastName || '')).trim() || 'The board';
/** Before a save (Kevin, Dec 31 2026): what would change, from what to what, and what it touches. Nothing is written. */
export const boardEventChanges = webMethod(Permissions.SiteMember, async (ev) => {
    await admin('boardEventChanges');
    return _plain((async () => {
        const was = ev && ev._id ? await wixData.get('Events', ev._id, SA) : null, row = _mergeEvent(was, ev || {});
        const [tables, club, facts] = await Promise.all([ALL(wixData.query('PointsTables').eq('organizationId', ORG)), _cmbSettings(), _setupFacts(was)]);
        const changes = setupDiff(_asForm(was, tables, club.s), was ? _asForm(row, tables, club.s) : row, { tables });
        return { isNew: !was, changes, effects: was ? setupEffects(changes, row, facts, club.s) : [], problems: ev && ev.details ? setupProblems(row, club.s) : [] };
    })());
});
/** The change record of an event's set-up, newest first; no event = the club's prices. */
export const boardSetupLog = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardSetupLog');
    if (!eventId) return setupLog('club-' + ORG);
    const ev = await wixData.get('Events', String(eventId), SA).catch(() => null);
    if (!ev || ev.organizationId !== ORG) throw new Error('Event not found.');
    return setupLog(ev._id);
});
export const boardSaveEvent = webMethod(Permissions.SiteMember, async (ev) => {
    const me = await admin('boardSaveEvent');
    return (async () => {
        const was = ev._id ? await wixData.get('Events', ev._id, SA) : null, row = _mergeEvent(was, ev);
        const club = await _cmbSettings();
        if (ev.details) { const bad = setupProblems(row, club.s).filter(p => p.level === 'stop'); if (bad.length) throw new Error('Not saved. ' + bad.map(p => p.text).join(' ')); }
        const tables = await ALL(wixData.query('PointsTables').eq('organizationId', ORG));
        const saved = row._id ? await wixData.update('Events', row, SA) : await wixData.insert('Events', row, SA);
        // Every change is kept with who made it, when, and from what to what (Kevin, Dec 31 2026: "a way that we can track things and change things").
        const logged = await logSetup({ eventId: saved._id, title: saved.title, organizationId: saved.organizationId, by: _setupBy(me), where: 'Event set-up', made: !was, changes: setupDiff(_asForm(was, tables, club.s), was ? _asForm(saved, tables, club.s) : saved, { tables }) });
        // Cutoff moved later than now: unlock the field so the next pull updates handicaps again.
        const org = await orgOf(saved.organizationId);
        const cutoff = lockDateFor(saved, org);
        let unlocked = 0;
        if (cutoff > new Date()) {
            const locked = await ALL(wixData.query('Entries').eq('eventId', saved._id).eq('handicapLocked', true));
            for (const e of locked) { e.handicapLocked = false;
                e.handicapLockedAt = null;
                await wixData.update('Entries', e, SA);
                unlocked++; }
        }
        let messages = 0;
        try { messages = (await ensureEventMessages(saved._id)).length; } catch (e) { /* drafts are a convenience; never block the save */ }
        let waitlist = null; try { waitlist = await fillWaitlist(saved._id); } catch (err) { waitlist = null; } // Kevin, Dec 15 2026: a bigger field lets the wait list in
        return { ...saved, cutoff, cutoffFrom: lockRuleFor(saved, org).from, unlocked, messages, waitlist, logged, ...(await _setupExtras([saved]))[0] };
    })();
});

/** A player who comes with no GHIN index and no handicap plays to 36 (the max) until the board accepts or changes it. */
const DEFAULT_HCP = 36,
    DEFAULT_SRC = 'default 36';

function withDefaultHandicap(e, index) {
    if (index != null || e.indexUsed != null) return false;
    if (e.tournamentHandicap != null && e.tournamentHandicap !== '') return false;
    e.tournamentHandicap = DEFAULT_HCP;
    e.handicapSource = DEFAULT_SRC;
    return true;
}
export const boardField = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardField');
    return (async () => {
        const [entries, hcps] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', eventId).ascending('playerName')), ALL(wixData.query('Handicaps').eq('organizationId', ORG))]);
        const h = new Map(hcps.map(x => [x.memberId, x]));
        for (const e of entries) { // no GHIN and no handicap given: every event defaults him to 36 until the board accepts or changes it
            if (['cancelled'].includes(e.status)) continue;
            if (withDefaultHandicap(e, (h.get(e.memberId) || {}).index ?? null)) await wixData.update('Entries', e, SA);
        }
        const ev = await wixData.get('Events', eventId, SA).catch(() => null), th = new Map();
        // Member's assigned tee (Kevin, Dec 13 2026): a sign-up with no tee takes the tee on the member's record (backend/teeFill.js).
        // The tee only: a handicap already on the sign-up is not reworked here.
        try {
            if (ev && entries.some(e => e.memberId && !e.teeChoice && e.status !== 'cancelled')) {
                const [mem, tees] = await Promise.all([ALL(wixData.query('Members').eq('organizationId', ORG)), eventTeesFor(ev)]);
                for (const x of memberTeeFill(entries, new Map(mem.map(m => [m._id, m])), tees)) { x.entry.teeChoice = x.tee; await wixData.update('Entries', x.entry, SA); }
            }
        } catch (e) {}
        // Team handicap (Kevin, Dec 7 2026): each team entry carries its team's number and working (backend/teamHandicap.js).
        if (showsTeamHandicap(ev)) for (const e of entries) if (e.teamId && !th.has(e.teamId)) th.set(e.teamId, teamHandicap(teamHcps(entries.filter(x => x.teamId === e.teamId && (x.status === 'entered' || x.status === 'WD'))), ev));
        return entries.map(e => ({ ...e, index: (h.get(e.memberId) || {}).index ?? null, competition: (h.get(e.memberId) || {}).competitionHandicap ?? null, teamHcp: e.teamId && th.has(e.teamId) ? { value: th.get(e.teamId).value, text: th.get(e.teamId).text } : null }));
    })();
});

const ENTRY_FIELDS = ['status', 'feeCharged', 'flightNumber', 'teeTime', 'startingHole', 'teamId', 'tournamentHandicap', 'isCaptain', 'waitlistPosition', 'skins'];
export const boardUpdateEntry = webMethod(Permissions.SiteMember, async (entryId, changes) => {
    await admin('boardUpdateEntry');
    return (async () => {
        const e = await wixData.get('Entries', entryId, SA);
        const before = e.status;
        for (const k of ENTRY_FIELDS)
            if (k in changes) e[k] = changes[k];
        if (changes.status === 'NS') await wixData.insert('NoShowLog', { organizationId: ORG, memberId: e.memberId, eventId: e.eventId, date: new Date(), kind: 'no-show' }, SA);
        const wasIn = ['entered', 'waitlist'].includes(before);
        const saved = await wixData.update('Entries', e, SA);
        if (wasIn && 'status' in changes && changes.status !== before) { try { saved.waitlist = await fillWaitlist(e.eventId); } catch (err) {} } // Kevin, Dec 15 2026: a spot that opens before the event day goes to the wait list
        return saved;
    })();
});

/** A player with no GHIN handicap plays to a handicap the board picks (or accepts the default 36) — a whole number, 0 to 36. */
export const boardAssignHandicap = webMethod(Permissions.SiteMember, async (entryId, hcp) => {
    await admin('boardAssignHandicap');
    return (async () => {
        const e = await wixData.get('Entries', entryId, SA);
        const n = hcp === '' || hcp == null ? NaN : Number(hcp);
        if (!Number.isInteger(n) || n < 0 || n > 36) throw new Error('Pick a handicap from 0 to 36.');
        e.tournamentHandicap = n;
        e.handicapSource = 'assigned by the board';
        e.handicapLocked = true;
        e.handicapLockedAt = new Date();
        return wixData.update('Entries', e, SA);
    })();
});

export const boardAddEntry = webMethod(Permissions.SiteMember, async (eventId, memberId, guestName, teamId) => {
    await admin('boardAddEntry');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        const m = memberId ? await wixData.get('Members', memberId, SA) : null;
        const h = m ? (await wixData.query('Handicaps').eq('memberId', m._id).descending('asOf').limit(1).find(SA)).items[0] : null;
        const row = {
            organizationId: ORG,
            eventId,
            memberId: m ? m._id : null,
            playerName: m ? lastFirst(m) : null,
            guestName: m ? null : guestName,
            isGuest: !m,
            teamId: teamId || null,
            signedUpAt: new Date(),
            status: 'entered',
            feeOwed: ev.entryFee || 0,
            feeCharged: false,
            // P1 item 2 (Dec 5 2026): was the Competition Handicap itself; now the Tournament Handicap (the lower of his
            // Course Handicap and Competition Handicap, plus any adjustment) on his own tee at the home course.
            tournamentHandicap: null,
            addedByBoard: true,
        };
        if (m && h) {
            const allTees = await ALL(wixData.query('Tees').eq('courseId', 'sterling'));
            const base = baseTee(allTees, m.chosenTee, 'sterling');
            const n = base ? handicapOnTee(h.index ?? null, h.competitionHandicap ?? null, h.adjustment || 0, base, base) : null;
            row.tournamentHandicap = n ? n.play : (h.competitionHandicap ?? null);
            if (n && base) { row.teeChoice = base.title; row.courseHandicapUsed = n.ch; }
        }
        withDefaultHandicap(row, h ? h.index ?? null : null);
        return wixData.insert('Entries', row, SA);
    })();
});

/* P1 item 5 (Sterling MGA board plan, Dec 5 2026): a board admin signs a member (or a two-man / three-man team) up on the
   member's behalf, with the same rules and checks as the member's own Sign Up (mga.web.js signUpForMember). */
export const boardSignUpMember = webMethod(Permissions.SiteMember, async (eventId, memberId, partnerIds) => {
    const me = await admin('boardSignUpMember');
    return signUpForMember(eventId, memberId, Array.isArray(partnerIds) ? partnerIds.filter(Boolean) : [], me.organizationId || ORG, null, {});
});

export const boardRemoveEntry = webMethod(Permissions.SiteMember, async (entryId) => { await admin('boardRemoveEntry'); return (async () => { const e = await wixData.get('Entries', entryId, SA);
        e.status = 'cancelled'; const saved = await wixData.update('Entries', e, SA);
        try { saved.waitlist = await fillWaitlist(e.eventId); } catch (err) { /* removed; the next player can be moved in by hand */ } // Kevin, Dec 15 2026
        return saved; })(); });

export const boardMemberSearch = webMethod(Permissions.SiteMember, async (q) => {
    await admin('boardMemberSearch');
    return (async () => {
        const s = String(q || '').trim();
        if (s.length < 2) return [];
        const r = await wixData.query('Members').eq('organizationId', ORG).contains('lastName', s).or(wixData.query('Members').eq('organizationId', ORG).contains('firstName', s)).limit(25).find(SA);
        return r.items.map(m => ({ _id: m._id, name: lastFirst(m), active: m.active !== false }));
    })();
});

/** Scores entry grid: one line per player or team with any gross already entered. */
export const boardScores = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardScores');
    return (async () => {
        const [entries, scores, ev] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'WD', 'DQ', 'NS'])), ALL(wixData.query('Scores').eq('eventId', eventId)), wixData.get('Events', eventId, SA).catch(() => null)]);
        const nDays = Math.max(scoringDays(ev), ...scores.map(x => Number(x.day) || 1));
        const units = new Map();
        for (const e of entries) {
            const key = e.teamId || e._id;
            if (!units.has(key)) { let s = scores.find(x => (x.teamId || x.entryId) === key || x.entryId === e._id);
                // Two-day events (Kevin, Dec 16 2026: "Fix it"): a Gross box for each day; gross and net are the days added up.
                if (nDays > 1) s = combineDayScores(scores.filter(x => (x.teamId || x.entryId) === key || x.entryId === e._id), nDays);
                units.set(key, { key, entryId: e._id, names: [], players: [], flight: e.flightNumber, status: e.status, handicap: e.tournamentHandicap, gross: s ? s.gross : null, net: s ? s.net : null, nDays,
                    days: nDays > 1 ? Array.from({ length: nDays }, (_, i) => { const d = s && s.perDay ? s.perDay[i] : null; return { day: i + 1, gross: d ? d.gross : null, net: d ? d.net : null }; }) : null }); }
            units.get(key).names.push(e.playerName || e.guestName);
            units.get(key).players.push({ entryId: e._id, name: e.playerName || e.guestName || '', status: e.status, hcp: e.tournamentHandicap, teamHcpSet: e.teamHcpSet }); // P1 item 4 (Dec 5 2026): WD / No Show per player
        }
        // Team handicap box (Kevin, Dec 7 2026): worked out by the site, shown beside the team's Gross box (net = gross − team handicap).
        if (ownHandicaps(ev)) for (const u of units.values()) { if (u.players.length) { u.ownNet = true; u.hcps = u.players.map(p => (p.hcp == null || p.hcp === '' ? null : p.hcp)); } }
        if (showsTeamHandicap(ev)) for (const u of units.values()) { if (!entries.some(x => x.teamId && x.teamId === u.key)) continue;
            const th = teamHandicap(teamHcps(u.players.filter(p => p.status === 'entered' || p.status === 'WD'), p => p.hcp), ev); u.teamHcp = { value: th.value, text: th.text, total: th.total, method: th.method }; }
        return [...units.values()].sort((a, b) => (a.flight || 0) - (b.flight || 0) || String(a.names[0]).localeCompare(String(b.names[0])));
    })();
});

/** Save gross scores; net = gross − tournament handicap (with the event's allowance for team formats). */
export const boardSaveScores = webMethod(Permissions.SiteMember, async (eventId, rows) => {
    await admin('boardSaveScores');
    return _plain((async () => {
        const ev = await wixData.get('Events', eventId, SA);
        const me = await admin();
        for (const d of new Set((rows || []).filter(r => !(r.gross === null || r.gross === '' || r.gross === undefined)).map(r => Math.max(1, Math.round(Number(r.day) || 1))))) _scAssert(ev, d); // SA-18
        let saved = 0; const conflicts = [];
        for (const r of rows) {
            if (r.gross === null || r.gross === '' || r.gross === undefined) continue;
            const e = await wixData.get('Entries', r.entryId, SA);
            // Team events (Kevin, Dec 7 2026): the TEAM's handicap (e.g. Santa's Revenge 25% of the team total), not one player's x the allowance.
            const th = await teamHcpRow(ev, e);
            const hcp = th ? th.value : (ev.handicapAllowance ? applyAllowance(e.tournamentHandicap, ev.handicapAllowance) : e.tournamentHandicap);
            const gross = Number(r.gross);
            // Two-day events (Kevin, Dec 16 2026: "Fix it"): each day is its own row (-d1-, -d2-); results add them up.
            const day = Math.max(1, Math.min(scoringDays(ev), Math.round(Number(r.day) || 1)));
            const id = `${eventId}-d${day}-${e.teamId || e._id}`;
            // Own-ball pairs (Modified Pinehurst, best ball, shamble): the net is each hole's lowest net, so it is typed or comes from
            // the hole-by-hole cards, never gross minus both handicaps. A total saved again unchanged keeps the cards behind it.
            const own = !!(th && th.own), num = v => (v === '' || v === null || v === undefined || !isFinite(Number(v)) ? null : Number(v)), typedNet = own ? num(r.net) : null;
            // Kevin, Dec 29 2026: every box on the screen is sent, so a box nobody touched (was, wasNet) never puts an older score back, and
            // two different corrections of one score are both shown. Cards already in for the team or player stay with the row.
            const told = 'was' in r, was = told ? num(r.was) : null, toldNet = own && 'wasNet' in r, wasNet = toldNet ? num(r.wasNet) : null; let ask = [];
            const name = th && th.names && th.names.length ? th.names.map(n => String(n).split(',')[0]).join(' / ') : e.playerName || e.guestName || '';
            await _saveScore(id, cur => {
                const now = cur ? num(cur.gross) : null, nowNet = cur ? num(cur.net) : null; let g = gross, n = typedNet; ask = [];
                const differ = (what, theirs, mine) => ask.push({ entryId: e._id, day, name, what, theirs, mine, by: cur ? cur.enteredBy || '' : '' });
                if (told && gross !== now) { if (gross === was) g = now; else if (now !== was) differ('gross', now, gross); }
                if (own && n !== nowNet) { if (n === null || (toldNet && n === wasNet)) n = g === now || toldNet ? nowNet : n; else if (toldNet && nowNet !== wasNet) differ('net', nowNet, n); }
                if (ask.length || g === null) return null;
                const same = cur && now === g && !r.holes;
                if (same && (own ? n === nowNet : _netFromCards(cur))) return null; // a best-ball net comes from the partners' cards, not from the gross
                return {
                organizationId: ORG,
                eventId,
                day,
                entryId: e._id,
                teamId: e.teamId || null,
                memberId: e.teamId ? null : e.memberId,
                flightNumber: e.flightNumber,
                gross: g,
                net: own ? n : hcp == null ? (th ? null : g) : round2(g - hcp),
                handicapUsed: hcp,
                teamHandicap: teamHcpSaved(th),
                holes: r.holes || (same ? cur.holes || null : null),
                format: ev.format,
                enteredBy: same ? cur.enteredBy : `${me.firstName} ${me.lastName}`,
                ...(cur && cur.players ? { players: cur.players } : {}),
                postedToGhin: false
            }; });
            if (ask.length) conflicts.push(...ask); else saved++;
        }
        return { saved, conflicts };
    })());
});

/** Flights screen (Kevin, Dec 15 2026): sign-up count, suggested flight size, flights, tees and holes (nothing written). */
export const boardFlightPlan = webMethod(Permissions.SiteMember, async (eventId, size, time, gap) => { await admin('boardFlightPlan'); return (async () => eventFlightPlan(eventId, size, time, gap))(); });
/** Saves the starting holes / tee times typed or suggested on Flights, all at once. */
export const boardSaveStarts = webMethod(Permissions.SiteMember, async (eventId, rows) => { await admin('boardSaveStarts'); return (async () => saveEventStarts(eventId, rows))(); });
export const boardSuggestFlights = webMethod(Permissions.SiteMember, async (eventId, targetSize) => { await admin('boardSuggestFlights'); return (async () => suggestEventFlights(eventId, targetSize))(); });
/** Kevin, Dec 31 2026: money places, points places and ties are not copied onto the flights any more. A flight follows the event's set-up
 *  unless the board picks its own on this screen, so changing the event reaches the results. */
export const boardSaveFlights = webMethod(Permissions.SiteMember, async (eventId, flights) => {
    await admin('boardSaveFlights');
    return _plain(saveFlights(eventId, flights));
});
export const boardPreviewResults = webMethod(Permissions.SiteMember, async (eventId) => { await admin('boardPreviewResults'); return (async () => publishResults(eventId, true))(); });
export const boardPublishResults = webMethod(Permissions.SiteMember, async (eventId) => { await admin('boardPublishResults'); return _plain(publishResults(eventId, false)); });
export const boardRecalcHandicaps = webMethod(Permissions.SiteMember, async (asOf) => { await admin('boardRecalcHandicaps'); return (async () => recalcHandicapsBylaws(asOf))(); });

// Kevin, Dec 13 2026: Post news did nothing on the board. A new item is saved without an empty _id, a missing headline
// is refused in words, and the saved item comes back so the board can show it. boardNewsList is what members see.
export const boardPostNews = webMethod(Permissions.SiteMember, async (n) => {
    await admin('boardPostNews');
    n = n || {};
    const title = String(n.title || '').trim();
    if (!title) throw new Error('Type a headline first.');
    const now = new Date();
    const item = { organizationId: ORG, title, description: String(n.description || '').trim(), attachment: String(n.attachment || '').trim() || null, featured: !!n.featured, topHeadline: !!n.topHeadline, postedAt: n.postedAt ? new Date(n.postedAt) : now, updatedAt: now };
    if (n._id) item._id = String(n._id);
    const saved = await wixData.save('News', item, SA);
    return { _id: saved._id, title: saved.title, updatedAt: saved.updatedAt };
});
export const boardNewsList = webMethod(Permissions.SiteMember, async () => {
    await admin('boardNewsList');
    const r = await wixData.query('News').eq('organizationId', ORG).descending('updatedAt').limit(20).find(SA);
    return r.items.map(x => ({ _id: x._id, title: x.title, description: x.description, updatedAt: x.updatedAt, featured: !!x.featured, topHeadline: !!x.topHeadline }));
});
export const boardSaveContact = webMethod(Permissions.SiteMember, async (c) => { await admin('boardSaveContact'); return (async () => wixData.save('Contacts', { _id: c._id || undefined, organizationId: ORG, title: c.title, role: c.role, phone: c.phone, email: c.email, sortOrder: c.sortOrder || 99 }, SA))(); });
export const boardContacts = webMethod(Permissions.SiteMember, async () => { await admin('boardContacts'); return (async () => ALL(wixData.query('Contacts').eq('organizationId', ORG).ascending('sortOrder')))(); });

// GHIN sync (see backend/handicapSync.js): status panel and a manual "pull now" (9-second budget per click — page calls time out at 14 s; the hourly run finishes the rest).
export const boardSyncOverview = webMethod(Permissions.SiteMember, async () => {
    await admin('boardSyncOverview');
    return (async () => {
        const [o, locks] = await Promise.all([syncOverview(), upcomingLocks()]);
        return { ...o, locks };
    })();
});
export const boardSyncNow = webMethod(Permissions.SiteMember, async (scope) => { await admin('boardSyncNow'); return (async () => runSync(scope === 'eventWeek' ? 'eventWeek' : 'required', null, 'pulled from the board page', 9000))(); });

/** The organization's default handicap cutoff (every event set to "organization default" follows it). */
export const boardSaveCutoffDefault = webMethod(Permissions.SiteMember, async (rule, time) => {
    const me = await admin('boardSaveCutoffDefault');
    return (async () => {
        const ok = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'event'];
        if (!ok.includes(rule)) throw new Error('Pick a day of tournament week, or "until the event starts".');
        if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(time || '')) throw new Error('Time must look like 12:00.');
        const org = await orgOf(me.organizationId);
        if (!org) throw new Error('Organization not found.');
        org.settings = { ...(org.settings || {}), handicapLock: rule, handicapLockTime: time };
        await wixData.update('Organizations', org, SA);
        return { handicapLock: rule, handicapLockTime: time };
    })();
});

/** Tournament sheet: the local-rules list for the form, a preview of the sheet for unsaved settings, and reading a client's pasted sheet. */
export const boardSheetOptions = webMethod(Permissions.SiteMember, async () => { await admin('boardSheetOptions'); return LOCAL_RULES.map(r => ({ key: r.key, label: r.label, detail: r.detail || null, def: r.def || null, choices: r.choices || null })); });
export const boardSheetPreview = webMethod(Permissions.SiteMember, async (ev) => { await admin('boardSheetPreview'); return buildSheet(ev || {}); });
export const boardParseSheet = webMethod(Permissions.SiteMember, async (text) => {
    await admin('boardParseSheet');
    return (async () => {
        const courses = await ALL(wixData.query('Courses'));
        return parseSheetText(text, courses.map(c => ({ _id: c._id, title: c.title })));
    })();
});

/* ---------------- Add players from a list (events without online sign up) ---------------- */
async function fieldContext(eventId) {
    const ev = await wixData.get('Events', eventId, SA);
    const org = ev.organizationId || ORG;
    const [members, aliases, hcps, tees, entries] = await Promise.all([
        ALL(wixData.query('Members').eq('organizationId', org)), ALL(wixData.query('NameAliases').eq('organizationId', org)),
        ALL(wixData.query('Handicaps').eq('organizationId', org).descending('asOf')), ALL(wixData.query('Tees').eq('courseId', ev.courseId || 'sterling')),
        ALL(wixData.query('Entries').eq('eventId', eventId)),
    ]);
    const latest = new Map();
    for (const h of hcps)
        if (!latest.has(h.memberId)) latest.set(h.memberId, h);
    return { ev, org, members, aliases, latest, tees, entries };
}

/** The handicap a row will play to: the list's handicap; else the list's index on his tee vs MGA; else our own data. */
function rowHandicap(c, r, member) {
    const h = member ? c.latest.get(member._id) : null;
    const teeName = r.tee || (member && member.chosenTee) || 'White';
    const tee = c.tees.find(t => String(t.title).toLowerCase() === String(teeName).toLowerCase()) || c.tees.find(t => t.title === 'White');
    if (r.hcp != null) return { hcp: r.hcp, source: 'from the list', tee: teeName };
    if (r.index != null) { const ch = tee ? courseHandicap(r.index, tee) : null; return { hcp: tournamentHandicap(ch, h ? h.competitionHandicap : null, h ? h.adjustment || 0 : 0, tee, baseTee(c.tees, member && member.chosenTee)), source: "list's index vs MGA", tee: teeName, index: r.index, ch }; }
    if (h) { const ch = tee ? courseHandicap(h.index, tee) : null; return { hcp: tournamentHandicap(ch, h.competitionHandicap, h.adjustment || 0, tee, baseTee(c.tees, member && member.chosenTee)), source: 'GHIN vs MGA (our data)', tee: teeName, index: h.index, ch }; }
    return { hcp: null, source: 'missing', tee: teeName };
}

/** Check a pasted list (or a CSV/Excel file read in the browser): who matched, what handicap each will play to. Saves nothing. */
export const boardFieldImportPreview = webMethod(Permissions.SiteMember, async (eventId, text) => {
    await admin('boardFieldImportPreview');
    return (async () => {
        const c = await fieldContext(eventId);
        const { rows, headers } = parseFieldText(text);
        const matched = matchRows(rows, c.members, c.aliases);
        const byId = new Map(c.members.map(m => [m._id, m]));
        const inField = new Map(c.entries.filter(e => e.memberId && !['cancelled'].includes(e.status)).map(e => [e.memberId, e]));
        return {
            headers,
            eventTitle: c.ev.title,
            rows: matched.map(r => {
                const m = r.memberId ? byId.get(r.memberId) : null;
                const h = rowHandicap(c, r, m);
                return { ...r, memberName: m ? `${m.lastName}, ${m.firstName}` : null, inactive: m ? m.active === false : false, alreadyEntered: m ? inField.has(m._id) : false, ...h };
            })
        };
    })();
});

/**
 * Add the checked rows to the event. rows: [{memberId|null, last, first, hcp, tee, team, paid, source, flight}].
 * A handicap taken from the list is locked (the GHIN sync won't change it); one we calculated follows the event's cutoff.
 * A player already in the field is updated, not duplicated. Unmatched rows are added as guests.
 */
export const boardFieldImport = webMethod(Permissions.SiteMember, async (eventId, rows) => {
    const me = await admin('boardFieldImport');
    return (async () => {
        const c = await fieldContext(eventId);
        const byId = new Map(c.members.map(m => [m._id, m]));
        const existing = new Map(c.entries.filter(e => !['cancelled'].includes(e.status)).map(e => [e.memberId || `guest:${(e.guestName || '').toLowerCase()}`, e]));
        const now = new Date(),
            inserts = [],
            updates = [];
        const seen = new Map();
        for (let r of rows) {
            const m = r.memberId ? byId.get(r.memberId) : null;
            if (m && (r.hcp == null || r.hcp === '')) r = { ...r, ...rowHandicap(c, r, m) }; // picked from the dropdown: work out his handicap
            const name = m ? `${m.lastName}, ${m.firstName}` : `${r.last}${r.first ? ', ' + r.first : ''}`;
            const fromList = r.source === 'from the list' || r.source === "list's index vs MGA";
            const fields = {
                tournamentHandicap: r.hcp == null || r.hcp === '' ? null : Number(r.hcp),
                handicapSource: r.source || null,
                teeChoice: importTee(r.tee, m),
                handicapLocked: fromList,
                handicapLockedAt: fromList ? now : null,
                indexUsed: r.index ?? null,
                courseHandicapUsed: r.ch ?? null,
                teamId: r.team ? `${eventId}-team-${String(r.team).replace(/\W/g, '')}` : undefined,
                flightNumber: r.flight || undefined,
                feeCharged: r.paid === true ? true : undefined
            };
            Object.keys(fields).forEach(k => fields[k] === undefined && delete fields[k]);
            const key = m ? m._id : `guest:${name.toLowerCase()}`;
            if (seen.has(key)) { Object.assign(seen.get(key), fields); continue; } // listed twice: keep one entry
            const e = existing.get(key);
            if (e) { Object.assign(e, fields, { status: 'entered' });
                updates.push(e);
                seen.set(key, e); continue; }
            const row = {
                organizationId: c.org,
                eventId,
                memberId: m ? m._id : null,
                playerName: m ? name : null,
                guestName: m ? null : name,
                isGuest: !m,
                signedUpAt: now,
                status: 'entered',
                feeOwed: c.ev.entryFee || 0,
                feeCharged: false,
                addedByBoard: true,
                addedFrom: 'list',
                addedBy: `${me.firstName} ${me.lastName}`,
                ...fields
            };
            withDefaultHandicap(row, m && c.latest.get(m._id) ? c.latest.get(m._id).index ?? null : null);
            inserts.push(row);
            seen.set(key, row);
        }
        for (let i = 0; i < inserts.length; i += 500) await wixData.bulkInsert('Entries', inserts.slice(i, i + 500), SA);
        for (let i = 0; i < updates.length; i += 500) await wixData.bulkUpdate('Entries', updates.slice(i, i + 500), SA);
        return { added: inserts.length, updated: updates.length, guests: inserts.filter(x => x.isGuest).length, missingHandicap: [...inserts, ...updates].filter(x => x.tournamentHandicap == null).length };
    })();
});

/* ---------------- Tees: players pick at sign up; the board can change or lock them ---------------- */
async function eventTeesFor(ev) {
    const course = await ALL(wixData.query('Tees').eq('courseId', ev.courseId || 'sterling').ascending('sortOrder'));
    const offered = ev.details && Array.isArray(ev.details.teesOffered) && ev.details.teesOffered.length ? course.filter(t => ev.details.teesOffered.includes(t.title)) : course;
    return offered.length ? offered : course;
}
export const boardEventTees = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardEventTees');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        return (await eventTeesFor(ev)).map(t => ({ title: t.title, color: t.color, rating: t.rating, slope: t.slope, par: t.par }));
    })();
});

/** Change a player's tee (course handicap re-figured from that tee's rating and slope), and/or lock it so he can't change it. */
export const boardSetTee = webMethod(Permissions.SiteMember, async (entryId, teeTitle, lock) => {
    await admin('boardSetTee');
    return (async () => {
        const e = await wixData.get('Entries', entryId, SA);
        const ev = await wixData.get('Events', e.eventId, SA);
        if (teeTitle) {
            const tee = (await eventTeesFor(ev)).find(t => t.title === teeTitle);
            if (!tee) throw new Error('That tee is not offered for this event.');
            e.teeChoice = tee.title;
            if (e.memberId && e.handicapSource !== 'from the list' && e.handicapSource !== 'assigned by the board') {
                const h = (await wixData.query('Handicaps').eq('memberId', e.memberId).descending('asOf').limit(1).find(SA)).items[0];
                const ch = h ? courseHandicap(h.index, tee) : null;
                e.courseHandicapUsed = ch;
                e.tournamentHandicap = tournamentHandicap(ch, h ? h.competitionHandicap : null, h ? h.adjustment || 0 : 0, tee, await _bbsBaseTee(e.memberId));
                e.indexUsed = h ? h.index : null;
            }
        }
        if (lock !== undefined && lock !== null) e.teeLocked = !!lock;
        return wixData.update('Entries', e, SA);
    })();
});

/** Lock (or unlock) every player's tee for an event. */
export const boardLockAllTees = webMethod(Permissions.SiteMember, async (eventId, lock) => {
    await admin('boardLockAllTees');
    return (async () => {
        const rows = await ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist']));
        rows.forEach(e => { e.teeLocked = !!lock; });
        for (let i = 0; i < rows.length; i += 500) await wixData.bulkUpdate('Entries', rows.slice(i, i + 500), SA);
        return { count: rows.length };
    })();
});

/** Course tees (rating / slope / par) — course handicaps come from these. */
export const boardCourseTees = webMethod(Permissions.SiteMember, async () => { await admin('boardCourseTees'); return ALL(wixData.query('Tees').ascending('sortOrder')); });
export const boardSaveTee = webMethod(Permissions.SiteMember, async (t) => {
    await admin('boardSaveTee');
    return (async () => {
        const row = await wixData.get('Tees', t._id, SA);
        for (const k of ['rating', 'slope', 'par', 'yards'])
            if (t[k] !== undefined && t[k] !== '') row[k] = Number(t[k]);
        return wixData.update('Tees', row, SA);
    })();
});

/* ---------------- Field CSV (built here and saved to the Media Manager: the board page can't download files itself) ---------------- */
export const boardFieldCsv = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardFieldCsv');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        const [entries, hcps] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', eventId).ascending('playerName')), ALL(wixData.query('Handicaps').eq('organizationId', ev.organizationId || ORG).descending('asOf'))]);
        const latest = new Map();
        for (const h of hcps)
            if (!latest.has(h.memberId)) latest.set(h.memberId, h);
        const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const thm = new Map(), teamCol = e => { if (!e.teamId || !showsTeamHandicap(ev)) return ''; if (!thm.has(e.teamId)) thm.set(e.teamId, teamHandicap(teamHcps(entries.filter(x => x.teamId === e.teamId && (x.status === 'entered' || x.status === 'WD'))), ev)); const t = thm.get(e.teamId); return t.value == null ? 'needs a handicap' : t.value; }; // Kevin, Dec 7 2026
        const head = ['Player', 'Guest', 'Status', 'Signed up', 'Tee', 'Tee locked', 'GHIN Index', 'Course Hcp', 'MGA Tournament Hcp', 'MGA Competition Hcp', 'Handicap from', 'Fee charged', 'Team', 'Team hcp', 'Flight', 'Tee time / hole'];
        const lines = [head.map(q).join(',')].concat(entries.filter(e => e.status !== 'cancelled').map(e => {
            const h = latest.get(e.memberId) || {};
            return [e.playerName || e.guestName, e.isGuest ? 'yes' : '', e.status, e.signedUpAt ? new Date(e.signedUpAt).toLocaleString('en-US', { timeZone: 'America/Chicago' }) : '', e.teeChoice || '', e.teeLocked ? 'yes' : '',
                e.indexUsed ?? h.index ?? '', e.courseHandicapUsed ?? '', h.competitionHandicap ?? '', e.tournamentHandicap ?? '', e.handicapSource || '', e.feeCharged ? 'yes' : 'no', e.teamId ? e.teamId.slice(-6) : '', teamCol(e), e.flightNumber || '', e.startingHole || e.teeTime || ''
            ].map(q).join(',');
        }));
        const name = `${(ev.title || 'event').replace(/[^\w]+/g, '-')}-field-${new Date().toISOString().slice(0, 10)}.csv`;
        const up = await mediaManager.upload('/MGA exports', Buffer.from('\ufeff' + lines.join('\r\n'), 'utf8'), name, { mediaOptions: { mimeType: 'text/csv', mediaType: 'document' }, metadataOptions: { isPrivate: false, isVisitorUpload: false } });
        const url = await mediaManager.getDownloadUrl(up.fileUrl, undefined, name);
        return { url, name, rows: lines.length - 1 };
    })();
});

/** Sign-up email for an event (announce / reminder / last call), written from the event's settings. */
export const boardEventEmail = webMethod(Permissions.SiteMember, async (ev, kind) => {
    const me = await admin('boardEventEmail');
    return (async () => {
        // Same identity as the automatic drafts (Kevin, Dec 13 2026): the group's own link, board contact and wording.
        const info = await orgInfo(me.organizationId || ORG);
        const mail = reminderEmail(ev || {}, { ...info, kind });
        const recipients = await wixData.query('Members').eq('organizationId', me.organizationId || ORG).ne('active', false).isNotEmpty('email').count(SA);
        return { ...mail, recipients };
    })();
});

/* ---------------- Event messages: suggested drafts the admin can edit, approve, skip, or replace with his own ---------------- */
export const boardMessages = webMethod(Permissions.SiteMember, async (eventId, refresh) => {
    await admin('boardMessages');
    return (async () => {
        const [list, delivery] = await Promise.all([ensureEventMessages(eventId, { refreshText: !!refresh }), deliveryStatus()]);
        return { list, delivery };
    })();
});
const MSG_FIELDS = ['subject', 'text', 'sms', 'sendAt', 'status', 'audience'];
export const boardSaveMessage = webMethod(Permissions.SiteMember, async (m) => {
    await admin('boardSaveMessage');
    return (async () => {
        const cur = m._id ? await wixData.get('EventMessages', m._id, SA).catch(() => null) : null;
        const ev = await wixData.get('Events', m.eventId || cur.eventId, SA);
        const row = cur || { _id: `${ev._id}-custom-${Date.now()}`, organizationId: ev.organizationId, eventId: ev._id, kind: 'custom', perPlayer: false, status: 'suggested', audience: 'all members' };
        for (const k of MSG_FIELDS)
            if (k in m) row[k] = k === 'sendAt' ? new Date(m[k]) : m[k];
        if ('subject' in m || 'text' in m || 'sms' in m) row.edited = true;
        return cur ? wixData.update('EventMessages', row, SA) : wixData.insert('EventMessages', row, SA);
    })();
});
export const boardDeleteMessage = webMethod(Permissions.SiteMember, async (id) => { await admin('boardDeleteMessage'); return wixData.remove('EventMessages', id, SA); });
/** What three players would get (per-player notices), or the message itself. */
export const boardMessagePreview = webMethod(Permissions.SiteMember, async (id) => {
    await admin('boardMessagePreview');
    return (async () => {
        const m = await wixData.get('EventMessages', id, SA);
        if (!m.perPlayer) return { samples: [{ name: 'Every member', subject: m.subject, text: m.text }] };
        const ps = await playerNumbers(m.eventId);
        if (!ps.length) return { samples: [], note: 'No players are entered yet \u2014 add the field first.' };
        return {
            count: ps.length,
            withEmail: ps.filter(p => p.email).length,
            withCell: ps.filter(p => p.cell).length,
            samples: ps.slice(0, 3).map(p => ({ name: `${p.firstName} ${p.lastName}`, subject: fillPlayer(m.subject, p), text: fillPlayer(m.text, p), sms: m.sms ? fillPlayer(m.sms, p) : null }))
        };
    })();
});
export const boardSendMessageNow = webMethod(Permissions.SiteMember, async (id) => { await admin('boardSendMessageNow'); return (async () => {
    const m = await wixData.get('EventMessages', id, SA), ev = m && m.eventId ? await wixData.get('Events', m.eventId, SA).catch(() => null) : null;
    if (ev && _signupHeld(ev) && _SIGNUP_MAIL.includes(m.kind)) throw new Error('Sign-up is not open yet. This email goes out when the event is released.');
    return sendMessage(m);
})(); });

/** Team handicap on each printed card (Kevin, Dec 7 2026, 2b): every team with a player on the card, its number and working. */
function withTeamHcps(built, ev, entries) {
    if (!showsTeamHandicap(ev) || !built || !built.cards) return built;
    const tOf = new Map(entries.map(e => [e._id, e.teamId || null]));
    for (const c of built.cards) {
        const ids = [...new Set(c.players.map(p => tOf.get(p.entryId)).filter(Boolean))];
        c.teams = ids.map(t => { const list = entries.filter(e => e.teamId === t && (e.status === 'entered' || e.status === 'WD')); const th = teamHandicap(teamHcps(list), ev);
            return { names: list.map(e => e.playerName || e.guestName || ''), value: th.value, text: th.text }; });
    }
    return built;
}
/* ---------------- Printed scorecards: one card per group, any card size, Letter or Legal paper ---------------- */
/** Course id an event's cards are drawn on: its own course ('courses:' prefix dropped), else the group's home course, else a
 *  Courses row named like the event's course (client parity, Kevin Dec 16 2026: Le Triomphe events carry only a course name). */
async function _cardCourseId(ev, org, fallback) {
    const id = String(ev.courseId || fallback || (org && org.homeCourse) || '').replace(/^courses:/, '').trim(); // MGA Admin keeps its 'sterling' default first
    if (id) return id;
    const nm = String(ev.courseName || '').trim().toLowerCase();
    if (nm) { const rows = await ALL(wixData.query('Courses')).catch(() => []); const hit = rows.find(c => String(c.title || '').trim().toLowerCase() === nm || String(c.club || '').trim().toLowerCase() === nm); if (hit) return hit._id; }
    return '';
}
/** One event's printed scorecards (shared by the MGA Admin Scorecards tab and My Event Center's Print scorecards). */
/** The course line on a printed card. Sterling MGA cards (Kevin, Dec 17 2026): 'Sterling Country Club' at home, and
 *  'Sterling Country Club @ <course>' away, as the club's own cards print it. Other groups keep the event's course name. */
function _cardCourseName(ev, course, fallbackCourse) {
    const nm = ev.courseName || (course && (course.club || course.title)) || '';
    if (fallbackCourse !== 'sterling') return ev.courseName || (course && course.title) || '';
    const home = (course && course._id === 'sterling') || (!course && /sterling/i.test(nm)) || /^sterling( cc| country club)?$/i.test(String(nm).trim());
    return home ? 'Sterling Country Club' : (nm ? 'Sterling Country Club @ ' + nm : 'Sterling Country Club');
}
async function _scorecardsData(ev, fallbackCourse) {
    const org = await orgOf(ev.organizationId || ORG);
    const courseId = await _cardCourseId(ev, org, fallbackCourse);
    const [course, tees, entries] = await Promise.all([courseId ? wixData.get('Courses', courseId, SA).catch(() => null) : null, courseId ? ALL(wixData.query('Tees').eq('courseId', courseId).ascending('sortOrder')) : [],
        ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered'))
    ]);
    return {
        event: { _id: ev._id, title: ev.title, startDate: ev.startDate, startType: ev.startType, startTime: ev.startTime, format: ev.format, courseName: _cardCourseName(ev, course, fallbackCourse),
            minDrives: ev.minDrives || null, teamSize: Number(ev.teamSize) || 1, round: Number(ev.round) || 1, handicapAllowance: ev.handicapAllowance || null }, // bbs-cardfmt: the card layout follows the format
        orgTitle: (org && org.title) || (ev.organizationId === ORG ? 'Sterling Country Club MGA' : ''),
        logoUrl: (org && (org.logoUrl || org.logo)) || '',
        papers: PAPERS,
        prefs: (org && org.settings && org.settings.scorecard) || null,
        ...withTeamHcps(buildCards(ev, course, tees, entries, { oneTeamPerCard: true }), ev, entries)
    };
}
export const boardScorecards = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardScorecards');
    return (async () => _scorecardsData(await wixData.get('Events', eventId, SA), 'sterling'))();
});
/** My Event Center (client parity, Kevin Dec 16 2026: "the scorecard things we built ... for every client"): the same printed
 *  cards, six layouts by format, for any group's event. Group admins (or the owner); MGA events print on MGA Admin. */
/* A golf trip (Dec 31 2026: "Print scorecards" came up blank on every trip). Its players are on the trip, not signed up to the event, its
   groups are the ones from Make groups, and each day has its own course and tees: so the cards are made for one golf day. */
async function _tripCards(ev, day) {
    const by = _roundsByDay(ev); if (!by) return null;
    const mem = (await ALL(wixData.query('TripMembers').eq('tripId', ev._id))).filter(m => m.golfer !== false).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const org = await orgOf(ev.organizationId), n = _golfDay(by, ev, day), r = by[n - 1] || {}, date = _tripDays(ev.startDate, ev.endDate)[n - 1], t = _teesOf(r.tees), all = ((ev.gameSettings || {}).rounds) || [], ri = all.indexOf(r);
    let c = _tripCourse(r.course), tees = c ? c.tees : [];
    if (!c && /^courses:/.test(String(r.courseId || ''))) { const id = String(r.courseId).slice(8); [c, tees] = await Promise.all([wixData.get('Courses', id, SA).catch(() => null), ALL(wixData.query('Tees').eq('courseId', id).ascending('sortOrder')).catch(() => [])]); }
    const e = new Map(mem.filter(m => _playsOn(m.golfDays, all).includes(ri) || !(m.golfDays || []).length).map(m => { const pick = (m.hhTees || {})['d' + n] || t.tee, tee = tees.find(x => x.title === pick), own = _hcpNum(m.hhIndex), ix = own !== null ? own : _hcpNum(m.hci);
        return [_ptLc(m.name), { _id: 'tm:' + m._id, status: 'entered', playerName: m.name, teeChoice: tee ? tee.title : pick, tournamentHandicap: tee && ix !== null ? courseHandicap(ix, tee) : null }]; }));
    const set = (((ev.gameSettings || {}).pairings || {}).days || {})['d' + n], used = new Set(), groups = [];
    ((set && set.groups) || []).forEach(g => { const pl = ((g || {}).players || []).map(x => e.get(_ptLc(x))).filter(x => x && !used.has(x._id)); if (!pl.length) return; pl.forEach(x => used.add(x._id)); const k = groups.length + 1, time = String((g || {}).time || ''); groups.push({ key: 'g' + k, label: 'Group ' + k, start: time ? 'Tee time ' + time : '', startHole: '1', teeTime: time, players: pl }); });
    const had = groups.length; // a group made in Make groups plays as one team or one foursome: one card for the group. Nobody grouped yet, or a trip scored as individual stroke play: a card each (Kevin, Dec 17: one team per card)
    const each = /individual/i.test(String(ev.format || '')), made = each ? groups.flatMap(g => g.players.map((x, i) => ({ ...g, key: g.key + '~' + (i + 1), players: [x] }))) : groups;
    [...e.values()].filter(x => !used.has(x._id)).forEach((x, i) => made.push({ key: 'r' + i, label: had ? 'Not in a group yet' : 'No groups yet', start: '', players: [x] }));
    const full = String(ev.format || ''), bits = full.split(/\s+·\s+/), fmt = (full.length <= 34 ? full : bits.find(x => /ball|scramble|stroke|stableford|wolf|rack|nassau|shamble|pinehurst|alternate|match|individual/i.test(x)) || bits[bits.length - 1]).replace(/^(.{32})\S*[\s\S]*$/, '$1…'); // short enough for the top of a card; the rest of it is on the trip page
    const built = buildCards({ ...ev, details: { ...(ev.details || {}), teeBase: t.tee || 'White' } }, c, tees, [...e.values()], { groups: made });
    built.notes = (c ? [] : [(r.course || 'This course') + ' is not on our list of scorecards yet, so its pars are blank. Tell Kevin and he will add it.']).concat(!built.cards.length ? ['Nobody plays this day yet. Add your people first.'] : had || each ? [] : ['No groups for this day yet, so each player gets a card. Make your groups first, and each group gets one card.']);
    return { day: n, days: by.map((x, i) => (x ? { n: i + 1, label: _dayName(_tripDays(ev.startDate, ev.endDate)[i]) + ', ' + x.course } : null)).filter(Boolean),
        event: { _id: ev._id, title: ev.title, startDate: date + 'T12:00:00Z', startType: ev.startType, startTime: r.time || ev.startTime, format: fmt, teamLine: /ball|shamble|pinehurst|two|2-?man/i.test(full) ? '' : 'Team score', courseName: r.course || '', minDrives: ev.minDrives || null, teamSize: had && !each ? Math.min(5, Math.max(4, ...groups.map(g => g.players.length))) : 1, round: ri + 1, handicapAllowance: ev.handicapAllowance || null },
        orgTitle: (org && org.title) || '', logoUrl: (org && (org.logoUrl || org.logo)) || '', papers: PAPERS, prefs: (org && org.settings && org.settings.scorecard) || null, ...built };
}
export const groupScorecards = webMethod(Permissions.SiteMember, async (orgId, eventId, day) => {
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev || (orgId && String(ev.organizationId || '') !== String(orgId))) throw new Error('Event not found.');
    if (ev.organizationId === ORG) throw new Error('Sterling MGA cards print on MGA Admin, under Scorecards.');
    await gateFor(ev.organizationId);
    const org = await orgOf(ev.organizationId);
    if (org && _gKind(org) === 'trip' && !(await wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered').limit(1).find(SA)).items.length) { const t = await _tripCards(ev, day); if (t) return { orgId: ev.organizationId, ...t }; }
    return { orgId: ev.organizationId, ...(await _scorecardsData(ev, '')) };
});
/** Remember a group's card size and options (My Event Center Print scorecards). */
export const groupSaveCardPrefs = webMethod(Permissions.SiteMember, async (orgId, prefs) => {
    const id = String(orgId || '');
    if (!id || id === ORG) throw new Error('Group not found.');
    await gateFor(id);
    const org = await orgOf(id);
    if (!org) throw new Error('Group not found.');
    const p = prefs || {};
    org.settings = { ...(org.settings || {}), scorecard: { paper: p.paper === 'legal' ? 'legal' : 'letter', w: Number(p.w) || 4.25, h: Number(p.h) || 11, fill: !!p.fill, yards: !!p.yards } };
    await wixData.update('Organizations', org, SA);
    return org.settings.scorecard;
});
/** Remember the club's card size and options. */
export const boardSaveCardPrefs = webMethod(Permissions.SiteMember, async (prefs) => {
    const me = await admin('boardSaveCardPrefs');
    return (async () => {
        const org = await orgOf(me.organizationId || ORG);
        if (!org) return null;
        org.settings = { ...(org.settings || {}), scorecard: { paper: prefs.paper, w: Number(prefs.w), h: Number(prefs.h), fill: !!prefs.fill, yards: !!prefs.yards } };
        await wixData.update('Organizations', org, SA);
        return org.settings.scorecard;
    })();
});

/* ---------------- Course holes: par, men's stroke index, and each tee's hole yardages ---------------- */
export const boardCourseHoles = webMethod(Permissions.SiteMember, async (courseId) => {
    await admin('boardCourseHoles');
    return (async () => {
        const [c, tees] = await Promise.all([wixData.get('Courses', courseId, SA), ALL(wixData.query('Tees').eq('courseId', courseId).ascending('sortOrder'))]);
        return { course: { _id: c._id, title: c.title, club: c.club, website: c.website || '', phone: c.phone || '', holePars: c.holePars || [], mensHoleHandicaps: c.mensHoleHandicaps || [] }, tees: tees.map(t => ({ _id: t._id, title: t.title, color: t.color, holeYardages: t.holeYardages || [] })) };
    })();
});
export const boardSaveCourseHoles = webMethod(Permissions.SiteMember, async (d) => {
    await admin('boardSaveCourseHoles');
    return (async () => {
        const nums = a => (a || []).map(x => (x === '' || x === null || x === undefined ? null : Number(x)));
        const par = nums(d.holePars),
            si = nums(d.mensHoleHandicaps);
        if (par.length !== 18 || par.some(x => !(x >= 3 && x <= 6))) throw new Error('Each hole needs a par of 3, 4, 5 or 6.');
        if (si.length !== 18 || [...si].sort((a, b) => a - b).some((x, i) => x !== i + 1)) throw new Error('The stroke index must use each number 1 to 18 once.');
        const c = await wixData.get('Courses', d.courseId, SA);
        const url = String(d.website || '').trim();
        if (url && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(url)) throw new Error('The course website should start with https://');
        Object.assign(c, { holePars: par, mensHoleHandicaps: si, par: par.reduce((a, b) => a + b, 0), website: url || null, phone: String(d.phone || '').trim() || null });
        await wixData.update('Courses', c, SA);
        let tees = 0;
        for (const t of d.tees || []) {
            const y = nums(t.holeYardages);
            if (!y.length || y.every(x => x === null)) continue;
            if (y.length !== 18 || y.some(x => !(x > 50 && x < 800))) throw new Error(`${t.title}: each hole needs a yardage.`);
            const row = await wixData.get('Tees', t._id, SA);
            Object.assign(row, { holeYardages: y, yards: y.reduce((a, b) => a + b, 0) });
            await wixData.update('Tees', row, SA);
            tees++;
        }
        return { ok: true, tees };
    })();
});

/* ---------------- Skins: who's in, hole-by-hole scores, results, publish ---------------- */

// The skins price, split and days come from the event's set-up (backend/eventSetup.js): the same number the players are charged.
/** One 18-hole list per day: day 1 Entries.holeScores, day N Entries.holeRounds.dN.holes. */
function _skinDayHoles(e, nDays) {
    const ok = h => (Array.isArray(h) && h.length === 18 ? h : Array(18).fill(null));
    const out = { 1: ok(e.holeScores) };
    for (let d = 2; d <= nDays; d++) out[d] = ok(((e.holeRounds || {})['d' + d] || {}).holes);
    return out;
}
async function skinsData(eventId) {
    const ev = await wixData.get('Events', eventId, SA);
    const st = ev.details || {};
    const courseId = ev.courseId || 'sterling';
    const [course, entries, club, lines] = await Promise.all([wixData.get('Courses', courseId, SA).catch(() => null), ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'WD', 'DQ'])), _cmbSettings(), ALL(wixData.query('ClubCharges').eq('forEventId', eventId).eq('type', 'skins').ne('status', 'void')).catch(() => [])]);
    // Kevin, Dec 31 2026: the pot is what the players were really charged. The price is the event's; a player charged before the price changed
    // counts at what he paid (his line in the money ledger is never rewritten).
    const price = skinsPrice(ev, club.s.skinsPerDay), paid = skinsCharged(ev, lines), perDayOf = mid => (mid && paid.has(mid) ? paid.get(mid) : price.perDay);
    const si = course && Array.isArray(course.mensHoleHandicaps) && course.mensHoleHandicaps.length === 18 ? course.mensHoleHandicaps : null;
    const par = course && Array.isArray(course.holePars) && course.holePars.length === 18 ? course.holePars : null;
    const all = st.skinsEntry === 'all';
    const nDays = skinsDays(ev);
    const rows = entries.map(e => ({
            entryId: e._id,
            memberId: e.memberId || null,
            name: e.playerName || e.guestName || '',
            status: e.status,
            flight: e.flightNumber || null,
            handicap: e.tournamentHandicap ?? null,
            teamId: e.teamId || null,
            inSkins: e.status === 'entered' && (all ? e.skins !== false : !!e.skins),
            pays: perDayOf(e.memberId),
            holes: Array.isArray(e.holeScores) && e.holeScores.length === 18 ? e.holeScores : Array(18).fill(null),
            // Kevin, Dec 17 2026: a 2-day event runs its skins each day ($20 a day, in for both days or neither); day 2 holes
            // are on Entries.holeRounds.d2 (the two-day scoring fix).
            days: _skinDayHoles(e, nDays)
        }))
        .sort((a, b) => (a.flight || 99) - (b.flight || 99) || a.name.localeCompare(b.name));
    const one = r => ({ id: r.entryId, memberId: r.memberId, name: r.name, handicap: r.handicap, holes: r.holes, days: r.days, flight: r.flight, pays: r.pays });
    // Team events play team skins: the team's ball against the other teams, never partner against partner (net skins stay per player).
    const players = isTeamEvent(ev) && st.skins === 'gross' ? skinTeams(rows.filter(r => r.status === 'entered').map(r => ({ ...one(r), teamId: r.teamId, inSkins: r.inSkins })), teamBallKind(ev.format)) : rows.filter(r => r.inSkins).map(one);
    // Skins run inside each flight: each flight has its own pot (buy-in x players in that flight's game) and its own winners.
    const kinds = price.on ? skinGames(st.skins) : [];
    const flightsOf = [...new Set(players.map(p => p.flight || 0))].sort((x, y) => (x || 99) - (y || 99));
    const games = [];
    for (let day = 1; day <= nDays; day++)
    for (const kind of kinds)
        for (const f of flightsOf) {
            const list = players.filter(p => (p.flight || 0) === f).map(p => (nDays > 1 ? { ...p, holes: p.days[day] } : p));
            const g = computeSkins(list, {
                kind,
                strokeIndex: si,
                carryover: !!st.skinsCarryover,
                buyIn: skinsShare(ev, kind, price.perDay),
                pot: Math.round(list.reduce((t, p) => t + skinsShare(ev, kind, p.pays), 0) * 100) / 100,
                allowance: kind === 'net' ? Number(st.skinsAllowance) || 100 : 100,
                entrants: list.reduce((t, p) => t + (p.count || 1), 0)
            });
            g.flight = f || null;
            g.day = day;
            g.label = (nDays > 1 ? 'Day ' + day + ' ' : '') + (f ? 'Flight ' + f + ' ' : '') + (kind === 'net' ? 'net skins' : (kinds.length > 1 ? 'gross skins' : 'skins'));
            g.inGame = list.map(p => p.name);
            g.missing = list.filter(p => !(p.holes || []).some(x => x !== null && x !== '' && x !== undefined)).map(p => p.name);
            games.push(g);
        }
    const other = rows.filter(r => r.inSkins && r.pays !== price.perDay);
    return { ev, rows, players, games, par, si, days: nDays, otherPrice: other.map(r => ({ name: r.name, pays: r.pays })), settings: { skins: price.on ? st.skins : 'none', days: nDays, buyIn: price.buyIn, perDay: price.perDay, priceFrom: price.from, grossPct: skinsSplit(st), entry: all ? 'all' : 'optin', carryover: !!st.skinsCarryover, allowance: Number(st.skinsAllowance) || 100 } };
}
export const boardSkins = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardSkins');
    return (async () => {
        const d = await skinsData(eventId);
        return { event: { _id: d.ev._id, title: d.ev.title, teamSize: d.ev.teamSize || 1 }, settings: d.settings, otherPrice: d.otherPrice, rows: d.rows, games: d.games, par: d.par, si: d.si, publishedAt: d.ev.skinsPublishedAt || null };
    })();
});
export const boardSetSkins = webMethod(Permissions.SiteMember, async (entryId, on) => {
    await _skinsAdmin();
    return (async () => {
        const e = await wixData.get('Entries', entryId, SA);
        e.skins = !!on;
        return wixData.update('Entries', e, SA);
    })();
});
/** SA-18 (APPROVED BY KEVIN Dec 21 2026): when scoring opens for each day of an event, and "Change scoring time" / "Open scoring
 *  now" for the board. change: undefined (read), { day, open: true }, { day, time: '8:00 AM' } or { day, reset: true }. Saves
 *  Events.scoringTime with who changed it and when. Returns { days: [{ day, applies, open, label, opensAt, autoAt, override }] }. */
export const boardScoringTime = webMethod(Permissions.SiteMember, async (eventId, change) => {
    const me = await admin('boardScoringTime');
    let ev = await wixData.get('Events', String(eventId || ''), SA);
    if (!ev) throw new Error('Event not found.');
    if (change && typeof change === 'object') {
        const day = Math.max(1, Math.min(scoringDays(ev), Math.round(Number(change.day) || 1)));
        ev.scoringTime = _scChange(ev, day, change, [me.firstName, me.lastName].filter(Boolean).join(' ') || 'the board');
        ev = await wixData.update('Events', ev, SA);
    }
    const view = st => ({ applies: !!st.applies, open: !!st.open, why: st.why, label: st.label || '', opensAt: st.opensAt || null, autoAt: st.autoAt || null, override: st.override ? { open: !!st.override.open, at: st.override.at || null, by: st.override.by || '', changedAt: st.override.changedAt || null } : null });
    return { eventId: ev._id, title: ev.title || '', days: Array.from({ length: scoringDays(ev) }, (_, i) => Object.assign({ day: i + 1 }, view(_scState(ev, i + 1)))) };
});

/** Hole-by-hole scores. For an individual event a complete card also fills in the gross score for results. */
export const boardSaveHoleScores = webMethod(Permissions.SiteMember, async (eventId, rows) => {
    await admin('boardSaveHoleScores');
    return _plain((async () => {
        const ev = await wixData.get('Events', eventId, SA);
        for (const d of new Set((rows || []).map(r => Math.max(1, Math.min(scoringDays(ev), Math.round(Number(r.day) || 1)))))) _scAssert(ev, d); // SA-18
        let saved = 0;
        const gross = [], conflicts = [], own = new Map(), me = await admin();
        for (const r of rows || []) {
            const e = await wixData.get('Entries', r.entryId, SA);
            if (!e || e.eventId !== eventId) continue;
            const holes = Array.from({ length: 18 }, (_, i) => { const v = (r.holes || [])[i]; return v === '' || v === null || v === undefined || !(Number(v) > 0) ? null : Number(v); });
            // Two-day events (Kevin, Dec 18 2026, Test Masters sweep): the board's Skins card writes the day it is on. Day 1 stays on
            // holeScores; day 2+ go to holeRounds.dN like the scorecard capture, so a day 2 card no longer writes over day 1.
            const day = Math.max(1, Math.min(scoringDays(ev), Math.round(Number(r.day) || 1)));
            const x = await _saveCard('Entries', e._id, { day, typed: { ...holes }, was: Array.isArray(r.was) ? { ...r.was } : null, by: `${me.firstName} ${me.lastName}`, note: ' (skins card)' });
            if (!x) continue;
            for (const c of x.conflicts) conflicts.push({ key: e._id, name: e.playerName || e.guestName || '', hole: c.i + 1, theirs: c.theirs, mine: c.mine, by: c.by });
            saved++;
            if (e.teamId && ownHandicaps(ev)) own.set(e.teamId + '|' + day, { e, day });
            if ((ev.teamSize || 1) === 1 && x.holes.every(v => v !== null)) gross.push({ entryId: e._id, gross: x.holes.reduce((a, b) => a + b, 0), holes: x.holes, day });
        }
        let grossSaved = 0;
        if (gross.length) grossSaved = (await boardSaveScores(eventId, gross)).saved;
        for (const { e, day } of own.values()) if (await saveOwnBallTeam(ev, e, day, 'board (hole by hole)')) grossSaved++;
        return { saved, grossSaved, conflicts };
    })());
});
/** Skins rows in place of the ones posted before, whatever they were called ("skins", "Flight 1 skins", "Day 2 net skins"). Kevin's practice
 *  event, Dec 29 2026: posting skins twice listed every skin twice, because only names that START with "skins" were cleared. */
async function _postSkins(eventId, old, rows) {
    try { await _replaceRows('SidePrizes', old.filter(x => /skins/i.test(x.type || '')), rows, i => eventId + '-skins-' + (i + 1)); }
    catch (e) { console.error('post skins', eventId, String(e && e.message)); throw new _Say('The skins did not post, so nothing changed. Tap it again.'); }
}
/** Post skins to the event's results page (replaces skins posted before for this event). */
export const boardPublishSkins = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardPublishSkins');
    return _plain((async () => {
        const d = await skinsData(eventId);
        const bad = d.games.find(g => g.error);
        if (bad) throw new Error(bad.error);
        const old = await ALL(wixData.query('SidePrizes').eq('eventId', eventId));
        const memberOf = new Map(d.players.map(p => [p.id, p.memberIds || (p.memberId ? [p.memberId] : [])]));
        const rows = [];
        for (const g of d.games)
            for (const h of g.holes)
                if (h.winner) rows.push({
                    organizationId: d.ev.organizationId || ORG,
                    eventId,
                    type: `${g.label}${h.skins > 1 ? ` (${h.skins} skins)` : ''}`,
                    hole: h.hole,
                    day: g.day || 1,
                    flight: g.flight || null,
                    winnerMemberIds: memberOf.get(h.winner.id) || [],
                    winnerNames: h.winner.name,
                    pot: g.pot,
                    amount: Math.round(h.skins * g.value * 100) / 100
                });
        await _postSkins(eventId, old, rows);
        d.ev.skinsPublishedAt = new Date();
        await wixData.update('Events', d.ev, SA);
        return { posted: rows.length, games: d.games.map(g => ({ label: g.label, pot: g.pot, value: g.value, totalSkins: g.totalSkins })) };
    })());
});

/* ---------------- Push-button sends (made for the phone): reminder, pairings, results ---------------- */
async function eventResultsFor(eventId) {
    const rows = await ALL(wixData.query('Results').eq('eventId', eventId).ascending('flightNumber').ascending('place'));
    const flights = new Map();
    for (const r of rows) {
        if (!r.placeKind) continue;
        if (!flights.has(r.flightNumber)) flights.set(r.flightNumber, { number: r.flightNumber, gross: [], net: [] });
        const list = r.placeKind === 'Gross' ? flights.get(r.flightNumber).gross : flights.get(r.flightNumber).net;
        if (list.some(x => x.unitId === r.unitId)) continue;
        if (!r.prize && !(r.place <= 2)) continue; // keep the email short: placings that paid, or 1st/2nd
        list.push({ unitId: r.unitId, player: r.unitName || r.playerName, placeText: r.placeText, place: r.place, prize: r.prize, score: r.placeKind === 'Gross' ? r.gross : r.net });
    }
    return [...flights.values()];
}
async function pairingGroups(ev) {
    const courseId = ev.courseId || 'sterling';
    const [course, tees, entries] = await Promise.all([wixData.get('Courses', courseId, SA).catch(() => null), ALL(wixData.query('Tees').eq('courseId', courseId)), ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered'))]);
    return buildCards(ev, course, tees, entries).cards.map(c => ({ label: c.label, start: c.start, players: c.players.map(p => ({ name: p.name, flight: p.flight, tee: p.tee, handicap: p.handicap })) }));
}
/** What the phone's action screen shows for an event. */
export const boardQuickActions = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardQuickActions');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        const [entries, sent, delivery, review, counts] = await Promise.all([
            ALL(wixData.query('Entries').eq('eventId', eventId)), ALL(wixData.query('EventMessages').eq('eventId', eventId).descending('sendAt')), deliveryStatus(),
            wixData.query('ProReviews').eq('eventId', eventId).descending('sentAt').limit(1).find(SA).then(r => r.items[0] || null).catch(() => null),
            Promise.all(['all members', 'members not signed up', 'played'].map(a => audienceCount(eventId, a))),
        ]);
        const org = await orgOf(ev.organizationId || ORG);
        const minutesPending = await wixData.query('Minutes').eq('organizationId', ORG).eq('status', 'needs approval').count(SA).catch(() => 0);
        return {
            minutesPending,
            event: { _id: ev._id, title: ev.title, startDate: ev.startDate, deadline: ev.deadline, status: ev.status, resultsPublishedAt: ev.resultsPublishedAt || null, skinsPublishedAt: ev.skinsPublishedAt || null },
            entered: entries.filter(e => e.status === 'entered').length,
            waitlist: entries.filter(e => e.status === 'waitlist').length,
            scored: entries.filter(e => Array.isArray(e.holeScores) && e.holeScores.some(Boolean)).length,
            audiences: { all: counts[0], notSignedUp: counts[1], played: counts[2] },
            delivery,
            review: review ? { status: review.status, proName: review.proName, sentAt: review.sentAt, respondedAt: review.respondedAt || null, note: review.responseNote || '' } : null,
            pro: (org && org.settings && org.settings.pro) || null,
            sent: sent.filter(m => ['sent', 'unsent', 'missed'].includes(m.status)).slice(0, 8).map(m => ({ kind: m.kind, subject: m.subject, status: m.status, sentAt: m.sentAt || m.sendAt, sentCount: m.sentCount || 0, textCount: m.textCount || 0, audience: m.audience }))
        };
    })();
});

/** Draft for a push-button send: reminder | lastCall | pairings | results. The admin can edit it before sending. */
export const boardQuickDraft = webMethod(Permissions.SiteMember, async (eventId, kind) => {
    await admin('boardQuickDraft');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        const info = await orgInfo(ev.organizationId || ORG);
        if (kind === 'results') {
            const d = await skinsData(eventId).catch(() => null);
            return resultsMessage(ev, await eventResultsFor(eventId), d ? d.games.filter(g => !g.error) : [], info);
        }
        if (kind === 'field') { const entries = await ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'waitlist'])); return fieldMessage(ev, entries, info); }
        if (kind === 'alert') return courseAlertMessage(ev, '', info);
        if (kind === 'pairings') { const m = pairingsMessage(ev, await pairingGroups(ev), info); return { ...m, sms: `${ev.title} pairings are out — check your email or the ${info.pageName || 'MGA page'}${info.siteUrl ? `: ${info.siteUrl}` : ''}` }; }
        const s = suggestedMessages({ ...ev, signupOpens: null }, { ...info, now: new Date(0) }).find(m => m.kind === kind);
        if (!s) throw new Error('Set a sign up deadline on the event first.');
        return { subject: s.subject, text: s.text, sms: `${ev.title}: sign up closes ${new Date(ev.deadline).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' })}${info.siteUrl ? ` — ${info.siteUrl}` : ''}` };
    })();
});
const QUICK_AUDIENCES = ['all members', 'members not signed up', 'played', 'entered'];
export const boardQuickSend = webMethod(Permissions.SiteMember, async (eventId, kind, audienceName, subject, text, sms) => {
    await admin('boardQuickSend');
    return (async () => {
        if (!QUICK_AUDIENCES.includes(audienceName)) throw new Error('Pick who gets it.');
        if (!String(subject || '').trim() || !String(text || '').trim()) throw new Error('The message is empty.');
        return quickSend(eventId, `quick-${kind}`, audienceName, subject, text, sms);
    })();
});

/* ---------------- Pairings to the golf pro for approval (a link he opens without logging in) ---------------- */
export const boardSendToPro = webMethod(Permissions.SiteMember, async (eventId, pro, note) => {
    const me = await admin('boardSendToPro');
    if (pro === 'shop') return _sendToProShop(me, eventId, note);
    return (async () => {
        if (!pro || !(pro.email || pro.cell)) throw new Error('Add the pro\u2019s email or cell number.');
        const ev = await wixData.get('Events', eventId, SA);
        const org = await orgOf(ev.organizationId || ORG);
        if (org) { org.settings = { ...(org.settings || {}), pro: { name: pro.name || '', email: pro.email || '', cell: pro.cell || '' } };
            await wixData.update('Organizations', org, SA); }
        const info = await orgInfo(ev.organizationId || ORG);
        const token = [1, 2, 3, 4].map(() => Math.random().toString(36).slice(2, 10)).join('');
        const groups = await pairingGroups(ev);
        const base = (info.siteUrl || 'https://www.birdieboardsolutions.com/members?club=sterling-mga').replace(/\/members.*$/, '');
        const link = `${base}/members?pr=${token}`; // a site page: /_functions pages show as raw code on this domain
        await wixData.insert('ProReviews', {
            _id: token,
            organizationId: ev.organizationId || ORG,
            eventId,
            token,
            proName: pro.name || '',
            proEmail: pro.email || '',
            proCell: pro.cell || '',
            sentBy: `${me.firstName} ${me.lastName}`,
            sentAt: new Date(),
            status: 'sent',
            note: note || '',
            groups
        }, SA);
        const m = pairingsMessage(ev, groups, { ...info, greeting: `${pro.name || 'Hi'},`, link: `${note ? note + '\n\n' : ''}Please look these over and tap Approve or Request changes:\n${link}` });
        let emailed = false,
            texted = false;
        pro = await _proFor(ev, pro);
        if (pro.email) emailed = (await sendEmail({ email: pro.email, firstName: pro.name || '' }, `For approval \u2014 ${m.subject}`, m.text).catch(() => ({ ok: false }))).ok;
        if (pro.cell) texted = (await sendText(pro.cell, `${ev.title} pairings from the ${info.orgTitle || 'MGA'} for your approval: ${link}`).catch(() => ({ ok: false }))).ok;
        return { link, emailed, texted, subject: `For approval \u2014 ${m.subject}`, text: m.text };
    })();
});

/* ---------------- Pro shop staff (Kevin, Dec 15 2026): log-in, Board & roles list, and the pairings send ----------------
   Rules: backend/proShop.js. Staff rows sit under organizationId PRO_ORG, never the MGA's own, so no member screen counts them. */
const _proRows = async () => ALL(wixData.query('Members').eq('organizationId', PRO_ORG));
const _proPublic = r => ({ _id: r._id, firstName: r.firstName || '', lastName: r.lastName || '', name: `${r.firstName || ''} ${r.lastName || ''}`.trim(), title: r.boardTitle || '', email: r.email || '', cell: r.cell || '', areas: (Array.isArray(r.boardAreas) && r.boardAreas.length ? r.boardAreas : PRO_AREAS_DEFAULT).filter(a => PRO_AREA_CHOICES.includes(a)), linked: !!r.wixMemberId });
async function _boardBase() {
    const info = await orgInfo(ORG).catch(() => ({}));
    return { info, base: (info.siteUrl || 'https://www.birdieboardsolutions.com/members?club=sterling-mga').replace(/\/members.*$/, '') };
}

/** Board & roles: the pro shop staff list (any board officer can see it; changing it needs board roles). */
export const boardProShopList = webMethod(Permissions.SiteMember, async () => {
    const me = await admin('boardProShopList');
    if (_PRO_ROWS.has(me)) throw new Error('The pro shop sees the tournament screens only: rules, flights and tee times, and scorecards.');
    const { base } = await _boardBase();
    return { canEdit: canDo(me, 'roles'), choices: PRO_AREA_CHOICES, labels: AREA_LABEL, loginLink: `${base}/board`, people: (await _proRows()).filter(proRowOk).map(_proPublic).sort((a, b) => a.name.localeCompare(b.name)) };
});

/** Save the pro shop staff list: [{ _id?, firstName, lastName, title, email, cell, areas, remove }]. Remove keeps the row, switched off. */
export const boardProShopSave = webMethod(Permissions.SiteMember, async (people) => {
    const me = await admin('boardProShopSave'); _vaNoWrite(me);
    if (_PRO_ROWS.has(me)) throw new Error('Only the board can change the pro shop list.');
    const list = Array.isArray(people) ? people.slice(0, PRO_MAX) : [];
    const rows = await _proRows();
    const out = [];
    for (const p of list) {
        const old = p && p._id ? rows.find(r => r._id === String(p._id)) : null;
        if (p && p.remove) { if (old) out.push(Object.assign({}, old, { active: false, role: 'member' })); continue; }
        const r = proRowFrom(p, old);
        const clash = rows.find(x => x._id === r._id && !old);
        if (clash && proRowOk(clash)) throw new Error(`${r.firstName} ${r.lastName} is already on the pro shop list.`);
        if (old && String(old.email || '').toLowerCase() !== r.email) { r.wixMemberId = null; r.loginCodeHash = null; } // a new email logs in fresh
        out.push(r);
    }
    const emails = out.filter(proRowOk).map(r => r.email);
    if (new Set(emails).size !== emails.length) throw new Error('Two people on the pro shop list have the same email.');
    for (const r of out) await (rows.some(x => x._id === r._id) ? wixData.update('Members', r, SA) : wixData.insert('Members', r, SA));
    return { ok: true, saved: out.length, people: (await _proRows()).filter(proRowOk).map(_proPublic) };
});

/** The pro shop's own home on MGA Admin: the events, and the pairings the board last sent to the pro shop. */
export const boardProShopHome = webMethod(Permissions.SiteMember, async (eventId) => {
    const me = await admin('boardProShopHome');
    const evs = await ALL(wixData.query('Events').eq('organizationId', ORG).descending('startDate'));
    const ev = evs.find(e => e._id === eventId) || evs.find(e => e.status === 'open') || evs[0] || null;
    const last = ev ? await wixData.query('ProReviews').eq('eventId', ev._id).descending('sentAt').limit(1).find(SA).then(r => r.items[0] || null).catch(() => null) : null;
    return { me: { name: `${me.firstName || ''} ${me.lastName || ''}`.trim(), title: me.boardTitle || '', areas: areasOf(me), proShop: _PRO_ROWS.has(me) },
        event: ev ? { _id: ev._id, title: ev.title, startDate: ev.startDate, format: ev.format || '' } : null,
        lastSent: last ? { by: last.sentBy || '', at: last.sentAt, note: last.note || '', status: last.status || '' } : null };
});

/** Pro shop log-in, step 1: last name + email -> a 6-digit code by email. Same answer whether or not the person is on the list. */
export const boardProCodeSend = webMethod(Permissions.Anyone, async (lastName, email) => {
    const e = _psClean(email);
    if (!_clLastKey(lastName) || !_psEmailOk(e)) return { ok: false, message: 'Type your last name and your email.' };
    const sent = { ok: true, message: `If that name and email are on the pro shop list, we just emailed a 6-digit code. It works for ${_PS_MIN} minutes.` };
    const r = await wixData.query('Members').eq('organizationId', PRO_ORG).eq('email', e).find(SA);
    const row = proFindRow(r.items, lastName, e, _clLastKey);
    if (!row) return sent;
    const gate = _psCanSend(row.loginCodeSent);
    if (!gate.ok) return { ok: false, message: gate.message };
    const code = _psNewCode();
    await wixData.update('Members', { ...row, loginCodeHash: _psHash(row._id, code), loginCodeExp: new Date(Date.now() + _PS_MIN * 60e3), loginCodeTries: 0, loginCodeSent: [...gate.recent, new Date().toISOString()] }, SA);
    const org = await orgOf(ORG);
    const msg = proCodeEmail(row.firstName, code, _PS_MIN, org && org.title);
    const s = await _psSendCode({ email: row.email, firstName: row.firstName, lastName: row.lastName, organizationId: ORG }, msg.subject, msg.text).catch(() => null);
    if (!s || !s.ok) return { ok: false, message: 'We could not send the email just now. Please try again in a minute.' };
    return sent;
});

/** Pro shop log-in, step 2: the code -> a Wix session token (the Board page applies it). */
export const boardProCodeLogin = webMethod(Permissions.Anyone, async (lastName, email, code) => {
    const e = _psClean(email);
    const r = await wixData.query('Members').eq('organizationId', PRO_ORG).eq('email', e).find(SA);
    const row = proFindRow(r.items, lastName, e, _clLastKey);
    if (!row) return { ok: false, message: 'That code did not work. Tap "Email me a new code" to get another.' };
    const c = _psCheck(row, code);
    if (!c.ok) { if (c.tries) await wixData.update('Members', { ...row, loginCodeTries: c.tries }, SA); return { ok: false, message: c.message }; }
    await wixData.update('Members', { ...row, loginCodeHash: null, loginCodeExp: null, loginCodeTries: 0 }, SA);
    const sessionToken = await _psAuth.generateSessionToken(e);
    return { ok: true, sessionToken, firstName: row.firstName };
});

/** The board's "Send pairings to the pro shop": every active staff row gets the pairings by email (and a text when a cell is on
 *  file), with a link straight to Flights on MGA Admin and the approve link. Test mode routes these to the test address. */
async function _sendToProShop(me, eventId, note) {
    const ev = await wixData.get('Events', eventId, SA);
    let staff;
    if (_isBoardTest(ev)) { const t = await _proFor(ev, {}); staff = t.email ? [{ firstName: t.name || 'Board', lastName: '(test: in place of the pro shop)', email: t.email, cell: '' }] : []; if (!staff.length) throw new Error('This test event has no board member to send the pro shop mail to.'); }
    else staff = proRecipients(await _proRows());
    if (!staff.length) throw new Error('Nobody is on the pro shop list yet. Add them on Board & roles, under Pro shop staff.');
    const { info, base } = await _boardBase();
    const token = [1, 2, 3, 4].map(() => Math.random().toString(36).slice(2, 10)).join('');
    const groups = await pairingGroups(ev);
    const approveLink = `${base}/members?pr=${token}`;
    const boardLink = `${base}/board?view=flights&ev=${encodeURIComponent(ev._id)}`;
    const sender = `${me.firstName || ''} ${me.lastName || ''}`.trim();
    await wixData.insert('ProReviews', { _id: token, organizationId: ev.organizationId || ORG, eventId, token,
        proName: staff.map(r => r.firstName + ' ' + r.lastName).join(', '), proEmail: staff.map(r => r.email).filter(Boolean).join(', '),
        proCell: staff.map(r => r.cell).filter(Boolean).join(', '), sentBy: sender, sentAt: new Date(), status: 'sent', note: note || '', groups }, SA);
    const lead = proShopMail({ eventTitle: ev.title, sender, boardLink, approveLink, note });
    const results = [];
    for (const r of staff) {
        const m = pairingsMessage(ev, groups, { ...info, greeting: `${r.firstName},`, link: lead });
        const em = r.email ? await sendEmail({ email: r.email, firstName: r.firstName, lastName: r.lastName, organizationId: ORG }, `Pairings for the pro shop — ${ev.title}`, m.text).catch(() => ({ ok: false })) : { ok: false };
        const tx = r.cell ? await sendText(r.cell, proShopText({ eventTitle: ev.title, orgTitle: info.orgTitle, boardLink })).catch(() => ({ ok: false })) : { ok: false };
        results.push({ name: `${r.firstName} ${r.lastName}`, emailed: !!em.ok, texted: !!tx.ok, test: !!(em.test || tx.test) });
    }
    return { shop: true, link: approveLink, boardLink, people: results, emailed: results.some(x => x.emailed), texted: results.some(x => x.texted), test: results.some(x => x.test) };
}

/* ---------------- Board chat: players (and the pro) message the board; any board member answers from the phone ---------------- */
// ---------- Board & roles: who is on the board and what each person can change ----------
export const boardRoles = webMethod(Permissions.SiteMember, async () => {
    const me = await admin('boardRoles');
    return (async () => {
        const rows = await ALL(wixData.query('Members').eq('organizationId', ORG).hasSome('role', ['admin', 'board', 'owner']));
        return {
            canEdit: canDo(me, 'roles'),
            meId: me._id,
            areas: AREAS,
            labels: AREA_LABEL,
            people: rows.map(r => ({ _id: r._id, name: `${r.firstName || ''} ${r.lastName || ''}`.trim(), title: r.boardTitle || '', areas: areasOf(r), email: r.email || '', linked: !!r.wixMemberId, staff: !!r.staff })).sort((a, b) => a.name.localeCompare(b.name))
        };
    })();
});
// people: [{ _id, title, areas, remove }] for existing roster rows. A full-access officer must remain.
export const boardSaveRoles = webMethod(Permissions.SiteMember, async (people) => {
    const me = await admin('boardSaveRoles');
    return (async () => {
        const list = Array.isArray(people) ? people.slice(0, 40) : [];
        const rows = [];
        for (const p of list) {
            const r = await wixData.get('Members', String(p._id || ''), SA).catch(() => null);
            if (!r || r.organizationId !== ORG) continue;
            if (p.remove) { r.role = 'member';
                r.boardAreas = [];
                r.boardTitle = ''; } else {
                const a = [].concat(p.areas || []).map(String);
                r.role = String(r.role || '').toLowerCase() === 'owner' ? 'owner' : 'admin';
                r.boardAreas = a.includes('all') ? ['all'] : a.filter(x => AREAS.includes(x));
                r.boardTitle = String(p.title || '').slice(0, 60);
            }
            rows.push(r);
        }
        const after = await ALL(wixData.query('Members').eq('organizationId', ORG).hasSome('role', ['admin', 'board', 'owner']));
        const merged = after.filter(x => !rows.find(r => r._id === x._id)).concat(rows.filter(r => r.role !== 'member'));
        if (!merged.some(x => areasOf(x).includes('all'))) throw new Error('Keep at least one officer with full access.');
        for (const r of rows) await wixData.update('Members', r, SA);
        return { ok: true, saved: rows.length, by: me.firstName };
    })();
});

// ---------- Membership requests (the Join the MGA link) ----------
export const boardMembershipRequests = webMethod(Permissions.SiteMember, async () => {
    const me = await admin('boardMembershipRequests');
    return (async () => {
        const info = await orgInfo(ORG).catch(() => ({}));
        const base = (info.siteUrl || 'https://www.birdieboardsolutions.com/members?club=sterling-mga').replace(/\/members.*$/, '');
        const can = canDo(me, 'members');
        const all = (await wixData.query('MembershipRequests').eq('organizationId', ORG).descending('submittedAt').limit(100).find(SA)).items;
        // "Not in the MGA? Want to be?" requests (Kevin, Dec 16 2026, backend/joinAsk.web.js) are the board's own list, never the director / president links.
        const rows = all.filter(r => r.source !== JOIN_ASK_SOURCE).slice(0, 60);
        // Kevin, Dec 28 2026: Joaquina confirms first (status 'director'), then the board approves (status 'board', boardDecideMembership).
        const asks = await joinAsksForBoard(all.filter(r => r.source === JOIN_ASK_SOURCE).slice(0, 60), ORG, can);
        return {
            joinLink: `${base}/members?club=sterling-mga&join=1`,
            canDecide: can,
            asks,
            requests: rows.map(r => ({
                _id: r._id,
                name: `${r.firstName} ${r.lastName}`,
                email: r.email,
                phone: r.phone,
                ghin: r.ghin,
                membershipType: r.membershipType,
                joinedClub: r.joinedClub,
                note: [r.clubCheck === 'not eligible' ? `Not eligible: the club's member list has him as a ${r.clubMemberType} member. Closed without going to the membership director.` : r.clubCheck === 'eligible' ? `Club list: ${r.clubMemberType} member.` : r.clubCheck === 'not on the club list' ? 'Not found on the club\u2019s member list.' : '', r.note].filter(Boolean).join(' '),
                clubCheck: r.clubCheck || '',
                status: r.status,
                submittedAt: r.submittedAt,
                decidedAt: r.decidedAt,
                directorLink: can && r.status === 'director' ? `${base}/members?mr=${r.directorToken}` : null,
                presidentLink: can && r.status === 'president' ? `${base}/members?mr=${r.presidentToken}` : null
            }))
        };
    })();
});

/** Approve or decline a "Not in the MGA? Want to be?" request the club has confirmed (Kevin, Dec 28 2026; backend/joinFlow.js). */
export const boardDecideMembership = webMethod(Permissions.SiteMember, async (requestId, yes, note) => {
    const me = await admin('boardDecideMembership');
    _vaNoWrite(me);
    const row = await wixData.get('MembershipRequests', String(requestId || ''), SA).catch(() => null);
    if (!row || row.organizationId !== ORG) throw new Error('That request is no longer here.');
    const d = await decideJoin(row._id, 'board', yes === true, note, `${me.firstName || ''} ${me.lastName || ''}`.trim() || 'The MGA board');
    if (!d.ok) throw new Error(d.error);
    return { ok: true, message: d.message, status: d.r.status };
});

// ---------- Money: balances the MGA watches, the accountant's P&L, and what the MGA controls ----------
export const boardMoney = webMethod(Permissions.SiteMember, async (season) => {
    const me = await admin('boardMoney');
    return (async () => {
        const yr = Number(season) || new Date().getFullYear();
        const book = await ALL(wixData.query('MoneyBook').eq('organizationId', ORG).descending('asOf'));
        const latest = {};
        for (const b of book.filter(x => x.kind === 'balance'))
            if (!latest[b.account]) latest[b.account] = b;
        const history = book.filter(x => x.kind === 'balance').slice(0, 40).map(b => ({ _id: b._id, account: b.account, amount: b.amount, asOf: b.asOf, note: b.note, by: b.by }));
        const pnls = book.filter(x => x.kind === 'pnl').map(p => ({ _id: p._id, label: p.label, fileName: p.fileName, asOf: p.asOf, by: p.by, lines: p.lines || [] }));
        const events = (await ALL(wixData.query('Events').eq('organizationId', ORG).eq('season', yr))).filter(e => e.status !== 'draft');
        const rows = [], club = await _cmbSettings();
        for (const ev of events.sort((a, b) => new Date(a.startDate) - new Date(b.startDate))) {
            const [skLines, entries, results] = await Promise.all([
                ALL(wixData.query('ClubCharges').eq('forEventId', ev._id).eq('type', 'skins').ne('status', 'void')).catch(() => []),
                ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered')),
                ALL(wixData.query('Results').eq('eventId', ev._id))
            ]);
            const fees = entries.reduce((s, e) => s + (Number(e.feeOwed) || Number(ev.entryFee) || 0), 0);
            const charged = entries.filter(e => e.feeCharged).length;
            const prizes = results.reduce((s, r) => s + (Number(r.prize) || 0), 0);
            const d = ev.details || {};
            const price = skinsPrice(ev, club.s.skinsPerDay), was = skinsCharged(ev, skLines); // same price and days as the pot on the Skins screen
            const inSkins = price.on ? entries.filter(e => (d.skinsEntry === 'all' ? e.skins !== false : !!e.skins)) : [];
            const skinsPot = Math.round(inSkins.reduce((t, e) => t + (e.memberId && was.has(e.memberId) ? was.get(e.memberId) : price.perDay), 0) * price.days * 100) / 100;
            rows.push({ _id: ev._id, title: ev.title, date: ev.startDate, players: entries.length, fees, charged, prizes, skinsPot, net: fees - prizes });
        }
        const tot = rows.reduce((t, r) => ({ players: t.players + r.players, fees: t.fees + r.fees, prizes: t.prizes + r.prizes, skinsPot: t.skinsPot + r.skinsPot, net: t.net + r.net }), { players: 0, fees: 0, prizes: 0, skinsPot: 0, net: 0 });
        return { canEdit: canDo(me, 'money'), season: yr, balances: Object.values(latest).map(b => ({ account: b.account, amount: b.amount, asOf: b.asOf, by: b.by })), history, pnls, events: rows, totals: tot };
    })();
});
export const boardSaveMoney = webMethod(Permissions.SiteMember, async (entry) => {
    const me = await admin('boardSaveMoney');
    return (async () => {
        const account = String(entry && entry.account || '').trim().slice(0, 60);
        const amount = Number(String(entry && entry.amount || '').replace(/[$,\s]/g, ''));
        if (!account || !isFinite(amount)) throw new Error('Pick an account and type the balance.');
        const asOf = entry.asOf ? new Date(entry.asOf + 'T12:00:00') : new Date();
        const row = await wixData.insert('MoneyBook', { organizationId: ORG, kind: 'balance', account, amount, asOf, note: String(entry.note || '').slice(0, 300), by: `${me.firstName} ${me.lastName}` }, SA);
        return { ok: true, _id: row._id };
    })();
});
// pnl: { label, fileName, asOf, lines: [{ section, account, amount }] } parsed in the browser from the accountant's export
// The newest accountant's P&L, for the notice on every admin's Today page (shown for 45 days, until dismissed)
export const boardMoneyNotice = webMethod(Permissions.SiteMember, async () => {
    await admin('boardMoneyNotice');
    return (async () => {
        const p = (await wixData.query('MoneyBook').eq('organizationId', ORG).eq('kind', 'pnl').descending('_createdDate').limit(1).find(SA)).items[0];
        if (!p || Date.now() - new Date(p._createdDate).getTime() > 45 * 864e5) return null;
        return { _id: p._id, label: p.label, asOf: p.asOf, uploadedAt: p.uploadedAt || p._createdDate, by: p.by, summary: p.summary || null };
    })();
});

export const boardImportPnl = webMethod(Permissions.SiteMember, async (pnl) => {
    const me = await admin('boardImportPnl');
    return (async () => {
        const lines = [].concat(pnl && pnl.lines || []).slice(0, 400).map(l => ({ section: String(l.section || '').slice(0, 60), account: String(l.account || '').slice(0, 120), amount: Number(l.amount) || 0, total: !!l.total }));
        if (!lines.length) throw new Error('No P&L lines found in that file.');
        const sm = (pnl && pnl.summary) || {};
        const nOrNull = x => (x === null || x === undefined || x === '' || !isFinite(Number(x))) ? null : Number(x);
        const summary = { income: nOrNull(sm.income), expenses: nOrNull(sm.expenses), net: nOrNull(sm.net), balance: nOrNull(sm.balance), balanceLabel: String(sm.balanceLabel || '').slice(0, 80) };
        const by = `${me.firstName} ${me.lastName}`;
        const label = String(pnl.label || 'Profit & Loss').slice(0, 120);
        const row = await wixData.insert('MoneyBook', { organizationId: ORG, kind: 'pnl', label, fileName: String(pnl.fileName || '').slice(0, 120), asOf: pnl.asOf ? new Date(pnl.asOf + 'T12:00:00') : new Date(), lines, summary, uploadedAt: new Date(), by }, SA);
        // The balance the reader found also updates the Balances tiles
        if (summary.balance !== null) await wixData.insert('MoneyBook', { organizationId: ORG, kind: 'balance', account: 'Cash per accountant\'s P&L', amount: summary.balance, asOf: new Date(), note: `${summary.balanceLabel || 'Balance'} on ${label}`, by }, SA);
        return { ok: true, _id: row._id, lines: lines.length };
    })();
});

// Tell Kevin: any board admin can leave a note from any board page. It lands on the Chat tab as the
// "Feedback for Kevin" thread (unread badge for the board). Replies stay in the board chat; nobody is texted.
// Ask the Board (Kevin, Dec 15 2026: "an 'ask the board' button on each page and the message should go to mgasccinfo@gmail.com").
// The MGA Admin header button (block bbs-askb-board) still calls this name; it now emails the board's inbox
// (backend/askBoard.js) with the sender's name, title, email and cell, and keeps the note in an "Ask the Board" thread on the
// Chat tab, instead of alerting Kevin. Earlier notes stay in the old "Feedback for Kevin" thread.
export const boardTellKevin = webMethod(Permissions.SiteMember, async (text, where) => {
    const me = await admin('boardTellKevin');
    return (async () => {
        const q = _askCheck({ text }, me);
        if (!q.ok) throw new Error(q.error);
        const page = 'MGA Admin \u203a ' + String(where || 'Board').replace(/\s+/g, ' ').trim().slice(0, 120);
        const chatRow = { organizationId: ORG, memberId: 'ask-board', memberName: 'Ask the Board', eventId: null, text: `${q.name}${q.title ? ' (' + q.title + ')' : ''}, on ${page}: ${q.text}`.slice(0, 4000), fromBoard: false, by: q.name, at: new Date(), seenByBoard: false, seenByPlayer: true };
        const r = await _sendBoardAsk(ORG, q, { page, admin: true, chatRow });
        return { ok: true, emailed: r.emailed, test: r.test };
    })();
});

export const boardChatThreads = webMethod(Permissions.SiteMember, async () => {
    await admin('boardChatThreads');
    return (async () => {
        const rows = (await wixData.query('BoardChat').eq('organizationId', ORG).descending('at').limit(400).find(SA)).items;
        const threads = new Map();
        for (const r of rows) {
            if (!threads.has(r.memberId)) threads.set(r.memberId, { memberId: r.memberId, name: r.memberName, last: r.text, lastFromBoard: !!r.fromBoard, at: r.at, unread: 0 });
            if (!r.fromBoard && !r.seenByBoard) threads.get(r.memberId).unread++;
        }
        return [...threads.values()];
    })();
});
export const boardChatUnread = webMethod(Permissions.SiteMember, async () => { await admin('boardChatUnread'); return wixData.query('BoardChat').eq('organizationId', ORG).eq('fromBoard', false).ne('seenByBoard', true).count(SA); });
export const boardChatThread = webMethod(Permissions.SiteMember, async (memberId) => {
    await admin('boardChatThread');
    return (async () => {
        const rows = (await wixData.query('BoardChat').eq('memberId', memberId).descending('at').limit(100).find(SA)).items.reverse();
        for (const r of rows.filter(x => !x.fromBoard && !x.seenByBoard)) await wixData.update('BoardChat', { ...r, seenByBoard: true }, SA);
        const m = /^pro-/.test(memberId) ? null : await wixData.get('Members', memberId, SA).catch(() => null);
        return {
            name: rows.length ? rows[0].memberName : '',
            cell: m ? m.cell || m.phone || null : null,
            email: m ? m.email || null : null,
            rows: rows.map(r => ({ text: r.text, fromBoard: !!r.fromBoard, by: r.fromBoard ? r.by : r.memberName, at: r.at }))
        };
    })();
});
export const boardChatReply = webMethod(Permissions.SiteMember, async (memberId, text) => {
    const me = await admin('boardChatReply');
    return (async () => {
        const t = String(text || '').trim().slice(0, 1000);
        if (!t) throw new Error('Type a reply first.');
        const last = (await wixData.query('BoardChat').eq('memberId', memberId).descending('at').limit(1).find(SA)).items[0];
        await wixData.insert('BoardChat', { organizationId: ORG, memberId, memberName: last ? last.memberName : '', eventId: last ? last.eventId : null, text: t, fromBoard: true, by: `${me.nickname || me.firstName} ${me.lastName}`, at: new Date(), seenByBoard: true, seenByPlayer: false }, SA);
        let texted = false;
        const m = /^pro-/.test(memberId) ? null : await wixData.get('Members', memberId, SA).catch(() => null);
        if (m && (m.cell || m.phone)) texted = (await sendText(m.cell || m.phone, `MGA board: ${t.slice(0, 300)}`).catch(() => ({ ok: false }))).ok;
        return { ok: true, texted };
    })();
});

/* ---------------- Club events we promote (LGA, FGA, the club): flyer, sign-up link, reminder emails ---------------- */
const PROMO_FIELDS = ['host', 'title', 'date', 'registerBy', 'price', 'details', 'registerUrl', 'flyerUrl', 'flyerImage', 'contact', 'showUntil', 'status'];
/* ---------- Message the board (Kevin, Dec 15 2026): Kevin only. Rules: backend/boardMessage.js ---------- */
async function _bmMe(fn) {
    const me = await admin(fn);
    if (!_OWN_ROWS.has(me)) throw new Error('Only Kevin can message the board from here.');
    return me;
}
async function _bmRows() { return ALL(wixData.query('Members').eq('organizationId', ORG)); }
export const boardMessageInfo = webMethod(Permissions.SiteMember, async () => {
    const me = await _bmMe('boardMessageInfo');
    return (async () => {
        const [rows, sent] = await Promise.all([_bmRows(), _bmSent(20)]);
        const r = _bmTo(rows), first = _bmLoginMsg();
        return { to: r.to.map(x => ({ name: `${x.firstName} ${x.lastName}`.trim(), title: x.title, email: x.email })), noEmail: r.noEmail,
            myEmail: me.email || '', loginInfo: first, sent: sent.map(x => ({ subject: x.subject, body: x.body, at: x.at, count: x.to.length, failed: x.failed })) };
    })();
});
/** A copy to Kevin only, for real, so he sees exactly what the board gets. Not logged as a board message. */
export const boardMessageTest = webMethod(Permissions.SiteMember, async (subject, text) => {
    const me = await _bmMe('boardMessageTest');
    return (async () => {
        const c = _bmClean(subject, text); if (!c.ok) throw new Error(c.message);
        if (!me.email) throw new Error('Your roster entry has no email address.');
        const r = await _bmSend({ email: me.email, firstName: me.firstName, lastName: me.lastName, organizationId: ORG }, '[Your copy] ' + c.subject, c.text, true);
        if (!r.ok) throw new Error('The copy could not be sent: ' + (r.reason || 'error'));
        return { ok: true, to: me.email };
    })();
});
/** Sends the message to every active board member. confirm must be 'SEND'. loginInfo: this is the board's log-in message,
 *  so the member log-in email tomorrow skips them (they are never sent the log-in twice). */
export const boardMessageSend = webMethod(Permissions.SiteMember, async (subject, text, confirm, loginInfo) => {
    const me = await _bmMe('boardMessageSend');
    return (async () => {
        if (confirm !== 'SEND') throw new Error('Tap Send to confirm.');
        const c = _bmClean(subject, text); if (!c.ok) throw new Error(c.message);
        const r = _bmTo(await _bmRows());
        let sent = 0; const failed = [];
        for (let i = 0; i < r.to.length; i += 5) {
            const rs = await Promise.all(r.to.slice(i, i + 5).map(x => _bmSend({ ...x, organizationId: ORG }, c.subject, c.text).catch(e => ({ ok: false, reason: String((e && e.message) || e) }))));
            for (let j = 0; j < rs.length; j++) {
                const x = r.to[i + j];
                if (rs[j].ok) { sent++; if (loginInfo === true) await _bmMarkLogin(x.email, c.subject).catch(() => null); }
                else failed.push(`${x.firstName} ${x.lastName}`.trim());
            }
        }
        return { sent, failed, total: r.to.length };
    })();
});
/* ---------- One-tap log-in email to every member (Kevin, Dec 15 2026). Rules: backend/loginEmail.js ---------- */
async function _lePlanNow() {
    const [rows, sent] = await Promise.all([ALL(wixData.query('Members').eq('organizationId', ORG)), _leSentTo()]);
    return _lePlan(rows, sent);
}
export const boardLoginEmailInfo = webMethod(Permissions.SiteMember, async () => {
    const me = await admin('boardLoginEmailInfo');
    return (async () => {
        const p = await _lePlanNow(), m = _leText();
        return { subject: m.subject, text: m.text, total: p.total, already: p.already, left: p.todo.length, noEmail: p.noEmail, myEmail: me.email || '' };
    })();
});
/** A copy to the board member who taps it, for real, so he sees exactly what members get. Not counted as sent. */
export const boardLoginEmailTest = webMethod(Permissions.SiteMember, async () => {
    const me = await admin('boardLoginEmailTest');
    return (async () => {
        _vaNoWrite(me);
        if (!me.email) throw new Error('Your roster entry has no email address.');
        const m = _leText();
        const r = await _leSend({ email: me.email, firstName: me.firstName, lastName: me.lastName, organizationId: ORG }, '[Your copy] ' + m.subject, m.text, true);
        if (!r.ok) throw new Error('The copy could not be sent: ' + (r.reason || 'error'));
        return { ok: true, to: me.email };
    })();
});
/** Sends the next batch to members who don't have it yet. The page calls it again until left is 0. confirm must be 'SEND'. */
export const boardLoginEmailBatch = webMethod(Permissions.SiteMember, async (confirm) => {
    const me = await admin('boardLoginEmailBatch');
    return (async () => {
        _vaNoWrite(me);
        if (confirm !== 'SEND') throw new Error('Tap Send to confirm.');
        const p = await _lePlanNow(), m = _leText();
        const batch = p.todo.slice(0, _LE_BATCH);
        let sent = 0; const failed = [];
        for (let i = 0; i < batch.length; i += 5) {
            const rs = await Promise.all(batch.slice(i, i + 5).map(x => _leSend({ ...x, organizationId: ORG }, m.subject, m.text).catch(e => ({ ok: false, reason: String((e && e.message) || e) }))));
            rs.forEach((r, j) => { if (r.ok) sent++; else failed.push(`${batch[i + j].firstName} ${batch[i + j].lastName}`.trim()); });
        }
        return { sent, failed, left: Math.max(0, p.todo.length - sent), total: p.total };
    })();
});
export const boardPromos = webMethod(Permissions.SiteMember, async () => {
    await admin('boardPromos');
    return (async () => {
        const [list, sent] = await Promise.all([ALL(wixData.query('Promotions').eq('organizationId', ORG).descending('date')), ALL(wixData.query('EventMessages').eq('organizationId', ORG).isNotEmpty('promoId').descending('sendAt'))]);
        return list.map(p => ({ ...p, messages: sent.filter(m => m.promoId === p._id).map(m => ({ _id: m._id, kind: m.kind, subject: m.subject, status: m.status, sendAt: m.sendAt, sentCount: m.sentCount || 0 })) }));
    })();
});
export const boardSavePromo = webMethod(Permissions.SiteMember, async (p) => {
    await admin('boardSavePromo');
    return (async () => {
        if (!String(p.title || '').trim()) throw new Error('Give the event a name.');
        for (const k of ['registerUrl', 'flyerUrl'])
            if (p[k] && !/^https?:\/\//i.test(p[k])) throw new Error('Links should start with https://');
        const cur = p._id ? await wixData.get('Promotions', p._id, SA).catch(() => null) : null;
        const row = cur || { organizationId: ORG, status: 'showing' };
        for (const k of PROMO_FIELDS)
            if (k in p) row[k] = ['date', 'registerBy', 'showUntil'].includes(k) ? (p[k] ? new Date(p[k]) : null) : p[k];
        if (!row.showUntil && row.date) row.showUntil = new Date(new Date(row.date).getTime() + 864e5);
        return cur ? wixData.update('Promotions', row, SA) : wixData.insert('Promotions', row, SA);
    })();
});
export const boardDeletePromo = webMethod(Permissions.SiteMember, async (id) => { await admin('boardDeletePromo'); return wixData.remove('Promotions', id, SA); });
/** Flyer upload from the phone or computer (image or PDF, sent as base64). */
export const boardUploadFlyer = webMethod(Permissions.SiteMember, async (name, mime, base64) => {
    await admin('boardUploadFlyer');
    return (async () => {
        if (!/^(image\/(png|jpe?g|gif|webp)|application\/pdf)$/.test(mime)) throw new Error('Upload a picture (JPG/PNG) or a PDF.');
        const buf = Buffer.from(base64, 'base64');
        if (buf.length > 12e6) throw new Error('That file is over 12 MB.');
        const up = await mediaManager.upload('/MGA flyers', buf, String(name || 'flyer').replace(/[^\w.-]+/g, '-'), { mediaOptions: { mimeType: mime, mediaType: mime === 'application/pdf' ? 'document' : 'image' }, metadataOptions: { isPrivate: false, isVisitorUpload: false } });
        const url = mime === 'application/pdf' ? await mediaManager.getDownloadUrl(up.fileUrl, undefined, name) : `https://static.wixstatic.com/media/${String(up.fileUrl).replace(/^wix:image:\/\/v1\//, '').split('/')[0]}`;
        return { url, image: mime !== 'application/pdf' ? url : null, fileUrl: up.fileUrl };
    })();
});
export const boardPromoDraft = webMethod(Permissions.SiteMember, async (id, reminder) => {
    await admin('boardPromoDraft');
    return (async () => {
        const p = await wixData.get('Promotions', id, SA);
        const info = await orgInfo(ORG);
        return promoMessage(p, { ...info, reminder: !!reminder });
    })();
});
export const boardSendPromo = webMethod(Permissions.SiteMember, async (id, subject, text, at, reminder) => {
    await admin('boardSendPromo');
    return (async () => {
        const p = await wixData.get('Promotions', id, SA);
        if (!String(subject || '').trim() || !String(text || '').trim()) throw new Error('The message is empty.');
        return sendPromo(p, { subject, text, at, kind: reminder ? 'promo-reminder' : 'promo' });
    })();
});
export const boardCancelPromoMessage = webMethod(Permissions.SiteMember, async (msgId) => {
    await admin('boardCancelPromoMessage');
    return (async () => {
        const m = await wixData.get('EventMessages', msgId, SA);
        if (m.status !== 'approved') throw new Error('Already sent.');
        return wixData.update('EventMessages', { ...m, status: 'skipped' }, SA);
    })();
});

/* ---------------- Each player's current handicap, now (email + text) ---------------- */
export const boardSendHandicaps = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardSendHandicaps');
    return (async () => {
        await ensureEventMessages(eventId);
        const row = await wixData.get('EventMessages', `${eventId}-handicap`, SA).catch(() => null);
        if (!row) throw new Error('This event has no handicap notice yet \u2014 save the event first.');
        const r = await sendMessage({ ...row, status: 'approved' });
        if (r.emails || r.texts) { const cur = await wixData.get('EventMessages', row._id, SA);
            await wixData.update('EventMessages', { ...cur, status: 'sent' }, SA); }
        return r;
    })();
});

/* ---------------- Charge list to the pro shop (entry fees + skins buy-ins not yet charged) ---------------- */
async function chargeDraft(eventId) {
    const ev = await wixData.get('Events', eventId, SA);
    const [entries, org] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', eventId)), orgOf(ev.organizationId || ORG)]);
    const d = ev.details || {},
        pro = (org && org.settings && org.settings.pro) || {};
    const [club, lines] = await Promise.all([_cmbSettings(), ALL(wixData.query('ClubCharges').eq('forEventId', eventId).eq('type', 'skins').ne('status', 'void')).catch(() => [])]);
    const price = skinsPrice(ev, club.s.skinsPerDay), was = skinsCharged(ev, lines); // the event's own price; a player already charged keeps what he was charged
    const m = chargeListMessage(ev, entries, { skinsFor: e => Math.round((e.memberId && was.has(e.memberId) ? was.get(e.memberId) : price.perDay) * price.days * 100) / 100, skinsAll: d.skinsEntry === 'all', skinsDays: price.days, greeting: `${pro.name || 'Hi'},`, orgTitle: org && org.title });
    return { ...m, pro };
}
export const boardChargeList = webMethod(Permissions.SiteMember, async (eventId) => { await admin('boardChargeList'); return chargeDraft(eventId); });
export const boardSendChargeList = webMethod(Permissions.SiteMember, async (eventId, subject, text, markCharged) => {
    await admin('boardSendChargeList');
    return (async () => {
        const d = await chargeDraft(eventId);
        d.pro = await _proFor(await wixData.get('Events', eventId, SA), d.pro);
        if (!d.pro.email) throw new Error('Add the pro\u2019s email first (Today \u2192 Send pairings to the pro).');
        const r = await sendEmail({ email: d.pro.email, firstName: d.pro.name || '' }, subject, text).catch(e => ({ ok: false, reason: String(e.message || e) }));
        let marked = 0;
        if (r.ok && markCharged) {
            const rows = (await ALL(wixData.query('Entries').eq('eventId', eventId))).filter(e => !e.feeCharged && ['entered', 'late cancel', 'NS', 'WD', 'DQ'].includes(e.status));
            rows.forEach(e => { e.feeCharged = true; });
            for (let i = 0; i < rows.length; i += 500) await wixData.bulkUpdate('Entries', rows.slice(i, i + 500), SA);
            marked = rows.length;
        }
        return { ok: !!r.ok, reason: r.reason || null, marked, to: d.pro.email };
    })();
});

/* ---------------- Board meeting minutes: filed under the tournament month, emailed to the board ---------------- */
async function boardMembers() {
    return (await ALL(wixData.query('Members').eq('organizationId', ORG))).filter(m => ['admin', 'board', 'owner'].includes(String(m.role || '').toLowerCase()) && m.active !== false);
}
export const boardMinutesList = webMethod(Permissions.SiteMember, async () => {
    await admin('boardMinutesList');
    return (async () => {
        const [list, events] = await Promise.all([ALL(wixData.query('Minutes').eq('organizationId', ORG).descending('meetingDate')), ALL(wixData.query('Events').eq('organizationId', ORG))]);
        const ev = new Map(events.map(e => [e._id, e]));
        return list.map(m => ({ ...m, eventTitle: m.eventId && ev.get(m.eventId) ? ev.get(m.eventId).title : null }));
    })();
});
/** Suggest action items and change flags from the notes as he types. */
export const boardMinutesCheck = webMethod(Permissions.SiteMember, async (notes, actions) => { await admin('boardMinutesCheck'); return { flags: detectFlags(notes, actions), actions: extractActions(notes) }; });
export const boardSaveMinutes = webMethod(Permissions.SiteMember, async (m) => {
    const me = await admin('boardSaveMinutes');
    return (async () => {
        const cur = m._id ? await wixData.get('Minutes', m._id, SA).catch(() => null) : null;
        if (cur && cur.status === 'sent') throw new Error('These minutes were already sent. Add a note to a new set instead.');
        const events = await ALL(wixData.query('Events').eq('organizationId', ORG));
        const meetingDate = m.meetingDate ? new Date(m.meetingDate) : new Date();
        const month = eventForMonth(events, meetingDate);
        const actions = (m.actions || []).filter(a => String(a.text || '').trim()).map(a => ({ text: String(a.text).trim(), owner: String(a.owner || '').trim(), due: String(a.due || '').trim(), done: !!a.done }));
        const auto = detectFlags(m.notes, actions);
        // the recorder can add flags but can't clear the automatic ones — only another board member's approval clears them
        const flags = [];
        const seen = new Set();
        for (const f of auto.concat(m.flags || [])) { if (!f || !f.text) continue; const t = String(f.text).slice(0, 300); if (seen.has(t)) continue;
            seen.add(t);
            flags.push({ kind: f.kind === 'rule' ? 'rule' : 'communication', text: t }); }
        const row = {
            ...(cur || { organizationId: ORG, recordedBy: `${me.firstName} ${me.lastName}`, recordedById: me._id, createdAt: new Date() }),
            meetingDate,
            month: month.month,
            eventId: m.eventId || (month.event ? month.event._id : null),
            attendees: String(m.attendees || '').trim(),
            notes: String(m.notes || ''),
            actions,
            flags,
            status: flags.length ? 'needs approval' : 'ready',
            approvedBy: null,
            approvedAt: null
        };
        const saved = cur ? await wixData.update('Minutes', row, SA) : await wixData.insert('Minutes', row, SA);
        if (flags.length) await wixData.insert('BoardChat', { organizationId: ORG, memberId: 'minutes', memberName: 'Minutes for approval', text: `${row.recordedBy}'s minutes from ${meetingDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' })} need approval before they go out: ${flags.length} change${flags.length > 1 ? 's' : ''} flagged (${flags.map(f => f.kind).join(', ')}). Open Today \u2192 Minutes.`, fromBoard: false, at: new Date(), seenByBoard: false }, SA).catch(() => null);
        return saved;
    })();
});
export const boardApproveMinutes = webMethod(Permissions.SiteMember, async (id) => {
    const me = await admin('boardApproveMinutes');
    return (async () => {
        const m = await wixData.get('Minutes', id, SA);
        if (m.status !== 'needs approval') return m;
        const board = await boardMembers();
        if (m.recordedById === me._id && board.length > 1) throw new Error('Another board member needs to approve these \u2014 they flag a rule or members\u2019 communication change.');
        return wixData.update('Minutes', { ...m, status: 'ready', approvedBy: `${me.firstName} ${me.lastName}`, approvedAt: new Date() }, SA);
    })();
});
export const boardDeleteMinutes = webMethod(Permissions.SiteMember, async (id) => { await admin('boardDeleteMinutes'); const m = await wixData.get('Minutes', id, SA); if (m.status === 'sent') throw new Error('Sent minutes are kept for the record.'); return wixData.remove('Minutes', id, SA); });
export const boardSendMinutes = webMethod(Permissions.SiteMember, async (id) => {
    await admin('boardSendMinutes');
    return (async () => {
        const m = await wixData.get('Minutes', id, SA);
        if (m.status === 'needs approval') throw new Error('These minutes need another board member\u2019s approval first.');
        const ev = m.eventId ? await wixData.get('Events', m.eventId, SA).catch(() => null) : null;
        const info = await orgInfo(ORG);
        const mail = minutesEmail(m, ev, info);
        const board = (await boardMembers()).filter(b => b.email);
        let sent = 0;
        const problems = new Set();
        for (const b of board) { const r = await sendEmail({ email: b.email, firstName: b.nickname || b.firstName, lastName: b.lastName }, mail.subject, mail.text).catch(e => ({ ok: false, reason: String(e.message || e) }));
            r.ok ? sent++ : problems.add(r.reason); }
        await wixData.update('Minutes', { ...m, status: sent ? 'sent' : m.status, sentAt: sent ? new Date() : null, sentCount: sent }, SA);
        return { sent, board: board.length, problems: [...problems], subject: mail.subject, text: mail.text, emails: board.map(b => b.email) };
    })();
});
export const boardToggleAction = webMethod(Permissions.SiteMember, async (id, i, done) => {
    await admin('boardToggleAction');
    return (async () => {
        const m = await wixData.get('Minutes', id, SA);
        if (m.actions && m.actions[i]) m.actions[i].done = !!done;
        return wixData.update('Minutes', m, SA);
    })();
});

/* ---------------- Posted results sheets (PDF) and the policies handbook ---------------- */
/** Match uploaded results sheets to events by the date in the file name (011026_1r.pdf → Jan 10, 2026). */
export const boardMatchResultFiles = webMethod(Permissions.SiteMember, async (names) => {
    await admin('boardMatchResultFiles');
    return (async () => {
        const events = await ALL(wixData.query('Events').eq('organizationId', ORG));
        const ymd = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
        return (names || []).map(n => { const d = dateFromFileName(n); const ev = d ? events.find(e => e.startDate && ymd(e.startDate) === d) || events.find(e => e.endDate && ymd(e.endDate) === d) : null; return { name: n, date: d, eventId: ev ? ev._id : null, title: ev ? ev.title : null }; });
    })();
});
export const boardSetResultsPdf = webMethod(Permissions.SiteMember, async (eventId, url) => {
    await admin('boardSetResultsPdf');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        ev.resultsPdf = url || null;
        await wixData.update('Events', ev, SA);
        return { ok: true, title: ev.title };
    })();
});
export const boardSetHandbook = webMethod(Permissions.SiteMember, async (url, title) => {
    const me = await admin('boardSetHandbook');
    return (async () => {
        const org = await orgOf(me.organizationId || ORG);
        org.settings = { ...(org.settings || {}), handbook: url ? { url, title: title || 'Policies and Procedures Handbook', updatedAt: new Date() } : null };
        await wixData.update('Organizations', org, SA);
        return org.settings.handbook;
    })();
});
/** What's posted now: every event with a results sheet, plus the handbook (so a wrong upload can be taken down). */
export const boardPostedSheets = webMethod(Permissions.SiteMember, async () => {
    const me = await admin('boardPostedSheets');
    return (async () => {
        const evs = await ALL(wixData.query('Events').eq('organizationId', me.organizationId || ORG).isNotEmpty('resultsPdf'));
        const org = await orgOf(me.organizationId || ORG);
        return { sheets: evs.sort((a, b) => new Date(b.startDate) - new Date(a.startDate)).map(e => ({ eventId: e._id, title: e.title, startDate: e.startDate, url: e.resultsPdf })), handbook: (org.settings && org.settings.handbook) || null };
    })();
});

/* ---------------- Find: "Turkey Trot results last 3 years", "current handicaps", "who hasn't paid" … ---------------- */
const tbl = (title, columns, rows, extra = {}) => ({ kind: 'table', title, columns, rows, ...extra });
async function findResults(q, events) {
    let withResults = null;
    if (!q.rest) { const rs = await ALL(q.season ? wixData.query('Results').eq('organizationId', ORG).eq('season', q.season) : wixData.query('Results').eq('organizationId', ORG));
        withResults = new Set(rs.map(r => r.eventId)); }
    let list = q.rest ? matchEvents(events, q.rest) : events.filter(e => e.resultsPublishedAt || e.resultsPdf || e.horseRace || withResults.has(e._id));
    if (q.season) list = list.filter(e => new Date(e.startDate).getFullYear() === q.season);
    list = list.filter(e => new Date(e.startDate) <= new Date()).sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
    if (q.years) { const since = new Date().getFullYear() - q.years + 1;
        list = list.filter(e => new Date(e.startDate).getFullYear() >= since); } else if (!q.season) list = list.slice(0, q.rest ? 6 : 8);
    if (!list.length) return [{ kind: 'note', title: 'No results found', text: `No past events match “${q.rest}”. Try the event's name, like "Fall Classic" or "Masters".` }];
    const ids = list.map(e => e._id);
    const [rows, side] = await Promise.all([ALL(wixData.query('Results').hasSome('eventId', ids)), ALL(wixData.query('SidePrizes').hasSome('eventId', ids))]);
    return list.map(e => {
        if (e.horseRace && e.horseRace.log && e.horseRace.log.length) { const hr = horseRaceStandings(e.horseRace.field || [], e.horseRace.log); return tbl(`${new Date(e.startDate).getFullYear()} ${e.title} \u2014 horse race`, ['Finish', 'Player', 'Knocked out on', 'Score', 'Note'], hr.order.map(o => [o.placeText, o.name, o.hole ? `Hole ${o.hole}` : '', o.score ?? '', o.note || ''])); }
        const r = rows.filter(x => x.eventId === e._id && x.placeKind && (x.place <= 3 || x.prize));
        const seen = new Set();
        let lines = r.sort((a, b) => (a.flightNumber || 0) - (b.flightNumber || 0) || String(a.placeKind).localeCompare(String(b.placeKind)) || (a.place || 9) - (b.place || 9))
            .filter(x => { const k = `${x.flightNumber}|${x.placeKind}|${x.unitId}`; if (seen.has(k)) return false;
                seen.add(k); return true; })
            .map(x => [x.flightTitle || (x.flightNumber ? `Flight ${x.flightNumber}` : ''), x.placeText || `${x.place} ${x.placeKind}`, x.unitName || x.playerName, x.placeKind === 'Net' ? x.net : x.gross, x.prize ? `$${Number(x.prize).toFixed(2)}` : '', x.finishPoints || '']);
        if (!lines.length) { // older seasons: points/earnings rows without flight places
            lines = rows.filter(x => x.eventId === e._id && (Number(x.prize) || Number(x.finishPoints) || Number(x.points))).sort((a, b) => (Number(b.prize) || 0) - (Number(a.prize) || 0) || (Number(b.finishPoints || b.points) || 0) - (Number(a.finishPoints || a.points) || 0)).slice(0, 15)
                .map(x => [x.flightTitle || (x.flightNumber ? `Flight ${x.flightNumber}` : ''), x.placeText || '', x.unitName || x.playerName, x.net ?? x.gross ?? '', x.prize ? `$${Number(x.prize).toFixed(2)}` : '', x.finishPoints || x.points || '']);
        }
        const sk = side.filter(x => x.eventId === e._id);
        return tbl(`${new Date(e.startDate).getFullYear()} ${e.title} — ${new Date(e.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' })}`,
            ['Flight', 'Place', 'Player / team', 'Score', 'Prize', 'POY pts'], lines, {
                note: lines.length ? (e.format || '') : (e.resultsPdf ? 'Results are on the posted sheet.' : 'No results entered for this event.'),
                links: e.resultsPdf ? [{ label: 'Posted results sheet (PDF)', url: e.resultsPdf }] : [],
                sub: sk.length ? sk.map(x => `${x.type}${x.hole ? ` #${x.hole}` : ''}: ${x.winnerNames}${x.amount ? ` $${Number(x.amount).toFixed(2)}` : ''}`).join(' · ') : ''
            });
    });
}
async function findHandicaps(q) {
    const [members, hcps, tees] = await Promise.all([ALL(wixData.query('Members').eq('organizationId', ORG).ne('active', false)), ALL(wixData.query('Handicaps').eq('organizationId', ORG).descending('asOf')), ALL(wixData.query('Tees').eq('courseId', 'sterling'))]);
    const latest = new Map();
    for (const h of hcps)
        if (!latest.has(h.memberId)) latest.set(h.memberId, h);
    const white = tees.find(t => t.title === 'White');
    const f = q.rest ? q.rest.split(' ').filter(Boolean) : [];
    const list = members.filter(m => !f.length || f.every(w => `${m.lastName} ${m.firstName} ${m.nickname || ''}`.toLowerCase().includes(w))).sort((a, b) => `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`));
    const rows = list.map(m => {
        const h = latest.get(m._id) || {};
        // P1 item 2 (Dec 5 2026): all three numbers on the White tee (the course handicap was on the player's own tee and
        // the Competition Handicap on the tee it was earned on, so "Plays to" could read above "MGA Competition").
        const n = white ? handicapOnTee(h.index ?? null, h.competitionHandicap ?? null, h.adjustment || 0, white, baseTee(tees, m.chosenTee, 'sterling')) : { ch: null, comp: h.competitionHandicap ?? null, play: null };
        return [lastFirst(m), hcpTxt(h.index) ?? '–', hcpTxt(n.ch) ?? '–', hcpTxt(n.comp) ?? '–', hcpTxt(n.play) ?? '–', h.asOf ? new Date(h.asOf).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''];
    });
    return [tbl(`Current handicaps${f.length ? ` — “${q.rest}”` : ''} (${rows.length})`, ['Player', 'GHIN Index', 'Course hcp (White)', 'MGA Tournament (White)', 'MGA Competition (White)', 'As of'], rows, { note: 'All on the White tee. MGA Competition Handicap = the lower of the course handicap and the MGA Tournament Handicap, plus any board adjustment. Each player’s own tee may differ.' })];
}
async function findPlayer(q, events) {
    const w = q.rest.split(' ').filter(Boolean);
    const members = (await ALL(wixData.query('Members').eq('organizationId', ORG))).filter(m => w.every(x => `${m.lastName} ${m.firstName} ${m.nickname || ''}`.toLowerCase().includes(x)));
    if (!members.length) return [{ kind: 'note', title: 'Nothing found', text: `No player or event matches “${q.rest}”. Try: ${FIND_CHIPS.slice(0, 5).join(' · ')}.` }];
    const out = [];
    // Kurt Lilley via Kevin, Dec 21 2026: a player look-up shows his MGA Competition Handicap too, on each Sterling tee
    // (handicapOnTee from his own tee, as the Handicaps list and the member pages work it out).
    const sTees = (await ALL(wixData.query('Tees').eq('courseId', 'sterling')).catch(() => [])).filter(t => t.slope && t.rating !== undefined && t.rating !== null)
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
    const compLine = (m, h) => {
        const base = baseTee(sTees, m.chosenTee, 'sterling');
        if (!base) return '';
        const by = sTees.map(t => `${t.title} ${hcpTxt(handicapOnTee(h.index ?? null, h.competitionHandicap ?? null, h.adjustment || 0, t, base).play) ?? '–'}`);
        return ` · MGA Competition (${base.title}) ${hcpTxt(handicapOnTee(h.index ?? null, h.competitionHandicap ?? null, h.adjustment || 0, base, base).play) ?? '–'} · by tee: ${by.join(', ')}`;
    };
    // Kevin, Dec 21 2026 ("so long as we can look them up"): the member's cell, else the phone on his row.
    for (const m of members.slice(0, 3)) {
        const [res, h] = await Promise.all([ALL(wixData.query('Results').eq('memberId', m._id).descending('eventDate')), wixData.query('Handicaps').eq('memberId', m._id).descending('asOf').limit(1).find(SA).then(r => r.items[0] || {})]);
        const seen = new Set();
        const rows = res.filter(r => { if (seen.has(r.eventId)) return false;
            seen.add(r.eventId); return true; }).slice(0, 20).map(r => [r.eventDate ? new Date(r.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '', r.eventName || '', r.flightNumber ? `F${r.flightNumber}` : '', r.gross ?? '', r.net ?? '', r.placeText || '', r.prize ? `$${Number(r.prize).toFixed(2)}` : '', r.points ?? '']);
        out.push(tbl(`${lastFirst(m)} — GHIN ${hcpTxt(h.index) ?? '–'} · MGA Tournament ${hcpTxt(h.competitionHandicap) ?? '–'}${compLine(m, h)}${(m.cell || m.phone) ? ` · ${m.cell || m.phone}` : ''}`, ['Date', 'Event', 'Flight', 'Gross', 'Net', 'Finish', 'Prize', 'Points'], rows, { note: rows.length ? '' : 'No results on file.' }));
    }
    return out;
}
export const boardFind = webMethod(Permissions.SiteMember, async (text, eventId) => {
    await admin('boardFind');
    return (async () => {
        const q = parseQuery(text);
        const events = await ALL(wixData.query('Events').eq('organizationId', ORG));
        const ev = eventId ? events.find(e => e._id === eventId) : null;
        const evName = ev ? `${ev.title} (${new Date(ev.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})` : '';
        let cards;
        switch (q.intent) {
        case 'results':
            cards = await findResults(q, events);
            break;
        case 'handicaps':
            cards = await findHandicaps(q);
            break;
        case 'player':
            cards = await findPlayer(q, events);
            break;
        case 'pairings': {
            if (!ev) { cards = [{ kind: 'note', title: 'Pick an event', text: 'Choose the event above first.' }]; break; }
            const g = await pairingGroups(ev);
            cards = [tbl(`Flights & pairings — ${evName}`, ['Group', 'Player', 'Flight', 'Tee', 'MGA Competition Hcp'], g.flatMap(x => x.players.map((p, i) => [i === 0 ? (x.start || x.label) : '', p.name, p.flight || '', p.tee || '', p.handicap ?? ''])), { actions: [{ label: 'Edit flights', go: 'flights' }, { label: 'Print scorecards', go: 'cards' }, { label: 'Send to the pro', fn: 'proForm' }] })];
            break;
        }
        case 'field': {
            if (!ev) { cards = []; break; }
            const en = await ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'waitlist']));
            cards = [tbl(`Signed up — ${evName}: ${en.filter(e => e.status === 'entered').length}${ev.fieldLimit ? ` of ${ev.fieldLimit}` : ''}`, ['Player', 'Status', 'Signed up', 'Tee', 'MGA Competition Hcp', 'Skins'],
                en.sort((a, b) => String(a.playerName).localeCompare(String(b.playerName))).map(e => [e.playerName || e.guestName, e.status === 'waitlist' ? `waitlist #${e.waitlistPosition || ''}` : 'in', e.signedUpAt ? new Date(e.signedUpAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '', e.teeChoice || '', e.tournamentHandicap ?? '', e.skins ? 'yes' : '']), { actions: [{ label: 'Send reminder + field', fn: "qDraft('field')" }] })];
            break;
        }
        case 'unpaid': { if (!ev) { cards = []; break; } const d = await chargeDraft(ev._id);
            cards = [{ kind: 'text', title: `Who hasn’t been charged — ${evName}`, text: d.text, actions: [{ label: 'Send to the pro shop', fn: 'chargeForm' }] }]; break; }
        case 'skins': {
            if (!ev) { cards = []; break; }
            const d = await skinsData(ev._id);
            cards = d.games.length ? d.games.map(g => g.error ? { kind: 'note', title: g.label || 'Skins', text: g.error } : tbl(`${g.label} — ${evName} · pot $${g.pot.toFixed(2)}${g.value ? ` · $${g.value.toFixed(2)} a skin` : ''}`, ['Player', 'Skins', 'Holes', 'Won'], g.winners.map(w => [w.name, w.skins, w.holes.join(', '), `$${w.money.toFixed(2)}`]), { actions: [{ label: 'Enter cards', go: 'skins' }] })) :
                [{ kind: 'note', title: 'No skins', text: `${evName} has no skins game. Turn it on in the event.` }];
            break;
        }
        case 'poy': {
            const season = q.season || new Date().getFullYear();
            // oldSite rows (winners copied from the old site, Dec 8 2026) are history only, not standings
            const rows = await ALL(wixData.query('Results').eq('organizationId', ORG).eq('season', season).ne('isGuest', true).ne('oldSite', true));
            const fin = await finalSeasonList(ORG, season, 24);
            const list = fin || poyStandings(rows.map(r => ({ memberId: r.memberId, name: r.playerName, eventId: r.eventId, points: r.points, money: r.prize })), { cutoff: 24 });
            cards = [tbl(`${season} Player of the Year`, ['Rank', 'Player', 'Events', 'Prize $', 'Points'], list.map(m => [m.rankText || m.rank, m.name, m.events, m.money ? `$${Number(m.money).toFixed(2)}` : '', m.points]))];
            break;
        }
        case 'cards':
            cards = [{ kind: 'go', go: 'cards' }];
            break;
        case 'minutes':
            cards = [{ kind: 'go', go: 'minutes' }];
            break;
        case 'policies': {
            const org = await orgOf(ORG);
            const hb = org && org.settings && org.settings.handbook;
            cards = [{ kind: 'note', title: 'Policies & bylaws', text: hb ? `${hb.title} — posted ${new Date(hb.updatedAt).toLocaleDateString('en-US')}` : 'The handbook isn’t posted yet. Upload it under Scores & Results → Posted sheets.', links: hb ? [{ label: 'Open the handbook (PDF)', url: hb.url }] : [] }];
            break;
        }
        default:
            cards = [{ kind: 'note', title: 'Try one of these', text: FIND_CHIPS.join(' · ') }];
        }
        return { query: text, intent: q.intent, cards };
    })();
});

/* ---------------- Horse race (optional per event): knock players out hole by hole; results show who went out where ---------------- */
/** A closed season's final list (backend/finalSeason.js), or null when the season is still counted from the results. */
async function finalSeasonList(orgId, season, cutoff) {
    if (!isFinalSeason(orgId, season)) return null;
    const ml = await ALL(wixData.query('MoneyList').eq('organizationId', orgId).eq('season', Number(season)));
    return ml.length ? finalStandings(ml, cutoff) : null;
}
/** Who qualifies: the top N (org setting, default 24) in that season's Player of the Year points, ties at the cut included. */
async function horseRaceQualifiers(ev) {
    const org = await orgOf(ev.organizationId || ORG);
    const cutoff = (org && org.settings && org.settings.horseRaceCutoff) || 24;
    const season = new Date(ev.startDate).getFullYear();
    const rows = (await ALL(wixData.query('Results').eq('organizationId', ev.organizationId || ORG).eq('season', season).ne('isGuest', true))).filter(r => r.eventId !== ev._id && r.memberId && !r.oldSite);
    const list = await finalSeasonList(ev.organizationId || ORG, season, cutoff) || poyStandings(rows.map(r => ({ memberId: r.memberId, name: r.playerName, eventId: r.eventId, points: r.points, money: r.prize })), { cutoff });
    const top = list.filter(m => m.rank <= cutoff && m.points > 0);
    return { cutoff, season, list: top.map(m => ({ id: m.memberId, memberId: m.memberId, name: m.name, rank: m.rankText || String(m.rank), points: m.points })) };
}
async function horseRaceData(eventId) {
    const ev = await wixData.get('Events', eventId, SA);
    const hr = ev.horseRace || {};
    const q = await horseRaceQualifiers(ev);
    const field = hr.field && hr.field.length ? hr.field : q.list;
    const log = hr.log || [];
    const inField = new Set(field.map(f => f.id));
    return { ev, field, log, publishedAt: hr.publishedAt || null, standings: horseRaceStandings(field, log, (ev.details || {}).hrPrizes || []), qualifiers: q, notPlaying: q.list.filter(m => !inField.has(m.id)) };
}
export const boardHorseRace = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardHorseRace');
    return (async () => {
        const d = await horseRaceData(eventId);
        return {
            event: { _id: d.ev._id, title: d.ev.title, on: !!(d.ev.details && d.ev.details.horseRace) },
            field: d.field,
            log: d.log,
            publishedAt: d.publishedAt,
            standings: d.standings,
            cutoff: d.qualifiers.cutoff,
            season: d.qualifiers.season,
            notPlaying: d.notPlaying,
            releasedAt: (d.ev.horseRace && d.ev.horseRace.releasedAt) || null,
            releasedBy: (d.ev.horseRace && d.ev.horseRace.releasedBy) || null,
            qualifierName: (d.ev.horseRace && d.ev.horseRace.qualifierName) || null
        };
    })();
});
/** Before the first knockout: drop any saved field so it follows the current top N in the points again. */
export const boardHorseRaceReset = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardHorseRaceReset');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        if (ev.horseRace && ev.horseRace.log && ev.horseRace.log.length) throw new Error('The race has started \u2014 undo every hole first.');
        ev.horseRace = null;
        await wixData.update('Events', ev, SA);
        return { ok: true };
    })();
});
/** Save the knockout log (and the starting field, frozen at the first knockout). publish: true posts it to members, false keeps it board-only. */
export const boardHorseRaceSave = webMethod(Permissions.SiteMember, async (eventId, log, field, publish) => {
    await admin('boardHorseRaceSave');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        const cur = ev.horseRace || {};
        const started = cur.log && cur.log.length;
        const f = (started && cur.field && cur.field.length ? cur.field : field && field.length ? field : cur.field) || []; // the field can change until the first knockout
        const clean = (log || []).map(s => ({ hole: Number(s.hole) || null, note: String(s.note || '').slice(0, 200), out: (s.out || []).map(o => ({ id: o.id, name: o.name, score: o.score === '' || o.score == null ? null : Number(o.score), note: String(o.note || '').slice(0, 120) })) })).filter(s => s.hole && s.out.length);
        const st = horseRaceStandings(f, clean, (ev.details || {}).hrPrizes || []);
        if (st.errors.length) throw new Error(st.errors[0]);
        ev.horseRace = { ...cur, field: f, log: clean, publishedAt: publish === true ? new Date() : publish === false ? null : cur.publishedAt || null, updatedAt: new Date() };
        await wixData.update('Events', ev, SA);
        return { ...st, publishedAt: ev.horseRace.publishedAt };
    })();
});

/** Release the field: freeze the top N (ties at the cut included) from the points standings, post it to members,
 *  and send each player a notice on their member page plus an email. Emails follow TEST MODE in messageCenter. */
export const boardHorseRaceRelease = webMethod(Permissions.SiteMember, async (eventId) => {
    const me = await admin('boardHorseRaceRelease');
    return (async () => {
        const ev = await wixData.get('Events', eventId, SA);
        if (!ev) throw new Error('Event not found.');
        const cur = ev.horseRace || {};
        if (cur.releasedAt) throw new Error('This field was already released.');
        const d = await horseRaceData(eventId);
        const field = (d.field || []).map(p => ({ id: p.id, memberId: p.memberId || p.id, name: p.name, rank: p.rank ?? null, rankText: p.rankText || null, points: p.points ?? null }));
        if (!field.length) throw new Error('No qualifiers yet \u2014 post the qualifying results first.');
        const orgId = ev.organizationId || ORG;
        const before = await ALL(wixData.query('Events').eq('organizationId', orgId).lt('startDate', ev.startDate));
        const last = before.filter(e => e.resultsPublishedAt || e.resultsPdf).sort((a, b) => new Date(b.startDate) - new Date(a.startDate))[0];
        const qualifierName = last ? `season points standings after ${last.title}` : 'season points standings';
        ev.horseRace = { ...cur, field, log: cur.log || [], cutoff: d.qualifiers.cutoff, qualifierName, releasedAt: new Date(), releasedBy: `${me.firstName || ''} ${me.lastName || ''}`.trim(), updatedAt: new Date() };
        await wixData.update('Events', ev, SA);
        const info = await orgInfo(orgId).catch(() => ({}));
        const when = new Date(ev.startDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
        const start = ev.startTime ? ` \u00b7 ${ev.startType ? ev.startType + ' ' : ''}${ev.startTime}` : '';
        const sends = await Promise.allSettled(field.map(async p => {
            const mb = await wixData.get('Members', p.memberId, SA).catch(() => null);
            if (!mb || !mb.email) return { ok: false, reason: 'no email' };
            const first = mb.nickname || mb.firstName || '';
            const body = `Hi ${first},\n\nYou're in the field for the ${ev.title} on ${when}${start}.\nYou qualified ${p.rankText || ('#' + p.rank)} in the ${qualifierName}. The field is the top ${field.length}.\n\nSee the full field in the member portal: ${(info && info.siteUrl) || ''}\n\n\u2014 ${(info && info.orgTitle) || 'MGA'} board`;
            return sendEmail({ email: mb.email, firstName: mb.firstName, lastName: mb.lastName }, `You're in the ${ev.title}`, body);
        }));
        const emailed = sends.filter(s => s.status === 'fulfilled' && s.value && s.value.ok).length;
        return { ok: true, releasedAt: ev.horseRace.releasedAt, players: field.length, emailed, problems: sends.length - emailed };
    })();
});

/* ---------------- Organizer dashboard: one tile per event / group, with live status ---------------- */
async function _organizerHome(gate, viewAs) {
    const me = gate.me;
    return (async () => {
        if (gate.full && !viewAs) await applyPrizeImport().catch(() => null);
        const now = new Date();
        const dayMs = 864e5;
        const [orgs, events, entries, members] = await Promise.all([
            ALL(wixData.query('Organizations')),
            ALL(wixData.query('Events')),
            ALL(wixData.query('Entries').hasSome('status', ['entered', 'waitlist'])),
            ALL(wixData.query('Members').eq('organizationId', ORG).ne('active', false))
        ]);
        const countFor = (id) => entries.filter(e => e.eventId === id && e.status === 'entered').length;
        const when = (d) => d ? new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Chicago' }) : 'Date not set';
        const evOut = (e) => e ? { id: e._id, title: e.title, date: when(e.startDate), status: e.status || '', entered: countFor(e._id), cap: e.fieldLimit || null, horseRace: !!(e.details && e.details.horseRace), released: !!(e.horseRace && e.horseRace.releasedAt) } : null;
        const orgEvents = (orgId) => events.filter(e => e.organizationId === orgId);
        const upcoming = (orgId) => orgEvents(orgId).filter(e => e.startDate && new Date(e.startDate) > new Date(now - dayMs) && e.status !== 'draft').sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        const sterlingNext = upcoming(ORG).slice(0, 3).map(evOut);
        const ryder = events.find(e => e.organizationId === 'bill-henry-ryder-cup') || null; // Bill Henry Ryder Cup: its own group, not an MGA board event
        const ryderOrg = orgs.find(o => o._id === 'bill-henry-ryder-cup') || null;
        const willettOrg = orgs.find(o => o._id === 'willett-2man');
        const willettEvents = orgEvents('willett-2man').map(evOut);
        const barnettOrg = orgs.find(o => o._id === 'barnett-classic');
        const barnettEvents = orgEvents('barnett-classic').slice().sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0)).map(e => ({ ...evOut(e), season: e.season, rounds: ((e.gameSettings && e.gameSettings.rounds) || []).length, tripDates: (e.gameSettings && e.gameSettings.tripDates) || '', openItems: (e.gameSettings && e.gameSettings.openItems) || [] }));
        const coxOrg = orgs.find(o => o._id === 'cox-classic');
        const tripIds = events.filter(e => ['barnett-classic', 'cox-classic'].includes(e.organizationId)).map(e => e._id);
        const [tHouses, tMembers, tPlaces, cards] = await Promise.all([
            tripIds.length ? ALL(wixData.query('TripHouses').hasSome('tripId', tripIds)) : [],
            tripIds.length ? ALL(wixData.query('TripMembers').hasSome('tripId', tripIds)) : [],
            tripIds.length ? ALL(wixData.query('TripPlaces').hasSome('tripId', tripIds)) : [],
            ALL(wixData.query('ScorecardPhotos').ge('_createdDate', new Date(now.getTime() - 120 * dayMs)))
        ]);
        const bySort = (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0);
        const tripOut = (e) => ({
            ...evOut(e),
            season: e.season,
            tripDates: (e.gameSettings && e.gameSettings.tripDates) || '',
            location: (e.gameSettings && e.gameSettings.location) || '',
            openItems: (e.gameSettings && e.gameSettings.openItems) || [],
            game: e.gameSettings || {},
            houses: tHouses.filter(h => h.tripId === e._id).sort(bySort).map(h => ({ name: h.name, kind: h.kind, address: h.address, details: h.details, totalCost: h.totalCost, free: !!h.free, status: h.status, rooms: h.rooms || [] })),
            people: tMembers.filter(p => p.tripId === e._id).sort(bySort).map(p => ({ name: p.name, house: p.house, room: p.room, phone: p.phone, email: p.email, hci: p.hci, golfDays: p.golfDays || [], notes: p.notes })),
            places: tPlaces.filter(p => p.tripId === e._id).sort(bySort).map(p => ({ name: p.name, kind: p.kind, address: p.address, notes: p.notes }))
        });
        const trips = (orgId) => orgEvents(orgId).slice().sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0)).map(tripOut);
        const cardCount = (id) => cards.filter(c => c.eventId === id).length;
        const capWindow = (e) => e.startDate && e.status !== 'draft' && new Date(e.startDate) > new Date(now.getTime() - 14 * dayMs) && new Date(e.startDate) < new Date(now.getTime() + 45 * dayMs);
        const capture = events.filter(e => capWindow(e) || cardCount(e._id)).sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
            .map(e => ({ id: e._id, title: e.title, date: when(e.startDate), orgId: e.organizationId || ORG, group: ((orgs.find(o => o._id === (e.organizationId || ORG)) || {}).title) || '', cards: cardCount(e._id) }));
        const adminsOf = (o) => !o ? [] : ((o.settings && o.settings.adminList) || ((o.settings && o.settings.admins) || []).map(n => ({ name: n, email: '' })));
        const out = {
            me: { name: `${me.firstName || ''} ${me.lastName || ''}`.trim() },
            sterling: {
                title: (orgs.find(o => o._id === ORG) || {}).title || 'Sterling MGA',
                roster: members.length,
                withEmail: members.filter(x => x.email).length,
                next: sterlingNext,
                openSignups: upcoming(ORG).filter(e => e.onlineSignup && (!e.deadline || new Date(e.deadline) > now)).length
            },
            ryder: ryder ? { ...evOut(ryder), group: 'Bill Henry Ryder Cup (separate from the MGA)', organizer: 'Bill Henry', admins: ryderOrg ? adminsOf(ryderOrg) : [], pending: (ryderOrg && ryderOrg.settings && ryderOrg.settings.pendingAdmins) || [] } : null,
            willett: willettOrg ? { title: willettOrg.title, events: willettEvents } : null,
            barnett: barnettOrg ? { title: barnettOrg.title, events: barnettEvents, admins: adminsOf(barnettOrg) } : null,
            groupAdmins: { 'willett-2man': adminsOf(willettOrg), 'barnett-classic': adminsOf(barnettOrg), 'cox-classic': adminsOf(coxOrg) },
            barnettTrips: trips('barnett-classic'),
            cox: coxOrg ? { title: coxOrg.title, events: trips('cox-classic'), admins: adminsOf(coxOrg), pending: (coxOrg.settings && coxOrg.settings.pendingAdmins) || [] } : null,
            capture,
            limited: !gate.full,
            kurt: null,
            asOf: now
        };
        if (gate.full && !gate.sterlingOnly) return out;
        const mine = new Set(gate.orgIds);
        if (gate.sterlingOnly) return Object.assign({}, out, {
            boardOnly: true, // My Event Center draws only the Sterling tiles and the groups in myOrgs
            myOrgs: gate.orgIds,
            ryder: mine.has('bill-henry-ryder-cup') ? out.ryder : null,
            willett: mine.has('willett-2man') ? out.willett : null,
            barnett: mine.has('barnett-classic') ? out.barnett : null,
            barnettTrips: mine.has('barnett-classic') ? out.barnettTrips : [],
            cox: mine.has('cox-classic') ? out.cox : null,
            groupAdmins: Object.fromEntries(Object.entries(out.groupAdmins).filter(([k]) => mine.has(k))),
            capture: out.capture.filter(c => c.orgId === ORG || mine.has(c.orgId))
        });
        return {
            me: out.me,
            limited: true,
            myOrgs: gate.orgIds,
            asOf: out.asOf,
            sterling: null,
            ryder: mine.has('bill-henry-ryder-cup') ? out.ryder : null,
            kurt: null,
            willett: mine.has('willett-2man') ? out.willett : null,
            barnett: mine.has('barnett-classic') ? out.barnett : null,
            barnettTrips: mine.has('barnett-classic') ? out.barnettTrips : [],
            cox: mine.has('cox-classic') ? out.cox : null,
            groupAdmins: Object.fromEntries(Object.entries(out.groupAdmins).filter(([k]) => mine.has(k))),
            capture: out.capture.filter(c => mine.has(c.orgId))
        };
    })();
}
export const organizerHome = webMethod(Permissions.SiteMember, async () => _organizerHome(await organizerGate(), null));

/* Organizer dashboard access: full-access MGA board officers see everything; anyone whose sign-in email is on a group's admin list
   (Organizations.settings.adminList) sees only that group. */

/* One-time: apply 2026 prize money staged in PrizeImport (from the results workbooks) onto Results rows, matching names loosely.
   Anything it can't match, or matches only loosely, is written to the batch's matchedTo/note so Kevin can review later. */
const FIRST_ALIAS = { jim: 'james', jimmy: 'james', mike: 'michael', joe: 'joseph', pete: 'peter', rob: 'robert', bob: 'robert', ed: 'edmundo', zach: 'zachary', steve: 'stephen', stephen: 'steven', alan: 'allen', gene: 'geno', emilo: 'emilio', fernando: 'frenando', bill: 'william', chris: 'christopher', dave: 'david', tony: 'anthony', matt: 'matthew' };
const LAST_ALIAS = { thibodeaux: 'thibodaux', gilberto: 'giliberto', quebedoux: 'quebedeaux', wiliford: 'williford', 'o callaghan': 'ocallaghan' };

function splitName(s) {
    let t = String(s || '').toLowerCase().replace(/[.']/g, '').replace(/\s+/g, ' ').trim();
    let last, first;
    if (t.includes(',')) { const p = t.split(',');
        last = p[0].trim();
        first = p.slice(1).join(' ').trim(); } else { const p = t.split(' '); if (p.length === 1) { last = p[0];
            first = ''; } else { first = p[0];
            last = p.slice(1).join(' '); } }
    last = LAST_ALIAS[last] || last;
    const f = first.split(' ')[0] || '';
    return { last, first: f, firstA: FIRST_ALIAS[f] || f };
}
async function applyPrizeImport() {
    const batches = (await ALL(wixData.query('PrizeImport').eq('status', 'pending').ne('name', '(money list batch)'))).slice(0, 2); // money-list batches are loaded by mga.web.js
    const summary = [];
    for (const b of batches) {
        let rows;
        try { rows = JSON.parse(b.note || '[]'); } catch (e) { rows = []; }
        const res = await ALL(wixData.query('Results').eq('eventId', b.eventId));
        const people = res.map(r => ({ r, n: splitName(r.playerName) }));
        const prize = new Map();
        const loose = [];
        const missing = [];
        for (const [name, amt] of rows) {
            const n = splitName(name);
            const sameLast = people.filter(p => p.n.last === n.last);
            let hit = sameLast.filter(p => p.n.first === n.first);
            if (hit.length !== 1) hit = sameLast.filter(p => n.first && (p.n.firstA === n.firstA || p.n.first.slice(0, 3) === n.first.slice(0, 3) || p.n.first === n.firstA || p.n.firstA === n.first));
            let how = 'exact';
            if (hit.length !== 1 && sameLast.length === 1) { hit = sameLast;
                how = 'last name only'; }
            if (hit.length !== 1) { missing.push(name + ' $' + amt); continue; }
            const id = hit[0].r._id;
            prize.set(id, (prize.get(id) || 0) + Number(amt || 0));
            if (how !== 'exact' || hit[0].r.playerName !== name) loose.push(name + ' -> ' + hit[0].r.playerName);
        }
        for (const p of people) { const want = Math.round((prize.get(p.r._id) || 0) * 100) / 100; if (Number(p.r.prize || 0) !== want) { p.r.prize = want;
                await wixData.update('Results', p.r, SA); } }
        b.status = 'applied';
        b.matchedTo = 'matched ' + prize.size + ' players; ' + missing.length + ' not found';
        b.note = JSON.stringify({ rows, notFound: missing, looseMatches: loose, appliedAt: new Date().toISOString() });
        await wixData.update('PrizeImport', b, SA);
        summary.push({ eventId: b.eventId, matched: prize.size, notFound: missing, loose: loose.length });
    }
    return summary;
}

async function organizerGate() {
    try { const me = await admin('boardInit');
        // Dec 3 2026 (Kevin): a Sterling MGA board officer sees the Sterling MGA here, plus only the other groups whose admin list
        // has his email. Only the platform owner sees every group. Before this every board officer saw every client's group.
        if (_OWN_ROWS.has(me)) return { me, full: true, orgIds: [] };
        const em = String(me.email || '').toLowerCase();
        return { me, full: true, sterlingOnly: true, orgIds: await _adminOrgIds(em, false, [me]), email: em, rows: [me] }; } catch (err) {
        const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
        if (!wm) throw err;
        const email = err && err.viewAs ? String(err.viewAs.email || '') : String(wm.loginEmail || '').toLowerCase(); // view as: that person's groups, not the owner's
        const orgs = email ? await ALL(wixData.query('Organizations')) : [], rows = await _loginRows(err && err.viewAs ? null : wm._id, email);
        const orgIds = orgs.filter(o => o._id !== ORG && (((o.settings && o.settings.adminList) || []).some(a => String(a.email || '').toLowerCase() === email) || runsByRecord(o, rows))).map(o => o._id);
        // SBS-003: a consultant's clients too (not while the owner is viewing as someone: that person's own groups only)
        if (!(err && err.viewAs)) for (const id of (await consultantScope(wm)).orgIds) if (id !== ORG && !orgIds.includes(id)) orgIds.push(id);
        if (!orgIds.length) throw err;
        const c = wm.contactDetails || {};
        const r0 = myEventsOn(rows) ? rows[0] : {}; // an MGA log-in made from the roster has no name of its own
        return { me: { firstName: c.firstName || r0.nickname || r0.firstName || (wm.profile && wm.profile.nickname) || email.split('@')[0], lastName: c.lastName || r0.lastName || '' }, full: false, orgIds, email, rows };
    }
}
/** His roster rows: matched on his own log-in (member id or log-in email), nothing else. */
async function _loginRows(wixMemberId, email) {
    const q = async (f, v) => v ? ALL(wixData.query('Members').eq(f, v)).catch(() => []) : [];
    return [...await q('wixMemberId', wixMemberId), ...await q('email', email)];
}
async function _adminOrgIds(email, noCons, rows) {
    if (!email) return [];
    const orgs = await ALL(wixData.query('Organizations'));
    const ids = orgs.filter(o => o._id !== ORG && (((o.settings && o.settings.adminList) || []).some(a => String(a.email || '').toLowerCase() === email) || runsByRecord(o, rows))).map(o => o._id);
    // SBS-003: a board officer who is also a consultant gets her clients too (matched on the signed-in Wix member id)
    if (!noCons) for (const id of (await consultantScope()).orgIds) if (id !== ORG && !ids.includes(id)) ids.push(id);
    return ids;
}
async function gateFor(orgId) { const g = await organizerGate(); if ((!g.full || g.sterlingOnly) && !g.orgIds.includes(orgId)) throw new Error('You are not an admin of this group.'); return g; }

/* Group admins for organizer groups outside the MGA (Willett 2-Man, Barnett Classic, Cox Classic ...). admins: [{ name, email }].
   Sterling MGA admins are handled by Board roles (boardSaveRoles). Full-access officers or that group's own admins. */
export const organizerSaveGroupAdmins = webMethod(Permissions.SiteMember, async (orgId, admins, viewingAs) => {
    const g = await gateFor(String(orgId || ''));
    return (async () => {
        if (!orgId || orgId === ORG) throw new Error('Use Board roles to change MGA admins.');
        const org = await wixData.get('Organizations', String(orgId), SA).catch(() => null);
        if (!org) throw new Error('Group not found.');
        const seen = new Set();
        const list = (Array.isArray(admins) ? admins : []).slice(0, 25).map(a => ({ name: String((a && a.name) || '').trim().slice(0, 80), email: String((a && a.email) || '').trim().toLowerCase().slice(0, 120) }))
            .filter(a => a.name && !seen.has((a.email || a.name).toLowerCase()) && seen.add((a.email || a.name).toLowerCase()));
        if (!list.length) throw new Error('A group needs at least one admin.');
        if ((!g.full || g.sterlingOnly) && !list.some(a => a.email === g.email) && !runsByRecord({ _id: org._id, settings: { adminList: list } }, g.rows)) throw new Error('You can\'t remove yourself; ask another admin.');
        org.settings = { ...(org.settings || {}), adminList: list, admins: list.map(a => a.name) };
        await wixData.update('Organizations', org, SA);
        await auditIfOwner('Saved group admins', org._id, list.map(a => a.name).join(', '), viewingAs);
        return { ok: true, admins: list, by: g.me.firstName };
    })();
});

/* Printable flight sheet / pairings for the morning handout (pro shop): flights in columns, names only, like the club's pairing printout. */
function _bbsPrintTeams(ev, entries, firstLast, nm) {
    if (!showsTeamHandicap(ev)) return null;
    const by = new Map(); for (const e of entries) if (e.teamId) { if (!by.has(e.teamId)) by.set(e.teamId, []); by.get(e.teamId).push(e); }
    return [...by.values()].map(list => { const th = teamHandicap(teamHcps(list), ev); return { names: list.map(e => firstLast(nm(e))), value: th.value, text: th.text }; })
        .sort((a, b) => String(a.names[0] || '').localeCompare(String(b.names[0] || '')));
}
// Kevin, Dec 15 2026: the printed pairings and flight sheet show each player's team, tee and tee time beside the name.
// Additive, reads only: a name -> "Team N" list, keyed by the names the print-outs use (as stored, and "First Last").
// N is the number in the team's id (t9 -> Team 9). Individual events, and two entries with one name on different teams, get none.
function _bbsPrintTeamOf(ev, entries, firstLast, nm) {
    try {
        if (!isTeamEvent(ev)) return {};
        const ids = [...new Set((entries || []).filter(e => e.teamId && nm(e)).map(e => String(e.teamId)))];
        const tn = id => { const m = id.match(/(?:^|-)t(\d+)$/); return m ? Number(m[1]) : null; };
        const num = new Map();
        if (ids.length && ids.every(id => tn(id) !== null)) ids.forEach(id => num.set(id, tn(id)));
        else {
            // Team ids with no number in them: number the teams 1, 2, 3 in tee order, as the pairings list them.
            const first = new Map();
            for (const e of entries || []) if (e.teamId && !first.has(String(e.teamId))) first.set(String(e.teamId), e);
            ids.slice().sort((a, b) => { const x = first.get(a), y = first.get(b); return String(x.teeTime || '').localeCompare(String(y.teeTime || '')) || (x.startingHole || 0) - (y.startingHole || 0) || a.localeCompare(b); })
                .forEach((id, i) => num.set(id, i + 1));
        }
        const seen = new Map(), clash = new Set();
        for (const e of entries || []) {
            const raw = nm(e); if (!raw || !e.teamId || !num.has(String(e.teamId))) continue;
            const v = 'Team ' + num.get(String(e.teamId));
            for (const k of new Set([raw, firstLast(raw)])) { if (seen.has(k) && seen.get(k) !== v) clash.add(k); seen.set(k, v); }
        }
        const out = {}; for (const [k, v] of seen) if (!clash.has(k)) out[k] = v;
        return out;
    } catch (e) { return {}; }
}
export const organizerPrintSheet = webMethod(Permissions.SiteMember, async (eventId) => {
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev) throw new Error('Event not found.');
    await gateFor(ev.organizationId || ORG);
    const entries = await ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered'));
    const nm = (e) => String(e.playerName || e.guestName || '').trim();
    const fl = new Map();
    for (const e of entries) { const k = e.flightNumber || 0; if (!fl.has(k)) fl.set(k, []);
        fl.get(k).push(e); }
    const order = (a, b) => String(a.teeTime || '').localeCompare(String(b.teeTime || '')) || (a.startingHole || 0) - (b.startingHole || 0) || String(a.teamId || '').localeCompare(String(b.teamId || '')) || nm(a).localeCompare(nm(b));
    const firstLast = _bbsNiceName;
    const flights = [...fl.keys()].sort((a, b) => (a || 99) - (b || 99)).map(k => ({ label: k ? 'Flight ' + k : 'No flight yet', players: fl.get(k).sort(order).map(e => firstLast(nm(e))) }));
    const gp = new Map();
    for (const e of entries) { const k = (e.teeTime || '') + '|' + (e.startingHole || ''); if (!gp.has(k)) gp.set(k, []);
        gp.get(k).push(e); }
    const groups = [...gp.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, list]) => ({ teeTime: k.split('|')[0], hole: k.split('|')[1], flight: list[0].flightNumber || '', players: list.sort(order).map(e => firstLast(nm(e))) }));
    const year = ev.startDate ? new Date(ev.startDate).getFullYear() : new Date().getFullYear();
    const org = await wixData.get('Organizations', ev.organizationId || ORG, SA).catch(() => null);
    const short = org && org._id === ORG ? 'MGA' : ((org && org.title) || '');
    return {
        title: year + ' ' + (short ? short + ' ' : '') + String(ev.title || '').replace(/^\d{4}\s*/, ''),
        date: ev.startDate || null,
        flights,
        groups: (await _bbsPrintGroups(ev, groups)).map(g => Object.assign({}, g, { players: (g.players || []).map(_bbsNiceName) })), // one name form on both print-outs (Kevin, Dec 15 2026)
        ...(await _bbsPrintSubs(ev)),
        ...(_bbsPrintHcps(ev, entries)),
        ...(_bbsPrintFroms(entries)),
        teams: _bbsPrintTeams(ev, entries, firstLast, nm), // Kevin, Dec 7 2026: team handicap on the printed flight sheet and pairings
        teamOf: _bbsPrintTeamOf(ev, entries, firstLast, nm), // Kevin, Dec 15 2026: each name's team on both print-outs
        count: entries.length,
        printedAt: new Date().toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    };
});

/* Scorecard capture: a phone photo of a scorecard, saved privately against the event (base64 JPEG/PNG, up to 12 MB). */
export const organizerUploadScorecard = webMethod(Permissions.SiteMember, async (eventId, name, mime, base64) => {
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev) throw new Error('Event not found.');
    const g = await gateFor(ev.organizationId || ORG);
    if (!/^image\/(png|jpe?g|webp|heic|heif)$/.test(String(mime))) throw new Error('Take or pick a photo (JPG or PNG).');
    const buf = Buffer.from(String(base64 || ''), 'base64');
    if (!buf.length || buf.length > 12e6) throw new Error('That photo is empty or over 12 MB.');
    const fname = (String(ev._id) + '-' + Date.now() + '-' + String(name || 'card').replace(/[^\w.-]+/g, '-')).slice(0, 120);
    const up = await mediaManager.upload('/Scorecards', buf, fname, { mediaOptions: { mimeType: mime, mediaType: 'image' }, metadataOptions: { isPrivate: true, isVisitorUpload: false } });
    await wixData.insert('ScorecardPhotos', { eventId: ev._id, organizationId: ev.organizationId || ORG, fileUrl: up.fileUrl, fileName: fname, uploadedBy: ((g.me.firstName || '') + ' ' + (g.me.lastName || '')).trim(), status: 'new' }, SA);
    const n = await wixData.query('ScorecardPhotos').eq('eventId', ev._id).count(SA);
    await auditIfOwner('Uploaded a scorecard photo', ev.organizationId || ORG, ev.title || ev._id, '');
    return { ok: true, eventId: ev._id, cards: n };
});

/* ---------- Trip pages for players ----------
   Anyone signed in whose email is on a trip's traveler list (TripMembers), or on a group's viewers/admin list
   (Organizations.settings.viewers / adminList), sees that trip: dates, where they're staying and with whom, their own
   balance and who to pay, golf days and courses, places. Other travelers' phone numbers, emails and balances are never sent. */
async function _myTrips(wm) {
    const email = wm ? String(wm.loginEmail || '').toLowerCase() : '';
    if (!email) return { me: null, trips: [] };
    const [allPeople, orgs, allEvents] = await Promise.all([ALL(wixData.query('TripMembers')), ALL(wixData.query('Organizations')), ALL(wixData.query('Events').ne('organizationId', ORG))]);
    const onList = (list) => (list || []).some(a => String(a.email || '').toLowerCase() === email);
    const ros = (await ALL(wixData.query('Members')).catch(() => [])).filter(m => String(m.email || '').toLowerCase() === email);
    const wholeOrgs = orgs.filter(o => o._id !== ORG && o.settings && (onList(o.settings.viewers) || onList(o.settings.adminList) || runsByRecord(o, ros))).map(o => o._id);
    // A player who signs in on the MGA page (last name + GHIN) uses his roster email, which is often not the
    // email the trip organizer typed in. So also match trip rows by his full name (Kevin, Nov 13 2026).
    const _nk = s => { s = String(s || ''); if (s.indexOf(',') > 0) { const p = s.split(',');
            s = (p[1] || '') + ' ' + (p[0] || ''); } return s.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim(); };
    const _names = new Set();
    try {
        const cd = (wm && wm.contactDetails) || {};
        if (cd.firstName && cd.lastName) _names.add(_nk(cd.firstName + ' ' + cd.lastName));
        ros.forEach(m => { if (m.firstName && m.lastName) _names.add(_nk(m.firstName + ' ' + m.lastName)); if (m.nickname && m.lastName) _names.add(_nk(m.nickname + ' ' + m.lastName)); });
    } catch (e) { /* name match is a bonus */ }
    const _first = allPeople.filter(r => String(r.email || '').toLowerCase() === email || (r.name && _names.has(_nk(r.name))));
    // Any other trip email that belongs to him (found through a name match) pulls in the rest of his trips.
    const _emails = new Set([email].concat(_first.map(r => String(r.email || '').toLowerCase()).filter(Boolean)));
    const mine = allPeople.filter(r => _first.includes(r) || _emails.has(String(r.email || '').toLowerCase()));
    const tripIds = new Set(mine.map(r => r.tripId));
    const evs = allEvents.filter(e => tripIds.has(e._id) || wholeOrgs.includes(e.organizationId)).sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0));
    const c = (wm && wm.contactDetails) || {};
    const meOut = { firstName: c.firstName || email.split('@')[0], email };
    if (myEventsOn(ros)) meOut.myEvents = true;
    // One login for everything: if he is on the MGA roster, his Event Center shows a button back to the MGA page,
    // and an Admin button when he is on the board (Kevin, Nov 13 2026).
    try {
        const row = (await ALL(wixData.query('Members').eq('organizationId', ORG))).find(m => String(m.email || '').toLowerCase() === email && m.active !== false);
        if (row) {
            const org = await wixData.get('Organizations', ORG, SA).catch(() => null);
            meOut.mga = { title: (org && org.title) || 'MGA', logoUrl: (org && org.logoUrl) || null, board: ['admin', 'board', 'owner'].includes(String(row.role || '').toLowerCase()) };
        }
    } catch (e) { /* the MGA button is a bonus */ }
    if (!evs.length) return { me: meOut, trips: [] };
    const ids = evs.map(e => e._id);
    const [houses, places] = await Promise.all([ALL(wixData.query('TripHouses').hasSome('tripId', ids)), ALL(wixData.query('TripPlaces').hasSome('tripId', ids))]);
    const bySort = (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0);
    const low = (s) => String(s || '').trim().toLowerCase();
    const orgTitle = (id) => { const o = orgs.find(x => x._id === id); return o ? o.title : id; };
    const trips = evs.map(e => {
        const g = e.gameSettings || {};
        const me = mine.find(r => r.tripId === e._id) || null;
        const myNames = me ? [low(me.name), low(me.name).split(/\s+/)[0]] : [];
        let myRoom = null;
        const housesOut = houses.filter(h => h.tripId === e._id).sort(bySort).map(h => ({
            name: h.name,
            kind: h.kind,
            address: h.address,
            details: h.details,
            free: true,
            status: h.status,
            rooms: (h.rooms || []).map(r => {
                const isMine = !!me && ((low(me.house) === low(h.name) && me.room && low(me.room) === low(r.room)) || (r.guests || []).some(n => myNames.includes(low(n))));
                if (isMine && !myRoom) myRoom = { house: h.name, address: h.address || '', room: r.room, with: (r.guests || []).filter(n => !myNames.includes(low(n))), owes: r.owes, paid: r.paid, due: r.due };
                return { room: r.room, floor: r.floor, bed: r.bed, guests: r.guests || [] };
            })
        }));
        const num = (x) => (x === null || x === undefined || x === '') ? null : Number(x);
        const owes = me && num(me.owes) !== null ? num(me.owes) : (myRoom ? num(myRoom.owes) : null);
        const paid = me && num(me.paid) !== null ? num(me.paid) : (myRoom ? num(myRoom.paid) : null);
        const due = me && num(me.due) !== null ? num(me.due) : (owes !== null ? owes - (paid || 0) : (myRoom ? num(myRoom.due) : null));
        return {
            id: e._id,
            orgId: e.organizationId,
            group: orgTitle(e.organizationId),
            title: e.title,
            season: e.season,
            date: e.startDate || null,
            status: e.status || '',
            tripDates: g.tripDates || '',
            location: g.location || '',
            payTo: e.payTo || g.payTo || '',
            game: g,
            openItems: [],
            houses: housesOut,
            places: places.filter(p => p.tripId === e._id).sort(bySort).map(p => ({ name: p.name, kind: p.kind, address: p.address, notes: p.notes })),
            people: allPeople.filter(p => p.tripId === e._id).sort(bySort).map(p => ({ name: p.name, house: p.house, room: p.room, hci: p.hci, golfDays: p.golfDays || [] })),
            me: me ? { name: me.name, house: me.house || (myRoom && myRoom.house) || '', room: me.room || (myRoom && myRoom.room) || '', with: myRoom ? myRoom.with : [], address: myRoom ? myRoom.address : '', golfDays: me.golfDays || [], owes, paid, due } : null,
            viewer: !me
        };
    });
    return { me: meOut, trips };
}
/** Does My Event Center open for this MGA log-in? Only for a member whose roster row says so (backend/oneLogin.js). */
export const myEventsAllowed = webMethod(Permissions.SiteMember, async () => {
    const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
    return !!wm && myEventsOn(await _loginRows(wm._id, String(wm.loginEmail || '').toLowerCase()));
});
export const myTrips = webMethod(Permissions.SiteMember, async () => _myTrips(await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null)));

// ---- Board election (board side): any board admin can run it ----
export const boardElection = webMethod(Permissions.SiteMember, async () => { const m = await admin(); return electionBoardView(m.organizationId || ORG); });
export const boardElectionSave = webMethod(Permissions.SiteMember, async (data) => { const m = await admin(); _vaNoWrite(m); return electionSave(m.organizationId || ORG, data); });
export const boardElectionNominee = webMethod(Permissions.SiteMember, async (memberId, action) => { const m = await admin(); _vaNoWrite(m); return electionNomineeAction(m.organizationId || ORG, memberId, action, m._id); });
export const boardElectionAnnounce = webMethod(Permissions.SiteMember, async (kind, previewOnly) => { const m = await admin(); if (!previewOnly) _vaNoWrite(m); return electionAnnounce(m.organizationId || ORG, kind, !!previewOnly); });

// ---- Pro-shop pairings printout: same tee labels and order as the pairings email ("Tee #1A   9:00 am"),
// plus the "Sterling Country Club" / "Round 1 - November 14, 2026" header lines.
// Kevin, Dec 15 2026: a stored "Last, First" name prints "First Last". A middle part that is a suffix stays at the end
// ("Roseberry, III, Don" -> "Don Roseberry III"), a title is dropped ("Vineyard, Mr., Mike" -> "Mike Vineyard"), and any
// other middle part is kept as a middle name ("Kennedy, Lord, Kelly" -> "Kelly Lord Kennedy"). Names with no comma print as stored.
function _bbsNiceName(s) {
    const raw = String(s == null ? '' : s);
    const p = raw.split(',').map(x => x.trim()).filter(Boolean);
    if (p.length < 2) return raw.indexOf(',') >= 0 ? raw.replace(/,/g, ' ').replace(/\s+/g, ' ').trim() : raw;
    const last = p[0], first = p[p.length - 1], mid = p.slice(1, -1);
    const suf = mid.filter(m => /^(jr|sr|ii|iii|iv|v)\.?$/i.test(m));
    const keep = mid.filter(m => !suf.includes(m) && !/^(mr|mrs|ms|dr)\.?$/i.test(m));
    return [first].concat(keep, [last], suf).join(' ').replace(/\s+/g, ' ').trim();
}
async function _bbsPrintGroups(ev, fallback) {
    const clean = l => String(l == null ? '' : l).trim().replace(/^(tee|hole)\s*/i, '').replace(/^#/, '');
    const disp = l => { const c = clean(l); return /^\d+[A-Za-z]?$/.test(c) ? 'Tee #' + c : String(l || ''); };
    const nat = (a, b) => { const x = clean(a).match(/^(\d+)(.*)$/),
            y = clean(b).match(/^(\d+)(.*)$/); if (x && y) return Number(x[1]) - Number(y[1]) || x[2].localeCompare(y[2]); return 0; };
    try {
        const pg = await pairingGroups(ev);
        if (pg && pg.length) {
            const out = pg.map(c => ({ label: c.label, display: disp(c.label), teeTime: c.start || ev.startTime || '', flight: '', players: (c.players || []).map(p => p.name) }));
            if (out.every(g => /^\d+[A-Za-z]?$/.test(clean(g.label)))) out.sort((a, b) => nat(a.label, b.label));
            return out;
        }
    } catch (e) { /* fall back to the stored groups */ }
    return (fallback || []).slice().sort((a, b) => String(a.teeTime || '').localeCompare(String(b.teeTime || '')) || nat(a.hole, b.hole))
        .map(g => Object.assign({}, g, g.hole && /^\d+[A-Za-z]?$/.test(clean(g.hole)) ? { display: 'Tee #' + clean(g.hole) } : {}));
}
async function _bbsPrintSubs(ev) {
    const course = await wixData.get('Courses', ev.courseId || 'sterling', SA).catch(() => null);
    const org = await wixData.get('Organizations', ev.organizationId || ORG, SA).catch(() => null);
    const club = (org && (org.clubName || org.club)) || 'Sterling Country Club';
    const cname = ev.courseName || (course && course.title) || '';
    // Sterling's 18 sits at Houston National, but MGA events always read "Sterling Country Club" (Kevin, 11/13).
    const sub1 = (!cname || /sterling/i.test(cname)) ? club : club + ' @ ' + cname;
    const d = ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }) : '';
    return { sub1, sub2: d ? 'Round ' + (ev.round || 1) + ' - ' + d : '' };
}

// ---- Printed flight sheet and pairings: each player's playing handicap beside the name (Kevin's build list, C9).
// Additive, reads only: a name -> handicap list for organizerPrintSheet, keyed by the names it prints (as stored, and "First Last").
// Same number as the scorecards and the pairings email (playingHandicap). Two players with one name and different handicaps print none.
function _bbsPrintHcps(ev, entries) {
    try {
        const firstLast = _bbsNiceName;
        const seen = new Map(),
            clash = new Set();
        for (const e of entries || []) {
            const raw = String(e.playerName || e.guestName || '');
            if (!raw.trim()) continue;
            const ph = playingHandicap(e, ev);
            const v = (ph === null || ph === undefined || isNaN(Number(ph))) ? '' : (Number(ph) < 0 ? '+' + Math.abs(Number(ph)) : String(Number(ph)));
            for (const k of new Set([raw, raw.trim(), firstLast(raw.trim())])) { if (seen.has(k) && seen.get(k) !== v) clash.add(k);
                seen.set(k, v); }
        }
        const hcps = {};
        for (const [k, v] of seen)
            if (!clash.has(k)) hcps[k] = v;
        return { hcps };
    } catch (e) { return {}; }
}

// ---- Open events (Kevin, Dec 3 2026): on the printed flight sheet and pairings a guest signed up from the Sterling club list
// or from another club shows where he is from after his name, the same words /members shows ("Sterling member (not MGA)",
// the club that was typed, or "guest"). Additive, reads only: a name -> where-from list for organizerPrintSheet, keyed like hcps
// (the name as stored, and "First Last"). Two entries with one name and different answers print none. Members never get one.
function _bbsPrintFroms(entries) {
    try {
        const firstLast = _bbsNiceName;
        const seen = new Map(),
            clash = new Set();
        for (const e of entries || []) {
            const raw = String(e.playerName || e.guestName || '');
            if (!raw.trim()) continue;
            const f = (e.isGuest && e.guestFrom) ? String(e.guestFrom).replace(/[<>]/g, ' ').trim().slice(0, 60) : '';
            const v = f === 'another club' ? 'guest' : f;
            for (const k of new Set([raw, raw.trim(), firstLast(raw.trim())])) { if (seen.has(k) && seen.get(k) !== v) clash.add(k);
                seen.set(k, v); }
        }
        const froms = {};
        for (const [k, v] of seen)
            if (v && !clash.has(k)) froms[k] = v;
        return { froms };
    } catch (e) { return {}; }
}

/** Public events calendar (My Event Center "Find events"): open to anyone, upcoming only. Private lead notes never leave the server. */
export const publicEvents = webMethod(Permissions.Anyone, async () => loadPublicEvents()); // B127 piece 2: shared with /_functions/events

// ================= Group pages (Ryder Cup, Willett 2-Man, trips) — additive, does not touch MGA paths =================
const _BBS_OWNERS = ['sskevin71@gmail.com', 'sskevin71@yahoo.com'];
async function _who(as) {
    if (!as) { // view as (Dec 3 2026): the owner's own calls answer as the person he is viewing as
        const own = await currentMember.getMember().catch(() => null);
        if (own && own._id === PLATFORM_OWNER_ID) { const v = viewAsOf(await ownerRow()); if (v) as = { email: v.email, name: v.name }; }
    }
    const wm = as ? _vaWm(as) : await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
    if (!wm) throw new Error('Please log in.');
    const email = String(wm.loginEmail || '').toLowerCase();
    const rows = [...(wm._id ? await ALL(wixData.query('Members').eq('wixMemberId', wm._id)) : []), ...(email ? await ALL(wixData.query('Members').eq('email', email)) : [])];
    const emails = new Set([email, ...rows.map(x => String(x.email || '').toLowerCase())].filter(Boolean));
    const cd = wm.contactDetails || {};
    const name = rows[0] ? (String(rows[0].firstName || '') + ' ' + String(rows[0].lastName || '')).trim() : [cd.firstName, cd.lastName].filter(Boolean).join(' ');
    return { wm, rows, emails, memberIds: new Set(rows.map(x => x._id)), name, owner: !as && wm._id === PLATFORM_OWNER_ID };
}
// Charity tournaments: no rooms / who's going; sponsors, logo, course, fees and contests instead.
const CHARITY_TIERS = ['Title', 'Presenting', 'Eagle', 'Birdie', 'Par', 'Hole', 'Cart', 'Beverage', 'Lunch', 'In-kind'];

function _gIsCharity(o) { return !!o && (/charity/i.test(String(o.type || '')) || (o.settings || {}).kind === 'charity'); }

function _gCharity(ev) {
    const gs = ev.gameSettings || {};
    const c = gs.charity || {};
    const tiers = Array.isArray(c.tiers) && c.tiers.length ? c.tiers : CHARITY_TIERS.map(l => ({ level: l, price: null, slots: null }));
    let sponsors = Array.isArray(c.sponsors) ? c.sponsors : [];
    if (!sponsors.length && gs.titleSponsor) sponsors = [{ level: 'Title', company: gs.titleSponsor, contact: '', email: '', phone: '', amount: null, paid: false, logoUrl: '' }];
    return {
        logoUrl: ev.logoUrl || ev.logo || '',
        courseId: ev.courseId || '',
        courseName: ev.courseName || '',
        location: ev.location || gs.location || '',
        startType: ev.startType || (/shotgun/i.test(String(ev.format || '')) ? 'Shotgun' : ''),
        startTime: ev.startTime || '',
        checkIn: c.checkIn || '',
        fieldTeams: c.fieldTeams || (ev.fieldLimit ? Math.round(ev.fieldLimit / 4) : null),
        playerFee: ev.entryFee != null ? ev.entryFee : (c.playerFee != null ? c.playerFee : null),
        teamFee: c.teamFee != null ? c.teamFee : null,
        signupOpens: ev.signupOpens || null,
        deadline: ev.deadline || null,
        beneficiary: c.beneficiary || gs.beneficiary || '',
        goal: c.goal != null ? c.goal : null,
        payments: Array.isArray(c.payments) ? c.payments : [],
        tiers,
        sponsors,
        extras: Array.isArray(c.extras) ? c.extras : [],
        contests: Array.isArray(c.contests) ? c.contests : [],
        openItems: gs.openItems || []
    };
}

function _gKind(org) { const id = String(org._id || ''); const t = String(org.type || ''); return /ryder/i.test(id) ? 'ryder' : /willett/i.test(id) ? 'willett' : /trip/i.test(t) ? 'trip' : 'group'; }

function _gAdmins(org) { const s = org.settings || {}; return [...(s.adminList || []), ...(s.viewers || [])]; }
// Events a group shows: its own, plus events it lists in settings.events, plus events of groups it runs (settings.runBy).
async function _gEventsFor(org) {
    const st = org.settings || {};
    const own = await ALL(wixData.query('Events').eq('organizationId', org._id));
    const linkedIds = Array.isArray(st.events) ? st.events.map(String) : [];
    const runOrgs = (await ALL(wixData.query('Organizations'))).filter(o => o._id !== org._id && (o.settings || {}).runBy === org._id).map(o => o._id);
    let extra = [];
    if (linkedIds.length) extra = extra.concat(await ALL(wixData.query('Events').hasSome('_id', linkedIds)));
    if (runOrgs.length) extra = extra.concat(await ALL(wixData.query('Events').hasSome('organizationId', runOrgs)));
    const seen = new Set();
    return own.concat(extra).filter(e => !seen.has(e._id) && seen.add(e._id));
}

async function _gRole(org, me) {
    if (me.owner) return 'admin';
    if (_gAdmins(org).some(a => me.emails.has(String(a.email || '').toLowerCase()))) return 'admin';
    if (runsByRecord(org, me.rows)) return 'admin'; // Kevin, Dec 31 2026: backend/oneLogin.js
    // SBS-003 (Dec 7 2026): a consultant of this group (it is her consultancy or settings.runBy names it) is an admin.
    // Matched on the Wix member id Wix reports (view-as members have none, so they never get it). An extra yes only.
    if (me.wm && me.wm._id) { if (!me._cons) me._cons = await consultantScope(me.wm); if (me._cons.orgIds.includes(org._id)) return 'admin'; }
    if ((org.settings || {}).games && await invitedByEmail(org, me.emails)) return 'player'; // Kevin, Dec 25 2026: invited to a golfer's own games page (backend/games.js)
    if (await letIn(org._id, me)) return 'player'; // Kevin, Dec 30 2026: he asked to join and the organizer said yes
    const evs = await _gEventsFor(org);
    const ids = evs.map(e => e._id);
    if (!ids.length) return null;
    const ents = await ALL(wixData.query('Entries').hasSome('eventId', ids));
    if (ents.some(e => ownEntry(e, me.memberIds))) return 'player'; // his own sign-up only, never the site's guess at a name (Kevin, Dec 30 2026)
    const tm = await ALL(wixData.query('TripMembers').hasSome('tripId', ids));
    const nm = String(me.name || '').toLowerCase();
    if (tm.some(t => me.emails.has(String(t.email || '').toLowerCase()) || (nm && String(t.name || '').toLowerCase() === nm))) return 'player';
    return null;
}

function _gMain(evs) {
    const now = Date.now();
    const up = evs.filter(e => e.startDate && new Date(e.startDate).getTime() >= now - 2 * 864e5).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
    if (up.length) return up[0];
    const undated = evs.filter(e => !e.startDate && e.status !== 'complete');
    if (undated.length) return undated[0];
    return evs.slice().sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0))[0] || null;
}

function _gEv(e) { return e ? { id: e._id, title: e.title, startDate: e.startDate || null, endDate: e.endDate || null, status: e.status || '', format: e.format || '', minDrives: e.minDrives || null, teamSize: Number(e.teamSize) || 1, unit: e.unit || '', handicapAllowance: e.handicapAllowance == null ? null : e.handicapAllowance, teamHcpMethod: _thMethod(e), mixedFormats: !!(e.gameSettings && e.gameSettings.mixedFormats), course: e.courseName || '', location: e.location || '', details: typeof e.details === 'string' ? e.details : (e.description || ''), logoUrl: e.logoUrl || null, publicListing: e.publicListing === true, tripKind: _tripKind(e), ..._fmNote(e) } : null; }
/* Kevin, Jan 1 2027: how a format picked in the new box is played, and what the site does with its scores. Nothing for an older event or an MGA event. */
function _fmNote(e) { const i = formatNote(e); return i ? { formatNote: { how: i.how || '', scores: i.scores, says: SCORE_WORDS[i.scores], src: i.src, link: i.link || '' } } : {}; }

// Nov 28 2026 (Kevin): a group whose tile opens a hub page shows the hub's name on the dashboard. Display only; the Organizations row is not changed.
const GROUP_TILE_TITLES = { 'bill-henry-ryder-cup': 'Bill Henry' };
const GROUP_TILE_SUBS = { 'bill-henry-ryder-cup': 'Bill Henry Ryder Cup · Weekend Rack' };
async function _myGroups(as) {
    const me = await _who(as); // the owner sees every group here, as before; All sites adds status, admins and View as
    const orgs = (await ALL(wixData.query('Organizations'))).filter(o => o._id !== ORG);
    const out = [];
    for (const o of orgs) {
        const role = await _gRole(o, me).catch(() => null);
        if (!role) continue;
        const evs = await _gEventsFor(o);
        out.push({ id: o._id, games: (o.settings || {}).games === true, title: GROUP_TILE_TITLES[o._id] || ((o.settings || {}).games === true ? String(o.title || '').trim().split(/\s+/)[0] + "'s games" : o.title), sub: GROUP_TILE_SUBS[o._id] || '', kind: _gKind(o), role, logoUrl: o.logoUrl || null, next: _gEv(_gMain(evs)) });
    }
    const order = { ryder: 1, willett: 2, trip: 3, group: 4 };
    // Kevin, Dec 25 2026 ("make sure this is all under my events for me"): a golfer's own games come first in My Event Center.
    return out.sort((a, b) => (b.games - a.games) || (order[a.kind] - order[b.kind]) || String(a.title).localeCompare(String(b.title)));
}
export const myGroups = webMethod(Permissions.SiteMember, async () => _myGroups(null));

/* Search for a group and ask to join (Kevin, Dec 30 2026). Rules: backend/groupAccess.js. Only names go back; nobody is emailed. */
const _jMe = (me) => ({ id: me.wm._id, name: me.name || String(me.wm.loginEmail || '').split('@')[0], email: me.wm.loginEmail, emails: me.emails });
async function _jNoViewAs() { const wm = await currentMember.getMember().catch(() => null); if (wm && wm._id === PLATFORM_OWNER_ID && viewAsOf(await ownerRow())) throw new Error(VIEW_AS_MSG); }
export const groupFind = webMethod(Permissions.SiteMember, async (q) => {
    const me = await _who(null), hits = findGroups(await ALL(wixData.query('Organizations')), q);
    const out = [];
    for (const o of hits) out.push({ id: o._id, title: GROUP_TILE_TITLES[o._id] || o.title, sub: GROUP_TILE_SUBS[o._id] || '', state: (await _gRole(o, me)) ? 'in' : askState(me._joins && me._joins.get(o._id), _jMe(me)) });
    return out;
});
export const groupAsk = webMethod(Permissions.SiteMember, async (orgId) => {
    await _jNoViewAs();
    const me = await _who(null), org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org || !findGroups([org], org.title).length) throw new Error('Group not found.');
    if (await _gRole(org, me)) return { state: 'in' };
    const book = addAsk(await readJoin(org._id), _jMe(me));
    await saveJoin(org._id, book, me.name);
    return { state: askState(book, _jMe(me)) };
});
/** The people waiting for this organizer's yes, and the ones let in (so a wrong tap can be undone), in the groups he runs. */
export const groupAsks = webMethod(Permissions.SiteMember, async () => {
    const me = await _who(null), books = [...(await joinBooks())], out = [];
    for (const [id, b] of books) {
        const org = await wixData.get('Organizations', id, SA).catch(() => null);
        if (!org || (await _gRole(org, me)) !== 'admin') continue;
        for (const a of [...waiting(b), ...joined(b)]) out.push({ org: id, group: GROUP_TILE_TITLES[id] || org.title, id: a.id, name: a.name, email: a.email, at: a.at, in: a.answer === 'yes' });
    }
    return out.sort((a, b) => String(a.at).localeCompare(String(b.at)));
});
export const groupAskAnswer = webMethod(Permissions.SiteMember, async (orgId, id, yes) => {
    await _jNoViewAs();
    const me = await _who(null), org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org || (await _gRole(org, me)) !== 'admin') throw new Error('Only this group\'s organizers can do that.');
    await saveJoin(org._id, answerAsk(await readJoin(org._id), id, yes === true, me.name), me.name);
    await auditIfOwner(yes === true ? 'Let someone join' : 'Kept someone out of a group', org._id, '', '');
    return { ok: true };
});

async function _groupPage(orgId, eventId, as) {
    const me = await _who(as);
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Group not found.');
    const role = await _gRole(org, me);
    if (!role) throw new Error('This group page is for its players and admins.');
    const evs = (await _gEventsFor(org)).sort((a, b) => new Date(b.startDate || '2100-01-01') - new Date(a.startDate || '2100-01-01'));
    const ev = eventId ? (evs.find(e => e._id === eventId) || _gMain(evs)) : _gMain(evs);
    const kind = _gKind(org);
    const out = { org: { id: org._id, title: org.title, type: org.type || '', kind, logoUrl: org.logoUrl || null }, role, events: evs.map(_gEv), event: _gEv(ev), admins: role === 'admin' ? _gAdmins(org).map(a => ({ name: a.name || '', email: a.email || '' })) : [] };
    out.viewerIsOwner = !!me.owner;
    if ((org.settings || {}).games) { out.games = true; return out; } // Kevin, Dec 25 2026: this group's screen is the games page (block bbs-games), which reads its own data
    if (role === 'admin' && !me.owner && (org.settings || {}).showOwner) { out.platformOwner = { name: PLATFORM_OWNER.name }; try { out.ownerLog = (await wixData.query('OwnerAudit').eq('orgId', org._id).descending('at').limit(20).find(SA)).items.map(x => ({ at: x.at, action: x.action, detail: x.detail })); } catch (e) { out.ownerLog = []; } }
    if (!ev) return out;
    try { out.playingTo = await _playingTo(ev, me); } catch (e) { out.playingTo = null; } // Kevin, Nov 22
    const ents = await ALL(wixData.query('Entries').eq('eventId', ev._id));
    const nm = e => e.playerName || e.guestName || e.suggestedName || '';
    const evOrg = ev.organizationId === org._id ? org : await wixData.get('Organizations', String(ev.organizationId || ''), SA).catch(() => null);
    if (_gIsCharity(org) || _gIsCharity(evOrg)) { out.org.kind = 'charity';
        out.charity = _gCharity(ev); if (ents.length) out.players = ents.map(nm).sort(); return out; }
    if (kind === 'ryder') {
        const teams = {};
        for (const e of ents) { const t = /red/i.test(e.teamId || '') ? 'Red' : /blue/i.test(e.teamId || '') ? 'Blue' : 'Unassigned';
            (teams[t] = teams[t] || []).push({ name: nm(e), captain: !!e.captain, me: me.memberIds.has(e.memberId) }); }
        Object.values(teams).forEach(l => l.sort((a, b) => (b.captain - a.captain) || String(a.name).localeCompare(String(b.name))));
        out.ryder = { teams, total: ents.length };
    } else if (kind === 'willett') {
        const [teams, matches] = await Promise.all([ALL(wixData.query('WillettTeams').eq('eventId', ev._id)), ALL(wixData.query('WillettMatches').eq('eventId', ev._id))]);
        const byId = new Map(ents.map(e => [e._id, e]));
        const tName = t => { const a = byId.get(t.player1EntryId),
                b = byId.get(t.player2EntryId); return { id: t._id, no: t.teamNo, title: t.title || [a, b].filter(Boolean).map(nm).join(' / '), players: [a, b].filter(Boolean).map(x => ({ name: nm(x), hcp: x.tournamentHandicap, me: ownEntry(x, me.memberIds) })), status: t.status || '', reached: t.roundReached || '' }; };
        const tl = teams.sort((a, b) => (a.teamNo || 0) - (b.teamNo || 0)).map(tName);
        const tm = new Map(tl.map(t => [t.id, t]));
        const rounds = {};
        for (const mt of matches.sort((a, b) => (a.round - b.round) || (a.matchNo - b.matchNo))) {
            const A = tm.get(mt.teamAId),
                B = tm.get(mt.teamBId);
            (rounds[mt.round || 1] = rounds[mt.round || 1] || []).push({ no: mt.matchNo, a: A ? A.title : '', b: B ? B.title : '', winner: mt.winnerTeamId ? (mt.winnerTeamId === mt.teamAId ? 'a' : 'b') : null, result: mt.result || mt.score || '', status: mt.status || '', callOut: !!mt.callOut, deadline: mt.deadline || null });
        }
        out.willett = { teams: tl, rounds };
    } else {
        const [mem, houses, places] = await Promise.all([ALL(wixData.query('TripMembers').eq('tripId', ev._id)), ALL(wixData.query('TripHouses').eq('tripId', ev._id)), ALL(wixData.query('TripPlaces').eq('tripId', ev._id))]);
        const nmL = String(me.name || '').toLowerCase();
        out.trip = {
            members: mem.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map(t => { const mine = me.emails.has(String(t.email || '').toLowerCase()) || (nmL && String(t.name || '').toLowerCase() === nmL); const show = role === 'admin' || mine; return { name: t.name, house: t.house || '', room: t.room || '', golfer: t.golfer !== false, me: mine, owes: show ? (t.owes || 0) : null, paid: show ? (t.paid || 0) : null }; }),
            houses: houses.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map(h => ({ name: h.name, kind: h.kind || '', address: h.address || '', details: h.details || '', status: h.status || '' })),
            places: places.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map(p => ({ name: p.name, kind: p.kind || '', address: p.address || '', notes: p.notes || '' })),
        };
        if (ents.length) out.players = ents.map(nm).sort();
    }
    return out;
}
export const groupPage = webMethod(Permissions.SiteMember, async (orgId, eventId) => _groupPage(orgId, eventId, null));

export const groupSaveEvent = webMethod(Permissions.SiteMember, async (orgId, eventId, patch, viewingAs) => {
    const me = await _who();
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org || (await _gRole(org, me)) !== 'admin') throw new Error('Group admins only.');
    const ev = await wixData.get('Events', String(eventId || ''), SA);
    if (!ev || !(await _gEventsFor(org)).some(e => e._id === ev._id)) throw new Error('Event not found.');
    const p = patch || {}, was = JSON.parse(JSON.stringify(ev));
    if (p.title != null) ev.title = String(p.title).slice(0, 120);
    if (p.startDate !== undefined) ev.startDate = p.startDate ? new Date(p.startDate + 'T12:00:00') : null;
    if (p.endDate !== undefined) ev.endDate = p.endDate ? new Date(p.endDate + 'T12:00:00') : null;
    if (p.course != null) ev.courseName = String(p.course).slice(0, 120);
    if (p.courseId !== undefined) ev.courseId = String(p.courseId || '').slice(0, 200); // Kevin, Nov 22: course + tee drive the playing-to handicap
    if (p.tee !== undefined) ev.teeName = String(p.tee || '').slice(0, 60);
    if (p.location != null) ev.location = String(p.location).slice(0, 160);
    if (p.format != null) ev.format = String(p.format).slice(0, 300);
    if (p.format != null && p.formatPick) await _fmSet(org, ev, p.formatPick, me);
    if (p.minDrives !== undefined) ev.minDrives = normDrives(p.minDrives); // Kevin, Dec 5 2026: minimum drives per player
    if (p.teamHcp) applyTeamHcpForm(ev, teamHcpForm(p.teamHcp)); // HANDICAP ALLOWANCES item 2 (Kevin, Dec 7 2026): team size, allowance, team handicap method; sent only when the organizer changed the box
    if (p.details != null) ev.description = String(p.details).slice(0, 4000);
    if (p.tripKind !== undefined && _gKind(org) === 'trip' && _TRIP_KINDS[p.tripKind]) ev.gameSettings = Object.assign({}, ev.gameSettings || {}, { tripKind: p.tripKind }); // guys trip or couples trip (Kevin, Dec 31 2026)
    if (p.mixedFormats !== undefined && org._id !== ORG) ev.gameSettings = Object.assign({}, ev.gameSettings || {}, { mixedFormats: p.mixedFormats === true }); // more than one format in the same group (Kevin, Jan 1 2027); who plays what is picked on the scoring page (playSides.js)
    if (p.status != null) ev.status = String(p.status).slice(0, 40);
    if (p.publicListing !== undefined) { // B127: private by default; only a group admin turns the public summary on
        if (p.publicListing && !canList(org._id)) throw new Error('Sterling club events are listed on the club\'s own site.');
        ev.publicListing = !!p.publicListing; ev.publicListingAt = new Date(); ev.publicListingBy = String(me.name || '').slice(0, 80);
    }
    if (p.logoUrl !== undefined) { const lu = String(p.logoUrl || '').trim(); if (lu && !/^https:\/\/static\.wixstatic\.com\/media\//.test(lu)) throw new Error('Upload the logo picture first.'); ev.logo = lu.slice(0, 500); ev.logoUrl = ev.logo; }
    // Event logo on any event, not only charity events (Kevin's design rule: a logo per event). Charity events also set it below.
    if (p.charity && typeof p.charity === 'object') {
        const c = p.charity;
        const num = v => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
        const s = (v, n) => String(v == null ? '' : v).slice(0, n || 200);
        const arr = (a, n) => Array.isArray(a) ? a.slice(0, n) : [];
        const gs = Object.assign({}, ev.gameSettings || {});
        gs.charity = Object.assign({}, gs.charity || {}, { // Dec 31 2026: teams, donations, packages and notes saved elsewhere on the event stay (this form does not send them)
            checkIn: s(c.checkIn, 20),
            fieldTeams: num(c.fieldTeams),
            playerFee: num(c.playerFee),
            teamFee: num(c.teamFee),
            beneficiary: s(c.beneficiary, 160),
            goal: num(c.goal),
            payments: arr(c.payments, 12).map(x => s(x, 60)),
            tiers: arr(c.tiers, 30).map(t => ({ level: s(t.level, 60), price: num(t.price), slots: num(t.slots) })).filter(t => t.level),
            sponsors: arr(c.sponsors, 200).map(x => ({ level: s(x.level, 60), company: s(x.company, 160), contact: s(x.contact, 120), email: s(x.email, 160), phone: s(x.phone, 40), amount: num(x.amount), paid: !!x.paid, logoUrl: s(x.logoUrl, 500) })).filter(x => x.company),
            extras: arr(c.extras, 30).map(x => ({ name: s(x.name, 80), price: num(x.price) })).filter(x => x.name),
            contests: arr(c.contests, 30).map(x => ({ type: s(x.type, 60), hole: num(x.hole), sponsor: s(x.sponsor, 160) })).filter(x => x.type)
        });
        const title = gs.charity.sponsors.find(x => x.level === 'Title');
        if (title) gs.titleSponsor = title.company;
        if (gs.charity.beneficiary) gs.beneficiary = gs.charity.beneficiary;
        ev.gameSettings = gs;
        ev.courseId = s(c.courseId, 200);
        ev.startType = s(c.startType, 30);
        ev.startTime = s(c.startTime, 20);
        ev.entryFee = gs.charity.playerFee;
        if (gs.charity.fieldTeams) ev.fieldLimit = gs.charity.fieldTeams * 4;
        ev.signupOpens = c.signupOpens ? new Date(c.signupOpens + 'T12:00:00') : null;
        ev.deadline = c.deadline ? new Date(c.deadline + 'T12:00:00') : null;
        if (c.logoUrl !== undefined) { ev.logo = s(c.logoUrl, 500);
            ev.logoUrl = ev.logo; }
    }
    await wixData.update('Events', ev, SA);
    await logSetup({ eventId: ev._id, title: ev.title, organizationId: org._id, by: me.name || 'An organizer', where: 'My Event Center', changes: setupDiff(was, ev) });
    await auditIfOwner('Edited event', org._id, ev.title || ev._id, viewingAs);
    return { ok: true };
});

/** The change record for a client's organizers: this event's set-up and the settings kept on the group's own event pages. */
export const groupSetupLog = webMethod(Permissions.SiteMember, async (orgId, eventId) => {
    const c = await _contestCtx(orgId, eventId);
    if (c.role !== 'admin') throw new Error('Group admins only.');
    const lists = await Promise.all([c.ev._id, ...storePagesOf(c.org._id)].map(id => setupLog(id)));
    return lists.flat().sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 200);
});

// ---------- Charity tournaments (scrambles): logo + sponsor uploads, course search ----------
export const groupUploadImage = webMethod(Permissions.SiteMember, async (orgId, eventId, name, mime, base64) => {
    const me = await _who();
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org || (await _gRole(org, me)) !== 'admin') throw new Error('Group admins only.');
    if (eventId && !(await _gEventsFor(org)).some(e => e._id === eventId)) throw new Error('Event not found.');
    if (!/^image\/(png|jpe?g|gif|webp|svg\+xml)$/.test(String(mime))) throw new Error('Upload a picture (JPG, PNG, GIF, WebP or SVG).');
    const buf = Buffer.from(String(base64 || ''), 'base64');
    if (buf.length > 8e6) throw new Error('That picture is over 8 MB.');
    const up = await mediaManager.upload('/Event logos', buf, String(name || 'logo').replace(/[^\w.-]+/g, '-'), { mediaOptions: { mimeType: mime, mediaType: 'image' }, metadataOptions: { isPrivate: false, isVisitorUpload: false } });
    return { url: 'https://static.wixstatic.com/media/' + String(up.fileUrl).replace(/^wix:image:\/\/v1\//, '').split('/')[0] };
});
export const groupCourseSearch = webMethod(Permissions.SiteMember, async (text) => {
    const q = String(text || '').trim();
    if (q.length < 2) return [];
    const [a, b] = await Promise.all([
        wixData.query('BBCourses').contains('name', q).or(wixData.query('BBCourses').contains('club', q)).limit(40).find(SA).then(r => r.items).catch(() => []),
        wixData.query('Courses').contains('club', q).or(wixData.query('Courses').contains('title', q)).limit(10).find(SA).then(r => r.items).catch(() => [])
    ]);
    const out = b.map(c => ({ id: 'courses:' + c._id, name: c.club || c.title, city: c.city || '', state: c.state || '' }))
        .concat(a.map(c => ({ id: c._id, name: c.name || c.club, city: c.city || '', state: c.state || '' })));
    const seen = new Set();
    return out.filter(c => { const k = (c.name + '|' + c.city).toLowerCase(); if (seen.has(k)) return false;
            seen.add(k); return true; })
        .sort((x, y) => ((y.state === 'TX' ? 1 : 0) - (x.state === 'TX' ? 1 : 0)) || String(x.name).localeCompare(String(y.name))).slice(0, 15);
});

// ---------- Trip rooms: everyone shares a room; unpaired players pick their own roommate ----------
function _rmName(x) { return String(x || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim(); }
async function _tripRoomsCtx(orgId, eventId, as) {
    const me = await _who(as);
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Group not found.');
    const role = await _gRole(org, me);
    if (!role) throw new Error('This page is only for people on this trip.');
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev || ev.organizationId !== org._id) throw new Error('Trip not found.');
    const [mem, houses] = await Promise.all([ALL(wixData.query('TripMembers').eq('tripId', ev._id)), ALL(wixData.query('TripHouses').eq('tripId', ev._id))]);
    const nmL = _rmName(me.name);
    const mine = mem.find((t) => me.emails.has(String(t.email || '').toLowerCase())) || mem.find((t) => nmL && _rmName(t.name) === nmL) || null;
    const roomed = new Set();
    for (const h of houses)
        for (const r of (h.rooms || []))
            for (const g of (r.guests || [])) roomed.add(_rmName(g));
    const unpaired = mem.filter((t) => !roomed.has(_rmName(t.name))).map((t) => t.name);
    const house = houses.filter((h) => h.status !== 'no longer available').sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))[0] || null;
    return { me, org, role, ev, mem, houses, mine, unpaired, house };
}
async function _tripRooms(orgId, eventId, as) {
    const c = await _tripRoomsCtx(orgId, eventId, as);
    const myN = c.mine ? _rmName(c.mine.name) : '';
    let myRoom = null;
    for (const h of c.houses)
        for (const r of (h.rooms || []))
            if ((r.guests || []).some((g) => _rmName(g) === myN)) myRoom = { house: h.name, room: r.room, roommates: (r.guests || []).filter((g) => _rmName(g) !== myN) };
    /* bbs-pubbal (Kevin, Nov 26 2026): who owes what - balance due and paid-in-full ticks - is shown to everyone on the trip only when the trip's organizer has ticked the box (Events.publicBalances). Organizers always see it. */
    const showBal = c.role === 'admin' || c.ev.publicBalances === true;
    return {
        role: c.role,
        publicBalances: c.ev.publicBalances === true,
        me: c.mine ? c.mine.name : null,
        myRoom,
        unpaired: c.unpaired,
        house: c.house ? { name: c.house.name, address: c.house.address || '' } : null,
        rooms: c.houses.flatMap((h) => (h.rooms || []).map((r) => ({ house: h.name, room: r.room, guests: r.guests || [], pickedBy: r.pickedBy || null }))),
        /* bbs-roomtiles (Kevin, Nov 26 2026): what the room tiles need. Per house: link, amenities, photos. Per room row (same order as rooms): bed, floor and the names that are paid in full - names only, never an amount. */
        houses: c.houses.map((h) => ({ name: h.name, kind: h.kind || '', address: h.address || '', status: h.status || '', url: h.url || '', amenities: Array.isArray(h.amenities) ? h.amenities : [], photos: Array.isArray(h.photos) ? h.photos : [] })),
        tiles: c.houses.flatMap((h) => (h.rooms || []).map((r) => { const full = (o) => !!o && Number(o.owes) > 0 && Number(o.paid) >= Number(o.owes); return { house: h.name, room: r.room, bed: r.bed || '', floor: r.floor || '', due: !showBal ? null : Number(r.owes) > 0 ? Math.max(0, Math.round((Number(r.owes) - (Number(r.paid) || 0)) * 100) / 100) : null, paid: !showBal ? [] : (r.guests || []).filter((g) => full(r) || full(c.mem.find((t) => _rmName(t.name) === _rmName(g)))) }; })),
        /* bbs-who (Kevin, Nov 26 2026): tap a name to call, text or email, and see the balance due - for everyone on the trip, as Kevin asked. */
        people: c.mem.map((t) => ({ name: t.name, email: t.email || '', phone: t.phone || '', golfer: !!t.golfer, due: !showBal ? null : Number(t.owes) > 0 ? Math.max(0, Math.round((Number(t.owes) - (Number(t.paid) || 0)) * 100) / 100) : null })),
    };
}
export const tripRooms = webMethod(Permissions.SiteMember, async (orgId, eventId) => _tripRooms(orgId, eventId, null));
/* bbs-pubbal: the organizer's tick box. Only an admin of this trip's group can change it. */
export const tripSetPublicBalances = webMethod(Permissions.SiteMember, async (orgId, eventId, on) => {
    const c = await _tripRoomsCtx(orgId, eventId);
    if (c.role !== 'admin') throw new Error('Only the organizers of this trip can change this.');
    await wixData.update('Events', { ...c.ev, publicBalances: on === true }, SA);
    return { publicBalances: on === true };
});
async function _saveRoomPair(c, a, b, by) {
    if (!c.house) throw new Error('No hotel or house is set up for this trip yet.');
    const un = new Set(c.unpaired.map(_rmName));
    for (const n of [a, b])
        if (!un.has(_rmName(n))) throw new Error(n + ' already has a room.');
    if (_rmName(a) === _rmName(b)) throw new Error('Pick someone else.');
    const h = await wixData.get('TripHouses', c.house._id, SA);
    const rooms = h.rooms || [];
    let n = rooms.length + 1;
    const names = new Set(rooms.map((r) => String(r.room)));
    while (names.has('Room ' + n)) n++;
    const roomName = 'Room ' + n;
    const A = c.mem.find((t) => _rmName(t.name) === _rmName(a)),
        B = c.mem.find((t) => _rmName(t.name) === _rmName(b));
    rooms.push({ room: roomName, guests: [A.name, B.name], bed: '', floor: '', owes: null, paid: null, due: null, pickedBy: by, pickedAt: new Date().toISOString() });
    h.rooms = rooms;
    await wixData.update('TripHouses', h, SA);
    for (const t of [A, B]) { t.house = h.name;
        t.room = roomName;
        await wixData.update('TripMembers', t, SA); }
    return { ok: true, room: roomName, house: h.name, guests: [A.name, B.name] };
}
export const groupPickRoommate = webMethod(Permissions.SiteMember, async (orgId, eventId, partnerName, forName, viewingAs) => {
    const c = await _tripRoomsCtx(orgId, eventId);
    let who;
    if (forName && c.role === 'admin') who = forName;
    else { if (!c.mine) throw new Error('We could not find you on this trip roster. Tell Kevin.');
        who = c.mine.name; }
    if (!c.mem.some((t) => _rmName(t.name) === _rmName(partnerName))) throw new Error('That name is not on this trip.');
    const _res = await _saveRoomPair(c, who, partnerName, c.mine ? c.mine.name : c.me.name);
    if (c.me.owner) await ownerAudit('Paired a room', c.org._id, who + ' & ' + partnerName, viewingAs); else await auditIfOwner('Paired a room', c.org._id, who + ' & ' + partnerName, viewingAs);
    return _res;
});
export const groupUnpairRoom = webMethod(Permissions.SiteMember, async (orgId, eventId, roomName, viewingAs) => {
    const c = await _tripRoomsCtx(orgId, eventId);
    for (const hh of c.houses) {
        const r = (hh.rooms || []).find((x) => String(x.room) === String(roomName));
        if (!r) continue;
        const myN = c.mine ? _rmName(c.mine.name) : '';
        const iPicked = r.pickedBy && (r.guests || []).some((g) => _rmName(g) === myN);
        if (c.role !== 'admin' && !iPicked) throw new Error('Only an organizer can change this room.');
        const h = await wixData.get('TripHouses', hh._id, SA);
        h.rooms = (h.rooms || []).filter((x) => String(x.room) !== String(roomName));
        await wixData.update('TripHouses', h, SA);
        for (const t of c.mem.filter((t) => (r.guests || []).some((g) => _rmName(g) === _rmName(t.name)))) { t.room = '';
            t.house = '';
            await wixData.update('TripMembers', t, SA); }
        if (c.me.owner) await ownerAudit('Undid a room', c.org._id, String(roomName), viewingAs); else await auditIfOwner('Undid a room', c.org._id, String(roomName), viewingAs);
        return { ok: true };
    }
    throw new Error('Room not found.');
});

async function _skinsAdmin() { const me = await admin('boardSkins'); _vaNoWrite(me); if (!canDo(me, 'scores') && !canDo(me, 'money')) throw new Error((me.boardTitle || 'Your board role') + ' can' + String.fromCharCode(39) + 't change skins.'); return me; }
/* ---------------- Skins review sheet (Scott checks the cards, then sends) ---------------- */
const _money = x => '$' + (Math.round((Number(x) || 0) * 100) / 100).toFixed(2);

function _skinsFlights(d) {
    return d.games.map(g => {
        const by = new Map();
        for (const h of g.holes || [])
            if (h.winner) {
                if (!by.has(h.winner.id)) by.set(h.winner.id, { id: h.winner.id, name: h.winner.name, holes: [], skins: 0 });
                const w = by.get(h.winner.id);
                w.holes.push(h.hole);
                w.skins += h.skins;
            }
        const winners = [...by.values()].map(w => ({ ...w, money: Math.round(w.skins * (g.value || 0) * 100) / 100 }))
            .sort((x, y) => x.holes[0] - y.holes[0]);
        const players = d.players.filter(p => (p.flight || 0) === (g.flight || 0)).map(p => ({ id: p.id, name: p.name, holes: (g.day > 1 && p.days && p.days[g.day]) || p.holes }));
        return {
            flight: g.flight,
            label: g.label,
            day: g.day || 1,
            kind: g.kind,
            pot: g.pot || 0,
            value: g.value || 0,
            totalSkins: g.totalSkins || 0,
            holes: (g.holes || []).map(h => ({ hole: h.hole, winnerId: h.winner ? h.winner.id : null, low: h.score, tied: h.tied })),
            winners,
            players,
            missing: g.missing || [],
            error: g.error || null
        };
    });
}

function _skinsText(ev, flights) {
    // Dec 18 2026 (Test Masters sweep): no year twice ("Test 2027 MGA Masters 2027"), and a 2-day event says which day each pot is.
    const yr = String(new Date(ev.startDate).getFullYear()), two = flights.some(f => Number(f.day) > 1);
    const L = [ev.title + (String(ev.title || '').includes(yr) ? '' : ' ' + yr) + ' \u2014 Skins', ''];
    for (const f of flights) {
        L.push((two ? 'DAY ' + (f.day || 1) + ' ' : '') + (f.flight ? 'FLIGHT ' + f.flight : 'SKINS') + (f.kind === 'net' ? ' (net)' : '') + ' \u2014 Pot ' + _money(f.pot));
        if (!f.winners.length) L.push('  No skins won (every hole tied).');
        for (const w of f.winners) L.push('  ' + w.name + ' \u2014 hole' + (w.holes.length > 1 ? 's ' : ' ') + w.holes.join(', ') + ' \u2014 ' + _money(w.money));
        L.push('');
    }
    return L.join('\n');
}
export const boardSkinsSheet = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardSkins');
    return (async () => {
        const d = await skinsData(eventId);
        const flights = _skinsFlights(d);
        const entryFlight = new Map(d.rows.map(x => [x.entryId, x.flight]));
        const photos = await ALL(wixData.query('ScorecardPhotos').eq('eventId', eventId));
        const pics = [];
        for (const p of photos.sort((x, y) => new Date(y._createdDate).getTime() - new Date(x._createdDate).getTime())) {
            let url = null;
            try { url = await mediaManager.getDownloadUrl(p.fileUrl); } catch (e) { url = null; }
            const ids = Array.isArray(p.players) ? p.players : [];
            pics.push({ id: p._id, group: p.group || '', url, flights: [...new Set(ids.map(i => entryFlight.get(i)).filter(Boolean))], names: ids.map(i => (d.rows.find(x => x.entryId === i) || {}).name).filter(Boolean), at: p._createdDate });
        }
        return {
            event: { _id: d.ev._id, title: d.ev.title, startDate: d.ev.startDate },
            settings: d.settings,
            par: d.par,
            flights,
            photos: pics,
            publishedAt: d.ev.skinsPublishedAt || null,
            sentAt: d.ev.skinsSentAt || null,
            text: _skinsText(d.ev, flights)
        };
    })();
});
/** Scott has checked the cards: post skins under the event, email + text everyone who played, send the payout list to the pro shop. */
export const boardSendSkinResults = webMethod(Permissions.SiteMember, async (eventId) => {
    const me = await _skinsAdmin();
    return _plain((async () => {
        const d = await skinsData(eventId);
        const bad = d.games.find(g => g.error);
        if (bad) throw new Error(bad.error);
        const flights = _skinsFlights(d);
        // 1. post on the site (side prizes under the event)
        const old = await ALL(wixData.query('SidePrizes').eq('eventId', eventId));
        const memberOf = new Map(d.players.map(p => [p.id, p.memberIds || (p.memberId ? [p.memberId] : [])]));
        const rows = [];
        for (const g of d.games)
            for (const h of g.holes)
                if (h.winner) rows.push({
                    organizationId: d.ev.organizationId || ORG,
                    eventId,
                    type: g.label + (h.skins > 1 ? ' (' + h.skins + ' skins)' : ''),
                    hole: h.hole,
                    day: g.day || 1,
                    flight: g.flight || null,
                    winnerMemberIds: memberOf.get(h.winner.id) || [],
                    winnerNames: h.winner.name,
                    pot: g.pot,
                    amount: Math.round(h.skins * g.value * 100) / 100
                });
        await _postSkins(eventId, old, rows);
        const info = await orgInfo(d.ev.organizationId || ORG);
        const text = _skinsText(d.ev, flights);
        const site = (info && (info.siteUrl || '')) || '';
        // 2. everyone who played: email + text
        let players = null;
        try { players = await quickSend(eventId, 'skins-results', 'played', d.ev.title + ' skins results', text + (site ? '\nResults and skins are on the website: ' + site : ''), d.ev.title + ' skins results are posted' + (site ? ': ' + site : '.')); } catch (e) { players = { error: String((e && e.message) || e) }; }
        // 3. pro shop payout list
        const pay = new Map();
        for (const f of flights)
            for (const w of f.winners) { const k = w.name; const x = pay.get(k) || { name: w.name, flight: f.flight, money: 0 };
                x.money += w.money;
                pay.set(k, x); }
        const list = [...pay.values()].sort((x, y) => (x.flight || 99) - (y.flight || 99) || x.name.localeCompare(y.name));
        const total = list.reduce((t, x) => t + x.money, 0);
        const proText = 'Skins payouts for ' + d.ev.title + ' (pro shop credit), checked by ' + ((me.firstName || '') + ' ' + (me.lastName || '')).trim() + ':\n\n' + list.map(x => (x.flight ? 'Flight ' + x.flight + ' \u2014 ' : '') + x.name + ' \u2014 ' + _money(x.money)).join('\n') + '\n\nTotal: ' + _money(total) + '\n\n' + text;
        const org = await orgOf(d.ev.organizationId || ORG);
        const pro = await _proFor(d.ev, (org && org.settings && org.settings.pro) || null);
        let proSent = { emailed: false, texted: false, to: pro ? (pro.name || pro.email || pro.cell) : null };
        if (pro && pro.email) proSent.emailed = !!(await sendEmail({ email: pro.email, firstName: pro.name || '' }, 'Skins payouts \u2014 ' + d.ev.title, proText).catch(() => ({ ok: false }))).ok;
        if (pro && pro.cell) proSent.texted = !!(await sendText(pro.cell, d.ev.title + ' skins payouts: ' + list.length + ' players, ' + _money(total) + ' total. Full list is in your email.').catch(() => ({ ok: false }))).ok;
        d.ev.skinsPublishedAt = new Date();
        d.ev.skinsSentAt = new Date();
        d.ev.skinsSentBy = ((me.firstName || '') + ' ' + (me.lastName || '')).trim();
        await wixData.update('Events', d.ev, SA);
        return { posted: rows.length, payouts: list.length, total: Math.round(total * 100) / 100, players, pro: proSent, noPro: !pro };
    })());
});

/* ---------------- Breakfast skins list: photo of the paper list -> who paid for skins ---------------- */
export const boardReadSkinsList = webMethod(Permissions.SiteMember, async (eventId, mime, base64) => {
    await _skinsAdmin();
    return (async () => {
        let k = null;
        for (const nm of ['anthropic_api_key', 'ANTHROPIC_API_KEY']) { try { k = await __skSecret(nm); } catch (e) { k = null; } if (k) break; }
        if (!k) throw new Error('The list reader is not connected (no AI key found).');
        const ents = await ALL(wixData.query('Entries').eq('eventId', eventId).eq('status', 'entered'));
        const field = ents.map(e => ({ id: e._id, name: e.playerName || e.guestName || '', flight: e.flightNumber || null, skins: !!e.skins })).sort((a, b) => a.name.localeCompare(b.name));
        const prompt = [
            'This is a photo of a handwritten or printed list of golfers who paid for the skins game (names, maybe with amounts or check marks). It may be rotated or have glare.',
            'Here is the tournament field, numbered:',
            field.map((f, i) => (i + 1) + '. ' + f.name).join('\n'),
            'IMPORTANT: if the photo is a printed pairings or field sheet (many names printed, some marked), only the MARKED names paid: names highlighted with a marker (any color), circled, checked or ticked. Do NOT list printed names that have no highlight or mark. A name with a note like OUT, refund, returned or crossed out did not pay. Faint or partial highlights still count as marked. In that case treat each marked name as a name written on the list.',
            'For every name written on the list, find the matching player in the field (the list may use nicknames, first names, initials or last names only, or misspellings).',
            'Skip any name that is crossed out. If a written name could match two players, put it in unmatched.',
            'Reply with JSON only: {"matches":[{"written":"<as written>","row":<field number>}],"unmatched":["<as written>"]}'
        ].join('\n');
        const body = { model: 'claude-opus-5-5', max_tokens: 2500, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: /png/i.test(mime || '') ? 'image/png' : 'image/jpeg', data: String(base64 || '') } }, { type: 'text', text: prompt }] }] };
        let res = null;
        for (let attempt = 0; attempt < 2; attempt++) {
            res = await __skFetch('https://api.anthropic.com/v1/messages', { method: 'post', headers: { 'content-type': 'application/json', 'x-api-key': k, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
            if (res.ok || (res.status < 500 && res.status !== 429)) break;
        }
        if (!res.ok) throw new Error('List reader error ' + res.status);
        const j = await res.json();
        const txt = ((j.content || []).find(c => c.type === 'text') || {}).text || '';
        const mm = txt.match(/\{[\s\S]*\}/);
        let out = null;
        try { out = mm ? JSON.parse(mm[0]) : null; } catch (e) { out = null; }
        if (!out) throw new Error('Could not read the list. Retake it flat, close up, no glare.');
        const seen = new Set();
        const matches = [];
        for (const x of out.matches || []) { const f = field[Number(x.row) - 1]; if (!f || seen.has(f.id)) continue;
            seen.add(f.id);
            matches.push({ entryId: f.id, name: f.name, flight: f.flight, written: x.written || '', already: f.skins }); }
        return { matches: matches.sort((a, b) => (a.flight || 99) - (b.flight || 99) || a.name.localeCompare(b.name)), unmatched: (out.unmatched || []).map(String), field: field.map(f => ({ entryId: f.id, name: f.name, flight: f.flight, skins: f.skins })) };
    })();
});

/** Photos of the scorecard(s) a player is on, newest first, as viewable links (for checking skins against the card). */
export const boardCardPhotos = webMethod(Permissions.SiteMember, async (eventId, entryId) => {
    await admin('boardCardPhotos');
    return (async () => {
        const rows = await wixData.query('ScorecardPhotos').eq('eventId', String(eventId || '')).hasSome('players', [String(entryId || '')]).descending('_createdDate').limit(10).find(SA);
        const out = [];
        for (const p of rows.items) {
            let url = null;
            try { url = await mediaManager.getDownloadUrl(p.fileUrl); } catch (e) { url = null; }
            out.push({ id: p._id, url, group: p.group || '', when: p._createdDate, by: p.uploadedBy || p.postedBy || '', status: p.status || '' });
        }
        return out;
    })();
});

export const boardEventCardPhotos = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardEventCardPhotos');
    return (async () => {
        const res = await wixData.query('ScorecardPhotos').eq('eventId', String(eventId || '')).descending('_createdDate').limit(300).find(SA);
        const seen = new Set();
        const photos = [];
        for (const p of res.items) {
            const key = (p.group || '') + '|' + (p.players || []).slice().sort().join(',');
            if (key !== '|' && seen.has(key)) continue;
            seen.add(key);
            photos.push(p);
        }
        const ids = [...new Set(photos.flatMap(p => p.players || []).map(String))];
        const ent = new Map();
        for (let k = 0; k < ids.length; k += 100) {
            const r = await wixData.query('Entries').hasSome('_id', ids.slice(k, k + 100)).limit(100).find(SA);
            r.items.forEach(e => ent.set(String(e._id), e));
        }
        const out = [];
        for (const p of photos) {
            let url = null;
            try { url = await mediaManager.getDownloadUrl(p.fileUrl); } catch (e) { url = null; }
            if (!url) continue;
            const pl = (p.players || []).map(id => ent.get(String(id))).filter(Boolean);
            out.push({ id: p._id, url, group: p.group || '', when: p._createdDate, entryIds: (p.players || []).map(String), memberIds: pl.map(e => e.memberId).filter(Boolean), names: pl.map(e => e.playerName || e.name || ((e.firstName || '') + ' ' + (e.lastName || '')).trim()), flights: [...new Set(pl.map(e => e.flight || e.flightNumber).filter(x => x != null))] });
        }
        return out.reverse();
    })();
});

export const boardYtd = webMethod(Permissions.SiteMember, async (eventId) => { await admin('boardYtd'); return (async () => ytdBasePoints(eventId))(); });

// ================= Platform owner (Kevin): All sites, View as, owner log — build OWN-1, Nov 19 2026 =================
// Every check is server-side against the signed-in Wix member ID (backend/owner.js). The page and embed only ask.
const _OWN_PAGES = { 'sterling-mga': '/board', 'cox-classic': '/cox-classic', 'willett-2man': '/willett-2man', 'le-triomphe': '/le-triomphe-club' };
async function _ownerOnly() {
    const wm = await currentMember.getMember().catch(() => null);
    if (!wm || wm._id !== PLATFORM_OWNER_ID) throw new Error('Platform owner only.');
    return wm;
}

function _vaIdent(a) {
    a = a || {};
    const email = String(a.email || '').trim().toLowerCase(),
        name = String(a.name || '').trim();
    if (!email && !name) throw new Error('Pick an admin to view as.');
    return { email, name };
}
/* The organizer gate exactly as that person gets it when they sign in (same rules as organizerGate). */
async function _gateAs(as) {
    const rows = as.email ? await ALL(wixData.query('Members').eq('organizationId', ORG).eq('email', as.email)) : [];
    const m = rows.find(x => ['admin', 'board', 'owner'].includes(String(x.role || '').toLowerCase()));
    if (m) return { me: m, full: true, sterlingOnly: true, orgIds: await _adminOrgIds(as.email, true, rows), email: as.email }; // same as organizerGate: the owner is never viewed as
    const orgs = as.email ? await ALL(wixData.query('Organizations')) : [];
    const orgIds = orgs.filter(o => o._id !== ORG && (((o.settings && o.settings.adminList) || []).some(a => String(a.email || '').toLowerCase() === as.email) || runsByRecord(o, rows))).map(o => o._id);
    if (!orgIds.length) throw new Error('Board admins only.');
    const p = as.name.split(/\s+/);
    return { me: { firstName: p[0] || as.email.split('@')[0], lastName: p.slice(1).join(' ') }, full: false, orgIds, email: as.email };
}

function _vaWm(as) { const p = String(as.name || '').split(/\s+/); return { _id: null, loginEmail: as.email, contactDetails: { firstName: p[0] || '', lastName: p.slice(1).join(' ') } }; }

function _orgAdmins(o) {
    const s = o.settings || {};
    const list = (s.adminList && s.adminList.length) ? s.adminList : (s.admins || []).map(n => ({ name: n, email: '' }));
    return list.map(a => ({ name: a.name || '', email: String(a.email || '').toLowerCase(), held: /hold/i.test(String(a.inviteStatus || '')) }));
}

function _orgStatus(o, evs) {
    const s = o.settings || {};
    const flags = [];
    if (o.status) flags.push(String(o.status));
    if (s.hidden || /hidden|private/i.test(String(s.visibility || ''))) flags.push(s.hidden ? 'hidden' : String(s.visibility));
    if (s.registrationClosed || s.registration === 'closed') flags.push('registration closed');
    const hiddenEvents = evs.filter(e => /hidden|draft|private/i.test(String(e.status || e.visibility || ''))).length;
    if (hiddenEvents) flags.push(hiddenEvents + ' hidden/draft event' + (hiddenEvents === 1 ? '' : 's'));
    return flags.length ? flags.join(' · ') : 'active';
}

/** Is the signed-in member the platform owner? (The page uses this only to decide whether to draw the owner tools.) */
export const ownerStatus = webMethod(Permissions.SiteMember, async (cmd) => {
    const wm = await currentMember.getMember().catch(() => null);
    if (!wm || wm._id !== PLATFORM_OWNER_ID) return { owner: false, build: OWNER_BUILD };
    // View as (Dec 3 2026): { exit: true } ends it. While it is on the owner tools stay hidden, as that person would see the page,
    // and the pages get the name for the "Viewing as" bar.
    if (cmd && cmd.exit) { await ownerViewSet(null).catch(() => null); return { owner: true, build: OWNER_BUILD }; }
    const v = viewAsOf(await ownerRow());
    return v ? { owner: false, viewAs: { name: v.name, email: v.email }, build: OWNER_BUILD } : { owner: true, build: OWNER_BUILD };
});

/** All sites: every Organization, hidden/private ones included, whether or not Kevin is on its admin list. */
export const ownerSites = webMethod(Permissions.SiteMember, async () => {
    await _ownerOnly();
    const [orgs, events, board] = await Promise.all([
        ALL(wixData.query('Organizations')), ALL(wixData.query('Events')),
        ALL(wixData.query('Members').eq('organizationId', ORG).hasSome('role', ['admin', 'board', 'owner', 'Admin', 'Board', 'Owner']))
    ]);
    const sites = orgs.map(o => {
        const evs = events.filter(e => (e.organizationId || ORG) === o._id);
        const s = o.settings || {};
        const admins = o._id === ORG ?
            board.map(m => ({ name: ((m.firstName || '') + ' ' + (m.lastName || '')).trim(), email: String(m.email || '').toLowerCase(), held: false, title: m.boardTitle || '' })) :
            _orgAdmins(o);
        return {
            id: o._id,
            title: o.title || o._id,
            type: o.type || '',
            kind: o._id === ORG ? 'mga' : _gKind(o),
            organizer: s.organizer || (o._id === ORG ? 'MGA board' : ''),
            admins,
            next: _gEv(_gMain(evs)),
            events: evs.length,
            status: _orgStatus(o, evs),
            page: _OWN_PAGES[o._id] || null,
            logoUrl: o.logoUrl || null,
            ownerStamped: !!s.platformOwner,
            showOwner: !!s.showOwner,
            kevinOnList: admins.some(a => a.email === PLATFORM_OWNER.email || /^kevin squyres$/i.test(a.name)),
            viewAsList: admins.filter(a => !(a.email === PLATFORM_OWNER.email || a.email === 'sskevin71@yahoo.com' || /^kevin squyres$/i.test(a.name))) // no point viewing as himself
        };
    }).sort((a, b) => (a.id === ORG ? -1 : b.id === ORG ? 1 : String(a.title).localeCompare(String(b.title))));
    return { build: OWNER_BUILD, sites };
});

/** View as: that admin's My Event Center exactly as they get it. Anything saved while viewing is saved and logged as Kevin. */
export const ownerViewAs = webMethod(Permissions.SiteMember, async (a) => {
    await _ownerOnly();
    const as = _vaIdent(a);
    // keep who is being viewed on the owner's row, so the MGA and MGA admin pages answer as that person too
    try { const rows = as.email ? await ALL(wixData.query('Members').eq('organizationId', ORG).eq('email', as.email)) : [];
        const nm = String(as.name || '').toLowerCase();
        const hit = rows.find(r => r.active !== false) || rows[0] || (nm ? (await ALL(wixData.query('Members').eq('organizationId', ORG))).find(r => ((r.firstName || '') + ' ' + (r.lastName || '')).trim().toLowerCase() === nm) : null) || null;
        await ownerViewSet({ rowId: hit ? hit._id : null, name: as.name || (hit ? ((hit.firstName || '') + ' ' + (hit.lastName || '')).trim() : as.email), email: as.email || (hit ? String(hit.email || '') : '') }); } catch (e) { }
    const trips = await _myTrips(_vaWm(as)).catch(() => ({ trips: [] }));
    let data;
    try {
        const gate = await _gateAs(as);
        data = await _organizerHome(gate, as);
        data.myTrips = trips.trips || [];
        data.mga = (trips.me && trips.me.mga) || null;
    } catch (e) {
        data = { me: trips.me, limited: true, traveler: true, myOrgs: [], capture: [], groupAdmins: {}, myTrips: trips.trips || [], mga: (trips.me && trips.me.mga) || null, asOf: new Date() };
    }
    if (!data.me || !data.me.name) data.me = Object.assign({}, data.me || {}, { name: as.name || as.email });
    data.viewAs = { name: as.name || as.email, email: as.email };
    await ownerAudit('Viewed as', '', 'Opened My Event Center as ' + (as.name || as.email), as.name || as.email);
    return data;
});
export const ownerAsMyGroups = webMethod(Permissions.SiteMember, async (a) => { await _ownerOnly(); return _myGroups(_vaIdent(a)); });
export const ownerAsGroupPage = webMethod(Permissions.SiteMember, async (a, orgId, eventId) => { await _ownerOnly(); return _groupPage(orgId, eventId, _vaIdent(a)); });
export const ownerAsTripRooms = webMethod(Permissions.SiteMember, async (a, orgId, eventId) => { await _ownerOnly(); return _tripRooms(orgId, eventId, _vaIdent(a)); });

// ================= SBS-007 (Dec 7 2026): a consultant views as an admin of one of her own clients =================
// Every call re-checks on the server (nothing is trusted from the page and nothing is kept on any row): the signed-in Wix
// member must be a consultant covering a.orgId; a.email must be on THAT client's adminList; never the owner, a consultant
// or anyone on a Sterling roster (consultantViewAsCheck in backend/consultant.js). What she sees is that person's view,
// limited to her own clients. Anything she saves meanwhile is saved as herself and logged with "viewing as" (auditIfOwner).
async function _consVa(a) {
    a = a || {};
    const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
    if (!wm || !wm._id) throw new Error('Please log in.');
    const orgs = await ALL(wixData.query('Organizations'));
    const email = String(a.email || '').trim().toLowerCase();
    const sterling = email ? (await ALL(wixData.query('Members').eq('email', email))).filter(r => /^sterling-/.test(String(r.organizationId || ''))).map(r => email) : [];
    const consIds = [];
    for (const o of orgs) for (const c of (((o.settings || {}).consultants) || [])) if (c && c.wixMemberId) consIds.push(String(c.wixMemberId));
    let consEmails = [];
    try { if (consIds.length) consEmails = (await wixData.query('Members/PrivateMembersData').hasSome('_id', consIds).limit(100).find(SA)).items.map(x => String(x.loginEmail || '').toLowerCase()); } catch (e) { consEmails = []; }
    const pick = consultantViewAsCheck({ orgs, wixMemberId: wm._id, orgId: a.orgId, email, ownerEmails: [PLATFORM_OWNER.email, 'sskevin71@yahoo.com'], ownerNames: [PLATFORM_OWNER.name], sterlingEmails: sterling, consultantEmails: consEmails, selfEmail: wm.loginEmail });
    const scope = await consultantScope(wm);
    const cd = wm.contactDetails || {};
    return { as: { email: pick.email, name: pick.name }, orgId: pick.orgId, scopeIds: scope.orgIds, actor: { wixMemberId: wm._id, name: [cd.firstName, cd.lastName].filter(Boolean).join(' ') || String(wm.loginEmail || '') } };
}
function _consVaOrg(c, orgId) { if (!viewAsOrgIds([String(orgId || '')], c.scopeIds).length) throw new Error('You can only view as an admin of one of your own clients.'); }
/** My Event Center exactly as that client admin gets it, limited to the consultant's own clients. */
export const consultantViewAs = webMethod(Permissions.SiteMember, async (a) => {
    const c = await _consVa(a);
    const orgs = await ALL(wixData.query('Organizations'));
    const theirs = orgs.filter(o => o._id !== ORG && ((o.settings && o.settings.adminList) || []).some(x => String(x.email || '').toLowerCase() === c.as.email)).map(o => o._id);
    const p = c.as.name.split(/\s+/);
    const gate = { me: { firstName: p[0] || c.as.email.split('@')[0], lastName: p.slice(1).join(' ') }, full: false, orgIds: viewAsOrgIds(theirs, c.scopeIds), email: c.as.email };
    let data;
    try { data = await _organizerHome(gate, c.as); }
    catch (e) { data = { me: { name: c.as.name }, limited: true, myOrgs: [], capture: [], groupAdmins: {}, asOf: new Date() }; }
    data.myTrips = []; data.mga = null; // their trips and MGA card can belong to groups that are not her clients
    if (!data.me || !data.me.name) data.me = Object.assign({}, data.me || {}, { name: c.as.name });
    data.viewAs = { name: c.as.name, email: c.as.email, orgId: c.orgId, consultant: true };
    await consultantAudit('Viewed as', c.orgId, 'Opened My Event Center as ' + c.as.name, c.as.name, c.actor);
    return data;
});
export const consultantAsMyGroups = webMethod(Permissions.SiteMember, async (a) => {
    const c = await _consVa(a);
    return (await _myGroups(c.as)).filter(g => viewAsOrgIds([g.id], c.scopeIds).length);
});
export const consultantAsGroupPage = webMethod(Permissions.SiteMember, async (a, orgId, eventId) => { const c = await _consVa(a); _consVaOrg(c, orgId); return _groupPage(orgId, eventId, c.as); });
export const consultantAsTripRooms = webMethod(Permissions.SiteMember, async (a, orgId, eventId) => { const c = await _consVa(a); _consVaOrg(c, orgId); return _tripRooms(orgId, eventId, c.as); });
/* Running a golf trip (Kevin, Dec 31 2026, for Ralph Cox and every trip client): people, hotel or house, golf days, cost, payments
   and a note to Kevin, on one organizer screen; for a player, what he owes and the Pay button. backend/tripDesk.js, tripCore.js.
   A refusal goes back as { say }: the live site hides the words of a thrown error. */
async function _tripAsk(orgId, eventId, as) {
    const me = await _who(as), org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org || org._id === ORG || _gKind(org) !== 'trip') throw new _TripSay('That is not a golf trip.');
    const role = await _gRole(org, me); if (!role) throw new _TripSay('This page is only for people on this trip.');
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev || ev.organizationId !== org._id) throw new _TripSay('Trip not found.');
    const wm = await currentMember.getMember().catch(() => null);
    return { me, org, role, ev, viewAs: !!as || (!me.owner && !!wm && wm._id === PLATFORM_OWNER_ID) };
}
const _tripSaid = async f => { try { return await f(); } catch (e) { if (e instanceof _TripSay || e instanceof _Say) return { say: e.message }; throw e; } };
export const tripDesk = webMethod(Permissions.SiteMember, async (orgId, eventId) => _tripSaid(async () => _deskRead(await _tripAsk(orgId, eventId, null))));
export const ownerAsTripDesk = webMethod(Permissions.SiteMember, async (a, orgId, eventId) => { await _ownerOnly(); return _tripSaid(async () => _deskRead(await _tripAsk(orgId, eventId, _vaIdent(a)))); });
export const consultantAsTripDesk = webMethod(Permissions.SiteMember, async (a, orgId, eventId) => { const c = await _consVa(a); _consVaOrg(c, orgId); return _tripSaid(async () => _deskRead(await _tripAsk(orgId, eventId, c.as))); });
export const tripDo = webMethod(Permissions.SiteMember, async (orgId, eventId, what, x, viewingAs) => _tripSaid(async () => {
    const c = await _tripAsk(orgId, eventId, null); if (viewingAs) c.viewAs = true; // while viewing as somebody, nobody's own payment is touched
    const r = await _deskDo(c, String(what || ''), x);
    if (_DESK_LOG[what]) await auditIfOwner(_DESK_LOG[what], c.org._id, c.ev.title || c.ev._id, viewingAs);
    return r;
}));

/** The owner log, newest first (Kevin only). */
export const ownerAuditList = webMethod(Permissions.SiteMember, async (orgId) => {
    await _ownerOnly();
    let q = wixData.query('OwnerAudit').descending('at').limit(200);
    if (orgId) q = q.eq('orgId', String(orgId));
    const r = await q.find(SA);
    return r.items.map(x => ({ at: x.at, action: x.action, orgId: x.orgId, orgTitle: x.orgTitle, detail: x.detail, viewingAs: x.viewingAs }));
});

/** Let one client's admins see Kevin's owner badge and his log for their group (off by default). */
export const ownerSetShowOwner = webMethod(Permissions.SiteMember, async (orgId, on) => {
    await _ownerOnly();
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Group not found.');
    org.settings = Object.assign({}, org.settings || {}, { showOwner: !!on });
    await wixData.update('Organizations', org, SA);
    await ownerAudit(on ? 'Showed owner badge to client' : 'Hid owner badge from client', org._id, '', '');
    return { ok: true, showOwner: !!on };
});

// ---------- Kevin, Nov 22: "playing to" handicap at any course and tee (trips, events, any member) ----------
// Course Handicap from the player's GHIN index: round(index x slope / 113 + (rating - par)). BBCourses keeps tees as text: "White 6,084 yds · M 69.6/123 | ...".
async function _ptAll(q) { let r = await q.limit(1000).find(SA); const items = r.items.slice(); while (r.hasNext()) { r = await r.next();
        items.push(...r.items); } return items; }

function _ptParseTees(str, par) {
    const P = Number(par) || 72;
    return String(str || '').split('|').map(s => s.trim()).filter(Boolean).map(s => {
        const mm = s.match(/^(.*?)\s+(?:([\d,]+)\s*yds\s*)?·\s*([MW])\s*([\d.]+)\/(\d+)/);
        if (!mm) return null;
        return { tee: mm[1].trim(), yards: mm[2] ? Number(mm[2].replace(/,/g, '')) : null, gender: mm[3], rating: Number(mm[4]), slope: Number(mm[5]), par: P };
    }).filter(t => t && t.slope && !isNaN(t.rating));
}
async function _ptCourse(courseId) {
    const id = String(courseId || '');
    if (!id) return null;
    if (id.startsWith('courses:')) {
        const cid = id.slice(8);
        const c = await wixData.get('Courses', cid, SA).catch(() => null);
        const tees = await _ptAll(wixData.query('Tees').eq('courseId', cid)).catch(() => []);
        return {
            id,
            name: c ? (c.club || c.title || '') : '',
            city: c ? (c.city || '') : '',
            state: c ? (c.state || '') : '',
            tees: tees.filter(t => t.slope && t.rating != null).map(t => ({ tee: t.title || '', yards: t.yards || null, gender: t.gender || 'M', rating: Number(t.rating), slope: Number(t.slope), par: Number(t.par) || 72 }))
        };
    }
    const c = await wixData.get('BBCourses', id, SA).catch(() => null);
    if (!c) return null;
    return { id, name: c.name || c.club || '', city: c.city || '', state: c.state || '', tees: _ptParseTees(c.tees, c.par) };
}
async function _ptIndexFor(memberIds) {
    const ids = [...(memberIds || [])].filter(Boolean);
    if (!ids.length) return null;
    const h = (await wixData.query('Handicaps').hasSome('memberId', ids).descending('asOf').limit(1).find(SA).catch(() => ({ items: [] }))).items[0];
    return h && h.index != null && !isNaN(Number(h.index)) ? { index: Number(h.index), asOf: h.asOf || null } : null;
}

function _ptTable(course, index, teeName) {
    const lc = s => String(s || '').toLowerCase().trim();
    return course.tees.map(t => ({
        tee: t.tee,
        yards: t.yards,
        gender: t.gender,
        rating: t.rating,
        slope: t.slope,
        par: t.par,
        playingTo: index == null ? null : courseHandicap(index, t),
        selected: !!teeName && lc(t.tee) === lc(teeName)
    }));
}
async function _playingTo(ev, me) {
    if (!ev || !ev.courseId) return null;
    const course = await _ptCourse(ev.courseId);
    if (!course) return null;
    const mine = await _ptIndexFor(me.memberIds);
    const idx = mine ? mine.index : null;
    return { course: course.name, courseId: course.id, tee: ev.teeName || '', index: idx, asOf: mine ? mine.asOf : null, tees: _ptTable(course, idx, ev.teeName) };
}
// Any signed-in member: pick a course, see what they play to from every tee.
export const courseHandicapAt = webMethod(Permissions.SiteMember, async (courseId) => {
    const me = await _who();
    const course = await _ptCourse(courseId);
    if (!course) throw new Error('Course not found.');
    const mine = await _ptIndexFor(me.memberIds);
    const idx = mine ? mine.index : null;
    return { course: course.name, courseId: course.id, city: course.city, state: course.state || '', index: idx, asOf: mine ? mine.asOf : null, tees: _ptTable(course, idx, null) };
});
// Every course A-Z for the type-ahead picker (the page filters as you type; not listed = type it in by hand).
export const groupCourseList = webMethod(Permissions.SiteMember, async () => {
    await _who();
    const [a, b] = await Promise.all([_ptAll(wixData.query('BBCourses')).catch(() => []), _ptAll(wixData.query('Courses')).catch(() => [])]);
    const out = b.map(c => ({ id: 'courses:' + c._id, name: c.club || c.title || '', city: c.city || '', state: c.state || '' }))
        .concat(a.map(c => ({ id: c._id, name: c.name || c.club || '', city: c.city || '', state: c.state || '' })));
    const seen = new Set();
    return out.filter(c => c.name).filter(c => { const k = (c.name + '|' + c.city).toLowerCase(); if (seen.has(k)) return false;
            seen.add(k); return true; })
        .sort((x, y) => x.name.localeCompare(y.name));
});

// ---------- Kevin, Nov 23: group admins see what every player plays to at the chosen course and tee ----------
// Admins of the group only (checked here, on the server). Players are the event's sign-ups (Entries) and, for trips,
// the golfers on the traveler list (TripMembers). The index is each player's GHIN Handicap Index on file (Handicaps).
function _ptLc(s) { return String(s || '').toLowerCase().trim(); }
async function _ptPlayers(ev) {
    const [ents, trav] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', ev._id)).catch(() => []), ALL(wixData.query('TripMembers').eq('tripId', ev._id)).catch(() => [])]);
    const people = [];
    const add = (name, ids, email) => {
        const nm = String(name || '').trim();
        if (!nm) return;
        const idl = (ids || []).filter(Boolean);
        const em = _ptLc(email);
        let p = people.find(x => _ptLc(x.name) === _ptLc(nm) || idl.some(i => x.ids.has(i)) || (em && x.email === em));
        if (!p) { p = { name: nm, ids: new Set(), email: '' };
            people.push(p); }
        idl.forEach(i => p.ids.add(i));
        if (em && !p.email) p.email = em;
    };
    ents.filter(e => e.status !== 'cancelled').forEach(e => add(e.playerName || e.guestName || e.suggestedName, [e.memberId, e.suggestedMemberId], ''));
    trav.filter(t => t.golfer !== false).forEach(t => { add(t.name, [], t.email); const p = people.find(x => _ptLc(x.name) === _ptLc(t.name)), own = _hcpNum(t.hhIndex), v = own !== null ? own : _hcpNum(t.hci); if (p && v !== null) p.typed = v; }); // the handicap typed for him on the trip, the one scoring and the printed cards use (Dec 31 2026)
    // Travelers are kept by name and email: find their member row the same way the trip pages do (email first, then the exact name).
    if (people.some(p => !p.ids.size)) {
        const members = await ALL(wixData.query('Members')).catch(() => []);
        for (const p of people) {
            if (p.ids.size) continue;
            members.filter(m => (p.email && _ptLc(m.email) === p.email) || _ptLc(String(m.firstName || '') + ' ' + String(m.lastName || '')) === _ptLc(p.name)).forEach(m => p.ids.add(m._id));
        }
    }
    const ids = [...new Set(people.flatMap(p => [...p.ids]))];
    const latest = new Map();
    for (let i = 0; i < ids.length; i += 100) {
        const rows = await ALL(wixData.query('Handicaps').hasSome('memberId', ids.slice(i, i + 100)).descending('asOf')).catch(() => []);
        for (const h of rows) { if (h.index === null || h.index === undefined || h.index === '' || isNaN(Number(h.index))) continue; if (!latest.has(h.memberId)) latest.set(h.memberId, h); }
    }
    return people.map(p => {
        const hs = [...p.ids].map(i => latest.get(i)).filter(Boolean).sort((a, b) => new Date(b.asOf || 0) - new Date(a.asOf || 0));
        if (p.typed !== undefined) return { name: p.name, index: p.typed, asOf: null, typed: true };
        return { name: p.name, index: hs[0] ? Number(hs[0].index) : null, asOf: hs[0] ? (hs[0].asOf || null) : null };
    }).sort((a, b) => a.name.localeCompare(b.name));
}
export const groupPlayingTo = webMethod(Permissions.SiteMember, async (orgId, eventId, courseId) => {
    const me = await _who();
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Group not found.');
    if ((await _gRole(org, me)) !== 'admin') throw new Error('Only this group’s admins can see every player’s handicap.');
    const ev = (await _gEventsFor(org)).find(e => e._id === String(eventId || ''));
    if (!ev) throw new Error('Event not found.');
    const own = !courseId || String(courseId) === String(ev.courseId || '');
    const useId = String(courseId || ev.courseId || '');
    let course = useId ? await _ptCourse(useId) : null;
    if (!useId && _gKind(org) === 'trip') { // a trip's course is the one of its golf day, and its scorecard is on file
        const by = _roundsByDay(ev), rd = by ? by[_golfDay(by, ev) - 1] : null, c = rd ? _tripCourse(rd.course) : null;
        if (c) course = { id: 'trip', name: rd.course, city: '', state: '', tees: c.tees.map(t => ({ tee: t.title, yards: t.yards, gender: t.gender, rating: t.rating, slope: t.slope, par: t.par })), day: _teesOf(rd.tees).tee || '' };
    }
    if (courseId && !course) throw new Error('Course not found.');
    const tees = course ? course.tees : [];
    const teeName = own ? ((course && course.day) || ev.teeName || '') : '';
    const players = (await _ptPlayers(ev)).map(p => ({ name: p.name, index: p.index, asOf: p.asOf, playingTo: tees.map(t => p.index === null ? null : courseHandicap(p.index, t)) }));
    return {
        course: course ? course.name : '',
        courseId: course ? course.id : '',
        city: course ? course.city : '',
        state: course ? (course.state || '') : '',
        eventCourse: own,
        trip: _gKind(org) === 'trip',
        tee: teeName,
        tees: tees.map(t => ({ tee: t.tee, yards: t.yards, gender: t.gender, rating: t.rating, slope: t.slope, par: t.par, selected: !!teeName && _ptLc(t.tee) === _ptLc(teeName) })),
        players
    };
});

// ---------- Kevin, Nov 23: "Add a golf event" on My Event Center ----------
// A group admin adds a new event to a group he runs (checked here, on the server). The MGA keeps its own event tools on the Board page.
const _GA_STATUS = ['draft', 'planning', 'open', 'closed', 'in progress', 'complete'];
export const groupAddEvent = webMethod(Permissions.SiteMember, async (orgId, patch, viewingAs) => {
    const me = await _who();
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org || org._id === ORG || (await _gRole(org, me)) !== 'admin') throw new Error('Group admins only.');
    const p = patch || {};
    const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
    const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? new Date(v + 'T12:00:00') : null);
    const title = s(p.title, 120);
    if (!title) throw new Error('Give the event a name.');
    const startDate = day(p.startDate),
        endDate = day(p.endDate);
    if (startDate && endDate && endDate < startDate) throw new Error('The end date is before the start date.');
    const own = await ALL(wixData.query('Events').eq('organizationId', org._id));
    const same = (a, b) => (a ? new Date(a).toISOString().slice(0, 10) : '') === (b ? new Date(b).toISOString().slice(0, 10) : '');
    if (own.some(e => _ptLc(e.title) === _ptLc(title) && same(e.startDate, startDate))) throw new Error('This group already has an event with that name and date.');
    const status = _GA_STATUS.includes(String(p.status || '')) ? String(p.status) : 'draft';
    const row = { title, organizationId: org._id, startDate, endDate, courseName: s(p.course, 120), courseId: s(p.courseId, 200), teeName: s(p.tee, 60), location: s(p.location, 160), format: s(p.format, 300), description: s(p.details, 4000), status };
    if (startDate) row.season = startDate.getFullYear();
    if (_gKind(org) === 'trip') { if (!_TRIP_KINDS[p.tripKind]) throw new Error('Pick Guys trip or Couples trip.'); row.gameSettings = { tripKind: p.tripKind }; } // Kevin, Dec 31 2026: it sets the words on the page
    if (p.formatPick) await _fmSet(org, row, p.formatPick, me);
    if (p.mixedFormats === true) row.gameSettings = Object.assign({}, row.gameSettings || {}, { mixedFormats: true }); // Kevin, Jan 1 2027
    if (p.minDrives !== undefined) row.minDrives = normDrives(p.minDrives); // Kevin, Dec 5 2026
    if (p.teamHcp) applyTeamHcpForm(row, teamHcpForm(p.teamHcp)); // HANDICAP ALLOWANCES item 2 (Kevin, Dec 7 2026)
    const ev = await wixData.insert('Events', row, SA);
    await logSetup({ eventId: ev._id, title: ev.title, organizationId: org._id, by: me.name || 'An organizer', where: 'My Event Center', made: true, changes: setupDiff(null, ev) });
    await auditIfOwner('Added event', org._id, ev.title || ev._id, viewingAs);
    return { ok: true, eventId: ev._id };
});

// ---------- The format box (Kevin, Jan 1 2027) ----------
// Type a format and it comes up (backend/golfFormats.js). One the site does not know is looked up on the web, free, and if nothing
// fits the organizer teaches it (backend/formatBook.js). Organizers only, and never for the Sterling MGA, which has its own event form.
async function _fmOrg(orgId) {
    const me = await _who(), org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org || org._id === ORG || (await _gRole(org, me)) !== 'admin') throw new Error('Group admins only.');
    return { me, org };
}
export const groupFormatList = webMethod(Permissions.SiteMember, async (orgId) => { const { org } = await _fmOrg(orgId); return groupFormats(org._id); });
export const groupFormatLookup = webMethod(Permissions.SiteMember, async (orgId, q) => { const { me, org } = await _fmOrg(orgId); return groupLookUp(org._id, String(q || '').slice(0, 80), me.name || 'An organizer'); });
/** Keeps with the event how its format is played and what the site does with the scores. The page's word is never taken for the scoring. */
async function _fmSet(org, ev, pick, me) {
    if (org._id === ORG || ev.organizationId === ORG) return;
    const name = String(ev.format || '').trim(), teach = pick && typeof pick === 'object' && pick.teach && typeof pick.teach === 'object' ? pick.teach : null;
    let f = name ? knownFormat(name, await groupFormats(org._id).catch(() => [])) : null;
    if (name && !f && teach) f = await keepFormat(org._id, Object.assign({}, teach, { n: name }), me.name || 'An organizer', me.owner === true).catch(() => null);
    const gs = Object.assign({}, ev.gameSettings || {}), info = formatInfo(name, f);
    if (info) gs.formatInfo = info; else delete gs.formatInfo;
    ev.gameSettings = gs;
}

// ---------- Copy an event to a new date (Kevin's list E9, Nov 24 2026) ----------
// Additive. A group admin copies one event of a group he runs: name, course, tee, format, details and the set-up choices
// (contests without winners, Make groups rules without the groups). Dates, players, groups, scores, results and money are never copied.
// The copy starts as a draft. The MGA keeps "Copy last year's event" on the Board page; charity events use Set up / edit event.
const _GC_SKIP = /(^_|date|deadline|opens|season|status|result|publish|sent|pdf|approved|locked|paid|winner|score)/i;
const _gcKeep = (k, v) => !_GC_SKIP.test(k) && !/(At|By)$/.test(k) && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean');
export const groupCopyEvent = webMethod(Permissions.SiteMember, async (orgId, eventId, newDate, viewingAs) => {
    const c = await _contestCtx(orgId, eventId);
    if (c.role !== 'admin') throw new Error('Group admins only.');
    if (c.org._id === ORG || c.ev.organizationId === ORG) throw new Error('Sterling MGA events are copied on the Board page, under Events.');
    if (c.ev.organizationId !== c.org._id) throw new Error('Only this group\'s own events can be copied here.');
    if (c.charity) throw new Error('Charity events are set up with Set up / edit event.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(newDate || ''))) throw new Error('Pick the new date.');
    const src = await wixData.get('Events', c.ev._id, SA);
    if (!src) throw new Error('Event not found.');
    const startDate = new Date(newDate + 'T12:00:00');
    if (isNaN(startDate.getTime())) throw new Error('Pick the new date.');
    const iso = d => (d ? new Date(d).toISOString().slice(0, 10) : '');
    const own = await ALL(wixData.query('Events').eq('organizationId', c.org._id));
    if (own.some(e => _ptLc(e.title) === _ptLc(src.title) && iso(e.startDate) === iso(startDate))) throw new Error('This group already has an event with that name and date.');
    const row = {};
    Object.keys(src).forEach(k => { if (_gcKeep(k, src[k])) row[k] = src[k]; });
    row.title = src.title;
    row.organizationId = c.org._id;
    row.status = 'draft';
    row.startDate = startDate;
    row.season = startDate.getFullYear();
    if (src.startDate && src.endDate) { const span = Math.round((new Date(src.endDate).getTime() - new Date(src.startDate).getTime()) / 864e5); if (span > 0 && span < 60) row.endDate = new Date(startDate.getTime() + span * 864e5); }
    // Dec 31 2026: the event's own numbers and rules come along too (they were dropped, so a copied event lost its set-up)
    for (const k of ['minDrives', 'details']) if (src[k] && typeof src[k] === 'object') row[k] = JSON.parse(JSON.stringify(src[k]));
    const g = src.gameSettings || {},
        gs = {};
    Object.keys(g).forEach(k => { if (_gcKeep(k, g[k])) gs[k] = g[k]; });
    for (const k of ['rounds', 'teamPayouts', 'payouts', 'games', 'skins', 'points', 'formatInfo']) if (g[k] && typeof g[k] === 'object') gs[k] = JSON.parse(JSON.stringify(g[k]));
    const contests = _contestClean(g.contests).map(x => Object.assign({}, x, { winner: '' }));
    if (contests.length) gs.contests = contests;
    if (g.pairings) { const p = g.pairings; gs.pairings = { rules: p.rules || {}, couples: p.couples || [], always: p.always || [], never: p.never || [], b2b: p.b2b || [], ladies: p.ladies || [], days: {} }; }
    if (Object.keys(gs).length) row.gameSettings = gs;
    const ev = await wixData.insert('Events', row, SA);
    await logSetup({ eventId: ev._id, title: ev.title, organizationId: c.org._id, by: ((await _who()) || {}).name || 'An organizer', where: 'Copied from ' + (src.title || 'an event'), made: true, changes: setupDiff(null, ev) });
    await auditIfOwner('Copied event', c.org._id, (ev.title || ev._id) + ' to ' + newDate, viewingAs);
    return { ok: true, eventId: ev._id };
});

// ---------- Contests on events that are not charity events (Ryder Cup, Willett, trips, other groups) — Kevin, Nov 23 2026 ----------
// Additive. Charity events keep their contests in gameSettings.charity (Set up / edit event). These live in gameSettings.contests on the event's own row.
const _CONTEST_TYPES = ['Closest to the pin', 'Long drive', 'Straightest drive', 'Hole-in-one', 'Putting contest'];
const _CONTEST_MAX = 30;

function _contestClean(list) {
    const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
    const hole = v => { const n = Math.round(Number(v)); return (v === '' || v == null || isNaN(n) || n < 1 || n > 18) ? null : n; };
    return (Array.isArray(list) ? list : []).slice(0, _CONTEST_MAX)
        .map(x => { const k = x || {}; return { type: s(k.type, 60), hole: hole(k.hole), sponsor: s(k.sponsor, 160), winner: s(k.winner, 120) }; })
        .filter(k => _CONTEST_TYPES.includes(k.type));
}
async function _contestCtx(orgId, eventId) {
    const me = await _who();
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Group not found.');
    const role = await _gRole(org, me);
    if (!role) throw new Error('This group page is for its players and admins.');
    const id = String(eventId || '');
    const ev = id ? (await _gEventsFor(org)).find(e => e._id === id) : null;
    if (!ev) throw new Error('Event not found.');
    const evOrg = ev.organizationId === org._id ? org : await wixData.get('Organizations', String(ev.organizationId || ''), SA).catch(() => null);
    return { org, role, ev, charity: _gIsCharity(org) || _gIsCharity(evOrg) };
}
/** Contests for one event of a group: everyone in the group reads; canEdit is true for the group's admins. */
export const groupContests = webMethod(Permissions.SiteMember, async (orgId, eventId) => {
    const c = await _contestCtx(orgId, eventId);
    return { canEdit: c.role === 'admin' && !c.charity, charity: c.charity, types: _CONTEST_TYPES, contests: c.charity ? [] : _contestClean((c.ev.gameSettings || {}).contests) };
});
/** Group admins save the whole list (contest, hole, sponsor, winner). Touches only gameSettings.contests on the event's row. */
export const groupSaveContests = webMethod(Permissions.SiteMember, async (orgId, eventId, list, viewingAs) => {
    const c = await _contestCtx(orgId, eventId);
    if (c.role !== 'admin') throw new Error('Group admins only.');
    if (c.charity) throw new Error('Charity events set their contests in Set up / edit event.');
    const ev = await wixData.get('Events', c.ev._id, SA);
    if (!ev) throw new Error('Event not found.');
    const was = { gameSettings: { contests: _contestClean((ev.gameSettings || {}).contests) } }, gs = ev.gameSettings || {}, me = await _who();
    gs.contests = _contestClean(list);
    ev.gameSettings = gs;
    await wixData.update('Events', ev, SA);
    await logSetup({ eventId: ev._id, title: ev.title, organizationId: c.org._id, by: me.name || 'An organizer', where: 'Contests', changes: setupDiff(was, { gameSettings: { contests: gs.contests } }) });
    await auditIfOwner('Edited contests', c.org._id, ev.title || ev._id, viewingAs);
    return { ok: true, contests: gs.contests };
});

// ---------- Mix-it-up pairings ("Make groups") for a golf day or event — Kevin, Nov 23 2026 ----------
// Additive. Lives in gameSettings.pairings on the event's own row. Group admins make, change and lock the groups (checked here,
// on the server); players get a day's tee sheet only once that day is locked. The page works out the draw; this checks and stores it.
const _MG_MAX_DAYS = 14,
    _MG_MAX_GROUPS = 60,
    _MG_MAX_PAIRS = 80;

function _mgDates(ev) {
    const a = ev.startDate && !isNaN(new Date(ev.startDate).getTime()) ? new Date(ev.startDate) : null;
    if (!a) return [null];
    const b = ev.endDate && !isNaN(new Date(ev.endDate).getTime()) && new Date(ev.endDate) >= a ? new Date(ev.endDate) : a;
    const out = [];
    for (let t = a.getTime(); t <= b.getTime() + 1000 && out.length < _MG_MAX_DAYS; t += 864e5) out.push(new Date(t).toISOString());
    return out;
}

function _mgDays(ev) { return _mgDates(ev).map((d, i) => 'd' + (i + 1)); } // day keys d1, d2, ...; the page shows each day's date the way it shows every other date
function _mgNames(p) {
    const out = [];
    const x = p || {};
    ['couples', 'always', 'never', 'b2b'].forEach(k => (Array.isArray(x[k]) ? x[k] : []).forEach(pr => { if (Array.isArray(pr)) out.push(pr[0], pr[1]); }));
    (Array.isArray(x.ladies) ? x.ladies : []).forEach(n => out.push(n));
    Object.keys(x.days || {}).forEach(k => { const d = x.days[k] || {};
        (Array.isArray(d.groups) ? d.groups : []).forEach(g => ((g || {}).players || []).forEach(n => out.push(n)));
        (Array.isArray(d.out) ? d.out : []).forEach(n => out.push(n)); });
    return out.map(n => String(n == null ? '' : n).trim()).filter(Boolean);
}

function _mgClean(raw, names, days, old) {
    const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
    const known = new Map(names.map(n => [_ptLc(n), n]));
    const nm = v => known.get(_ptLc(v)) || '';
    const r = raw || {},
        o = old || {},
        rr = r.rules || {};
    const uniq = l => [...new Set((Array.isArray(l) ? l : []).map(nm).filter(Boolean))];
    const pairs = l => {
        const seen = new Set();
        return (Array.isArray(l) ? l : []).slice(0, _MG_MAX_PAIRS).map(p => (Array.isArray(p) ? [nm(p[0]), nm(p[1])] : ['', '']))
            .filter(p => p[0] && p[1] && p[0] !== p[1])
            .filter(p => { const k = [p[0], p[1]].sort().join('\u0001'); if (seen.has(k)) return false;
                seen.add(k); return true; });
    };
    const out = { rules: { mix: !!rr.mix, couples: !!rr.couples, ladies: !!rr.ladies, avoid: rr.avoid !== false }, couples: pairs(r.couples), always: pairs(r.always), never: pairs(r.never), b2b: pairs(r.b2b), ladies: uniq(r.ladies), days: {} };
    for (const key of days) {
        const d = (r.days || {})[key],
            was = (o.days || {})[key];
        if (was && was.locked && (!d || d.locked)) { out.days[key] = was; continue; } // a locked day is never changed; unlock it first
        if (!d) continue;
        const used = new Set();
        const groups = (Array.isArray(d.groups) ? d.groups : []).slice(0, _MG_MAX_GROUPS).map(g => {
            const players = uniq((g || {}).players).filter(n => !used.has(n)).slice(0, 6);
            players.forEach(n => used.add(n));
            const sc = nm((g || {}).scorer);
            return { time: s((g || {}).time, 20), scorer: players.includes(sc) ? sc : '', players };
        }).filter(g => g.players.length);
        const sit = uniq(d.out).filter(n => !used.has(n));
        if (!groups.length && !sit.length) continue;
        out.days[key] = { locked: !!d.locked && groups.length > 0, groups, out: sit };
    }
    return out;
}
/** Names that are no longer in the event leave the rule lists and every day that is not a kept locked day (Nov 24 2026).
 * A day that was locked and stays locked is never changed (Kevin's rule). Nothing is pruned when the roster comes back empty. */
function _mgPrune(pr, roster, old) {
    const have = new Set((roster || []).map(n => _ptLc(n)).filter(Boolean));
    if (!pr || !have.size) return pr;
    const keep = n => have.has(_ptLc(n));
    ['couples', 'always', 'never', 'b2b'].forEach(k => { if (Array.isArray(pr[k])) pr[k] = pr[k].filter(p => Array.isArray(p) && keep(p[0]) && keep(p[1])); });
    if (Array.isArray(pr.ladies)) pr.ladies = pr.ladies.filter(keep);
    const was = (old || {}).days || {};
    Object.keys(pr.days || {}).forEach(k => {
        const d = pr.days[k] || {};
        if (was[k] && was[k] === d) return; // locked before and still locked: left as it is
        const groups = (Array.isArray(d.groups) ? d.groups : []).map(g => { const players = ((g || {}).players || []).filter(keep); const sc = (g || {}).scorer || ''; return { time: (g || {}).time || '', scorer: players.includes(sc) ? sc : '', players }; }).filter(g => g.players.length);
        const out = (Array.isArray(d.out) ? d.out : []).filter(keep);
        if (!groups.length && !out.length) { delete pr.days[k]; return; }
        pr.days[k] = { locked: !!d.locked && groups.length > 0, groups, out };
    });
    return pr;
}
async function _mgPeople(ev) {
    const [pl, course, trav] = await Promise.all([_ptPlayers(ev), ev.courseId ? _ptCourse(ev.courseId).catch(() => null) : null, ALL(wixData.query('TripMembers').eq('tripId', ev._id)).catch(() => [])]);
    const tees = course ? course.tees : [];
    const same = t => _ptLc(t.tee) === _ptLc(ev.teeName);
    const t0 = ev.teeName ? (tees.find(t => same(t) && t.gender !== 'W') || tees.find(same) || null) : null;
    const w = tees.filter(t => t.gender === 'W');
    const tw = w.length === 1 ? w[0] : null; // only when the course has exactly one women's tee on file
    const house = new Map(trav.map(t => [_ptLc(t.name), String(t.house || '')]));
    return {
        tee: t0 ? t0.tee : String(ev.teeName || ''),
        ladiesTee: tw ? tw.tee : '',
        people: pl.map(p => ({ name: p.name, hcp: t0 && p.index !== null ? courseHandicap(p.index, t0) : null, ladiesHcp: tw && p.index !== null ? courseHandicap(p.index, tw) : null, house: house.get(_ptLc(p.name)) || '' }))
    };
}
/** Groups for one event of a group. Admins get everything; players get only the locked days (their tee sheet). */
export const groupPairings = webMethod(Permissions.SiteMember, async (orgId, eventId) => {
    const c = await _contestCtx(orgId, eventId);
    const days = _mgDays(c.ev);
    if (c.charity) return { canEdit: false, charity: true, days, sets: {}, people: [], ladies: [] };
    const info = await _mgPeople(c.ev);
    const stored = (c.ev.gameSettings || {}).pairings || {};
    const live = new Set(info.people.map(p => p.name));
    const names = [...new Set(info.people.map(p => p.name).concat(_mgNames(stored)))];
    const pr = _mgClean(stored, names, days, null);
    const people = info.people.concat(names.filter(n => !live.has(n)).map(n => ({ name: n, hcp: null, ladiesHcp: null, house: '', gone: true })));
    const base = { trip: _gKind(c.org) === 'trip', tripKind: _tripKind(c.ev), days, dates: _mgDates(c.ev), tee: info.tee, ladiesTee: info.ladiesTee };
    if (c.role !== 'admin') {
        const sets = {},
            seen = new Set();
        for (const k of days) { const d = pr.days[k]; if (d && d.locked) { sets[k] = { locked: true, groups: d.groups, out: [] };
                d.groups.forEach(g => g.players.forEach(n => seen.add(n))); } }
        return Object.assign(base, { canEdit: false, sets, ladies: pr.ladies.filter(n => seen.has(n)), people: people.filter(p => seen.has(p.name)) });
    }
    return Object.assign(base, { canEdit: true, rules: pr.rules, couples: pr.couples, always: pr.always, never: pr.never, b2b: pr.b2b, ladies: pr.ladies, sets: pr.days, people });
});
/** Group admins save the rules and the groups. Touches only gameSettings.pairings on the event's row. A locked day stays as it is until it is unlocked. */
export const groupSavePairings = webMethod(Permissions.SiteMember, async (orgId, eventId, payload, viewingAs) => {
    const c = await _contestCtx(orgId, eventId);
    if (c.role !== 'admin') throw new Error('Group admins only.');
    if (c.charity) throw new Error('Make groups is not on charity events.');
    const ev = await wixData.get('Events', c.ev._id, SA);
    if (!ev) throw new Error('Event not found.');
    const gs = ev.gameSettings || {};
    const old = gs.pairings || {};
    const roster = (await _ptPlayers(ev)).map(p => p.name);
    const names = [...new Set(roster.concat(_mgNames(old)))];
    gs.pairings = _mgPrune(_mgClean(payload, names, _mgDays(ev), old), roster, old);
    ev.gameSettings = gs;
    await wixData.update('Events', ev, SA);
    await auditIfOwner('Edited groups', c.org._id, ev.title || ev._id, viewingAs);
    return { ok: true };
});

// ---------- Guests without a handicap on group events (Kevin, Nov 23 2026) ----------
// Additive. A group admin adds a guest who has no GHIN number to one event of his group (checked here, on the server).
// The guest is an Entries row with no member behind it (isGuest + guestName), the same shape the Board's "Add guest" writes,
// so a guest never reaches the MGA handicap, money list or points tables. The admin types the handicap the guest plays to
// (a whole number, 0 to 36, the Board's own rule) or leaves it blank: blank = the guest plays gross (scratch).
// Sterling MGA events keep their own guest tools on the Board page (Field). Nothing else in Entries is touched.
const _GG_MAX = 40;

function _ggName(v) { return String(v === null || v === undefined ? '' : v).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }

function _ggHcp(v) {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > 36) throw new Error('Type a handicap from 0 to 36, or leave it blank for a guest who plays gross.');
    return n;
}

function _ggRow(e) {
    const none = !!e.guestNoHandicap || e.tournamentHandicap === null || e.tournamentHandicap === undefined || e.tournamentHandicap === '' || isNaN(Number(e.tournamentHandicap));
    return { id: e._id, name: String(e.guestName || e.playerName || ''), hcp: none ? null : Number(e.tournamentHandicap), gross: none };
}
async function _ggCtx(orgId, eventId) {
    const c = await _contestCtx(orgId, eventId);
    return { org: c.org, role: c.role, ev: c.ev, charity: c.charity, mga: String(c.ev.organizationId || '') === String(ORG) };
}
async function _ggList(ev) {
    const rows = await ALL(wixData.query('Entries').eq('eventId', ev._id)).catch(() => []);
    return rows.filter(e => e.status !== 'cancelled' && e.isGuest && !e.memberId && (e.guestName || e.playerName));
}

function _ggGuard(c) {
    if (c.role !== 'admin') throw new Error('Group admins only.');
    if (c.charity) throw new Error('Guests are not added here on charity events.');
    if (c.mga) throw new Error('Sterling MGA events add guests on the Board page, under Field.');
}
async function _ggEntry(c, entryId) {
    const e = await wixData.get('Entries', String(entryId || ''), SA).catch(() => null);
    if (!e || String(e.eventId) !== String(c.ev._id) || !e.isGuest || e.memberId || e.status === 'cancelled') throw new Error('Guest not found on this event.');
    return e;
}

function _ggSet(e, h) {
    e.tournamentHandicap = h === null ? 0 : h;
    e.guestNoHandicap = h === null;
    e.handicapSource = h === null ? 'guest with no handicap: plays gross' : 'typed by the group admin';
    e.handicapLocked = true;
    e.handicapLockedAt = new Date();
    return e;
}
/** Guests of one event of a group. Everyone in the group can see who is a guest (the tee sheet marks them); only admins get the row ids. */
export const groupGuests = webMethod(Permissions.SiteMember, async (orgId, eventId) => {
    const c = await _ggCtx(orgId, eventId);
    if (c.charity) return { canEdit: false, off: true, max: _GG_MAX, guests: [] };
    const canEdit = c.role === 'admin' && !c.mga;
    const guests = (await _ggList(c.ev)).map(e => (canEdit ? { ..._ggRow(e), ..._ggContact(e) } : _ggRow(e))).sort((a, b) => a.name.localeCompare(b.name)); // Nov 27 2026: admins also get the guest's email and phone
    return { canEdit, off: c.mga, max: _GG_MAX, guests: canEdit ? guests : guests.map(g => ({ name: g.name, hcp: g.hcp, gross: g.gross })) };
});
/** A group admin adds a guest with no GHIN number. hcp: a whole number 0 to 36, or blank = plays gross. Adds one Entries row. */
export const groupAddGuest = webMethod(Permissions.SiteMember, async (orgId, eventId, name, hcp, viewingAs) => {
    const c = await _ggCtx(orgId, eventId);
    _ggGuard(c);
    const nm = _ggName(name);
    if (nm.length < 2) throw new Error('Type the guest’s name.');
    const h = _ggHcp(hcp);
    if ((await _ggList(c.ev)).length >= _GG_MAX) throw new Error('This event already has ' + _GG_MAX + ' guests.');
    if ((await _ptPlayers(c.ev)).some(p => _ptLc(p.name) === _ptLc(nm))) throw new Error(nm + ' is already on this event.');
    const row = _ggSet({
        organizationId: c.ev.organizationId || c.org._id,
        eventId: c.ev._id,
        memberId: null,
        playerName: null,
        guestName: nm,
        isGuest: true,
        teamId: null,
        signedUpAt: new Date(),
        status: 'entered',
        feeOwed: c.ev.entryFee || 0,
        feeCharged: false,
        addedByGroupAdmin: true,
    }, h);
    const saved = await wixData.insert('Entries', row, SA);
    await auditIfOwner('Added guest', c.org._id, nm + ' · ' + (c.ev.title || c.ev._id), viewingAs);
    return { ok: true, guest: _ggRow(saved) };
});
/** A group admin changes the handicap a guest plays to (blank = plays gross). Guest rows of this event only. */
export const groupSetGuestHcp = webMethod(Permissions.SiteMember, async (orgId, eventId, entryId, hcp, viewingAs) => {
    const c = await _ggCtx(orgId, eventId);
    _ggGuard(c);
    const e = await _ggEntry(c, entryId);
    const saved = await wixData.update('Entries', _ggSet(e, _ggHcp(hcp)), SA);
    await auditIfOwner('Changed guest handicap', c.org._id, _ggRow(saved).name + ' · ' + (c.ev.title || c.ev._id), viewingAs);
    return { ok: true, guest: _ggRow(saved) };
});
/** A group admin takes a guest off the event. Like the Board's own remove, the row is kept and marked cancelled. Guest rows of this event only. */
export const groupRemoveGuest = webMethod(Permissions.SiteMember, async (orgId, eventId, entryId, viewingAs) => {
    const c = await _ggCtx(orgId, eventId);
    _ggGuard(c);
    const e = await _ggEntry(c, entryId);
    e.status = 'cancelled';
    await wixData.update('Entries', e, SA);
    await auditIfOwner('Removed guest', c.org._id, String(e.guestName || '') + ' · ' + (c.ev.title || c.ev._id), viewingAs);
    // Kevin, Nov 24 2026: a removed guest also leaves the saved Make groups (the rule lists and every day that is not locked). A locked day is never changed; lockedDays tells the page which days still list him.
    let lockedDays = [];
    try { lockedDays = await _mgDropName(c.ev._id, String(e.guestName || e.playerName || '')); } catch (err) { /* the guest is removed; the groups can still be redone on Make groups */ }
    return { ok: true, lockedDays };
});

/** Takes one name out of an event's saved Make groups (gameSettings.pairings only). Does nothing while someone by that name is still in the event. Locked days are left alone and returned. */
async function _mgDropName(eventId, name) {
    const key = _ptLc(name);
    if (!key) return [];
    const ev = await wixData.get('Events', eventId, SA);
    const pr = ev ? (ev.gameSettings || {}).pairings : null;
    if (!pr) return [];
    if ((await _ptPlayers(ev)).some(p => _ptLc(p.name) === key)) return [];
    const keep = n => _ptLc(n) !== key;
    const pairs = l => (Array.isArray(l) ? l : []).filter(p => Array.isArray(p) && keep(p[0]) && keep(p[1]));
    const before = JSON.stringify(pr);
    ['couples', 'always', 'never', 'b2b'].forEach(k => { if (Array.isArray(pr[k])) pr[k] = pairs(pr[k]); });
    if (Array.isArray(pr.ladies)) pr.ladies = pr.ladies.filter(keep);
    const locked = [];
    Object.keys(pr.days || {}).forEach(k => {
        const d = pr.days[k] || {};
        const inDay = (Array.isArray(d.groups) ? d.groups : []).some(g => ((g || {}).players || []).some(n => !keep(n))) || (Array.isArray(d.out) ? d.out : []).some(n => !keep(n));
        if (!inDay) return;
        if (d.locked) { locked.push(k); return; }
        d.groups = (Array.isArray(d.groups) ? d.groups : []).map(g => { const players = ((g || {}).players || []).filter(keep); return { time: (g || {}).time || '', scorer: keep((g || {}).scorer) ? ((g || {}).scorer || '') : '', players }; }).filter(g => g.players.length);
        d.out = (Array.isArray(d.out) ? d.out : []).filter(keep);
        if (!d.groups.length && !d.out.length) delete pr.days[k];
    });
    if (JSON.stringify(pr) !== before) { ev.gameSettings.pairings = pr; await wixData.update('Events', ev, SA); }
    return locked;
}

// ---------- Contests card on the MGA members page (build list C7e) ----------
// Additive, read only. A signed-in member reads the contests of one Sterling MGA event: the same gameSettings.contests
// list the group admins keep on My Event Center (groupSaveContests). Tentative (draft) events and other organizations return none.
export const memberEventContests = webMethod(Permissions.SiteMember, async (eventId) => {
    const me = await _who();
    if (!me.owner && !(me.memberIds && me.memberIds.size)) throw new Error('This page is for Sterling MGA members.');
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev || ev.organizationId !== ORG || String(ev.status || '') === 'draft') return { contests: [] };
    return { contests: _contestClean((ev.gameSettings || {}).contests) };
});

/** Winnings sign-out sheet for the Board's results screens (Kevin's build list, C7e). Any board officer.
 * Read only: the same answer the members' sign-out sheet uses (mga.web.js winningsSheet). */
export const boardWinningsSheet = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin();
    return winningsSheet(String(eventId || ''), ORG);
});

// ---- Guest contact details (Kevin, Nov 27 2026): a group admin can keep an email and a mobile number for a guest. ----
// Kept on the guest's own Entries row (guestEmail, guestPhone). Only the group's admins get them back (groupGuests). Nothing is sent to anyone.
function _ggEmail(v) {
  const s = String(v === null || v === undefined ? '' : v).trim().slice(0, 120);
  if (!s) return '';
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(s)) throw new Error('That email address does not look right. Check it, or leave it blank.');
  return s.toLowerCase();
}
function _ggPhone(v) {
  const s = String(v === null || v === undefined ? '' : v).trim().slice(0, 40);
  if (!s) return '';
  let d = s.replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  if (d.length < 10 || d.length > 15) throw new Error('Type the phone number with its area code (10 digits), or leave it blank.');
  return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : '+' + d;
}
function _ggContact(e) { return { email: String(e.guestEmail || ''), phone: String(e.guestPhone || '') }; }
/** A group admin saves a guest's email and mobile number (either may be blank). Guest rows of this event only. */
export const groupSetGuestContact = webMethod(Permissions.SiteMember, async (orgId, eventId, entryId, contact, viewingAs) => {
  const c = await _ggCtx(orgId, eventId);
  _ggGuard(c);
  const e = await _ggEntry(c, entryId);
  const k = contact && typeof contact === 'object' ? contact : {};
  e.guestEmail = _ggEmail(k.email);
  e.guestPhone = _ggPhone(k.phone);
  const saved = await wixData.update('Entries', e, SA);
  await auditIfOwner('Changed guest contact details', c.org._id, _ggRow(saved).name + ' · ' + (c.ev.title || c.ev._id), viewingAs);
  return { ok: true, guest: { ..._ggRow(saved), ..._ggContact(saved) } };
});

// ---- B120 piece 2 (Dec 8 2026): roster import preview on My Event Center. READ ONLY: nothing is added, changed or removed. ----
// A group admin chooses or pastes a list (an .xlsx is turned into text in the browser first); this answers what the file holds
// (columns found / guessed / missing, bad rows with why, Did you mean) and what an add or a replace WOULD do against the people
// already on the event. Same guard as the Guests card: the group's admins, not charity events, not Sterling MGA (Board → Field).
async function _riLoad(c) {
  const entries = await ALL(wixData.query('Entries').eq('eventId', c.ev._id)).catch(() => []);
  const evIds = (await _gEventsFor(c.org)).map(e => e._id);
  const groupEnts = evIds.length ? await ALL(wixData.query('Entries').hasSome('eventId', evIds)).catch(() => []) : [];
  const ids = [...new Set(entries.concat(groupEnts).filter(e => e.status !== 'cancelled' && e.memberId).map(e => String(e.memberId)))];
  let members = [];
  for (let i = 0; i < ids.length; i += 100) members = members.concat(await ALL(wixData.query('Members').hasSome('_id', ids.slice(i, i + 100))).catch(() => []));
  const groupMembers = members.filter(m => m.lastName).map(m => ({ _id: String(m._id), firstName: String(m.firstName || ''), lastName: String(m.lastName || ''), email: String(m.email || '') }));
  return { entries, people: _riPeople(entries, members), groupMembers };
}
export const groupImportPreview = webMethod(Permissions.SiteMember, async (orgId, eventId, text, mode) => {
  const c = await _ggCtx(orgId, eventId);
  _ggGuard(c);
  const L = await _riLoad(c);
  return _riPreview(text, L.people, mode, L.groupMembers);
});
/** B120 piece 3 (Dec 8 2026): applies a list the admin has just checked. expect = the counts the preview showed; if the event or
 * the list changed since, nothing is written and the admin is asked to check again. Writes: new Entries rows (a member of the
 * group as his own entry, everyone else as a guest entry), new email / phone / handicap on GUEST rows only, and on Replace the
 * guests who are not on the list are taken off (status cancelled, as the Guests card's Remove). Members' own rows are never changed. */
export const groupImportApply = webMethod(Permissions.SiteMember, async (orgId, eventId, text, mode, expect, viewingAs) => {
  const c = await _ggCtx(orgId, eventId);
  _ggGuard(c);
  const L = await _riLoad(c);
  const pv = _riPreview(text, L.people, mode, L.groupMembers);
  if (!pv.ok) throw new Error(pv.why || 'That list could not be read.');
  const want = expect && typeof expect === 'object' ? expect : {};
  const same = ['now', 'add', 'change', 'off'].every(k => Number(want[k]) === Number(pv.counts[k]));
  if (!same) throw new Error('The players on this event changed since you checked the list. Check the list again, then apply it.');
  const act = _riActions(_riParse(text).rows, L.people, pv.mode, L.groupMembers);
  if (act.tooMany) throw new Error('That is more people than can be added at once (' + _riMax + ').');
  const byId = new Map(L.entries.map(e => [String(e._id), e]));
  const now = new Date(), who = 'list import';
  const rows = act.insert.map(i => {
    const base = { organizationId: c.ev.organizationId || c.org._id, eventId: c.ev._id, teamId: null, signedUpAt: now, status: 'entered', feeOwed: c.ev.entryFee || 0, feeCharged: false, addedByGroupAdmin: true, importedBy: who, importTeam: String(i.team || '').slice(0, 40) };
    if (i.kind === 'member') return Object.assign(base, { memberId: i.memberId, playerName: i.name, isGuest: false });
    return _ggSet(Object.assign(base, { memberId: null, playerName: null, guestName: _ggName(i.name), isGuest: true, guestEmail: i.email ? _ggEmail(i.email) : '', guestPhone: i.phone || '' }), i.hcp);
  });
  for (let k = 0; k < rows.length; k += 50) await wixData.bulkInsert('Entries', rows.slice(k, k + 50), SA);
  let upd = 0, off = 0;
  for (const u of act.update) {
    const e = byId.get(String(u.id)); if (!e || !e.isGuest || e.memberId) continue;
    if (u.set.email !== undefined) e.guestEmail = _ggEmail(u.set.email);
    if (u.set.phone !== undefined) e.guestPhone = u.set.phone;
    if (u.set.hcp !== undefined) _ggSet(e, u.set.hcp);
    await wixData.update('Entries', e, SA); upd++;
  }
  const dropped = [];
  for (const x of act.cancel) {
    const e = byId.get(String(x.id)); if (!e || !e.isGuest || e.memberId) continue;
    e.status = 'cancelled'; await wixData.update('Entries', e, SA); off++; dropped.push(String(e.guestName || e.playerName || ''));
  }
  for (const n of dropped) { try { await _mgDropName(c.ev._id, n); } catch (err) { /* the guest is off the event; Make groups can be redone */ } }
  await auditIfOwner('Imported a player list', c.org._id, (c.ev.title || c.ev._id) + ' · ' + act.counts.members + ' members, ' + act.counts.guests + ' guests added, ' + upd + ' updated, ' + off + ' taken off', viewingAs);
  return { ok: true, added: rows.length, members: act.counts.members, guests: act.counts.guests, updated: upd, removed: off, memberChanges: act.memberChanges, memberOff: act.memberOff, noHcp: act.noHcp };
});


/* ===================================================================================================
   Skins + MGA Hole-in-One Club ledger, board side (Kevin, Nov 28 2026). Board officers only; the pro shop has no access
   to the pots, the ledger or the payouts. 100% of the money goes to the members who signed up and won; nothing is held back.
   Payment collection: not connected yet. Nothing here moves money; it records what is owed, collected and paid out.
   =================================================================================================== */
const _CMB_DEF = { skinsPerDay: 20, h1Fee: 3, h1On: true };
const _CMB_STATUSES = ['open', 'collected', 'paid_out', 'void'];
async function _cmbBoard(fn) {
  const m = await admin(fn);
  if (/pro\s*shop|director of golf|golf pro|head pro|assistant pro/i.test(String(m.boardTitle || ''))) throw new Error('The pro shop has no access to the skins and Hole-in-One Club money.');
  return m;
}
/** The season the prices box sets: this year's, and next year's from December. */
function _h1PriceSeason() { const d = new Date(); return String(d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)); }
async function _cmbSettings() {
  const r = await wixData.query('ClubMoneySettings').eq('organizationId', ORG).limit(1).find(SA).catch(() => ({ items: [] }));
  const row = r.items[0] || null;
  const s = Object.assign({}, _CMB_DEF);
  if (row) { if (row.skinsPerDay != null) s.skinsPerDay = Number(row.skinsPerDay) || 0; if (row.h1Fee != null) s.h1Fee = Number(row.h1Fee) || 0; if (row.h1On === false) s.h1On = false; if (row.seasonStart) s.seasonStart = row.seasonStart; }
  s.rule = hioRule(ORG, row); // P4 item 15: start date, MGA tournaments only, fee by season
  return { s, row };
}
function _cmbEligible(e, s) {
  if (s && s.rule) return hioEligible(e, s.rule);
  if (e.h1Eligible === false) return false;
  if (e.h1Eligible === true) return true;
  const d = e.details || {};
  return !(d.horseRace || /horse\s*race/i.test(String(e.format || '') + ' ' + String(e.title || '')));
}
async function _cmbRows(f) {
  f = f || {};
  let q = wixData.query('ClubCharges').eq('organizationId', f.test ? 'test-cm' : ORG);
  if (f.eventId) q = q.eq('eventId', f.eventId);
  if (f.type) q = f.type === 'h1' ? q.hasSome('type', ['h1_event_fee', 'h1_back_pay']) : q.eq('type', f.type);
  if (f.status) q = q.eq('status', f.status);
  if (f.season) q = q.eq('season', String(f.season));
  let rows = await ALL(q.descending('_createdDate'));
  if (f.q) { const n = String(f.q).toLowerCase(); rows = rows.filter(r => String(r.playerName || '').toLowerCase().includes(n)); }
  return rows;
}

export const boardClubMoney = webMethod(Permissions.SiteMember, async (f = {}) => {
  await _cmbBoard('boardClubMoney');
  const { s } = await _cmbSettings();
  const rows = await _cmbRows(f);
  const byEvent = {};
  for (const r of rows) {
    if (r.status === 'void') continue;
    const t = byEvent[r.eventId] || (byEvent[r.eventId] = { eventId: r.eventId, eventTitle: r.eventTitle, skins: 0, h1: 0, other: 0, open: 0, collected: 0, paidOut: 0, total: 0, players: {} });
    const a = Number(r.amount) || 0;
    if (r.type === 'skins') t.skins += a; else if (/^h1_/.test(r.type)) t.h1 += a; else t.other += a;
    if (r.status === 'open') t.open += a; else if (r.status === 'collected') t.collected += a; else if (r.status === 'paid_out') t.paidOut += a;
    t.total += a; t.players[r.memberId] = 1;
  }
  const all = await ALL(wixData.query('ClubCharges').eq('organizationId', f.test ? 'test-cm' : ORG).ne('status', 'void'));
  const h1 = all.filter(r => /^h1_/.test(r.type) && (r.status === 'open' || r.status === 'collected') && (Number(r.season) >= 9000) === (Number(f.season) >= 9000)); // test-season money stays out of the real pot
  const events = await ALL(wixData.query('Events').eq('organizationId', ORG).descending('startDate'));
  return {
    settings: s, rows: rows.slice(0, 600), count: rows.length,
    h1Year: (() => { const y = _h1PriceSeason(); return { season: y, starts: s.rule.starts, fee: s.rule.fees[y] != null ? Number(s.rule.fees[y]) : Number(s.h1Fee) || 0 }; })(),
    totals: Object.values(byEvent).map(t => Object.assign(t, { players: Object.keys(t.players).length })),
    pot: h1.reduce((t, r) => t + (Number(r.amount) || 0), 0), potCollected: h1.filter(r => r.status === 'collected').reduce((t, r) => t + (Number(r.amount) || 0), 0),
    potMembers: new Set(h1.map(r => r.memberId)).size,
    events: events.filter(e => e.status !== 'draft' || true).slice(0, 60).map(e => ({ _id: e._id, title: e.title, startDate: e.startDate, status: e.status, h1Eligible: _cmbEligible(e, s), h1Fee: hioFee(e, s.rule, s.h1Fee) })),
    payment: 'Payment collection: not connected yet', note: '100% of the money goes to the members who signed up and won. Nothing is held back.'
  };
});

/** Mark lines collected / paid out / void (void needs a reason). Void is final; a correction is a new adjustment line. */
export const boardClubMoneySet = webMethod(Permissions.SiteMember, async (ids, status, reason) => {
  const me = await _cmbBoard('boardClubMoneySet');
  if (!_CMB_STATUSES.includes(status)) throw new Error('Unknown status.');
  if (status === 'void' && !String(reason || '').trim()) return { ok: false, message: 'Give a reason to void a charge.' };
  const by = ((me.firstName || '') + ' ' + (me.lastName || '')).trim();
  let n = 0, skipped = 0;
  for (const id of (ids || []).slice(0, 500)) {
    const r = await wixData.get('ClubCharges', id, SA).catch(() => null);
    if (!r || (r.organizationId !== ORG && r.organizationId !== 'test-cm')) { skipped++; continue; }
    if (r.status === 'void') { skipped++; continue; }
    r.status = status; r.changedBy = by;
    if (status === 'collected') r.collectedAt = new Date();
    if (status === 'paid_out') r.paidOutAt = new Date();
    if (status === 'void') r.voidReason = String(reason).slice(0, 300);
    await wixData.update('ClubCharges', r, SA); n++;
  }
  return { ok: true, message: n + ' line' + (n === 1 ? '' : 's') + ' marked ' + status.replace('_', ' ') + (skipped ? ' (' + skipped + ' skipped: void or not found)' : '') + '.' };
});

/** Treasurer adds an adjustment or a refund line (a refund is stored as a negative amount). */
export const boardClubMoneyAdjust = webMethod(Permissions.SiteMember, async (a = {}) => {
  const me = await _cmbBoard('boardClubMoneyAdjust');
  const type = a.type === 'refund' ? 'refund' : 'adjustment';
  let amt = Math.round(Number(a.amount) * 100) / 100;
  if (!isFinite(amt) || !amt) return { ok: false, message: 'Enter an amount.' };
  if (type === 'refund') amt = -Math.abs(amt);
  if (!String(a.note || '').trim()) return { ok: false, message: 'Add a note saying why.' };
  const m = await wixData.get('Members', a.memberId, SA).catch(() => null);
  if (!m || m.organizationId !== ORG) return { ok: false, message: 'Pick a member.' };
  const ev = a.eventId ? await wixData.get('Events', a.eventId, SA).catch(() => null) : null;
  const by = ((me.firstName || '') + ' ' + (me.lastName || '')).trim();
  const row = { organizationId: ORG, season: String(new Date(ev ? ev.startDate : Date.now()).getFullYear()), memberId: m._id, playerName: lastFirst(m),
    eventId: ev ? ev._id : '', eventTitle: ev ? ev.title : '', forEventId: ev ? ev._id : '', forEventTitle: ev ? ev.title : '', type, qty: 1, rate: amt, amount: amt,
    status: 'open', chargeKey: type + '|' + m._id + '|' + Date.now(), note: String(a.note).slice(0, 300), createdBy: by };
  await wixData.insert('ClubCharges', row, SA);
  return { ok: true, message: (type === 'refund' ? 'Refund' : 'Adjustment') + ' added for ' + lastFirst(m) + '.' };
});

export const boardClubMoneySettingsSave = webMethod(Permissions.SiteMember, async (v = {}) => {
  const me = await _cmbBoard('boardClubMoneySettingsSave');
  const { row, s: was } = await _cmbSettings();
  const n = (x, d) => { const k = Number(x); return x !== '' && x != null && isFinite(k) && k >= 0 && k <= 1000 ? Math.round(k * 100) / 100 : d; };
  // Kevin, Dec 31 2026: the Hole-in-One price typed here is the season's price (it used to be saved where nothing read it).
  const season = _h1PriceSeason(), feeWas = was.rule.fees[season] != null ? Number(was.rule.fees[season]) : was.h1Fee, fee = n(v.h1Fee, feeWas);
  const out = Object.assign({}, row || { organizationId: ORG }, {
    skinsPerDay: n(v.skinsPerDay, was.skinsPerDay), h1Fee: fee, h1FeeBySeason: Object.assign({}, (row && row.h1FeeBySeason) || {}, { [season]: fee }), h1On: v.h1On !== false,
    seasonStart: v.seasonStart ? new Date(v.seasonStart) : null, paymentNote: 'Payment collection: not connected yet',
    changedBy: _setupBy(me) });
  const changes = pageDiff({ a: was.skinsPerDay, b: feeWas, c: was.h1On !== false, d: was.seasonStart ? new Date(was.seasonStart).toISOString().slice(0, 10) : '' }, { a: out.skinsPerDay, b: fee, c: out.h1On, d: out.seasonStart ? out.seasonStart.toISOString().slice(0, 10) : '' })
    .map(c => Object.assign(c, { label: { a: 'Club skins price per player per day', b: season + ' Hole-in-One price per tournament', c: 'Hole-in-One Club on', d: 'Season starts' }[c.key], from: /[ab]/.test(c.key) ? usd(c.from) : c.from, to: /[ab]/.test(c.key) ? usd(c.to) : c.to }));
  if (out._id) await wixData.update('ClubMoneySettings', out, SA); else await wixData.insert('ClubMoneySettings', out, SA);
  await logSetup({ eventId: 'club-' + ORG, title: 'Club prices', organizationId: ORG, by: _setupBy(me), where: 'Prices and season', changes });
  const own = (await ALL(wixData.query('Events').eq('organizationId', ORG).ge('startDate', new Date()))).filter(e => skinsPrice(e, 0).from === 'event' && skinsPrice(e, 0).buyIn !== out.skinsPerDay);
  return { ok: true, message: 'Saved. New prices apply to new charges only; lines already charged keep their rate.' + (own.length && changes.some(c => c.key === 'a') ? ` ${own.length} coming event${own.length === 1 ? ' has its' : 's have their'} own skins price and ${own.length === 1 ? 'keeps' : 'keep'} it.` : '') };
});

/** Hole-in-one eligible switch for one event (default ON). */
export const boardSetH1Eligible = webMethod(Permissions.SiteMember, async (eventId, on) => {
  const me = await _cmbBoard('boardSetH1Eligible');
  const e = await wixData.get('Events', eventId, SA);
  if (!e || e.organizationId !== ORG) throw new Error('Event not found.');
  const { s } = await _cmbSettings(), was = _cmbEligible(e, s);
  e.h1Eligible = !!on; await wixData.update('Events', e, SA);
  if (was !== !!on) await logSetup({ eventId: e._id, title: e.title, organizationId: ORG, by: _setupBy(me), where: 'Skins and Hole-in-One money', changes: [{ key: 'h1Eligible', label: 'Counts for the Hole-in-One Club', from: was ? 'yes' : 'no', to: on ? 'yes' : 'no' }] });
  return { ok: true, message: e.title + (on ? ' counts for the Hole-in-One Club.' : ' does not count for the Hole-in-One Club.') };
});

/* ---- P4 item 15 (Sterling MGA board plan, board decision Dec 3 2026): Hole-in-One Club check-in ----
   Cash is collected each morning before the tournament. A board member ticks who paid and for how many events (this one,
   or ahead up to the whole year). Paid lines are ClubCharges h1_event_fee rows with status 'collected' (a line already
   charged at sign-up is marked collected, never charged twice). Nothing moves money; no online payment. */
async function _h1Season(eventId, s) {
  const ev = await wixData.get('Events', eventId, SA).catch(() => null);
  if (!ev || ev.organizationId !== ORG) throw new Error('Event not found.');
  const season = hioSeason(ev);
  // a board test event is its own Hole-in-One season (backend/hioClub seasonOf): only itself
  const all = _isBoardTest(ev) ? [ev] : await ALL(wixData.query('Events').eq('organizationId', ORG).ge('startDate', new Date(Number(season), 0, 1)).lt('startDate', new Date(Number(season) + 1, 0, 1)));
  return { ev, season, evs: hioSeasonEvents(all, season, s.rule) };
}
export const boardH1CheckIn = webMethod(Permissions.SiteMember, async (eventId) => {
  await _cmbBoard('boardH1CheckIn');
  const { s } = await _cmbSettings();
  const { ev, season, evs } = await _h1Season(eventId, s);
  const eligible = evs.some(e => e._id === ev._id);
  const entries = (await ALL(wixData.query('Entries').eq('eventId', eventId).hasSome('status', ['entered', 'WD']))).filter(e => e.memberId && !e.isGuest);
  const ids = [...new Set(entries.map(e => e.memberId))];
  const lines = ids.length ? await ALL(wixData.query('ClubCharges').eq('organizationId', ORG).hasSome('memberId', ids).ne('status', 'void')) : [];
  const potRows = (await ALL(wixData.query('ClubCharges').eq('organizationId', ORG).hasSome('type', ['h1_event_fee', 'h1_back_pay']).eq('status', 'collected'))).filter(r => (Number(r.season) >= 9000) === _isBoardTest(ev)); // a test's pot is its own
  const at = evs.findIndex(e => e._id === ev._id);
  const players = ids.map(id => {
    const en = entries.find(e => e.memberId === id);
    const mine = lines.filter(l => l.memberId === id);
    const here = mine.filter(l => /^h1_/.test(l.type) && l.forEventId === ev._id);
    const y = hioMemberYear(mine, evs, s.rule, s.h1Fee);
    return { memberId: id, name: en.playerName || '', status: here.some(l => l.status === 'collected' || l.status === 'paid_out') ? 'paid' : here.some(l => l.status === 'open') ? 'owes' : 'not in',
      owed: y.owed, paidThrough: y.paidThrough, paid: y.paid };
  }).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return { event: { _id: ev._id, title: ev.title, startDate: ev.startDate }, season, eligible, startsOn: s.rule.starts, fee: hioFee(ev, s.rule, s.h1Fee),
    eventsLeft: at >= 0 ? evs.length - at : 0, seasonEvents: evs.map(e => ({ _id: e._id, title: e.title, startDate: e.startDate })), yearFee: evs.reduce((t, e) => t + hioFee(e, s.rule, s.h1Fee), 0),
    players, pot: Math.round(potRows.reduce((t, r) => t + (Number(r.amount) || 0), 0) * 100) / 100, h1On: s.h1On !== false };
});
export const boardH1CheckInSave = webMethod(Permissions.SiteMember, async (eventId, memberId, count) => {
  const me = await _cmbBoard('boardH1CheckInSave');
  _vaNoWrite(me);
  const { s } = await _cmbSettings();
  if (s.h1On === false) return { ok: false, message: 'The Hole-in-One Club is switched off in the settings.' };
  const { ev, evs } = await _h1Season(eventId, s);
  const m = await wixData.get('Members', memberId, SA).catch(() => null);
  if (!m || m.organizationId !== ORG) return { ok: false, message: 'Pick a member.' };
  const mine = await ALL(wixData.query('ClubCharges').eq('memberId', memberId).ne('status', 'void'));
  let plan;
  try { plan = hioCheckInPlan(mine, evs, ev._id, count, s.rule, s.h1Fee); } catch (e) { return { ok: false, message: e.message }; }
  if (!plan.events) return { ok: true, message: lastFirst(m) + ' has already paid for ' + (Number(count) > 1 ? 'those events' : 'this event') + '.', plan };
  const by = ((me.firstName || '') + ' ' + (me.lastName || '')).trim();
  for (const id of plan.mark) {
    const r = mine.find(x => x._id === id); if (!r) continue;
    r.status = 'collected'; r.collectedAt = new Date(); r.changedBy = by; r.note = (r.note ? r.note + ' · ' : '') + 'Cash at check-in, ' + ev.title;
    await wixData.update('ClubCharges', r, SA);
  }
  for (const l of plan.add) {
    const key = 'h1_event_fee|' + m._id + '|' + l.forEventId;
    const voided = await wixData.query('ClubCharges').eq('chargeKey', key).eq('status', 'void').count(SA).catch(() => 0);
    const row = { _id: ('cm-h1_event_fee-' + m._id + '-' + l.forEventId + '-' + voided).slice(0, 180), organizationId: ORG, season: hioSeason(evs.find(e => e._id === l.forEventId) || ev), memberId: m._id,
      playerName: lastFirst(m), eventId: ev._id, eventTitle: ev.title, forEventId: l.forEventId, forEventTitle: l.forEventTitle, type: 'h1_event_fee', qty: 1, rate: l.rate, amount: l.amount,
      status: 'collected', collectedAt: new Date(), chargeKey: key, note: l.forEventId === ev._id ? 'Cash at check-in' : 'Paid ahead at check-in, ' + ev.title, createdBy: by };
    try { await wixData.insert('ClubCharges', row, SA); } catch (e) { /* written already by a double tap */ }
  }
  const n = plan.events;
  return { ok: true, plan, message: lastFirst(m) + ': $' + plan.total + ' cash for ' + n + ' event' + (n === 1 ? '' : 's') + ' recorded.' };
});

/* ===================================================================================================
   S-015 (Kevin, Dec 9 2026, 2:47 PM Central): check-in sign-off sheet and the upload after the event.
   How the board does it: at every tournament they sit in the clubhouse, members pay $20 skins and $5 hole-in-one, and the
   board ticks a printed list. boardCheckInSheet: the field A–Z, each player's Hole-in-One back pay with why (backend/checkIn.js
   memberDues, hioMemberYear's rule; skins have no back pay: Kevin, Dec 9 3:10 PM), this event's hole-in-one and skins, a total.
   boardCheckInSave: a board admin of the group (or Kevin) records who paid what and who played, row by row, each row confirmed
   on screen. Money is recorded in the ClubCharges ledger (collected / waived lines, the same rows the Hole-in-One check-in
   writes), and on the entry (Entries.checkIn + checkInLog). Never changes results, scores or prize money. Nothing moves money.
   =================================================================================================== */
const _ciName = m => ((m.firstName || '') + ' ' + (m.lastName || '')).trim();
const _ciPaid = st => st === 'collected' || st === 'paid_out';
async function _ciContext(eventId, s) {
  const { ev, season, evs } = await _h1Season(eventId, s);
  const entries = (await ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'WD', 'NS'])));
  const ids = [...new Set(entries.filter(e => e.memberId && !e.isGuest).map(e => e.memberId))];
  const seasonIds = evs.map(e => e._id);
  const [lines, results, past] = await Promise.all([
    ids.length ? ALL(wixData.query('ClubCharges').eq('organizationId', ORG).hasSome('memberId', ids)) : [],
    ids.length && seasonIds.length ? ALL(wixData.query('Results').hasSome('eventId', seasonIds).hasSome('memberId', ids)) : [],
    ids.length && seasonIds.length ? ALL(wixData.query('Entries').hasSome('eventId', seasonIds).hasSome('memberId', ids)) : [],
  ]);
  const playedOf = id => new Set(results.filter(r => r.memberId === id && String(r.status || '').toUpperCase() !== 'NS').map(r => r.eventId)
    .concat(past.filter(e => e.memberId === id && e.checkIn && e.checkIn.played === true).map(e => e.eventId)));
  const dues = id => memberDues({ seasonEvents: evs, target: ev, charges: lines.filter(l => l.memberId === id), rule: s.rule, h1Fee: s.h1Fee, h1On: s.h1On !== false,
    skinsAmount: e => skinsDue(e, s.skinsPerDay), playedIds: [...playedOf(id)] });
  return { ev, season, evs, entries, lines, dues };
}
export const boardCheckInSheet = webMethod(Permissions.SiteMember, async (eventId) => {
  await _cmbBoard('boardCheckInSheet');
  const { s } = await _cmbSettings();
  const { ev, season, evs, entries, dues } = await _ciContext(eventId, s);
  const seen = new Set(), players = [];
  for (const en of entries) {
    const key = en.memberId && !en.isGuest ? en.memberId : 'e:' + en._id;
    if (seen.has(key)) continue; seen.add(key);
    const guest = !en.memberId || !!en.isGuest;
    const d = guest ? null : dues(en.memberId);
    const ci = en.checkIn || null;
    players.push({ entryId: en._id, memberId: guest ? null : en.memberId, name: en.playerName || en.guestName || '', guest, status: en.status,
      backHio: d ? d.hioBack : null, why: d ? d.why : '', thisHio: d ? d.thisHio : 0, thisSkins: d ? d.thisSkins : 0,
      hioHere: d ? d.hioHere : false, skinsHere: d ? d.skinsHere : false, hioPaidHere: d ? d.hioPaidHere : false, skinsPaidHere: d ? d.skinsPaidHere : false,
      backTotal: d ? d.backTotal : 0, total: d ? d.total : 0, owesBack: !!(d && d.backTotal > 0),
      saved: ci ? { hio: !!ci.hioPaid, skins: !!ci.skinsPaid, backHio: !!ci.backHioPaid, played: ci.played === true ? true : ci.played === false ? false : null, by: ci.by || '', at: ci.at || null, waived: ci.waived || null } : null });
  }
  const sortKey = p => String(p.name || '').toLowerCase();
  players.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const hioOn = s.h1On !== false && evs.some(e => e._id === ev._id);
  return { event: { _id: ev._id, title: ev.title, startDate: ev.startDate, endDate: ev.endDate || null }, season, hioOn, hioFee: hioOn ? hioFee(ev, s.rule, s.h1Fee) : 0,
    skins: skinsDue(ev, s.skinsPerDay), startsOn: s.rule.starts, players,
    owedBack: players.filter(p => p.owesBack).length, total: Math.round(players.reduce((t, p) => t + (p.total || 0), 0) * 100) / 100 };
});
async function _ciLine(m, ev, forEv, type, amount, status, note, by) {
  const key = type + '|' + m._id + '|' + forEv._id;
  const live = await wixData.query('ClubCharges').eq('chargeKey', key).ne('status', 'void').find(SA).then(r => r.items).catch(() => []);
  const open = live.find(l => l.status === 'open');
  if (live.some(l => _ciPaid(l.status) || l.status === 'waived')) return 0;
  if (open && status === 'collected') { open.status = 'collected'; open.collectedAt = new Date(); open.changedBy = by; open.note = (open.note ? open.note + ' · ' : '') + note; await wixData.update('ClubCharges', open, SA); return 1; }
  const voided = await wixData.query('ClubCharges').eq('chargeKey', key).eq('status', 'void').count(SA).catch(() => 0);
  const row = { _id: ('cm-' + type + '-' + m._id + '-' + forEv._id + '-' + voided).slice(0, 180), organizationId: ORG, season: hioSeason(forEv), memberId: m._id, playerName: lastFirst(m),
    eventId: ev._id, eventTitle: ev.title, forEventId: forEv._id, forEventTitle: forEv.title, type, qty: 1, rate: amount, amount: Math.round(Number(amount || 0) * 100) / 100,
    status, collectedAt: status === 'collected' ? new Date() : null, chargeKey: key, note, createdBy: by };
  try { await wixData.insert('ClubCharges', row, SA); return 1; } catch (e) { return 0; }
}
export const boardCheckInSave = webMethod(Permissions.SiteMember, async (eventId, rows = [], source = 'screen') => {
  const me = await _cmbBoard('boardCheckInSave');
  _vaNoWrite(me);
  const { s } = await _cmbSettings();
  const { ev, evs, entries, lines, dues } = await _ciContext(eventId, s);
  const by = _ciName(me), at = new Date(), out = [];
  const src = source === 'photo' ? 'photo of the ticked sheet' : 'ticked on screen';
  for (const r of (Array.isArray(rows) ? rows : []).slice(0, 300)) {
    if (!r || r.confirmed !== true) { out.push({ entryId: r && r.entryId, ok: false, message: 'Not confirmed: not saved.' }); continue; }
    const en = entries.find(e => e._id === r.entryId);
    if (!en) { out.push({ entryId: r.entryId, ok: false, message: 'Not in this event.' }); continue; }
    const done = [];
    const m = en.memberId && !en.isGuest ? await wixData.get('Members', en.memberId, SA).catch(() => null) : null;
    if (m && m.organizationId === ORG) {
      const d = dues(m._id);
      if (r.hio && d.hioHere && !d.hioPaidHere) {
        const mine = lines.filter(l => l.memberId === m._id && l.status !== 'void');
        const plan = hioCheckInPlan(mine, evs, ev._id, 1, s.rule, s.h1Fee);
        for (const id of plan.mark) { const x = mine.find(l => l._id === id); if (x) { x.status = 'collected'; x.collectedAt = at; x.changedBy = by; x.note = (x.note ? x.note + ' · ' : '') + 'Cash at check-in, ' + ev.title; await wixData.update('ClubCharges', x, SA); } }
        for (const l of plan.add) await _ciLine(m, ev, evs.find(e => e._id === l.forEventId) || ev, 'h1_event_fee', l.amount, 'collected', 'Cash at check-in', by);
        done.push('hole-in-one ' + ciMoney(d.thisHio));
      }
      if (r.skins && d.skinsHere && !d.skinsPaidHere) { if (await _ciLine(m, ev, ev, 'skins', d.thisSkins, 'collected', 'Cash at check-in', by)) done.push('skins ' + ciMoney(d.thisSkins)); }
      const reason = (x) => String(x || '').trim().slice(0, 200);
      const back = d.hioBack, waive = reason(r.waiveHio);
      if (back && back.events.length) {
        if (r.backHio) { let n = 0; for (const be of back.events) { const fe = evs.find(e => e._id === be._id); if (fe && await _ciLine(m, ev, fe, 'h1_back_pay', be.fee, 'collected', 'Back pay at check-in, ' + ev.title, by)) n++; }
          if (n) done.push('hole-in-one back pay ' + ciMoney(back.amount)); }
        else if (waive) { let n = 0; for (const be of back.events) { const fe = evs.find(e => e._id === be._id); if (fe && await _ciLine(m, ev, fe, 'h1_waived', 0, 'waived', 'Waived by ' + by + ' at check-in, ' + ev.title + ': ' + waive, by)) n++; }
          if (n) done.push('hole-in-one back pay waived (' + waive + ')'); }
      }
    }
    const prev = en.checkIn || {};
    const waived = Object.assign({}, prev.waived || {}, r.waiveHio && !r.backHio ? { hio: String(r.waiveHio).slice(0, 200) } : {});
    const ci = { hioPaid: !!(prev.hioPaid || r.hio), skinsPaid: !!(prev.skinsPaid || r.skins), backHioPaid: !!(prev.backHioPaid || r.backHio),
      played: r.played === true ? true : r.played === false ? false : (prev.played === undefined ? null : prev.played), waived: Object.keys(waived).length ? waived : null, by, at, source: src };
    const log = (Array.isArray(en.checkInLog) ? en.checkInLog : []).concat([{ at, by, source: src, ticked: { hio: !!r.hio, skins: !!r.skins, backHio: !!r.backHio, played: r.played === true ? 'yes' : r.played === false ? 'no' : '' }, recorded: done, waiveHio: r.waiveHio || '' }]).slice(-30);
    // Kevin, Dec 18 2026 (held item SA-9, "a go"): skins paid on the printed check-in sheet also puts the player in the skins game,
    // as the phone tick page does (boardQuickTick). Only turns it on: the Skins page still decides anything else.
    const skinsIn = !!(r.skins && skinsDue(ev, s.skinsPerDay) > 0) && !en.skins;
    if (skinsIn) done.push('in the skins game');
    await wixData.update('Entries', Object.assign({}, en, { checkIn: ci, checkInLog: log }, skinsIn ? { skins: true } : {}), SA); // only these fields change; status, scores and results stay
    out.push({ entryId: en._id, ok: true, name: en.playerName || en.guestName || '', message: (en.playerName || en.guestName || '') + ': ' + (done.length ? done.join(', ') : 'saved (nothing new to record)') + '.' });
  }
  const n = out.filter(x => x.ok).length;
  return { ok: true, saved: n, rows: out, message: n + ' player' + (n === 1 ? '' : 's') + ' saved' + (out.length > n ? ', ' + (out.length - n) + ' not saved' : '') + '.' };
});
/* Kevin, Dec 18 2026 (held item SA-8, "We definitely want to read the text off of a photo on the check-in sheet"): read the ticks off
   a photo or PDF of the printed check-in sheet. Returns a suggested tick per row only; nothing is saved here. The board member still
   checks each row against the sheet and ticks "Row checked" before boardCheckInSave records anything. pages: [{ mime, b64 }]. */
export const boardReadCheckIn = webMethod(Permissions.SiteMember, async (eventId, pages = []) => {
  await _cmbBoard('boardCheckInSheet');
  const { s } = await _cmbSettings();
  const { entries } = await _ciContext(eventId, s);
  const seen = new Set(), players = [];
  for (const en of entries) { const key = en.memberId && !en.isGuest ? en.memberId : 'e:' + en._id; if (seen.has(key)) continue; seen.add(key); players.push({ entryId: en._id, name: en.playerName || en.guestName || '' }); }
  players.sort((a, b) => String(a.name).toLowerCase().localeCompare(String(b.name).toLowerCase())); // the printed order (A–Z)
  let k = null;
  for (const nm of ['anthropic_api_key', 'ANTHROPIC_API_KEY']) { try { k = await __skSecret(nm); } catch (e) { k = null; } if (k) break; }
  if (!k) throw new Error('The sheet reader is not connected (no AI key found). Tick the rows by hand from the photo.');
  const pg = (Array.isArray(pages) ? pages : []).filter(x => x && x.b64).slice(0, 6);
  if (!pg.length) throw new Error('Choose a photo or PDF of the ticked sheet first.');
  const content = pg.map(x => /pdf/i.test(x.mime || '') ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: String(x.b64) } }
    : { type: 'image', source: { type: 'base64', media_type: /png/i.test(x.mime || '') ? 'image/png' : 'image/jpeg', data: String(x.b64) } });
  content.push({ type: 'text', text: ciReadPrompt(players) });
  const body = { model: 'claude-opus-5-5', max_tokens: 6000, messages: [{ role: 'user', content }] };
  let res = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    res = await __skFetch('https://api.anthropic.com/v1/messages', { method: 'post', headers: { 'content-type': 'application/json', 'x-api-key': k, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
    if (res.ok || (res.status < 500 && res.status !== 429)) break;
  }
  if (!res.ok) throw new Error('Sheet reader error ' + res.status + '. Tick the rows by hand from the photo.');
  const j = await res.json();
  const parsed = ciReadParse(((j.content || []).find(c => c.type === 'text') || {}).text || '', players);
  if (!parsed) throw new Error('Could not read the sheet. Retake it flat, close up, no glare, or tick the rows by hand.');
  return parsed;
});
/* ===================================================================================================
   Kevin, Dec 18 2026 (held item SA-6, "I uploaded the rules... They're on the website"): the Hole-in-One Club pot by the posted
   rules (hioClub.js hioPotRun). /board Club money → "🏆 Hole-in-One pot": each qualifying event's pot (carried in + paid in),
   any hole-in-one and what it pays, what carries over, and the December drawing (members paid for all the qualifying events,
   and how many names the board will draw). A hole-in-one is one SidePrizes row (type 'Hole-in-one') per player, which the
   results pages already list. Nothing here moves money: the treasurer pays the winner as always. MGA Home is not touched.
   =================================================================================================== */
const _HIO_TYPE = 'Hole-in-one';
async function _hioPotData(forSeason) {
  const { s, row } = await _cmbSettings();
  const now = new Date();
  const all = (await ALL(wixData.query('Events').eq('organizationId', ORG).ne('status', 'cancelled'))).filter(e => e.testEvent !== true);
  const up = all.filter(e => hioEligible(e, s.rule) && new Date(e.endDate || e.startDate) >= new Date(now.getTime() - 86400000)).sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0];
  const season = forSeason ? String(forSeason) : up ? hioSeason(up) : String(now.getFullYear());
  const evs = hioSeasonEvents(all, season, s.rule);
  const ids = evs.map(e => e._id);
  const [lines, side] = ids.length ? await Promise.all([
    ALL(wixData.query('ClubCharges').eq('organizationId', ORG).hasSome('forEventId', ids)),
    ALL(wixData.query('SidePrizes').hasSome('eventId', ids))]) : [[], []];
  const aces = side.filter(x => x.type === _HIO_TYPE).map(x => ({ eventId: x.eventId, memberId: (x.winnerMemberIds || [])[0] || null, name: x.winnerNames || '', hole: x.hole || null, _id: x._id }));
  const mids = [...new Set(lines.filter(l => l.memberId).map(l => l.memberId))];
  const mem = mids.length ? await ALL(wixData.query('Members').hasSome('_id', mids)) : [];
  const names = {}; mem.forEach(m => { names[m._id] = [m.lastName, m.nickname || m.firstName].filter(Boolean).join(', '); });
  const drawNames = row && row.h1DrawNames != null ? Number(row.h1DrawNames) : null;
  const today = now.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  return { s, row, evs, aces, run: hioPotRun(evs, lines, aces, s.rule, { today, drawNames, names, generalFee: s.h1Fee }), season, drawNames };
}
export const boardHioPot = webMethod(Permissions.SiteMember, async (season) => {
  await _cmbBoard('boardHioPot');
  const d = await _hioPotData(/^\d{4}$/.test(String(season || '')) ? String(season) : null);
  return { season: d.season, potStart: d.s.rule.potStart, fee: d.evs.length ? hioFee(d.evs[0], d.s.rule, d.s.h1Fee) : 0, events: d.evs.length, ...d.run };
});
/** The board records (or clears) the hole-in-ones of one event: [{ memberId, hole }]. Players are taken from the event's field. */
export const boardHioAceSave = webMethod(Permissions.SiteMember, async (eventId, list = []) => {
  await _cmbBoard('boardHioAceSave');
  const { s } = await _cmbSettings();
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev || ev.organizationId !== ORG || !hioEligible(ev, s.rule)) throw new Error('That event is not a Hole-in-One Club event.');
  const entries = await ALL(wixData.query('Entries').eq('eventId', ev._id));
  const byM = new Map(entries.filter(e => e.memberId).map(e => [e.memberId, e]));
  const rows = [], seen = new Set();
  for (const x of (Array.isArray(list) ? list : []).slice(0, 10)) {
    const en = byM.get(String((x && x.memberId) || '')); if (!en || seen.has(en.memberId)) continue; seen.add(en.memberId);
    const h = Math.round(Number(x.hole));
    rows.push({ _id: ev._id + '-hio-' + en.memberId, organizationId: ORG, eventId: ev._id, type: _HIO_TYPE, hole: h >= 1 && h <= 18 ? h : null, winnerMemberIds: [en.memberId], winnerNames: en.playerName || '' });
  }
  const old = (await ALL(wixData.query('SidePrizes').eq('eventId', ev._id))).filter(x => x.type === _HIO_TYPE);
  for (const o of old) await wixData.remove('SidePrizes', o._id, SA);
  // amount: what each ace pays by the rules, so the results pages show it
  const d0 = await _hioPotData(hioSeason(ev));
  if (rows.length) {
    const lines = await ALL(wixData.query('ClubCharges').eq('organizationId', ORG).hasSome('forEventId', d0.evs.map(e => e._id)));
    const aces = d0.aces.filter(a => a.eventId !== ev._id).concat(rows.map(r => ({ eventId: ev._id, memberId: r.winnerMemberIds[0], name: r.winnerNames, hole: r.hole })));
    const after = hioPotRun(d0.evs, lines, aces, d0.s.rule, { generalFee: d0.s.h1Fee });
    const er = after.rows.find(r => r._id === ev._id) || { winners: [], pot: 0 };
    for (const r of rows) { const w = er.winners.find(x => x.memberId === r.winnerMemberIds[0]); r.amount = w ? w.amount : 0; r.pot = er.pot; r.note = !w ? 'not paid into the Hole-in-One Club for this event: no payout' : w.owesBackPay ? 'owes back pay for ' + w.owesBackPay.events + ' earlier event' + (w.owesBackPay.events === 1 ? '' : 's') + ': payout held until the board collects or waives it' : ''; }
    await wixData.bulkInsert('SidePrizes', rows, SA);
  }
  return { saved: rows.length, rows: rows.map(r => ({ name: r.winnerNames, hole: r.hole, amount: r.amount, note: r.note })) };
});
/** How many names the board will draw in December if no one makes a hole-in-one (set before the December event). */
export const boardHioDrawSet = webMethod(Permissions.SiteMember, async (n) => {
  const me = await _cmbBoard('boardHioDrawSet');
  const k = Math.round(Number(n));
  if (!(k >= 1 && k <= 50)) throw new Error('Pick 1 to 50 names.');
  const { row } = await _cmbSettings();
  const out = Object.assign({}, row || { organizationId: ORG }, { h1DrawNames: k, changedBy: ((me.firstName || '') + ' ' + (me.lastName || '')).trim() });
  if (out._id) await wixData.update('ClubMoneySettings', out, SA); else await wixData.insert('ClubMoneySettings', out, SA);
  return { ok: true, drawNames: k };
});
/* ===================================================================================================
   Kevin, Dec 15 2026 (Kurt likes it): Skins & Hole-in-One sign-up on a phone, for the board at the check-in table.
   Members now pay skins and the Hole-in-One Club in the main dining room (the member sign-up page has no tick boxes);
   a board member finds the player (name, flight or tee time) and ticks Skins and / or HIO. A tick saves at once:
   - Skins: the player's ClubCharges 'skins' line for this event is collected (an open line from an online sign-up is marked
     collected; none is written twice), and Entries.skins is on, so the Skins page counts him in the game.
   - HIO: this event's 'h1_event_fee' line is collected, with any Hole-in-One back pay (memberDues: the same rule as the
     check-in sheet), so the treasurer's ledger, the pot and payouts read the same rows as before.
   - Untick (a wrong tap): the lines this check-in collected go back to open (an online sign-up line) or are voided with a
     reason; Entries.skins goes off. A line already paid out is left alone (the treasurer fixes it in the ledger).
   Two or more board members can tick at once: every tick saves one player and one box only, and the entry write is read back
   and done again if another board member's save landed on top of it. boardQuickTickState is the light read each phone makes
   every 5 seconds to show the others' ticks. Never changes results, scores or prize money. Nothing moves money.
   =================================================================================================== */
const _QT_SIGNUP = /^(sign-up|member change|off the waitlist)$/;
const _qtWho = l => { const w = l && (l.changedBy || l.createdBy) || ''; return _QT_SIGNUP.test(w) ? '' : String(w).split(' ')[0]; };
/** One entry's tick state from this event's ledger lines (members) or its check-in (guests). */
function _qtState(en, lines, evId) {
  const ci = en.checkIn || {};
  const guest = !en.memberId || !!en.isGuest;
  const mine = guest ? [] : lines.filter(l => l.memberId === en.memberId && l.status !== 'void');
  const sk = mine.filter(l => l.type === 'skins' && (l.forEventId === evId || l.eventId === evId));
  const h1 = mine.filter(l => l.type === 'h1_event_fee' && l.forEventId === evId);
  const skP = sk.find(l => _ciPaid(l.status)), h1P = h1.find(l => _ciPaid(l.status));
  return {
    sk: guest ? !!ci.skinsPaid : !!skP, skBy: guest ? String(ci.skBy || '').split(' ')[0] : _qtWho(skP),
    hio: h1P ? (h1P.eventId && h1P.eventId !== evId ? 'ahead' : true) : false, hioBy: h1P ? (h1P.eventId && h1P.eventId !== evId ? String(h1P.eventTitle || '') : _qtWho(h1P)) : '',
    skOnline: !skP && sk.some(l => l.status === 'open'), hioOnline: !h1P && h1.some(l => l.status === 'open')
  };
}
async function _qtLines(evId) {
  const rows = await ALL(wixData.query('ClubCharges').eq('forEventId', evId).or(wixData.query('ClubCharges').eq('eventId', evId)));
  return rows.filter(l => l.organizationId === ORG && l.status !== 'void' && (l.type === 'skins' || l.type === 'h1_event_fee'));
}
async function _qtEvent(eventId) {
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev || ev.organizationId !== ORG) throw new Error('Event not found.');
  return ev;
}
/** Save one entry and read it back; if another board member's save landed on top of it, do it again (up to 4 times). */
async function _qtEntry(id, mutate, check) {
  for (let i = 0; i < 4; i++) {
    const e = await wixData.get('Entries', id, SA);
    if (i > 0 && check(e)) return e;
    mutate(e, i === 0);
    await wixData.update('Entries', e, SA);
    await new Promise(r => setTimeout(r, 200 + Math.floor(Math.random() * 300)));
    const back = await wixData.get('Entries', id, SA);
    if (check(back)) return back;
  }
  throw new Error('Could not save: please tick it again.');
}
/** Undo what a check-in collected at this event: an online sign-up line goes back to open, anything else is voided. */
async function _qtUndo(m, ev, types, by) {
  const rows = (await ALL(wixData.query('ClubCharges').eq('memberId', m._id).eq('eventId', ev._id))).filter(l => types.includes(l.type) && l.status !== 'void');
  if (rows.some(l => l.status === 'paid_out')) return { paidOut: true, n: 0 };
  let n = 0;
  for (const r of rows) {
    if (r.status !== 'collected') continue;
    if (_QT_SIGNUP.test(String(r.createdBy || ''))) { r.status = 'open'; r.collectedAt = null; r.note = (r.note ? r.note + ' · ' : '') + 'Unticked at check-in by ' + by; }
    else { r.status = 'void'; r.voidReason = 'Unticked at check-in by ' + by; }
    r.changedBy = by; await wixData.update('ClubCharges', r, SA); n++;
  }
  return { paidOut: false, n };
}
export const boardQuickTickSheet = webMethod(Permissions.SiteMember, async (eventId) => {
  await _cmbBoard('boardQuickTickSheet');
  const { s } = await _cmbSettings();
  const { ev, evs, entries, dues } = await _ciContext(eventId, s);
  const lines = await _qtLines(ev._id);
  const skAmt = skinsDue(ev, s.skinsPerDay), hioOn = s.h1On !== false && evs.some(e => e._id === ev._id), fee = hioOn ? hioFee(ev, s.rule, s.h1Fee) : 0;
  const players = entries.filter(en => en.status === 'entered').map(en => {
    const guest = !en.memberId || !!en.isGuest, d = guest ? null : dues(en.memberId);
    return { entryId: en._id, memberId: guest ? null : en.memberId, name: en.playerName || en.guestName || '', guest, teamId: en.teamId || '',
      flight: en.flightNumber || null, tee: en.teeTime ? String(en.teeTime).trim() : '', hole: en.startingHole || '',
      skinsHere: skAmt > 0, skAmt, hioHere: !guest && hioOn, hioAmt: !guest && hioOn ? fee : 0,
      backAmt: d && d.hioBack ? d.hioBack.amount : 0, backN: d && d.hioBack ? d.hioBack.events.length : 0, state: _qtState(en, lines, ev._id) };
  }).sort((a, b) => String(a.name).toLowerCase().localeCompare(String(b.name).toLowerCase()));
  return { event: { _id: ev._id, title: ev.title, startDate: ev.startDate }, skins: skAmt, hioOn, hioFee: fee, players, at: Date.now() };
});
export const boardQuickTickState = webMethod(Permissions.SiteMember, async (eventId) => {
  await _cmbBoard('boardQuickTickState');
  const ev = await _qtEvent(eventId);
  const [entries, lines] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered')), _qtLines(ev._id)]);
  const rows = {};
  for (const en of entries) rows[en._id] = _qtState(en, lines, ev._id);
  return { at: Date.now(), rows };
});
export const boardQuickTick = webMethod(Permissions.SiteMember, async (eventId, entryId, box, on) => {
  const me = await _cmbBoard('boardQuickTick');
  _vaNoWrite(me);
  if (box !== 'skins' && box !== 'hio') return { ok: false, message: 'Pick Skins or HIO.' };
  on = !!on;
  const { s } = await _cmbSettings();
  const ev = await _qtEvent(eventId);
  const en = await wixData.get('Entries', String(entryId || ''), SA).catch(() => null);
  if (!en || en.eventId !== ev._id || en.status !== 'entered') return { ok: false, message: 'That player is not in this event\'s field.' };
  const by = _ciName(me), at = new Date();
  const guest = !en.memberId || !!en.isGuest;
  const m = guest ? null : await wixData.get('Members', en.memberId, SA).catch(() => null);
  if (!guest && (!m || m.organizationId !== ORG)) return { ok: false, message: 'That member was not found.' };
  const name = en.playerName || en.guestName || '';
  const log = (e, first, what) => { if (first) e.checkInLog = (Array.isArray(e.checkInLog) ? e.checkInLog : []).concat([{ at, by, source: 'phone tick', ticked: what }]).slice(-30); };
  let said = '';
  if (box === 'skins') {
    const amt = skinsDue(ev, s.skinsPerDay);
    if (!(amt > 0)) return { ok: false, message: 'This event has no skins.' };
    if (m && on) await _ciLine(m, ev, ev, 'skins', amt, 'collected', 'Paid at check-in (phone)', by);
    if (m && !on) { const u = await _qtUndo(m, ev, ['skins'], by); if (u.paidOut) return { ok: false, message: name + '\'s skins are already paid out. The treasurer fixes it in the ledger.' }; }
    await _qtEntry(en._id, (e, first) => { e.skins = on; e.checkIn = Object.assign({}, e.checkIn || {}, { skinsPaid: on, skBy: on ? by : '', by, at }); log(e, first, { skins: on }); },
      e => !!e.skins === on && !!(e.checkIn || {}).skinsPaid === on);
    said = name + (on ? ': skins ' + ciMoney(amt) + ' paid.' : ': skins taken off.');
  } else {
    if (guest) return { ok: false, message: 'Guests are not in the Hole-in-One Club.' };
    const { evs } = await _h1Season(ev._id, s);
    if (s.h1On === false || !evs.some(e => e._id === ev._id)) return { ok: false, message: 'This event does not count for the Hole-in-One Club.' };
    const lines = (await ALL(wixData.query('ClubCharges').eq('memberId', m._id))).filter(l => l.status !== 'void');
    const ahead = lines.find(l => l.type === 'h1_event_fee' && l.forEventId === ev._id && _ciPaid(l.status) && l.eventId && l.eventId !== ev._id);
    let back = 0;
    if (on) {
      const d = memberDues({ seasonEvents: evs, target: ev, charges: lines, rule: s.rule, h1Fee: s.h1Fee, h1On: true, skinsAmount: e => skinsDue(e, s.skinsPerDay) });
      if (!d.hioPaidHere) await _ciLine(m, ev, ev, 'h1_event_fee', d.thisHio, 'collected', 'Paid at check-in (phone)', by);
      for (const be of (d.hioBack && d.hioBack.events) || []) { const fe = evs.find(e => e._id === be._id); if (fe && await _ciLine(m, ev, fe, 'h1_back_pay', be.fee, 'collected', 'Back pay at check-in (phone), ' + ev.title, by)) back += Number(be.fee) || 0; }
      said = name + ': Hole-in-One ' + ciMoney(d.thisHio) + (back ? ' + back pay ' + ciMoney(back) : '') + ' paid.';
    } else {
      if (ahead) return { ok: false, message: name + ' paid this event ahead at ' + (ahead.eventTitle || 'an earlier event') + '. Fix it in the ledger if that is wrong.' };
      const u = await _qtUndo(m, ev, ['h1_event_fee', 'h1_back_pay'], by);
      if (u.paidOut) return { ok: false, message: name + '\'s Hole-in-One line is already paid out. The treasurer fixes it in the ledger.' };
      said = name + ': Hole-in-One taken off.';
    }
    await _qtEntry(en._id, (e, first) => { e.checkIn = Object.assign({}, e.checkIn || {}, { hioPaid: on, backHioPaid: on ? (back > 0 || !!(e.checkIn || {}).backHioPaid) : false, by, at }); log(e, first, { hio: on }); },
      e => !!(e.checkIn || {}).hioPaid === on);
  }
  const fresh = await wixData.get('Entries', en._id, SA);
  return { ok: true, message: said, state: _qtState(fresh, await _qtLines(ev._id), ev._id), at: Date.now() };
});
export const boardClubMoneyCsv = webMethod(Permissions.SiteMember, async (f = {}) => {
  await _cmbBoard('boardClubMoneyCsv');
  const rows = await _cmbRows(f);
  const q = x => { const s = x == null ? '' : String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const d = x => (x ? new Date(x).toISOString().slice(0, 10) : '');
  const head = ['Date', 'Player', 'Charged at event', 'For event', 'Type', 'Qty', 'Rate', 'Amount', 'Status', 'Void reason', 'Note', 'Line id'];
  const lines = rows.map(r => [d(r._createdDate), r.playerName, r.eventTitle, r.forEventTitle, r.type, r.qty, r.rate, r.amount, r.status, r.voidReason, r.note, r._id].map(q).join(','));
  const total = rows.filter(r => r.status !== 'void').reduce((t, r) => t + (Number(r.amount) || 0), 0);
  return { csv: head.join(',') + '\n' + lines.join('\n') + '\n' + ['', 'TOTAL (not void)', '', '', '', '', '', Math.round(total * 100) / 100].join(',') + '\n', rows: rows.length };
});

// ================= Platform owner (Kevin): Clients — build OWN-2, Dec 1 2026 =================
// Kevin's orders, Dec 1 2026: a "Clients" tile for the owner only. It lists every client, shows a client's events,
// pages and people, and lets him view My Event Center as any one of them. Every call is checked here on the server
// against his Wix member ID (_ownerOnly); nobody else can call any of it. These calls only read.
const _OWN2_BUILD = 'OWN-2 · Dec 1, 2026';
const _OWN2_PAGES = {
    'sterling-mga': [['Sterling MGA member page', '/members'], ['Sterling MGA Admin (board)', '/board']],
    'cox-classic': [['Cox Classic page', '/cox-classic']],
    'willett-2man': [['Willett 2-Man page', '/willett-2man']],
    'le-triomphe': [['Le Triomphe page', '/le-triomphe-club']],
    'barnett-classic': [['Barnett Classic page', '/barnett-classic']],
    'signature-brand-strategies': [['Signature Brand Strategies page', '/signature-brand-strategies']],
    'hfd-golf-classic': [['HFD Golf Classic page', '/hfd-golf-classic']],
    'bill-henry-ryder-cup': [['Bill Henry page', '/bill-henry'], ['Ryder Cup page', '/ryder-cup'], ["Bill Henry's Rack", '/bill-henrys-rack']]
};
// Who may use the Food & Beverage order tool and the Treasurer page (also used by the board sign-in check below).
const _FB_MEMBER_IDS = ['m-5677234', 'm-7285853']; // Zip Rodgers (Food & Beverage Chairman), Kurt Lilley (President); Kevin through his owner ID
function _isTreasurerRow(m) { return /treasurer/i.test(String((m && m.boardTitle) || '')); }
// Kevin, Dec 15 2026: Kurt Lilley (President) also sees the Treasurer page.
const _TR_MEMBER_IDS = ['m-7285853']; // Kurt Lilley (President)
function _canTreasury(m) { return _isTreasurerRow(m) || _TR_MEMBER_IDS.includes(m && m._id); }
function _own2Name(m) { return ((m.nickname || m.firstName || '') + ' ' + (m.lastName || '')).replace(/\s+/g, ' ').trim(); }

/** One client: its events, its pages and its people (admins, viewers, players). Owner only. */
export const ownerClient = webMethod(Permissions.SiteMember, async (orgId) => {
    await _ownerOnly();
    const org = await wixData.get('Organizations', String(orgId || ''), SA).catch(() => null);
    if (!org) throw new Error('Client not found.');
    const isMga = org._id === ORG;
    const evs = (isMga ? await ALL(wixData.query('Events').eq('organizationId', ORG)) : await _gEventsFor(org))
        .sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0));
    const people = new Map(); // key: email, or name when there is no email
    const add = (name, email, role, title, evId) => {
        name = String(name || '').replace(/\s+/g, ' ').trim();
        email = String(email || '').trim().toLowerCase();
        if (!name && !email) return;
        const key = email || ('n:' + name.toLowerCase());
        let p = people.get(key);
        if (!p) { p = { name: name || email, email, roles: [], title: '', events: [] };
            people.set(key, p); }
        if (name && (!p.name || p.name === p.email)) p.name = name;
        if (role && !p.roles.includes(role)) p.roles.push(role);
        if (title && !p.title) p.title = String(title);
        if (evId && !p.events.includes(evId) && p.events.length < 60) p.events.push(evId);
    };
    if (isMga) {
        const roster = await ALL(wixData.query('Members').eq('organizationId', ORG).ne('active', false));
        for (const m of roster) add(_own2Name(m), m.email, ['admin', 'board', 'owner'].includes(String(m.role || '').toLowerCase()) ? 'board' : 'member', m.boardTitle || '');
    } else {
        const st = org.settings || {};
        for (const a of _orgAdmins(org)) add(a.name, a.email, 'admin', a.held ? 'invite held' : '');
        for (const v of (st.viewers || [])) add(v.name, v.email, 'viewer', '');
        const ids = evs.map(e => e._id);
        if (ids.length) {
            const [tm, ents] = await Promise.all([ALL(wixData.query('TripMembers').hasSome('tripId', ids)), ALL(wixData.query('Entries').hasSome('eventId', ids))]);
            for (const t of tm) add(t.name, t.email, 'player', '', t.tripId);
            const live = ents.filter(e => e.status !== 'cancelled');
            const mIds = [...new Set(live.map(e => e.memberId).filter(Boolean))];
            const rows = mIds.length ? await ALL(wixData.query('Members').hasSome('_id', mIds.slice(0, 1000))) : [];
            const byId = new Map(rows.map(m => [m._id, m]));
            for (const e of live) {
                const m = e.memberId ? byId.get(e.memberId) : null;
                if (m) add(_own2Name(m), m.email, 'player', '', e.eventId);
                else add(e.guestName || e.playerName, e.guestEmail, e.guestName ? 'guest' : 'player', '', e.eventId);
            }
        }
    }
    const order = { board: 0, admin: 0, viewer: 1, player: 2, member: 2, guest: 3 };
    const list = [...people.values()].sort((a, b) => ((order[a.roles[0]] || 0) - (order[b.roles[0]] || 0)) || String(a.name).localeCompare(String(b.name)));
    return {
        build: _OWN2_BUILD,
        id: org._id,
        title: org.title || org._id,
        type: org.type || '',
        kind: isMga ? 'mga' : _gKind(org),
        logoUrl: org.logoUrl || null,
        status: _orgStatus(org, evs),
        organizer: (org.settings && org.settings.organizer) || (isMga ? 'MGA board' : ''),
        pages: (_OWN2_PAGES[org._id] || []).map(p => ({ label: p[0], path: p[1] })),
        events: evs.slice(0, 120).map(e => ({ id: e._id, title: e.title || '(no name)', startDate: e.startDate || null, status: e.status || '', format: e.format || '', course: e.courseName || '', own: (e.organizationId || ORG) === org._id })),
        eventCount: evs.length,
        people: list.slice(0, 1500),
        peopleCount: list.length
    };
});

/** Board sign-in check (Kevin's order 1, Dec 1 2026): for every Sterling MGA board member, is everything in place so that one
 *  sign-in (last name + GHIN) lands him on the Sterling MGA page with the Sterling MGA, My Events and Sterling MGA Admin tiles?
 *  Reads only. No GHIN, phone or email is returned, only whether each one is on file. Owner only. */
// Owner tools operate as the signed-in owner, never as the selected member.
function sterlingOfficer(m) {
    return !!m && m.organizationId === ORG && (['board', 'admin', 'owner'].includes(String(m.role || '').toLowerCase()) || !!String(m.boardTitle || '').trim());
}
async function sterlingOfficerById(id) {
    const m = typeof id === 'string' && await wixData.get('Members', id, SA);
    if (!sterlingOfficer(m)) throw new Error('Sterling board member not found.');
    return m;
}
export const boardOwnerRoster = webMethod(Permissions.SiteMember, async () => {
    await _ownerOnly();
    return (await ALL(wixData.query('Members').eq('organizationId', ORG))).filter(sterlingOfficer)
        .map(m => ({id:m._id,name:_own2Name(m),title:m.boardTitle || '',active:m.active !== false})).sort((a,b)=>a.name.localeCompare(b.name));
});
export const boardOwnerProfile = webMethod(Permissions.SiteMember, async id => {
    await _ownerOnly();
    const m = await sterlingOfficerById(id);
    const [events, entries, results] = await Promise.all([ALL(wixData.query('Events').eq('organizationId', ORG).descending('startDate')), ALL(wixData.query('Entries').eq('memberId', id)), ALL(wixData.query('Results').eq('memberId', id))]);
    const en = new Map(entries.map(x=>[x.eventId,x])), rs = new Map(results.map(x=>[x.eventId,x]));
    return {id, name:_own2Name(m), title:m.boardTitle || '', firstName:m.firstName || '', nickname:m.nickname || '', version:new Date(m._updatedDate).toISOString(), events:events.filter(e=>en.has(e._id)||rs.has(e._id)).map(e=>({id:e._id,title:e.title,date:e.startDate,status:en.get(e._id)?.status || '',place:rs.get(e._id)?.placeText || '',posted:rs.has(e._id)}))};
});
export const boardOwnerSaveProfile = webMethod(Permissions.SiteMember, async (id, version, patch) => {
    await _ownerOnly();
    const m = await sterlingOfficerById(id);
    if (!patch || Object.keys(patch).length !== 2 || !['firstName','nickname'].every(k=>typeof patch[k] === 'string' && patch[k].trim().length <= 80) || !patch.firstName.trim()) throw new Error('Enter a first name and a preferred name of at most 80 characters.');
    if (new Date(m._updatedDate).toISOString() !== version) throw new Error('This profile changed. Reopen it before saving.');
    const saved = await wixData.update('Members', {...m, firstName:patch.firstName.trim(), nickname:patch.nickname.trim()}, SA);
    await ownerAudit('Edited Sterling member profile', ORG, 'First/preferred name for member ' + m._id, '');
    return {name:_own2Name(saved)};
});
export const boardPostedEvent = webMethod(Permissions.SiteMember, async id => {
    await admin('boardInit');
    const ev = await wixData.get('Events', id, SA);
    if (!ev || ev.organizationId !== ORG) throw new Error('Sterling event not found.');
    const rows = await ALL(wixData.query('Results').eq('eventId', id).ascending('flightNumber').ascending('place'));
    const side = await ALL(wixData.query('SidePrizes').eq('eventId', id));
    return {title:ev.title, pdf:/^https:\/\//i.test(ev.resultsPdf || '') ? ev.resultsPdf : '', rows:rows.map(r=>({name:r.playerName || r.unitName,flight:r.flightTitle || r.flightNumber,place:r.placeText, gross:r.gross,net:r.net,points:r.points,prize:r.prize})),side:side.map(x=>({type:x.type,name:x.winnerNames}))};
});

export const ownerBoardCheck = webMethod(Permissions.SiteMember, async () => {
    await _ownerOnly();
    const rows = (await ALL(wixData.query('Members').eq('organizationId', ORG))).filter(m => ['admin', 'board', 'owner'].includes(String(m.role || '').toLowerCase()));
    const out = rows.map(m => {
        const areas = Array.isArray(m.boardAreas) ? m.boardAreas : [];
        const checks = {
            active: m.active !== false,
            lastName: !!String(m.lastName || '').trim(),
            ghin: /^\d+$/.test(String(m.ghin || '')),
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(m.email || '')),
            boardRole: true,
            allAreas: areas.includes('all')
        };
        const missing = [];
        if (!checks.active) missing.push('marked not active');
        if (!checks.lastName) missing.push('no last name');
        if (!checks.ghin) missing.push('no GHIN number on file');
        if (!checks.email) missing.push('no email on file (he is asked for one the first time he signs in)');
        if (!checks.allAreas) missing.push(areas.length ? 'board areas: ' + areas.join(', ') : 'no board areas set');
        const canSignIn = checks.active && checks.lastName && checks.ghin;
        return {
            name: _own2Name(m), title: m.boardTitle || '', email: String(m.email || '').toLowerCase(),
            canSignIn, signedInBefore: !!m.wixMemberId,
            tiles: canSignIn ? ['Sterling MGA', 'My Events', 'Sterling MGA Admin'] : [],
            fullAccess: checks.allAreas,
            foodBeverage: _FB_MEMBER_IDS.includes(m._id) || m._id === PLATFORM_OWNER.membersRowId,
            treasurer: _canTreasury(m) || m._id === PLATFORM_OWNER.membersRowId,
            owner: m._id === PLATFORM_OWNER.membersRowId,
            ready: canSignIn && checks.allAreas,
            missing
        };
    }).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return { build: _OWN2_BUILD, people: out, ready: out.filter(p => p.ready).length, total: out.length };
});

// ================= Board tools by person (Kevin's orders, Dec 1 2026) =================
/** Which extra board tools this signed-in board member gets: the Food & Beverage order menu (Food & Beverage Chairman,
 *  President and the platform owner only) and the Treasurer page (anyone whose board title says Treasurer, Kurt Lilley and the owner).
 *  The board page uses it only to decide which tabs to draw; every tool checks again on the server. */
export const boardMyTools = webMethod(Permissions.SiteMember, async () => {
    const m = await admin();
    const own = _OWN_ROWS.has(m);
    // Kevin, Dec 5 2026: every Sterling MGA board admin can see the club's menu; only Zip, Kurt and Kevin can order from it.
    return { name: _own2Name(m), title: m.boardTitle || '', owner: own, fb: true, fbOrder: own || _FB_MEMBER_IDS.includes(m._id), treasurer: own || _canTreasury(m) };
});

// ================= Food & Beverage order menu (Kevin's order 3, Dec 1 2026) =================
// A click menu of the club's food and beverage items. The Food & Beverage Chairman taps items, picks the date and sends;
// the order is emailed to the club's food and beverage manager and kept in a list of past orders.
// Only the Food & Beverage Chairman, the President and Kevin may see or call any of it (checked here on every call).
// The menu is data (collection FbMenu), loaded from the file Kevin supplies; until one is loaded the tool shows sample
// items that are marked as samples and are never emailed to anyone. The manager's name and email are data too
// (the FbMenu settings row, set by Kevin); with no email on file an order is saved and an email draft is offered instead.
const _FB_SETTINGS_ID = 'fb-settings-' + ORG;
const _FB_SAMPLE = [
    ['Beverages (sample)', 'Sample item: keg of beer', 'keg'], ['Beverages (sample)', 'Sample item: case of bottled water', 'case'],
    ['Beverages (sample)', 'Sample item: case of soft drinks', 'case'], ['Food (sample)', 'Sample item: hamburgers', 'each'],
    ['Food (sample)', 'Sample item: hot dogs', 'each'], ['Food (sample)', 'Sample item: breakfast tacos', 'dozen']
].map((x, i) => ({ id: 'sample-' + (i + 1), category: x[0], name: x[1], unit: x[2], sample: true }));
// Kevin, Dec 5 2026: every board admin may look at the menu (view); only Zip Rodgers, Kurt Lilley and Kevin may order,
// load the menu or change who the orders go to (order).
async function _fbGate(order = true) {
    const m = await admin();
    const own = _OWN_ROWS.has(m);
    const canOrder = own || _FB_MEMBER_IDS.includes(m._id);
    if (order && !canOrder) throw new Error('Only Zip Rodgers, Kurt Lilley and Kevin can order from the menu.');
    return { m, own, name: _own2Name(m), canOrder };
}
function _fbText(v, n) { return String(v === null || v === undefined ? '' : v).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
async function _fbSettings() { return (await wixData.get('FbMenu', _FB_SETTINGS_ID, SA).catch(() => null)) || null; }
async function _fbMenu() {
    const rows = (await ALL(wixData.query('FbMenu').eq('organizationId', ORG).eq('kind', 'item'))).filter(r => r.active !== false)
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
    if (!rows.length) return { sample: true, items: _FB_SAMPLE };
    return { sample: false, items: rows.map(r => ({ id: r._id, category: r.category || 'Menu', name: r.title || '', unit: r.unit || '', price: r.price || '', desc: r.desc || '',
        perPerson: !!r.perPerson, choices: Array.isArray(r.choices) ? r.choices.map(String) : [], pick: Number(r.pick) || 0 })) };
}
function _fbDay(ymd) { const p = String(ymd).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2], 12)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); }
function _fbOrderOut(o) { return { id: o._id, by: o.orderedBy || '', forDate: o.forDate || '', forTime: o.forTime || '', people: o.people || null, eventName: o.eventName || '', items: o.items || [], note: o.note || '', status: o.status || '', sent: !!o.sent, sentTo: o.sentTo || '', at: o.orderedAt || o._createdDate, sample: !!o.sample }; }
function _fbTime(hm) { const m = String(hm || '').match(/^(\d{2}):(\d{2})$/); if (!m) return ''; const h = +m[1], mi = m[2]; return (h % 12 || 12) + ':' + mi + (h < 12 ? ' AM' : ' PM'); }

export const boardFbHome = webMethod(Permissions.SiteMember, async () => {
    const g = await _fbGate(false);
    const [menu, st, orders, minutesPending, membership, org] = await Promise.all([
        _fbMenu(), _fbSettings(),
        wixData.query('FbOrders').eq('organizationId', ORG).descending('_createdDate').limit(100).find(SA).then(r => r.items).catch(() => []),
        wixData.query('Minutes').eq('organizationId', ORG).eq('status', 'needs approval').count(SA).catch(() => 0),
        wixData.query('MembershipRequests').eq('organizationId', ORG).hasSome('status', ['director', 'president', 'board']).count(SA).catch(() => 0),
        orgOf(ORG)
    ]);
    const el = await electionBoardView(ORG).catch(() => null);
    const email = String((st && st.recipientEmail) || '').trim();
    return {
        me: { name: g.name, title: g.m.boardTitle || '' },
        isOwner: g.own,
        canOrder: g.canOrder,
        club: (org && org.title) || 'Sterling MGA',
        menu: { sample: menu.sample, items: menu.items, fileName: (st && st.menuFile) || '', loadedAt: (st && st.menuLoadedAt) || null, loadedBy: (st && st.menuLoadedBy) || '' },
        recipient: { name: (st && st.recipientName) || '', email, hasEmail: !!email },
        canSend: !!email && !menu.sample && g.canOrder,
        orders: orders.map(_fbOrderOut),
        duties: { minutesPending, membershipPending: membership, electionStage: el && el.election ? (el.stage || '') : '' },
        // Board test running (Kevin, Dec 18 2026, Test Masters sweep): the form shows "Board test order" ticked, so an order typed
        // for the test on any date goes to the board member, not to the club.
        testEvents: (await ALL(wixData.query('Events').eq('organizationId', ORG).eq('testEvent', true)).catch(() => [])).filter(e => !['complete', 'cancelled'].includes(String(e.status || ''))).map(e => ({ _id: e._id, title: e.title }))
    };
});

/** Send one order: { forDate: 'YYYY-MM-DD', items: [{ id, qty }], note }. Always saved to the past orders list. */
export const boardFbSend = webMethod(Permissions.SiteMember, async (order) => {
    const g = await _fbGate(); _vaNoWrite(g.m);
    order = order || {};
    const forDate = String(order.forDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(forDate) || isNaN(new Date(forDate + 'T12:00:00Z').getTime())) throw new Error('Pick the date you want the order for.');
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
    if (forDate < today) throw new Error('That date has already passed. Pick today or a later date.');
    // Kevin, Dec 5 2026 (the club's banquet menu): the time, how many people and what it is for go with the order.
    const forTime = /^\d{2}:\d{2}$/.test(String(order.forTime || '')) ? String(order.forTime) : '';
    if (!forTime) throw new Error('Pick the time you want it served.');
    const people = Math.floor(Number(order.people));
    if (!(people >= 1 && people <= 1000)) throw new Error('Type how many people it is for.');
    const eventName = _fbText(order.eventName, 120);
    const menu = await _fbMenu();
    const byId = new Map(menu.items.map(i => [i.id, i]));
    const items = [];
    for (const it of [].concat(order.items || []).slice(0, 200)) {
        const m = byId.get(String((it && it.id) || ''));
        const qty = Math.floor(Number(it && it.qty));
        if (!m || !isFinite(qty) || qty < 1) continue;
        const allowed = new Set(m.choices || []);
        const picks = [...new Set([].concat((it && it.choices) || []).map(String))].filter(c => allowed.has(c));
        if (m.pick && picks.length !== m.pick) throw new Error(`${m.name}: pick ${m.pick === 1 ? 'one' : m.pick}.`);
        items.push({ name: m.name, category: m.category, unit: m.unit, price: m.price || '', choices: picks, qty: Math.min(qty, 9999) });
    }
    if (!items.length) throw new Error('Tick at least one item first.');
    const note = _fbText(order.note, 600);
    const st = await _fbSettings();
    const toEmail = String((st && st.recipientEmail) || '').trim();
    const toName = String((st && st.recipientName) || '').trim();
    const org = await orgOf(ORG);
    const club = (org && org.title) || 'Sterling MGA';
    const subject = `${club}: food and beverage order for ${_fbDay(forDate)}, ${_fbTime(forTime)}, ${people} ${people === 1 ? 'person' : 'people'}${eventName ? ' (' + eventName + ')' : ''}`;
    const lines = items.map(i => `  ${i.qty} x ${i.name}${i.unit ? ' (' + i.unit + ')' : ''}${i.choices.length ? ': ' + i.choices.join(', ') : ''}${i.price ? '  [' + i.price + ']' : ''}`);
    const body = [`${toName ? toName.split(/\s+/)[0] : 'Hello'},`, '', `Please have the following ready for ${_fbDay(forDate)} at ${_fbTime(forTime)}${eventName ? ' for ' + eventName : ''}, ${people} ${people === 1 ? 'person' : 'people'}:`, '', ...lines, '', 'Prices as listed on the club\'s 2026 private event menu; please confirm the total.', '', note ? `Note: ${note}` : null, note ? '' : null,
        `Ordered by ${g.name}${g.m.boardTitle ? ', ' + g.m.boardTitle : ''}, ${club}.`, g.m.email ? `Reply to: ${g.m.email}` : null, '', 'Thank you.'].filter(x => x !== null).join('\n');
    let sent = false, status;
    // Board test event (Kevin, Dec 17 2026): an order for a test event's day, or one whose "what it is for" says test, goes to
    // the board member who ordered it, never to the club.
    const testEvs = await ALL(wixData.query('Events').eq('organizationId', ORG).eq('testEvent', true)).catch(() => []);
    if (order.test === true || _fbOrderIsTest({ eventName, forDate }, testEvs)) {
        if (!g.m.email) status = 'Not sent: test order, and there is no email on file for you.';
        else { const r = await sendEmail({ email: g.m.email, firstName: g.m.nickname || g.m.firstName || '', organizationId: ORG }, '[TEST ORDER, not sent to the club] ' + subject, '(Test event: this order was not sent to the club. It came to you so you can see what the club would get.)\n\n' + body).catch(e => ({ ok: false, reason: String((e && e.message) || e) }));
            sent = !!(r && r.ok); status = sent ? 'Test order: sent to you, not to the club' : `Not sent: ${(r && r.reason) || 'the email could not be sent'}`; }
    } else
    if (menu.sample) status = 'Not sent: this is the sample menu. The real menu has not been loaded yet.';
    else if (!toEmail) status = 'Not sent: no email address is on file yet for the food and beverage manager.';
    else {
        const r = await sendEmail({ email: toEmail, firstName: toName, organizationId: ORG }, subject, body).catch(e => ({ ok: false, reason: String((e && e.message) || e) }));
        sent = !!(r && r.ok);
        status = sent ? `Sent to ${toName || toEmail}` : `Not sent: ${(r && r.reason) || 'the email could not be sent'}`;
    }
    const row = await wixData.insert('FbOrders', { organizationId: ORG, title: subject, orderedBy: g.name, orderedById: g.m._id, forDate, forTime, people, eventName, items, note, status, sent, sentTo: sent ? toEmail : '', orderedAt: new Date(), sample: !!menu.sample, subject, body }, SA);
    if (g.own) await ownerAudit('Food & beverage order', ORG, `${items.length} item${items.length === 1 ? '' : 's'} for ${forDate} · ${status}`, '');
    return { ok: true, sent, status, order: _fbOrderOut(row), draft: { to: menu.sample ? '' : toEmail, subject, body } };
});

/** Load the menu from the file Kevin supplies (read in the browser): { fileName, items: [{ category, name, unit }] }. Replaces the menu. */
export const boardFbMenuSave = webMethod(Permissions.SiteMember, async (data) => {
    const g = await _fbGate(); _vaNoWrite(g.m);
    const seen = new Set();
    const items = [].concat((data && data.items) || []).slice(0, 400).map(i => ({ category: _fbText(i && i.category, 120) || 'Menu', name: _fbText(i && i.name, 120), unit: _fbText(i && i.unit, 40),
        price: _fbText(i && i.price, 300), desc: _fbText(i && i.desc, 400), perPerson: !!(i && i.perPerson), choices: [].concat((i && i.choices) || []).slice(0, 30).map(c => _fbText(c, 80)).filter(Boolean), pick: Math.max(0, Math.min(5, Math.floor(Number(i && i.pick)) || 0)) }))
        .filter(i => i.name && !seen.has(i.category.toLowerCase() + '|' + i.name.toLowerCase()) && seen.add(i.category.toLowerCase() + '|' + i.name.toLowerCase()));
    if (!items.length) throw new Error('No menu items were found in that file.');
    const old = await ALL(wixData.query('FbMenu').eq('organizationId', ORG).eq('kind', 'item'));
    const batch = 'menu-' + Date.now();
    for (let i = 0; i < items.length; i += 50) await wixData.bulkInsert('FbMenu', items.slice(i, i + 50).map((it, j) => ({ organizationId: ORG, kind: 'item', title: it.name, category: it.category, unit: it.unit, price: it.price, desc: it.desc, perPerson: it.perPerson, choices: it.choices, pick: it.pick, sortOrder: i + j + 1, active: true, batch })), SA);
    for (let i = 0; i < old.length; i += 50) await wixData.bulkRemove('FbMenu', old.slice(i, i + 50).map(r => r._id), SA); // the tool's own earlier menu rows
    const st = (await _fbSettings()) || { _id: _FB_SETTINGS_ID, organizationId: ORG, kind: 'settings', title: 'Food & beverage settings' };
    Object.assign(st, { menuFile: _fbText(data && data.fileName, 120), menuLoadedAt: new Date(), menuLoadedBy: g.name });
    await wixData.save('FbMenu', st, SA);
    if (g.own) await ownerAudit('Food & beverage menu loaded', ORG, `${items.length} items from ${st.menuFile || 'a file'}`, '');
    return { ok: true, items: items.length };
});

/** Who the orders go to (the club's food and beverage manager). Kevin only: he supplies and confirms the name and address. */
export const boardFbRecipientSave = webMethod(Permissions.SiteMember, async (r) => {
    const g = await _fbGate(); _vaNoWrite(g.m);
    if (!g.own) throw new Error('Only Kevin can set who the orders are sent to.');
    const name = _fbText(r && r.name, 80), email = String((r && r.email) || '').trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('That email address does not look right.');
    const st = (await _fbSettings()) || { _id: _FB_SETTINGS_ID, organizationId: ORG, kind: 'settings', title: 'Food & beverage settings' };
    Object.assign(st, { recipientName: name, recipientEmail: email });
    await wixData.save('FbMenu', st, SA);
    await ownerAudit('Food & beverage manager set', ORG, name + (email ? ' <' + email + '>' : ' (no email)'), '');
    return { ok: true, name, email };
});

// ================= Treasurer page (Kevin's order 4, Dec 1 2026) =================
// For the Treasurer and the Incoming Treasurer (anyone whose board title says Treasurer), Kurt Lilley (President, Kevin Dec 15 2026) and Kevin; checked here on every call.
// The club's bookkeeper sends a monthly P&L. Each month's figures are loaded here (kept in MoneyBook as kind 'pnl' with a
// period 'YYYY-MM') and the page shows: current balance, last month's balance, last year's balance, and the month's income
// and expenses. Nothing is ever changed or deleted: loading a month again adds a new row and the newest row for a month is used.
// Until a real month is loaded the page shows sample figures that are marked as samples.
const _TR_SAMPLE = [
    { period: '2025-11', balance: 8000, income: 1200, expenses: 900 },
    { period: '2026-10', balance: 9500, income: 1400, expenses: 1100 },
    { period: '2026-11', balance: 10000, income: 1500, expenses: 1000 }
];
async function _trGate() {
    const m = await admin();
    const own = _OWN_ROWS.has(m);
    if (!own && !_canTreasury(m)) throw new Error('The Treasurer page is for the Treasurer, the Incoming Treasurer and Kurt Lilley.');
    return { m, own, name: _own2Name(m) };
}
function _trNum(v) { if (v === null || v === undefined || v === '') return null; const s = String(v).trim(); const n = Number(s.replace(/[$,\s()]/g, '')); if (!isFinite(n)) return null; return /^\(.*\)$/.test(s) ? -n : n; }
function _trPrev(period, months) { const p = period.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1 - months, 1)); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); }
function _trSummary(months) {
    if (!months.length) return null;
    const by = new Map(months.map(x => [x.period, x]));
    const cur = months[0];
    const lm = by.get(_trPrev(cur.period, 1)) || null;
    const ly = by.get(_trPrev(cur.period, 12)) || months.find(x => x.period.slice(0, 4) === String(Number(cur.period.slice(0, 4)) - 1)) || null; // same month last year, or the newest month loaded for last year
    return { period: cur.period, currentBalance: cur.balance, income: cur.income, expenses: cur.expenses,
        lastMonth: lm ? { period: lm.period, balance: lm.balance } : null, lastYear: ly ? { period: ly.period, balance: ly.balance } : null };
}
export const boardTreasury = webMethod(Permissions.SiteMember, async () => {
    const g = await _trGate();
    const rows = (await ALL(wixData.query('MoneyBook').eq('organizationId', ORG).eq('kind', 'pnl').descending('_createdDate')));
    const seen = new Set(), months = [];
    for (const r of rows) {
        if (!/^\d{4}-\d{2}$/.test(String(r.period || '')) || seen.has(r.period)) continue;
        seen.add(r.period);
        const s = r.summary || {};
        months.push({ period: r.period, balance: s.balance === undefined ? null : s.balance, income: s.income === undefined ? null : s.income, expenses: s.expenses === undefined ? null : s.expenses, fileName: r.fileName || '', by: r.by || '', loadedAt: r.uploadedAt || r._createdDate, lines: (r.lines || []).length });
    }
    months.sort((a, b) => (a.period < b.period ? 1 : -1));
    const sample = !months.length;
    const list = sample ? _TR_SAMPLE.slice().reverse().map(x => Object.assign({ fileName: '', by: '', loadedAt: null, lines: 0 }, x)) : months;
    return { me: { name: g.name, title: g.m.boardTitle || '' }, isOwner: g.own, sample, months: list.slice(0, 60), summary: _trSummary(list),
        otherUploads: rows.filter(r => !/^\d{4}-\d{2}$/.test(String(r.period || ''))).length };
});
/** Load one month: { period: 'YYYY-MM', balance, income, expenses, fileName, lines: [{ section, account, amount, total }] } (lines read in the browser from the file, optional). */
export const boardTreasurySave = webMethod(Permissions.SiteMember, async (d) => {
    const g = await _trGate(); _vaNoWrite(g.m);
    d = d || {};
    const period = String(d.period || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('Pick the month this P&L is for.');
    const nowP = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }).slice(0, 7);
    if (period > nowP) throw new Error('That month has not happened yet.');
    const balance = _trNum(d.balance), income = _trNum(d.income), expenses = _trNum(d.expenses);
    if (balance === null) throw new Error('Type the balance at the end of the month.');
    if (income === null || expenses === null) throw new Error('Type the month’s income and expenses.');
    const lines = [].concat(d.lines || []).slice(0, 400).map(l => ({ section: String((l && l.section) || '').slice(0, 60), account: String((l && l.account) || '').slice(0, 120), amount: Number(l && l.amount) || 0, total: !!(l && l.total) }));
    const p = period.split('-').map(Number);
    const label = new Date(Date.UTC(p[0], p[1] - 1, 15)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) + ' P&L';
    const row = await wixData.insert('MoneyBook', { organizationId: ORG, kind: 'pnl', period, label, fileName: String(d.fileName || '').slice(0, 120), asOf: new Date(Date.UTC(p[0], p[1], 0, 18)), lines,
        summary: { income, expenses, net: Math.round((income - expenses) * 100) / 100, balance, balanceLabel: 'Balance at the end of the month' }, uploadedAt: new Date(), by: g.name, source: 'treasurer page' }, SA);
    if (g.own) await ownerAudit('Treasurer: P&L month loaded', ORG, label, '');
    return { ok: true, _id: row._id, period, label };
});


// ================= Meeting minutes under each event (Kevin's order 2, Dec 3 2026) =================
// Each Sterling MGA event has a meeting page: the pre-meeting agenda (read from a dropped file or pasted text into sections
// and items, each with a tick box and a comment), the meeting recording / transcript, and the final minutes. Everything is
// kept on the Minutes row under the event, so the same event's meetings from other years can be found by the event's name.
function _emKey(t) { return String(t || '').toLowerCase().replace(/^\d{4}\s*/, '').replace(/[^a-z0-9]+/g, ' ').replace(/\b(the|mga|scc|sterling|classic|championship|scramble|shamble|day|man|person|modified|\d)\b/g, ' ').replace(/\s+/g, ' ').trim(); }
function _emS(v, n) { return String(v == null ? '' : v).slice(0, n); }
function _emItem(x, deep) {
    x = x || {};
    const o = { id: _emS(x.id, 40) || ('i' + Math.random().toString(36).slice(2, 9)), no: _emS(x.no, 8), text: _emS(x.text, 800), owner: _emS(x.owner, 60), done: !!x.done, doneBy: _emS(x.doneBy, 80), doneAt: x.doneAt || null, comment: _emS(x.comment, 2000), commentBy: _emS(x.commentBy, 80), commentAt: x.commentAt || null };
    if (deep) o.sub = [].concat(x.sub || []).slice(0, 30).map(s => _emItem(s, false));
    return o;
}
function _emAgenda(a) {
    a = a || {};
    return { title: _emS(a.title, 300), sections: [].concat(a.sections || []).slice(0, 60).map(s => ({ no: _emS(s && s.no, 8), title: _emS(s && s.title, 400), items: [].concat((s && s.items) || []).slice(0, 80).map(i => _emItem(i, true)),
        tables: [].concat((s && s.tables) || []).slice(0, 8).map(tb => ({ title: _emS(tb && tb.title, 200), rows: [].concat((tb && tb.rows) || []).slice(0, 80).map(r => [].concat(r || []).slice(0, 12).map(c => _emS(c, 200))) })) })) };
}
function _emCount(m) { let n = 0, d = 0; for (const s of ((m.agenda && m.agenda.sections) || [])) for (const i of (s.items || [])) { n++; if (i.done) d++; for (const u of (i.sub || [])) { n++; if (u.done) d++; } } if (!n) { n = (m.actions || []).length; d = (m.actions || []).filter(a => a.done).length; } return { items: n, done: d }; }
function _emOut(m) { return { _id: m._id, eventId: m.eventId || null, meetingDate: m.meetingDate, status: m.status || '', recordedBy: m.recordedBy || '', agenda: m.agenda || null, agendaFile: m.agendaFile || null, sourceFile: m.sourceFile || '', actions: m.actions || [], notes: m.notes || '', transcript: m.transcript || '', recordingUrl: m.recordingUrl || '', recordingName: m.recordingName || '', finalAt: m.finalAt || null, finalBy: m.finalBy || '', count: _emCount(m) }; }
async function _emEvent(eventId) { const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null); if (!ev || (ev.organizationId || ORG) !== ORG) throw new Error('Event not found.'); return ev; }
async function _emRow(id) { const m = await wixData.get('Minutes', String(id || ''), SA).catch(() => null); if (!m || m.organizationId !== ORG) throw new Error('That meeting was not found.'); return m; }
const _emName = me => `${me.firstName || ''} ${me.lastName || ''}`.trim();

/** One event's meeting page: its own meetings, and the same event's meetings in other years. */
export const boardEventMinutes = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardEventMinutes');
    const ev = await _emEvent(eventId);
    const [events, rows] = await Promise.all([ALL(wixData.query('Events').eq('organizationId', ORG)), ALL(wixData.query('Minutes').eq('organizationId', ORG).descending('meetingDate'))]);
    const key = _emKey(ev.title);
    const sib = new Map(events.filter(e => e._id !== ev._id && key && _emKey(e.title) === key).map(e => [e._id, e]));
    const yr = e => e.season || (e.startDate ? new Date(e.startDate).getFullYear() : '');
    return {
        event: { _id: ev._id, title: ev.title, season: yr(ev), startDate: ev.startDate || null },
        meetings: rows.filter(m => m.eventId === ev._id).map(_emOut),
        otherYears: [...sib.values()].sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0)).map(e => ({ eventId: e._id, title: e.title, season: yr(e), meetings: rows.filter(m => m.eventId === e._id).map(m => ({ _id: m._id, meetingDate: m.meetingDate, status: m.status || '', count: _emCount(m) })) }))
    };
});
/** Save a pre-meeting agenda for an event (a new meeting, or replace the agenda of one that has no ticks or comments yet). */
export const boardAgendaSave = webMethod(Permissions.SiteMember, async (eventId, d) => {
    const me = await admin('boardAgendaSave');
    const ev = await _emEvent(eventId);
    d = d || {};
    const agenda = _emAgenda(d.agenda);
    if (!agenda.sections.length) throw new Error('No agenda items were found. Paste the agenda text, one item per line.');
    const meetingDate = d.meetingDate ? new Date(d.meetingDate) : new Date();
    if (isNaN(meetingDate.getTime())) throw new Error('Pick the meeting date.');
    const file = d.file && /^https:\/\//i.test(String(d.file.url || '')) ? { name: _emS(d.file.name, 160), url: _emS(d.file.url, 600) } : null;
    if (d._id) {
        const cur = await _emRow(d._id);
        if (cur.eventId !== ev._id) throw new Error('That meeting belongs to another event.');
        const c = _emCount(cur);
        const touched = c.done > 0 || ((cur.agenda && cur.agenda.sections) || []).some(s => (s.items || []).some(i => i.comment || (i.sub || []).some(u => u.comment)));
        if (touched) throw new Error('This agenda already has ticks or comments. Start a new meeting instead of replacing it.');
        return _emOut(await wixData.update('Minutes', { ...cur, agenda, agendaFile: file || cur.agendaFile || null, meetingDate }, SA));
    }
    const row = { organizationId: ORG, eventId: ev._id, meetingDate, month: meetingDate.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }).slice(0, 7), attendees: '', notes: '', actions: [], flags: [], status: 'agenda', approvedBy: null, approvedAt: null,
        recordedBy: _emName(me), recordedById: me._id, createdAt: new Date(), agenda, agendaFile: file, sourceFile: file ? file.name : '' };
    return _emOut(await wixData.insert('Minutes', row, SA));
});
/** Tick an agenda item or save its comment. patch: { done } and/or { comment }. */
export const boardAgendaItem = webMethod(Permissions.SiteMember, async (id, itemId, patch) => {
    const me = await admin('boardAgendaItem');
    const m = await _emRow(id);
    patch = patch || {};
    let hit = null;
    for (const s of ((m.agenda && m.agenda.sections) || [])) for (const i of (s.items || [])) { if (i.id === itemId) hit = i; for (const u of (i.sub || [])) if (u.id === itemId) hit = u; }
    if (!hit) throw new Error('That agenda item was not found. Reload the page.');
    const who = _emName(me), now = new Date();
    if (typeof patch.done === 'boolean') { hit.done = patch.done; hit.doneBy = patch.done ? who : ''; hit.doneAt = patch.done ? now : null; }
    if (typeof patch.comment === 'string') { hit.comment = patch.comment.slice(0, 2000); hit.commentBy = hit.comment ? who : ''; hit.commentAt = hit.comment ? now : null; }
    const saved = await wixData.update('Minutes', m, SA);
    return { ok: true, item: hit, count: _emCount(saved) };
});
/** Keep a file with the meeting: the agenda document, or the recording (up to 12 MB through this page; a link works for bigger files). */
export const boardAgendaFile = webMethod(Permissions.SiteMember, async (name, mime, base64) => {
    await admin('boardAgendaFile');
    mime = String(mime || '');
    if (!/^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|text\/plain|audio\/[\w.+-]+|video\/(mp4|quicktime|webm))$/.test(mime)) throw new Error('Use a Word, PDF or text file, or an audio or video recording.');
    const buf = Buffer.from(String(base64 || ''), 'base64');
    if (!buf.length) throw new Error('That file is empty.');
    if (buf.length > 12e6) throw new Error('That file is over 12 MB. Paste a link to it instead.');
    const mediaType = /^audio\//.test(mime) ? 'audio' : /^video\//.test(mime) ? 'video' : 'document';
    const clean = String(name || 'file').replace(/[^\w.-]+/g, '-');
    const up = await mediaManager.upload('/MGA minutes', buf, clean, { mediaOptions: { mimeType: mime, mediaType }, metadataOptions: { isPrivate: false, isVisitorUpload: false } });
    let url = '';
    try { url = await mediaManager.getDownloadUrl(up.fileUrl, undefined, clean); } catch (e) { url = ''; }
    return { name: String(name || clean).slice(0, 160), url, fileUrl: up.fileUrl };
});
/** Save the meeting's recording link / file and the transcript. */
export const boardMeetingSave = webMethod(Permissions.SiteMember, async (id, d) => {
    await admin('boardMeetingSave');
    const m = await _emRow(id);
    d = d || {};
    if (typeof d.transcript === 'string') m.transcript = d.transcript.slice(0, 200000);
    if (typeof d.recordingUrl === 'string') { const u = d.recordingUrl.trim(); if (u && !/^https:\/\//i.test(u)) throw new Error('The recording link must start with https://'); m.recordingUrl = u.slice(0, 600); }
    if (typeof d.recordingName === 'string') m.recordingName = d.recordingName.slice(0, 160);
    if (typeof d.attendees === 'string') m.attendees = d.attendees.slice(0, 400);
    const saved = await wixData.update('Minutes', m, SA);
    return { ok: true, meeting: _emOut(saved), found: extractActions(saved.transcript || '') };
});
/** Build the final minutes from the agenda (each item's result and comment), the transcript's action items and the comments. */
export const boardMeetingFinal = webMethod(Permissions.SiteMember, async (id) => {
    const me = await admin('boardMeetingFinal');
    const m = await _emRow(id);
    if (m.status === 'sent') throw new Error('These minutes were already sent.');
    const ev = m.eventId ? await wixData.get('Events', m.eventId, SA).catch(() => null) : null;
    const L = [];
    L.push('MINUTES' + (ev ? ' — ' + ev.title : '') + ' — ' + new Date(m.meetingDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }));
    if (m.attendees) L.push('Present: ' + m.attendees);
    L.push('');
    const line = (i, pad) => { L.push(pad + (i.no ? i.no + '. ' : '') + i.text + '  [' + (i.done ? 'covered' : 'not covered') + ']'); if (i.comment) L.push(pad + '   Result: ' + i.comment + (i.commentBy ? ' (' + i.commentBy + ')' : '')); };
    for (const s of ((m.agenda && m.agenda.sections) || [])) { L.push((s.no ? s.no + '. ' : '') + s.title); for (const i of (s.items || [])) { line(i, '  '); for (const u of (i.sub || [])) line(u, '      '); } L.push(''); }
    const found = extractActions(String(m.transcript || '') + '\n' + ((m.agenda && m.agenda.sections) || []).flatMap(s => (s.items || []).flatMap(i => [i.comment].concat((i.sub || []).map(u => u.comment)))).filter(Boolean).join('\n'));
    const have = new Set((m.actions || []).map(a => String(a.text || '').toLowerCase()));
    const actions = (m.actions || []).concat(found.filter(a => a && a.text && !have.has(String(a.text).toLowerCase())).map(a => ({ text: String(a.text), owner: String(a.owner || ''), due: String(a.due || ''), done: false })));
    if (actions.length) { L.push('ACTION ITEMS'); actions.forEach(a => L.push('  - ' + a.text + (a.owner ? ' (' + a.owner + ')' : '') + (a.due ? ' by ' + a.due : ''))); L.push(''); }
    const keep = String(m.notes || '').split('\n=== FINAL MINUTES')[0].replace(/\s+$/, '');
    m.notes = (keep ? keep + '\n\n' : '') + '=== FINAL MINUTES (built ' + new Date().toLocaleDateString('en-US', { timeZone: 'America/Chicago' }) + ') ===\n' + L.join('\n');
    m.actions = actions;
    const flags = detectFlags(L.join('\n'), actions);
    m.flags = flags;
    m.status = flags.length ? 'needs approval' : 'ready';
    m.approvedBy = null; m.approvedAt = null;
    m.finalAt = new Date(); m.finalBy = _emName(me);
    const saved = await wixData.update('Minutes', m, SA);
    return { ok: true, meeting: _emOut(saved), text: L.join('\n') };
});
/** Search every year's agendas, comments, transcripts and minutes. Results are grouped by event name on the page. */
export const boardMinutesSearch = webMethod(Permissions.SiteMember, async (q) => {
    await admin('boardMinutesSearch');
    const words = String(q || '').toLowerCase().split(/\s+/).filter(w => w.length > 1).slice(0, 6);
    const [events, rows] = await Promise.all([ALL(wixData.query('Events').eq('organizationId', ORG)), ALL(wixData.query('Minutes').eq('organizationId', ORG).descending('meetingDate'))]);
    const ev = new Map(events.map(e => [e._id, e]));
    const out = [];
    for (const m of rows) {
        const e = m.eventId ? ev.get(m.eventId) : null;
        const lines = [];
        if (e) lines.push(e.title);
        for (const s of ((m.agenda && m.agenda.sections) || [])) { lines.push(s.title); for (const i of (s.items || [])) { lines.push(i.text + (i.comment ? ' — ' + i.comment : '')); for (const u of (i.sub || [])) lines.push(u.text + (u.comment ? ' — ' + u.comment : '')); } }
        for (const a of (m.actions || [])) lines.push(String(a.text || ''));
        String(m.notes || '').split('\n').forEach(l => lines.push(l));
        String(m.transcript || '').split('\n').forEach(l => lines.push(l));
        const hits = words.length ? lines.filter(l => { const x = String(l || '').toLowerCase(); return words.every(w => x.includes(w)); }) : [];
        const all = lines.join(' ').toLowerCase();
        if (words.length && !hits.length && !words.every(w => all.includes(w))) continue;
        out.push({ _id: m._id, eventId: m.eventId || null, eventTitle: e ? e.title : 'No event', key: e ? _emKey(e.title) : '', season: e ? (e.season || '') : '', meetingDate: m.meetingDate, status: m.status || '', count: _emCount(m), hits: [...new Set(hits.map(h => String(h).trim()).filter(Boolean))].slice(0, 4).map(h => h.slice(0, 220)) });
        if (out.length >= 80) break;
    }
    return out;
});


// ================= Treasurer: budget and planned expenses (Kevin's order 3, Dec 3 2026) =================
// A year's budget (lines in and out, carryover) and a month's planned expenses with a running balance. These are plans,
// never actual money: they are kept apart from the P&L months (MoneyBook kind 'budget'), and saving adds a new row, so every
// earlier version is kept. Same gate as the rest of the Treasurer page.
function _bgOut(r) { return { _id: r._id, type: r.type === 'plan' ? 'plan' : 'budget', year: r.year || null, period: r.period || '', title: r.title || '', opening: r.opening == null ? null : Number(r.opening), lines: (r.lines || []).map(l => ({ label: String(l.label || ''), amount: Number(l.amount) || 0, note: String(l.note || ''), flag: String(l.flag || '') })), source: r.source || '', note: r.note || '', by: r.by || '', savedAt: r.savedAt || r._createdDate }; }
export const boardBudget = webMethod(Permissions.SiteMember, async () => {
    await _trGate();
    const rows = await ALL(wixData.query('MoneyBook').eq('organizationId', ORG).eq('kind', 'budget').descending('_createdDate'));
    const seen = new Set(), out = [];
    for (const r of rows) { const k = (r.type === 'plan' ? 'plan:' + r.period : 'budget:' + r.year); if (seen.has(k)) continue; seen.add(k); out.push(_bgOut(r)); }
    out.sort((a, b) => (a.type === b.type ? String(b.year || b.period).localeCompare(String(a.year || a.period)) : a.type === 'plan' ? -1 : 1));
    // P1 item 7 (Dec 5 2026): a year's budget shows to members in MGA Business only while "Show to members" is on.
    const shown = shownYears(await ALL(wixData.query('MoneyBook').eq('organizationId', ORG).eq('kind', 'budget-show').descending('_createdDate')).catch(() => []));
    for (const x of out) if (x.type === 'budget') x.show = !!shown[x.year];
    return { list: out.slice(0, 24) };
});
/** d: { type: 'budget' | 'plan', year (budget) or period 'YYYY-MM' (plan), title, opening, note, lines: [{ label, amount, note }] }. Money out is a negative amount. */
export const boardBudgetSave = webMethod(Permissions.SiteMember, async (d) => {
    const g = await _trGate(); _vaNoWrite(g.m);
    d = d || {};
    const type = d.type === 'plan' ? 'plan' : 'budget';
    const year = Number(d.year) || null, period = String(d.period || '');
    if (type === 'budget' && !(year >= 2020 && year <= 2100)) throw new Error('Pick the year this budget is for.');
    if (type === 'plan' && !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('Pick the month this plan is for.');
    const lines = [].concat(d.lines || []).slice(0, 80).map(l => ({ label: String((l && l.label) || '').trim().slice(0, 120), amount: _trNum(l && l.amount), note: String((l && l.note) || '').trim().slice(0, 200), flag: String((l && l.flag) || '').slice(0, 200) })).filter(l => l.label);
    if (!lines.length) throw new Error('Add at least one line.');
    if (lines.some(l => l.amount === null)) throw new Error('Every line needs an amount (use a minus sign or brackets for money going out).');
    const row = await wixData.insert('MoneyBook', { organizationId: ORG, kind: 'budget', type, year: type === 'budget' ? year : null, period: type === 'plan' ? period : '', title: String(d.title || '').slice(0, 120), opening: d.opening === '' || d.opening == null ? null : _trNum(d.opening), lines, note: String(d.note || '').slice(0, 600), source: String(d.source || 'treasurer page').slice(0, 160), by: g.name, savedAt: new Date() }, SA);
    if (g.own) await ownerAudit('Treasurer: ' + (type === 'plan' ? 'planned expenses' : 'budget') + ' saved', ORG, type === 'plan' ? period : String(year), '');
    return { ok: true, row: _bgOut(row) };
});

/** P1 item 7 (Dec 5 2026): "Show to members" for one year's budget (starts off). Each switch adds a row, newest wins. */
export const boardBudgetShow = webMethod(Permissions.SiteMember, async (year, on) => {
    const g = await _trGate(); _vaNoWrite(g.m);
    year = Number(year);
    if (!(year >= 2020 && year <= 2100)) throw new Error('Pick the budget year.');
    const has = await wixData.query('MoneyBook').eq('organizationId', ORG).eq('kind', 'budget').eq('year', year).count(SA).catch(() => 0);
    if (!has) throw new Error('There is no ' + year + ' budget to show.');
    await wixData.insert('MoneyBook', { organizationId: ORG, kind: 'budget-show', year, on: !!on, by: g.name, at: new Date() }, SA);
    if (g.own) await ownerAudit('Treasurer: budget ' + (on ? 'shown to' : 'hidden from') + ' members', ORG, String(year), '');
    return { ok: true, year, show: !!on };
});

// ---- Sterling queue S-004 (Dec 5 2026): MGA Business documents (statements, agendas, minutes, other papers) ----
// MoneyBook rows of kind 'bizdoc'. Statements are filed by the money area, the rest by the minutes area (boardAreas, as
// for the Treasurer and Minutes pages). Every document starts hidden from members; "Show to members" switches it.
// Take down hides it for good from both lists; nothing is deleted. Members read it through mgaBusiness (mga.web.js).
async function _bizGate(section) {
    const m = await admin(); _vaNoWrite(m);
    const area = bizArea(section);
    if (!canDo(m, area)) throw new Error(`🔒 ${m.boardTitle || 'Your board role'} can't change ${AREA_LABEL[area] || 'this'}. Kurt can change what each officer handles on the Board & roles page.`);
    return { m, name: `${m.firstName || ''} ${m.lastName || ''}`.trim(), own: _OWN_ROWS.has(m) };
}
async function _bizUrl(r) {
    if (!r.fileUrl) return r.url || '';
    try { return await mediaManager.getDownloadUrl(r.fileUrl, 600, r.fileName || undefined); } catch (e) { return r.url || ''; }
}
const _bizOut = async r => ({ _id: r._id, section: bizSection(r.section), title: r.title, date: r.date, year: r.year, note: r.note || '', fileName: r.fileName || '', hasFile: !!r.fileUrl, link: r.fileUrl ? '' : (r.url || ''), open: await _bizUrl(r), minutesId: r.minutesId || '', show: r.show === true, by: r.by || '', at: r.at || null, showBy: r.showBy || '', showAt: r.showAt || null });
async function _bizRow(id) {
    const r = await wixData.get('MoneyBook', String(id || ''), SA).catch(() => null);
    if (!r || r.kind !== BIZ_KIND || r.organizationId !== ORG || r.removed) throw new Error('That document is not there any more.');
    return r;
}
/** The board's MGA Business list (read only, any board officer). */
// ---- How-to videos (Kevin, Dec 15 2026): the board's how-to videos on MGA Admin, board members only (admin() checks it on
// the server: a member who is not on the board gets "Board admins only." and never a link). Files: backend/howToMedia.js.
export const boardHowTo = webMethod(Permissions.SiteMember, async () => {
    await admin('boardHowTo');
    return _howToList('board');
});
/** A link (good for two hours) to play one board video. */
export const boardHowToLink = webMethod(Permissions.SiteMember, async (key) => {
    await admin('boardHowToLink');
    key = String(key || '');
    if (!_HOWTO_BOARD.some(v => v.key === key)) throw new Error('That video is not on the site.');
    return _howToLink('board', key);
});
export const boardBizDocs = webMethod(Permissions.SiteMember, async () => {
    const m = await admin('boardBizDocs');
    const [rows, minutes, shows] = await Promise.all([
        ALL(wixData.query('MoneyBook').eq('organizationId', ORG).eq('kind', BIZ_KIND).descending('date')).catch(() => []),
        ALL(wixData.query('Minutes').eq('organizationId', ORG).descending('meetingDate')).catch(() => []),
        ALL(wixData.query('MoneyBook').eq('organizationId', ORG).eq('kind', 'budget-show').descending('_createdDate')).catch(() => [])
    ]);
    const docs = await Promise.all(rows.filter(r => !r.removed).map(_bizOut));
    const meetings = minutes.filter(x => finalMinutesText(x.notes)).slice(0, 40).map(x => ({ _id: x._id, title: x.title || 'Board meeting', date: x.meetingDate ? new Date(x.meetingDate).toISOString().slice(0, 10) : '' }));
    const on = shownYears(shows);
    return { sections: BIZ_SECTIONS.map(s => ({ key: s.key, label: s.label, canEdit: !_VA_ROWS.has(m) && canDo(m, s.area) })), docs, meetings, budgetsShown: Object.keys(on).filter(y => on[y]).map(Number).sort((a, b) => b - a) };
});
/** Upload one document file (PDF, Word, Excel, CSV, text or a picture), up to 12 MB. Returns { fileUrl, name } for boardBizDocSave. */
export const boardBizFile = webMethod(Permissions.SiteMember, async (section, name, mime, base64) => {
    await _bizGate(section);
    mime = String(mime || '');
    if (!/^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet)|application\/vnd\.ms-excel|text\/(plain|csv)|image\/(jpeg|png|webp|gif))$/.test(mime)) throw new Error('Use a PDF, Word, Excel, CSV or text file, or a picture.');
    const buf = Buffer.from(String(base64 || ''), 'base64');
    if (!buf.length) throw new Error('That file is empty.');
    if (buf.length > 12e6) throw new Error('That file is over 12 MB. Paste a link to it instead.');
    const clean = String(name || 'file').replace(/[^\w.-]+/g, '-');
    const up = await mediaManager.upload('/MGA business', buf, clean, { mediaOptions: { mimeType: mime, mediaType: /^image\//.test(mime) ? 'image' : 'document' }, metadataOptions: { isPrivate: false, isVisitorUpload: false } });
    return { fileUrl: up.fileUrl, name: String(name || clean).slice(0, 160) };
});
/** File a new document or change one (d._id). It starts hidden from members. */
export const boardBizDocSave = webMethod(Permissions.SiteMember, async (d) => {
    d = d || {};
    const c = cleanBizDoc(d);
    const g = await _bizGate(c.section);
    if (c.minutesId) { const mr = await wixData.get('Minutes', c.minutesId, SA).catch(() => null); if (!mr || mr.organizationId !== ORG || !finalMinutesText(mr.notes)) throw new Error('That meeting has no final minutes yet (build them on its Minutes page first).'); }
    let row;
    if (d._id) {
        const r = await _bizRow(d._id);
        if (bizArea(r.section) !== bizArea(c.section)) await _bizGate(r.section);
        Object.assign(r, c, { editedBy: g.name, editedAt: new Date() });
        row = await wixData.update('MoneyBook', r, SA);
    } else row = await wixData.insert('MoneyBook', Object.assign({ organizationId: ORG, kind: BIZ_KIND, show: false, removed: false, by: g.name, at: new Date() }, c), SA);
    if (g.own) await ownerAudit('MGA Business: document ' + (d._id ? 'changed' : 'filed'), ORG, c.title, '');
    return { ok: true, doc: await _bizOut(row) };
});
/** "Show to members" on or off for one document. */
export const boardBizDocShow = webMethod(Permissions.SiteMember, async (id, on) => {
    const r = await _bizRow(id);
    const g = await _bizGate(r.section);
    r.show = !!on; r.showBy = g.name; r.showAt = new Date();
    r.log = [].concat(r.log || []).slice(-40).concat([{ show: !!on, by: g.name, at: new Date() }]);
    const row = await wixData.update('MoneyBook', r, SA);
    if (g.own) await ownerAudit('MGA Business: document ' + (on ? 'shown to' : 'hidden from') + ' members', ORG, r.title, '');
    return { ok: true, doc: await _bizOut(row) };
});
/** Take a document down: hidden from members and from this list. The row and the file are kept. */
export const boardBizDocTakeDown = webMethod(Permissions.SiteMember, async (id) => {
    const r = await _bizRow(id);
    const g = await _bizGate(r.section);
    r.removed = true; r.show = false; r.removedBy = g.name; r.removedAt = new Date();
    await wixData.update('MoneyBook', r, SA);
    if (g.own) await ownerAudit('MGA Business: document taken down', ORG, r.title, '');
    return { ok: true };
});

// ---- Last year's same event beside each draft (Kevin, Dec 3 2026: the board fills in the blanks of the 2027 drafts) ----
// Read only. For every draft event: the event of the season before with the same name (else the same id ending, else the
// closest name), its date, format, entry fee and field limit as they are on file, and how many played (entries, else results).
// Nothing is guessed: a value that is not on file comes back null.
const _lyYear = e => Number(e.season) || (e.startDate ? new Date(e.startDate).getUTCFullYear() : 0);
const _lyNorm = t => String(t || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const _lyWords = t => _lyNorm(t).split(' ').filter(w => w.length > 2 && !['the', 'and', 'mga', 'scc', 'sterling', 'man', 'person', 'club', 'classic', 'championship'].includes(w));
function _lyMatch(ev, prev, taken) {
    const n = _lyNorm(ev.title); let m = prev.filter(p => _lyNorm(p.title) === n);
    if (m.length === 1) return m[0];
    const tail = String(ev._id || '').replace(/^\d{4}-/, '');
    if (/^\d{4}-/.test(String(ev._id || ''))) { m = prev.filter(p => String(p._id || '').replace(/^\d{4}-/, '') === tail); if (m.length === 1) return m[0]; }
    const w = _lyWords(ev.title); if (!w.length) return null;
    const scored = prev.filter(p => !(taken && taken[p._id])).map(p => { const pw = _lyWords(p.title); return { p, s: w.filter(x => pw.includes(x)).length, of: Math.max(w.length, pw.length) }; }).filter(x => x.s >= 2 && x.s * 2 >= x.of).sort((a, b) => b.s / b.of - a.s / a.of);
    if (!scored.length || (scored[1] && scored[1].s / scored[1].of === scored[0].s / scored[0].of)) return null;
    return scored[0].p;
}
/** P4 item 20 (Sterling MGA board plan, Dec 5 2026): the newest handicap load (Handicaps row asOf) for the board's
 *  Handicaps screen line "Handicaps loaded <date>". Read only (area view). */
export const boardHandicapsLoaded = webMethod(Permissions.SiteMember, async () => {
    await admin('boardHandicapsLoaded');
    const r = await wixData.query('Handicaps').eq('organizationId', ORG).descending('asOf').limit(1).find(SA);
    const h = r.items[0];
    return h ? { asOf: h.asOf || h._createdDate || null, source: h.source || '' } : { asOf: null, source: '' };
});
/* ---------- Closest to the hole (Sterling MGA board plan P2, Santa's Revenge trial Dec 12 2026) ----------
   The event's side-games text names the holes and the prize; the board picks the winning team (or player) per hole.
   One SidePrizes row per hole (type 'Closest to the pin'), which the members' results page, the board's posted
   results and the winnings sign-out sheet already show. Publishing results does not touch these rows. */
async function _ctpEvent(eventId) {
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev || ev.organizationId !== ORG) throw new Error('Event not found.');
    return ev;
}
export const boardCtp = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardCtp');
    const ev = await _ctpEvent(eventId);
    const [entries, side] = await Promise.all([ALL(wixData.query('Entries').eq('eventId', ev._id)), ALL(wixData.query('SidePrizes').eq('eventId', ev._id))]);
    const set = ctpOf(ev);
    const saved = side.filter(x => x.type === CTP_TYPE).sort((a, b) => (a.hole || 0) - (b.hole || 0))
        .map(x => ({ hole: x.hole, unit: x.unitKey || '', names: x.winnerNames || '', amount: x.amount ?? null, note: x.note || '' }));
    return { title: ev.title, teamEvent: (ev.teamSize || 1) > 1, sideGames: (ev.details || {}).sideGames || '', holes: set.holes, amount: set.amount, units: ctpUnits(entries).map(u => ({ key: u.key, label: u.label, flight: u.flight })), saved };
});
export const boardCtpSave = webMethod(Permissions.SiteMember, async (eventId, list) => {
    await admin('boardCtpSave');
    const ev = await _ctpEvent(eventId);
    const entries = await ALL(wixData.query('Entries').eq('eventId', ev._id));
    const rows = ctpRows(list, ctpUnits(entries), { orgId: ORG, eventId: ev._id });
    const old = (await ALL(wixData.query('SidePrizes').eq('eventId', ev._id))).filter(x => x.type === CTP_TYPE);
    for (const o of old) await wixData.remove('SidePrizes', o._id, SA);
    if (rows.length) await wixData.bulkInsert('SidePrizes', rows, SA);
    return { saved: rows.length, rows: rows.map(r => ({ hole: r.hole, names: r.winnerNames, amount: r.amount })) };
});
export const boardLastYear = webMethod(Permissions.SiteMember, async () => {
    await admin('boardLastYear');
    const events = await ALL(wixData.query('Events').eq('organizationId', ORG));
    const drafts = events.filter(e => String(e.status || '').toLowerCase() === 'draft');
    const pairs = {}; const need = {};
    for (const d of drafts) {
        const y = _lyYear(d); if (!y) continue;
        const prev = events.filter(p => p._id !== d._id && _lyYear(p) === y - 1 && !/^practice/i.test(String(p.title || '')));
        const names = {}; events.forEach(o => { if (o._id !== d._id && _lyYear(o) === y) names[_lyNorm(o.title)] = 1; });
        const taken = {}; prev.forEach(p => { if (names[_lyNorm(p.title)]) taken[p._id] = 1; }); // last year's events that another event of this season already carries by name
        const m = _lyMatch(d, prev, taken); pairs[d._id] = m ? m._id : null; if (m) need[m._id] = m;
    }
    const info = {};
    await Promise.all(Object.keys(need).map(async id => {
        const p = need[id];
        const [entered, results] = await Promise.all([
            wixData.query('Entries').eq('eventId', id).eq('status', 'entered').count(SA).catch(() => 0),
            ALL(wixData.query('Results').eq('eventId', id)).catch(() => []),
        ]);
        const played = new Set(results.filter(r => String(r.status || 'played') === 'played').map(r => r.memberId || r.playerName)).size;
        info[id] = { _id: id, title: p.title || '', season: _lyYear(p), startDate: p.startDate || null, endDate: p.endDate || null, format: p.format || null,
            entryFee: (p.entryFee === undefined || p.entryFee === null || p.entryFee === '') ? null : p.entryFee,
            fieldLimit: (p.fieldLimit === undefined || p.fieldLimit === null || p.fieldLimit === '') ? null : p.fieldLimit,
            teamSize: p.teamSize || null, entered: entered || 0, played: played || 0 };
    }));
    const out = {};
    for (const d of drafts) if (d._id in pairs) out[d._id] = { season: _lyYear(d) - 1, last: pairs[d._id] ? info[pairs[d._id]] : null };
    return out;
});

// ---------- Sterling member list for open events (Kevin, Dec 3 2026) ----------
// Sterling Country Club members who are not in the MGA. A member signing up for an open team event can pick one as a partner
// (mga.web.js openPartnerOptions / signUp read the same rows). Kept as roster rows under organizationId 'sterling-club', never
// mixed into the MGA roster. Nothing is deleted here: "Take off the list" sets active to false, and the row can be put back.
const CLUB_LIST_ORG = 'sterling-club';
const _clType = v => String(v == null ? '' : v).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const _clMail = v => { const e = String(v == null ? '' : v).trim().toLowerCase().slice(0, 120); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; };
const _clName = v => String(v == null ? '' : v).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const _clKey = (f, l) => (String(l || '') + '|' + String(f || '')).toLowerCase().replace(/[^a-z|]/g, '');
function _clIndex(v) { // '' -> null (no index on file); a number from -10 to 54; anything else -> NaN
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(String(v).trim().replace(/^\+/, '-'));
    return Number.isFinite(n) && n >= -10 && n <= 54 ? Math.round(n * 10) / 10 : NaN;
}
const _clRow = (c, inMga) => ({ _id: c._id, firstName: c.firstName || '', lastName: c.lastName || '', index: c.index === undefined || c.index === null || c.index === '' ? null : c.index, active: c.active !== false,
    memberType: c.memberType || '', eligible: c.memberType ? typeEligible(c.memberType) : null, inMga: !!inMga });
async function _clAll() {
    const [rows, inMga] = await Promise.all([ALL(wixData.query('Members').eq('organizationId', CLUB_LIST_ORG)), rosterMatcher(ORG)]);
    return rows.map(c => _clRow(c, inMga(c))).sort((a, b) => (a.lastName + ' ' + a.firstName).toLowerCase().localeCompare((b.lastName + ' ' + b.firstName).toLowerCase()));
}
/** The Sterling (non-MGA) member list, with the people taken off it. */
export const boardClubList = webMethod(Permissions.SiteMember, async () => {
    const m = await admin('boardClubList');
    if (!usesClubList(ORG)) throw new Error('The club member list is for Sterling groups only.');
    return { rows: await _clAll(), canEdit: canDo(m, 'events') && !_VA_ROWS.has(m) };
});
/** Adds names ({ add: [{ firstName, lastName, index }] }) or changes one row ({ row: { _id, firstName, lastName, index, active } }). */
/** P4 item 19 (Sterling MGA board plan, Dec 5 2026): board-only roster check. The active Sterling MGA roster against the
 *  club's member list: not on the club's list, a name that differs, a club type that cannot join, a club status that is
 *  not active, no GHIN number. Read only: no member row is changed; the board decides each one. */
export const boardRosterCheck = webMethod(Permissions.SiteMember, async () => {
    await admin('boardRosterCheck');
    if (!usesClubList(ORG)) throw new Error('The roster check is for Sterling groups only.');
    const [roster, club] = await Promise.all([ALL(wixData.query('Members').eq('organizationId', ORG)), ALL(wixData.query('Members').eq('organizationId', CLUB_LIST_ORG))]);
    const r = rosterCheck(roster, club, { sameName: _clSameName, lastKey: _clLastKey, typeEligible });
    return { ...r, at: new Date() };
});
/** Sterling queue S-012 (Kevin, Dec 8 2026): "Sign-up stats" for board meetings, read only (area view).
 *  Old sterlingmga.org events (2009-2026) come from CMS collection SignupStats (loaded insert-only by
 *  scripts/old-site-signup-stats/load.mjs); Birdie Board Solutions events from their own Entries rows (signedUpAt).
 *  opts.view: 'home' (families, seasons, recent events) | 'family' {family} | 'old' {id} | 'event' {id} | 'season' {season} | 'members' {q} */
async function _ssOldEvents() { return ALL(wixData.query('SignupStats').eq('kind', 'event').eq('organizationId', ORG)); }
async function _ssPdfOf() {
    const evs = await ALL(wixData.query('Events').eq('organizationId', ORG).isNotEmpty('resultsPdf'));
    const m = new Map(evs.map(e => [e._id, e.resultsPdf]));
    return id => (id && m.get(id)) || null;
}
async function _ssBbsEvents() { // this site's own MGA events that have sign-ups (not the old-site imports)
    const evs = await ALL(wixData.query('Events').eq('organizationId', ORG).ne('oldSite', true));
    return evs.filter(e => !String(e._id).startsWith('old-') && e.status !== 'cancelled');
}
const _ssDay = d => { const x = d ? new Date(d) : null; return x && !isNaN(x) ? x.toISOString().slice(0, 10) : ''; };
export const boardSignupStats = webMethod(Permissions.SiteMember, async (opts) => {
    await admin('boardSignupStats');
    opts = opts || {};
    const view = String(opts.view || 'home');
    if (view === 'home') {
        const [olds, seasons, bbs] = await Promise.all([_ssOldEvents(), ALL(wixData.query('SignupStats').eq('kind', 'season').eq('organizationId', ORG)), _ssBbsEvents()]);
        const fams = familyList(olds);
        const names = fams.map(f => f.family);
        const now = Date.now();
        const recent = bbs.filter(e => e.startDate && new Date(e.startDate) <= new Date(now + 400 * 864e5))
            .sort((a, b) => new Date(b.startDate) - new Date(a.startDate)).slice(0, 40)
            .map(e => ({ id: e._id, title: e.title, date: _ssDay(e.startDate), family: familyOf(e.title, names), status: e.status || '' }));
        for (const f of fams) f.bbs = recent.filter(r => r.family === f.family).length;
        return { families: fams, seasons: seasonList(seasons).map(s => ({ season: s.season, players: s.players, events: s.events })), recent, loaded: olds.length > 0 };
    }
    if (view === 'family') {
        const family = String(opts.family || '');
        const [olds, pdfOf, bbs] = await Promise.all([_ssOldEvents(), _ssPdfOf(), _ssBbsEvents()]);
        const names = familyList(olds).map(f => f.family);
        const years = familyYears(olds, family, pdfOf).map(y => ({ ...y, shopSignUps: y.shopSignUps.length, cancellations: y.cancellations.length, noShows: y.noShows.length, walkIns: y.walkIns.length, otherProblems: y.otherProblems.length }));
        const ours = bbs.filter(e => familyOf(e.title, names) === family).sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
        const counts = await Promise.all(ours.map(e => wixData.query('Entries').eq('eventId', e._id).ne('status', 'cancelled').count(SA).catch(() => null)));
        return { family, years, bbs: ours.map((e, i) => ({ id: e._id, title: e.title, date: _ssDay(e.startDate), players: counts[i], status: e.status || '', resultsPdf: e.resultsPdf || null })) };
    }
    if (view === 'old') {
        const r = (await wixData.query('SignupStats').eq('kind', 'event').eq('key', String(opts.id || '')).limit(1).find(SA)).items[0];
        if (!r) throw new Error('That event is not in the old site statistics.');
        const pdfOf = await _ssPdfOf();
        return oldEventRow(r, pdfOf((r.data || {}).oldResultsId));
    }
    if (view === 'event') {
        const ev = await wixData.get('Events', String(opts.id || ''), SA).catch(() => null);
        if (!ev || ev.organizationId !== ORG) throw new Error('Event not found.');
        const entries = await ALL(wixData.query('Entries').eq('eventId', ev._id));
        return { id: ev._id, title: ev.title, date: _ssDay(ev.startDate), status: ev.status || '', resultsPdf: ev.resultsPdf || null, timeline: signupTimeline(ev, entries) };
    }
    if (view === 'season') {
        const r = (await wixData.query('SignupStats').eq('kind', 'season').eq('season', Number(opts.season)).limit(1).find(SA)).items[0];
        if (!r) throw new Error('No statistics for that season.');
        const olds = await ALL(wixData.query('SignupStats').eq('kind', 'event').eq('season', Number(opts.season)));
        const s = seasonList([r])[0];
        return { ...s, eventList: olds.map(o => oldEventRow(o)).sort((a, b) => (a.date < b.date ? -1 : 1)).map(o => ({ id: o.id, date: o.date, title: o.title, players: o.players, web: o.web, proShop: o.proShop, onlyInTotals: o.onlyInTotals })) };
    }
    if (view === 'members') {
        const words = String(opts.q || '').trim().split(/\s+/).filter(Boolean);
        if (!words.length) return { rows: [] };
        const longest = words.slice().sort((a, b) => b.length - a.length)[0];
        const rows = await ALL(wixData.query('SignupStats').eq('kind', 'member').contains('name', longest));
        return { rows: memberSearch(rows, words.join(' ')) };
    }
    throw new Error('Unknown view.');
});
export const boardClubListSave = webMethod(Permissions.SiteMember, async (data) => {
    const m = await admin('boardClubListSave'); _vaNoWrite(m);
    if (!usesClubList(ORG)) throw new Error('The club member list is for Sterling groups only.');
    data = data || {};
    const by = [m.firstName, m.lastName].filter(Boolean).join(' ');
    const have = await ALL(wixData.query('Members').eq('organizationId', CLUB_LIST_ORG));
    const out = { added: 0, already: [], bad: [], changed: 0, updated: 0 };
    if (Array.isArray(data.add)) {
        if (data.add.length > 800) throw new Error('That is more than 800 names. Load the list in two parts.');
        const keys = new Map(have.map(c => [_clKey(c.firstName, c.lastName), c]));
        const rows = [], upd = [];
        for (const a of data.add) {
            const firstName = _clName(a && a.firstName), lastName = _clName(a && a.lastName), index = _clIndex(a && a.index);
            if (!firstName || !lastName || Number.isNaN(index)) { out.bad.push([firstName, lastName].filter(Boolean).join(' ') || '(no name)'); continue; }
            const k = _clKey(firstName, lastName);
            const memberType = _clType(a && a.memberType), memberStatus = _clType(a && a.memberStatus), clubEmail = _clMail(a && a.email);
            if (keys.has(k)) {
                // Already on the list: a newer club file still brings his membership type, status and email up to date.
                const c = keys.get(k);
                if (c && c._id && ((memberType && memberType !== (c.memberType || '')) || (memberStatus && memberStatus !== (c.memberStatus || '')) || (clubEmail && clubEmail !== (c.clubEmail || '')))) {
                    upd.push(Object.assign({}, c, { memberType: memberType || c.memberType || '', memberStatus: memberStatus || c.memberStatus || '', clubEmail: clubEmail || c.clubEmail || '', clubListBy: by, clubListAt: new Date() }));
                    keys.set(k, null);
                } else out.already.push(firstName + ' ' + lastName);
                continue;
            }
            keys.set(k, null);
            rows.push({ organizationId: CLUB_LIST_ORG, firstName, lastName, index, active: true, role: 'club member', memberType, memberStatus, clubEmail, clubListBy: by, clubListAt: new Date() });
        }
        for (let i = 0; i < rows.length; i += 200) await wixData.bulkInsert('Members', rows.slice(i, i + 200), SA);
        for (let i = 0; i < upd.length; i += 200) await wixData.bulkUpdate('Members', upd.slice(i, i + 200), SA);
        out.added = rows.length; out.updated = upd.length;
    }
    if (data.row && data.row._id) {
        const c = have.find(x => x._id === String(data.row._id));
        if (!c) throw new Error('That name is not on the Sterling member list any more. Open the list again.');
        const firstName = _clName(data.row.firstName), lastName = _clName(data.row.lastName), index = _clIndex(data.row.index);
        if (!firstName || !lastName) throw new Error('Type a first name and a last name.');
        if (Number.isNaN(index)) throw new Error('Type the Handicap Index as a number, like 12.4, or leave it empty.');
        const k = _clKey(firstName, lastName);
        if (have.some(x => x._id !== c._id && _clKey(x.firstName, x.lastName) === k)) throw new Error(firstName + ' ' + lastName + ' is already on the list.');
        await wixData.update('Members', Object.assign({}, c, { firstName, lastName, index, active: data.row.active !== false, clubListBy: by, clubListAt: new Date() }), SA);
        out.changed = 1;
    }
    out.rows = await _clAll();
    return out;
});


// ---- P1 item 6 part 2 (Sterling MGA board plan, Dec 5 2026): Birthday and default tee on the board's member row; gold-tee offers ----
// Birthdays are shown to the board only (and to the member on his own My Account), never to other members.
function _gtBd(v) {
    if (!v) return '';
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
    const d = new Date(v); return isNaN(d) ? '' : d.toISOString().slice(0, 10);
}
function _gtBdCheck(v) {
    if (v === '' || v === null || v === undefined) return { ok: true, value: null };
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return { ok: false };
    const y = +m[1], mo = +m[2], d = +m[3], dt = new Date(Date.UTC(y, mo - 1, d)), now = new Date().getUTCFullYear();
    if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d || y < now - 110 || y > now - 10) return { ok: false };
    return { ok: true, value: m[0] };
}
async function _gtMember(id) {
    const m = await wixData.get('Members', String(id || ''), SA).catch(() => null);
    if (!m || m.organizationId !== ORG) throw new Error('Sterling MGA member not found.');
    return m;
}
function _gtRow(m, today) {
    const bd = _gtBd(m.birthdate), mm = { ...m, birthdate: bd };
    const due = goldOfferDue(mm, today);
    return { id: m._id, name: lastFirst(m), firstName: m.firstName || '', birthdate: bd, age: bd ? ageOn(bd, today) : null, tee: m.chosenTee || 'White',
        tees: teeChoices(mm, today), goldOffer: m.goldOffer && m.goldOffer.answer ? { answer: m.goldOffer.answer, at: m.goldOffer.at || null, by: m.goldOffer.byName || '' } : null,
        due: due ? { turns65: due.turns65, days: due.days } : null, email: m.email || '', active: m.active !== false };
}
/** /board Today: members whose gold-tee offer is due (20 days before 65 until the board answers), each with an email draft. */
export const boardGoldTees = webMethod(Permissions.SiteMember, async () => {
    await admin('boardGoldTees');
    const today = centralToday();
    const [rows, org] = await Promise.all([ALL(wixData.query('Members').eq('organizationId', ORG).isNotEmpty('birthdate')), orgOf(ORG)]);
    const due = rows.filter(m => m.active !== false).map(m => _gtRow(m, today)).filter(r => r.due).sort((a, b) => a.due.days - b.due.days || a.name.localeCompare(b.name));
    return { due: due.map(r => ({ ...r, draft: goldOfferDraft(r, r.due.turns65, org && org.title) })) };
});
/** The board's member row: Birthday and default tee (opened from Field → Add a member's search, or the gold-tee list). */
export const boardMemberTee = webMethod(Permissions.SiteMember, async (id) => {
    await admin('boardMemberTee');
    return _gtRow(await _gtMember(id), centralToday());
});
export const boardMemberTeeSave = webMethod(Permissions.SiteMember, async (id, patch) => {
    const me = await admin('boardMemberTeeSave'); _vaNoWrite(me);
    const m = await _gtMember(id), today = centralToday();
    patch = patch || {};
    if ('birthdate' in patch) { const b = _gtBdCheck(patch.birthdate); if (!b.ok) throw new Error('Please check the birthday (month, day and year).'); m.birthdate = b.value; }
    if ('tee' in patch) {
        const t = String(patch.tee || '').trim(), ok = teeChoices({ ...m, birthdate: _gtBd(m.birthdate) }, today);
        const pick = ok.find(x => x.toLowerCase() === t.toLowerCase());
        if (!pick) throw new Error(`${t || 'That tee'} is not open to this member (${ok.join(', ')}).`);
        m.chosenTee = pick;
    }
    const saved = await wixData.update('Members', m, SA);
    return _gtRow(saved, today);
});
// ---- Sterling queue S-006 item 4 (Kevin, Dec 7 2026: "On the admin side we should be able to type in the manual adjustment") ----
// The board's handicap adjustment on a member's latest Handicaps row (fields adjustment / adjustmentNote, already used by
// handicapOnTee / tournamentHandicap everywhere: Plays to = the lower of Course and MGA Tournament, plus the adjustment).
// A whole number of strokes -10..+10 picked from a list; who and when are kept on the row (adjustmentBy, adjustmentAt,
// adjustmentLog). The check is here (area handicaps), never in the page. Nothing else on the row changes.
const _HADJ_LOG = 20;
async function _hadjView(m) {
    const h = (await wixData.query('Handicaps').eq('memberId', m._id).descending('asOf').limit(1).find(SA)).items[0] || null;
    const allTees = await ALL(wixData.query('Tees').eq('courseId', 'sterling')).catch(() => []);
    const base = baseTee(allTees, m.chosenTee, 'sterling');
    const n = h && base ? handicapOnTee(h.index ?? null, h.competitionHandicap ?? null, h.adjustment || 0, base, base) : null;
    return { id: m._id, name: `${m.firstName || ''} ${m.lastName || ''}`.trim(), hasRow: !!h, tee: base ? base.title : null,
        index: h ? h.index ?? null : null, ch: n ? n.ch : null, comp: n ? n.comp : (h ? h.competitionHandicap ?? null : null), play: n ? n.play : null,
        adjustment: h ? Number(h.adjustment) || 0 : 0, note: h ? h.adjustmentNote || '' : '', by: h ? h.adjustmentByName || '' : '', at: h ? h.adjustmentAt || null : null,
        asOf: h ? h.asOf || null : null };
}
export const boardHcpAdjust = webMethod(Permissions.SiteMember, async (id) => {
    await admin('boardHcpAdjust');
    return _hadjView(await _gtMember(id));
});
export const boardHcpAdjustSave = webMethod(Permissions.SiteMember, async (id, adj, note) => {
    const me = await admin('boardHcpAdjustSave'); _vaNoWrite(me);
    const a = Number(adj);
    if (!Number.isInteger(a) || a < -10 || a > 10) throw new Error('Pick an adjustment from -10 to +10 strokes (0 = none).');
    const why = String(note || '').trim().slice(0, 140);
    const m = await _gtMember(id);
    const h = (await wixData.query('Handicaps').eq('memberId', m._id).descending('asOf').limit(1).find(SA)).items[0];
    if (!h) throw new Error('No handicap is on file for this member yet, so there is nothing to adjust. Load the handicaps first.');
    const byName = `${me.firstName || ''} ${me.lastName || ''}`.trim();
    const was = Number(h.adjustment) || 0;
    const at = new Date().toISOString();
    h.adjustment = a; h.adjustmentNote = a ? why : ''; h.adjustmentBy = me._id; h.adjustmentByName = byName; h.adjustmentAt = at;
    h.adjustmentLog = [{ at, by: me._id, byName, from: was, to: a, note: why }].concat(Array.isArray(h.adjustmentLog) ? h.adjustmentLog : []).slice(0, _HADJ_LOG);
    await wixData.update('Handicaps', h, SA);
    await auditIfOwner('Handicap adjustment', ORG, `${m.firstName || ''} ${m.lastName || ''}: ${was} -> ${a}${why ? ' (' + why + ')' : ''}`, '');
    return _hadjView(m);
});
/** Yes: his default tee becomes Gold. Not now: the line leaves Today; the board can still change his tee on his member row. */
export const boardGoldAnswer = webMethod(Permissions.SiteMember, async (id, answer) => {
    const me = await admin('boardGoldAnswer'); _vaNoWrite(me);
    if (!['yes', 'no'].includes(answer)) throw new Error('Answer yes or no.');
    const m = await _gtMember(id);
    m.goldOffer = { answer, at: new Date().toISOString(), by: me._id, byName: `${me.firstName || ''} ${me.lastName || ''}`.trim() };
    if (answer === 'yes') m.chosenTee = 'Gold';
    const saved = await wixData.update('Members', m, SA);
    return _gtRow(saved, centralToday());
});

/* ---------- The board's step list for an event (Kevin, Dec 29 2026: "Build it", as a test copy) ----------
   Who may press what, the trial that emails no one, and the emails to the board: backend/eventSteps.js and eventStepsStore.js.
   as: only for the platform owner during the trial, to press a job as the person whose job it is. */
export const boardSteps = webMethod(Permissions.SiteMember, async (eventId, as) => { const me = await admin('boardSteps'); return _stFor(eventId, ORG, me, _OWN_ROWS.has(me), as); });
export const boardStepDo = webMethod(Permissions.SiteMember, async (eventId, p, as) => { const me = await admin('boardStepDo'); return _stPress(eventId, ORG, me, _OWN_ROWS.has(me), as, p); });
export const boardStepsReset = webMethod(Permissions.SiteMember, async (eventId) => { const me = await admin('boardStepsReset'); return _stReset(eventId, ORG, _OWN_ROWS.has(me)); });

// ---- P1 item 9 (Sterling MGA board plan, Dec 5 2026): test sign-up messages with sample members ----
// Two made-up sample members (never real ones): what Sign Up shows them (signupTestPreview in mga.web.js) and every message
// the event has for players, as they would read it (each player's handicap notice filled with sample numbers). Read only:
// the event's stored messages are read, never written; nothing is sent.
const _SU_SAMPLE = [{ firstName: 'Sample', tee: 'White', rating: null, slope: null, index: 12.4, courseHandicap: 14, competition: 15, playsTo: 14, locked: false },
    { firstName: 'Sample', tee: 'Gold', rating: null, slope: null, index: 18.9, courseHandicap: 21, competition: 22, playsTo: 21, locked: false }];
export const boardSignupTest = webMethod(Permissions.SiteMember, async (eventId) => {
    await admin('boardSignupTest');
    const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
    if (!ev || ev.organizationId !== ORG) throw new Error('Event not found.');
    const pre = await signupTestPreview(ev._id, ORG);
    let rows = await ALL(wixData.query('EventMessages').eq('eventId', ev._id)).catch(() => []);
    let stored = true;
    if (!rows.length) { stored = false; const info = await orgInfo(ORG); rows = suggestedMessages(ev, info); }
    rows = rows.filter(m => m.status !== 'skipped').sort((a, b) => new Date(a.sendAt) - new Date(b.sendAt));
    const messages = rows.map(m => ({ kind: m.kind, audience: m.audience || '', sendAt: m.sendAt || null, status: m.status || 'suggested', perPlayer: !!m.perPlayer,
        subject: m.perPlayer ? fillPlayer(m.subject, _SU_SAMPLE[0]) : m.subject, text: m.perPlayer ? fillPlayer(m.text, _SU_SAMPLE[0]) : m.text,
        sms: m.sms ? (m.perPlayer ? fillPlayer(m.sms, _SU_SAMPLE[0]) : m.sms) : null }));
    return { event: pre.event, samples: pre.samples, messages, stored };
});
