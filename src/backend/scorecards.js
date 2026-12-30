import { courseHandicap as __ch, competitionHandicap as __comp, tournamentHandicap as __th, baseTee as __baseTee, isEligibleFormat as __elig, roundDate as __roundDate } from 'backend/handicaps';
import { scoreForHandicap as __bmScore, needsEntryTee as __bmCounts, isBirdieMania as __isBM, ownTeeMoves as __ownTee } from 'backend/birdieMania';
import { fetch as __fetch } from 'wix-fetch';
import { getSecret as __getSecret } from 'wix-secrets-backend';
import { mediaManager as __media } from 'wix-media-backend';
import __wixData from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
// Birdie Board Solutions — printed scorecards (pure functions, no Wix imports, so Node can test them).
// Once flights, teams and pairings are set, each group gets a card: player names, flight, tee marker,
// playing handicap, and a dot on every hole where he gets a stroke (from the hole stroke index).
// The card is any size the club types in (inches); cards are laid out on Letter (8.5 × 11) or Legal (8.5 × 14) paper.
import { strokesOnHole } from 'backend/handicaps';

export const PAPERS = {
  letter: { w: 8.5, h: 11, label: 'Letter 8.5 × 11' },
  legal: { w: 8.5, h: 14, label: 'Legal 8.5 × 14' },
};

/**
 * How many cards of (cardW × cardH) inches fit on the paper, trying the sheet both ways up.
 * @returns {{ok:boolean, pageW:number, pageH:number, cols:number, rows:number, perSheet:number, landscape:boolean, message?:string}}
 */
export function fitCards(paperKey, cardW, cardH) {
  const p = PAPERS[paperKey] || PAPERS.letter;
  const w = Number(cardW), h = Number(cardH);
  if (!(w > 0) || !(h > 0)) return { ok: false, message: 'Type the card width and height in inches.' };
  const eps = 1e-6;
  // cards tile the sheet edge to edge (each card keeps its own inner margin), so two 4.25 in cards fill a letter sheet
  const tryFit = (pw, ph) => { const cols = Math.floor((pw + eps) / w), rows = Math.floor((ph + eps) / h); return { pageW: pw, pageH: ph, cols, rows, perSheet: cols * rows }; };
  const port = tryFit(p.w, p.h), land = tryFit(p.h, p.w);
  const best = land.perSheet > port.perSheet ? { ...land, landscape: true } : { ...port, landscape: false };
  if (!best.perSheet) return { ok: false, ...best, message: `A ${w} \u00d7 ${h} in card doesn't fit on ${p.label} paper.` };
  return { ok: true, ...best };
}

/** Strokes a player gets on each hole (negative for a plus handicap: he gives a stroke back). */
export function holeStrokes(playingHandicap, strokeIndex) {
  if (playingHandicap === null || playingHandicap === undefined || playingHandicap === '' || !Array.isArray(strokeIndex) || !strokeIndex.length) return null;
  const n = strokeIndex.length;
  return strokeIndex.map(si => strokesOnHole(Number(playingHandicap), Number(si), n));
}

const _rhu = x => { const r = Math.round(Math.abs(x) + 1e-9) * Math.sign(x); return r === 0 ? 0 : r; };

/** Playing handicap for the card: tournament handicap with the event's allowance (e.g. 85%). */
export function playingHandicap(entry, ev) {
  const h = entry.tournamentHandicap;
  if (h === null || h === undefined || h === '') return null;
  const pct = ev && ev.handicapAllowance ? Number(ev.handicapAllowance) : 100;
  // Handicap math audit (Kevin, Dec 8 2026): round .5 away from zero, as handicaps.js applyAllowance (a plus 7 at 50% is +4).
  return pct === 100 ? Number(h) : _rhu((Number(h) * pct) / 100);
}

