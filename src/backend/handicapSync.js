import { baseTee } from 'backend/handicaps';
// Birdie Board Solutions — GHIN handicap sync (runs on a schedule: see backend/jobs.config).
// Every organization on the platform: roster members and everyone entered in an upcoming event.
//   hourly          players in an event in the next 7 days (a score posted in GHIN shows up within the hour)
//   daily 5 AM CT   everyone not pulled in the last 20 hours
//   Tue 11:30 AM CT official pull: everyone pulled fresh; at noon CT each event that week locks its tournament handicaps
//   Mon & Thu       required pull too, to keep everyone current
// After each pull: new GHIN Index → new Handicaps row; new posted scores → GhinScores; every unlocked entry in an
// upcoming event gets its tournament handicap recalculated (lower of Course Handicap and MGA Competition Handicap);
// once an event's lock passes (Tuesday noon Central of tournament week) its entries are frozen.
// A player plays to the lower of his GHIN Course Handicap and his MGA Competition Handicap.
import wixData from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
import { fetchGolfer, ghinStatus } from 'backend/ghin';
import { dailyRecalc } from 'backend/hcpRecalc';
import { playersToSync, refreshEntryHandicap, newScores, lockDateFor, isRequiredPullDay, ghinKey, DAY } from 'backend/syncRules';

const SA = { suppressAuth: true };
const BUDGET_MS = 240e3; // stay under the 5-minute scheduled-job limit; the next run picks up the rest
const ALL = async (q) => { let r = await q.limit(1000).find(SA); let items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };
const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };

async function load(now) {
  const since = new Date(now.getTime() - 2 * DAY);
  const [members, events, status, orgs, tees, hcps] = await Promise.all([
    ALL(wixData.query('Members')), ALL(wixData.query('Events').ge('startDate', new Date(since.getTime() - 3 * DAY))), ALL(wixData.query('GhinStatus')),
    ALL(wixData.query('Organizations')), ALL(wixData.query('Tees')), ALL(wixData.query('Handicaps').descending('asOf')),
  ]);
  const evIds = events.map(e => e._id);
  let entries = [];
  for (const ids of chunk(evIds, 100)) if (ids.length) entries = entries.concat(await ALL(wixData.query('Entries').hasSome('eventId', ids).hasSome('status', ['entered', 'waitlist'])));
  const latest = new Map(); for (const h of hcps) if (!latest.has(h.memberId)) latest.set(h.memberId, h);
  return { members, events, status, orgs: new Map(orgs.map(o => [o._id, o])), tees, latest, entries };
}

function teeFor(d, ev, member, entry) {
  const course = ev.courseId || 'sterling', want = (entry && entry.teeChoice) || (member && member.chosenTee) || (ev.details && ev.details.teeBase) || 'White';
  return d.tees.find(t => t.courseId === course && t.title === want) || d.tees.find(t => t.courseId === course && t.title === 'White') || null;
}

/** Recalculate (and lock when due) every unlocked entry for the given members, or all entries when memberIds is null. */
async function refreshEntries(d, memberIds, now) {
  const evById = new Map(d.events.map(e => [e._id, e]));
  const memberById = new Map(d.members.map(m => [m._id, m]));
  const only = memberIds ? new Set(memberIds) : null;
  let updated = 0, locked = 0;
  for (const e of d.entries) {
    if (!e.memberId || (only && !only.has(e.memberId))) continue;
    const ev = evById.get(e.eventId); if (!ev) continue;
    const r = refreshEntryHandicap({ entry: e, compBaseTee: baseTee(d.tees, (memberById.get(e.memberId) || {}).chosenTee, (d.orgs.get(ev.organizationId) || {}).homeCourse), ev, org: d.orgs.get(ev.organizationId), handicap: d.latest.get(e.memberId), tee: teeFor(d, ev, memberById.get(e.memberId), e), now });
    if (!r) continue;
    if (e.handicapSource === 'from the list' || e.handicapSource === 'assigned by the board') continue; // the board set this handicap itself
    const changed = r.tournamentHandicap !== e.tournamentHandicap || r.indexUsed !== e.indexUsed;
    if (!changed && !r.lock) continue;
    Object.assign(e, { tournamentHandicap: r.tournamentHandicap, indexUsed: r.indexUsed, courseHandicapUsed: r.courseHandicapUsed, handicapUpdatedAt: now });
    if (e.handicapSource === 'default 36') e.handicapSource = null; // a real GHIN handicap replaces the default
    if (r.lock) { e.handicapLocked = true; e.handicapLockedAt = now; locked++; }
    await wixData.update('Entries', e, SA); updated++;
  }
  return { updated, locked };
}

