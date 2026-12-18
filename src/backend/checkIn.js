// Birdie Board Solutions — Sterling queue S-015 (Kevin, Dec 9 2026, 2:47 PM Central): what a member owes at a tournament's
// check-in, and why. The board sits in the clubhouse at every tournament; members pay $20 skins and $5 hole-in-one, and the
// board ticks a printed list. This file works out, for one member and one tournament:
//   - Hole-in-One back pay: the tournaments of the season before this one he has not paid (hioMemberYear in hioClub.js is the
//     one rule: $5 a tournament, back pay to stay in; this file only names the events it counts),
//   - this tournament's Hole-in-One fee and skins,
//   - a total and one plain sentence ("missed 2 events: hole-in-one back pay $10").
// Skins have NO back pay (Kevin, Dec 9 2026, 3:10 PM: skins is $20 per event, only for events he plays in).
// The board can waive a back-pay line with a reason (ClubCharges rows h1_waived, status 'waived', amount 0):
// a waived tournament is not owed again. Pure (no Wix imports) so tests/local/check-in.mjs runs it.
import { hioMemberYear, hioFee, sameKindLines } from 'backend/hioClub';

const PAID = s => s === 'collected' || s === 'paid_out';
const dayKey = d => { const x = new Date(d); return isNaN(x.getTime()) ? '' : x.toISOString().slice(0, 10); };
export const money = n => { n = Math.round(Number(n || 0) * 100) / 100; return '$' + (Number.isInteger(n) ? String(n) : n.toFixed(2)); };
const r2 = n => Math.round(Number(n || 0) * 100) / 100;

/** This tournament's skins for one player: the event offers skins (not 'none', not the horse race), $ a day (the event's
 *  details.skinsPerDay, else the club's ClubMoneySettings skinsPerDay) x days. The same figures as mga.web _cmSkinsRate /
 *  _cmDays (sign-up quote). */
const HORSE = e => !!(e && ((e.details && e.details.horseRace) || /horse\s*race/i.test(String(e.format || '')) || /horse\s*race/i.test(String(e.title || ''))));
export function skinsDays(ev) {
  const d = (ev && ev.details) || {};
  if (Number(d.days) > 0) return Math.min(7, Math.round(Number(d.days)));
  if (ev && ev.startDate && ev.endDate) { const a = new Date(ev.startDate), b = new Date(ev.endDate);
    const n = Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000) + 1; if (n >= 1 && n <= 7) return n; }
  return 1;
}
export function skinsDue(ev, clubPerDay) {
  const d = (ev && ev.details) || {};
  if (!ev || d.skins === 'none' || HORSE(ev)) return 0;
  const rate = Number(d.skinsPerDay) > 0 ? Number(d.skinsPerDay) : (Number(clubPerDay) || 0);
  return r2(rate * skinsDays(ev));
}

const skinsFor = (l, id) => l.forEventId === id || (l.type === 'skins' && l.eventId === id);

/**
 * What one member owes at the check-in of `target`.
 * @param {object} o
 * @param {object[]} o.seasonEvents  hioSeasonEvents(...) of the target's season (date order)
 * @param {object} o.target          the tournament being checked in (an Events row)
 * @param {object[]} o.charges       this member's ClubCharges rows (any status)
 * @param {object} o.rule            hioRule(...)
 * @param {number} o.h1Fee           the club's general Hole-in-One fee
 * @param {boolean} o.h1On           the Hole-in-One Club is switched on
 * @param {(ev:object)=>number} o.skinsAmount  this member's skins for an event ($ for all its days; 0 = no skins there)
 * @param {Set<string>|string[]} [o.playedIds]  season events he played (for "played N of M")
 */
