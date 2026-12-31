// Running a golf trip (Kevin, Dec 31 2026, for Ralph Cox and every trip client): the rules, with no Wix imports, so Node can test them.
// Reads and writes: backend/tripDesk.js. Web methods: tripDesk / tripDo in board.web.js. Screens: block bbs-tripdesk
// (tests/local/tripdesk-block.html) in My Event Center and on the client pages. Tests: trip-core.mjs, trip-desk.mjs, trip-desk-screens.mjs.

/** A refusal in plain words. The live site hides the text of a thrown error, so tripDesk / tripDo answer it as { say }. */
export class TripSay extends Error {}

export const TRIP_KINDS = { guys: 'Guys trip', couples: 'Couples trip' };
/** 'guys', 'couples', or '' for a trip whose organizer has not picked (it keeps every choice, as before). */
export const tripKind = ev => { const k = String((((ev || {}).gameSettings) || {}).tripKind || ''); return TRIP_KINDS[k] ? k : ''; };

const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
export const usd = n => { const v = round2(n); return '$' + v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
export const sameName = (a, b) => nameKey(a) === nameKey(b) && !!nameKey(a);
export const nameKey = x => String(x || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
export const text = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, ' ').replace(/[^\S\n]+/g, ' ').trim().slice(0, n);
export const line = (v, n) => text(v, n * 2).replace(/\s+/g, ' ').slice(0, n);
export const amount = v => { const n = typeof v === 'number' ? v : Number(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return Number.isFinite(n) ? round2(n) : NaN; };
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;
export const phone10 = v => { const d = String(v || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6) : ''; };

/* ---------- what one person owes ----------
   Most trips keep the amount on the person (TripMembers.owes / paid). A trip that prices its bedrooms keeps it on the room
   (TripHouses.rooms[].owes / paid), and everyone in the room shares that balance. */
export function dueOf(m, houses) {
  if (Number(m.owes) > 0) { const owes = round2(m.owes), paid = round2(m.paid); return { by: 'person', owes, paid, due: Math.max(0, round2(owes - paid)) }; }
  for (const h of houses || []) for (const r of h.rooms || []) if (Number(r.owes) > 0 && (r.guests || []).some(g => sameName(g, m.name))) {
    const owes = round2(r.owes), paid = round2(r.paid); return { by: 'room', house: h._id, room: String(r.room), owes, paid, due: Math.max(0, round2(owes - paid)) };
  }
  return { by: '', owes: 0, paid: round2(m.paid), due: 0 };
}

/* ---------- how players pay the organizer ---------- */
/** The link inside a bank's own Zelle QR code. It opens Zelle's "Find your bank" page with the organizer already filled in.
 *  Only a link read from the organizer's own code is ever kept; the site never makes one up. */
export function zelleLink(u) {
  const s = String(u || '').trim();
  return s.length <= 1200 && /^https:\/\/enroll\.zellepay\.com\/qr-codes\?[A-Za-z0-9%=&+/_.~-]+$/.test(s) ? s : '';
}
export const venmoName = v => { const s = String(v || '').trim().replace(/^https?:\/\/(www\.)?venmo\.com\/(u\/)?/i, '').replace(/^@/, '').replace(/[/?].*$/, ''); return /^[A-Za-z0-9_-]{3,40}$/.test(s) ? s : ''; };
export const venmoLink = (name, amt, note) => name ? 'https://venmo.com/' + encodeURIComponent(name) + '?txn=pay' + (amt > 0 ? '&amount=' + round2(amt).toFixed(2) : '') + '&note=' + encodeURIComponent(line(note, 80)) : '';
const picture = p => (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(String(p || '')) && String(p).length <= 260000 ? String(p) : '');

/** Checks the organizer's "How players pay me" form. Throws in plain words. */
export function cleanPay(f) {
  const x = f || {}, z = String(x.zelle || '').trim(), out = { on: x.on === true, zelle: '', zelleName: line(x.zelleName, 80), link: zelleLink(x.link), qr: picture(x.qr), venmo: '', ping: '', pingCell: '' };
  if (z) { out.zelle = EMAIL.test(z) ? z.toLowerCase() : phone10(z); if (!out.zelle) throw new TripSay('Zelle needs the 10-digit cell number or the email your bank uses for Zelle.'); }
  if (String(x.link || '').trim() && !out.link) throw new TripSay('That picture is not a Zelle code from a bank. In your bank app open Zelle, tap your QR code, and save or screenshot it.');
  if (String(x.venmo || '').trim()) { out.venmo = venmoName(x.venmo); if (!out.venmo) throw new TripSay('Venmo needs your Venmo name, like @Your-Name.'); }
  if (String(x.ping || '').trim()) { const e = String(x.ping).trim().toLowerCase(); if (!EMAIL.test(e)) throw new TripSay('Check the email address for your payment alerts.'); out.ping = e; }
  if (String(x.pingCell || '').trim()) { out.pingCell = phone10(x.pingCell); if (!out.pingCell) throw new TripSay('Check the cell number for your payment alerts.'); }
  if (out.on && !out.zelle && !out.venmo) throw new TripSay('Put in your Zelle number or email first, so players know where to pay.');
  if (out.on && !out.ping && !out.pingCell) throw new TripSay('Put in the email address that should get the payment alerts.');
  if (out.zelle && !out.zelleName && out.on) throw new TripSay('Put in the name your bank shows on Zelle, so players know they have the right person.');
  return out;
}
/** Zelle and Venmo picked out of an old one-line "Pay to" note, to start the form with. The organizer still has to save it. */
export function payFromNote(note, organizer) {
  const s = String(note || ''), v = s.match(/venmo[^@A-Za-z0-9]*@?([A-Za-z0-9_-]{3,40})/i), z = s.match(/zelle[^A-Za-z0-9+(]*([^\s·|,;]+@[^\s·|,;]+|\+?1?[\s(.-]*\d{3}[\s).-]*\d{3}[\s.-]*\d{4})/i);
  const zelle = z ? (EMAIL.test(z[1]) ? z[1].toLowerCase() : phone10(z[1])) : '';
  return { zelle, zelleName: zelle ? line(organizer, 80) : '', venmo: v ? venmoName(v[1]) : '' };
}

/* ---------- payments: said (the player says he paid) -> ok (the organizer has it), no (not there yet), undone ---------- */
export const METHODS = ['Zelle', 'Venmo', 'Cash', 'Check', 'Card', 'Other'];
export const method = m => (METHODS.includes(m) ? m : 'Other');
/** What is left for him to say he paid: the balance less what already waits on the organizer. */
export const leftToSay = (due, pays) => Math.max(0, round2(due - (pays || []).filter(p => p.status === 'said').reduce((s, p) => s + (Number(p.amount) || 0), 0)));
export function checkAmount(v, max, what) {
  const n = amount(v);
  if (!(n > 0)) throw new TripSay('Put in the amount.');
  if (n > round2(max) + 0.004) throw new TripSay((what || 'The balance') + ' is ' + usd(max) + '. Put in that or less.');
  return n;
}

/* ---------- golf days ---------- */
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ymdParts = s => { const m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)$/); return m ? [+m[1], +m[2], +m[3]] : null; };
export const dayName = s => { const p = ymdParts(s); if (!p) return ''; return WD[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] + ' ' + MO[p[1] - 1] + ' ' + p[2]; };
export const isoDay = d => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }); };
/** "April 21-25, 2027", "April 29 to May 2, 2027" */
export function tripDates(start, end) {
  const a = ymdParts(isoDay(start)), b = ymdParts(isoDay(end)); if (!a) return '';
  if (!b || a.join() === b.join()) return MONTHS[a[1] - 1] + ' ' + a[2] + ', ' + a[0];
  if (a[0] === b[0] && a[1] === b[1]) return MONTHS[a[1] - 1] + ' ' + a[2] + '-' + b[2] + ', ' + a[0];
  return MONTHS[a[1] - 1] + ' ' + a[2] + (a[0] === b[0] ? '' : ', ' + a[0]) + ' to ' + MONTHS[b[1] - 1] + ' ' + b[2] + ', ' + b[0];
}
/** Every day of the trip, first to last (at most 21). */
export function tripDays(start, end) {
  const a = ymdParts(isoDay(start)), b = ymdParts(isoDay(end || start)), out = []; if (!a) return out;
  for (let t = Date.UTC(a[0], a[1] - 1, a[2]), z = b ? Date.UTC(b[0], b[1] - 1, b[2]) : t; t <= z && out.length < 21; t += 864e5) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}
