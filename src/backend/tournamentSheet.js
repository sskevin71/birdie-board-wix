// Birdie Board Solutions — the tournament sheet (pure functions, no Wix imports, so Node can test them).
// Every line of a club's tournament sheet is a setting on the event (ev + ev.details); buildSheet() writes the sheet
// from those settings, and parseSheetText() reads a sheet a client sends (pasted text) back into settings.

const money = n => `$${Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const ordinal = n => `${n}${(n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`;
const placesText = n => (n <= 1 ? '1st' : n === 2 ? '1st and 2nd' : `1st through ${ordinal(n)}`);
const lc = s => String(s || '').toLowerCase();

/** Local rules the admin can tick. value: true/false, or text for rules that take a detail. */
export const LOCAL_RULES = [
  { key: 'clubLimit', label: '14-club limit', text: () => 'The 14-club limit rule is in effect.' },
  { key: 'embeddedBall', label: 'Embedded ball', detail: 'Where', def: 'through the green', text: v => `Embedded ball rule is in effect ${v}.` },
  { key: 'oneBall', label: 'One ball rule', choices: ['in effect', 'NOT in effect'], def: 'NOT in effect', text: v => `The one ball rule is ${v}.` },
  { key: 'lateralHazards', label: 'All hazards lateral', text: () => 'All hazards will be played as Lateral Hazards marked with Red Stakes or Lines.' },
  { key: 'outOfBounds', label: 'Out of bounds', detail: 'Defined by', def: "White Stakes, Homeowner's Fence Lines or inside edge of road curbs", text: v => `Out of Bounds is defined by ${v}.` },
  { key: 'twoBalls', label: 'Play two balls when in doubt', text: () => 'When in doubt to a rules procedure, play two balls and get a ruling upon completion of play from the rules committee.' },
  { key: 'paceOfPlay', label: 'Pace of play', detail: 'Guidelines', def: 'MGA Pace of Play Guidelines', text: v => `Players are expected to play within the time allowed under the ${v}.` },
  { key: 'liftCleanPlace', label: 'Lift, clean & place', detail: 'Where', def: 'in closely mown areas through the green', text: v => `Lift, clean and place is in effect ${v}.` },
  { key: 'strokeAndDistanceAlt', label: 'Stroke-and-distance alternative (E-5)', text: () => 'Model Local Rule E-5 (alternative to stroke and distance for a lost ball or ball out of bounds) is in effect.' },
  { key: 'distanceDevices', label: 'Distance-measuring devices', text: () => 'Distance-measuring devices are permitted.' },
  { key: 'holeOut', label: 'Hole out every putt', text: () => 'All putts must be holed out.' },
  { key: 'cartPathOnly', label: 'Cart path only', detail: 'Where', def: 'on all holes', text: v => `Carts are cart path only ${v}.` },
  { key: 'maxScore', label: 'Pick up at net double bogey', text: () => 'Players may pick up at net double bogey; that score is recorded for the hole.' },
];

export const DEFAULT_DETAILS = {
  formatNotes: [],
  flighted: true, grossPrizes: true, netPrizes: true, moneyPlaces: 2, poyPlaces: 4, tieRule: 'playoff',
  teeBase: 'White', teeOptions: [{ tee: 'Gold', age: 65 }, { tee: 'Red', age: 80 }],
  governingBody: 'U.S.G.A.', localRules: {}, customRules: [], rulesCommittee: '', closing: 'Good Luck, Play Well & Have Fun',
};

const OWN_BALL = /modified\s*(pinehurst|chapman)|best\s*-?\s*ball|better\s*ball|four\s*-?\s*ball|low\s*ball|shamble|member\s*-?\s*member/i;
const numbers = v => (Array.isArray(v) ? v : []).map(Number).filter(x => x > 0), usd = n => money(n).replace(/\.00$/, '');
/** The money and points typed on the event, in words for the sheet (Kevin, Dec 31 2026: the sheet, the charge and the pot are one number). */
export function gameLines(ev, d) {
  const skins = [], side = [], cup = [], own = Number(d.skinsBuyIn) > 0 ? Number(d.skinsBuyIn) : Number(d.skinsPerDay) > 0 ? Number(d.skinsPerDay) : 0;
  const m = String(ev.format || '').match(/\((\d)\s*days?\)/i), dayN = x => { const t = x ? new Date(x) : null; return t && !isNaN(t.getTime()) ? Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) / 864e5 : NaN; };
  const span = dayN(ev.endDate) - dayN(ev.startDate), days = Math.max(1, Math.min(4, Number(d.days) > 0 ? Math.round(Number(d.days)) : m ? Number(m[1]) : span > 0 ? span + 1 : 1)); // same count as scoringDays in backend/results.js
  if (['gross', 'net', 'both'].includes(d.skins)) {
    const split = d.skins === 'both' && d.skinsGrossPct != null && d.skinsGrossPct !== '', perDay = own * (d.skins === 'both' && !split ? 2 : 1);
    skins.push(`${{ gross: 'Gross skins', net: 'Net skins', both: 'Gross and net skins' }[d.skins]}${perDay ? `: ${usd(perDay)} a player${days > 1 ? ` a day, ${usd(perDay * days)} for ${days === 2 ? 'both' : 'all ' + days} days` : ''}` : ''}${d.skinsEntry === 'all' ? ', everyone in the field' : ', optional'}.`);
    if (split) skins.push(`${Number(d.skinsGrossPct)}% of the skins money goes to gross and ${100 - Number(d.skinsGrossPct)}% to net.`);
    if (d.skinsCarryover) skins.push('A tied hole carries over to the next.');
  }
  if (d.h1Fee != null && d.h1Fee !== '' && ev.h1Eligible !== false && Number(d.h1Fee) > 0) side.push(`Hole-in-One Club: ${usd(d.h1Fee)}.`);
  const holes = numbers(d.ctpHoles); if (holes.length) side.push(`Closest to the pin on hole${holes.length > 1 ? 's' : ''} ${holes.length > 1 ? holes.slice(0, -1).join(', ') + ' and ' + holes[holes.length - 1] : holes[0]}${Number(d.ctpAmount) > 0 ? `: ${usd(d.ctpAmount)}${holes.length > 1 ? ' each' : ''}` : ''}.`);
  const hr = numbers(d.hrPrizes); if (hr.length) side.push(`Horse race prizes: ${hr.map((x, i) => `${ordinal(i + 1)} ${usd(x)}`).join(', ')}.`);
  const r = d.ryder; if (r && typeof r === 'object') {
    const n = v => (v === null || v === undefined || v === '' ? null : Number(v));
    if (ev.countsForPOY !== false && n(r.winPoints) != null && n(r.losePoints) != null) cup.push(`Player of the Year points: ${n(r.winPoints)} to each player on the winning team, ${n(r.losePoints)} to each player on the other team.`);
    if (r.payout === 'split') cup.push('The winning team splits the entry money evenly.'); else if (r.payout !== 'none' && n(r.winPay) > 0) cup.push(`Each player on the winning team gets ${usd(r.winPay)}.`);
    if (n(r.matchWin) > 0 && !(n(r.matchWin) === 1 && (n(r.matchHalf) == null || n(r.matchHalf) === 0.5))) cup.push(`A match won is worth ${n(r.matchWin)}${n(r.matchHalf) != null ? ` and a match halved ${n(r.matchHalf)}` : ''}.`);
  }
  return { skins, side, cup };
}
/** Format + prize lines generated from the competition settings. */
export function competitionLines(ev, d) {
  const lines = [];
  const kinds = [d.grossPrizes && 'Gross', d.netPrizes && 'Net'].filter(Boolean).join(' and ');
  if (kinds && !d.ryder) lines.push(d.flighted ? `Players will compete within their assigned flight for ${kinds} prizes.` : `Players will compete for ${kinds} prizes.`);
  if (kinds && d.moneyPlaces && !d.ryder) lines.push(`Prize money for ${placesText(d.moneyPlaces)} ${kinds} will be awarded${d.flighted ? ' in each flight' : ''}.`);
  const pl = purseLine(d, ev); if (pl) lines.push(pl); // Kevin, Dec 5 2026: an amount per flight, 65/35
  const pts = numbers(d.points); // the points typed on the event; the points for playing are added in the background and never printed (Kevin, Dec 30 2026)
  if (ev.countsForPOY && d.poyPlaces && !d.ryder) lines.push(`Player of the Year Points will be awarded for ${placesText(d.poyPlaces)} place${d.flighted ? ' in each flight' : ''}${pts.length ? ': ' + pts.slice(0, d.poyPlaces).join(', ') : ''}.`);
  if (d.tieRule === 'split') lines.push('Ties for a prize place will split the prize money and points.');
  else if (d.tieRule === 'playoff') lines.push('Ties will be broken by scorecard playoff.');
  if (d.maxHandicap != null && d.maxHandicap !== '') lines.push(`Maximum handicap: ${d.maxHandicap}.`);
  // Team events (Kevin, Dec 7 2026): the team handicap method names itself (own copy of teamHcpWords in backend/teamHandicap.js; this file has no imports).
  const team = Number(ev.teamSize) >= 2 || String(ev.unit || '').toLowerCase() === 'team';
  const thm = d.teamHcpMethod != null ? d.teamHcpMethod : ev.teamHcpMethod; // My Event Center events keep it on the row
  if (team && thm === 'usga') lines.push('Team handicap: USGA scramble split by player (4 players 25/20/15/10%, 3 players 30/20/10%, 2 players 35/15%, lowest handicap first).');
  else if (team && !(Number(ev.handicapAllowance) > 0) && OWN_BALL.test(String(ev.format || ''))) lines.push('Each player uses his own MGA Competition Handicap. On each hole the lowest gross score and the lowest net score count for the team; both can be the same player\'s.'); // own copy of ownHandicaps / OWN_HCP_WORDS in backend/teamHandicap.js
  else if (team) lines.push(`Team handicap: ${ev.handicapAllowance && Number(ev.handicapAllowance) > 0 ? Number(ev.handicapAllowance) : 100}% of the team's total handicap.`);
  else if (ev.handicapAllowance && Number(ev.handicapAllowance) !== 100) lines.push(`Handicap allowance: ${ev.handicapAllowance}%.`);
  return lines;
}

/** Tee lines: by age (base tee, then older players may elect forward tees), one tee for everyone, or composite. */
export function teeLines(ev, d) {
  if (ev.teeRule === 'fixed') return [`All players will play from the ${d.teeBase || 'White'} Tees.`];
  if (ev.teeRule === 'composite') return ['All play will be from the MGA Tee Markers (composite tees).'];
  const opts = (d.teeOptions || []).filter(o => o.tee && o.age).sort((a, b) => a.age - b.age);
  if (!opts.length) return [`All players will play from the ${d.teeBase || 'White'} Tees.`];
  return [`Players age ${opts[0].age - 1} and under will play from the ${d.teeBase || 'White'} Tees.`,
    ...opts.map(o => `Players age ${o.age} and older may elect to play from the ${o.tee} Tees.`),
    // Sterling MGA bylaws, page 9 (Kevin, Dec 30 2026: tees stay with the bylaws). Same events as teeHoldEvent in backend/teeRule.js; this file has no imports.
    ...(ev.organizationId === 'sterling-mga' && ev.countsForPOY !== false && !/red.*white.*blue/i.test(ev.title || '') ? ['A player who moves up to a forward tee stays on it for the rest of the year.'] : [])];
}

export function ruleLines(d) {
  const lr = d.localRules || {};
  const out = [];
  for (const r of LOCAL_RULES) {
    const v = lr[r.key];
    if (v === undefined || v === false || v === null || v === '') continue;
    out.push(r.text(v === true ? (r.def || '') : v));
  }
  return out.concat((d.customRules || []).filter(Boolean));
}

/**
 * Dec 1 list B116 (Kevin approved Dec 8 2026): a short plain-English 'how it's played' line for the event's format,
 * worded from the USGA Rules of Golf (Rules 3, 21, 22, 23) and the site's own format catalog. '' for a format not listed
 * (match play, horse race, a format typed in other words): the sheet then prints nothing of its own.
 */
export const FORMAT_HOWTO = [
  { key: 'modified-pinehurst', test: /modified\s+(pinehurst|chapman)/i, text: 'Both players tee off, then each plays his partner\'s tee shot and keeps playing that ball until it is holed. The team scores the better of the two balls on each hole.' },
  { key: 'pinehurst', test: /pinehurst|chapman/i, text: 'Both players tee off, then each plays his partner\'s tee shot. The team picks the better of those two balls, and the partners take turns hitting it until it is holed.' },
  { key: 'shamble', test: /shamble/i, text: 'Every player tees off and the team picks the best drive. From there each player plays his own ball into the hole; the event\'s rules say which scores count for the team.' },
  { key: 'scramble', test: /scramble/i, text: 'Every player tees off and the team picks the best shot; every player plays the next shot from that spot, again and again until the ball is holed. The team records one score a hole.' },
  { key: 'alternate-shot', test: /alternate[\s-]*shot|foursomes/i, text: 'Partners play one ball and take turns hitting it: one tees off on the odd-numbered holes, the other on the even-numbered holes, and they alternate shots until the ball is holed.' },
  { key: 'best-ball', test: /best[\s-]*ball|better[\s-]*ball|four[\s-]*ball/i, text: 'Each player plays his own ball the whole hole. The team\'s score on a hole is the lowest score of its players (for net, after each player\'s handicap strokes).' },
  { key: 'stableford', test: /stableford/i, text: 'Points are scored on each hole for the score against par: double bogey or worse 0, bogey 1, par 2, birdie 3, eagle 4, albatross 5. The most points wins.' },
  { key: 'stroke-play', test: /stroke[\s-]*play|medal|individual/i, text: 'Each player plays his own ball on every hole and counts every stroke. The lowest total for the round wins.' },
];
export function formatHowTo(format) {
  const f = String(format || '');
  if (!f.trim() || /match[\s-]*play|horse[\s-]*race|ryder/i.test(f)) return '';
  const hit = FORMAT_HOWTO.find(x => x.test.test(f));
  return hit ? hit.text : '';
}

/** Time line, e.g. "9:00 AM Shotgun Start" or "Tee times from 8:00 AM". */
/** "0900" or "13:30" as "9:00 AM" / "1:30 PM" (Kevin, Dec 13 2026: emails said "0900 shotgun"). Other text is kept. */
export function clockText(t) {
  const m = String(t == null ? '' : t).trim().match(/^(\d{1,2}):?(\d{2})$/);
  if (!m) return String(t == null ? '' : t).trim();
  const h = Number(m[1]), mm = m[2];
  if (h > 23 || Number(mm) > 59) return String(t).trim();
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}
export function timeLine(ev) {
  if (!ev.startTime) return '';
  return lc(ev.startType) === 'shotgun' ? `${clockText(ev.startTime)} Shotgun Start` : `Tee times from ${clockText(ev.startTime)}`;
}

/**
 * The tournament sheet as sections (rendered as a two-column sheet on the Board and Members pages).
 * @returns {{title:string, rows:{label:string, lines:string[]}[], rulesHeading:string, rules:string[], committee:string, closing:string}}
 */
export function buildSheet(ev, course) {
  const d = { ...DEFAULT_DETAILS, ...(ev.details || {}) };
  const rows = [], g = gameLines(ev, d), said = (d.formatNotes || []).join(' ');
  const add = (label, lines) => { lines = [].concat(lines).filter(Boolean); if (lines.length) rows.push({ label, lines }); };
  add('Course', ev.courseName || (course && course.title) || '');
  add('Entry Fee', ev.entryFee != null && ev.entryFee !== '' ? money(ev.entryFee) + (d.feeNote ? ` (${d.feeNote})` : '') : '');
  if (ev.fieldLimit) add('Field Size', (ev.teamSize || 1) > 1 ? `${ev.fieldLimit} teams (${ev.fieldLimit * ev.teamSize} players)` : `${ev.fieldLimit} players`);
  add('Time', timeLine(ev));
  add('Check-In', d.checkIn);
  add('Range', d.rangeOpens ? `Range opens at ${d.rangeOpens}` : '');
  add('Format', [ev.format ? `The format is ${ev.format}` : '', drivesText(ev.minDrives), ...(d.formatNotes || []), ...g.cup.filter(l => !said.includes(l.replace(/\.$/, ''))), ...competitionLines(ev, d)]);
  add("How It's Played", formatHowTo(ev.format)); // B116 (Kevin, Dec 8 2026)
  add('Tees', teeLines(ev, d));
  add('Carts', d.carts);
  add('Skins', g.skins);
  add('Side Games', [d.sideGames, ...g.side]);
  add('Food & Awards', d.foodAndAwards);
  add('Dress Code', d.dressCode);
  add('Rain Date', d.rainDate);
  add('Sign Up', ev.deadline ? `Sign up closes ${new Date(ev.deadline).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' })}` : '');
  add('Questions', d.contact);
  const rules = ruleLines(d);
  return {
    title: ev.title || '',
    rows,
    rulesHeading: rules.length ? `${(d.governingBody || 'U.S.G.A.').toUpperCase()} RULES WILL GOVERN PLAY EXCEPT WHERE MODIFIED BY LOCAL RULES:` : '',
    rules, committee: d.rulesCommittee ? `Rules Committee: ${d.rulesCommittee}` : '', closing: d.closing || '',
  };
}

/** Plain-text version of the sheet (email, CSV export, copy/paste). */
export function sheetText(ev, course) {
  const s = buildSheet(ev, course);
  return [s.title, '', ...s.rows.flatMap(r => [`${r.label}:`, ...r.lines.map(l => `  ${l}`), '']),
    s.rulesHeading, ...s.rules.map(l => `  ${l}`), '', s.committee, '', s.closing].join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/* ------------------------------------------------------------------------------------------------------------- */
/**
 * Read a tournament sheet a client sends (pasted text, any layout like "Course:  Sterling Course") into event
 * settings. Returns {event, details, unmatched} — unmatched lines are kept as custom rules or format notes so
 * nothing the client wrote is lost; the admin reviews before saving.
 */
export function parseSheetText(text, courses = []) {
  const raw = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/[\t ]+/g, ' ').replace(/\s{2,}/g, ' ').trim());
  const LABELS = ['course', 'entry fee', 'field size', 'time', 'format', 'tees', 'check-in', 'check in', 'range', 'carts', 'side games', 'skins', 'food & awards', 'dress code', 'rain date', 'questions', 'contact'];
  const blocks = {}; let cur = null; const rulesLines = []; let inRules = false;
  const ev = {}; const d = { localRules: {}, customRules: [], formatNotes: [] };
  for (const line of raw) {
    if (!line) continue;
    const m = line.match(/^([A-Za-z &-]+):\s*(.*)$/);
    const label = m && lc(m[1]).trim();
    if (/rules will govern play/i.test(line)) { inRules = true; cur = null; const g = line.match(/^([A-Z.\s]+?)\s+RULES/i); if (g) d.governingBody = g[1].trim(); continue; }
    if (m && LABELS.includes(label)) { cur = label; inRules = false; blocks[cur] = []; if (m[2]) blocks[cur].push(m[2]); continue; }
    if (/^rules committee:/i.test(line)) { d.rulesCommittee = line.replace(/^rules committee:\s*/i, '').trim(); inRules = false; cur = null; continue; }
    if (/good luck|play well|have fun/i.test(line)) { d.closing = line; continue; }
    if (inRules) rulesLines.push(line); else if (cur) blocks[cur].push(line);
  }
  const first = k => (blocks[k] || [])[0] || '';
  // Course
  if (blocks.course) {
    const name = first('course').replace(/\s*course$/i, '').trim();
    const c = courses.find(x => lc(x.title) === lc(name) || lc(x._id) === lc(name)) || courses.find(x => lc(name).includes(lc(x.title)));
    ev.courseName = c ? c.title : name; if (c) ev.courseId = c._id;
  }
  if (blocks['entry fee']) { const n = first('entry fee').match(/[\d,.]+/); if (n) ev.entryFee = Number(n[0].replace(/,/g, '')); }
  if (blocks['field size']) {
    const t = blocks['field size'].join(' ');
    const teams = t.match(/(\d+)\s*teams?/i), players = t.match(/(\d+)\s*players?/i);
    if (teams) ev.fieldLimit = Number(teams[1]); else if (players) ev.fieldLimit = Number(players[1]);
  }
  if (blocks.time) {
    const t = blocks.time.join(' ');
    const tm = t.match(/\d{1,2}:\d{2}\s*[AP]\.?M\.?/i); if (tm) ev.startTime = tm[0].toUpperCase().replace(/\./g, '');
    ev.startType = /shotgun/i.test(t) ? 'shotgun' : 'tee times';
  }
  if (blocks.format) {
    for (const l of blocks.format) {
      const f = l.match(/^the format is\s+(.+?)\.?$/i);
      if (f) { ev.format = f[1]; continue; }
      if (/compete within (their|his|the) assigned flight/i.test(l)) { d.flighted = true; d.grossPrizes = /gross/i.test(l); d.netPrizes = /net/i.test(l); continue; }
      if (/compete for/i.test(l) && /prize/i.test(l)) { d.flighted = false; d.grossPrizes = /gross/i.test(l); d.netPrizes = /net/i.test(l); continue; }
      const pm = l.match(/prize money for (.+?) (gross|net)/i);
      if (pm) { d.moneyPlaces = placesCount(pm[1]); continue; }
      const poy = l.match(/player of the year points.*?for (.+?) place/i);
      if (poy) { d.poyPlaces = placesCount(poy[1]); ev.countsForPOY = true; continue; }
      if (/scorecard playoff/i.test(l)) { d.tieRule = 'playoff'; continue; }
      if (/ties?.*split/i.test(l)) { d.tieRule = 'split'; continue; }
      d.formatNotes.push(l);
    }
    if (/team|scramble|shamble|best ball|alternate shot|pinehurst/i.test(ev.format || '')) {
      const n = (ev.format || '').match(/(\d)[ -]?(person|man|player)/i); if (n) ev.teamSize = Number(n[1]);
    } else if (ev.format) ev.teamSize = 1;
  }
  if (blocks.tees) {
    const opts = [];
    for (const l of blocks.tees) {
      const under = l.match(/age (\d+) and under will play from the (\w+) tees/i);
      if (under) { d.teeBase = cap(under[2]); continue; }
      const over = l.match(/age (\d+) and older may (?:elect to )?play from the (\w+) tees/i);
      if (over) { opts.push({ tee: cap(over[2]), age: Number(over[1]) }); continue; }
      const all = l.match(/all players will play from the (\w+) tees/i);
      if (all) { d.teeBase = cap(all[1]); ev.teeRule = 'fixed'; }
    }
    if (opts.length) { d.teeOptions = opts; ev.teeRule = 'by age'; }
  }
  const unmatched = [];
  for (const l of rulesLines) {
    const hit = matchRule(l);
    if (hit) d.localRules[hit.key] = hit.value; else { d.customRules.push(l); unmatched.push(l); }
  }
  for (const [k, key] of [['check-in', 'checkIn'], ['check in', 'checkIn'], ['carts', 'carts'], ['side games', 'sideGames'], ['food & awards', 'foodAndAwards'], ['dress code', 'dressCode'], ['rain date', 'rainDate'], ['questions', 'contact'], ['contact', 'contact']]) if (blocks[k]) d[key] = blocks[k].join(' ');
  if (blocks.skins) { // "Gross skins: $40 a player" typed on a sheet is the event's skins price
    const t = blocks.skins.join(' '), p = t.match(/\$\s*(\d+(?:\.\d{1,2})?)/), g = /gross/i.test(t), n = /\bnet\b/i.test(t);
    if (/no skins/i.test(t)) d.skins = 'none'; else { d.skins = g && n ? 'both' : n ? 'net' : 'gross'; if (p) d.skinsBuyIn = Number(p[1]); if (/every(one| player)|whole field/i.test(t)) d.skinsEntry = 'all'; }
  }
  if (blocks.range) d.rangeOpens = (first('range').match(/\d{1,2}:\d{2}\s*[AP]M/i) || [first('range')])[0];
  return { event: ev, details: d, unmatched };
}

