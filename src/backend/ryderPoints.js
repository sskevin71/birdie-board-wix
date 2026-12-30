// The Sterling MGA Ryder Cup's Player of the Year points, from the result the board posts on the Ryder Cup page.
// Kevin, Dec 30 2026: "We always advertise Player of the Year points as like 10, 7, 5, 3 or 8, 3, and then in the background we add the 2 points
// for participation. That's in every case." So the page and the rules sheet show only the points on offer (POY points in the page's Setup),
// and the season points add the event's points for playing (Events.participationPoints), the same way every other event does.
// Before this, posting on the Ryder Cup page never reached the season points: they had to be put in by hand.
import wixData, { swapStart, swapRows } from 'backend/safeData';

export const RYDER_STORE = 'bbsEvents/sterling-mga-ryder-cup-2027', RYDER_EVENT = '2027-mga-ryder-cup';
const OPTS = { suppressAuth: true };
const key = s => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, ' ').trim();
const num = v => Number(v) || 0;

/** One results row a player. `lines` are the page's own: { name, team, won, points } with the advertised points.
 *  A name that is not one member's (not on the roster, or two members share it) gets a row and no points, and is listed in `missing`. */
export function ryderRows(lines, members, ev, per = 0) {
  const by = new Map(); for (const m of members || []) { const k = key(m.firstName + ' ' + m.lastName); by.set(k, by.has(k) ? null : m); }
  const part = ev.participationPoints != null ? num(ev.participationPoints) : 2, missing = [], rows = [];
  for (const l of lines || []) {
    const m = by.get(key(l.name)), counts = !!m && ev.countsForPOY !== false; if (!m) missing.push(l.name);
    const finish = counts ? num(l.points) : 0, play = counts ? part : 0;
    rows.push({ organizationId: ev.organizationId, eventId: ev._id, eventName: ev.title, eventDate: ev.startDate, season: ev.season, flightNumber: 1, unitId: 'ryder-' + (l.won ? 'won' : 'lost'), unitName: l.team,
      memberId: m ? m._id : null, playerName: m ? m.lastName + ', ' + m.firstName : l.name, isGuest: !m, status: 'played', placeText: l.won ? 'Winning team' : '',
      finishPoints: finish, participationPoints: play, points: finish + play, prize: l.won ? num(per) : 0 });
  }
  return { rows, missing };
}

/** After the Ryder Cup page saves: a newly posted result goes to the season points, a reopened one comes off. Anything else does nothing. */
export async function ryderPosted(path, was, now) {
  if (path !== RYDER_STORE) return null;
  const a = (was && was.posted) || null, b = (now && now.posted) || null;
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  const ev = await wixData.get('Events', RYDER_EVENT, OPTS); if (!ev) return null;
  const start = await swapStart('Results', RYDER_EVENT);
  if (!b) { await swapRows('Results', RYDER_EVENT, [], start, { resultsPublishedAt: null, status: 'closed' }); return { rows: 0, missing: [] }; }
  const members = []; let r = await wixData.query('Members').eq('organizationId', ev.organizationId).limit(1000).find(OPTS); members.push(...r.items); while (r.hasNext && r.hasNext()) { r = await r.next(); members.push(...r.items); }
  const o = ryderRows(b.poy, members, ev, b.per);
  await swapRows('Results', RYDER_EVENT, o.rows, start, { resultsPublishedAt: new Date(), status: 'complete' });
  return { rows: o.rows.length, missing: o.missing };
}
