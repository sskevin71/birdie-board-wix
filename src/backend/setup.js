// Birdie Board Solutions — one-time database setup for the MGA module.
// Run setupCollections() then seedSterling() from the editor (backend function test).
// Safe to re-run: existing collections are skipped, seed rows are upserted by _id.
import { collections } from '@wix/data';
import { auth } from '@wix/essentials';
import wixData from 'wix-data';

const T = 'TEXT', N = 'NUMBER', B = 'BOOLEAN', D = 'DATE', DT = 'DATETIME', A = 'ARRAY', O = 'OBJECT', U = 'URL', I = 'IMAGE', R = 'RICH_TEXT';
const f = (key, type, displayName) => ({ key, type, displayName: displayName || key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()) });

const MEMBERS_READ = { insert: 'ADMIN', update: 'ADMIN', remove: 'ADMIN', read: 'SITE_MEMBER' };
const ADMIN_ONLY = { insert: 'ADMIN', update: 'ADMIN', remove: 'ADMIN', read: 'ADMIN' };
const PUBLIC_READ = { insert: 'ADMIN', update: 'ADMIN', remove: 'ADMIN', read: 'ANYONE' };
const PUBLIC_INSERT = { insert: 'ANYONE', update: 'ADMIN', remove: 'ADMIN', read: 'ADMIN' };