const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
function placesCount(s) {
  const nums = (String(s).match(/\d+/g) || []).map(Number);
  return nums.length ? Math.max(...nums) : 1;
}
function matchRule(l) {
  const t = lc(l);
  if (/14[- ]club/.test(t)) return { key: 'clubLimit', value: true };
  if (/embedded ball/.test(t)) { const w = l.match(/in effect\s+(.+?)\.?$/i); return { key: 'embeddedBall', value: w ? w[1] : true }; }
  if (/one ball rule/.test(t)) return { key: 'oneBall', value: /not in effect/.test(t) ? 'NOT in effect' : 'in effect' };
  if (/hazards.*lateral/.test(t)) return { key: 'lateralHazards', value: true };
  if (/out of bounds is defined by/.test(t)) return { key: 'outOfBounds', value: l.replace(/^.*defined by\s*/i, '').replace(/\.$/, '') };
  if (/play two balls/.test(t)) return { key: 'twoBalls', value: true };
  if (/pace of play/.test(t)) { const g = l.match(/under the\s+(.+?)\.?$/i); return { key: 'paceOfPlay', value: g ? g[1] : true }; }
  if (/lift,? clean,? (and|&) place/.test(t)) { const w = l.match(/in effect\s+(.+?)\.?$/i); return { key: 'liftCleanPlace', value: w ? w[1] : true }; }
  if (/e-5|alternative to stroke and distance/.test(t)) return { key: 'strokeAndDistanceAlt', value: true };
  if (/distance[- ]measuring/.test(t)) return { key: 'distanceDevices', value: true };
  if (/holed out|hole out/.test(t)) return { key: 'holeOut', value: true };
  if (/cart path only/.test(t)) { const w = l.match(/cart path only\s+(.+?)\.?$/i); return { key: 'cartPathOnly', value: w ? w[1] : true }; }
  return null;
}

