// Birdie Board Solutions: saving scores when more than one phone (or a phone and the board) has the same player open
// (Kevin, Dec 29 2026, before the Jan 9 Sterling MGA event). Used by holesSave, captureSave, roundSave and the board's Skins card.
//   - Only the holes somebody changed are written. The page sends what it showed before (was); a score left as it was, or left blank,
//     never replaces what another phone saved.
//   - Different holes: both kept. The same hole with different scores: the saved one stays, and the page is given both to ask which is right.
//   - A row is written only if it did not change since it was read, else it is read again and done over (safeData.changeRow).
//   - The posted score (Scores) is worked out from the saved cards after the write, and again if a card changed meanwhile, so
//     whichever phone finishes last it is right. A team's score comes from every partner's card and keeps them all.
import wixData, { changeRow, Say } from 'backend/safeData';
import { teamScore, teamBallKind } from 'backend/teamBall';
import { sideOf, sharedSide } from 'backend/playSides'; // one group, more than one format (Kevin, Jan 1 2027)

const SA = { suppressAuth: true }, FRESH = { suppressAuth: true, consistentRead: true };
const val = v => (v === '' || v === null || v === undefined || isNaN(Number(v)) || Number(v) <= 0 ? null : Number(v));
export const eighteen = a => Array.from({ length: 18 }, (_, i) => val((a || [])[i]));

/** One card: have = 18 saved holes; typed = { hole index: score or null }; was = { hole index: what the page showed } (no entry = an
 *  older page that does not say). Gives the holes to save and the ones two people disagree on: { i, theirs, mine }. */
export function mergeCard(have, typed, was) {
  const holes = eighteen(have), conflicts = [], changed = [];
  for (const k of Object.keys(typed || {})) {
    const i = Number(k), v = val(typed[k]), cur = holes[i]; if (!(i >= 0 && i < 18) || v === cur) continue;
    if (!was || !(k in was)) { if (v !== null) { holes[i] = v; changed.push(i); } continue; }
    const w = val(was[k]);
    if (v === w) continue;
    if (cur === w) { holes[i] = v; changed.push(i); } else conflicts.push({ i, theirs: cur, mine: v });
  }
  return { holes, conflicts, changed };
}
/** The holes on a row for one day. first = where day 1 is kept: on holeScores (an entry, a round) or in holeRounds.d1 (a trip player). */
export const holesOf = (row, day, first) => eighteen(day === 1 && first ? row.holeScores : (((row.holeRounds || {})['d' + day]) || {}).holes);
const statsOf = (row, day, first) => { const s = day === 1 && first ? row.holeStats : (((row.holeRounds || {})['d' + day]) || {}).stats; return Array.from({ length: 18 }, (_, i) => (Array.isArray(s) ? s[i] || null : null)); };

/**
 * Saves some holes of one player's card. Gives { row, holes, conflicts, wrote }.
 * o: { day, first, typed, was, stats: { index: stat } (left out = not touched), by, note, force (a row that follows another card), clear, status, wasStatus }
 */
export async function saveCard(coll, id, o) {
  let out = null;
  const row = await changeRow(coll, id, 'holeRev', r => {
    const day = o.day || 1, first = o.first !== false, m = o.clear ? { holes: eighteen([]), conflicts: [], changed: [...Array(18).keys()] } : mergeCard(holesOf(r, day, first), o.typed, o.force ? null : o.was), stats = statsOf(r, day, first), who = { ...(r.holeBy || {}) }, mine = eighteen([]).map((_, i) => ((who['d' + day] || [])[i]) || null);
    if (o.force) for (const k of Object.keys(o.typed || {})) if (m.holes[k] !== val(o.typed[k])) { m.holes[k] = val(o.typed[k]); m.changed.push(Number(k)); }
    let touched = m.changed.length > 0;
    for (const k of Object.keys(o.stats || {})) if (JSON.stringify(stats[k]) !== JSON.stringify(o.stats[k]) && (o.stats[k] || (o.was && k in o.was)) && !m.conflicts.some(c => c.i === Number(k))) { stats[k] = o.stats[k]; touched = true; }
    m.changed.forEach(i => { mine[i] = o.by || null; });
    m.conflicts.forEach(c => { c.by = (who['d' + day] || [])[c.i] || ''; });
    const st = o.status && o.status !== r.status && (o.wasStatus ? o.status !== o.wasStatus : !['WD', 'NS'].includes(r.status)) ? o.status : null; // only when the scorer changed it: a W/D the board just marked stands
    out = { holes: m.holes, conflicts: m.conflicts, wrote: touched || !!st, status: st || r.status || 'entered', wasStatus: r.status || 'entered' };
    if (!touched && !st) return false;
    if (st) r.status = st;
    if (touched) {
      who['d' + day] = mine; r.holeBy = who;
      if (day === 1 && first) { r.holeScores = m.holes; if (o.stats || r.holeStats) r.holeStats = stats; }
      else r.holeRounds = { ...(r.holeRounds || {}), ['d' + day]: { ...((r.holeRounds || {})['d' + day] || {}), holes: m.holes, stats, by: (o.by || '') + (o.note || ''), at: new Date() } };
    }
    return true;
  });
  return row && out ? { row, ...out } : null;
}

