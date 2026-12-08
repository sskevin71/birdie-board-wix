// Birdie Board Solutions — B120 roster import for any event, piece 1 (Dec 8 2026). Pure functions, no Wix imports, so Node can test them.
// Not used by any page yet. Builds on fieldImport.js (the board's field list reader): reads a CSV / tab / pasted list with name, email,
// phone, handicap and team / partner in any column order (an .xlsx is turned into CSV text in the browser first, as the Sterling club
// list screen does), reports which columns were found, guessed or are missing, lists bad rows (never drops them), finds near-duplicate
// names ("Did you mean"), and works out what an add or a replace WOULD do (counts and per-person changes) without changing anything.
// num and splitName are copies of fieldImport.js's (pure modules here do not import each other: Wix and Node read paths differently).
function num(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return null;
  if (/^\+\d+(\.\d+)?$/.test(s)) return -Number(s.slice(1));
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}
function splitName(name) {
  const s = String(name || '').replace(/\s+/g, ' ').trim().replace(/^\d+[.)]\s*/, '');
  if (!s) return { last: '', first: '' };
  if (s.includes(',')) { const [l, f] = s.split(','); return { last: l.trim(), first: (f || '').trim() }; }
  const parts = s.split(' ');
  if (parts.length === 1) return { last: parts[0], first: '' };
  const suffix = /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(parts[parts.length - 1]) ? parts.pop() : '';
  const last = parts.pop();
  return { last: suffix ? `${last} ${suffix}` : last, first: parts.join(' ') };
}

const lc = s => String(s == null ? '' : s).trim().toLowerCase();
const norm = s => lc(s).replace(/[^a-z]/g, '');
const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i;
const digits = s => String(s || '').replace(/\D/g, '');
const isPhone = s => { const d = digits(s); return /^[\d\s().+-]+$/.test(String(s || '').trim()) && (d.length === 10 || (d.length === 11 && d[0] === '1')); };

// Exact header names (found) and words that make a header a guess (guessed).
export const FIELDS = {
  name: { exact: ['name', 'player', 'golfer', 'player name', 'full name'], words: ['name', 'player', 'golfer'] },
  last: { exact: ['last', 'last name', 'lastname', 'surname'], words: ['last', 'surname'] },
  first: { exact: ['first', 'first name', 'firstname'], words: ['first', 'given'] },
  email: { exact: ['email', 'e-mail', 'email address', 'e-mail address'], words: ['email', 'mail'] },
  phone: { exact: ['phone', 'cell', 'mobile', 'phone number', 'cell phone'], words: ['phone', 'cell', 'mobile', 'tel'] },
  hcp: { exact: ['hcp', 'handicap', 'course handicap', 'playing handicap', 'plays to'], words: ['hcp', 'handicap', 'hdcp'] },
  index: { exact: ['index', 'handicap index', 'hi', 'ghin index'], words: ['index'] },
  team: { exact: ['team', 'team #', 'group', 'pair'], words: ['team', 'group', 'pairing'] },
  partner: { exact: ['partner', 'partner name'], words: ['partner'] },
};
export const WANTED = ['name', 'email', 'phone', 'hcp', 'team'];

function cells(line, sep) {
  if (sep === '\t') return line.split('\t').map(c => c.trim());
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

/** Which field a header names: {field, how:'found'|'guessed'} or null. "Index" beats "Handicap" in "Handicap Index". */
export function headerField(h) {
  const k = lc(h).replace(/[:*]/g, '').replace(/\s+/g, ' ');
  if (!k) return null;
  for (const [f, d] of Object.entries(FIELDS)) if (d.exact.includes(k)) return { field: f, how: 'found' };
  const order = ['email', 'phone', 'index', 'partner', 'last', 'first', 'hcp', 'team', 'name'];
  for (const f of order) if (FIELDS[f].words.some(w => k.split(/[^a-z]+/).includes(w) || k.includes(w + ' ') || k.endsWith(w))) return { field: f, how: 'guessed' };
  return null;
}

/** Guess a header-less column from its cells (most non-empty cells must agree). */
function guessByContent(values) {
  const v = values.filter(x => String(x || '').trim());
  if (!v.length) return null;
  const share = t => v.filter(t).length / v.length;
  if (share(x => EMAIL.test(x)) >= 0.6) return 'email';
  if (share(isPhone) >= 0.6) return 'phone';
  if (share(x => /^[+-]?\d{1,2}\.\d$/.test(String(x).trim())) >= 0.6) return 'index';
  if (share(x => /^[+-]?\d{1,2}$/.test(String(x).trim())) >= 0.6) return 'hcp';
  if (share(x => /^[a-z' .-]+(,\s*[a-z' .-]+)?$/i.test(String(x).trim()) && /[a-z]{2}/i.test(x)) >= 0.6) return 'name';
  return null;
}

