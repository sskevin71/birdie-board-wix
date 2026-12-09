// B114 part 2 (Kevin, Dec 8 2026: "the same functionality as any other website that does scrambles and charities"):
// sponsor sign-up on a charity event page. A company picks one of the packages the organizer shows (B114 part 1,
// packages.show) and fills in a short form; the request is kept on the event (gameSettings.charity.sponsorRequests,
// status 'new'). The organizers see it and Confirm (it becomes a sponsor at that level, not paid) or Decline.
// Nothing is charged and nothing is sent to anyone: no online payment unless Kevin says so (asked Dec 8).
// Pure rules (no Wix imports) so tests run in node.

export const REQ_MAX_NEW = 50;     // open requests an event keeps (more: 'try again later')
export const REQ_MAX_ALL = 300;    // requests kept in all (oldest answered ones drop off first)
const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const note = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);
const EMAIL = /^[^@\s<>"]{1,64}@[^@\s<>"]{1,120}\.[a-z]{2,24}$/i;

/** Packages a visitor may pick: the event's shown packages that are not sold out (publicPackages rows). */
export function openLevels(pkgs) {
  return (Array.isArray(pkgs) ? pkgs : []).filter(p => p && p.level && p.left !== 0).map(p => String(p.level));
}

/** Checks a visitor's form. Throws an Error with a message for the visitor; returns the request to keep. */
export function cleanRequest(form, pkgs, now, id) {
  const f = form || {};
  if (s(f.website, 200)) throw new Error('Thank you.'); // honeypot: a box people never see
  const level = s(f.level, 80);
  if (!openLevels(pkgs).includes(level)) throw new Error('Pick a package that is still open.');
  const company = s(f.company, 120), contact = s(f.contact, 80), email = s(f.email, 190).toLowerCase(), phone = s(f.phone, 30);
  if (!company) throw new Error('Type the company or name for the sponsor sign.');
  if (!contact) throw new Error('Type the name of the person we should talk to.');
  if (!EMAIL.test(email)) throw new Error('Type an email address the organizers can answer.');
  if (phone && !/^[0-9+().\-\s x]{7,30}$/i.test(phone)) throw new Error('Type the phone number with digits only (or leave it empty).');
  return { id: String(id || ''), at: new Date(now || Date.now()).toISOString(), level, company, contact, email, phone, note: note(f.note, 400), status: 'new' };
}

/** Adds a request to the event's list. Same company, level and email already waiting: kept once. */
export function addRequest(list, req) {
  const all = Array.isArray(list) ? list.slice() : [];
  const same = all.find(r => r && r.status === 'new' && r.level === req.level && r.email === req.email && r.company.toLowerCase() === req.company.toLowerCase());
  if (same) return { list: all, req: same, repeat: true };
  if (all.filter(r => r && r.status === 'new').length >= REQ_MAX_NEW) throw new Error('This event has many sign-ups waiting. Please try again in a few days.');
  all.push(req);
  while (all.length > REQ_MAX_ALL) { const i = all.findIndex(r => !r || r.status !== 'new'); if (i < 0) break; all.splice(i, 1); }
  return { list: all, req, repeat: false };
}

/** The organizer's answer. 'confirm' adds a sponsor at that level (not paid; price from the level); 'decline' only marks it. */
export function answerRequest(list, sponsors, tiers, reqId, action, by, now, newId) {
  const all = Array.isArray(list) ? list.map(r => ({ ...r })) : [];
  const r = all.find(x => x && x.id === String(reqId || ''));
  if (!r) throw new Error('That sign-up is not on this event any more.');
  if (r.status !== 'new') throw new Error('That sign-up was already ' + r.status + '.');
  const sp = Array.isArray(sponsors) ? sponsors.slice() : [];
  const at = new Date(now || Date.now()).toISOString();
  if (action === 'confirm') {
    const t = (Array.isArray(tiers) ? tiers : []).find(x => x && String(x.level || '').trim() === r.level);
    const price = t && Number(t.price) > 0 ? Number(t.price) : null;
    const sponsor = { id: String(newId || ''), company: r.company, level: r.level, amount: price, hole: '', paid: false, contact: r.contact, email: r.email, phone: r.phone, logoUrl: '', fromSignUp: r.id };
    sp.push(sponsor);
    Object.assign(r, { status: 'confirmed', answeredAt: at, answeredBy: s(by, 80), sponsorId: sponsor.id });
  } else if (action === 'decline') {
    Object.assign(r, { status: 'declined', answeredAt: at, answeredBy: s(by, 80) });
  } else throw new Error('Confirm or decline only.');
  return { list: all, sponsors: sp, req: r };
}

/** When the organizers' screen saves its sponsor list, it may have been loaded before a sign-up was confirmed.
 *  A confirmed sponsor the screen has never saved (synced not set) is put back; once a save carries it, it is synced,
 *  so a later delete by the organizers sticks. Returns the sponsors to save and the requests with synced marks. */
export function keepConfirmed(incoming, requests, current) {
  const inc = Array.isArray(incoming) ? incoming.slice() : [];
  const reqs = Array.isArray(requests) ? requests.map(r => ({ ...r })) : [];
  const cur = Array.isArray(current) ? current : [];
  const ids = new Set(inc.map(x => x && String(x.id || '')));
  let back = 0;
  reqs.forEach(r => {
    if (!r || r.status !== 'confirmed' || !r.sponsorId || r.synced) return;
    if (ids.has(String(r.sponsorId))) { r.synced = true; return; }
    const sp = cur.find(x => x && String(x.id || '') === String(r.sponsorId));
    if (sp) { inc.push(sp); ids.add(String(sp.id)); back++; }
  });
  return { sponsors: inc, requests: reqs, back };
}
