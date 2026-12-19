// Birdie Board Solutions — MGA Hole-in-One Club ledger rules (pure functions, no Wix imports).
// P4 item 15 of the Sterling MGA board plan (board decision Dec 3 2026, replaces the old "skip HIO" rule):
//   starts at the Jan 9 2027 tournament; MGA tournaments only (not the club's own events: Club Championship,
//   Senior Club Championship, Member-Guest); $5 per tournament in 2027; cash collected each morning before the
//   tournament; a member may pay the year up front or pay as he goes. Only the ledger is built: a board member at
//   check-in ticks who paid and for how many events, each member sees paid-through and what he owes, and the pot
//   shows on the Sterling MGA home. No online payment. The payout, split and year-end drawing follow the Hole in One Club
//   rules the MGA posted (membersApp HIO_RULES; Kevin, Dec 18 2026, Sterling queue SA-6): see the end of this file.

// Same rule as backend/testEvent.js isTestEvent (kept inline: this file has no imports so the local tests run it).
const isTestEvent = ev => !!(ev && (ev.testEvent === true || ev.practice || ev.testData || /^\s*(practice|qa test|test)\b/i.test(String(ev.title || ''))));
// potStart: the Hole-in-One pot already on hand (Kurt Lilley, Dec 17 2026: "Current HIO Pot $2,650"). The members' home
// shows potStart + the Hole-in-One money collected at check-in. A ClubMoneySettings row may set h1PotStart instead.
// Never lower it when the pot is paid out: a recorded payout (MoneyBook kind 'hio-payout') takes the money out of the pot.
export const STERLING_HIO = { starts: '2027-01-09', fee: { 2027: 5 }, potStart: 2650 };

const CLUB_EVENT = /club\s*championship|member[\s-]*guest/i;
const HORSE = /horse\s*race/i;
const PRACTICE = /^\s*practice\b/i;

/** The board's rule for an organization; settings (ClubMoneySettings row) may set h1Starts and h1FeeBySeason. */
export function hioRule(orgId, row) {
  const r = row || {};
  const sterling = /^sterling-mga/.test(String(orgId || ''));
  const starts = r.h1Starts || (sterling ? STERLING_HIO.starts : null);
  const fees = Object.assign({}, sterling ? STERLING_HIO.fee : {}, r.h1FeeBySeason || {});
  const ps = r.h1PotStart != null && r.h1PotStart !== '' && !isNaN(Number(r.h1PotStart)) ? Number(r.h1PotStart) : (sterling ? STERLING_HIO.potStart : 0);
  return { starts: starts ? String(starts).slice(0, 10) : null, fees, mgaOnly: sterling || r.h1MgaOnly === true, potStart: ps };
}

function dayOf(d) { if (!d) return ''; const x = new Date(d); return isNaN(x.getTime()) ? '' : x.toISOString().slice(0, 10); }
// A board test event (backend/testEvent.js, Kevin Dec 17 2026) keeps a Hole-in-One season of its own (Events.season 9000 + year),
// so its charges and payments never mix with the real year and the real year never counts it.
const isBoardTestEv = ev => !!(ev && ev.testEvent === true);
export function seasonOf(ev) { if (isBoardTestEv(ev) && Number(ev.season) >= 9000) return String(ev.season); return String(new Date((ev && ev.startDate) || Date.now()).getFullYear()); }
/** Only the lines of the same kind as the season's events: test-season lines with a test season, real lines otherwise. */
export function sameKindLines(lines, seasonEvents) {
  const test = (seasonEvents || []).some(isBoardTestEv);
  return (lines || []).filter(l => (Number(l && l.season) >= 9000) === test);
}

/** The fee for an event: the season's fee from the rule, else the club's general fee. */
export function hioFee(ev, rule, generalFee) {
  const key = seasonOf(ev), k = Number(key) >= 9000 ? String(Number(key) - 7000) : key; // test season 9027 -> 2027's fee
  const f = rule && rule.fees ? rule.fees[k] : undefined;
  return f != null && f !== '' && !isNaN(Number(f)) ? Number(f) : Number(generalFee) || 0;
}