/**
 * Read a roster file's text.
 * @returns {{columns:{index:number, header:string, field:string|null, how:'found'|'guessed'|'unused'}[], missing:string[], header:boolean,
 *   rows:{line:number, last:string, first:string, email:string, phone:string, hcp:number|null, index:number|null, team:string, partner:string}[],
 *   bad:{line:number, raw:string, why:string}[]}}
 */
export function parseRoster(text) {
  const lines = String(text || '').replace(/^﻿/, '').replace(/\r/g, '').split('\n').filter(l => l.trim());
  if (!lines.length) return { columns: [], missing: WANTED.slice(), header: false, rows: [], bad: [] };
  const sep = lines[0].includes('\t') ? '\t' : ',';
  const grid = lines.map(l => cells(l, sep));
  const heads = grid[0].map(headerField);
  const header = heads.filter(Boolean).length >= 1 && heads.some(h => h && ['name', 'last', 'email'].includes(h.field));
  // "Last, First" typed without quotes under a Name heading: one extra cell, joined back (as fieldImport does).
  const nameAt = header ? heads.findIndex(h => h && h.field === 'name') : -1;
  if (nameAt >= 0) for (let r = 1; r < grid.length; r++) {
    const row = grid[r], nx = row[nameAt + 1] || '';
    if (row.length === grid[0].length + 1 && nx && !/[\d@]/.test(nx)) grid[r] = [...row.slice(0, nameAt), row[nameAt] + ', ' + nx, ...row.slice(nameAt + 2)];
  }
  const width = Math.max(...grid.map(r => r.length));
  const body = header ? grid.slice(1) : grid;
  const columns = [];
  const taken = new Set();
  for (let i = 0; i < width; i++) {
    let field = null, how = 'unused';
    if (header && heads[i] && !taken.has(heads[i].field)) { field = heads[i].field; how = heads[i].how; }
    else if (!header) { const g = guessByContent(body.map(r => r[i])); if (g && !taken.has(g)) { field = g; how = 'guessed'; } }
    if (field) taken.add(field);
    columns.push({ index: i, header: header ? (grid[0][i] || '') : '', field, how });
  }
  const has = f => taken.has(f);
  const missing = WANTED.filter(f => f === 'name' ? !(has('name') || has('last')) : f === 'team' ? !(has('team') || has('partner')) : f === 'hcp' ? !(has('hcp') || has('index')) : !has(f));
  const col = f => { const c = columns.find(x => x.field === f); return c ? c.index : -1; };
  const rows = [], bad = [];
  body.forEach((r, i) => {
    const line = i + (header ? 2 : 1);
    const raw = (lines[i + (header ? 1 : 0)] || '').trim();
    const g = f => (col(f) >= 0 ? String(r[col(f)] || '').trim() : '');
    let nm = has('name') ? splitName(g('name')) : { last: g('last'), first: g('first') };
    if (has('name') && has('first') && !nm.first) nm = { last: nm.last, first: g('first') };
    if (/^(total|totals|count)\b/i.test(nm.last)) return;
    const why = [];
    if (!nm.last) why.push('no name');
    const email = g('email'); if (email && !EMAIL.test(email)) why.push('email "' + email + '" does not look right');
    const phone = g('phone'); if (phone && !isPhone(phone)) why.push('phone "' + phone + '" is not 10 digits');
    const hTxt = g('hcp'), iTxt = g('index');
    if (hTxt && num(hTxt) === null) why.push('handicap "' + hTxt + '" is not a number');
    if (iTxt && num(iTxt) === null) why.push('index "' + iTxt + '" is not a number');
    if (why.length) { bad.push({ line, raw, why: why.join('; ') }); return; }
    rows.push({ line, last: nm.last, first: nm.first, email: email.toLowerCase(), phone: phone ? digits(phone).slice(-10) : '', hcp: num(hTxt), index: num(iTxt), team: g('team'), partner: g('partner') });
  });
  return { columns, missing, header, rows, bad };
}

