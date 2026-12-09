// Sterling queue S-012 (Kevin, Dec 8 2026): "Sign-up stats" for the MGA board. Pure helpers (no Wix imports) used by
// board.web.js boardSignupStats. Old events come from CMS collection SignupStats (the old sterlingmga.org Tournament
// Analyzer, 2009-2026: kind season / event / member); Birdie Board Solutions events come from their own Entries rows,
// which keep when each person signed up (signedUpAt).

export const OLD_NO_TIMES = 'Sign-up times were not kept on the old site.';
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Event families with how many years each has, most years first, then A-Z. */
export function familyList(events) {
  const m = new Map();
  for (const e of events || []) {
    const f = String(e.family || '').trim(); if (!f) continue;
    const x = m.get(f) || { family: f, years: 0, last: '' };
    x.years++; if (String(e.date || '') > x.last) x.last = String(e.date || '');
    m.set(f, x);
  }
  return [...m.values()].sort((a, b) => b.years - a.years || a.family.localeCompare(b.family));
}

/** One row of an old event for the screens (data = the events.json row). */
export function oldEventRow(r, resultsPdf) {
  const d = (r && r.data) || r || {};
  const probs = Array.isArray(d.signUpProblems) ? d.signUpProblems : [];
  const by = k => probs.filter(p => String(p.problem || '').toLowerCase() === k).map(p => p.member);
  return {
    id: d.id || r.key || '', season: num(d.season), date: d.date || '', title: d.title || '', family: d.family || '', course: d.course || '',
    players: num(d.players), web: num(d.web), proShop: num(d.proShop), webShare: num(d.webShare), proShopShare: num(d.proShopShare), problems: num(d.problems),
    report: d.report || null, notes: d.notes || '', onlyInTotals: !!d.onlyInTotals, oldResultsId: d.oldResultsId || null, resultsPdf: resultsPdf || null,
    shopSignUps: by('shop sign up'), cancellations: by('cancel').concat(by('cancellation')), noShows: by('no show'), walkIns: by('walk in'),
    otherProblems: probs.filter(p => !/^(shop sign up|cancel|cancellation|no show|walk in)$/i.test(String(p.problem || ''))),
    oldSite: true, timesNote: OLD_NO_TIMES
  };
}

/** A family's years side by side, newest first. */
export function familyYears(events, family, pdfOf) {
  return (events || []).filter(e => String(e.family || '') === family)
    .map(e => oldEventRow(e, pdfOf ? pdfOf((e.data || e).oldResultsId) : null))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** Season rows newest first, with players for the bar row. */
export function seasonList(rows) {
  return (rows || []).map(r => { const d = r.data || {}; const s = d.summary || {};
    return { season: num(r.season), summary: s, byMonth: Array.isArray(d.byMonth) ? d.byMonth : [], players: num(s.totalPlayers), events: num(s.eventsToDate) }; })
    .sort((a, b) => b.season - a.season);
}

/** Members search: one line per member with his seasons (newest first). q matches first or last name, any case. */
export function memberSearch(rows, q, max = 30) {
  const w = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!w.length) return [];
  const by = new Map();
  for (const r of rows || []) {
    const name = String(r.name || ''); const low = name.toLowerCase();
    if (!w.every(x => low.includes(x))) continue;
    const d = r.data || {};
    const x = by.get(name) || { name, seasons: [], events: 0 };
    x.seasons.push({ season: num(r.season), events: num(d.events), web: num(d.web), proShop: num(d.proShop) });
    x.events += num(d.events);
    by.set(name, x);
  }
  return [...by.values()].map(x => ({ ...x, seasons: x.seasons.sort((a, b) => b.season - a.season) }))
    .sort((a, b) => a.name.localeCompare(b.name)).slice(0, max);
}

