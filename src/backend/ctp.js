// Birdie Board Solutions — closest-to-the-hole prizes on an MGA event (Sterling MGA board plan P2, Santa's Revenge
// trial Dec 12 2026). Pure helpers (no Wix imports) so tests/local/ctp.mjs can run them in node.
// The event's side-games text says which holes and how much ("two $150 team prizes, on the par 3 holes 8 and 13");
// the board picks the winning team (or player) per hole on /board and the site keeps one SidePrizes row per hole.

export const CTP_TYPE = 'Closest to the pin';

/** Holes and amount read from the event's side-games text, only when it speaks of closest to the hole / pin. */
export function ctpFromText(text) {
  const t = String(text || '');
  if (!/closest/i.test(t)) return { holes: [], amount: null };
  const holes = [];
  const m = t.match(/holes?\s+((?:\d{1,2}\s*(?:,|and|&|\/)?\s*)+)/i);
  if (m) for (const x of m[1].match(/\d{1,2}/g) || []) { const n = Number(x); if (n >= 1 && n <= 18 && !holes.includes(n)) holes.push(n); }
  const a = t.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  return { holes: holes.sort((a, b) => a - b), amount: a ? Number(a[1]) : null };
}

/** The event's closest-to-the-pin holes and prize: the two boxes on its set-up, else read from its side-games words (older events). */
export function ctpOf(ev) {
  const d = (ev && ev.details) || {}, words = ctpFromText(d.sideGames), holes = (Array.isArray(d.ctpHoles) ? d.ctpHoles : []).map(Number).filter(n => n >= 1 && n <= 18);
  const amt = d.ctpAmount != null && d.ctpAmount !== '' && Number(d.ctpAmount) >= 0 ? Number(d.ctpAmount) : null;
  return { holes: holes.length ? [...new Set(holes)].sort((a, b) => a - b) : words.holes, amount: amt != null ? amt : words.amount };
}

/** Units (teams or players) from the event's entries that played (status entered). */
export function ctpUnits(entries) {
  const units = new Map();
  for (const e of entries || []) {
    if (String(e.status || '') !== 'entered') continue;
    const key = e.teamId || e._id;
    if (!units.has(key)) units.set(key, { key, names: [], memberIds: [], flight: e.flightNumber || null });
    const u = units.get(key);
    u.names.push(e.playerName || e.guestName || '');
    if (e.memberId) u.memberIds.push(e.memberId);
  }
  return [...units.values()].map(u => ({ ...u, label: u.names.filter(Boolean).join(' / ') })).sort((a, b) => a.label.localeCompare(b.label));
}

/** Check what the board sent and make the SidePrizes rows. Throws a plain message when something is off. */
export function ctpRows(list, units, ctx) {
  const byKey = new Map((units || []).map(u => [u.key, u]));
  const seen = new Set(), rows = [];
  for (const x of Array.isArray(list) ? list : []) {
    const hole = Math.round(Number(x && x.hole));
    if (!(hole >= 1 && hole <= 18)) throw new Error('Pick a hole from 1 to 18.');
    if (seen.has(hole)) throw new Error('Hole ' + hole + ' is listed twice.');
    seen.add(hole);
    if (!x.unit) continue; // no winner picked yet: nothing kept for that hole
    const u = byKey.get(String(x.unit));
    if (!u) throw new Error('The winner on hole ' + hole + ' is not in the field.');
    const amount = x.amount === '' || x.amount == null ? null : Math.round(Number(x.amount) * 100) / 100;
    if (amount != null && !(amount >= 0 && amount <= 10000)) throw new Error('The prize on hole ' + hole + ' is not a sensible amount.');
    const note = String((x && x.note) || '').trim().slice(0, 60);
    rows.push({ organizationId: ctx.orgId, eventId: ctx.eventId, type: CTP_TYPE, hole, winnerMemberIds: u.memberIds, winnerNames: u.label + (note ? ' (' + note + ')' : ''), amount, pot: amount, unitKey: u.key, note });
  }
  return rows.sort((a, b) => a.hole - b.hole);
}