/** Does this event count for the Hole-in-One Club? An explicit h1Eligible on the event wins (the board's switch). */
export function hioEligible(ev, rule) {
  if (!ev || ev.status === 'cancelled') return false;
  if (ev.h1Eligible === false) return false;
  // board test event: counts in its own test season (so the board can try the club); other test / practice events never count
  if (isBoardTestEv(ev)) return true;
  if (isTestEvent(ev)) return false;
  if (ev.h1Eligible === true) return true;
  const d = ev.details || {};
  if (d.horseRace || HORSE.test(String(ev.format || '')) || HORSE.test(String(ev.title || ''))) return false;
  if (PRACTICE.test(String(ev.title || ''))) return false;
  if (rule && rule.starts && dayOf(ev.startDate) && dayOf(ev.startDate) < rule.starts) return false;
  if (rule && rule.mgaOnly && CLUB_EVENT.test(String(ev.title || ''))) return false;
  return true;
}

/** The season's Hole-in-One events in date order (drafts too: the 2027 schedule is still in draft). */
export function hioSeasonEvents(events, season, rule) {
  return (events || []).filter(e => seasonOf(e) === String(season) && hioEligible(e, rule))
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
}

const PAID = s => s === 'collected' || s === 'paid_out';

/**
 * A member's year: which events are paid, which are charged and not paid, paid-through (the last event of the unbroken run of
 * paid events from his first paid one), what he owes now, and what a whole year costs.
 * @param lines ClubCharges rows of this member (any status)
 * @param seasonEvents hioSeasonEvents(...)
 */
export function hioMemberYear(lines, seasonEvents, rule, generalFee, now = new Date()) {
  const h1 = sameKindLines(lines, seasonEvents).filter(l => /^h1_/.test(l.type) && l.status !== 'void');
  const byEv = new Map();
  for (const l of h1) { const k = l.forEventId; const was = byEv.get(k); if (!was || PAID(l.status)) byEv.set(k, l); }
  const evs = seasonEvents || [];
  const paidIds = evs.filter(e => byEv.has(e._id) && PAID(byEv.get(e._id).status)).map(e => e._id);
  let paidThrough = null;
  const first = evs.findIndex(e => paidIds.includes(e._id));
  if (first >= 0) { for (let i = first; i < evs.length && paidIds.includes(evs[i]._id); i++) paidThrough = evs[i]; }
  const owedLines = h1.filter(l => l.status === 'open');
  const yearFee = evs.reduce((t, e) => t + hioFee(e, rule, generalFee), 0);
  const left = evs.filter(e => new Date(e.endDate || e.startDate) >= new Date(new Date(now).toISOString().slice(0, 10) + 'T00:00:00Z'));
  const leftUnpaid = left.filter(e => !paidIds.includes(e._id));
  // Sterling queue S-009 (Kurt Lilley, Dec 7 2026): "Eligible tournament # 5 of 12 · Paid - 3 · Behind - 1 · Balance to continue
  // participation - $10". next = the number of the next Hole-in-One tournament still to be played (today's counts), in date
  // order; after the last one, next = the count. behind = tournaments already played (before today) he has not paid.
  // balance = the fees of those behind + the next tournament's fee when it is not paid yet (nothing for it once the season
  // is over): with the $5 2027 fee, 1 behind + the next = $10. Worked out here so the screen does no money sums; read only.
  const nextEv = left[0] || null;
  const played = nextEv ? evs.slice(0, evs.indexOf(nextEv)) : evs.slice();
  const behindEvs = played.filter(e => !paidIds.includes(e._id));
  const nextDue = nextEv && !paidIds.includes(nextEv._id) ? hioFee(nextEv, rule, generalFee) : 0;
  const balance = Math.round((behindEvs.reduce((t, e) => t + hioFee(e, rule, generalFee), 0) + nextDue) * 100) / 100;
  // Kurt Lilley's sketch (Dec 16 2026, via Kevin): the My 2027 Season box lists every Hole-in-One event as
  // Events | Entry | Paid | Owed. One row per event in date order: entry = the event's fee; paid = the fee when paid, $0 for an
  // event already played and not paid, null (blank) for the next or a later event not paid yet; owed = the running total of unpaid
  // fees up to and including the next event (the last one equals balance), null (blank) after the next event.
  let run = 0; const stop = nextEv ? evs.indexOf(nextEv) : evs.length - 1;
  const rows = evs.map((e, i) => {
    const fee = hioFee(e, rule, generalFee), isPaid = paidIds.includes(e._id);
    if (i <= stop && !isPaid) run = Math.round((run + fee) * 100) / 100;
    return { _id: e._id, n: i + 1, title: e.title, startDate: e.startDate, fee, paid: isPaid ? fee : (i < stop || (!nextEv && i <= stop) ? 0 : null), owed: i <= stop ? run : null, next: !!nextEv && i === stop };
  });
  return {
    rows,
    next: nextEv ? evs.indexOf(nextEv) + 1 : evs.length, seasonOver: !nextEv && evs.length > 0,
    behind: behindEvs.length, balance,
    events: evs.length, yearFee, paid: paidIds.length,
    paidThrough: paidThrough ? { _id: paidThrough._id, title: paidThrough.title, startDate: paidThrough.startDate } : null,
    owed: Math.round(owedLines.reduce((t, l) => t + (Number(l.amount) || 0), 0) * 100) / 100,
    owedEvents: owedLines.length,
    restOfYear: { events: leftUnpaid.length, amount: leftUnpaid.reduce((t, e) => t + hioFee(e, rule, generalFee), 0) },
  };
}