const dt = v => { if (!v) return null; const d = v instanceof Date ? v : new Date(v.$date || v); return isNaN(d) ? null : d; };
const HOUR = 3600e3;
/** How long, in words: '3 hours', '2 days 4 hours', '25 minutes'. */
export function spanWords(ms) {
  if (ms == null || !isFinite(ms) || ms < 0) return '';
  const m = Math.round(ms / 60000); if (m < 60) return m + (m === 1 ? ' minute' : ' minutes');
  const h = Math.round(ms / HOUR); if (h < 48) return h + (h === 1 ? ' hour' : ' hours');
  const d = Math.floor(ms / (24 * HOUR)), hr = Math.round((ms - d * 24 * HOUR) / HOUR);
  return d + ' days' + (hr ? ' ' + hr + (hr === 1 ? ' hour' : ' hours') : '');
}
const dayKey = d => { // Central time calendar day (the club's day), YYYY-MM-DD
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
  catch (e) { return d.toISOString().slice(0, 10); }
};

/** Birdie Board Solutions era: who signed up and when, from the event's Entries rows.
 *  event: { signupOpens, fieldLimit, teamSize }; entries: Entries rows (status entered / waitlist / cancelled / WD / DQ / NS). */
export function signupTimeline(event, entries) {
  const ev = event || {};
  const rows = (entries || []).map(e => ({ name: e.playerName || e.guestName || '(no name)', at: dt(e.signedUpAt) || dt(e._createdDate), status: String(e.status || ''), guest: !!e.isGuest }))
    .filter(r => r.at).sort((a, b) => a.at - b.at);
  const counted = rows.filter(r => r.status !== 'cancelled');
  const opens = dt(ev.signupOpens);
  const cap = num(ev.fieldLimit) || 0;
  const start = opens || (counted[0] && counted[0].at) || null;
  const reach = n => { if (!n || counted.length < n) return null; const r = counted[n - 1]; return { at: r.at, after: start ? spanWords(r.at - start) : '' }; };
  const target = cap || counted.filter(r => r.status !== 'waitlist').length;
  const perDay = new Map(); for (const r of rows) { const k = dayKey(r.at); perDay.set(k, (perDay.get(k) || 0) + 1); }
  return {
    opens: opens || null, first: counted[0] ? { at: counted[0].at, name: counted[0].name, after: opens ? spanWords(counted[0].at - opens) : '' } : null,
    cap: cap || null, target, signedUp: counted.length,
    half: target ? reach(Math.ceil(target / 2)) : null, full: cap ? reach(cap) : null,
    waitlist: rows.filter(r => r.status === 'waitlist').length, withdrawals: rows.filter(r => r.status === 'cancelled').length,
    perDay: [...perDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([day, n]) => ({ day, n })),
    order: rows.map((r, i) => ({ n: i + 1, name: r.name, at: r.at, status: r.status, guest: r.guest }))
  };
}

/** The old family a Birdie Board Solutions event belongs to, by its title ('2027 MGA Masters' -> 'MGA Masters';
 *  "Santa's Revenge 3-Man Scramble" -> "December event (Christmas Classic / Santa's Revenge)"). Longest name wins; none = ''. */
export function familyOf(title, families) {
  // the Nov event is the Turkey Trot until 2026 and the Veterans Classic from 2027 (Kevin, Dec 8): one family
  const t = (' ' + String(title || '').toLowerCase().replace(/[^a-z0-9']+/g, ' ') + ' ').replace(' veterans classic ', ' turkey trot ');
  let best = '', len = 0;
  for (const f of families || []) {
    const alts = String(f).split(/[()\/]/).map(s => s.toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim()).filter(s => s.length >= 5 && s !== 'december event');
    for (const a of alts.slice()) { const b = a.replace(/^(scc|mga|sterling) /, ''); if (b !== a && b.length >= 8) alts.push(b); }
    for (const a of alts.slice()) { const b = a.replace(/ (championship|classic)$/, ''); if (b !== a && b.length >= 10) alts.push(b); }
    for (const a of alts) if (t.includes(' ' + a + ' ') && a.length > len) { best = f; len = a.length; }
  }
  return best;
}
