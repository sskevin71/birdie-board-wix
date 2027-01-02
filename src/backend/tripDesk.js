// Running a golf trip (Kevin, Dec 31 2026): the reads and writes behind tripDesk / tripDo in board.web.js. Rules: backend/tripCore.js.
// Who is asking is worked out there (c: { me, org, role, ev, viewAs, by }), so every call here already knows he is on this trip.
// - What players pay to (the organizer's Zelle and Venmo) and every payment sit in BBSStore, which only the server reads. They are
//   sent to people on this trip only, never put on the Events row, which any signed-in person can read.
// - Paying: the money goes from the player's bank to the organizer's bank. Zelle tells no website that it arrived, so the player taps
//   "I sent it" (the organizer is emailed), and one tap by the organizer puts it on the balance. Every step can be undone.
import wixData, { changeRow } from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
import { sendEmail, sendText, alertKevin } from 'backend/messageCenter';
import { siteBase } from 'backend/emailIdentity';
import { nameCase, nameFix } from 'public/golferName'; // Kevin, Jan 1 2027
import { TripSay, TRIP_KINDS, tripKind, usd, sameName, nameKey, line, text, amount, dueOf, cleanPay, payFromNote, method, leftToSay, checkAmount, isoDay, tripDates, tripDays, dayName, roundDate, teesOf, cleanRounds, dayLabel, playsOn, moveDays, cleanPerson, parseNames, personRowId, BEDS, cleanHouse, renameInRooms, renameInPairings, paidEmail } from 'backend/tripCore';

const SA = { suppressAuth: true }, FRESH = { suppressAuth: true, consistentRead: true };
const STORE = 'BBSStore', REV = 'saveRev';
const lc = v => String(v || '').trim().toLowerCase();
const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
const bySort = (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0);
async function rows(coll, field, value) { let r = await wixData.query(coll).eq(field, value).limit(500).find(FRESH), out = r.items; while (r.hasNext()) { r = await r.next(); out = out.concat(r.items); } return out; }
const payToId = ev => 'tripPayTo~' + ev, payParent = ev => 'tripPay/' + ev, goneParent = ev => 'tripGone/' + ev;
const doc = (id, parent, docId, data, by) => ({ _id: id, title: parent, path: parent + '/' + docId, parent, docId, scope: 'tripPay', data, updatedBy: String(by || '') });
const notAs = c => { if (c.viewAs) throw new TripSay('You are viewing as someone else. Exit first, then pay as yourself.'); };
const admins = c => { if (c.role !== 'admin') throw new TripSay('Only the organizers of this trip can do that.'); };

async function load(c) {
  const id = c.ev._id, [mem, houses, places, pt, pays] = await Promise.all([rows('TripMembers', 'tripId', id), rows('TripHouses', 'tripId', id), rows('TripPlaces', 'tripId', id), wixData.get(STORE, payToId(id), FRESH).catch(() => null), rows(STORE, 'parent', payParent(id))]);
  const nm = nameKey(c.me.name), ev = (await wixData.get('Events', id, SA)) || c.ev;
  mem.sort(bySort); houses.sort(bySort); places.sort(bySort);
  const mine = mem.find(t => c.me.emails.has(lc(t.email)) && lc(t.email)) || mem.find(t => nm && nameKey(t.name) === nm) || null;
  return { ...c, ev, mem, houses, places, mine, payTo: (pt && pt.data) || null, pays: pays.map(p => ({ id: p.docId, ...(p.data || {}) })).sort((a, b) => String(b.at).localeCompare(String(a.at))) };
}