/** Pull one golfer from GHIN and store what changed. */
async function pullOne(d, target, now, tally) {
  const prev = d.status.find(s => String(s._id) === target.ghin) || { _id: target.ghin };
  try {
    const g = await fetchGolfer(target.ghin);
    const known = (await ALL(wixData.query('GhinScores').eq('ghin', target.ghin))).map(s => s.scoreId);
    const fresh = newScores(g.scores, known);
    if (fresh.length) await wixData.bulkInsert('GhinScores', fresh.map(s => ({ _id: `${target.ghin}-${s.id}`, ghin: target.ghin, scoreId: s.id, memberIds: target.memberIds, ...s, playedAt: s.playedAt ? new Date(s.playedAt) : null, postedAt: s.postedAt ? new Date(s.postedAt) : null, pulledAt: now })), SA);
    tally.newScores += fresh.length;
    for (const memberId of target.memberIds) {
      const h = d.latest.get(memberId);
      if (g.index === null || (h && h.index === g.index)) continue;
      const m = d.members.find(x => x._id === memberId);
      const row = { organizationId: m ? m.organizationId : (h && h.organizationId), memberId, index: g.index, lowIndex: g.lowIndex, asOf: now, ghinRevisedAt: g.revisedAt,
        competitionHandicap: h ? h.competitionHandicap : null, competitionScoresUsed: h ? h.competitionScoresUsed : [], adjustment: h ? h.adjustment || 0 : 0, adjustmentNote: h ? h.adjustmentNote : null, source: 'GHIN' };
      const saved = await wixData.insert('Handicaps', row, SA);
      d.latest.set(memberId, saved); tally.indexChanges++;
    }
    await wixData.save('GhinStatus', { ...prev, _id: target.ghin, name: g.name, index: g.index, lowIndex: g.lowIndex, revisedAt: g.revisedAt, lastSyncedAt: now, lastError: null,
      lastScoreAt: fresh.length ? now : prev.lastScoreAt || null, memberIds: target.memberIds }, SA);
    tally.pulled++;
  } catch (e) {
    const msg = String((e && e.message) || e);
    await wixData.save('GhinStatus', { ...prev, _id: target.ghin, lastAttemptAt: now, lastError: msg, memberIds: target.memberIds }, SA);
    if (tally.errors.length < 25) tally.errors.push(`${target.ghin}: ${msg}`);
  }
}

/**
 * One sync pass. kind: 'eventWeek' | 'daily' | 'required'. ghins (optional) forces a pull of just those GHIN numbers.
 * Always finishes with the entry refresh/lock pass, so CSV-imported indexes also reach the events.
 */
export async function runSync(kind, ghins = null, reason = '', budgetMs = BUDGET_MS) {
  const started = Date.now(), now = new Date();
  // Kevin, Dec 29 2026: the MGA Tournament Handicaps on file follow the scores every morning (backend/hcpRecalc.js), before the
  // unlocked sign-ups are refreshed below. A failure here never stops the index pull.
  let mgaRecalc = null;
  if (kind === 'daily' && !ghins) { try { mgaRecalc = await dailyRecalc('sterling-mga', now); } catch (e) { mgaRecalc = { error: String((e && e.message) || e).slice(0, 200) }; } }
  const d = await load(now);
  const conn = await ghinStatus();
  let targets = ghins
    ? ghins.map(g => ghinKey(g)).filter(Boolean).map(g => ({ ghin: g, memberIds: d.members.filter(m => ghinKey(m.ghin) === g).map(m => m._id), reason: reason || 'requested' }))
    : playersToSync({ members: d.members, entries: d.entries, events: d.events, status: d.status, now, kind });
  const tally = { planned: targets.length, pulled: 0, indexChanges: 0, newScores: 0, errors: [], leftForNextRun: 0 };
  if (conn.configured) {
    for (let i = 0; i < targets.length; i++) {
      if (Date.now() - started > budgetMs) { tally.leftForNextRun = targets.length - i; break; }
      await pullOne(d, targets[i], now, tally);
    }
  } else tally.errors.push('GHIN is not connected yet — indexes come from the pro shop CSV until it is.');
  const touched = ghins ? targets.flatMap(t => t.memberIds) : null;
  const ent = await refreshEntries(d, touched, now);
  const run = { _id: `sync-${now.toISOString().replace(/[:.]/g, '-')}`, kind, reason, startedAt: now, finishedAt: new Date(), ghinConnected: conn.configured,
    ...tally, ...(mgaRecalc ? { mgaRecalc } : {}), entriesUpdated: ent.updated, entriesLocked: ent.locked, requiredDay: isRequiredPullDay(now) };
  // quiet hours: don't log an hourly run that had nothing to do
  if (!(kind === 'eventWeek' && !ghins && !tally.pulled && !ent.updated && !conn.configured)) await wixData.insert('SyncRuns', run, SA);
  return run;
}

// Scheduled jobs (backend/jobs.config). Each returns its run summary.
export const jobEventWeek = () => runSync('eventWeek');
export const jobDaily = () => runSync('daily');
export const jobRequired = () => runSync('required');

/** Board dashboard: GHIN connection, last runs, whether today's Monday/Thursday pull is done, players with errors. */
export async function syncOverview() {
  const now = new Date();
  const [conn, runs, errs] = await Promise.all([
    ghinStatus(), wixData.query('SyncRuns').descending('startedAt').limit(12).find(SA),
    wixData.query('GhinStatus').isNotEmpty('lastError').limit(50).find(SA),
  ]);
  const required = runs.items.filter(r => r.kind === 'required');
  const lastRequired = required[0] || null;
  return {
    ghinConnected: conn.configured, now,
    requiredToday: isRequiredPullDay(now), requiredDoneToday: !!lastRequired && new Date(lastRequired.startedAt).toDateString() === now.toDateString() && !lastRequired.leftForNextRun,
    lastRequired, runs: runs.items, playerErrors: errs.items.map(s => ({ ghin: s._id, name: s.name, error: s.lastError, at: s.lastAttemptAt })),
  };
}

/** Lock dates for the upcoming events (shown on the board Handicaps tab). */
export async function upcomingLocks() {
  const now = new Date();
  const [events, orgs] = await Promise.all([ALL(wixData.query('Events').ge('startDate', new Date(now.getTime() - DAY)).ascending('startDate').limit(20)), ALL(wixData.query('Organizations'))]);
  const om = new Map(orgs.map(o => [o._id, o]));
  return events.filter(e => e.status !== 'draft').map(e => ({ eventId: e._id, title: e.title, startDate: e.startDate, lockDate: lockDateFor(e, om.get(e.organizationId)), locked: now >= lockDateFor(e, om.get(e.organizationId)) }));
}