const holeKey = s => { const m = String(s).trim().match(/^(\d+)\s*([A-Za-z]?)$/); return m ? Number(m[1]) * 10 + (m[2] ? m[2].toUpperCase().charCodeAt(0) - 64 : 0) : null; };
const timeKey = s => { const m = String(s).trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/); if (!m) return null; let h = Number(m[1]) % 12; if (m[3] && /p/i.test(m[3])) h += 12; if (!m[3] && h < 6) h += 12; return h * 60 + Number(m[2]); };
const nameOf = e => e.playerName || e.guestName || '';

/**
 * Cards = groups of players. Pairings (starting hole / tee time) win; otherwise teams; otherwise flight, 4 to a card.
 * @returns [{key, label, start, players:[entry]}]
 */
export function groupPlayers(entries, ev = {}, perCard = 4) {
  const live = entries.filter(e => e.status === 'entered');
  const startOf = e => (e.startingHole ? String(e.startingHole).trim() : '') || (e.teeTime ? String(e.teeTime).trim() : '');
  const byFlight = (a, b) => (a.flightNumber || 99) - (b.flightNumber || 99) || (a.tournamentHandicap ?? 99) - (b.tournamentHandicap ?? 99) || nameOf(a).localeCompare(nameOf(b));
  const chunk = (list, label) => { const out = []; for (let i = 0; i < list.length; i += perCard) out.push(list.slice(i, i + perCard)); return out.map((p, i) => ({ key: `${label}-${i}`, label: `${label} · Group ${i + 1}`, start: '', players: p })); };
  if (live.some(startOf)) {
    const map = new Map();
    for (const e of live.filter(startOf)) { const k = startOf(e); if (!map.has(k)) map.set(k, []); map.get(k).push(e); }
    const keys = [...map.keys()].sort((a, b) => {
      const ha = holeKey(a), hb = holeKey(b), ta = timeKey(a), tb = timeKey(b);
      if (ha !== null && hb !== null) return ha - hb;
      if (ta !== null && tb !== null) return ta - tb;
      return String(a).localeCompare(String(b));
    });
    // Kevin, Dec 17: every card prints its starting tee and its time, so both travel with the group (a tee-time group with no
    // starting hole set starts on #1; a shotgun group's time is the player's tee time or the event's start).
    const firstOf = (list, f) => { const x = list.find(e => e[f] && String(e[f]).trim()); return x ? String(x[f]).trim() : ''; };
    const groups = keys.map(k => { const pl = map.get(k).sort(byFlight), isHole = holeKey(k) !== null;
      return { key: k, label: isHole ? `Hole ${k}` : k, start: isHole ? `Starting hole ${k}` : `Tee time ${k}`, startHole: isHole ? k : (firstOf(pl, 'startingHole') || '1'), teeTime: isHole ? firstOf(pl, 'teeTime') : k, players: pl }; });
    const loose = live.filter(e => !startOf(e)).sort(byFlight);
    return groups.concat(loose.length ? chunk(loose, 'Not yet paired') : []);
  }
  if ((ev.teamSize || 1) > 1 && live.some(e => e.teamId)) {
    const map = new Map();
    for (const e of live) { const k = e.teamId || e._id; if (!map.has(k)) map.set(k, []); map.get(k).push(e); }
    return [...map.values()].sort((a, b) => byFlight(a[0], b[0])).map((p, i) => ({ key: p[0].teamId || p[0]._id, label: `Team ${i + 1}${p[0].flightNumber ? ` · Flight ${p[0].flightNumber}` : ''}`, start: '', players: p.sort(byFlight) }));
  }
  const flights = new Map();
  for (const e of live.sort(byFlight)) { const k = e.flightNumber || 0; if (!flights.has(k)) flights.set(k, []); flights.get(k).push(e); }
  return [...flights.entries()].sort((a, b) => (a[0] || 99) - (b[0] || 99)).flatMap(([n, list]) => chunk(list, n ? `Flight ${n}` : 'Players'));
}

/**
 * Everything a card needs. course: {holePars, mensHoleHandicaps}; tees: course tees with {title, color, holeYardages, rating, slope}.
 * @returns {{holes:{par:number[], si:number[]|null, outPar, inPar, totalPar}, cards:[...], notes:string[]}}
 */
