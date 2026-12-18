// Birdie Board Solutions — Sterling queue S-014 item 7 (Kevin, Dec 9 2026): "My Season — what I paid and what I owe".
// One row per MGA event of the season in date order, for the signed-in member only: signed up (date) or not, played
// (yes / no show / WD / skipped), Hole-in-One Club paid, skins paid, amount paid. Rows he skipped, or played without the
// Hole-in-One paid, are flagged red. The owe sentence uses hioMemberYear (backend/hioClub.js: $5 a tournament, back pay to
// stay in); this file does no Hole-in-One money rules of its own. Pure (no Wix imports) so tests/local/my-season.mjs runs it.

// Same rule as backend/testEvent.js isTestEvent (kept inline: this file has no imports so the local tests run it).
const isTestEvent = ev => !!(ev && (ev.testEvent === true || ev.practice || ev.testData || /^\s*(practice|qa test|test)\b/i.test(String(ev.title || ''))));
const PAID = s => s === 'collected' || s === 'paid_out' || s === 'paid';
const PRACTICE = /^\s*practice\b/i;
const dayKey = d => { const x = new Date(d); return isNaN(x.getTime()) ? '' : x.toISOString().slice(0, 10); };
const r2 = n => Math.round(Number(n || 0) * 100) / 100;
const ordinal = n => { n = Number(n); if (!n) return ''; const v = n % 100; return n + (v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')); };
const money = n => { n = Math.round(Number(n || 0) * 100) / 100; return '$' + (Number.isInteger(n) ? String(n) : n.toFixed(2)); };

/**
 * @param {object} o
 * @param {object[]} o.events   the season's MGA events (any status but cancelled; drafts count, the 2027 schedule is still draft)
 * @param {object[]} o.entries  this member's Entries rows
 * @param {object[]} o.results  this member's Results rows for those events
 * @param {object[]} o.charges  this member's ClubCharges rows (any status)
 * @param {(ev:object)=>boolean} o.h1Eligible   the event counts for the Hole-in-One Club (mga.web _cmH1Eligible)
 * @param {(ev:object)=>boolean} o.skinsOffered the event offers skins (mga.web _cmSkinsOffered)
 * @param {object|null} o.hioYear  hioMemberYear(...) for the season, or null
 * @param {Date} [o.now]
 * S-015 (Kevin, Dec 9 2026, 2:47 PM): My Results is the whole year. Each row also carries finish, POY points, money won,
 * skins won and what was paid; totals on top. Optional:
 * @param {object[]} [o.skinsWon]  SidePrizes rows of skins won by this member (eventId, amount)
 * @param {object} [o.dues]        checkIn.js memberDues(...) for the next tournament: rows owed from before (Hole-in-One) are red
 *                                 (a waived or paid row is no longer red); without it, skipped / Hole-in-One not paid are red
 */
export function seasonList(o) {
  const now = o.now ? new Date(o.now) : new Date();
  const today = dayKey(now);
  const evs = (o.events || []).filter(e => e && e.status !== 'cancelled' && !PRACTICE.test(String(e.title || '')) && !isTestEvent(e))
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  const entBy = new Map(); for (const e of o.entries || []) { const was = entBy.get(e.eventId); if (!was || (e.status === 'entered' && was.status !== 'entered')) entBy.set(e.eventId, e); }
  const resBy = new Map(); for (const r of o.results || []) if (!resBy.has(r.eventId)) resBy.set(r.eventId, r);
  const live = (o.charges || []).filter(c => c && c.status !== 'void');
  const rows = evs.map(ev => {
    const en = entBy.get(ev._id) || null, rs = resBy.get(ev._id) || null;
    const past = dayKey(ev.endDate || ev.startDate) < today;
    const signed = !!(en && en.status !== 'cancelled' && en.status !== 'withdrawn-before');
    const st = String((rs && rs.status) || (en && en.status) || '').toUpperCase();
    let played;
    if (!past) played = signed ? 'signed up' : 'coming up';
    else if (st === 'NS') played = 'no show';
    else if (st === 'WD') played = 'WD';
    else if (st === 'DQ') played = 'DQ';
    else if (rs || (en && en.status === 'entered')) played = 'yes';
    else played = 'skipped';
    const h1On = !!(o.h1Eligible && o.h1Eligible(ev));
    const h1 = live.filter(c => /^h1_/.test(c.type) && c.forEventId === ev._id);
    const h1Paid = h1.some(c => PAID(c.status));
    const skOn = !!(o.skinsOffered && o.skinsOffered(ev));
    const sk = live.filter(c => c.type === 'skins' && (c.eventId === ev._id || c.forEventId === ev._id));
    const skPaid = sk.some(c => PAID(c.status));
    const amount = live.filter(c => PAID(c.status) && (c.eventId === ev._id || c.forEventId === ev._id)).reduce((t, c) => t + (Number(c.amount) || 0), 0)
      + (en && (en.feePaid === true || en.paid === true) ? Number(en.feeOwed || ev.entryFee || 0) : 0);
    const skipped = past && played === 'skipped';
    const h1Missed = past && h1On && !h1Paid;
    // S-015: finish, POY points, money won (Results rows: one per place kind), skins won (SidePrizes), paid by kind.
    const mine = (o.results || []).filter(r => r.eventId === ev._id);
    const placed = mine.filter(r => r.placeText || r.place).sort((a, b) => (Number(a.place) || 99) - (Number(b.place) || 99));
    const finish = placed.length ? placed.map(r => (r.placeKind ? r.placeKind + ' ' : '') + (r.placeText || ordinal(r.place))).filter((x, i, a) => a.indexOf(x) === i).join(' · ') : '';
    const points = mine.reduce((m, r) => Math.max(m, Number(r.points) || 0), 0);
    const won = mine.reduce((t, r) => t + (Number(r.prize) || 0), 0);
    const skWon = (o.skinsWon || []).filter(p => p.eventId === ev._id).reduce((t, p) => t + (Number(p.amount) || 0), 0);
    const forEv = c => c.forEventId ? c.forEventId === ev._id : c.eventId === ev._id; // a back-pay line paid at a later event belongs to the event it pays for
    const paidOf = re => live.filter(c => PAID(c.status) && re.test(String(c.type || '')) && forEv(c)).reduce((t, c) => t + (Number(c.amount) || 0), 0);
    const waived = live.some(c => /_waived$/.test(c.type) && c.forEventId === ev._id);
    return {
      eventId: ev._id, title: ev.title || '', startDate: ev.startDate, endDate: ev.endDate || null, past,
      signedUp: signed ? (en.signedUpAt || en._createdDate || null) : null, played,
      hio: h1On ? (h1Paid ? 'paid' : past ? 'not paid' : '–') : 'not offered',
      skins: !skOn ? 'not offered' : skPaid ? 'paid' : past && signed ? 'not paid' : '–',
      paid: Math.round(amount * 100) / 100, paidText: amount > 0 ? money(amount) : '–',
      red: skipped || h1Missed, why: [skipped ? 'skipped' : '', h1Missed ? 'Hole-in-One not paid' : ''].filter(Boolean).join(' · '),
      finish: finish || (past && (played === 'yes') ? 'played' : ''), points: r2(points), won: r2(won), wonText: won > 0 ? money(won) : '–',
      skinsWon: r2(skWon), skinsWonText: skWon > 0 ? money(skWon) : '–', hioPaid: r2(paidOf(/^h1_/)), skinsPaid: r2(paidOf(/^skins/)), waived,
    };
  });
  // S-015: with the check-in dues, red = owed from before (Hole-in-One back pay; skins have none), until paid or waived.
  const d = o.dues || null;
  if (d) {
    const hb = new Set(((d.hioBack || {}).events || []).map(e => e._id));
    for (const r of rows) {
      const why = [r.played === 'skipped' || r.played === 'no show' ? r.played : '', hb.has(r.eventId) ? 'Hole-in-One ' + money(((d.hioBack.events.find(e => e._id === r.eventId)) || {}).fee) + ' not paid' : ''].filter(Boolean);
      r.red = hb.has(r.eventId); r.why = r.red ? why.join(' · ') : (r.waived ? 'waived by the board' : '');
    }
  }
  const totals = { points: r2(rows.reduce((t, r) => t + (r.points || 0), 0)), won: r2(rows.reduce((t, r) => t + (r.won || 0), 0)), skinsWon: r2(rows.reduce((t, r) => t + (r.skinsWon || 0), 0)),
    owed: d ? r2(d.total) : null, backOwed: d ? r2(d.backTotal) : null };
  const y = o.hioYear || null;
  let owe;
  if (!rows.some(r => r.past)) owe = rows.length ? 'Nothing owed yet: the season has not started.' : 'No MGA tournaments on the schedule yet.';
  else if (y && y.behind > 0) owe = `You've missed ${y.behind} tournament${y.behind === 1 ? '' : 's'} — you now owe ${money(y.balance)} to stay in the Hole-in-One Club.`;
  else if (y && y.balance > 0) owe = `You're up to date. The next tournament's Hole-in-One Club is ${money(y.balance)}.`;
  else owe = 'You owe nothing: you are up to date.';
  return { rows, owe, missed: rows.filter(r => r.red).length, totals };
}
