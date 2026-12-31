// The Sterling MGA Ryder Cup's Player of the Year points, from the result the board posts on the Ryder Cup page.
// Kevin, Dec 30 2026: "We always advertise Player of the Year points as like 10, 7, 5, 3 or 8, 3, and then in the background we add the 2 points
// for participation. That's in every case." So the page and the rules sheet show only the points on offer (POY points in the page's Setup),
// and the season points add the event's points for playing (Events.participationPoints), the same way every other event does.
// Before this, posting on the Ryder Cup page never reached the season points: they had to be put in by hand.
//
// Kevin, Dec 31 2026: "we create a new tournament and it ends up being another Ryder Cup ... there's points involved, money involved. So as we
// set that up, is that where you're looking for it?" Yes: the event's own set-up (Events.details.ryder, the entry fee and the points for
// playing) is the one place. The page shows those numbers, a change on the page's Setup is written to the event, and the season points are
// worked out from the event. A new cup made on the board has its own page data under cup-<event id>.
import wixData, { swapStart, swapRows } from 'backend/safeData';
import { ryderNumbers, setupDiff } from 'backend/eventSetup';
import { logSetup } from 'backend/setupLog';

export const RYDER_STORE = 'bbsEvents/sterling-mga-ryder-cup-2027', RYDER_EVENT = '2027-mga-ryder-cup';

const OPTS = { suppressAuth: true };
/** What the 2027 MGA cup's page has shown since November (Dec 30: "It's 8,3 plus 2"). Used only until the board saves the event with its own numbers. */
const PAGE_2027 = { entry: 70, winPoints: 8, losePoints: 3, payout: 'fixed', winPay: 140, matchWin: 1, matchHalf: 0.5 };
const COLL = 'BBSStore', idOf = p => p.replace(/\//g, '~');
/** The Events row behind a Ryder Cup page's document; '' for a page that is not a board event (Bill Henry's cup keeps its own Setup). */
export function cupEventId(path) { const p = String(path || ''); if (p === RYDER_STORE) return RYDER_EVENT; const m = p.match(/^bbsEvents\/cup-([A-Za-z0-9_-]{1,76})$/); return m ? m[1] : ''; }
const cupPath = ev => (ev._id === RYDER_EVENT ? RYDER_STORE : 'bbsEvents/cup-' + ev._id);
/** The address of an event's Ryder Cup page. */
export const cupPage = ev => '/ryder-cup?cup=mga' + (ev._id === RYDER_EVENT ? '' : '&event=' + encodeURIComponent(ev._id));
const blank = v => v === null || v === undefined || v === '';
// page setting <-> where it lives on the event
const MAP = [['entry', 'entryFee'], ['poy', 'countsForPOY'], ['poyWin', 'winPoints'], ['poyLose', 'losePoints'], ['payout', 'payout'], ['winPay', 'winPay'], ['matchWin', 'matchWin'], ['matchHalf', 'matchHalf']];
/** The event's numbers in the page's own words. Blank ones are left out, so the page keeps what it has. */
export function cupSettings(ev) {
  const r = ryderNumbers(ev) || {}, o = {};
  for (const [k, f] of MAP) { const v = f === 'entryFee' || f === 'countsForPOY' ? ev[f] : r[f]; if (!blank(v)) o[k] = f === 'entryFee' ? num(v) : v; }
  return o;
}
/** The page's document with the event's numbers in it. _ev is what was handed out, so a save can tell a changed number from an old copy. */
export async function cupOverlay(path, data) {
  const ev = await wixData.get('Events', cupEventId(path), OPTS).catch(() => null); if (!ev) return data;
  const own = cupSettings(ev), d = Object.assign({}, data || {}), day = x => (x ? new Date(x).toISOString().slice(0, 10) : '');
  if (!data && !Object.keys(own).length) return data;
  const days = {}; for (const [k, v] of [['day1', ev.startDate], ['day2', ev.endDate]]) if (v && !(d.settings || {})[k]) days[k] = day(v);
  if (path !== RYDER_STORE) Object.assign(d, { name: ev.title || '', short: ev.title || '', course: ev.courseName || '' });
  d.settings = Object.assign({}, d.settings || {}, days, own, { _ev: own });
  return d;
}
/** A page save: a number the admin changed on the page goes to the event; everything else keeps the event's number. Returns the document to store. */
export async function cupFromPage(path, data, by) {
  const st = data && data.settings; if (!st || typeof st !== 'object') return data;
  const ev = await wixData.get('Events', cupEventId(path), OPTS).catch(() => null), seen = st._ev || {}, clean = Object.assign({}, st); delete clean._ev;
  if (!ev) return Object.assign({}, data, { settings: clean });
  const was = JSON.parse(JSON.stringify(ev)), r = Object.assign({}, (ev.details && ev.details.ryder) || {}); let moved = false;
  for (const [k, f] of MAP) {
    if (blank(st[k]) || String(st[k]) === String(seen[k])) continue;
    if (blank(seen[k]) && !st._ev) continue; // a page opened before this went live: its numbers are the old built-in ones
    if (f === 'entryFee') ev.entryFee = num(st[k]); else if (f === 'countsForPOY') ev.countsForPOY = st[k] === true; else r[f] = f === 'payout' ? String(st[k]) : num(st[k]);
    moved = true;
  }
  if (moved) {
    if (Object.keys(r).length) ev.details = Object.assign({}, ev.details || {}, { ryder: r });
    await wixData.update('Events', ev, OPTS);
    await logSetup({ eventId: ev._id, title: ev.title, organizationId: ev.organizationId, by, where: 'Ryder Cup page Setup', changes: setupDiff(was, ev) });
  }
  return Object.assign({}, data, { settings: Object.assign(clean, cupSettings(ev)) });
}
/** The numbers a cup's page shows today while the event itself has none, for the board's form to offer. */
export async function ryderPageNumbers(ev) {
  const it = await wixData.get(COLL, idOf(cupPath(ev)), OPTS).catch(() => null), st = (it && it.data && it.data.settings) || {};
  const base = ev._id === RYDER_EVENT ? PAGE_2027 : null, o = {};
  for (const [k, f] of MAP) if (f !== 'countsForPOY') { const n = f === 'entryFee' ? 'entry' : f, v = !blank(st[k]) ? st[k] : base ? base[n] : null; if (!blank(v)) o[n] = v; }
  return Object.keys(o).length ? o : null;
}
const key = s => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, ' ').trim();
const num = v => Number(v) || 0;

