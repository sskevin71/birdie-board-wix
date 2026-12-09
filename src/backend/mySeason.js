// Birdie Board Solutions — Sterling queue S-014 item 7 (Kevin, Dec 9 2026): "My Season — what I paid and what I owe".
// One row per MGA event of the season in date order, for the signed-in member only: signed up (date) or not, played
// (yes / no show / WD / skipped), Hole-in-One Club paid, skins paid, amount paid. Rows he skipped, or played without the
// Hole-in-One paid, are flagged red. The owe sentence uses hioMemberYear (backend/hioClub.js: $5 a tournament, back pay to
// stay in); this file does no Hole-in-One money rules of its own. Pure (no Wix imports) so tests/local/my-season.mjs runs it.

const PAID = s => s === 'collected' || s === 'paid_out' || s === 'paid';
const PRACTICE = /^\s*practice\b/i;
const dayKey = d => { const x = new Date(d); return isNaN(x.getTime()) ? '' : x.toISOString().slice(0, 10); };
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
 */
export function seasonList(o) {
  const now = o.now ? new Date(o.now) : new Date();
  const today = dayKey(now);
  const evs = (o.events || []).filter(e => e && e.status !== 'cancelled' && !PRACTICE.test(String(e.title || '')))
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
    return {
      eventId: ev._id, title: ev.title || '', startDate: ev.startDate, endDate: ev.endDate || null, past,
      signedUp: signed ? (en.signedUpAt || en._createdDate || null) : null, played,
      hio: h1On ? (h1Paid ? 'paid' : past ? 'not paid' : '–') : 'not offered',
      skins: !skOn ? 'not offered' : skPaid ? 'paid' : past && signed ? 'not paid' : '–',
      paid: Math.round(amount * 100) / 100, paidText: amount > 0 ? money(amount) : '–',
      red: skipped || h1Missed, why: [skipped ? 'skipped' : '', h1Missed ? 'Hole-in-One not paid' : ''].filter(Boolean).join(' · '),
    };
  });
  const y = o.hioYear || null;
  let owe;
  if (!rows.some(r => r.past)) owe = rows.length ? 'Nothing owed yet: the season has not started.' : 'No MGA tournaments on the schedule yet.';
  else if (y && y.behind > 0) owe = `You've missed ${y.behind} tournament${y.behind === 1 ? '' : 's'} — you now owe ${money(y.balance)} to stay in the Hole-in-One Club.`;
  else if (y && y.balance > 0) owe = `You're up to date. The next tournament's Hole-in-One Club is ${money(y.balance)}.`;
  else owe = 'You owe nothing: you are up to date.';
  return { rows, owe, missed: rows.filter(r => r.red).length };
}
