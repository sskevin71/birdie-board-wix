// Birdie Board Solutions — add a field from a list (pure functions, no Wix imports, so Node can test them).
// For events run without online sign up: the board pastes a list (email, spreadsheet, pro-shop printout) or uploads a
// CSV/Excel file. Each row becomes a player with a handicap; rows are matched to the roster by GHIN number, then name.

const HEADERS = {
  name: ['name', 'player', 'golfer', 'player name', 'full name'],
  last: ['last', 'last name', 'lastname', 'surname'],
  first: ['first', 'first name', 'firstname'],
  ghin: ['ghin', 'ghin #', 'ghin number', 'ghin no', 'ghin no.', 'ghin id', 'member #', 'usga #'],
  hcp: ['hcp', 'hc', 'handicap', 'tourn hcp', 'tournament handicap', 'tournament hcp', 'course handicap', 'playing handicap', 'ph', 'ch', 'tourn. hcp', 'mga hc', 'plays to', 'mga competition hcp', 'mga competition handicap', 'mga competition', 'mga competition hcp (white)'],
  index: ['index', 'hi', 'handicap index', 'ghin index', 'h.i.', 'world handicap index', 'whi', 'usga index', 'hcp index', 'handicap index (whi)'],
  tee: ['tee', 'tees', 'tee box'],
  team: ['team', 'group', 'pair', 'team #', 'partner group'],
  flight: ['flight', 'flt'],
  paid: ['paid', 'fee', 'fee charged', 'charged'],
};
const lc = s => String(s == null ? '' : s).trim().toLowerCase();
const norm = s => lc(s).replace(/[^a-z]/g, '');

