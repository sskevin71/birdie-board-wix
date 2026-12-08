// DESK-003 step 2 (Dec 7 2026, SBS queue): the repo's data/sbs files (exported from Sheldra's Consulting Desk) onto the live site.
// Pure merge rules, no wix imports (tests/local/desk-sync.mjs). The build agent reads the live rows with the Wix connector, runs
// these, and writes back only what changed. Rules: fill only empty or poorer fields; never overwrite what Sheldra or Kevin entered
// on the site; no contact details ever (the packet has none; any contact-looking field is dropped here too).

const CONTACT = /(^|_)(email|phone|contact|address|mobile|cell)/i;
// Hard rule: no Birdie Board Solutions prices or fees on the site. A desk line about our fee is left out.
const BBS_FEE = /birdie board solutions[^.;]*\b(fee|price|cost)/i;
const isEmpty = (v) => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
const num = (v) => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) || n <= 0 ? null : n; };
function clean(o) { const out = {}; for (const k of Object.keys(o || {})) if (!CONTACT.test(k)) out[k] = o[k]; return out; }

/** Are the live sponsor levels still the untouched starter set (no price, no 'what's included' on any level)? */
export function tiersUntouched(tiers) {
  return !Array.isArray(tiers) || !tiers.length || tiers.every(t => t && num(t.price) == null && !String(t.perks || '').trim());
}

/** Desk tiers -> the charity app's level shape { level, price, slots, perks }. A desk level whose name starts with a level a live
 *  sponsor already uses (e.g. 'Title Sponsor' and the live sponsor at 'Title') keeps the live name, so that sponsor stays on it. */
export function deskTiers(desk, liveSponsors) {
  const used = [...new Set((liveSponsors || []).map(s => String((s && s.level) || '').trim()).filter(Boolean))];
  return (desk || []).filter(t => t && String(t.name || '').trim()).map(t => {
    const name = String(t.name).trim();
    const keep = used.find(u => name.toLowerCase() === u.toLowerCase() || name.toLowerCase().startsWith(u.toLowerCase() + ' '));
    return { level: (keep || name).slice(0, 80), price: num(t.price), slots: num(t.qty), perks: String(t.includes || '').split(/\n+/).map(x => x.trim()).filter(x => x && !BBS_FEE.test(x)).join('; ').slice(0, 400) };
  });
}

/** Merge the HFD packet into the live event. Returns { gameSettings, eventPatch, changes } (changes: one line per field filled). */
export function mergeHfd(liveEvent, packet) {
  const ev = liveEvent || {}, p = (packet && packet.event) || {};
  const gs = JSON.parse(JSON.stringify(ev.gameSettings || {}));
  const c = gs.charity = gs.charity || {};
  const changes = [], eventPatch = {};
  const deskT = deskTiers(p.tiers, c.sponsors);
  if (tiersUntouched(c.tiers) && deskT.length) {
    c.tiers = deskT; changes.push('charity.tiers: ' + deskT.length + ' levels from the desk (the live levels had no prices or what\'s included)');
  }
  if (isEmpty(c.tierNote) && p.tierNote) { c.tierNote = String(p.tierNote).slice(0, 200); changes.push('charity.tierNote: ' + c.tierNote); }
  const past = (p.sponsors || []).filter(s => s && String(s.name || '').trim()).map(s => ({ company: String(s.name).trim().slice(0, 120), tier: String(s.tier || '').trim().slice(0, 80) }));
  if (isEmpty(c.pastSponsors) && past.length) { c.pastSponsors = past; changes.push('charity.pastSponsors: ' + past.length + ' past sponsors (names and tier only)'); }
  if (isEmpty(c.pastSponsorsNote) && p.sponsorsNote) { c.pastSponsorsNote = String(p.sponsorsNote).slice(0, 300); changes.push('charity.pastSponsorsNote'); }
  const ex = (p.extras || []).filter(x => x && String(x.name || '').trim()).map(x => ({ name: String(x.name).trim().slice(0, 80), price: num(x.price) }));
  if (isEmpty(c.extras) && ex.length) { c.extras = ex; changes.push('charity.extras: ' + ex.map(x => x.name).join(', ') + ' (no prices)'); }
  if (isEmpty(c.inclusions) && (p.inclusions || []).length) { c.inclusions = p.inclusions.map(x => String(x).slice(0, 200)); changes.push('charity.inclusions: ' + c.inclusions.length); }
  if (isEmpty(c.sources) && (p.sources || []).length) { c.sources = p.sources.map(x => String(x).slice(0, 400)); changes.push('charity.sources: ' + c.sources.length); }
  if (isEmpty(c.beneficiary) && p.cause) { c.beneficiary = String(p.cause); changes.push('charity.beneficiary'); }
  if (c.fieldTeams == null && num(p.teams)) { c.fieldTeams = num(p.teams); changes.push('charity.fieldTeams'); }
  if (isEmpty(ev.description) && p.about) { eventPatch.description = String(p.about).slice(0, 2000); changes.push('event description: the desk\'s About (' + eventPatch.description.length + ' characters)'); }
  if (isEmpty(ev.format) && p.format) { eventPatch.format = String(p.format); changes.push('event format'); }
  if (ev.fieldLimit == null && num(p.fieldSize)) { eventPatch.fieldLimit = num(p.fieldSize); changes.push('event fieldLimit'); }
  // Differences the sync never changes (for the run log, for Kevin): date and course
  const notes = [];
  const d = ev.startDate && (ev.startDate.$date || ev.startDate); if (p.date && d && String(d).slice(0, 10) !== p.date) notes.push('date differs: site ' + String(d).slice(0, 10) + ', desk ' + p.date);
  if (p.course && ev.courseName && ev.courseName !== p.course) notes.push('course differs: site ' + ev.courseName + ', desk ' + p.course);
  gs.charity = clean(c);
  return { gameSettings: gs, eventPatch, changes, notes };
}

/** SBS row: settings.home.tagline and the row's primaryColor / accentColor (what clientHomeSave writes) where empty. Logo kept. */
export function mergeBrand(org, brand) {
  const o = org || {}, b = brand || {};
  const settings = JSON.parse(JSON.stringify(o.settings || {}));
  const home = settings.home = settings.home || {};
  const patch = {}, changes = [];
  if (isEmpty(home.tagline) && b.tagline) { home.tagline = String(b.tagline).slice(0, 160); patch.settings = settings; changes.push('settings.home.tagline'); }
  if (isEmpty(o.primaryColor) && /^#[0-9a-f]{6}$/i.test(b.brandColor || '')) { patch.primaryColor = b.brandColor.toLowerCase(); changes.push('primaryColor'); }
  if (isEmpty(o.accentColor) && /^#[0-9a-f]{6}$/i.test(b.accentColor || '')) { patch.accentColor = b.accentColor.toLowerCase(); changes.push('accentColor'); }
  return { patch, changes };
}