export const SCHEMA = [
  { id: 'Organizations', perms: PUBLIC_READ, fields: [f('title', T, 'Name'), f('type', T), f('slug', T), f('logo', I), f('primaryColor', T), f('accentColor', T), f('plan', T), f('rosterLogin', B), f('feeHandling', T), f('homeCourse', T), f('clubWebsite', U), f('settings', O)] },
  { id: 'Members', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('wixMemberId', T), f('ghin', T, 'GHIN Number'), f('lastName', T), f('firstName', T), f('middleName', T), f('nickname', T), f('title', T), f('birthdate', D), f('chosenTee', T), f('teeYearChosen', N), f('address', T), f('city', T), f('state', T), f('zip', T), f('phone', T), f('email', T), f('cell', T), f('carrier', T), f('shirtSize', T), f('photo', I), f('activeSeasons', A), f('role', T), f('adminPermissions', A), f('approvedForPartnerList', B), f('active', B), f('spouse', O), f('preferences', O), f('noShowCount', N), f('goldOffer', O)] },
  { id: 'Courses', perms: PUBLIC_READ, fields: [f('title', T, 'Name'), f('club', T), f('address', T), f('city', T), f('state', T), f('lat', N), f('lng', N), f('access', T), f('holes', N), f('par', N), f('holePars', A), f('mensHoleHandicaps', A), f('womensHoleHandicaps', A), f('website', U), f('phone', T), f('status', T)] },
  { id: 'Tees', perms: PUBLIC_READ, fields: [f('courseId', T), f('courseName', T), f('title', T, 'Tee Name'), f('color', T), f('gender', T), f('par', N), f('yards', N), f('rating', N), f('slope', N), f('holeYardages', A), f('sortOrder', N)] },
  { id: 'Handicaps', perms: MEMBERS_READ, fields: [f('organizationId', T), f('memberId', T), f('index', N, 'Handicap Index'), f('asOf', D), f('competitionHandicap', N), f('competitionScoresUsed', A), f('adjustment', N), f('adjustmentNote', T), f('source', T)] },
  { id: 'Events', perms: MEMBERS_READ, fields: [f('organizationId', T), f('season', N), f('title', T, 'Name'), f('startDate', DT), f('endDate', DT), f('courseId', T), f('courseName', T), f('startType', T), f('startTime', T), f('entryFee', N), f('feeHandling', T), f('fieldLimit', N), f('unit', T), f('teamSize', N), f('format', T), f('partnerHandicapLimit', N), f('handicapAllowance', N), f('signupOpens', DT), f('deadline', DT), f('pointsTable', T), f('participationPoints', N), f('countsForPOY', B), f('guestsAllowed', B), f('onlineSignup', B), f('teeRule', T), f('visibility', T), f('liveBoard', T), f('description', R), f('rules', R), f('status', T), f('resultsPublishedAt', DT), f('photo', I)] },
  { id: 'Entries', perms: MEMBERS_READ, fields: [f('organizationId', T), f('eventId', T), f('teamId', T), f('memberId', T), f('playerName', T), f('guestName', T), f('isGuest', B), f('signedUpAt', DT), f('partnerPending', B), f('status', T), f('feeOwed', N), f('feeCharged', B), f('waitlistPosition', N), f('tournamentHandicap', N), f('flightNumber', N), f('teeTime', T), f('startingHole', T), f('isCaptain', B)] },
  { id: 'Flights', perms: MEMBERS_READ, fields: [f('organizationId', T), f('eventId', T), f('number', N), f('low', N), f('high', N), f('grossPointsPlaces', N), f('netPointsPlaces', N), f('grossMoneyPlaces', N), f('netMoneyPlaces', N), f('tieRule', T), f('prizeGross', A), f('prizeNet', A), f('published', B)] },
  { id: 'Scores', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('eventId', T), f('day', N), f('entryId', T), f('teamId', T), f('memberId', T), f('flightNumber', N), f('holes', A, 'Hole Scores'), f('gross', N), f('net', N), f('handicapUsed', N), f('adjustedGross', N), f('format', T), f('teeId', T), f('postedToGhin', B), f('enteredBy', T), f('editedBy', T), f('editNote', T)] },
  { id: 'Results', perms: MEMBERS_READ, fields: [f('organizationId', T), f('eventId', T), f('eventName', T), f('eventDate', D), f('season', N), f('flightNumber', N), f('unitId', T), f('unitName', T), f('memberId', T), f('playerName', T), f('isGuest', B), f('status', T), f('gross', N), f('net', N), f('placeKind', T), f('place', N), f('tied', B), f('placeText', T), f('playoff', B), f('finishPoints', N), f('participationPoints', N), f('points', N), f('prize', N), f('override', B), f('overrideNote', T)] },
  { id: 'SidePrizes', perms: MEMBERS_READ, fields: [f('organizationId', T), f('eventId', T), f('type', T), f('hole', N), f('day', N), f('flightNumber', N), f('winnerMemberIds', A), f('winnerNames', T), f('pot', N), f('amount', N), f('photo', I)] },
  { id: 'PointsTables', perms: MEMBERS_READ, fields: [f('organizationId', T), f('title', T, 'Name'), f('places', A, 'Points 1st-4th'), f('flatWinPoints', N), f('flatLosePoints', N), f('flatWinMoney', N), f('matchPlay', O)] },
  { id: 'PrizeTables', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('flightSize', N), f('place', N), f('gross', N), f('net', N), f('eventId', T, 'Event Override')] },
  { id: 'News', perms: MEMBERS_READ, fields: [f('organizationId', T), f('title', T, 'Headline'), f('description', T), f('body', R), f('attachment', U), f('postedAt', DT), f('updatedAt', DT), f('featured', B), f('topHeadline', B)] },
  { id: 'NoShowLog', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('memberId', T), f('eventId', T), f('date', D), f('kind', T), f('notes', T)] },
  { id: 'NameAliases', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('memberId', T), f('title', T, 'Name As Written'), f('source', T)] },
  { id: 'Imports', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('title', T, 'File Name'), f('uploadedBy', T), f('date', DT), f('sheetsFound', A), f('rowsImported', N), f('differences', A), f('status', T)] },
  { id: 'Meetings', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('date', D), f('eventId', T), f('recording', U), f('transcript', T), f('draftMinutes', R), f('approvedMinutes', R), f('approvedBy', A), f('agendaItems', A), f('status', T)] },
  { id: 'EventFinances', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('eventId', T), f('season', N), f('entryFeesCollected', N), f('prizesPaid', N), f('otherCosts', N), f('closingBalance', N), f('notes', T)] },
  { id: 'Contacts', perms: MEMBERS_READ, fields: [f('organizationId', T), f('title', T, 'Name'), f('role', T), f('phone', T), f('email', T), f('sortOrder', N)] },
  { id: 'Leads', perms: PUBLIC_INSERT, fields: [f('title', T, 'Name'), f('organization', T), f('type', T), f('email', T), f('phone', T), f('eventsPerYear', N), f('golfers', N), f('message', T), f('status', T), f('draftEvent', O)] },
  { id: 'HelpRequests', perms: PUBLIC_INSERT, fields: [f('organizationId', T), f('title', T, 'Name'), f('email', T), f('phone', T), f('message', T), f('status', T)] },
  { id: 'GhinStatus', perms: ADMIN_ONLY, fields: [f('name', T), f('index', N), f('lowIndex', N), f('revisedAt', T), f('lastSyncedAt', DT), f('lastAttemptAt', DT), f('lastScoreAt', DT), f('lastError', T), f('memberIds', A)] },
  { id: 'GhinScores', perms: ADMIN_ONLY, fields: [f('ghin', T, 'GHIN Number'), f('scoreId', T), f('memberIds', A), f('playedAt', DT), f('postedAt', DT), f('course', T), f('tee', T), f('adjustedGross', N), f('differential', N), f('type', T), f('holes', N), f('rating', N), f('slope', N), f('pulledAt', DT)] },
  { id: 'EventMessages', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('eventId', T), f('kind', T), f('sendAt', DT), f('audience', T), f('subject', T), f('text', T), f('sms', T), f('perPlayer', B), f('status', T), f('edited', B), f('warning', T), f('weather', O), f('sentAt', DT), f('sentCount', N), f('textCount', N), f('people', N), f('lastError', T), f('promoId', T), f('textAll', B)] },
  { id: 'ProReviews', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('eventId', T), f('token', T), f('proName', T), f('proEmail', T), f('proCell', T), f('sentBy', T), f('sentAt', DT), f('status', T), f('note', T), f('groups', A), f('responseNote', T), f('respondedAt', DT)] },
  { id: 'BoardChat', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('memberId', T), f('memberName', T), f('eventId', T), f('text', T), f('fromBoard', B), f('by', T), f('at', DT), f('seenByBoard', B), f('seenByPlayer', B)] },
  { id: 'Promotions', perms: MEMBERS_READ, fields: [f('organizationId', T), f('host', T), f('title', T, 'Name'), f('date', DT), f('registerBy', DT), f('price', T), f('details', T), f('registerUrl', U), f('flyerUrl', T), f('flyerImage', T), f('contact', T), f('showUntil', DT), f('status', T)] },
  { id: 'Minutes', perms: ADMIN_ONLY, fields: [f('organizationId', T), f('meetingDate', DT), f('month', T), f('eventId', T), f('attendees', T), f('notes', T), f('actions', A), f('flags', A), f('status', T), f('recordedBy', T), f('recordedById', T), f('approvedBy', T), f('approvedAt', DT), f('sentAt', DT), f('sentCount', N), f('createdAt', DT)] },
  { id: 'SyncRuns', perms: ADMIN_ONLY, fields: [f('kind', T), f('reason', T), f('startedAt', DT), f('finishedAt', DT), f('ghinConnected', B), f('planned', N), f('pulled', N), f('indexChanges', N), f('newScores', N), f('entriesUpdated', N), f('entriesLocked', N), f('leftForNextRun', N), f('requiredDay', B), f('errors', A)] },
];

