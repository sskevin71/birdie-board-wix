// Birdie Board Solutions — MGA Hole-in-One Club ledger rules (pure functions, no Wix imports).
// P4 item 15 of the Sterling MGA board plan (board decision Dec 3 2026, replaces the old "skip HIO" rule):
//   starts at the Jan 9 2027 tournament; MGA tournaments only (not the club's own events: Club Championship,
//   Senior Club Championship, Member-Guest); $5 per tournament in 2027; cash collected each morning before the
//   tournament; a member may pay the year up front or pay as he goes. Only the ledger is built: a board member at
//   check-in ticks who paid and for how many events, each member sees paid-through and what he owes, and the pot
//   shows on the Sterling MGA home. No online payment. The payout, split and year-end drawing rules are not built
//   (Kurt and Jason are writing them).

// Same rule as backend/testEvent.js isTestEvent (kept inline: this file has no imports so the local tests run it).
const isTestEvent = ev => !!(ev && (ev.testEvent === true || ev.practice || ev.testData || /^\s*(practice|qa test|test)\b/i.test(String(ev.title || ''))));
// potStart: money in the pot before the first event. Kevin, Dec 18 2026, 7:01 PM Central: "0 is at 2027, not 2650. That was
// just a number." (Kurt's Dec 17 "Current HIO Pot $2,650" was only a sample figure.) The 2027 pot starts at $0 and builds from
// what members pay in. A ClubMoneySettings row may set h1PotStart instead.
export const STERLING_HIO = { starts: '2027-01-09', fee: { 2027: 5 }, potStart: 0 };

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