/** Writes a posted score row: make(row now, or null) gives the new row, or null to leave it. A change by someone else in between starts it over. */
export async function saveScore(id, make) {
  for (let i = 0; i < 8; i++) {
    const have = await wixData.get('Scores', id, FRESH).catch(() => null);
    if (!have) { const row = make(null); if (!row) return null; try { return await wixData.insert('Scores', { ...row, _id: id }, SA); } catch (e) { if (!/WDE0074|duplicate|already exists/i.test(String(e && e.message))) throw e; continue; } }
    let same = false;
    const row = await changeRow('Scores', id, 'scoreRev', r => { const n = make(r); if (!n) { same = true; return false; } for (const k of Object.keys(r)) if (k[0] !== '_' && k !== 'scoreRev' && !(k in n)) delete r[k]; Object.assign(r, n); return true; });
    if (row || same) return row;
  }
  throw new Say('Someone else is saving the same score right now. Tap Save again.');
}

/**
 * The posted score of one player's (or his team's) day, from the cards as they stand. Gives true when the card is complete.
 * x: { ev, day, entryId, by, si, isTeam, hcpOf(entry), teamHcp(entry), teamHcpSaved(th), round2 }
 */
export async function postFromCards(x) {
  const { ev, day } = x;
  for (let i = 0; i < 6; i++) {
    const e = await wixData.get('Entries', x.entryId, FRESH); if (!e) return false;
    // Who plays what is set on this event (never a Sterling MGA one): the card is the side's, whatever the event's own format says.
    const said = ev.organizationId === 'sterling-mga' ? null : sideOf(e, day), side = said ? sharedSide(e, day) : null;
    if (said) { const done = await postSide(x, e, side); if (done === null) continue; return done; }
    const rows = e.teamId ? (await wixData.query('Entries').eq('eventId', ev._id).eq('teamId', e.teamId).limit(50).find(FRESH)).items.filter(r => ['entered', 'WD', 'NS', 'DQ'].includes(r.status || 'entered')).sort((a, b) => String(a._id).localeCompare(String(b._id))) : [e];
    const sig = l => JSON.stringify(l.map(r => [r._id, r.holeRev || '', r.status || '', r.tournamentHandicap, r.teamHcpSet, r.flightNumber])), was = sig(rows), id = ev._id + '-d' + day + '-' + (e.teamId || e._id);
    const base = { organizationId: ev.organizationId, eventId: ev._id, day, entryId: e._id, teamId: e.teamId || null, memberId: e.teamId ? null : e.memberId, flightNumber: e.flightNumber, format: ev.format, enteredBy: x.by, postedToGhin: false };
    const live = rows.filter(r => !['WD', 'NS'].includes(r.status || 'entered')), th = await x.teamHcp(e); let made = null;
    if (e.teamId && x.isTeam) {
      const ts = teamScore(rows.map(r => ({ entryId: r._id, memberId: r.memberId || null, name: r.playerName || r.guestName || '', status: r.status, holes: holesOf(r, day, true), hcp: r.guestNoHandicap ? 0 : x.hcpOf(r) })), { format: ev.format, si: x.si, teamHcp: th ? th.value : null });
      if (ts.complete) made = { ...base, gross: ts.gross, net: ts.net, handicapUsed: ts.kind === 'one' && th ? th.value : null, teamHandicap: x.teamHcpSaved(th), holes: ts.holes, netHoles: ts.netHoles, players: ts.players, ballKind: ts.kind };
    } else if (live.some(r => r._id === e._id)) {
      const holes = holesOf(e, day, true);
      if (holes.every(h => h != null)) { const gross = holes.reduce((a, b) => a + b, 0), hcp = th ? th.value : x.hcpOf(e); made = { ...base, gross, net: hcp == null ? null : x.round2(gross - hcp), handicapUsed: hcp, teamHandicap: x.teamHcpSaved(th), holes }; }
    }
    if (made) await saveScore(id, () => made);
    else if (!live.length) await wixData.remove('Scores', id, SA).catch(() => {}); // W/D or no-show: an earlier full score must not place
    else { // a card that was complete and is not any more (a hole cleared, a partner back from W/D): its old total must not place. A total the board typed stays.
      const old = await wixData.get('Scores', id, FRESH).catch(() => null), h = old && Array.isArray(old.players) && old.players.length && Array.isArray(old.holes) ? old.holes : null;
      if (h && h.length === 18 && h.every(v => v != null) && h.reduce((a, b) => a + Number(b), 0) === Number(old.gross)) await wixData.remove('Scores', id, SA).catch(() => {});
    }
    const now = await Promise.all(rows.map(r => wixData.get('Entries', r._id, FRESH)));
    if (sig(now.map((r, k) => r || rows[k])) === was) return !!made;
  }
  return false;
}
/** The posted score of one side (players who share a card), or of a player on an own card. true = complete, false = not yet, null = a card changed meanwhile. */
async function postSide(x, e, side) {
  const { ev, day } = x, id = ev._id + '-d' + day + '-' + (side ? side.id : e._id), OK = ['entered', 'WD', 'NS', 'DQ'];
  const read = async () => side ? (await wixData.query('Entries').eq('eventId', ev._id).limit(1000).find(FRESH)).items.filter(r => OK.includes(r.status || 'entered') && (sharedSide(r, day) || {}).id === side.id).sort((a, b) => String(a._id).localeCompare(String(b._id))) : [await wixData.get('Entries', e._id, FRESH)];
  const sig = l => JSON.stringify(l.map(r => [r._id, r.holeRev || '', r.status || '', r.tournamentHandicap, r.guestNoHandicap])), rows = await read(), was = sig(rows);
  const base = { organizationId: ev.organizationId, eventId: ev._id, day, entryId: e._id, teamId: null, memberId: side ? null : e.memberId, flightNumber: e.flightNumber, format: side ? side.format : said(e, day), enteredBy: x.by, postedToGhin: false, sides: true, ...(side ? { side: side.id } : {}) }; // sides: a round where who plays what was set is never an MGA handicap round (birdieMania.js)
  let made = null;
  if (side) {
    const ts = teamScore(rows.map(r => ({ entryId: r._id, memberId: r.memberId || null, name: r.playerName || r.guestName || '', status: r.status, holes: holesOf(r, day, true), hcp: r.guestNoHandicap ? 0 : x.hcpOf(r) })), { format: side.format, si: x.si });
    if (ts.complete) made = { ...base, gross: ts.gross, net: ts.net, handicapUsed: null, holes: ts.holes, netHoles: ts.netHoles, players: ts.players, ballKind: ts.kind };
  } else if (!['WD', 'NS'].includes(rows[0].status || 'entered')) {
    const holes = holesOf(rows[0], day, true), hcp = x.hcpOf(rows[0]);
    if (holes.every(h => h != null)) { const gross = holes.reduce((a, b) => a + b, 0); made = { ...base, gross, net: hcp == null ? null : x.round2(gross - hcp), handicapUsed: hcp, holes }; }
  }
  if (made) await saveScore(id, () => made);
  else { const old = await wixData.get('Scores', id, FRESH).catch(() => null); if (old && /\(hole by hole\)|\(capture\)/.test(String(old.enteredBy || ''))) await wixData.remove('Scores', id, SA).catch(() => {}); } // a hole cleared after the card was full
  return sig(await read()) === was ? !!made : null;
}
const said = (e, day) => (sideOf(e, day) || {}).format || '';

/** Formats where the board typing a team's gross leaves the net to the cards (each partner's own ball). */
export const netFromCards = row => !!(row && row.ballKind === 'own' && Array.isArray(row.players) && row.players.length);
export { teamBallKind };