export function buildCards(ev, course, tees, entries, opts = {}) {
  const notes = [];
  const par = course && Array.isArray(course.holePars) && course.holePars.length === 18 ? course.holePars.map(Number) : null;
  const si = course && Array.isArray(course.mensHoleHandicaps) && course.mensHoleHandicaps.length === 18 ? course.mensHoleHandicaps.map(Number) : null;
  if (!par) notes.push('Hole pars are missing for this course — add them on the Handicaps tab (Course holes).');
  if (!si) notes.push('Hole stroke index is missing for this course, so stroke holes can\'t be marked — add it on the Handicaps tab (Course holes).');
  const teeBy = new Map((tees || []).map(t => [t.title, t]));
  const defaultTee = (ev.details && ev.details.teeBase) || 'White';
  const sum = (a, i, j) => (a ? a.slice(i, j).reduce((s, x) => s + (Number(x) || 0), 0) : null);
  const skinsOn = ev.details && ev.details.skins && ev.details.skins !== 'none';
  const skinsAll = skinsOn && ev.details.skinsEntry === 'all';
  // Kevin, Dec 17: one team per card, for every event, whatever the team size (1 to 5). Players who share a starting hole or
  // tee time are split by team; an individual event (team of one) gets a card per player. Wolf and team-game groups
  // (Bill Henry's rack, Nassau) play as one group, so the group stays on one card.
  const ts = Math.max(1, Number(ev.teamSize) || 1), groupGame = /wolf|rack|nassau|team games/i.test(String(ev.format || ''));
  const oneTeam = g => {
    if (groupGame || g.players.length <= 1) return [g];
    const parts = [], byTeam = new Map(), loose = [];
    for (const e of g.players) { if (ts > 1 && e.teamId) { if (!byTeam.has(e.teamId)) { byTeam.set(e.teamId, []); parts.push(byTeam.get(e.teamId)); } byTeam.get(e.teamId).push(e); } else loose.push(e); }
    for (let i = 0; i < loose.length; i += ts) parts.push(loose.slice(i, i + ts));
    return parts.length <= 1 ? [g] : parts.map((pl, i) => ({ ...g, key: `${g.key}~${i + 1}`, players: pl }));
  };
  const cards = (opts.oneTeamPerCard ? groupPlayers(entries, ev, opts.perCard || 4).flatMap(oneTeam) : groupPlayers(entries, ev, opts.perCard || 4)).map(g => {
    const players = g.players.map(e => {
      const tee = teeBy.get(e.teeChoice) || teeBy.get(defaultTee) || null;
      const ph = playingHandicap(e, ev);
      return { entryId: e._id, name: nameOf(e), isGuest: !!e.isGuest, flight: e.flightNumber || null, tee: tee ? tee.title : (e.teeChoice || ''), teeColor: tee ? tee.color || '#fff' : '#fff',
        handicap: ph, strokes: holeStrokes(ph, si), skins: skinsOn ? (skinsAll || !!e.skins) : false };
    });
    const teeNames = [...new Set(players.map(p => p.tee).filter(Boolean))];
    const teeRows = teeNames.map(n => teeBy.get(n)).filter(Boolean).map(t => {
      const y = Array.isArray(t.holeYardages) && t.holeYardages.length === 18 ? t.holeYardages.map(Number) : null;
      return { title: t.title, color: t.color || '#fff', rating: t.rating, slope: t.slope, yards: y, out: sum(y, 0, 9), in: sum(y, 9, 18), total: y ? sum(y, 0, 18) : t.yards || null };
    });
    const flights = [...new Set(players.map(p => p.flight).filter(Boolean))];
    return { key: g.key, label: g.label, start: g.start, startHole: g.startHole || '', teeTime: g.teeTime || '', flights, players, tees: teeRows, _teamIds: g.players.map(e => e.teamId || '') };
  });
  // Kevin, Dec 17: the team number on every team card. Teams are numbered in card order (starting hole, then tee time);
  // a team event with no teams set yet numbers each card as one team.
  if ((Number(ev.teamSize) || 1) > 1) {
    const no = new Map(); let n = 0;
    for (const c of cards) for (const t of c._teamIds) if (t && !no.has(t)) no.set(t, ++n);
    cards.forEach((c, i) => {
      const nums = [...new Set(c._teamIds.filter(Boolean).map(t => no.get(t)))];
      c.team = nums.length ? (nums.length === 1 ? `Team ${nums[0]}` : `Teams ${nums.join(' & ')}`) : (no.size ? '' : `Team ${i + 1}`);
    });
  }
  cards.forEach(c => { delete c._teamIds; });
  if (!cards.length) notes.push('No players are entered in this event yet.');
  return { holes: { par, si, outPar: sum(par, 0, 9), inPar: sum(par, 9, 18), totalPar: par ? sum(par, 0, 18) : null }, cards, notes };
}