/** Create every collection that does not exist yet. */
export async function setupCollections() {
  const list = auth.elevate(collections.listDataCollections);
  const create = auth.elevate(collections.createDataCollection);
  const run = async () => {
    let existing;
    try { existing = await list({ paging: { limit: 200 } }); }
    catch (err) { return { step: 'list', error: String((err && err.message) || err), details: JSON.stringify((err && err.details) || {}) }; }
    const have = new Set((existing.collections || []).map(c => c._id));
    const created = [], skipped = [], failed = [];
    for (const c of SCHEMA) {
      if (have.has(c.id)) { skipped.push(c.id); continue; }
      try {
        await create({
          _id: c.id,
          displayName: c.id.replace(/([a-z])([A-Z])/g, '$1 $2'),
          fields: c.fields,
          permissions: c.perms,
        });
        created.push(c.id);
      } catch (e) {
        failed.push({ id: c.id, error: String(e && e.message || e) });
      }
    }
    return { created, skipped, failed };
  };
  return run();
}

const ORG = 'sterling-mga';
const opts = { suppressAuth: true };

/** Seed Sterling MGA: organization, points tables, courses and tees, prize table, board contacts placeholder. */
export async function seedSterling() {
  const out = {};
  const save = async (coll, rows) => {
    out[coll] = { inserted: 0, updated: 0, errors: 0 };
    for (let i = 0; i < rows.length; i += 500) { // Wix takes 1,000 rows at most in one call
      const r = await wixData.bulkSave(coll, rows.slice(i, i + 500), opts);
      out[coll].inserted += r.inserted || 0; out[coll].updated += r.updated || 0; out[coll].errors += (r.errors || []).length;
    }
  };

  await save('Organizations', [{
    _id: ORG, title: 'Sterling Country Club MGA', type: 'MGA/LGA', slug: 'sterling-mga', plan: 'Club (trial)',
    rosterLogin: true, feeHandling: 'club account', homeCourse: 'sterling', clubWebsite: 'https://www.sccathn.com/',
    primaryColor: '#1F3A2B', accentColor: '#C9A227',
    settings: {
      signupOpens: 'day after previous MGA tournament',
      signupDeadline: { weekday: 'Wednesday', time: '17:00', note: 'Spec also cites Wed 6:00 PM from the current site — confirm' },
      partnerHandicapLimit: 8, flightTargetSize: 12, flightMaxSpread: 4, tieRule: 'playoff',
      participationPoints: 2, horseRaceCutoff: 24, competitionPar: 72,
      guestsOnlyIn: ['Christmas Scramble'],
      emails: { signupInvite: 'second Sunday 08:00', pairings: 'Friday before event 14:00' },
      handicapAppeal: { notify: 'Wednesday morning', appealBy: 'Thursday 17:00', answerBy: 'Friday 12:00' },
      noShowReviewAfter: 2,
      teeEligibility: { White: 0, Gold: 65, Red: 80 },
    },
  }]);

  await save('PointsTables', [
    { _id: 'standard', organizationId: ORG, title: 'Standard', places: [10, 7, 5, 3] },
    { _id: 'team', organizationId: ORG, title: 'Team', places: [10, 7, 5, 3] },
    { _id: 'major', organizationId: ORG, title: 'Major', places: [20, 14, 10, 6] },
    { _id: 'participation-only', organizationId: ORG, title: 'Participation only (ABC Draft)', places: [0, 0, 0, 0] },
    { _id: 'ryder-cup', organizationId: ORG, title: 'Ryder Cup flat award', places: [], flatWinPoints: 8, flatLosePoints: 3, flatWinMoney: 140 },
    { _id: 'match-play', organizationId: ORG, title: 'Match Play', places: [], matchPlay: {
      championship: { winner: 20, runnerUp: 14, semi: 10, quarter: 6, sweet16: 3, round2: 2 },
      consolation: { winner: 11, runnerUp: 8, semi: 6, quarter: 4, sweet16: 2, round2: 1 } } },
  ]);

  await save('Courses', [
    { _id: 'sterling', title: 'Sterling', club: 'Sterling Country Club', website: 'https://www.sccathn.com/', city: 'Houston', state: 'TX', access: 'private', holes: 18, par: 72, status: 'ready' },
    { _id: 'houston-national', title: 'Houston National', club: 'Houston National Golf Club', city: 'Houston', state: 'TX', access: 'private', holes: 18, par: 72, status: 'ready' },
  ]);

  const tee = (course, courseName, name, color, rating, slope, yards, order) =>
    ({ _id: `${course}-${name.toLowerCase()}`, courseId: course, courseName, title: name, color, gender: 'M', par: 72, rating, slope, yards, sortOrder: order });
  await save('Tees', [
    tee('sterling', 'Sterling', 'Black', '#111111', 77.2, 140, 7604, 1),
    tee('sterling', 'Sterling', 'Blue', '#1E4FA3', 73.8, 132, 7005, 2),
    tee('sterling', 'Sterling', 'White', '#FFFFFF', 71.8, 122, 6493, 3),
    tee('sterling', 'Sterling', 'Gold', '#C9A227', 69.0, 119, 5987, 4),
    tee('sterling', 'Sterling', 'Red', '#B22222', 66.5, 112, 5460, 5),
    tee('houston-national', 'Houston National', 'National', '#2E5E3E', 75.4, 141, 7337, 6),
    tee('houston-national', 'Houston National', 'Blue', '#1E4FA3', 73.0, 138, 6793, 7),
    tee('houston-national', 'Houston National', 'White', '#FFFFFF', 70.4, 130, 6265, 8),
    tee('houston-national', 'Houston National', 'Red', '#B22222', 67.1, 120, 5563, 9),
  ]);

  await save('PrizeTables', [
    { _id: 'sterling-11-1', organizationId: ORG, flightSize: 11, place: 1, gross: 168, net: 168 },
    { _id: 'sterling-11-2', organizationId: ORG, flightSize: 11, place: 2, gross: 90, net: 90 },
    { _id: 'sterling-12-1', organizationId: ORG, flightSize: 12, place: 1, gross: 182, net: 182 },
    { _id: 'sterling-12-2', organizationId: ORG, flightSize: 12, place: 2, gross: 100, net: 100 },
  ]);

  await save('News', [{
    _id: 'welcome', organizationId: ORG, title: 'Welcome to the new Sterling MGA site',
    description: 'Sign up for events, see results, Player of the Year points and handicaps from your phone. Log in with your last name and GHIN number.',
    postedAt: new Date(), updatedAt: new Date(), featured: true, topHeadline: true,
  }]);

  return out;
}

