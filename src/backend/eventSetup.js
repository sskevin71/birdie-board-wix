// Birdie Board Solutions — an event's set-up is the one place its numbers come from (Kevin, Dec 31 2026: "per tournament setup and
// rules should govern"; "any and all items that we measure for a tournament should come from the setup").
// Every charge, pot, result, points total and rules sheet asks this file what the event's number is, so one number typed on the
// event form is the number used everywhere. It also says in plain words what changed between two saves, and what a change touches.
// Only results.js is imported (pure), so the local tests run it.
import { scoringDays } from 'backend/results';

const has = v => v !== null && v !== undefined && v !== '';
const num = v => (has(v) && isFinite(Number(v)) ? Number(v) : null);
const r2 = n => Math.round(Number(n || 0) * 100) / 100;
export const usd = n => { n = r2(n); return '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })); };
const det = ev => (ev && ev.details && typeof ev.details === 'object' ? ev.details : {});
export const isHorseRace = e => !!(e && (det(e).horseRace || /horse\s*race/i.test(String(e.format || '')) || /horse\s*race/i.test(String(e.title || ''))));

/* ---------- Skins ---------- */
/** Days of skins: the same count as the results and the pot (2-day event = 2 days). */
export function skinsDays(ev) { return Math.max(1, Math.min(4, scoringDays(ev))); }
/** The event runs skins only when its set-up picks a game. */
export function skinsOn(ev) { const g = det(ev).skins; return (g === 'gross' || g === 'net' || g === 'both') && !isHorseRace(ev); }
/** Share of one buy-in that goes to gross when the event runs both; null = no split, so each game has its own full buy-in. */
export function skinsSplit(d) { return d && d.skins === 'both' && has(d.skinsGrossPct) ? Math.max(0, Math.min(100, Number(d.skinsGrossPct) || 0)) : null; }
/**
 * One player's skins for one day. buyIn: the price typed on the event ("Skins price"); perDay: what he pays a day (twice the
 * buy-in when gross and net each have their own); from: 'event', or 'club' when the event leaves the price blank.
 */
export function skinsPrice(ev, clubPerDay) {
  if (!skinsOn(ev)) return { on: false, buyIn: 0, perDay: 0, days: 0, total: 0, from: '' };
  const d = det(ev), own = num(d.skinsBuyIn) > 0 ? num(d.skinsBuyIn) : num(d.skinsPerDay) > 0 ? num(d.skinsPerDay) : null;
  const buyIn = own != null ? own : (Number(clubPerDay) || 0);
  const perDay = r2(buyIn * (d.skins === 'both' && skinsSplit(d) === null ? 2 : 1)), days = skinsDays(ev);
  return { on: true, buyIn, perDay, days, total: r2(perDay * days), from: own != null ? 'event' : 'club' };
}
/** What one player puts in one game's pot for one day, from what he pays a day. */
export function skinsShare(ev, kind, perDay) {
  const d = det(ev); if (d.skins !== 'both') return r2(perDay);
  const p = skinsSplit(d); return p === null ? r2(perDay / 2) : Math.round(perDay * (kind === 'gross' ? p : 100 - p)) / 100;
}
/** What each player was really charged a day, from the money ledger (a later price change never rewrites it). Map memberId -> $ a day. */
export function skinsCharged(ev, lines) {
  const out = new Map(), days = skinsDays(ev);
  for (const l of lines || []) if (l && l.type === 'skins' && l.memberId && l.status !== 'void' && (l.forEventId === ev._id || (!l.forEventId && l.eventId === ev._id))) out.set(l.memberId, r2((out.get(l.memberId) || 0) + (Number(l.amount) || 0) / days));
  return out;
}

/* ---------- Points, places, ties, prize money ---------- */
export function numberList(v) { return (Array.isArray(v) ? v : String(v == null ? '' : v).split(/[\s,\/;]+/)).filter(has).map(Number).filter(x => isFinite(x) && x >= 0); }
/** Points for each finishing place: typed on the event, else the points table the event picks, else none. */
export function placePoints(ev, tables) {
  const own = numberList(det(ev).points);
  if (own.length) return { places: own, from: 'event' };
  if (!ev || !has(ev.pointsTable)) return { places: [], from: '' };
  const t = (tables || []).find(p => p._id === ev.pointsTable || p.title === ev.pointsTable);
  return t && Array.isArray(t.places) ? { places: t.places.map(Number), from: 'table', table: t.title } : { places: [], from: '' };
}
/** One flight's places and tie rule: the event's set-up, unless the board gave this flight its own on the Flights screen. */
export function flightRules(ev, flight, club) {
  const d = det(ev), f = flight || {}, tie = t => (t === 'playoff' || t === 'split' ? t : null);
  const money = num(d.moneyPlaces) != null ? num(d.moneyPlaces) : 2, poy = num(d.poyPlaces);
  const pick = (own, v) => (num(own) != null ? num(own) : v);
  return { tieRule: tie(f.tieRule) || tie(d.tieRule) || tie((club || {}).tieRule) || 'playoff',
    grossMoneyPlaces: d.grossPrizes === false ? 0 : pick(f.grossMoneyPlaces, money), netMoneyPlaces: d.netPrizes === false ? 0 : pick(f.netMoneyPlaces, money),
    grossPointsPlaces: pick(f.grossPointsPlaces, poy), netPointsPlaces: pick(f.netPointsPlaces, poy) };
}

/* ---------- Team against team (Ryder Cup) ---------- */
/** A Ryder Cup's own numbers on the event: points for the winning and losing side, what the winners are paid, and what a match is worth.
 *  payout: 'fixed' (winPay each), 'split' (the entry money, split by the winners) or 'none'. A tied cup goes to the captains' playoff. */
export const RYDER_KEYS = ['winPoints', 'losePoints', 'winPay', 'matchWin', 'matchHalf'], RYDER_PAYOUT = { fixed: 'A set amount each', split: 'The entry money, split evenly', none: 'No prize money' };
export function ryderNumbers(ev) {
  const r = det(ev).ryder; if (!r || typeof r !== 'object') return null;
  const o = {}; for (const k of RYDER_KEYS) if (num(r[k]) != null) o[k] = num(r[k]);
  if (RYDER_PAYOUT[r.payout]) o.payout = r.payout; else if (o.winPay != null) o.payout = 'fixed';
  return Object.keys(o).length ? o : null;
}
export const isTeamMatch = ev => !!(det(ev).ryder && typeof det(ev).ryder === 'object') || /ryder\s*cup/i.test(String((ev && ev.format) || '') + ' ' + String((ev && ev.title) || ''));

/* ---------- Is the set-up complete? ---------- */
/** A number typed in words (format notes, side games) that is not the number the event is set to. The set-up's number is the one used. */
export function wordClashes(ev, club) {
  const d = det(ev), text = [].concat(d.formatNotes || [], d.sideGames || '', d.feeNote || '', (ev && ev.description) || '').filter(Boolean).join('. '), out = [];
  const near = (re, ok, say) => { for (const m of text.matchAll(re)) { const v = Number(String(m[1] || m[2]).replace(/,/g, '')); if (v > 0 && !ok.includes(v)) { out.push(say(v)); return; } } };
  const p = skinsPrice(ev, club && club.skinsPerDay), ts = Math.max(1, Number(ev && ev.teamSize) || 1);
  if (p.on) near(/\$\s*(\d+(?:\.\d+)?)(?:(?!\$|\.\s).){0,24}\bskins|\bskins(?:(?!\$|\.\s).){0,24}\$\s*(\d+(?:\.\d+)?)/gi, [p.buyIn, p.perDay, p.total, p.perDay * ts, p.total * ts, p.buyIn * ts], v => `The notes say ${usd(v)} skins, but the skins price is ${usd(p.buyIn)}. ${usd(p.buyIn)} is what is charged and paid.`);
  const r = ryderNumbers(ev); if (r) {
    near(/(\d+)\s*(?:points?\s*)?(?:to|for) each player on the winning team/gi, [r.winPoints], v => `The notes say ${v} points for the winning team, but the set-up says ${r.winPoints}. The set-up is used.`);
    near(/(\d+)\s*(?:points?\s*)?(?:to|for) each player on the (?:other|losing) team/gi, [r.losePoints], v => `The notes say ${v} points for the other team, but the set-up says ${r.losePoints}. The set-up is used.`);
  }
  return out;
}
/** Plain problems that would make a number wrong. stop: do not save; warn: worth a look. */
export function setupProblems(ev, club) {
  const d = det(ev), out = [], stop = t => out.push({ level: 'stop', text: t }), warn = t => out.push({ level: 'warn', text: t });
  wordClashes(ev, club).forEach(warn);
  if (skinsOn(ev) && !(num(d.skinsBuyIn) > 0)) { const p = skinsPrice(ev, club && club.skinsPerDay); if (p.buyIn > 0) warn(`The skins price is blank, so the club's ${usd(p.buyIn)} a day is used.`); else stop('Type the skins price.'); }
  if (isTeamMatch(ev)) {
    const r = ryderNumbers(ev) || {};
    if (ev.countsForPOY !== false && (r.winPoints == null || r.losePoints == null)) stop('Type the points for the winning team and the losing team.');
    if (!r.payout || (r.payout === 'fixed' && r.winPay == null)) stop('Say what the winning team gets: a set amount each, the entry money split evenly, or no prize money.');
    if (r.matchWin === 0) stop('A match won has to be worth more than 0.');
    if (r.payout === 'split' && !(num(ev.entryFee) > 0)) warn('The entry fee is blank, so there is no money to split.');
    return out;
  }
  if (isHorseRace(ev)) return out;
  const split = numberList(d.payoutSplit), places = num(d.moneyPlaces), prizes = d.grossPrizes !== false || d.netPrizes !== false;
  if (prizes && places > 0 && split.length && split.length !== places) stop(`Prize money pays ${places} place${places === 1 ? '' : 's'} but the split has ${split.length} number${split.length === 1 ? '' : 's'} (${split.join('/')}). Make them match.`);
  if (split.length && Math.round(split.reduce((a, b) => a + b, 0)) !== 100) stop('The prize split must add up to 100.');
  if (prizes && places > 0 && !(num(ev.entryFee) > 0)) warn('The entry fee is blank, so there is no prize money to pay out.');
  const pts = numberList(d.points), poy = num(d.poyPlaces);
  if (ev.countsForPOY !== false && poy > 0) {
    if (d.points !== undefined ? !pts.length : !has(ev.pointsTable)) warn('No points are typed for the finishing places, so players only get the points for playing.');
    else if (pts.length && pts.length < poy) stop(`Points pay ${poy} places but only ${pts.length} number${pts.length === 1 ? ' is' : 's are'} typed (${pts.join(', ')}).`);
  }
  return out;
}

/* ---------- What changed, in plain words ---------- */
const $f = v => (num(v) == null ? 'blank' : usd(v)), nf = v => (has(v) ? String(v) : 'blank'), pct = v => (num(v) == null ? 'blank' : num(v) + '%'), yn = v => (v === true ? 'yes' : v === false ? 'no' : 'blank');
const PL = ['none', '1st', '1st and 2nd'], placesF = v => (num(v) == null ? 'by flight size' : PL[num(v)] || '1st through ' + num(v) + 'th').replace('3th', '3rd');
const list = sep => v => { const a = Array.isArray(v) ? v.filter(has) : has(v) ? [v] : []; return a.length ? a.join(sep) : 'blank'; };
const pick = m => v => (has(v) ? m[v] || String(v) : 'blank');
const CT = { timeZone: 'America/Chicago' };
const dayF = v => { if (!has(v)) return 'blank'; const x = new Date(v); return isNaN(x.getTime()) ? String(v) : x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', ...CT }); };
const whenF = v => { if (!has(v)) return 'blank'; const x = new Date(v); return isNaN(x.getTime()) ? String(v) : x.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', ...CT }); };
const CONTESTS = v => list(', ')((Array.isArray(v) ? v : []).map(c => `${c.type}${c.hole ? ' hole ' + c.hole : ''}`));
const TIE = pick({ playoff: 'Scorecard playoff', split: 'Split', none: 'Club rule, not printed' });
// [key, label, how to show it, what it moves]. A key with a dot is inside details.
export const SETUP_FIELDS = [
  ['title', 'Name', nf], ['startDate', 'Date', dayF, 'days'], ['endDate', 'Last day', dayF, 'days'], ['courseName', 'Course', nf, 'course'], ['startType', 'Start', nf], ['startTime', 'Start time', nf],
  ['entryFee', 'Entry fee', $f, 'entry'], ['details.feeNote', 'Fee note', nf], ['teamSize', 'Team size', nf, 'entry'], ['fieldLimit', 'Field size', nf], ['details.waitlist', 'Wait list', yn], ['details.fieldCounts', 'Field size counts', pick({ teams: 'Teams', players: 'Players' })], ['details.waitlistFill', 'When a spot opens', pick({ whole: 'Next full team', inOrder: 'Next in line' })], ['status', 'Status', nf], ['signupOpens', 'Sign-up opens', whenF], ['deadline', 'Sign-up closes', whenF],
  ['onlineSignup', 'Online sign-up', yn], ['guestsAllowed', 'Guests allowed', yn],
  ['format', 'Format', nf, 'format'], ['details.formatNotes', 'Format notes', list(' / ')], ['minDrives', 'Minimum drives per player', v => (v && v.count ? `${v.count} ${Number(v.per) === 9 ? 'on each nine' : 'over 18 holes'}` : 'none')], ['details.flighted', 'Played in flights', yn, 'prize'],
  ['handicapAllowance', 'Handicap allowance', v => (num(v) == null ? '100%' : num(v) + '%'), 'hcp'], ['partnerHandicapLimit', 'Partner handicap limit', nf, 'hcp'], ['details.maxHandicap', 'Maximum handicap', v => (num(v) == null ? 'none' : String(v)), 'hcp'], ['details.teamHcpMethod', 'Team handicap', pick({ pct: 'One percentage of the partners’ handicaps', usga: 'USGA split by player' }), 'hcp'],
  ['handicapLockRule', 'Handicap cutoff', nf], ['handicapLockTime', 'Handicap cutoff time', nf], ['handicapLockDate', 'Handicap cutoff date', whenF],
  ['details.grossPrizes', 'Gross prizes', yn, 'prize'], ['details.netPrizes', 'Net prizes', yn, 'prize'], ['details.moneyPlaces', 'Prize money places', placesF, 'prize'], ['details.payoutSplit', 'Prize split', v => (numberList(v).length ? numberList(v).join('/') + '%' : 'blank'), 'prize'],
  ['details.tieRule', 'Ties', TIE, 'ties'], ['details.moneyPlayoffPlaces', 'Money places played off', placesF, 'ties'], ['details.pointsPlayoffPlaces', 'Points places played off', placesF, 'ties'],
  ['countsForPOY', 'Counts for Player of the Year', yn, 'points'], ['pointsTable', 'Points table', nf, 'points'], ['details.points', 'Points by place', v => (numberList(v).length ? numberList(v).join(', ') : 'blank'), 'points'], ['details.poyPlaces', 'Points places', placesF, 'points'], ['participationPoints', 'Points for playing', nf, 'points'],
  ['details.skins', 'Skins game', pick({ none: 'none', gross: 'Gross', net: 'Net', both: 'Gross and net' }), 'skins'], ['details.skinsBuyIn', 'Skins price per player per day', v => (num(v) > 0 ? usd(v) : 'blank'), 'skins'], ['details.skinsPerDay', 'Skins price per day (old field)', $f, 'skins'], ['details.skinsGrossPct', 'Skins money to gross', pct, 'skins'],
  ['details.skinsEntry', 'Who is in skins', pick({ optin: 'Players choose', all: 'Everyone' }), 'skins'], ['details.skinsAllowance', 'Net skins handicap', pct, 'skins'], ['details.skinsCarryover', 'Skins carry over', yn, 'skins'],
  ['gameSettings.formatInfo.how', 'How the format is played', nf], ['location', 'Location', nf], ['teeName', 'Tee', nf, 'tees'], ['gameSettings.tripKind', 'Kind of trip', nf], ['gameSettings.mixedFormats', 'More than one format in a group', yn, 'format'], ['gameSettings.charity.playerFee', 'Fee per player', $f, 'entry'], ['gameSettings.charity.teamFee', 'Fee per team', $f, 'entry'], ['gameSettings.charity.fieldTeams', 'Teams', nf], ['gameSettings.charity.goal', 'Goal', $f], ['gameSettings.charity.checkIn', 'Check-in', nf],
  ['gameSettings.charity.tiers', 'Sponsor levels', v => list(', ')((Array.isArray(v) ? v : []).map(t => `${t.level} ${$f(t.price)}${has(t.slots) ? ' x ' + t.slots : ''}`))], ['gameSettings.charity.extras', 'Extras for sale', v => list(', ')((Array.isArray(v) ? v : []).map(t => `${t.name} ${$f(t.price)}`))],
  ['gameSettings.charity.contests', 'Contests', v => CONTESTS(v)], ['gameSettings.contests', 'Contests', v => CONTESTS(v)],
  ['h1Eligible', 'Counts for the Hole-in-One Club', v => (v === true ? 'yes' : v === false ? 'no' : 'club rule'), 'hio'], ['details.h1Fee', 'Hole-in-One fee', v => (num(v) == null ? 'club price' : usd(v)), 'hio'],
  ['details.ctpHoles', 'Closest to the pin holes', list(', '), 'ctp'], ['details.ctpAmount', 'Closest to the pin prize', $f, 'ctp'], ['details.sideGames', 'Side games', nf], ['details.horseRace', 'Horse race', yn], ['details.hrPrizes', 'Horse race prizes by finish', v => (numberList(v).length ? numberList(v).map(usd).join(', ') : 'blank'), 'horse'],
  ['details.ryder.winPoints', 'Points for the winning team', nf, 'ryder'], ['details.ryder.losePoints', 'Points for the losing team', nf, 'ryder'], ['details.ryder.payout', 'Winning team gets', pick(RYDER_PAYOUT), 'ryder'], ['details.ryder.winPay', 'Money for each winner', $f, 'ryder'], ['details.ryder.matchWin', 'A match won is worth', nf, 'ryder'], ['details.ryder.matchHalf', 'A match halved is worth', nf, 'ryder'],
  ['teeRule', 'Tee rule', nf, 'tees'], ['details.teeBase', 'Base tee', nf, 'tees'], ['details.teeOptions', 'Forward tees by age', v => list(', ')((Array.isArray(v) ? v : []).map(o => `${o.tee} ${o.age}+`)), 'tees'], ['details.teeSelection', 'Tee choice', pick({ player: 'Players pick', admin: 'The board assigns' }), 'tees'], ['details.teesOffered', 'Tees offered', list(', '), 'tees'],
  ['details.governingBody', 'Rules', nf], ['details.localRules', 'Local rules', v => { const k = Object.keys(v || {}).filter(x => v[x] !== false && has(v[x])); return k.length ? k.map(x => words(x) + (v[x] === true ? '' : ' (' + v[x] + ')')).join(', ') : 'none'; }], ['details.customRules', 'Other local rules', list(' / ')], ['details.rulesCommittee', 'Rules committee', nf], ['details.closing', 'Closing line', nf],
  ['details.checkIn', 'Check-in', nf], ['details.rangeOpens', 'Range opens', nf], ['details.carts', 'Carts', nf], ['details.foodAndAwards', 'Food and awards', nf], ['details.dressCode', 'Dress code', nf], ['details.rainDate', 'Rain date', nf], ['details.contact', 'Questions to', nf], ['description', 'Notes for the board', nf],
];
const SKIP = new Set(['details.flightPurse', 'details.ryder', 'details.photos', 'details.groups', 'details.charity']);
function words(k) { return String(k).replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase()); }
const at = (o, path) => path.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
/** Readable lines, one per setting that is different: { key, label, from, to, moves }. before null = a new event (every setting it starts with). */
export function setupDiff(before, after, ctx = {}) {
  const out = [], seen = new Set(), table = v => { const t = (ctx.tables || []).find(x => x._id === v || x.title === v); return t ? t.title : v; };
  const add = (key, label, show, moves) => {
    seen.add(key);
    let a = before ? at(before, key) : undefined, b = at(after, key);
    if (key === 'pointsTable') { a = table(a); b = table(b); }
    const from = show(a), to = show(b);
    if (from === to) return;
    if (!before && (to === 'blank' || to === 'no' || to === 'none')) return;
    out.push({ key, label, from: before ? from : '', to, moves: moves || '' });
  };
  for (const [key, label, show, moves] of SETUP_FIELDS) add(key, label, show, moves);
  // a setting this list does not name yet is still recorded, so nothing changes unseen
  for (const k of new Set([...Object.keys(det(before)), ...Object.keys(det(after))])) {
    const key = 'details.' + k; if (seen.has(key) || SKIP.has(key)) continue;
    add(key, words(k), v => (!has(v) ? 'blank' : typeof v === 'object' ? JSON.stringify(v).slice(0, 300) : v === true ? 'yes' : v === false ? 'no' : String(v)));
  }
  return out;
}

/* Settings kept on a client's own event page (Ryder Cup, Willett, trips, Member-Guest, the Rack): one flat list of choices. */
const PAGE_LABEL = { entry: 'Entry', buyIn: 'Buy-in', payout: 'Winning team gets', winPay: 'Money for each winner', poy: 'Player of the Year points', poyWin: 'Points for the winning team', poyLose: 'Points for the losing team', matchWin: 'A match won is worth', matchHalf: 'A match halved is worth', cap: 'Field limit', skins: 'Skins', skinsBuy: 'Skins buy-in', cost: 'Trip cost', amount: 'Amount to pay', payType: 'Paid as' };
const PAGE_USD = /^(entry|buy|buyIn|winPay|skinsBuy|skinsAmt|cost|amount|pay|fee|deposit)$/i;
export function pageDiff(before, after, name = '') {
  const a = before && typeof before === 'object' ? before : {}, b = after && typeof after === 'object' ? after : {}, out = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (k[0] === '_' || /^(log|updatedAt|by|build)$/.test(k)) continue;
    const show = v => (!has(v) ? 'blank' : typeof v === 'object' ? JSON.stringify(v).slice(0, 300) : v === true ? 'yes' : v === false ? 'no' : PAGE_USD.test(k) && num(v) != null ? usd(v) : String(v));
    const from = show(a[k]), to = show(b[k]);
    if (from !== to) out.push({ key: k, label: (name ? name + ': ' : '') + (PAGE_LABEL[k] || words(k)), from, to, moves: '' });
  }
  return out;
}

/** What a change touches, before it is saved. facts: { players, skinsPaid: [{ perDay, n }], hioPaid, feeCharged, resultsAt, skinsAt, ownFlights }. */
export function setupEffects(changes, after, facts = {}, club) {
  const m = new Set((changes || []).map(c => c.moves).filter(Boolean)), out = [], pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (!changes || !changes.length) return out;
  if (m.has('skins') || m.has('days')) {
    const p = skinsPrice(after, club && club.skinsPerDay), now = p.on ? `${usd(p.perDay)} a day${p.days > 1 ? `, ${usd(p.total)} for ${p.days} days` : ''}` : '';
    const old = (facts.skinsPaid || []).filter(x => !p.on || r2(x.perDay) !== p.perDay), n = old.reduce((t, x) => t + x.n, 0);
    if (n) out.push(`${pl(n, 'player')} already charged ${old.map(x => usd(x.perDay)).join(' or ')} a day for skins. ${n === 1 ? 'That charge stays' : 'Those charges stay'} as is${p.on ? `; new charges are ${now}, and the pot adds up what each player paid.` : '. Void them on the money screen if skins are off.'}`);
    else if (p.on && m.has('skins')) out.push(`Skins are ${now} for every player. Nobody has been charged a different price.`);
    if (facts.skinsAt) out.push('Skins winners are already posted. They stay as posted until you post skins again.');
  }
  if (m.has('hio')) { if (facts.hioPaid) out.push(`${pl(facts.hioPaid, 'player')} already charged for this event's Hole-in-One. Those charges stay as is.`); }
  if (m.has('entry') && facts.feeCharged) out.push(`${pl(facts.feeCharged, 'player')} already on a charge list sent to the pro shop. Tell the pro shop if the fee is different.`);
  if (facts.resultsAt && ['prize', 'points', 'ties', 'entry', 'hcp', 'ryder', 'format', 'days'].some(k => m.has(k))) out.push('Results are already posted. Places, points and money stay as posted until you publish results again.');
  if (facts.players && ['hcp', 'tees', 'format', 'course'].some(k => m.has(k))) out.push(`${pl(facts.players, 'player')} signed up under the old set-up.`);
  if (facts.ownFlights && ['prize', 'points', 'ties'].some(k => m.has(k))) out.push(`${pl(facts.ownFlights, 'flight')} ${facts.ownFlights === 1 ? 'has its' : 'have their'} own places or tie rule on the Flights screen. ${facts.ownFlights === 1 ? 'It keeps' : 'They keep'} them.`);
  if (!out.length) out.push('Nothing already charged or posted changes.');
  return out;
}