// ================= Scorecard photo reader (used by capture) =================
function __holes(arr) { return Array.from({ length: 18 }, (_, i) => { const x = (arr || [])[i]; return (x === '' || x === null || x === undefined || isNaN(Number(x)) || Number(x) <= 0) ? null : Math.round(Number(x)); }); }
async function _bbsAiKey() {
  for (const nm of ['anthropic_api_key', 'ANTHROPIC_API_KEY']) {
    try { const k = await __getSecret(nm); if (k) return k; } catch (e) {}
  }
  return null;
}
async function _readOneRow(k, base64, mime, player, others, P) {
  const prompt = [
    'This is a photo of golf scorecards. It may show ONE card, or SEVERAL separate cards side by side or overlapping (often one card per player, each with only that player\'s name). It may be rotated, angled or have glare.',
    'First find the card (or the row) that has this player\'s name on it, then read only that.',
    'Read ONLY the row for this player: "' + player.name + '" (the card may show a nickname, first name, initials or last name only).',
    others.length ? 'Other players in this photo: ' + others.join(', ') + '. Their cards and rows are not this player\'s - never read them, even if they are on a separate card next to his.' : 'This photo should have just this one player.',
    'Ignore handicap-stroke dots, net/match rows and course rows (yardage, par, handicap). Printed names are often Last, First.',
    'IMPORTANT: many cards have a Marker\'s Gross (or Marker) row under the player row, where the marker wrote THEIR OWN scores. Never read that row. Read only the row printed or written with this player\'s name.',
    'A 10 or higher may be two digits squeezed into one box.',
    P ? 'Hole pars 1-18: ' + JSON.stringify(P) + '. Use them only as a sanity check; report what is WRITTEN.' : '',
    'Read the 18 handwritten gross hole scores in hole order 1-18, plus the OUT, IN and TOTAL the player wrote if present.',
    'A circled number is a birdie and a boxed number a bogey: the number inside is the score. Distinguish 4/9, 5/6, 3/8, 7/1 carefully.',
    'Check holes 1-9 add to OUT and 10-18 add to IN. If not, look again before answering.',
    'Separately: if this player\'s name is written on the Marker / Marker\'s Gross line of a DIFFERENT card in the photo, read that marker row too as markerHoles (it is a backup copy of his scores). If not, markerHoles is null.',
    'Reply with JSON only: {"nameOnCard":"...","holes":[18 integers, null if unreadable],"out":n|null,"in":n|null,"total":n|null,"unsure":[hole numbers],"markerHoles":[18 integers]|null}'
  ].filter(Boolean).join('\n');
  const body = { model: 'claude-opus-5-5', max_tokens: 4000, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: /png/i.test(mime) ? 'image/png' : 'image/jpeg', data: base64 } }, { type: 'text', text: prompt }] }] };
  let res = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    res = await __fetch('https://api.anthropic.com/v1/messages', { method: 'post', headers: { 'content-type': 'application/json', 'x-api-key': k, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
    if (res.ok || (res.status < 500 && res.status !== 429)) break;
  }
  if (!res.ok) { let t = ''; try { t = (await res.text()).slice(0, 140); } catch (e) {} throw new Error('Card reader error ' + res.status + (t ? ': ' + t : '')); }
  const j = await res.json();
  const txt = ((j.content || []).find(c => c.type === 'text') || {}).text || '';
  const mm = txt.match(/\{[\s\S]*\}/);
  if (!mm) return null;
  try { return JSON.parse(mm[0]); } catch (e) { return null; }
}
export async function autoReadCard(base64, mime, players, pars) {
  const k = await _bbsAiKey();
  if (!k) return { error: 'Card reader is not connected (no AI key found).' };
  if (!players.length) return { error: 'Pick who is on the card first.' };
  const P = Array.isArray(pars) && pars.length === 18 ? pars : null;
  const settled = await Promise.allSettled(players.map(p => _readOneRow(k, base64, mime, p, players.filter(q => q !== p).map(q => q.name), P)));
  const read = [];
  let firstErr = null;
  players.forEach((p, i) => {
    const st = settled[i];
    if (st.status !== 'fulfilled') { firstErr = firstErr || String((st.reason && st.reason.message) || st.reason); return; }
    const hit = st.value;
    if (!hit || !Array.isArray(hit.holes)) return;
    const holes = __holes(hit.holes);
    const unsure = new Set((hit.unsure || []).map(Number).filter(n => n >= 1 && n <= 18));
    holes.forEach((h, ix) => { if (h == null || h > 12) unsure.add(ix + 1); else if (P && (h >= P[ix] + 4 || h === 1)) unsure.add(ix + 1); });
    const s = (a, b) => holes.slice(a, b).reduce((t, x) => t + (x || 0), 0);
    const notes = [];
    if (hit.out != null && Number(hit.out) !== s(0, 9)) { notes.push('Front 9 adds to ' + s(0, 9) + ' but the card says ' + hit.out); for (let x = 1; x <= 9; x++) unsure.add(x); }
    if (hit.in != null && Number(hit.in) !== s(9, 18)) { notes.push('Back 9 adds to ' + s(9, 18) + ' but the card says ' + hit.in); for (let x = 10; x <= 18; x++) unsure.add(x); }
    if (Array.isArray(hit.markerHoles)) {
      const mk = __holes(hit.markerHoles); const diff = [];
      mk.forEach((x, ix) => { if (x != null && holes[ix] != null && x !== holes[ix]) { diff.push(ix + 1); unsure.add(ix + 1); } });
      if (diff.length) notes.push('Marker card shows different scores on hole' + (diff.length > 1 ? 's ' : ' ') + diff.map(h => h + ' (' + mk[h - 1] + ')').join(', ') + ' - check both cards.');
      else if (mk.some(x => x != null)) notes.push('Matches the marker' + String.fromCharCode(39) + 's copy.');
    }
    read.push({ entryId: p.entryId, name: p.name, nameOnCard: hit.nameOnCard || '', holes, unsure: [...unsure].sort((a, b) => a - b), total: hit.total || null, notes });
  });
  if (!read.length) return { error: firstErr || 'Could not read the card. Retake it flat, close up, no glare - or type the scores.' };
  return { read, partial: read.length < players.length };
}


/** Test helper (editor Run button): read a saved ScorecardPhotos row. */
export async function testReadPhoto(photoId) {
  const p = await __wixData.get('ScorecardPhotos', photoId, { suppressAuth: true });
  const ents = (await Promise.all((p.players || []).map(id => __wixData.get('Entries', id, { suppressAuth: true }).catch(() => null)))).filter(Boolean);
  const ev = await __wixData.get('Events', p.eventId, { suppressAuth: true });
  const course = ev.courseId ? await __wixData.get('Courses', ev.courseId, { suppressAuth: true }).catch(() => null) : null;
  const url = await __media.getDownloadUrl(p.fileUrl, 30);
  const res = await __fetch(url, { method: 'get' });
  const buf = res.buffer ? await res.buffer() : Buffer.from(await res.arrayBuffer());
  const t0 = Date.now();
  const out = await autoReadCard(buf.toString('base64'), 'image/jpeg', ents.map(e => ({ entryId: e._id, name: e.playerName || e.guestName || '' })), course && course.holePars);
  return JSON.stringify({ seconds: (Date.now() - t0) / 1000, kb: Math.round(buf.length / 1024), out });
}


// ================= Handicap audit (bylaws: lower of Course Handicap and MGA Competition Handicap) =================
async function __all(q) { let r = await q.limit(1000).find({ suppressAuth: true }); let items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; }
/** Recompute every entry's tournament handicap for an event using event-format eligibility. apply=true writes fixes. */
export async function auditEventHandicaps(eventId, apply) {
  const ev = await __wixData.get('Events', eventId, { suppressAuth: true });
  const [entries, events, tees, hcs] = await Promise.all([
    __all(__wixData.query('Entries').eq('eventId', eventId).eq('status', 'entered')),
    __all(__wixData.query('Events')),
    __all(__wixData.query('Tees')).catch(() => []),
    __all(__wixData.query('Handicaps')),
  ]);
  const mems = await __all(__wixData.query('Members').eq('organizationId', ev.organizationId));
  const memTee = new Map(mems.map(x => [x._id, x.chosenTee]));
  const evFmt = new Map(events.map(e => [e._id, { format: e.format, date: e.startDate, ev: e }]));
  // Kevin, Dec 6 2026 (backend/birdieMania.js): Birdie Mania counts only from 2027, moved to the White tee (as the recalcs do).
  const __hBy = new Map(); for (const h of hcs) { if (!__hBy.has(h.memberId)) __hBy.set(h.memberId, []); __hBy.get(h.memberId).push(h); }
  const __bmIds = events.filter(__bmCounts).map(e => e._id);
  const __bmEntries = __bmIds.length ? await __all(__wixData.query('Entries').hasSome('eventId', __bmIds)) : [];
  const asOf = new Date(ev.startDate);
  const memberIds = [...new Set(entries.map(e => e.memberId).filter(Boolean))];
  let scores = [];
  for (let i = 0; i < memberIds.length; i += 100) scores = scores.concat(await __all(__wixData.query('Scores').hasSome('memberId', memberIds.slice(i, i + 100))));
  const byMember = new Map();
  const flagged = [];
  for (const s of scores) {
    const e = evFmt.get(s.eventId);
    if (!e || s.gross == null || s.eventId === eventId) continue;
    if (new Date(e.date) >= asOf) continue;
    const eligible = __elig(e.format);
    const suspicious = s.handicapUsed === 0 && s.net === s.gross;
    if (suspicious && eligible) flagged.push({ memberId: s.memberId, eventId: s.eventId, gross: s.gross });
    if (!byMember.has(s.memberId)) byMember.set(s.memberId, []);
    let __g = Number(s.gross);
    if (__isBM(e.ev) || __ownTee(e.ev)) {
      const v = __bmScore(e.ev, s, __g, { tees, handicapRows: __hBy.get(s.memberId) || [], entry: __bmEntries.find(x => x._id === s.entryId) || __bmEntries.find(x => x.eventId === s.eventId && x.memberId === s.memberId) || null, chosenTee: memTee.get(s.memberId) });
      if (v.skip) { byMember.get(s.memberId).push({ date: __roundDate(e.date, s.day), adjustedGross: __g, format: e.format, eligible: false, eventId: s.eventId, day: s.day }); continue; }
      __g = v.value;
    }
    byMember.get(s.memberId).push({ date: __roundDate(e.date, s.day), adjustedGross: __g, format: e.format, eligible: eligible && !suspicious, eventId: s.eventId, day: s.day });
  }
  const latestHc = new Map();
  for (const h of hcs) { const cur = latestHc.get(h.memberId); if (!cur || new Date(h.asOf || 0) > new Date(cur.asOf || 0)) latestHc.set(h.memberId, h); }
  const rows = [];
  const fixes = [];
  for (const en of entries) {
    if (!en.memberId) { rows.push({ name: en.playerName || en.guestName, note: 'guest - not audited', stored: en.tournamentHandicap }); continue; }
    const tee = tees.find(t => t.courseId === (ev.courseId || 'sterling') && t.title === (en.teeChoice || 'White')) || tees.find(t => t.courseId === (ev.courseId || 'sterling') && t.title === 'White') || null;
    const rounds = byMember.get(en.memberId) || [];
    const comp = __comp(rounds, { asOf, par: 72, months: 12 });
    const ch = tee && en.indexUsed != null ? __ch(Number(en.indexUsed), tee) : null;
    const adj = Number(en.handicapAdjustment || 0);
    const compBase = __baseTee(tees, memTee.get(en.memberId) || en.teeChoice, ev.courseId || 'sterling');
    const correct = __th(ch, comp.handicap, adj, tee, compBase);
    const used = (comp.used || comp.counted || []).map(r => r.adjustedGross);
    const row = { name: en.playerName, index: en.indexUsed, tee: en.teeChoice, courseHcp: ch, mgaHcp: comp.handicap, mgaScores: used, stored: en.tournamentHandicap, correct, source: en.handicapSource };
    rows.push(row);
    if (correct != null && correct !== en.tournamentHandicap) fixes.push({ en, correct, ch, comp, used });
  }
  if (apply) {
    for (const f of fixes) {
      f.en.tournamentHandicap = f.correct;
      f.en.courseHandicap = f.ch;
      f.en.competitionHandicapUsed = f.comp.handicap;
      f.en.handicapSource = 'bylaws audit ' + new Date().toISOString().slice(0, 10);
      await __wixData.update('Entries', f.en, { suppressAuth: true });
      const h = latestHc.get(f.en.memberId);
      if (h) { h.competitionHandicap = f.comp.handicap; h.competitionScoresUsed = f.used; h.competitionAsOf = new Date(); h.competitionRule = 'bylaws: individual stroke play only, last 5 in 12 months, best 2 (audited)'; await __wixData.update('Handicaps', h, { suppressAuth: true }); }
    }
  }
  return JSON.stringify({ tees: tees.length, entries: entries.length, wrong: fixes.length, applied: !!apply, flaggedScores: flagged, changes: rows.filter(r => r.correct != null && r.correct !== r.stored), unaudited: rows.filter(r => r.correct == null) });
}


/** Which players in the event have their own card (player row) in this photo. fieldNames: all entered players, in order. Returns 0-based indexes. */
export async function identifyCards(base64, mime, fieldNames) {
  const k = await _bbsAiKey();
  if (!k || !fieldNames || !fieldNames.length) return [];
  const prompt = [
    'This photo shows one or more golf scorecards (often one card per player, laid side by side). It may be rotated, angled or have glare.',
    'Here is every player in the tournament, numbered:',
    fieldNames.map((n, i) => (i + 1) + '. ' + n).join('\n'),
    'List every player from this list whose own score row is on a card in the photo (the card may show a nickname, first name, initials or last name only; printed names are often Last, First).',
    'Do NOT list a name that appears only on a Marker / Marker\'s Gross line.',
    'Reply with JSON only: {"rows":[numbers from the list]}'
  ].join('\n');
  const body = { model: 'claude-opus-5-5', max_tokens: 1200, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: /png/i.test(mime || '') ? 'image/png' : 'image/jpeg', data: base64 } }, { type: 'text', text: prompt }] }] };
  let res = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    res = await __fetch('https://api.anthropic.com/v1/messages', { method: 'post', headers: { 'content-type': 'application/json', 'x-api-key': k, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
    if (res.ok || (res.status < 500 && res.status !== 429)) break;
  }
  if (!res.ok) return [];
  const j = await res.json();
  const txt = ((j.content || []).find(c => c.type === 'text') || {}).text || '';
  const mm = txt.match(/\{[\s\S]*\}/);
  let out = null; try { out = mm ? JSON.parse(mm[0]) : null; } catch (e) { out = null; }
  const rows = out && Array.isArray(out.rows) ? out.rows.map(Number).filter(n => n >= 1 && n <= fieldNames.length) : [];
  return [...new Set(rows.map(n => n - 1))].slice(0, 60);
}