/**
 * Check-in: the member pays cash for `count` events starting at `fromEvent` (this morning's tournament).
 * Returns what to do: lines to mark collected (already charged, open) and lines to add (status collected).
 * Events already paid are skipped and do not use up the count.
 */
export function hioCheckInPlan(memberLines, seasonEvents, fromEventId, count, rule, generalFee) {
  const evs = seasonEvents || [];
  const at = evs.findIndex(e => e._id === fromEventId);
  if (at < 0) throw new Error('This event does not count for the Hole-in-One Club.');
  const n = Math.max(1, Math.min(evs.length - at, Math.round(Number(count) || 1)));
  const live = sameKindLines(memberLines, seasonEvents).filter(l => /^h1_/.test(l.type) && l.status !== 'void');
  const mark = [], add = [], skip = [];
  for (const e of evs.slice(at)) {
    if (mark.length + add.length >= n) break;
    const mine = live.filter(l => l.forEventId === e._id);
    if (mine.some(l => PAID(l.status))) { skip.push(e._id); continue; }
    const open = mine.find(l => l.status === 'open');
    if (open) mark.push(open._id);
    else { const fee = hioFee(e, rule, generalFee); add.push({ type: 'h1_event_fee', qty: 1, rate: fee, amount: fee, forEventId: e._id, forEventTitle: e.title, label: (e._id === fromEventId ? 'This event: ' : 'Paid ahead: ') + e.title }); }
  }
  const total = add.reduce((t, l) => t + l.amount, 0) + live.filter(l => mark.includes(l._id)).reduce((t, l) => t + (Number(l.amount) || 0), 0);
  return { mark, add, skip, events: mark.length + add.length, total: Math.round(total * 100) / 100 };
}

/* ---- Payouts (Sterling queue SA-6, approved by Kevin Dec 18 2026: "I uploaded the rules ... They're on the website") ----
   From the posted rules: a hole-in-one in a qualifying event wins the pot available for THAT event; more than one in the same
   event split it; the pot then starts over in the next qualifying event; no hole-in-one carries the money to the next one; money
   paid ahead goes into each event's own pot, not the January pot; nothing in by the December event = a drawing for the whole
   balance among eligible members paid for every qualifying event. Records only: nothing here moves money. */
const cents = x => Math.round((Number(x) || 0) * 100);
export const HIO_PAY_KIND = 'hio-payout'; // MoneyBook rows: eventId, how 'ace' | 'drawing', pot, winners [{memberId, name, amount}], removed
const endDay = ev => dayOf(ev.endDate || ev.startDate);