/** A saved round's date: the one it was saved with, else its label ("Thu Apr 22") found among the trip's days. */
export const roundDate = (r, days) => (ymdParts((r || {}).date) ? r.date : (days || []).find(d => dayName(d).toLowerCase() === String((r || {}).day || '').trim().toLowerCase()) || '');
export const teesText = (tee, senior) => [line(tee, 40), line(senior, 40) ? line(senior, 40) + ' (seniors)' : ''].filter(Boolean).join(' / ');
export const teesOf = s => { const p = String(s || '').split(/\s*\/\s*/), sr = p.find(x => /\(seniors?\)/i.test(x)) || ''; return { tee: p.filter(x => x !== sr).join(' / '), senior: sr.replace(/\s*\(seniors?\)/i, '') }; };
export function cleanRounds(list) {
  const out = (Array.isArray(list) ? list : []).slice(0, 14).map(x => {
    const r = x || {}, course = line(r.course, 120), date = ymdParts(r.date) ? r.date : '';
    if (!course) throw new TripSay('Pick a course for ' + (dayName(date) || 'each golf day') + '.');
    const o = { day: dayName(date) || line(r.day, 40), course, tees: teesText(r.tee, r.senior) };
    if (date) o.date = date; if (line(r.courseId, 200)) o.courseId = line(r.courseId, 200); if (/^\d\d:\d\d$/.test(String(r.time || ''))) o.time = r.time; if (line(r.where, 160)) o.where = line(r.where, 160);
    return o;
  });
  return out.sort((a, b) => String(a.date || '~').localeCompare(String(b.date || '~')) || String(a.time || '').localeCompare(String(b.time || '')));
}
/** How a golf day reads on a person's own list, as it was loaded: "THU APR 22 · Diamondhead Cardinal". */
export const dayLabel = r => (r.day ? r.day.toUpperCase() + ' · ' : '') + r.course;
const dayKey = s => { const m = String(s || '').toUpperCase().match(/^\s*(SUN|MON|TUE|WED|THU|FRI|SAT)[A-Z]*\s+([A-Z]{3})[A-Z]*\.?\s+(\d{1,2})/); return m ? m.slice(1).join(' ') : String(s || '').toUpperCase().split('·')[0].trim(); };
/** Which rounds (by place in the list) one person plays. */
export const playsOn = (golfDays, rounds) => { const mine = new Set((golfDays || []).map(dayKey)); return (rounds || []).map((r, i) => i).filter(i => mine.has(dayKey(rounds[i].day ? rounds[i].day : dayLabel(rounds[i])))); };
/** When the golf days change: someone who played every day plays every new day; anyone else keeps the days he had. */
export function moveDays(golfDays, before, after) {
  const had = playsOn(golfDays, before), all = !(before || []).length || had.length === before.length;
  if (all) return (after || []).map(dayLabel);
  const keep = new Set(had.map(i => dayKey(before[i].day)));
  return (after || []).filter(r => keep.has(dayKey(r.day))).map(dayLabel);
}