/* ---------- what the screens get ---------- */
const payOut = p => ({ id: p.id, who: p.who, name: p.name, amount: p.amount, method: p.method, status: p.status, at: p.at, said: p.said === true, by: p.by || '', okAt: p.okAt || '' });
function view(c) {
  const adm = c.role === 'admin', ev = c.ev, gs = ev.gameSettings || {}, days = tripDays(ev.startDate, ev.endDate), rounds = Array.isArray(gs.rounds) ? gs.rounds : [];
  const person = m => { const d = dueOf(m, c.houses); return { id: m._id, name: m.name, owes: d.owes, paid: d.paid, due: d.due, by: d.by, room: m.room || '', house: m.house || '', golfer: m.golfer !== false }; };
  const out = { ok: true, role: c.role, kind: tripKind(ev), trip: { id: ev._id, org: c.org._id, title: ev.title || '', start: isoDay(ev.startDate), end: isoDay(ev.endDate), dates: gs.tripDates || tripDates(ev.startDate, ev.endDate), location: gs.location || ev.location || '', organizer: (c.org.settings || {}).organizer || '',
    cost: Number(gs.tripCost) || 0, deposit: Number(gs.deposit) || 0, covers: gs.costCovers || '', payBy: gs.payBy || '' }, me: null, pay: null, mine: [] };
  const pt = c.payTo || {};
  if (pt.on) out.pay = { zelle: pt.zelle || '', zelleName: pt.zelleName || '', link: pt.link || '', qr: pt.qr || '', venmo: pt.venmo || '', to: out.trip.organizer || pt.zelleName || 'the organizer' };
  if (c.mine) { const mine = c.pays.filter(p => p.who === c.mine._id && p.status !== 'undone'); out.me = { ...person(c.mine), left: leftToSay(dueOf(c.mine, c.houses).due, mine) }; out.mine = mine.map(payOut); }
  if (!adm) return out;
  out.videos = c.org._id === 'cox-classic'; // his how-to videos are filmed on the Cox Classic page (Kevin, Dec 31 2026)
  const start = c.payTo ? {} : payFromNote(gs.payTo, out.trip.organizer), ping = ((c.org.settings || {}).adminList || []).find(a => sameName(a.name, out.trip.organizer)) || {};
  out.setup = { on: pt.on === true, saved: !!c.payTo, zelle: pt.zelle || start.zelle || '', zelleName: pt.zelleName || start.zelleName || '', link: pt.link || '', qr: pt.qr || '', venmo: pt.venmo || start.venmo || '', ping: pt.ping || ping.email || '', pingCell: pt.pingCell || '' };
  out.people = c.mem.map(m => ({ ...person(m), phone: m.phone || '', email: m.email || '', hci: m.hci == null ? null : m.hci, notes: m.notes || '', days: playsOn(m.golfDays, rounds) }));
  out.pays = c.pays.filter(p => p.status !== 'undone').map(payOut);
  out.stay = c.houses.map(h => ({ id: h._id, name: h.name || '', kind: /house|cabin|condo|villa/i.test(String(h.kind || '')) ? 'House' : 'Hotel', address: h.address || '', url: h.url || '', details: h.details || '', status: h.status || 'booked', rooms: (h.rooms || []).map(r => ({ room: String(r.room || ''), bed: r.bed || '', floor: r.floor || '', guests: r.guests || [], priced: Number(r.owes) > 0 })) }));
  out.beds = BEDS; out.days = days.map(d => ({ date: d, label: dayName(d) }));
  out.rounds = rounds.map(r => { const t = teesOf(r.tees); return { date: roundDate(r, days), day: r.day || '', course: r.course || '', courseId: r.courseId || '', tee: t.tee, senior: t.senior, time: r.time || '', where: r.where || '' }; });
  out.gone = (c.gone || []).map(g => ({ id: g.docId, name: ((g.data || {}).row || {}).name || '' }));
  out.others = c.others || [];
  return out;
}
/** People the organizer had on his other trips and does not have on this one, to pick from instead of typing. */
async function others(c) {
  const all = await rows('TripMembers', 'organizationId', c.org._id), have = new Set(c.mem.map(m => nameKey(m.name))), seen = new Map();
  all.filter(m => m.tripId !== c.ev._id && !have.has(nameKey(m.name))).sort((a, b) => String(b._createdDate || '').localeCompare(String(a._createdDate || ''))).forEach(m => { if (!seen.has(nameKey(m.name))) seen.set(nameKey(m.name), { name: m.name, phone: m.phone || '', email: m.email || '', hci: m.hci == null ? null : m.hci, golfer: m.golfer !== false }); });
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export async function deskRead(ctx) {
  const c = await load(ctx);
  if (c.role === 'admin') { const [o, g] = await Promise.all([others(c), rows(STORE, 'parent', goneParent(c.ev._id))]); c.others = o; c.gone = g; }
  return view(c);
}

/* ---------- balances ---------- */
/** Adds (or with a minus takes off) money on one person's balance, wherever that trip keeps it. */
async function addPaid(m, houses, amt) {
  const d = dueOf(m, houses);
  if (d.by === 'room') return changeRow('TripHouses', d.house, REV, h => { h.rooms = (h.rooms || []).map(r => { if (String(r.room) !== d.room || !(r.guests || []).some(g => sameName(g, m.name))) return r; const paid = Math.max(0, round2((Number(r.paid) || 0) + amt)); return { ...r, paid, due: r.due == null ? r.due : Math.max(0, round2(Number(r.owes) - paid)) }; }); });
  return changeRow('TripMembers', m._id, REV, t => { t.paid = Math.max(0, round2((Number(t.paid) || 0) + amt)); if (amt > 0 && t.notes) t.notes = String(t.notes).split(/;\s*/).filter(x => !/^deposit not paid$/i.test(x.trim())).join('; '); });
}
/** Moves one payment to a new state, only from the state(s) it may leave; a second tap at the same moment changes nothing. */
async function movePay(c, id, from, to, extra) {
  let was = null;
  const row = await changeRow(STORE, 'tripPay~' + c.ev._id + '~' + id, REV, r => { was = null; if (!r.data || !from.includes(r.data.status)) return false; was = r.data.status; r.data = { ...r.data, ...(extra || {}), status: to }; });
  if (!row) throw new TripSay('That payment is not on the list any more.');
  return was ? { ...row.data, id, was } : null;
}
const findPerson = (c, id) => { const m = c.mem.find(x => x._id === String(id || '')); if (!m) throw new TripSay('That name is not on this trip any more.'); return m; };
const payId = k => (/^[a-z0-9]{8,40}$/i.test(String(k || '')) ? String(k) : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

/** Writes one new payment. False when this very tap is already on file (the phone sent it twice). */
async function newPay(c, id, data) {
  const _id = 'tripPay~' + c.ev._id + '~' + id, there = () => wixData.get(STORE, _id, FRESH).catch(() => null);
  if (await there()) return false;
  try { await wixData.insert(STORE, doc(_id, payParent(c.ev._id), id, data, c.me.name), SA); return true; } catch (e) { if (await there()) return false; throw e; }
}
async function ping(c, m, amt, how) {
  const pt = c.payTo || {}, link = siteBase(c.org) + '/dashboard?view=' + encodeURIComponent('g~' + c.org._id + '~' + c.ev._id), due = dueOf(m, c.houses).due, mail = paidEmail({ who: m.name, amt, how, trip: c.ev.title || c.org.title, due, link });
  const [e, s] = await Promise.all([pt.ping ? sendEmail({ email: pt.ping, organizationId: c.org._id, noCrest: true }, mail.subject, mail.body).catch(() => null) : null, pt.pingCell ? sendText(pt.pingCell, mail.subject + '. ' + link, c.org._id).catch(() => null) : null]);
  return !!((e && e.ok) || (s && s.ok));
}

/* ---------- everything a tap can do ---------- */
const DO = {
  /* the player: "I sent it". One tap is one payment, also when the phone sends it twice (key). */
  async iPaid(c, x) {
    notAs(c);
    if (!c.mine) throw new TripSay('We could not find you on this trip. Ask the organizer to add you.');
    if (!(c.payTo || {}).on) throw new TripSay('Payments are not turned on for this trip yet.');
    const id = payId(x.key), again = c.pays.find(p => p.id === id); if (again) return;
    const amt = checkAmount(x.amount, leftToSay(dueOf(c.mine, c.houses).due, c.pays.filter(p => p.who === c.mine._id)), 'What you have left to pay'), how = method(x.method);
    if (!(await newPay(c, id, { who: c.mine._id, name: c.mine.name, amount: amt, method: how, status: 'said', said: true, at: new Date().toISOString() }))) return;
    const told = await ping(c, c.mine, amt, how);
    return told ? ((c.org.settings || {}).organizer || c.payTo.zelleName || 'The organizer') + ' has been told.' : 'Saved. It shows on the organizer’s trip page.';
  },
  /* the player takes back a tap that was wrong, before the organizer has answered */
  async takeBack(c, x) { notAs(c); const p = c.pays.find(q => q.id === x.id); if (!p || !c.mine || p.who !== c.mine._id) throw new TripSay('That payment is not on the list any more.'); if (!(await movePay(c, x.id, ['said', 'no'], 'undone'))) throw new TripSay('The organizer has already marked it as received.'); },
  /* the organizer */
  async gotIt(c, x) {
    admins(c); const m = await movePay(c, x.id, ['said', 'no'], 'ok', { okAt: new Date().toISOString(), by: c.me.name || '' }); if (!m) return;
    try { await addPaid(findPerson(c, m.who), c.houses, Number(m.amount)); } catch (e) { await movePay(c, x.id, ['ok'], m.was, { okAt: '', by: '' }); throw e; }
    return m.name + ': ' + usd(m.amount) + ' received.';
  },
  async notYet(c, x) { admins(c); await movePay(c, x.id, ['said'], 'no'); },
  async undoPay(c, x) {
    admins(c); const p = c.pays.find(q => q.id === x.id), m = await movePay(c, x.id, ['ok'], p && p.said ? 'said' : 'undone', { okAt: '', by: '' }); if (!m) return;
    await addPaid(findPerson(c, m.who), c.houses, -Number(m.amount)); return 'Undone.';
  },
  /* "Kevin paid in full": the organizer marks it himself, for money that came any way */
  async markPaid(c, x) {
    admins(c); const m = findPerson(c, x.id), d = dueOf(m, c.houses), id = payId(x.key); if (c.pays.some(p => p.id === id)) return;
    if (!(d.owes > 0)) throw new TripSay('Put in what ' + m.name + ' owes first.'); if (!(d.due > 0)) throw new TripSay(m.name + ' is already paid in full.');
    const amt = x.full ? d.due : checkAmount(x.amount, d.due, m.name + '’s balance'), at = new Date().toISOString();
    if (!(await newPay(c, id, { who: m._id, name: m.name, amount: amt, method: method(x.method), status: 'ok', said: false, at, okAt: at, by: c.me.name || '' }))) return;
    await addPaid(m, c.houses, amt);
    // What he said he paid is covered now: it leaves the waiting list, so it can't be counted twice.
    if (amt >= d.due) for (const p of c.pays.filter(q => q.who === m._id && ['said', 'no'].includes(q.status))) await movePay(c, p.id, ['said', 'no'], 'undone');
    return m.name + (amt >= d.due ? ' is paid in full.' : ': ' + usd(amt) + ' added.');
  },
  async payTo(c, x) {
    admins(c); const p = cleanPay(x);
    await wixData.save(STORE, doc(payToId(c.ev._id), 'tripPayTo', c.ev._id, p, c.me.name), SA);
    if (((c.ev.gameSettings || {}).payTo)) await changeRow('Events', c.ev._id, REV, ev => { const gs = { ...(ev.gameSettings || {}) }; delete gs.payTo; ev.gameSettings = gs; }); // off the row that any signed-in person can read
    return p.on ? 'Saved. Players can pay you now.' : 'Saved. The Pay button is off.';
  },
  async kind(c, x) { admins(c); if (!TRIP_KINDS[x.kind]) throw new TripSay('Pick Guys trip or Couples trip.'); await changeRow('Events', c.ev._id, REV, ev => { ev.gameSettings = { ...(ev.gameSettings || {}), tripKind: x.kind }; }); return TRIP_KINDS[x.kind] + '. The words on the page follow it.'; },
  async cost(c, x) {
    admins(c); const cost = String(x.cost == null ? '' : x.cost).trim() === '' ? 0 : amount(x.cost), dep = String(x.deposit == null ? '' : x.deposit).trim() === '' ? 0 : amount(x.deposit);
    if (!(cost >= 0) || cost > 100000) throw new TripSay('Check the cost.'); if (!(dep >= 0) || dep > cost) throw new TripSay('The deposit can’t be more than the cost.');
    await changeRow('Events', c.ev._id, REV, ev => { ev.gameSettings = { ...(ev.gameSettings || {}), tripCost: cost, deposit: dep, balance: round2(cost - dep), costCovers: line(x.covers, 300), payBy: /^\d{4}-\d\d-\d\d$/.test(String(x.payBy || '')) ? x.payBy : '' }; });
    if (x.everyone) for (const m of c.mem) if (dueOf(m, c.houses).by !== 'room' && round2(m.owes) !== cost) await changeRow('TripMembers', m._id, REV, t => { t.owes = cost; });
    return 'Saved.' + (x.everyone && c.mem.length ? ' Everyone now owes ' + usd(cost) + '.' : '');
  },
  async days(c, x) {
    admins(c); const next = cleanRounds(x.rounds), before = ((c.ev.gameSettings || {}).rounds) || [];
    await changeRow('Events', c.ev._id, REV, ev => { ev.gameSettings = { ...(ev.gameSettings || {}), rounds: next }; if (!ev.courseName && next[0]) ev.courseName = next[0].course; });
    for (const m of c.mem) if (m.golfer !== false) { const d = moveDays(m.golfDays, before, next); if (JSON.stringify(d) !== JSON.stringify(m.golfDays || [])) await changeRow('TripMembers', m._id, REV, t => { t.golfDays = d; }); }
    // Each course is on the Places list once. One this screen put there goes again when no golf day uses it.
    const used = new Set(next.map(r => nameKey(r.course))); let n = c.places.length;
    for (const r of next) { const k = nameKey(r.course); if (c.places.some(p => nameKey(p.name) === k)) continue; const row = { tripId: c.ev._id, organizationId: c.org._id, name: r.course, kind: 'Golf course', address: r.where || '', notes: '', sortOrder: ++n, fromDays: true }; c.places.push(await wixData.insert('TripPlaces', row, SA)); }
    for (const p of c.places.filter(q => q.fromDays && !used.has(nameKey(q.name)))) await wixData.remove('TripPlaces', p._id, SA);
    return 'Golf days saved.';
  },
  /* one person: added (no id) or changed */
  async person(c, x) {
    admins(c); const rounds = ((c.ev.gameSettings || {}).rounds) || [], f = cleanPerson({ ...x, name: nameFix(x.name) }, rounds), m = x.id ? findPerson(c, x.id) : null;
    if (c.mem.some(t => t !== m && sameName(t.name, f.name))) throw new TripSay(f.name + ' is already on this trip.');
    if (!m) { await addPeople(c, [{ ...x, ...f, days: x.days }]); return f.name + ' is on the trip.'; }
    const from = m.name; await changeRow('TripMembers', m._id, REV, t => { Object.assign(t, f); if (t.hci === null) delete t.hci; });
    if (from !== f.name) { await rename(c, from, f.name); for (const p of c.pays.filter(q => q.who === m._id)) await changeRow(STORE, 'tripPay~' + c.ev._id + '~' + p.id, REV, r => { r.data = { ...r.data, name: f.name }; }); }
    return 'Saved.';
  },
  /* several at once: names typed or pasted, or ticked from his other trips; on a couples trip, two names that belong together */
  async people(c, x) {
    admins(c); const list = Array.isArray(x.pick) ? (await others(c)).filter(o => x.pick.some(n => sameName(n, o.name))) : parseNames(x.names).map(p => ({ ...p, name: nameCase(p.name) })), fresh = list.filter(p => !c.mem.some(m => sameName(m.name, p.name)));
    if (!list.length) throw new TripSay('Type a name first.'); if (!fresh.length) throw new TripSay(list.length === 1 ? list[0].name + ' is already on this trip.' : 'They are all on this trip already.');
    if (c.mem.length + fresh.length > 300) throw new TripSay('A trip holds up to 300 people.');
    await addPeople(c, fresh);
    if (x.couple && list.length === 2) await changeRow('Events', c.ev._id, REV, ev => { const gs = { ...(ev.gameSettings || {}) }, p = { ...(gs.pairings || {}) }; p.couples = (p.couples || []).filter(q => !q.some(n => sameName(n, list[0].name) || sameName(n, list[1].name))).concat([[list[0].name, list[1].name]]); p.rules = { avoid: true, ...(p.rules || {}), couples: true }; gs.pairings = p; ev.gameSettings = gs; });
    return fresh.length === 1 ? fresh[0].name + ' is on the trip.' : fresh.length + ' people added.';
  },
  /* off the trip: kept aside, so "Put back" returns him with what he paid */
  async removePerson(c, x) {
    admins(c); const m = findPerson(c, x.id), id = 'tripGone~' + m._id, row = {}; Object.keys(m).forEach(k => { if (k[0] !== '_' || k === '_id') row[k] = m[k]; });
    await wixData.save(STORE, doc(id, goneParent(c.ev._id), m._id, { row, at: new Date().toISOString() }, c.me.name), SA); await wixData.remove('TripMembers', m._id, SA); await rename(c, m.name, '');
    return m.name + ' is off the trip.';
  },
  async putBack(c, x) {
    admins(c); const g = await wixData.get(STORE, 'tripGone~' + String(x.id || ''), FRESH).catch(() => null), row = g && g.parent === goneParent(c.ev._id) && (g.data || {}).row; if (!row) throw new TripSay('That name is not on the list any more.');
    if (!c.mem.some(m => m._id === row._id || sameName(m.name, row.name))) await wixData.insert('TripMembers', { ...row, room: '', house: '' }, SA); await wixData.remove(STORE, g._id, SA); return row.name + ' is back on the trip.';
  },
  /* where they stay */
  async house(c, x) {
    admins(c); const f = cleanHouse(x);
    if (x.id) { const h = house(c, x.id), from = h.name; if (f.kind === (/house|cabin|condo|villa/i.test(String(h.kind || '')) ? 'House' : 'Hotel')) f.kind = h.kind || f.kind; await changeRow('TripHouses', h._id, REV, r => { Object.assign(r, f); }); if (from !== f.name) for (const m of c.mem.filter(t => t.house === from)) await changeRow('TripMembers', m._id, REV, t => { t.house = f.name; }); return 'Saved.'; }
    if (c.houses.some(h => sameName(h.name, f.name))) throw new TripSay(f.name + ' is already on this trip.');
    const n = Math.min(60, Math.max(0, Math.round(Number(x.rooms) || 0))), bed = BEDS.includes(x.bed) ? x.bed : f.kind === 'Hotel' ? BEDS[0] : '';
    const rooms = Array.from({ length: n }, (_, i) => ({ room: (f.kind === 'House' ? 'Bedroom ' : 'Room ') + (i + 1), guests: [], bed, floor: '', owes: null, paid: null, due: null }));
    await wixData.insert('TripHouses', { tripId: c.ev._id, organizationId: c.org._id, ...f, rooms, totalCost: 0, free: true, amenities: [], sortOrder: c.houses.length + 1 }, SA); return f.name + ' added.';
  },
  async removeHouse(c, x) { admins(c); const h = house(c, x.id); if ((h.rooms || []).some(r => Number(r.paid) > 0)) throw new TripSay('Someone has paid for a room here. Move the payment first.'); await wixData.remove('TripHouses', h._id, SA); for (const m of c.mem.filter(t => t.house === h.name)) await changeRow('TripMembers', m._id, REV, t => { t.house = ''; t.room = ''; }); return h.name + ' removed.'; },
  async room(c, x) {
    admins(c); const h = house(c, x.house), name = String(x.room || ''), at = r => String(r.room) === name; let left = [];
    if (x.op === 'put') { const m = findPerson(c, x.person); if (c.houses.some(q => (q.rooms || []).some(r => (r.guests || []).some(g => sameName(g, m.name))))) throw new TripSay(m.name + ' already has a room. Take them out of it first.');
      await changeRow('TripHouses', h._id, REV, r => { r.rooms = (r.rooms || []).map(q => (at(q) ? { ...q, guests: (q.guests || []).concat([m.name]) } : q)); }); await changeRow('TripMembers', m._id, REV, t => { t.house = h.name; t.room = name; }); return m.name + ' is in ' + name + '.'; }
    if (x.op === 'take') { await changeRow('TripHouses', h._id, REV, r => { r.rooms = (r.rooms || []).map(q => (at(q) ? { ...q, guests: (q.guests || []).filter(g => !sameName(g, x.name)) } : q)); }); left = [x.name]; }
    else if (x.op === 'add') await changeRow('TripHouses', h._id, REV, r => { const L = r.rooms || [], w = /house|cabin|condo|villa/i.test(String(r.kind || '')) ? 'Bedroom ' : 'Room ', have = new Set(L.map(q => String(q.room))); let n = L.length + 1; while (have.has(w + n)) n++; r.rooms = L.concat([{ room: w + n, guests: [], bed: L.length ? L[L.length - 1].bed || '' : '', floor: '', owes: null, paid: null, due: null }]); });
    else if (x.op === 'remove') { const q = (h.rooms || []).find(at); if (!q) return; if (Number(q.paid) > 0) throw new TripSay('Someone has paid for ' + name + '. Move the payment first.'); left = q.guests || []; await changeRow('TripHouses', h._id, REV, r => { r.rooms = (r.rooms || []).filter(z => !at(z)); }); }
    else if (x.op === 'edit') { const to = line(x.to, 60) || name; if (to !== name && (h.rooms || []).some(r => String(r.room) === to)) throw new TripSay('There is already a ' + to + '.'); await changeRow('TripHouses', h._id, REV, r => { r.rooms = (r.rooms || []).map(q => (at(q) ? { ...q, room: to, bed: line(x.bed, 40), floor: x.floor === undefined ? q.floor || '' : line(x.floor, 40) } : q)); }); if (to !== name) for (const m of c.mem.filter(t => t.house === h.name && t.room === name)) await changeRow('TripMembers', m._id, REV, t => { t.room = to; }); }
    for (const n of left) { const m = c.mem.find(t => sameName(t.name, n)); if (m) await changeRow('TripMembers', m._id, REV, t => { t.house = ''; t.room = ''; }); }
  },
  /* a note to Kevin from anybody on the trip: his phone (Wix app), his email, and the Feedback list. The same path as the Tell Kevin button. */
  async tell(c, x) {
    const words = text(x.text, 4000); if (!words) throw new TripSay('Say or type something first.');
    const who = c.me.name || (c.mine && c.mine.name) || 'Someone', email = [...c.me.emails][0] || '', page = c.org.title + (c.role === 'admin' ? ' (organizer)' : '') + (x.where ? ', ' + line(x.where, 60) : ''), url = siteBase(c.org) + '/dashboard?view=' + encodeURIComponent('g~' + c.org._id + '~' + c.ev._id);
    await wixData.insert('BoardChat', { organizationId: c.org._id, memberId: 'feedback', memberName: 'Feedback for Kevin', eventId: null, text: who + (email ? ' <' + email + '>' : '') + ', on ' + page + ' (' + url + '): ' + words, fromBoard: false, by: who, at: new Date(), seenByBoard: false, seenByPlayer: true }, SA).catch(() => null);
    await alertKevin({ who, page, url, text: words, email, title: c.role === 'admin' ? 'organizer' : '' }); return 'Sent. Kevin has it on his phone and in his email.';
  }
};
const house = (c, id) => { const h = c.houses.find(x => x._id === String(id || '')); if (!h) throw new TripSay('That place is not on this trip any more.'); return h; };
async function addPeople(c, list) {
  const taken = new Set(c.mem.map(m => m._id)), gs = c.ev.gameSettings || {}, rounds = gs.rounds || []; let n = c.mem.reduce((s, m) => Math.max(s, Number(m.sortOrder) || 0), 0);
  for (const p of list) {
    const f = cleanPerson({ golfer: true, days: rounds.map((r, i) => i), ...p, owes: p.owes === undefined || p.owes === '' ? Number(gs.tripCost) || 0 : p.owes, days: Array.isArray(p.days) ? p.days : rounds.map((r, i) => i) }, rounds), id = personRowId(c.ev._id, f.name, taken); taken.add(id); if (f.hci === null) delete f.hci;
    await wixData.insert('TripMembers', { _id: id, tripId: c.ev._id, organizationId: c.org._id, ...f, paid: 0, house: '', room: '', sortOrder: ++n }, SA);
  }
}
/** A changed name (or, with '', a person who left) in the rooms and the Make groups rules, which go by name. */
async function rename(c, from, to) {
  for (const h of c.houses) if (renameInRooms(h.rooms, from, to)) await changeRow('TripHouses', h._id, REV, r => { const n = renameInRooms(r.rooms, from, to); if (!n) return false; r.rooms = n; });
  if ((c.ev.gameSettings || {}).pairings) await changeRow('Events', c.ev._id, REV, ev => { const gs = { ...(ev.gameSettings || {}) }, p = renameInPairings(gs.pairings, from, to); if (p === gs.pairings) return false; gs.pairings = p; ev.gameSettings = gs; });
}
export const DESK_LOG = { payTo: 'Changed how players pay', kind: 'Changed the kind of trip', cost: 'Changed the trip cost', days: 'Changed the golf days', person: 'Changed a person', people: 'Added people', removePerson: 'Took a person off', putBack: 'Put a person back', house: 'Changed the hotel or house', removeHouse: 'Removed a hotel or house', room: 'Changed a room', gotIt: 'Marked a payment received', undoPay: 'Undid a payment', markPaid: 'Marked a payment' };
/** One tap. Answers the whole screen again, with a line to show. */
export async function deskDo(ctx, what, x) {
  const f = Object.prototype.hasOwnProperty.call(DO, what) ? DO[what] : null; if (!f) throw new TripSay('That is not something this page can do.');
  const said = await f(await load(ctx), x || {});
  return { ...(await deskRead(ctx)), said: said || '' };
}