/* ------------------------------------------------------------------------------------------------------------- */
const longDay = d => new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
const longWhen = d => `${longDay(d)} at ${new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' })}`;

/**
 * The sign-up reminder email for an event (modeled on the Sterling MGA's own reminder).
 * opts: {orgTitle, siteUrl, kind: 'reminder'|'announce'|'last-call', newsLink: {title, url}, questionsEmail, supportEmail}
 * @returns {{subject:string, text:string}}
 */
export function reminderEmail(ev, opts = {}) {
  // Kevin, Dec 13 2026: every draft names its own group, event and link; MGA wording only for an MGA.
  const mga = opts.isMGA !== false;
  const org = opts.orgTitle || (mga ? 'Sterling Country Club MGA' : 'Birdie Board Solutions');
  const short = opts.orgShort || (mga ? 'MGA' : org);
  const kind = opts.kind || 'reminder';
  const title = ev.title || 'our next event';
  const when = ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' }) : '';
  const dayName = ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/Chicago' }) : '';
  const subject = kind === 'announce' ? `Sign Up Now Open: ${title} — ${when}`
    : kind === 'last-call' ? `Last Call: ${title} Sign Up Closes ${ev.deadline ? longWhen(ev.deadline) : 'Soon'}`
    : `Still Time to Sign Up for ${dayName}’s ${title}!`;
  const who = mga ? [opts.clubName, short].filter(Boolean).join(' ') + ' ' : '';
  const lines = [opts.greeting || (mga ? `Dear ${short} Members,` : 'Hi everyone,'), ''];
  if (kind === 'announce') lines.push(`Sign up is now open for the ${who}${title} on ${when}.${opts.tagline ? ' ' + opts.tagline : ''}`);
  else if (kind === 'last-call') lines.push(`Last call for the ${who}${title} this ${when}. Sign up closes ${ev.deadline ? `today at ${new Date(ev.deadline).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' })}` : 'soon'}.${opts.tagline ? ' ' + opts.tagline : ''}`);
  else lines.push(`There's still time to get in on the ${who}${title} this ${when}. If you've been meaning to sign up, now's the time.${opts.tagline ? ' ' + opts.tagline : ''}`);
  lines.push('');
  const facts = [];
  if (ev.startTime) facts.push(timeLine(ev));
  if (ev.format) facts.push(ev.format);
  if (ev.entryFee != null && ev.entryFee !== '') facts.push(`${money(ev.entryFee)} entry fee`);
  if (facts.length && kind === 'announce') lines.push(facts.join(' · '), '');
  // An event with online sign-up off (the Jan 9 2027 Pinehurst) must not tell members to sign up on the page.
  const offline = ev.onlineSignup === false;
  const how = offline ? (opts.signupHow || ev.signupNote || 'Sign up the way the board announced for this event; it is not on the ' + (mga ? short + ' page' : 'event page') + '.') : '';
  if (ev.deadline) lines.push(offline ? `Sign up closes ${longWhen(ev.deadline)}. ${how}`
    : mga ? `Sign up closes ${longWhen(ev.deadline)}. All players must sign up on the ${short} page. Email, text and verbal sign-up requests cannot be accepted.`
    : `Sign up closes ${longWhen(ev.deadline)}. Sign up on the event page.`, '');
  else if (offline) lines.push(how, '');
  if (mga) {
    lines.push(`Your ${short} Competition Handicap is the lower of your Course Handicap (from your GHIN Handicap Index and the tee you pick) and your ${short} Tournament Handicap. Both are under My Handicap on the ${short} page.`, '');
    if (opts.teeNote !== false) lines.push('When you sign up, pick the tee you will play — your Course Handicap is figured from that tee.', '');
  }
  lines.push(`See you ${dayName || 'there'}!`, '');
  if (opts.newsLink && opts.newsLink.url) lines.push(`${opts.newsLink.title || 'Click here'}: ${opts.newsLink.url}`, '');
  lines.push(opts.signOff || org, '', '**************************************************', 'Please do not reply to this email. Replies are not read.', '',
    offline ? `Your ${mga ? short + ' page' : 'event page'}${opts.siteUrl ? `: ${opts.siteUrl}` : ''}${opts.loginLine ? ' ' + opts.loginLine : ''}`
      : `To sign up${mga ? ', go to the ' + short + ' page' : ''}${opts.siteUrl ? `: ${opts.siteUrl}` : '.'}${opts.loginLine ? ' ' + opts.loginLine : ''}`, '');
  if (opts.questionsLine) lines.push(opts.questionsLine);
  else if (opts.questionsEmail) lines.push(`Questions? Email ${opts.questionsEmail}.`);
  if (opts.supportLine) lines.push(opts.supportLine);
  else if (opts.supportEmail && opts.supportEmail !== opts.questionsEmail) lines.push(`Trouble with the website? Email ${opts.supportEmail}.`);
  lines.push('**************************************************');
  return { subject, text: lines.join('\n') };
}

/** Minimum drives per player (Kevin, Dec 5 2026). Same words as drivesText in backend/drives.js (kept here so this file has no imports). */
function drivesText(m) {
  if (!m || !(Number(m.count) >= 1)) return '';
  const n = Number(m.count);
  return `Minimum ${n} drive${n === 1 ? '' : 's'} per player ${Number(m.per) === 9 ? 'on each 9 holes (front and back)' : 'over 18 holes'}`;
}

/** Kevin, Dec 5 2026: the prize money line (results.js prizeFromPot pays it): players x entry fee per flight, half gross and
 *  half net, each split 65/35 or the event's own split ('' when the event has no entry fee). */
export function purseLine(details, ev) {
  const d = details || {}, fee = Number(ev && ev.entryFee);
  if (!(fee > 0)) return '';
  const split = Array.isArray(d.payoutSplit) && d.payoutSplit.length ? d.payoutSplit.map(Number) : [65, 35];
  const names = ['1st', '2nd', '3rd', '4th'], parts = split.map((p, i) => `${p}% to ${names[i] || (i + 1) + 'th'}`);
  const pay = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0];
  const g = d.grossPrizes !== false, n = d.netPrizes !== false;
  const sides = g && n ? 'half to gross and half to net, each' : g ? 'all to gross,' : n ? 'all to net,' : '';
  if (!sides) return '';
  return `Prize money in each flight is the entry fees of that flight (players x $${fee}), ${sides} paid ${pay}.`;
}