/* ---------- people ---------- */
/** Checks one person's form. */
export function cleanPerson(f, rounds) {
  const x = f || {}, name = line(x.name, 80); if (name.replace(/[^A-Za-z]/g, '').length < 2) throw new TripSay('Put in the name.');
  const o = { name, phone: '', email: '', golfer: x.golfer !== false, notes: line(x.notes, 300) };
  if (String(x.phone || '').trim()) { o.phone = phone10(x.phone); if (!o.phone) throw new TripSay('Check the cell number for ' + name + '. It needs 10 digits.'); }
  if (String(x.email || '').trim()) { const e = String(x.email).trim().toLowerCase(); if (!EMAIL.test(e)) throw new TripSay('Check the email for ' + name + '.'); o.email = e; }
  if (x.hci !== undefined) { const s = String(x.hci == null ? '' : x.hci).trim(); if (s === '') o.hci = null; else { const n = Number(s.replace(/^\+/, '-')); if (!Number.isFinite(n) || n < -10 || n > 54) throw new TripSay('A handicap index is between +10 and 54.'); o.hci = Math.round(n * 10) / 10; } }
  if (x.owes !== undefined) { const n = String(x.owes == null ? '' : x.owes).trim() === '' ? 0 : amount(x.owes); if (!(n >= 0) || n > 100000) throw new TripSay('Check what ' + name + ' owes.'); o.owes = n; }
  if (Array.isArray(x.days)) o.golfDays = o.golfer ? (rounds || []).filter((r, i) => x.days.map(Number).includes(i)).map(dayLabel) : [];
  return o;
}
/** Names typed or pasted, one to a line (or with commas). A number or email on the line is kept with the name. */
export function parseNames(s) {
  const out = [], seen = new Set();
  String(s || '').split(/\n|;|,(?![^\n]*@[^\n]*\n)/).slice(0, 120).forEach(l => {
    const email = (l.match(/[^\s@<>"',;()]+@[^\s@<>"',;()]+\.[a-z]{2,}/i) || [''])[0], cell = (l.replace(email, '').match(/\+?1?[\s(.-]*\d{3}[\s).-]*\d{3}[\s.-]*\d{4}/) || [''])[0];
    const name = line(l.replace(email, '').replace(cell, '').replace(/^\s*\d+[.)]\s*/, '').replace(/[<>()"\t]/g, ' ').replace(/[-–:|]+\s*$/, ''), 80), k = nameKey(name);
    if (k.replace(/[^a-z]/g, '').length < 2 || seen.has(k)) return; seen.add(k); out.push({ name, email: email.toLowerCase(), phone: phone10(cell) });
  });
  return out;
}
/** A new row's id: the trip, then the name, never one that is taken. */
export function personRowId(tripId, name, taken) { const base = tripId + '-' + (nameKey(name).replace(/ /g, '-').slice(0, 50) || 'player'); let id = base, i = 2; while (taken.has(id)) id = base + '-' + i++; return id; }

/* ---------- hotel or house ---------- */
export const BEDS = ['2 Queen Beds', 'King Bed', 'Queen Bed', '2 Double Beds', '2 Twin Beds', 'Bunk Beds', 'Sofa Bed'];
export function cleanHouse(f) {
  const x = f || {}, name = line(x.name, 120), kind = x.kind === 'House' ? 'House' : 'Hotel'; if (name.length < 2) throw new TripSay('Put in the name of the ' + kind.toLowerCase() + '.');
  const url = String(x.url || '').trim(), u = url && !/^https?:\/\//i.test(url) ? 'https://' + url : url.replace(/^http:/i, 'https:');
  if (u && !/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(u)) throw new TripSay('Check the web link.');
  const status = ['booked', 'looking', 'no longer available'].includes(x.status) ? x.status : 'booked';
  return { name, kind, address: line(x.address, 200), url: u.slice(0, 500), details: text(x.details, 1000), status };
}
/** A name that changed or left, swapped or taken out of a list of rooms. Returns null when nothing changed. */
export function renameInRooms(rooms, from, to) {
  let hit = false; const out = (rooms || []).map(r => { if (!(r.guests || []).some(g => sameName(g, from))) return r; hit = true; return { ...r, guests: r.guests.map(g => (sameName(g, from) ? to : g)).filter(Boolean) }; });
  return hit ? out : null;
}
/** The same for the Make groups rules and any day's groups. */
export function renameInPairings(p, from, to) {
  if (!p || !JSON.stringify(p).toLowerCase().includes(JSON.stringify(String(from)).slice(1, -1).toLowerCase())) return p;
  const o = JSON.parse(JSON.stringify(p)), sw = n => (sameName(n, from) ? to : n);
  ['couples', 'always', 'never', 'b2b'].forEach(k => { if (Array.isArray(o[k])) o[k] = o[k].map(x => (x || []).map(sw)).filter(x => x.length === 2 && x[0] && x[1]); });
  if (Array.isArray(o.ladies)) o.ladies = o.ladies.map(sw).filter(Boolean);
  Object.values(o.days || {}).forEach(d => { (d.groups || []).forEach(g => { g.players = (g.players || []).map(sw).filter(Boolean); g.scorer = sw(g.scorer || ''); }); d.groups = (d.groups || []).filter(g => g.players.length); d.out = (d.out || []).map(sw).filter(Boolean); });
  return o;
}

/* ---------- which trip a client page opens on ---------- */
/** Trips still to come first, the soonest on top, then the rest with the newest on top: a second trip next month never hides this one. */
export function tripOrder(events, now) {
  const t = d => (d ? new Date(d).getTime() : NaN), at = (now || Date.now()) - 2 * 864e5, live = e => e.status !== 'complete' && e.status !== 'cancelled' && !(t(e.endDate || e.startDate) < at);
  const L = (events || []).filter(live).sort((a, b) => (t(a.startDate) || Infinity) - (t(b.startDate) || Infinity)), R = (events || []).filter(e => !live(e)).sort((a, b) => (t(b.startDate) || 0) - (t(a.startDate) || 0));
  return L.concat(R);
}

/* ---------- the email that pings the organizer ---------- */
export function paidEmail({ who, amt, how, trip, due, link }) {
  const rest = round2(due - amt), full = rest <= 0;
  return { subject: who + ' says they paid ' + usd(amt) + (full ? ', paid in full' : '') + ' · ' + trip,
    body: who + ' says they sent you ' + usd(amt) + ' by ' + how + ' for ' + trip + '.\n\n' + (full ? 'That is their whole balance.' : 'That leaves ' + usd(rest) + ' to pay.') + '\n\nCheck that it is in your bank, then open your trip and tap "Yes, I got it". The trip page then shows ' + (full ? 'Paid in full.' : 'the new balance.') + '\n\n' + link };
}

/** Which golf round each day of the trip has: one place per day (d1, d2 ...), the round or null. Null altogether when no golf days are set. */
export function roundsByDay(ev) {
  const R = ((ev && ev.gameSettings) || {}).rounds, D = tripDays(ev && ev.startDate, ev && ev.endDate); if (!Array.isArray(R) || !R.length || !D.length) return null;
  const out = D.map(() => null); let hit = 0; R.forEach(r => { const i = D.indexOf(roundDate(r, D)); if (i >= 0 && !out[i]) { out[i] = r; hit++; } }); return hit ? out : null;
}
/** The day to open on: the one asked for, else today's round or the next one, else the last. */
export function golfDay(byDay, ev, asked, now = Date.now()) {
  const n = Math.round(Number(asked)); if (n >= 1 && n <= byDay.length) return n;
  const D = tripDays(ev.startDate, ev.endDate), t = isoDay(new Date(now)), i = byDay.findIndex((r, k) => r && D[k] >= t); if (i >= 0) return i + 1;
  let last = 1; byDay.forEach((r, k) => { if (r) last = k + 1; }); return last;
}
