// Sterling MGA tees by age, as the bylaws have them (2024 Policies and Procedures, page 9, Tee Policy).
// Kevin, Dec 30 2026: "The T's by age and points for playing, we can stay with the bylaws ... and ensure it applies to the MGA site".
//   64 and under play White; 65 and over may choose Gold; 80 and over may choose Red.
//   A player who moves up stays on that tee for the rest of the year. The one exception: he may play the back tee in a single
//   event where the overall champion must play it (the Masters, the club championships), and that does not change his tee.
// Events that set their own tees (Birdie Mania, Red White & Blue, the composite January tees) are left alone.
// Age counts on the day of the event. With no birthday on file the board's tee on the member row stands in for his age.
// The board can still set any player's tee on the Field screen. Pure helpers: tests/local/tee-rule.mjs runs them in node.
import { ageOn } from 'backend/goldTees';
import { isTestEvent } from 'backend/testEvent';

const lc = v => String(v || '').trim().toLowerCase();
const ORDER = ['black', 'blue', 'white', 'gold', 'red']; // back to forward
const rank = t => ORDER.indexOf(lc(t));
const OWN_TEES = /red.*white.*blue/i;
const CHAMPION = /masters|club champ/i;
const ms = v => new Date(v && v.$date ? v.$date : v).getTime();
const optionsOf = ev => ((ev.details && ev.details.teeOptions) || []).filter(o => o && o.tee && o.age);
const baseOf = ev => (ev.details && ev.details.teeBase) || 'White';
const ymd = v => { if (!v) return null; if (typeof v === 'string' && /^\d{4}-\d\d-\d\d/.test(v)) return v.slice(0, 10); const d = new Date(v && v.$date ? v.$date : v); return isNaN(d) ? null : d.toISOString().slice(0, 10); };
const eventDay = ev => new Date(ms(ev.startDate)).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });

/** Does the age rule decide this event's tees? Sterling MGA events with tees by age only. */
export function teeRuleOn(ev) { return !!ev && ev.organizationId === 'sterling-mga' && ev.teeRule === 'by age' && optionsOf(ev).length > 0; }
/** Does a tee played in this event hold for the rest of the year? MGA events with tees by age (not club events or practice). */
export function teeHoldEvent(ev) { return teeRuleOn(ev) && ev.countsForPOY !== false && ev.status !== 'cancelled' && !isTestEvent(ev) && !OWN_TEES.test(ev.title || ''); }

/** The most forward tee the member already signed up on this year, in MGA events before this one: { tee, at } or null. */
export function heldTee(ev, memberId, year) {
  if (!teeRuleOn(ev) || OWN_TEES.test(ev.title || '') || !year) return null;
  const evs = new Map((year.events || []).map(e => [e._id, e]));
  let held = null;
  for (const x of year.entries || []) {
    if (x.memberId !== memberId || x.status !== 'entered' || rank(x.teeChoice) < 0) continue;
    const e = evs.get(x.eventId);
    if (!e || e._id === ev._id || e.season !== ev.season || !teeHoldEvent(e) || !(ms(e.startDate) < ms(ev.startDate))) continue;
    if (CHAMPION.test(e.title || '') && lc(x.teeChoice) === lc(baseOf(e))) continue; // the back tee for the overall title changes nothing
    if (!held || rank(x.teeChoice) > rank(held.tee)) held = { tee: x.teeChoice, at: ms(e.startDate) };
  }
  return held;
}

/** What this member may play in this event: { titles, def, note }, titles in the order offered. Null when the age rule does not apply. */
export function teesForMember(ev, member, offered, held) {
  if (!teeRuleOn(ev)) return null;
  const m = member || {}, base = baseOf(ev), bd = ymd(m.birthdate), age = bd ? ageOn(bd, eventDay(ev)) : null;
  const may = new Set([lc(base)]);
  for (const o of optionsOf(ev)) if (age !== null ? age >= Number(o.age) : rank(o.tee) <= rank(m.chosenTee)) may.add(lc(o.tee));
  const champion = CHAMPION.test(ev.title || '');
  let titles = offered.filter(t => may.has(lc(t)));
  if (held) { const stay = titles.filter(t => rank(t) >= rank(held.tee) || (champion && lc(t) === lc(base))); if (stay.length) titles = stay; }
  if (!titles.length) titles = offered.filter(t => lc(t) === lc(base)).concat(offered).slice(0, 1);
  const find = t => titles.find(x => lc(x) === lc(t));
  const go = m.goldOffer || {}, movedSince = held && go.answer === 'yes' && ms(go.at) > held.at; // the board moved him up after that event
  const def = (held && !movedSince ? find(held.tee) : null) || find(m.chosenTee) || find(base) || titles[0] || null;
  const first = optionsOf(ev).sort((a, b) => a.age - b.age)[0];
  let note = '';
  if (held && rank(held.tee) > rank(base)) note = `You moved up to the ${held.tee} tees this year, so you stay there for the rest of the year (MGA bylaws).` + (champion ? ` You may play ${base} in this one event to try for the overall title.` : '');
  else if (titles.length > 1) note = 'If you move up, you stay on that tee for the rest of the year (MGA bylaws).';
  else if (age === null) note = `Are you ${first.age} or older? Add your birthday in My Account to choose the ${first.tee} tees.`;
  return { titles, def, note };
}

/** Why a tee was refused, in the words the member sees. */
export function teeRefusal(ev, title, rule) {
  const o = optionsOf(ev).find(x => lc(x.tee) === lc(title));
  if (rule && rule.note) return `The ${title} tees are not open to you for this event. ${rule.note}`;
  return o ? `The ${title} tees are for players ${o.age} and over (MGA bylaws).` : `The ${title} tees are not open to you for this event.`;
}
