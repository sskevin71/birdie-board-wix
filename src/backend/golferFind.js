// Golfers a person already has on lists he runs, offered while he types a name (Kevin, Jan 1 2027: "when they're typing in a name, then they should be able to
// pull up their contact details automatically"). Who may see whom is decided in board.web.js (golferFind); this file only matches. Pure: no Wix calls.
import { phoneText } from 'public/golferName';
const norm = v => String(v == null ? '' : v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const GF_MIN = 2, GF_MAX = 6;
/** Every word he typed starts a word of the name: "pete er" and "erick" both find Pete Erickson. */
export function nameHit(name, q) { const w = norm(name).split(' '), t = norm(q).split(' ').filter(Boolean); return t.join('').length >= GF_MIN && t.every(x => w.some(y => y.startsWith(x))); }
/** One line per golfer. Rows: { name, phone, email, from }. The same name with a different phone and a different email stays two people. */
export function golferHits(rows, q) {
  const out = [];
  for (const r of rows || []) {
    if (!r || !r.name || !nameHit(r.name, q)) continue;
    const p = { name: String(r.name).replace(/\s+/g, ' ').trim(), phone: phoneText(r.phone), email: String(r.email || '').trim().toLowerCase(), from: String(r.from || '') };
    const same = out.find(o => norm(o.name) === norm(p.name) && (!o.phone || !p.phone || o.phone === p.phone) && (!o.email || !p.email || o.email === p.email || (!!o.phone && o.phone === p.phone)));
    if (same) { same.phone = same.phone || p.phone; same.email = same.email || p.email; } else out.push(p);
  }
  const k = norm(q), rank = p => (norm(p.name).startsWith(k) ? 0 : 1) + (p.phone || p.email ? 0 : 2);
  return out.filter(p => p.phone || p.email).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)).slice(0, GF_MAX);
}