export function memberDues(o) {
  const evs = o.seasonEvents || [], t = o.target || null;
  const lines = sameKindLines(o.charges || [], evs.length ? evs : (t ? [t] : [])).filter(l => l && l.status !== 'void');
  const tDay = t ? dayKey(t.startDate) : dayKey(new Date());
  const before = evs.filter(e => dayKey(e.endDate || e.startDate) < tDay && (!t || e._id !== t._id));
  const waivedH1 = new Set(lines.filter(l => l.type === 'h1_waived').map(l => l.forEventId));
  const out = { hioBack: { count: 0, amount: 0, events: [] }, thisHio: 0, thisSkins: 0, hioPaidHere: false, skinsPaidHere: false,
    hioHere: false, skinsHere: false, total: 0, why: '', played: 0, qualifying: before.length };
  const played = new Set(o.playedIds || []);
  out.played = before.filter(e => played.has(e._id)).length;
  // Hole-in-One: hioMemberYear is the rule (a waived tournament counts as covered, like a paid one).
  if (o.h1On !== false && evs.length) {
    const asPaid = lines.concat([...waivedH1].map(id => ({ type: 'h1_waived', status: 'collected', forEventId: id, amount: 0 })));
    const at = new Date(tDay + 'T12:00:00Z');
    const y = hioMemberYear(asPaid, evs, o.rule, o.h1Fee, at);
    const paidIds = new Set(asPaid.filter(l => /^h1_/.test(l.type) && PAID(l.status)).map(l => l.forEventId));
    const missed = evs.slice(0, Math.max(0, (y.next || 1) - 1)).filter(e => !paidIds.has(e._id) && dayKey(e.endDate || e.startDate) < tDay);
    // hioMemberYear's "behind" and these named events are the same tournaments (tests/local/check-in.mjs checks it).
    out.hioBack = { count: y.behind, amount: r2(missed.reduce((s, e) => s + hioFee(e, o.rule, o.h1Fee), 0)), events: missed.map(e => ({ _id: e._id, title: e.title, startDate: e.startDate, fee: hioFee(e, o.rule, o.h1Fee) })) };
    if (t && evs.some(e => e._id === t._id)) {
      out.hioHere = true;
      out.hioPaidHere = paidIds.has(t._id);
      out.thisHio = out.hioPaidHere ? 0 : hioFee(t, o.rule, o.h1Fee);
    }
  }
  // Skins: this tournament only (no back pay: Kevin, Dec 9 2026, 3:10 PM).
  const amt = typeof o.skinsAmount === 'function' ? o.skinsAmount : () => 0;
  const skPaid = id => lines.some(l => l.type === 'skins' && skinsFor(l, id) && PAID(l.status));
  if (t && amt(t) > 0) { out.skinsHere = true; out.skinsPaidHere = skPaid(t._id); out.thisSkins = out.skinsPaidHere ? 0 : r2(amt(t)); }
  out.total = r2(out.hioBack.amount + out.thisHio + out.thisSkins);
  out.backTotal = r2(out.hioBack.amount);
  out.why = backWhy(out);
  return out;
}

/** "missed 2 events: hole-in-one back pay $10" (empty when nothing is owed from before). */
export function backWhy(d) {
  const n = d.hioBack.events.length;
  if (!n || !(d.hioBack.amount > 0)) return '';
  return 'missed ' + n + ' event' + (n === 1 ? '' : 's') + ': hole-in-one back pay ' + money(d.hioBack.amount);
}

/** The My Season banner: "You've played 3 of 5 qualifying events. Next event you owe $10 back pay + this event's $5
 *  hole-in-one and $20 skins." Before the season: when it starts, nothing owed. */
export function duesSentence(d, target, seasonStarted) {
  const name = target ? (target.title || 'the next event') : 'the next event';
  if (!target) return 'No qualifying events left this season. You owe nothing.';
  const here = [];
  if (d.thisHio > 0) here.push(money(d.thisHio) + ' hole-in-one');
  if (d.thisSkins > 0) here.push(money(d.thisSkins) + ' skins');
  const hereTxt = here.length ? "this event's " + here.join(' and ') : '';
  if (!seasonStarted) return 'The season starts with ' + name + '. Nothing owed yet.' + (hereTxt ? ' At ' + name + ': ' + hereTxt.replace("this event's ", '') + '.' : '');
  const head = "You've played " + d.played + ' of ' + d.qualifying + ' qualifying event' + (d.qualifying === 1 ? '' : 's') + '. ';
  if (!(d.total > 0)) return head + 'You owe nothing for ' + name + ': you are paid up.';
  const back = d.backTotal > 0 ? money(d.backTotal) + ' back pay' : ''; // the why is on My Results and the check-in sheet (keeps the banner short)
  return head + 'Next event (' + name + ') you owe ' + [back, hereTxt].filter(Boolean).join(' + ') + '.';
}
