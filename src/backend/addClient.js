// SBS-006 (Dec 7 2026): Add client from the consultant desk. Pure rules, no wix imports (tested by tests/local/cons-addclient.mjs).
// A consultant (or the owner) adds one client: an Organizations row run by her consultancy (settings.runBy), hidden from
// Google, status 'setup', with her, Kevin and the client's own admins on its admin list. Every invite is held ("hold - do
// not send until Kevin says"): nothing is sent from here. Plus one draft Events row "<client> golf tournament" with no date,
// no prices and no money. Nothing else is touched.

export const CLIENT_TYPES = { charity: 'charity tournament', corporate: 'corporate outing', guystrip: 'golf trip (away)', couplestrip: 'golf trip (couples, away)', other: 'other' };
/** Guys trip or couples trip, picked when a trip client is added (Kevin, Dec 31 2026): it sets the words on their page. */
export const CLIENT_TRIP_KIND = { guystrip: 'guys', couplestrip: 'couples' };
export const HOLD = 'hold - do not send until Kevin says';
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;

const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/** A unique id from the client's name: lowercase words joined by '-', never a Sterling id, never one already taken. */
export function clientSlug(name, takenIds) {
  let base = s(name, 120).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
  if (!base) base = 'client';
  if (/^sterling/.test(base)) base = 'client-' + base; // a consultant never covers a sterling- group (backend/consultant.js)
  const taken = new Set((takenIds || []).map(x => String(x).toLowerCase()));
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) { const id = base + '-' + i; if (!taken.has(id)) return id; }
  throw new Error('Could not make a new id for this client.');
}

/** Checks the form; returns { name, type, contactName, admins } or throws a plain-words reason. */
export function cleanClientForm(form) {
  const f = form || {};
  const name = s(f.name, 120);
  if (name.length < 2) throw new Error('Give the client a name.');
  const type = CLIENT_TYPES[String(f.type || '')];
  if (!type) throw new Error('Pick the kind of client.');
  const contactName = s(f.contactName, 80);
  const seen = new Set(), admins = [];
  (Array.isArray(f.admins) ? f.admins : []).slice(0, 10).forEach(a => {
    const nm = s(a && a.name, 80), em = s(a && a.email, 120).toLowerCase();
    if (!nm && !em) return;
    if (!nm) throw new Error('Give each admin a name.');
    if (!EMAIL.test(em)) throw new Error('Check the email for ' + nm + '.');
    if (seen.has(em)) return;
    seen.add(em); admins.push({ name: nm, email: em });
  });
  return { name, type, contactName, admins, tripKind: CLIENT_TRIP_KIND[String(f.type || '')] || '' };
}

/** The two rows to insert. actor: { name, email } of the consultant (the owner adds no entry of his own beyond owner). */
export function clientRows(form, consultancyId, takenIds, actor, ownerEmail, now) {
  const f = cleanClientForm(form);
  const id = clientSlug(f.name, takenIds);
  const at = (now || new Date()).toISOString();
  const a = actor || {};
  const by = s(a.name, 80) || 'Consultant';
  const list = [{ email: String(ownerEmail || '').toLowerCase(), name: 'Kevin Squyres' }];
  const has = em => list.some(x => x.email === em);
  const actEm = String(a.email || '').toLowerCase();
  if (actEm && !has(actEm)) list.push({ email: actEm, name: by, addedBy: by, inviteStatus: HOLD });
  f.admins.forEach(x => { if (!has(x.email)) list.push({ email: x.email, name: x.name, addedBy: by, inviteStatus: HOLD }); });
  const org = {
    _id: id, slug: id, title: f.name, type: f.type, status: 'setup', homeCourse: '', rosterLogin: false,
    settings: {
      runBy: String(consultancyId), organizer: by, notMGA: true, countsForPOY: false, hidden: true,
      contactName: f.contactName, admins: list.map(x => x.name), adminList: list, pendingAdmins: [],
      setupLog: [{ action: 'SBS-006: client added from the consultant desk (invites held; nothing sent)', at, by }]
    }
  };
  const event = { title: f.name + (f.tripKind ? ' golf trip' : ' golf tournament'), organizationId: id, status: 'draft', description: '', format: '' };
  if (f.tripKind) event.gameSettings = { tripKind: f.tripKind };
  return { org, event };
}