/** The fee for an event: the one typed in the event's set-up, else the season's fee from the rule, else the club's general fee. */
export function hioFee(ev, rule, generalFee) {
  const own = ev && ev.details ? ev.details.h1Fee : null; // Kevin, Dec 31 2026: the event's set-up governs
  if (own != null && own !== '' && Number(own) >= 0) return Number(own);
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

/* Kevin, Dec 18 2026 (held item SA-6, "I uploaded the rules... They're on the website"): the Hole-in-One pot event by event,
   from the posted HIO Club rules (membersApp HIO_RULES):
   - each qualifying event's pot = what carried in + the fees paid for that event (a member who pays the year up front has $5
     allocated to each event, so paid-ahead money lands in its own event's pot, not January's);
   - a hole-in-one in a qualifying event by a member who paid that event's fee wins that event's pot; several split it (to the cent,
     any odd cent carries); the pot then starts over in the next event; no hole-in-one: the whole pot carries over;
   - no hole-in-one in December: the balance (December entries included) goes to a drawing among members paid for all the
     qualifying events, present to win; the board sets how many names are drawn before December.
   The first event starts from rule.potStart ($0 for Sterling's 2027: Kevin, Dec 18 2026).
   aces: [{ eventId, memberId, name, hole }]. names: { memberId: name } for the drawing list. Read only. */
const r2 = v => Math.round((Number(v) || 0) * 100) / 100;
const BACK_PAY_GRACE_DAYS = 7;
function centralDay(d) { if (!d) return ''; const x = new Date(d); return isNaN(x.getTime()) ? '' : x.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }); }
function addDays(day, n) { if (!day) return ''; const x = new Date(day + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
export function hioPotRun(seasonEvents, lines, aces, rule, opts = {}) {
  const evs = seasonEvents || [];
  const today = String(opts.today || new Date().toISOString()).slice(0, 10);
  const kind = sameKindLines(lines, evs).filter(l => /^h1_/.test(l.type));
  const paidLines = kind.filter(l => PAID(l.status));
  const paidIn = new Map(evs.map(e => [e._id, 0])), paidBy = new Map(evs.map(e => [e._id, new Set()]));
  const evDay = e => dayOf(e.endDate || e.startDate), idx = new Map(evs.map((e, i) => [e._id, i]));
  for (const l of paidLines) {
    if (!paidIn.has(l.forEventId)) continue;
    // SA-15 fix 1 (APPROVED BY KEVIN Dec 22 2026): back pay (money for an event already played, taken at a later event) goes into
    // the pot of the event where it was paid, never into a pot already played (and perhaps already won). The pot it lands in is
    // the later of: the event paid for, the event the line was written at (eventId), and, for money marked collected more than a
    // week after the event it pays for (Central day; a board member typing in the cash a day or two late does not move it), the
    // first qualifying event on or after the day it was collected (after the last event: the last one). Paid-ahead money still
    // sits in its own event. Who may win an event is unchanged (forEventId).
    let at = idx.get(l.forEventId);
    if (idx.has(l.eventId)) at = Math.max(at, idx.get(l.eventId));
    const cd = centralDay(l.collectedAt);
    if (cd && cd > addDays(evDay(evs[at]), BACK_PAY_GRACE_DAYS)) { const k = evs.findIndex(e => evDay(e) >= cd); at = Math.max(at, k < 0 ? evs.length - 1 : k); }
    const into = evs[at]._id;
    paidIn.set(into, r2(paidIn.get(into) + (Number(l.amount) || 0)));
    if (l.memberId) paidBy.get(l.forEventId).add(l.memberId);
  }
  // SA-15 fix 2: a member must be paid up (or let off by the board: status waived) for every earlier qualifying event to keep
  // taking part (posted rule: missed fees are made up at the next event he plays). A hole-in-one by a member who paid this event
  // but still owes back pay is his win, but the payout is held (amount 0, held = his share) until the board collects or waives it;
  // his share does not carry over to the next event.
  const settled = new Map(evs.map(e => [e._id, new Set()]));
  for (const l of kind) if ((PAID(l.status) || l.status === 'waived') && l.memberId && settled.has(l.forEventId)) settled.get(l.forEventId).add(l.memberId);
  const owes = (mid, i) => evs.slice(0, i).filter(e => !settled.get(e._id).has(mid));
  // The money on hand goes into the club's first season only (2027). Each later season starts at $0: Kevin, Dec 18 2026,
  // "it will not carry over to 2028. It will stay 2027" (no hole-in-one by December: the balance goes to the drawing).
  const firstSeason = rule && rule.starts ? String(rule.starts).slice(0, 4) : null;
  const startsHere = !firstSeason || !evs.length || seasonOf(evs[0]) === firstSeason;
  let carry = startsHere ? r2((rule && rule.potStart) || 0) : 0;
  const rows = evs.map((e, i) => {
    const carriedIn = carry, pin = paidIn.get(e._id), pot = r2(carriedIn + pin);
    const mine = (aces || []).filter(a => a && a.eventId === e._id);
    const win = mine.filter(a => a.memberId && paidBy.get(e._id).has(a.memberId));
    const each = win.length ? Math.floor(pot * 100 / win.length) / 100 : 0;
    carry = win.length ? r2(pot - each * win.length) : pot;
    return { _id: e._id, n: i + 1, title: e.title, startDate: e.startDate, played: dayOf(e.endDate || e.startDate) < today,
      carriedIn, paidIn: pin, members: paidBy.get(e._id).size, pot,
      winners: win.map(a => {
        const back = owes(a.memberId, i);
        if (!back.length) return { memberId: a.memberId, name: a.name || '', hole: a.hole || null, amount: each };
        return { memberId: a.memberId, name: a.name || '', hole: a.hole || null, amount: 0, held: each,
          owesBackPay: { events: back.length, titles: back.map(x => x.title), amount: r2(back.reduce((t, x) => t + hioFee(x, rule, opts.generalFee), 0)) } };
      }),
      notInClub: mine.filter(a => !win.includes(a)).map(a => ({ memberId: a.memberId || null, name: a.name || '', hole: a.hole || null })),
      carriedOut: carry };
  });
  const next = rows.find(r => !r.played) || null;
  const last = rows[rows.length - 1] || null;
  // Paid for every qualifying event (the $60 for 2027): the only members who can be drawn.
  const allPaid = evs.length ? [...paidBy.get(evs[0]._id)].filter(id => evs.every(e => paidBy.get(e._id).has(id))) : [];
  const names = opts.names || {};
  const n = Math.round(Number(opts.drawNames) || 0);
  const drawingPot = last ? (last.winners.length ? 0 : last.carriedOut) : 0;
  const drawing = {
    due: !!(last && last.played && !last.winners.length), pot: drawingPot,
    names: n > 0 ? n : null, each: n > 0 && drawingPot > 0 ? Math.floor(drawingPot * 100 / n) / 100 : null,
    eligible: allPaid.map(id => ({ memberId: id, name: names[id] || '' })).sort((a, b) => String(a.name).localeCompare(String(b.name))),
  };
  return { rows, next: next ? { _id: next._id, title: next.title, startDate: next.startDate, pot: next.pot } : null,
    paidOut: r2(rows.reduce((t, r) => t + r.winners.reduce((s, w) => s + w.amount, 0), 0)),
    held: r2(rows.reduce((t, r) => t + r.winners.reduce((s, w) => s + (w.held || 0), 0), 0)), drawing };
}