/** Every real qualifying event, all seasons, in date order: the pot carries over the new year when nobody wins it. */
export function hioRealEvents(events, rule) {
  return (events || []).filter(e => !isBoardTestEv(e) && hioEligible(e, rule)).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
}

/**
 * The pot event by event. A collected line goes in the later of the event it is for and the event it was paid at: paid ahead
 * = the event it is for; back pay = the event it was paid at. A line for an event that no longer counts goes in the first
 * event on or after the day it was paid.
 * @returns {{rows: {_id,title,startDate,season,carry,added,pot,paid,left}[], later: number}}
 */
export function hioPotByEvent(o) {
  const evs = o.events || [], at = new Map(evs.map((e, i) => [e._id, i])), added = evs.map(() => 0);
  let later = 0;
  for (const l of o.lines || []) {
    if (!l || !/^h1_/.test(l.type) || l.status !== 'collected') continue;
    const a = at.get(l.forEventId), b = at.get(l.eventId);
    let i = Math.max(a == null ? -1 : a, b == null ? -1 : b);
    if (i < 0) { const day = dayOf(l.collectedAt || l._createdDate) || '0000'; i = evs.findIndex(e => endDay(e) >= day); }
    if (i < 0) later += cents(l.amount); else added[i] += cents(l.amount);
  }
  const paidAt = {};
  for (const p of o.payouts || []) if (p && p.removed !== true) paidAt[p.eventId] = (paidAt[p.eventId] || 0) + (p.winners || []).reduce((t, w) => t + cents(w.amount), 0);
  let carry = cents(o.start);
  const rows = evs.map((e, i) => {
    const pot = carry + added[i], paid = paidAt[e._id] || 0, left = Math.max(0, pot - paid);
    const r = { _id: e._id, title: e.title, startDate: e.startDate, season: seasonOf(e), carry: carry / 100, added: added[i] / 100, pot: pot / 100, paid: paid / 100, left: left / 100 };
    carry = left; return r;
  });
  return { rows, later: later / 100 };
}

/** The current pot: what a hole-in-one at the next qualifying event (today's counts) would win. today = 'YYYY-MM-DD'. */
export function hioPotNow(o, today) {
  const { rows, later } = hioPotByEvent(o), evs = o.events || [];
  const i = evs.findIndex((e, k) => endDay(e) >= today && !(rows[k].paid > 0));
  if (i >= 0) return rows[i].pot;
  return (cents(rows.length ? rows[rows.length - 1].left : o.start) + cents(later)) / 100;
}

const covers = (lines, id, waived) => (lines || []).some(l => l.forEventId === id && /^h1_/.test(l.type) && (PAID(l.status) || (waived && l.type === 'h1_waived' && l.status !== 'void')));
/** Can this member win the pot at this event? Paid for it, and no earlier tournament of the season left unpaid (a board waiver counts). */
export function hioCanWin(lines, seasonEvents, eventId) {
  const evs = seasonEvents || [], at = evs.findIndex(e => e._id === eventId), mine = sameKindLines(lines, evs);
  if (at < 0) return { ok: false, why: 'this tournament does not count' };
  if (!covers(mine, eventId, false)) return { ok: false, why: 'not paid for this tournament' };
  const miss = evs.slice(0, at).filter(e => !covers(mine, e._id, true)).length;
  return miss ? { ok: false, why: 'owes back pay for ' + miss + ' missed tournament' + (miss === 1 ? '' : 's') } : { ok: true, why: '' };
}
/** The year-end drawing: paid for every qualifying tournament of the season. */
export function hioCanDraw(lines, seasonEvents) {
  const evs = seasonEvents || [], mine = sameKindLines(lines, evs), n = evs.filter(e => covers(mine, e._id, false)).length;
  return { ok: evs.length > 0 && n === evs.length, paid: n, of: evs.length };
}
/** Split to the cent; shares always add up to the total (odd cents go to the first names). */
export function hioSplit(total, n) {
  const t = cents(total), k = Math.max(0, Math.round(Number(n) || 0)); if (!k) return [];
  return Array.from({ length: k }, (_, i) => (Math.floor(t / k) + (i < t % k ? 1 : 0)) / 100);
}