/** "+2" (plus handicap) → -2; "12.4" → 12.4; '' → null. */
export function num(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return null;
  if (/^\+\d+(\.\d+)?$/.test(s)) return -Number(s.slice(1));
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

function splitLine(line) {
  if (line.includes('\t')) return line.split('\t').map(c => c.trim());
  if (line.includes(',') && (line.match(/,/g) || []).length >= 2) return csvCells(line);
  if (/\s{2,}|\s\|\s/.test(line)) return line.split(/\s{2,}|\s\|\s/).map(c => c.trim());
  if (line.includes(',')) return csvCells(line);
  return [line.trim()];
}
function csvCells(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (c === ',' && !q) { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}

function headerMap(cells) {
  const map = {}; let hits = 0;
  cells.forEach((c, i) => {
    const k = lc(c).replace(/[:]/g, '');
    for (const [field, names] of Object.entries(HEADERS)) if (names.includes(k) && map[field] === undefined) { map[field] = i; hits++; }
  });
  return hits >= 1 && (map.name !== undefined || map.last !== undefined || map.ghin !== undefined) ? map : null;
}

/** Split "Last, First", "First Last", "Last First M." into {last, first}. */
export function splitName(name) {
  const s = String(name || '').replace(/\s+/g, ' ').trim().replace(/^\d+[.)]\s*/, '');
  if (!s) return { last: '', first: '' };
  if (s.includes(',')) { const [l, f] = s.split(','); return { last: l.trim(), first: (f || '').trim() }; }
  const parts = s.split(' ');
  if (parts.length === 1) return { last: parts[0], first: '' };
  const suffix = /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(parts[parts.length - 1]) ? parts.pop() : '';
  const last = parts.pop();
  return { last: suffix ? `${last} ${suffix}` : last, first: parts.join(' ') };
}

/** No header row: pick out GHIN (5-8 digit number), index (has a decimal), handicap (whole number), the rest is the name. */
function guessRow(cells) {
  const r = { name: '', ghin: '', hcp: null, index: null, tee: '', team: '' };
  const words = [];
  const tokens = cells.length > 1 ? cells : cells[0].split(/\s+/);
  for (const t of tokens) {
    const v = t.trim(); if (!v) continue;
    if (/^\d{5,8}$/.test(v) && !r.ghin) { r.ghin = v; continue; }
    if (/^[+-]?\d{1,2}\.\d$/.test(v) && r.index === null) { r.index = num(v); continue; }
    if (/^[+-]?\d{1,2}$/.test(v) && r.hcp === null) { r.hcp = num(v); continue; }
    if (/^(white|gold|red|blue|black|green|silver|combo|composite)$/i.test(v) && !r.tee) { r.tee = v[0].toUpperCase() + v.slice(1).toLowerCase(); continue; }
    if (/^(team|group)\s*\d+$/i.test(v)) { r.team = v.replace(/\D/g, ''); continue; }
    words.push(v);
  }
  r.name = words.join(cells.length > 1 ? ', ' : ' ').replace(/,\s*,/g, ',');
  if (cells.length > 1 && words.length === 2 && !/,/.test(words[0])) r.name = `${words[0]}, ${words[1]}`;
  if (cells.length > 1 && words.length === 1) r.name = words[0];
  return r;
}

/**
 * Parse pasted text or CSV into player rows.
 * @returns {{rows:{line:number, raw:string, last:string, first:string, ghin:string, hcp:number|null, index:number|null, tee:string, team:string, flight:number|null, paid:boolean|null}[], headers:string[]|null}}
 */
export function parseFieldText(text) {
  const lines = String(text || '').replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n').map(l => l.replace(/ /g, ' ')).filter(l => l.trim());
  if (!lines.length) return { rows: [], headers: null };
  const first = splitLine(lines[0]);
  const hm = headerMap(first);
  const rows = [];
  const width = first.length;
  lines.slice(hm ? 1 : 0).forEach((line, i) => {
    // No header row and at most one comma ("Smith, Bob 12"): read the line as words, not columns.
    let cells = !hm && !line.includes('\t') && (line.match(/,/g) || []).length < 2 && !/\s{2,}|\s\|\s/.test(line) ? [line] : splitLine(line);
    // "Last, First" typed without quotes in a CSV with a Name column: one extra cell — join it back.
    if (hm && hm.name !== undefined && cells.length === width + 1 && !/\d/.test(cells[hm.name + 1] || '')) cells = [...cells.slice(0, hm.name), `${cells[hm.name]}, ${cells[hm.name + 1]}`, ...cells.slice(hm.name + 2)];
    let r;
    if (hm) {
      const g = k => (hm[k] !== undefined ? (cells[hm[k]] || '').trim() : '');
      const name = hm.name !== undefined ? g('name') : `${g('last')}${g('first') ? ', ' + g('first') : ''}`;
      r = { name, ghin: g('ghin').replace(/\D/g, ''), hcp: num(g('hcp')), index: num(g('index')), tee: g('tee'), team: g('team'), flight: num(g('flight')),
        paid: hm.paid !== undefined ? /^(y|yes|x|paid|true|1|\$)/i.test(g('paid')) : null };
    } else r = guessRow(cells);
    if (!r.name && !r.ghin) return;
    if (/^(total|totals|count)\b/i.test(r.name)) return;
    const nm = splitName(r.name);
    rows.push({ line: i + (hm ? 2 : 1), raw: line.trim(), last: nm.last, first: nm.first, ghin: r.ghin || '', hcp: r.hcp ?? null, index: r.index ?? null,
      tee: r.tee || '', team: r.team || '', flight: r.flight ?? null, paid: r.paid ?? null });
  });
  return { rows, headers: hm ? Object.keys(hm) : null };
}

/**
 * Match parsed rows to the roster: GHIN number first, then last + first name (or nickname / first initial), then name aliases.
 * @param members [{_id, lastName, firstName, nickname, ghin, active}]
 * @param aliases [{memberId, title}] — names as written in old sheets ("Smith, Bob" for Robert Smith)
 * @returns rows with {memberId, matchedBy, candidates}
 */
export function matchRows(rows, members, aliases = []) {
  const byGhin = new Map(members.filter(m => m.ghin).map(m => [String(m.ghin).replace(/\D/g, ''), m]));
  const aliasMap = new Map(aliases.map(a => [norm(a.title), a.memberId]));
  return rows.map(r => {
    if (r.ghin && byGhin.has(r.ghin)) return { ...r, memberId: byGhin.get(r.ghin)._id, matchedBy: 'GHIN', candidates: [] };
    const sameLast = members.filter(m => norm(m.lastName) === norm(r.last));
    let hits = sameLast;
    if (r.first) {
      const f = norm(r.first);
      const exact = sameLast.filter(m => norm(m.firstName) === f || norm(m.nickname) === f);
      const starts = sameLast.filter(m => norm(m.firstName).startsWith(f) || f.startsWith(norm(m.firstName)) || (m.nickname && norm(m.nickname).startsWith(f)));
      const initial = sameLast.filter(m => norm(m.firstName)[0] === f[0]);
      hits = exact.length ? exact : starts.length ? starts : initial;
    }
    if (hits.length > 1) { const act = hits.filter(m => m.active !== false); if (act.length) hits = act; }
    if (hits.length === 1) return { ...r, memberId: hits[0]._id, matchedBy: 'name', candidates: [] };
    const al = aliasMap.get(norm(`${r.last}, ${r.first}`)) || aliasMap.get(norm(`${r.first} ${r.last}`));
    if (al) return { ...r, memberId: al, matchedBy: 'alias', candidates: [] };
    return { ...r, memberId: null, matchedBy: hits.length > 1 ? 'pick' : 'none', candidates: hits.slice(0, 6).map(m => ({ _id: m._id, name: `${m.lastName}, ${m.firstName}` })) };
  });
}