function dist(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
const full = p => norm(p.first) + '|' + norm(p.last);

/**
 * "Did you mean": names in the file that are close to another name in the file, or to someone already in the group, but not the same.
 * Close = same last name and first names one or two letters apart or one the start of the other (Bob / Bobby), or last names one letter apart with the same first name.
 * @param existing [{_id, lastName, firstName}]
 * @returns [{line, name, like, likeId|null, where:'file'|'group'}]
 */
export function nearDuplicates(rows, existing = []) {
  const ex = existing.map(m => ({ last: m.lastName || '', first: m.firstName || '', id: m._id }));
  const close = (a, b) => {
    if (full(a) === full(b)) return false;
    const la = norm(a.last), lb = norm(b.last), fa = norm(a.first), fb = norm(b.first);
    if (la === lb && fa && fb && (dist(fa, fb) <= 2 && Math.min(fa.length, fb.length) >= 3 || fa.startsWith(fb) || fb.startsWith(fa))) return true;
    if (fa === fb && la.length >= 4 && dist(la, lb) === 1) return true;
    return false;
  };
  const out = [];
  rows.forEach((r, i) => {
    const nm = r.first ? r.first + ' ' + r.last : r.last;
    if (ex.some(m => full(m) === full(r))) return;
    const g = ex.find(m => close(r, m));
    if (g) { out.push({ line: r.line, name: nm, like: (g.first ? g.first + ' ' + g.last : g.last), likeId: g.id || null, where: 'group' }); return; }
    const f = rows.slice(0, i).find(o => close(r, o));
    if (f) out.push({ line: r.line, name: nm, like: (f.first ? f.first + ' ' + f.last : f.last), likeId: null, where: 'file' });
  });
  return out;
}

/**
 * What an import WOULD do. Nothing is changed: the screen shows this and waits for an admin to confirm.
 * mode 'add': new people are added, people already in stay (changes to their email / phone / handicap listed, not applied unless confirmed).
 * mode 'replace': the field becomes the file; people in the group and not in the file are listed as coming off.
 * Matching: email first, then first + last name. Same name twice in the file is listed as a repeat, not added twice.
 * @param existing [{_id, lastName, firstName, email, phone, handicap}]
 */
export function importPlan(rows, existing = [], mode = 'add') {
  const byEmail = new Map(existing.filter(m => m.email).map(m => [lc(m.email), m]));
  const byName = new Map(existing.map(m => [norm(m.firstName) + '|' + norm(m.lastName), m]));
  const seen = new Set(), matched = new Set();
  const add = [], same = [], change = [], repeat = [];
  for (const r of rows) {
    const key = full(r);
    if (seen.has(key)) { repeat.push({ line: r.line, name: r.first + ' ' + r.last }); continue; }
    seen.add(key);
    const m = (r.email && byEmail.get(r.email)) || byName.get(key);
    if (!m) { add.push(r); continue; }
    matched.add(m._id);
    const diffs = [];
    if (r.email && lc(m.email) !== r.email) diffs.push({ field: 'email', from: m.email || '', to: r.email });
    if (r.phone && digits(m.phone).slice(-10) !== r.phone) diffs.push({ field: 'phone', from: m.phone || '', to: r.phone });
    const h = r.hcp != null ? r.hcp : r.index;
    if (h != null && Number(m.handicap) !== h) diffs.push({ field: 'handicap', from: m.handicap == null ? '' : m.handicap, to: h });
    (diffs.length ? change : same).push({ id: m._id, name: r.first + ' ' + r.last, line: r.line, diffs });
  }
  const off = mode === 'replace' ? existing.filter(m => !matched.has(m._id)).map(m => ({ id: m._id, name: (m.firstName ? m.firstName + ' ' : '') + m.lastName })) : [];
  return { mode, counts: { add: add.length, same: same.length, change: change.length, off: off.length, repeat: repeat.length, after: mode === 'replace' ? add.length + same.length + change.length : existing.length + add.length }, add, same, change, off, repeat };
}

// ---------- B120 piece 2 (Dec 8 2026): the preview My Event Center shows. Still pure; nothing is changed by these. ----------

/**
 * The people already on one event, in the shape importPlan / nearDuplicates read. Built from the event's Entries rows
 * (cancelled ones left out) and, for entries with a member behind them, that member's row (email, phone).
 * @param entries Entries rows of the event
 * @param members Members rows for the entries' memberId values
 * @returns [{_id, firstName, lastName, email, phone, handicap, guest}]
 */
export function eventPeople(entries = [], members = []) {
  const byId = new Map(members.map(m => [String(m._id), m]));
  const out = [], seen = new Set();
  for (const e of entries) {
    if (!e || e.status === 'cancelled') continue;
    const m = e.memberId ? byId.get(String(e.memberId)) : null;
    const name = String(e.playerName || e.guestName || (m ? ((m.firstName || '') + ' ' + (m.lastName || '')) : '') || '').replace(/\s+/g, ' ').trim();
    if (!name) continue;
    const key = norm(name);
    if (seen.has(key)) continue;
    seen.add(key);
    const sp = m && m.lastName ? { first: String(m.firstName || '').trim(), last: String(m.lastName).trim() } : splitName(name);
    const none = !!e.guestNoHandicap || e.tournamentHandicap === null || e.tournamentHandicap === undefined || e.tournamentHandicap === '' || isNaN(Number(e.tournamentHandicap));
    out.push({
      _id: String(e._id),
      firstName: sp.first,
      lastName: sp.last,
      email: lc(e.guestEmail || (m && m.email) || ''),
      phone: digits(e.guestPhone || (m && (m.cell || m.phone)) || '').slice(-10),
      handicap: none ? null : Number(e.tournamentHandicap),
      guest: !!e.isGuest && !e.memberId,
    });
  }
  return out;
}

export const PREVIEW_MAX_TEXT = 400000;
export const PREVIEW_MAX_ROWS = 600;

/**
 * Everything the import preview screen shows, worked out from the file's text and the people already on the event.
 * Nothing is added, changed or removed: the answer only says what an add or a replace WOULD do.
 * @returns {{ok:boolean, why?:string, mode, columns, missing, header, rows:number, bad, near, counts, add, change, same, off, repeat}}
 */
export function importPreview(text, people = [], mode = 'add', groupMembers = null) {
  const md = mode === 'replace' ? 'replace' : 'add';
  const t = String(text == null ? '' : text);
  if (!t.trim()) return { ok: false, why: 'The list is empty. Choose a file or paste the names.' };
  if (t.length > PREVIEW_MAX_TEXT) return { ok: false, why: 'That list is too long to read here (more than ' + PREVIEW_MAX_TEXT.toLocaleString('en-US') + ' characters).' };
  const p = parseRoster(t);
  if (p.rows.length > PREVIEW_MAX_ROWS) return { ok: false, why: 'That list has ' + p.rows.length + ' people. Up to ' + PREVIEW_MAX_ROWS + ' can be read at once.' };
  const near = nearDuplicates(p.rows, people);
  const plan = importPlan(p.rows, people, md);
  const nm = r => (r.first ? r.first + ' ' + r.last : r.last);
  const pr = r => ({ line: r.line, name: nm(r), email: r.email, phone: r.phone, hcp: r.hcp != null ? r.hcp : r.index, hcpIs: r.hcp != null ? 'handicap' : (r.index != null ? 'index' : ''), team: r.team || r.partner || '' });
  return {
    ok: true, mode: md, columns: p.columns, missing: p.missing, header: p.header, rows: p.rows.length, bad: p.bad, near,
    counts: Object.assign({ now: people.length, bad: p.bad.length, near: near.length }, plan.counts),
    add: plan.add.map(pr), change: plan.change, same: plan.same.map(s => ({ line: s.line, name: s.name })), off: plan.off, repeat: plan.repeat,
    // B120 piece 3: what Apply would write (only when the caller passes the group's members).
    apply: groupMembers ? (a => ({ counts: a.counts, tooMany: a.tooMany, memberChanges: a.memberChanges, memberOff: a.memberOff, noHcp: a.noHcp, members: a.insert.filter(i => i.kind === 'member').map(i => ({ line: i.line, name: i.name })) }))(importActions(p.rows, people, md, groupMembers)) : undefined,
  };
}

// ---------- B120 piece 3 (Dec 8 2026): what applying a checked list does. Pure: returns the rows to write; board.web.js writes them. ----------
export const APPLY_MAX = 600;
const phoneOut = d => (d && d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : '');
const hcpOk = v => (Number.isInteger(v) && v >= 0 && v <= 36 ? v : null);

/**
 * The writes an import makes on one event. Members' own rows are never changed: for people on the event through a member,
 * new details and 'coming off' are only listed (memberChanges, memberOff) for the admin to do by hand.
 * New people who match a member of the group (someone with a member entry on any of the group's events; email first, then
 * first + last name) join as that member's entry; everyone else joins as a guest entry. A guest's handicap is used only when it
 * is a whole number 0 to 36 (the Guests card's rule); an index or anything else leaves the guest playing gross (listed in noHcp).
 * @param groupMembers [{_id, firstName, lastName, email}]
 * @returns {{insert:[{kind:'member'|'guest', line, name, memberId?, email?, phone?, hcp?, team}], update:[{id, name, set}], cancel:[{id, name}],
 *   memberChanges:[{name, diffs}], memberOff:[{name}], noHcp:[{line, name}], counts}}
 */
export function importActions(rows, people = [], mode = 'add', groupMembers = []) {
  const plan = importPlan(rows, people, mode === 'replace' ? 'replace' : 'add');
  const byId = new Map(people.map(p => [p._id, p]));
  const gmEmail = new Map(groupMembers.filter(m => m.email).map(m => [lc(m.email), m]));
  const gmName = new Map(groupMembers.map(m => [norm(m.firstName) + '|' + norm(m.lastName), m]));
  const onEvent = new Set(people.map(p => norm(p.firstName) + '|' + norm(p.lastName)));
  const insert = [], update = [], cancel = [], memberChanges = [], memberOff = [], noHcp = [];
  const usedMembers = new Set();
  for (const r of plan.add) {
    const nm = r.first ? r.first + ' ' + r.last : r.last;
    const m = (r.email && gmEmail.get(r.email)) || gmName.get(full(r));
    if (m && !usedMembers.has(m._id) && !onEvent.has(norm(m.firstName) + '|' + norm(m.lastName))) {
      usedMembers.add(m._id);
      insert.push({ kind: 'member', line: r.line, name: ((m.firstName || '') + ' ' + (m.lastName || '')).trim() || nm, memberId: m._id, team: r.team || r.partner || '' });
      continue;
    }
    const h = hcpOk(r.hcp);
    if (h === null && (r.hcp != null || r.index != null)) noHcp.push({ line: r.line, name: nm });
    insert.push({ kind: 'guest', line: r.line, name: nm.slice(0, 60), email: r.email || '', phone: phoneOut(r.phone), hcp: h, team: r.team || r.partner || '' });
  }
  for (const c of plan.change) {
    const p = byId.get(c.id);
    if (!p || !p.guest) { memberChanges.push({ name: c.name, diffs: c.diffs }); continue; }
    const set = {};
    c.diffs.forEach(d => {
      if (d.field === 'email') set.email = d.to;
      else if (d.field === 'phone') set.phone = phoneOut(d.to);
      else if (d.field === 'handicap' && hcpOk(d.to) !== null) set.hcp = d.to;
    });
    if (Object.keys(set).length) update.push({ id: c.id, name: c.name, set });
  }
  for (const o of plan.off) {
    const p = byId.get(o.id);
    if (p && p.guest) cancel.push({ id: o.id, name: o.name }); else memberOff.push({ name: o.name });
  }
  const counts = { members: insert.filter(i => i.kind === 'member').length, guests: insert.filter(i => i.kind === 'guest').length, update: update.length, cancel: cancel.length, memberChanges: memberChanges.length, memberOff: memberOff.length, noHcp: noHcp.length, repeat: plan.counts.repeat };
  return { insert, update, cancel, memberChanges, memberOff, noHcp, counts, tooMany: insert.length > APPLY_MAX };
}