/** One results row a player. `lines` are the page's own: { name, team, won, points } with the advertised points.
 *  A name that is not one member's (not on the roster, or two members share it) gets a row and no points, and is listed in `missing`. */
export function ryderRows(lines, members, ev, per = 0) {
  const by = new Map(); for (const m of members || []) { const k = key(m.firstName + ' ' + m.lastName); by.set(k, by.has(k) ? null : m); }
  const part = ev.participationPoints != null ? num(ev.participationPoints) : 2, missing = [], rows = [], own = ryderNumbers(ev) || {};
  if (own.payout === 'fixed') per = own.winPay || 0; else if (own.payout === 'none') per = 0; // split: the page's own share of the entry money
  for (const l of lines || []) {
    const m = by.get(key(l.name)), counts = !!m && ev.countsForPOY !== false; if (!m) missing.push(l.name);
    const pts = l.won ? own.winPoints : own.losePoints, finish = counts ? num(pts != null ? pts : l.points) : 0, // the event's points, not the page's copy
      play = counts ? part : 0;
    rows.push({ organizationId: ev.organizationId, eventId: ev._id, eventName: ev.title, eventDate: ev.startDate, season: ev.season, flightNumber: 1, unitId: 'ryder-' + (l.won ? 'won' : 'lost'), unitName: l.team,
      memberId: m ? m._id : null, playerName: m ? m.lastName + ', ' + m.firstName : l.name, isGuest: !m, status: 'played', placeText: l.won ? 'Winning team' : '',
      finishPoints: finish, participationPoints: play, points: finish + play, prize: l.won ? num(per) : 0 });
  }
  return { rows, missing };
}

/** After the Ryder Cup page saves: a newly posted result goes to the season points, a reopened one comes off. Anything else does nothing. */
export async function ryderPosted(path, was, now) {
  const id = cupEventId(path); if (!id) return null;
  const a = (was && was.posted) || null, b = (now && now.posted) || null;
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  const ev = await wixData.get('Events', id, OPTS); if (!ev) return null;
  const start = await swapStart('Results', id);
  if (!b) { await swapRows('Results', id, [], start, { resultsPublishedAt: null, status: 'closed' }); return { rows: 0, missing: [] }; }
  const members = []; let r = await wixData.query('Members').eq('organizationId', ev.organizationId).limit(1000).find(OPTS); members.push(...r.items); while (r.hasNext && r.hasNext()) { r = await r.next(); members.push(...r.items); }
  const o = ryderRows(b.poy, members, ev, b.per);
  await swapRows('Results', id, o.rows, start, { resultsPublishedAt: new Date(), status: 'complete' });
  return { rows: o.rows.length, missing: o.missing };
}