/**
 * One-time: Sterling hole pars, men's stroke index and tee yardages from the published scorecard (golfpass.com).
 * Check them against the club's printed card; the board can correct them on Handicaps → Course holes.
 * Only fills holes/yardages; ratings and slopes are left as they are.
 */
export async function loadSterlingHoles() {
  const SA = { suppressAuth: true };
  const par = [4, 5, 3, 4, 3, 5, 4, 3, 5, 4, 4, 4, 3, 5, 3, 4, 5, 4];
  const si = [1, 7, 9, 3, 17, 13, 5, 15, 11, 4, 8, 12, 18, 14, 16, 2, 6, 10];
  const yards = {
    Black: [446, 582, 226, 459, 185, 527, 463, 203, 595, 447, 448, 424, 212, 576, 249, 500, 642, 420],
    Blue: [413, 527, 190, 436, 151, 501, 427, 178, 555, 405, 417, 396, 160, 539, 225, 456, 614, 415],
    White: [386, 495, 182, 398, 134, 472, 392, 167, 523, 346, 393, 383, 142, 505, 186, 427, 590, 372],
    Gold: [366, 468, 151, 358, 118, 443, 364, 115, 510, 339, 356, 343, 124, 481, 150, 396, 571, 334],
    Red: [329, 444, 156, 320, 95, 390, 327, 108, 474, 319, 313, 324, 107, 410, 123, 362, 530, 329],
  };
  const c = await wixData.get('Courses', 'sterling', SA);
  await wixData.update('Courses', { ...c, holePars: par, mensHoleHandicaps: si, par: 72 }, SA);
  const tees = (await wixData.query('Tees').eq('courseId', 'sterling').limit(100).find(SA)).items;
  const done = [];
  for (const t of tees) if (yards[t.title]) { await wixData.update('Tees', { ...t, holeYardages: yards[t.title], yards: yards[t.title].reduce((a, b) => a + b, 0) }, SA); done.push(t.title); }
  return { course: 'sterling', tees: done };
}
