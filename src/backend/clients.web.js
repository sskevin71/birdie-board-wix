// Birdie Board Solutions — client pages (Cox Classic, Willett 2-Man, Le Triomphe).
// Read everything a client page needs in one call; admin-only saves go through clientSave.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
import { currentMember } from 'wix-members-backend';
import { PLATFORM_OWNER_ID, ownerAudit, consultantScope, consultantAudit, requireConsultantFor } from 'backend/owner';
import { consultantClients } from 'backend/consultant';
import { runsByRecord } from 'backend/oneLogin'; // Kevin, Dec 31 2026: one MGA member runs his own trip from his MGA log-in
import { ryderPosted, cupEventId, cupOverlay, cupFromPage } from 'backend/ryderPoints';
import { ST_EVENT_ORG } from 'backend/storePages';
import { logSetup } from 'backend/setupLog';
import { pageDiff, setupDiff } from 'backend/eventSetup';
import { payOverlay, payFollow, PAY_PAGE } from 'backend/payAmounts'; // a posted MGA Ryder Cup result goes to the season points (Kevin, Dec 30 2026)
import { tripOrder, tripDates } from 'backend/tripCore'; // Kevin, Dec 31 2026: a client with more than one trip opens on the next one
import { mergeLtCalendar, LT_CLUB, LT_TYPES } from 'backend/leTriompheData'; // LT-002: club page and calendar from the repo

const OPTS = { suppressAuth: true };
const OWNER_EMAILS = ['sskevin71@yahoo.com', 'sskevin71@gmail.com'];

async function all(collection, field, value) {
  let q = wixData.query(collection);
  if (field) q = q.eq(field, value);
  let res = await q.limit(1000).find(OPTS);
  const items = res.items.slice();
  while (res.hasNext()) { res = await res.next(); items.push(...res.items); }
  return items;
}

async function viewer() {
  try {
    const m = await currentMember.getMember({ fieldsets: ['FULL'] });
    if (!m) return { loggedIn: false, email: '', name: '', siteAdmin: false, owner: false };
    let roles = [];
    try { roles = await currentMember.getRoles(); } catch (e) { roles = []; }
    const siteAdmin = (roles || []).some(r => /admin|owner/i.test(String(r.title || r.name || r._id || '')));
    const email = String((m.loginEmail || (m.contactDetails && m.contactDetails.emails && m.contactDetails.emails[0]) || '')).toLowerCase();
    const name = m.contactDetails ? [m.contactDetails.firstName, m.contactDetails.lastName].filter(Boolean).join(' ') : '';
    const owner = m._id === PLATFORM_OWNER_ID;
    // SBS-003 (Dec 7 2026): the groups this member covers as a consultant (matched on the Wix member id Wix reports)
    const cons = owner || siteAdmin ? { orgIds: [], consultancy: null } : await consultantScope(m);
    const rows = (await Promise.all([['wixMemberId', m._id], ['email', email]].map(([f, x]) => x ? wixData.query('Members').eq(f, x).limit(50).find(OPTS).then(r => r.items).catch(() => []) : []))).flat();
    return { loggedIn: true, email, name, siteAdmin, owner, rows, memberId: m._id, consOrgIds: cons.orgIds, consultancy: cons.consultancy };
  } catch (e) {
    return { loggedIn: false, email: '', name: '', siteAdmin: false };
  }
}

function isOrgAdmin(org, v) {
  if (!v.loggedIn) return false;
  if (v.owner || v.siteAdmin) return true; // platform owner keyed on his Wix member ID (build OWN-1)
  const list = (org && org.settings && org.settings.adminList) || [];
  if (list.some(a => String(a.email || '').toLowerCase() === v.email) || runsByRecord(org, v.rows)) return true;
  return !!org && (v.consOrgIds || []).includes(org._id); // SBS-003: a consultant of this client (an extra yes only)
}
/** SBS-003: true when this viewer is an admin of org ONLY as its consultant (her writes then go to the owner's log). */
function _consOnly(org, v) {
  if (!v || !v.loggedIn || v.owner || v.siteAdmin || !org) return false;
  const list = (org.settings && org.settings.adminList) || [];
  if (list.some(a => String(a.email || '').toLowerCase() === v.email) || runsByRecord(org, v.rows)) return false;
  return (v.consOrgIds || []).includes(org._id);
}
function _consAudit(action, org, detail, v) {
  if (!_consOnly(org, v)) return Promise.resolve();
  return consultantAudit(action, org._id, detail, '', { wixMemberId: v.memberId, name: v.name });
}

function strip(items, fields) {
  return items.map(i => { const o = { ...i }; fields.forEach(f => delete o[f]); delete o._owner; return o; });
}

export const clientData = webMethod(Permissions.Anyone, async (orgId) => {
  const org = await wixData.get('Organizations', orgId, OPTS);
  if (!org) return { ok: false, error: 'No client called ' + orgId };
  const v = await viewer();
  if (!v.loggedIn) return { ok: false, error: 'Please sign in to Birdie Board Solutions to see this page.' };
  const admin = isOrgAdmin(org, v);
  const events = await all('Events', 'organizationId', orgId);
  const out = {
    ok: true,
    org: { _id: org._id, title: org.title, type: org.type, homeCourse: org.homeCourse, logoUrl: org.logoUrl || '', primaryColor: org.primaryColor || '', organizer: (org.settings && org.settings.organizer) || '', destination: (org.settings && org.settings.destination) || '', format: (org.settings && org.settings.format) || '' },
    viewer: { loggedIn: v.loggedIn, name: v.name, admin },
    events: events.sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || ''))),
    kind: 'group'
  };

  if (orgId === 'willett-2man') {
    out.kind = 'willett';
    const [teams, matches, entries, ledger] = await Promise.all([
      all('WillettTeams', 'organizationId', orgId),
      all('WillettMatches', 'organizationId', orgId),
      all('Entries', 'organizationId', orgId),
      all('WillettLedger', 'organizationId', orgId)
    ]);
    out.teams = teams.sort((a, b) => (a.teamNo || 0) - (b.teamNo || 0));
    out.matches = matches.sort((a, b) => (a.round || 0) - (b.round || 0) || (a.matchNo || 0) - (b.matchNo || 0));
    out.entries = strip(entries, ['suggestedMemberId', 'suggestedName', 'nameMatchStatus', 'importNote']);
    out.ledger = admin ? ledger : [];
  } else if (orgId === 'le-triomphe') {
    out.kind = 'letriomphe';
    const [ltEvents, results, questions] = await Promise.all([
      all('LeTriompheEvents'), all('LeTriompheResults'), all('LeTriompheQuestions')
    ]);
    out.calendar = mergeLtCalendar(ltEvents); // LT-002: repo calendar (old page) merged with the rows, one entry per event
    out.club = LT_CLUB; out.types = LT_TYPES;
    out.results = results.sort((a, b) => (b.year || 0) - (a.year || 0) || (a.sortKey || 0) - (b.sortKey || 0));
    out.questions = admin ? questions.sort((a, b) => (a.order || 0) - (b.order || 0)) : [];
  } else if (org.type && /trip/i.test(org.type)) {
    out.kind = 'trip';
    out.events = tripOrder(out.events).map(e => { const gs = e.gameSettings || {}; return { ...e, gameSettings: { ...gs, tripDates: gs.tripDates || tripDates(e.startDate, e.endDate), location: gs.location || e.location || '' } }; });
    const [members, houses, places] = await Promise.all([
      all('TripMembers', 'organizationId', orgId),
      all('TripHouses'),
      all('TripPlaces', 'organizationId', orgId)
    ]);
    const tripIds = new Set(events.map(e => e._id));
    /* bbs-pubbal: trips whose organizer ticked "show who owes what to everyone" */
    const pub = new Set(events.filter(e => e.publicBalances === true).map(e => e._id));
    out.members = members
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      .map(m => admin ? m : { _id: m._id, tripId: m.tripId, name: m.name, house: m.house, room: m.room, golfer: m.golfer, golfDays: m.golfDays, /* bbs-rooms: yes/no only, never an amount */ paidUp: pub.has(m.tripId) && Number(m.owes) > 0 && Number(m.paid) >= Number(m.owes), /* bbs-who: contact and balance due for everyone on the trip (Kevin, Nov 26 2026) */ email: m.email, phone: m.phone, due: !pub.has(m.tripId) ? null : Number(m.owes) > 0 ? Math.max(0, Math.round((Number(m.owes) - (Number(m.paid) || 0)) * 100) / 100) : null });
    out.houses = houses.filter(h => tripIds.has(h.tripId)).map(h => admin ? h : { ...h, totalCost: undefined, rooms: (h.rooms || []).map(r => ({ room: r.room, bed: r.bed, floor: r.floor, guests: r.guests, paidUp: pub.has(h.tripId) && Number(r.owes) > 0 && Number(r.paid) >= Number(r.owes), due: !pub.has(h.tripId) ? null : Number(r.owes) > 0 ? Math.max(0, Math.round((Number(r.owes) - (Number(r.paid) || 0)) * 100) / 100) : null })) });
    out.places = places.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    if (!admin) out.events = out.events.map(e => { const gs = { ...(e.gameSettings || {}) }; delete gs.openItems; return { ...e, gameSettings: gs }; });
  }
  return out;
});

// Admin-only saves. Each collection lists the only fields a page may change.
const EDITABLE = {
  WillettMatches: ['status', 'winnerTeamId', 'result', 'notes'],
  WillettLedger: ['paid', 'method', 'note'],
  TripMembers: ['paid', 'notes', 'room', 'house'],
  Events: ['publicBalances'], // bbs-pubbal: the organizer's tick box - show who owes what to everyone on the trip
  LeTriompheQuestions: ['answer', 'status']
};

export const clientSave = webMethod(Permissions.Anyone, async (orgId, collection, itemId, patch) => {
  const org = await wixData.get('Organizations', orgId, OPTS);
  const v = await viewer();
  if (!org || !isOrgAdmin(org, v)) return { ok: false, error: 'Admins only' };
  const allowed = EDITABLE[collection];
  if (!allowed) return { ok: false, error: 'Not editable here' };
  const item = await wixData.get(collection, itemId, OPTS);
  if (!item) return { ok: false, error: 'Not found' };
  if (item.organizationId && item.organizationId !== orgId) return { ok: false, error: 'Wrong client' };
  const clean = {};
  Object.keys(patch || {}).forEach(k => { if (allowed.includes(k)) clean[k] = patch[k]; });
  if (collection === 'TripMembers' && 'paid' in clean) clean.paid = Number(clean.paid) || 0;
  if (collection === 'Events') { if (!('publicBalances' in clean)) return { ok: false, error: 'Nothing to save' }; clean.publicBalances = clean.publicBalances === true; }
  const updated = await wixData.update(collection, { ...item, ...clean, lastEditedBy: v.email, lastEditedAt: new Date() }, OPTS);
  if (v.owner) await ownerAudit('Edited ' + collection, orgId, itemId + ': ' + Object.keys(clean).join(', '), '');
  return { ok: true, item: updated };
});

// ---------- Client home page (build B6): logo, colours, headline, tagline, about, cover photo, contact and a card per event ----------
// Read with clientHome(orgId). Org admins (isOrgAdmin) change their own page with clientHomeSave(orgId, patch).
const HOME_TEXT = { headline: 120, tagline: 200, about: 4000, contactLine: 300 };
const HOME_LABEL = { headline: 'headline', tagline: 'tagline', about: 'About text', contactLine: 'contact line' };
const HOME_EVENT_FIELDS = ['_id', 'title', 'startDate', 'endDate', 'courseName', 'location', 'format', 'status', 'startType', 'startTime', 'description', 'organizationId', 'logoUrl'];

function _homeColor(v) { const s = String(v || '').trim(); return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : null; }
function _homeUrl(v) { const s = String(v || '').trim(); if (!s) return ''; return (/^https:\/\/[^\s"'<>()]+$/i.test(s) && s.length <= 600) ? s : null; }
function _homeDate(v) { return v instanceof Date ? v.toISOString() : v; }

function _homeView(org) {
  const s = org.settings || {}; const h = s.home || {};
  return {
    org: { _id: org._id, title: org.title, logoUrl: org.logoUrl || '', primaryColor: org.primaryColor || '', accentColor: org.accentColor || '' },
    home: {
      headline: h.headline || org.title || '',
      tagline: (h.tagline !== undefined && h.tagline !== null) ? h.tagline : (s.tagline || ''),
      about: h.about || '', coverPhoto: h.coverPhoto || '', contactLine: h.contactLine || ''
    }
  };
}

export const clientHome = webMethod(Permissions.Anyone, async (orgId) => {
  const org = await wixData.get('Organizations', orgId, OPTS);
  if (!org) return { ok: false, error: 'No client called ' + orgId };
  const v = await viewer();
  if (!v.loggedIn) return { ok: false, error: 'Please sign in to Birdie Board Solutions to see this page.' };
  const admin = isOrgAdmin(org, v);
  const ids = ((org.settings && org.settings.events) || []).map(String);
  const rows = await Promise.all(ids.map(id => wixData.get('Events', id, OPTS).catch(() => null)));
  const events = rows.filter(e => e && (admin || !e.visibility || e.visibility === 'public')).map(e => {
    const o = {};
    HOME_EVENT_FIELDS.forEach(f => { if (e[f] !== undefined && e[f] !== null && e[f] !== '') o[f] = _homeDate(e[f]); });
    const gs = e.gameSettings || {};
    o.host = gs.host || '';
    o.beneficiary = gs.beneficiary || (gs.charity && gs.charity.beneficiary) || '';
    o.titleSponsor = gs.titleSponsor || '';
    return o;
  });
  return { ok: true, ..._homeView(org), viewer: { loggedIn: true, name: v.name, admin }, events };
});

export const clientHomeSave = webMethod(Permissions.Anyone, async (orgId, patch) => {
  const org = await wixData.get('Organizations', orgId, OPTS);
  const v = await viewer();
  if (!org || !isOrgAdmin(org, v)) return { ok: false, error: 'Admins only' };
  const p = patch || {};
  const settings = { ...(org.settings || {}) };
  const home = { ...(settings.home || {}) };
  const next = { ...org };
  const changed = [];
  for (const k of Object.keys(HOME_TEXT)) {
    if (!(k in p)) continue;
    const t = String(p[k] === undefined || p[k] === null ? '' : p[k]).replace(/\r\n/g, '\n').trim();
    if (t.length > HOME_TEXT[k]) return { ok: false, error: 'The ' + HOME_LABEL[k] + ' is too long. Keep it under ' + HOME_TEXT[k] + ' characters.' };
    if (k === 'headline' && !t) return { ok: false, error: 'Your page needs a headline.' };
    if (t !== (home[k] || '')) { home[k] = t; changed.push(k); }
  }
  if ('coverPhoto' in p) {
    const u = _homeUrl(p.coverPhoto);
    if (u === null) return { ok: false, error: 'The cover photo needs a web address that starts with https://' };
    if (u !== (home.coverPhoto || '')) { home.coverPhoto = u; changed.push('coverPhoto'); }
  }
  if ('logoUrl' in p) {
    const u = _homeUrl(p.logoUrl);
    if (u === null) return { ok: false, error: 'The logo needs a web address that starts with https://' };
    if (u !== (org.logoUrl || '')) { next.logoUrl = u; next.logo = u; changed.push('logoUrl'); }
  }
  for (const k of ['primaryColor', 'accentColor']) {
    if (!(k in p)) continue;
    const c = _homeColor(p[k]);
    if (!c) return { ok: false, error: 'Pick a colour like #0b2e1c.' };
    if (c !== String(org[k] || '').toLowerCase()) { next[k] = c; changed.push(k); }
  }
  if (!changed.length) return { ok: true, ..._homeView(org), changed };
  home.editedBy = v.email; home.editedAt = new Date().toISOString();
  settings.home = home; next.settings = settings;
  const saved = await wixData.update('Organizations', next, OPTS);
  if (v.owner) await ownerAudit('Edited client home', orgId, changed.join(', '), '');
  await _consAudit('Edited client home', org, changed.join(', '), v);
  return { ok: true, ..._homeView(saved), changed };
});


// ===== Event pages store (Nov 28 2026) =====
// The full event pages (Willett 2-Man, Ryder Cup, Santa's Revenge, Member-Guest, Golf Trip) and the bars every event
// page carries (sponsors, donations, contests, photos & recap, Clubhouse TV) keep their data in BBSStore as small
// documents addressed by a path:
//   bbsEvents/<eventId>[/...]   an event and its teams etc.: everyone signed in reads; only that event's admins write
//   bbsSetup/<eventId>-...      sealed things such as the draw order: only that event's admins
//   bbsEvents/bbs-<bar>[/...]   a bar's public settings (sponsors, donate, contests, tv, recap, payments, chat):
//                               everyone signed in reads; event admins write
//   bbsSetup/<bar>              a bar's private book (who paid, received marks): event admins only
//   bbsSponsorReqs|bbsGifts|bbsPhotoReqs/<member id>   a person's own request: he and event admins
//   bbsContests/<member id>     a person's own contest claims: everyone signed in reads; he writes his own
// Members' rows, results, scores and money in the other collections are never touched here.
const ST_COLL = 'BBSStore';
// ST_EVENT_ORG: backend/storePages.js
// Organizers Kevin named who are not on the organization's admin list yet (Willett: Michael Willett, Nov 10 2026).
const ST_EXTRA_ADMINS = { 'willett-2man': ['willett2man@outlook.com'] };
const ST_BARS = ['bbs-sponsors', 'bbs-donate', 'bbs-contests', 'bbs-tv', 'bbs-recap', 'bbs-payments', 'bbs-chat', 'bbs-local-rules', 'bbs-extras', 'bbs-checkin'];
const ST_BAR_BOOKS = ['sponsors', 'donations', 'contests', 'payments', 'extras', 'owes', 'auto', 'helperLog'];
const ST_OWN = ['bbsSponsorReqs', 'bbsGifts', 'bbsPhotoReqs', 'bbsContests', 'bbsSubReqs', 'bbsPayClaims', 'bbsExtrasReqs', 'bbsChat', 'bbsRackReplies'];
// Collections everyone signed in can read in full (each person still writes only his own doc).
const ST_OPEN_READ = ['bbsContests', 'bbsChat'];
// Side-game sheets (bbsBets/<sheet id>): everyone signed in reads; whoever made a sheet (or an event admin) changes it.
const ST_SHEETS = ['bbsBets'];
function _stPath(p) {
  const s = String(p || '');
  if (!/^(bbsEvents|bbsSetup|bbsSponsorReqs|bbsGifts|bbsPhotoReqs|bbsContests|bbsSubReqs|bbsPayClaims|bbsExtrasReqs|bbsChat|bbsBets|bbsRackReplies)(\/[A-Za-z0-9_-]{1,80}){1,4}$/.test(s)) throw new Error('Not a store path');
  return s;
}
function _stEvent(p) {
  const seg = p.split('/');
  let ev = seg[1] || '';
  if (seg[0] === 'bbsSetup') ev = ev.replace(/-(r\d+|sealed|draw.*|tv.*)$/, '');
  return ev;
}
function _stId(p) { return p.replace(/\//g, '~'); }
async function _stAdmin(ev, v) {
  if (!v.loggedIn) return false;
  if (v.owner || v.siteAdmin) return true;
  let orgId = ST_EVENT_ORG[ev];
  // A Ryder Cup set up on the board (Dec 31 2026) keeps its page data under cup-<event id>: the event's own group runs it.
  if (!orgId && /^cup-/.test(ev)) { const row = await wixData.get('Events', ev.slice(4), OPTS).catch(() => null); orgId = row && row.organizationId; }
  if (!orgId) return false;
  if ((ST_EXTRA_ADMINS[orgId] || []).includes(v.email)) return true;
  if (orgId === 'sterling-mga') {
    // MGA board: a Members row on the Sterling roster with role admin, board or owner and the same email.
    const rows = await wixData.query('Members').eq('organizationId', 'sterling-mga').hasSome('role', ['admin', 'board', 'owner']).limit(100).find(OPTS).then(r => r.items).catch(() => []);
    if (rows.some(r => String(r.email || '').toLowerCase() === v.email)) return true;
  }
  const org = await wixData.get('Organizations', orgId, OPTS).catch(() => null);
  return isOrgAdmin(org, v);
}
async function _stAnyAdmin(v) {
  if (!v.loggedIn) return false;
  if (v.owner || v.siteAdmin) return true;
  for (const ev of Object.keys(ST_EVENT_ORG)) { if (await _stAdmin(ev, v)) return true; }
  return false;
}
async function _stMemberId() {
  try { const m = await currentMember.getMember(); return m ? m._id : ''; } catch (e) { return ''; }
}
// Who may read / write one path (write = true for set, merge, delete).
async function _stCan(path, write) {
  const p = _stPath(path);
  const v = await viewer();
  if (!v.loggedIn) throw new Error('Please sign in to Birdie Board Solutions.');
  const seg = p.split('/');
  const deny = () => { throw new Error('Only this event’s admins can do that.'); };
  if (ST_OWN.includes(seg[0])) {
    const me = await _stMemberId();
    const mine = !!me && seg[1] === me;
    if (ST_OPEN_READ.includes(seg[0]) && !write) return { p, v };
    if (mine) return { p, v };
    if (await _stAnyAdmin(v)) return { p, v };
    deny();
  }
  if (ST_SHEETS.includes(seg[0])) {
    if (!write) return { p, v };
    const me = await _stMemberId();
    const cur = await wixData.get(ST_COLL, _stId(p), OPTS).catch(() => null);
    if (!cur || (me && cur.ownerId === me) || await _stAnyAdmin(v)) return { p, v, me };
    deny();
  }
  if (seg[0] === 'bbsEvents' && ST_BARS.includes(seg[1])) {
    if (write && !(await _stAnyAdmin(v))) deny();
    return { p, v };
  }
  if (seg[0] === 'bbsSetup' && ST_BAR_BOOKS.includes(seg[1])) {
    if (!(await _stAnyAdmin(v))) deny();
    return { p, v };
  }
  const admin = await _stAdmin(_stEvent(p), v);
  if ((write || seg[0] === 'bbsSetup') && !admin) deny();
  return { p, v, admin };
}
export const storeCanEdit = webMethod(Permissions.Anyone, async (scope) => {
  const v = await viewer();
  if (!v.loggedIn) return false;
  try { return await _stAdmin(_stEvent(_stPath(scope)), v); } catch (e) { return false; }
});
export const storeIsOwner = webMethod(Permissions.Anyone, async () => { const v = await viewer(); return !!v.owner; });
export const storeMe = webMethod(Permissions.Anyone, async () => {
  const v = await viewer();
  return { loggedIn: v.loggedIn, name: v.name, id: v.loggedIn ? await _stMemberId() : '' };
});
export const storeGet = webMethod(Permissions.Anyone, async (path) => {
  const { p } = await _stCan(path, false);
  const it = await wixData.get(ST_COLL, _stId(p), OPTS).catch(() => null);
  const data = it ? (it.data == null ? null : it.data) : null;
  if (cupEventId(p)) return cupOverlay(p, data); // points and money come from the event's set-up, never a second copy on the page
  if (p === 'bbsEvents/bbs-payments') return payOverlay(data); // "Pay" asks for the amount each event is set up with
  return data;
});
export const storeList = webMethod(Permissions.Anyone, async (path, limit) => {
  if (path === 'bbsOrgs') return [];
  if (path === 'portalMembers') {
    // Names only (first, last) for the "Did you mean...?" check; only for someone who runs one of these events.
    const v = await viewer();
    if (!(await _stAnyAdmin(v))) return [];
    const res = await wixData.query('Members').eq('organizationId', 'sterling-mga').limit(1000).find(OPTS).catch(() => ({ items: [] }));
    return res.items.filter(m => m.firstName && m.lastName).map(m => ({ id: m._id, data: { first: m.firstName, last: m.lastName } }));
  }
  const n = Math.max(1, Math.min(1000, Number(limit) || 200));
  const top = String(path || '').split('/')[0];
  if ((ST_OWN.includes(top) || ST_SHEETS.includes(top)) && !String(path).includes('/')) {
    // A whole "own requests" collection: event admins see everyone's; anyone else sees only his own (contest claims: everyone).
    const v = await viewer();
    if (!v.loggedIn) throw new Error('Please sign in to Birdie Board Solutions.');
    const all = ST_OPEN_READ.includes(top) || ST_SHEETS.includes(top) || await _stAnyAdmin(v);
    let q = wixData.query(ST_COLL).eq('parent', top);
    if (!all) q = q.eq('docId', (await _stMemberId()) || '-');
    const res = await q.limit(n).find(OPTS);
    return res.items.map(i => ({ id: i.docId, data: i.data }));
  }
  const { p } = await _stCan(path + '/x', false);
  const parent = p.slice(0, -2);
  const res = await wixData.query(ST_COLL).eq('parent', parent).limit(n).find(OPTS);
  return res.items.map(i => ({ id: i.docId, data: i.data }));
});
function _stItem(p, data, v) {
  const seg = p.split('/');
  return { _id: _stId(p), title: p, path: p, parent: seg.slice(0, -1).join('/'), docId: seg[seg.length - 1], scope: _stEvent(p), data, updatedBy: v.name || v.email };
}
/** Event pages whose settings go in the change record: the page's own document, and the amounts on the Pay sheet. */
const _stLogged = p => { const s = p.split('/'); return s[0] === 'bbsEvents' && s.length === 2 && (s[1] === 'bbs-payments' || !!ST_EVENT_ORG[s[1]]); };
async function _stLog(p, before, after, v) {
  if (!_stLogged(p)) return;
  const doc = p.split('/')[1], by = v.name || v.email || '';
  if (doc !== 'bbs-payments') { await logSetup({ eventId: 'page-' + doc, title: (after && after.name) || doc, organizationId: ST_EVENT_ORG[doc] || '', by, where: ((after && after.name) || 'Event page') + ' Setup', changes: pageDiff((before && before.settings) || {}, (after && after.settings) || {}) }); return; }
  const a = (before && before.events) || {}, b = (after && after.events) || {};
  for (const k of Object.keys(b)) { const page = PAY_PAGE[k]; if (page) await logSetup({ eventId: 'page-' + page, title: 'Pay amounts', organizationId: ST_EVENT_ORG[page] || '', by, where: 'Pay settings', changes: pageDiff({ amount: (a[k] || {}).amount, due: (a[k] || {}).due }, { amount: (b[k] || {}).amount, due: (b[k] || {}).due }) }); }
}
export const storeSet = webMethod(Permissions.Anyone, async (path, data) => {
  const { p, v } = await _stCan(path, true);
  const s = JSON.stringify(data == null ? null : data);
  if (s.length > 400000) throw new Error('That is too big to save.');
  const item = _stItem(p, JSON.parse(s), v);
  if (ST_SHEETS.includes(p.split('/')[0])) { const cur = await wixData.get(ST_COLL, _stId(p), OPTS).catch(() => null); item.ownerId = (cur && cur.ownerId) || (await _stMemberId()); }
  const before = _stLogged(p) || cupEventId(p) ? await wixData.get(ST_COLL, _stId(p), OPTS).catch(() => null) : null;
  if (p === 'bbsEvents/bbs-payments') item.data = await payFollow(item.data);
  if (cupEventId(p)) {
    item.data = await cupFromPage(p, item.data, v.name || v.email); // a number changed on the page's Setup goes to the event, where everything reads it
    await ryderPosted(p, before && before.data, item.data); // first, so a result that can't reach the season points isn't shown as posted
  }
  await wixData.save(ST_COLL, item, OPTS);
  await _stLog(p, before && before.data, item.data, v);
  if (v.owner) { try { await ownerAudit('Saved event page data', ST_EVENT_ORG[_stEvent(p)] || '', p, ''); } catch (e) {} }
  return true;
});
export const storeMerge = webMethod(Permissions.Anyone, async (path, patch) => {
  const { p, v } = await _stCan(path, true);
  const cur = await wixData.get(ST_COLL, _stId(p), OPTS).catch(() => null);
  const data = Object.assign({}, (cur && cur.data) || {}, patch || {});
  if (JSON.stringify(data).length > 400000) throw new Error('That is too big to save.');
  const item = _stItem(p, data, v);
  if (ST_SHEETS.includes(p.split('/')[0])) item.ownerId = (cur && cur.ownerId) || (await _stMemberId());
  if (p === 'bbsEvents/bbs-payments') item.data = await payFollow(item.data);
  if (cupEventId(p)) { item.data = await cupFromPage(p, item.data, v.name || v.email); await ryderPosted(p, cur && cur.data, item.data); }
  await wixData.save(ST_COLL, item, OPTS);
  await _stLog(p, cur && cur.data, item.data, v);
  return true;
});
export const storeDelete = webMethod(Permissions.Anyone, async (path) => {
  const { p } = await _stCan(path, true);
  // Only the event pages' own store documents can be removed here (never members' rows elsewhere).
  await wixData.remove(ST_COLL, _stId(p), OPTS).catch(() => null);
  return true;
});

// Sterling member look-up (Nov 28 2026, Kevin): type part of a name, get Sterling members with their latest
// Handicap Index, so any event or round can add a Sterling golfer without retyping him. For Bill Henry's Rack
// admins it also returns Bill's number for golfers already on his list. Signed-in Sterling members and event admins only.
export const storeSterlingLookup = webMethod(Permissions.Anyone, async (q) => {
  const v = await viewer();
  if (!v.loggedIn) return [];
  const term = String(q || '').trim().toLowerCase().slice(0, 40);
  if (term.length < 2) return [];
  const roster = await wixData.query('Members').eq('organizationId', 'sterling-mga').limit(1000).find(OPTS).then(r => r.items).catch(() => []);
  const isMember = roster.some(m => String(m.email || '').toLowerCase() === v.email);
  if (!isMember && !(await _stAnyAdmin(v))) return [];
  const hits = roster.filter(m => m.firstName && m.lastName && (`${m.firstName} ${m.lastName}`.toLowerCase().includes(term) || String(m.lastName).toLowerCase().startsWith(term))).slice(0, 15);
  const idx = {};
  if (hits.length) {
    const rows = await wixData.query('Handicaps').eq('organizationId', 'sterling-mga').hasSome('memberId', hits.map(m => m._id)).descending('asOf').limit(1000).find(OPTS).then(r => r.items).catch(() => []);
    for (const h of rows) if (!(h.memberId in idx) && h.index != null) idx[h.memberId] = h.index;
  }
  let nums = {}, golf = {};
  if (await _stAdmin('bill-henry-rack', v)) {
    const ev = await wixData.get(ST_COLL, _stId('bbsEvents/bill-henry-rack'), OPTS).catch(() => null);
    const nd = await wixData.get(ST_COLL, _stId('bbsSetup/bill-henry-rack-numbers'), OPTS).catch(() => null);
    golf = (ev && ev.data && ev.data.golfers) || {}; nums = (nd && nd.data && nd.data.nums) || {};
  }
  return hits.map(m => {
    const gid = Object.keys(golf).find(k => golf[k].memberId === m._id);
    return { memberId: m._id, wixMemberId: m.wixMemberId || null, first: m.firstName, last: m.lastName, index: idx[m._id] ?? null, number: gid && nums[gid] != null ? nums[gid] : null };
  });
});


// ===== Charity tournament organizer page (Nov 28 2026) =====
// The organizer page for a charity scramble (first: Sheldra's 2027 Houston Firefighters Charity Golf Classic).
// Reads and writes only Events.gameSettings.charity on that one event. Organizers (the event's org admins and the
// site owner) see and change everything; anyone else sees the event and the sponsor names only.
const CH_KEYS = ['sponsors', 'tiers', 'teams', 'extras', 'extraSales', 'contests', 'donations', 'teamFee', 'playerFee', 'goal', 'fieldTeams', 'checkIn', 'beneficiary', 'notes', 'packages', 'showRaised'];
async function _chLoad(eventId) {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(String(eventId || ''))) throw new Error('Not an event');
  const ev = await wixData.get('Events', eventId, OPTS).catch(() => null);
  if (!ev || !ev.gameSettings || !ev.gameSettings.charity) throw new Error('That event has no charity setup.');
  return ev;
}
async function _chAdmin(ev, v) {
  if (!v.loggedIn) return false;
  if (v.owner || v.siteAdmin) return true;
  const org = await wixData.get('Organizations', ev.organizationId, OPTS).catch(() => null);
  return isOrgAdmin(org, v);
}
function _chDate(d) { try { const x = new Date(d && d.$date ? d.$date : d); return isNaN(x) ? '' : x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }); } catch (e) { return ''; } }
// B114 part 1 (run 0436 Dec 7 2026): sponsor packages on the event page, only when an organizer turned
// packages.show on (Sponsor levels tab, block bbs-pkg). Each level: name, the charity's own price, what's included
// (packages.included[level], typed by the organizer) and how many are left (slots - sponsors at that level), or sold out.
// Nothing else from the setup leaves the server. Off (the default): no packages for visitors.
// B115 (run 0636 Dec 7 2026): raised so far for visitors, only while the organizer's switch showRaised is on.
import { publicRaised } from 'backend/charityRaised';
import { drivesText } from 'backend/drives';
import { ruleLines, formatHowTo } from 'backend/tournamentSheet';
import { formatNote } from 'backend/golfFormats';
function publicPackages(c) {
  const p = c && c.packages;
  if (!p || p.show !== true) return [];
  const inc = (p.included && typeof p.included === 'object') ? p.included : {};
  return (c.tiers || []).filter(t => t && String(t.level || '').trim()).map(t => {
    const level = String(t.level).trim().slice(0, 80);
    const price = Number(t.price); const slots = Number(t.slots);
    const sold = (c.sponsors || []).filter(s => s && s.company && String(s.level || '').trim() === level).length;
    return { level, price: Number.isFinite(price) && price > 0 ? price : null, included: String(inc[level] || '').slice(0, 400),
      left: Number.isFinite(slots) && slots > 0 ? Math.max(0, slots - sold) : null };
  });
}
export const charityGet = webMethod(Permissions.Anyone, async (eventId) => {
  const ev = await _chLoad(eventId);
  const v = await viewer();
  const admin = await _chAdmin(ev, v);
  if (!admin && ev.visibility !== 'public') return { ok: false, error: 'This event is private.' };
  const c = ev.gameSettings.charity || {};
  const event = { id: ev._id, title: ev.title, dateText: _chDate(ev.startDate), startTime: ev.startTime || '', courseName: ev.courseName || '', format: ev.format || '', fieldLimit: ev.fieldLimit || null, startType: ev.startType || '' };
  if (admin) { // B116 piece 2 (run 0636 Dec 7 2026): the rules sheet's lines, from the event's own settings only
    let rules = { drives: '', local: [] };
    try { rules = { drives: drivesText(ev.minDrives), local: ruleLines(ev.details && typeof ev.details === 'object' ? ev.details : {}), howTo: (formatNote(ev) || {}).how || formatHowTo(ev.format) }; } catch (e) { /* keep empty */ }
    try { await _srSyncOnLoad(ev, c); } catch (e) { /* a mark only; never stops the page */ }
    return { ok: true, admin: true, event: { ...event, rules }, charity: c };
  }
  return { ok: true, admin: false, event, charity: { beneficiary: c.beneficiary || '', goal: c.goal || null, sponsors: (c.sponsors || []).filter(s => s && s.company).map(s => ({ company: s.company, level: s.level || '' })), packages: publicPackages(c), raised: publicRaised(c) } };
});
// B115 TV part (run 0836 Dec 10 2026): the Clubhouse TV on /scorecards (block bbs-tvraise in captureApp.js) shows raised
// so far for a charity event, by the same rule as the event page: only while the organizer's switch showRaised is on, and
// for a private event only to its organizers. An event with no charity setup answers {charity:false} (the TV stops asking).
export const charityTvRaised = webMethod(Permissions.Anyone, async (eventId) => {
  let ev;
  try { ev = await _chLoad(eventId); } catch (e) { return { charity: false }; }
  if (ev.visibility !== 'public') { const v = await viewer(); if (!(await _chAdmin(ev, v))) return { charity: true, raised: null, goal: null }; }
  const c = ev.gameSettings.charity || {};
  const raised = publicRaised(c);
  const g = Number(String(c.goal == null ? '' : c.goal).replace(/[$,\s]/g, ''));
  return { charity: true, raised, goal: raised != null && Number.isFinite(g) && g > 0 ? Math.round(g) : null };
});
// B113 piece 4 (run 0436 Dec 7 2026): the organizers' sponsor views. Adds up the event's SponsorViews rows (kept by
// /_functions/sponsorViews from the event page, block bbs-spv) per sponsor and placement, with the sponsor report lines
// (event, date, field size = players signed up, numbers only; never a price). Organizers of the event only; read only.
import { sponsorStats, sponsorReport, PLACEMENT_NAMES } from 'backend/sponsorStats';
export const charitySponsorStats = webMethod(Permissions.Anyone, async (eventId) => {
  const ev = await _chLoad(eventId);
  const v = await viewer();
  if (!(await _chAdmin(ev, v))) throw new Error('Only the event organizers can see sponsor views.');
  const c = ev.gameSettings.charity || {};
  const rows = await all('SponsorViews', 'eventId', ev._id).catch(() => []);
  const stats = sponsorStats(rows, (c.sponsors || []).filter(x => x && x.company));
  const field = (c.teams || []).reduce((n, t) => n + ((t && Array.isArray(t.players)) ? t.players.filter(p => p && p.name).length : 0), 0);
  const report = sponsorReport(stats, { title: ev.title, date: _chDate(ev.startDate), field }, '');
  return { ok: true, stats, report, names: PLACEMENT_NAMES, since: rows.length ? rows.reduce((a, r) => (r.at && (!a || new Date(r.at) < a)) ? new Date(r.at) : a, null) : null };
});
export const charitySave = webMethod(Permissions.Anyone, async (eventId, key, value) => {
  const ev = await _chLoad(eventId);
  const v = await viewer();
  if (!(await _chAdmin(ev, v))) throw new Error('Only the event organizers can change this.');
  const patch = {};
  if (key === '__many') { for (const k of Object.keys(value || {})) { if (CH_KEYS.includes(k)) patch[k] = value[k]; } }
  else if (CH_KEYS.includes(key)) patch[key] = value;
  else throw new Error('Not a setup item');
  delete patch.sponsorRequests; // B114 part 2: sign-ups change only through charitySponsorRequest / charitySponsorAnswer
  const fresh = await wixData.get('Events', eventId, OPTS);
  if (Array.isArray(patch.sponsors)) { // B114 part 2: a screen loaded before a sign-up was confirmed keeps that sponsor
    const fc = (fresh.gameSettings || {}).charity || {};
    if (Array.isArray(fc.sponsorRequests) && fc.sponsorRequests.length) { const k = keepConfirmed(patch.sponsors, fc.sponsorRequests, fc.sponsors); patch.sponsors = k.sponsors; patch.sponsorRequests = k.requests; }
  }
  const s = JSON.stringify(patch);
  if (s.length > 300000) throw new Error('That is too big to save.');
  fresh.gameSettings = { ...(fresh.gameSettings || {}), charity: { ...((fresh.gameSettings || {}).charity || {}), ...JSON.parse(s) } };
  if ('playerFee' in patch) fresh.entryFee = patch.playerFee === '' || patch.playerFee == null ? null : Number(patch.playerFee); // one fee, wherever it is typed (Kevin, Dec 31 2026)
  await wixData.update('Events', fresh, OPTS);
  try { await logSetup({ eventId, title: fresh.title, organizationId: ev.organizationId, by: v.name || 'An organizer', where: 'Organizer page', changes: setupDiff(ev, fresh) }); } catch (e) { console.error('setup log', e && e.message); }
  if (v.owner) { try { await ownerAudit('Charity event setup: ' + Object.keys(patch).join(', '), ev.organizationId || '', eventId, ''); } catch (e) {} }
  if (!v.owner) { const o = await wixData.get('Organizations', String(ev.organizationId || ''), OPTS).catch(() => null); await _consAudit('Charity event setup: ' + Object.keys(patch).join(', '), o, eventId, v); }
  return true;
});


// SBS-004 (Dec 7 2026): the consultant's own home on her consultancy's page (/signature-brand-strategies).
// Answers only the owner (Kevin) or a consultant of orgId (settings.consultants, matched on the Wix member id); anyone else
// gets null and the page stays exactly as today. Brand (same four fields clubBrand gives), how many clients, the next three
// events across her clients (title, date, course, status only), her clients' events for My Events (newest first), and how
// many help requests are new for her clients. Nothing about members, money or other clients.
const CONS_CLIENT_PAGES = { 'hfd-golf-classic': '/hfd-golf-classic' }; // client pages a consultant's client may have
export const consultantHome = webMethod(Permissions.SiteMember, async (orgId) => {
  const v = await viewer();
  if (!v.loggedIn) return null;
  const id = String(orgId || '');
  const org = id ? await wixData.get('Organizations', id, OPTS).catch(() => null) : null;
  if (!org || !Array.isArray((org.settings || {}).consultants)) return null;
  const isCons = !!(v.consultancy && v.consultancy.consultancyId === id);
  if (!v.owner && !isCons) return null;
  const orgs = await all('Organizations');
  const ids = consultantClients(orgs, id);
  const names = {}; orgs.forEach(o => { if (ids.includes(o._id)) names[o._id] = o.title || o._id; });
  let evs = [];
  try { evs = (await wixData.query('Events').hasSome('organizationId', ids).limit(1000).find(OPTS)).items; } catch (e) { evs = []; }
  const linked = Array.isArray((org.settings || {}).events) ? org.settings.events.map(String) : [];
  const missing = linked.filter(x => !evs.some(e => e._id === x));
  if (missing.length) { try { evs = evs.concat((await wixData.query('Events').hasSome('_id', missing).find(OPTS)).items); } catch (e) {} }
  const t = d => { const x = new Date(d && d.$date ? d.$date : d); return isNaN(x) ? 0 : x.getTime(); };
  const one = e => ({ id: e._id, orgId: e.organizationId || id, client: names[e.organizationId] || '', title: e.title || '', startDate: e.startDate || null, course: e.courseName || '', status: e.status || '' });
  const now = Date.now() - 864e5;
  const next = evs.filter(e => t(e.startDate) >= now && !/complete|cancel/i.test(String(e.status || ''))).sort((a, b) => t(a.startDate) - t(b.startDate)).slice(0, 3).map(one);
  const events = evs.slice().sort((a, b) => (t(b.startDate) || 9e15) - (t(a.startDate) || 9e15)).slice(0, 60).map(one);
  let help = 0;
  try { help = (await wixData.query('HelpRequests').hasSome('organizationId', ids).eq('status', 'new').limit(1000).find(OPTS)).items.length; } catch (e) { help = 0; }
  // SBS-005 piece 1: one row per client (not the consultancy itself): logo, name, next event, events count, a status word
  // (same flags as the owner's Clients screen) and admins' names only (never emails). Sorted by next event, undated last.
  const clients = orgs.filter(o => ids.includes(o._id) && o._id !== id).map(o => {
    const mine = evs.filter(e => e.organizationId === o._id), st = o.settings || {};
    const nx = mine.filter(e => t(e.startDate) >= now && !/complete|cancel/i.test(String(e.status || ''))).sort((a, b) => t(a.startDate) - t(b.startDate))[0] || null;
    const flags = []; if (o.status) flags.push(String(o.status)); if (st.hidden) flags.push('hidden');
    const drafts = mine.filter(e => /draft|hidden|private/i.test(String(e.status || ''))).length; if (drafts) flags.push(drafts + ' draft event' + (drafts === 1 ? '' : 's'));
    const admins = (Array.isArray(st.adminList) && st.adminList.length ? st.adminList.map(a => a && a.name) : (st.admins || [])).filter(Boolean).map(String).slice(0, 12);
    const sg = stageOf(o); // DESK-004 step 4: pipeline stage ('' = not set) and next step
    return { id: o._id, title: o.title || o._id, logoUrl: o.logoUrl || o.logo || '', next: nx ? one(nx) : null, eventCount: mine.length, status: flags.join(' · ') || 'active', admins, page: CONS_CLIENT_PAGES[o._id] || '', stage: sg.stage, nextStep: sg.nextStep };
  }).sort((a, b) => (a.next ? t(a.next.startDate) : 9e15) - (b.next ? t(b.next.startDate) : 9e15) || String(a.title).localeCompare(String(b.title)));
  return {
    ok: true, owner: !!v.owner, name: v.name || '',
    brand: { title: org.title || id, logoUrl: org.logoUrl || org.logo || '', primaryColor: org.primaryColor || '', accentColor: org.accentColor || '' },
    clientCount: ids.filter(x => x !== id).length, next, events, help, clients
  };
});

// SBS-004 step 3: My Event Center tile "<consultancy> desk" for a consultant (not the owner: his screens are unchanged).
const CONS_PAGES = { 'signature-brand-strategies': '/signature-brand-strategies' };
export const consultantDesk = webMethod(Permissions.SiteMember, async () => {
  const v = await viewer();
  if (!v.loggedIn || v.owner || !v.consultancy) return null;
  const id = v.consultancy.consultancyId, path = CONS_PAGES[id];
  if (!path) return null;
  const org = await wixData.get('Organizations', id, OPTS).catch(() => null);
  return { id, title: (org && org.title) || v.consultancy.name || id, logoUrl: (org && (org.logoUrl || org.logo)) || '', path };
});

// SBS-005 piece 2 (Dec 7 2026): a client's own screen inside the consultant desk. Owner or a consultant of that client only
// (requireConsultantFor); never the consultancy's own row. What it gives: the client's brand, status word, page (if any),
// admins' names only (never emails), and every event of the client (title, date, course, status, newest first) with
// canCopy (Copy to a new date is the group copy, which charity events do not use: they use Set up / edit event).
// Writes go through the existing group calls (groupAddEvent / groupCopyEvent, which already accept a consultant, SBS-003)
// and each one adds a consultant line to Kevin's owner log (consultantAudit) when the writer is a consultant.
import { groupAddEvent, groupCopyEvent } from 'backend/board.web';
const _isCharityOrg = o => !!o && (/charity/i.test(String(o.type || '')) || (o.settings || {}).kind === 'charity');
async function _consClientCheck(orgId) {
  const id = String(orgId || '');
  if (!/^[a-z0-9-]{1,80}$/i.test(id)) throw new Error('Client not found.');
  const v = await viewer();
  if (!v.loggedIn) throw new Error('Please log in.');
  await requireConsultantFor(id); // throws 'Consultants of this client only.'
  const org = await wixData.get('Organizations', id, OPTS).catch(() => null);
  if (!org) throw new Error('Client not found.');
  if (Array.isArray((org.settings || {}).consultants)) throw new Error('This is your own company, not a client.');
  return { v, org };
}
export const consultantClient = webMethod(Permissions.SiteMember, async (orgId) => {
  try {
    const { v, org } = await _consClientCheck(orgId);
    const st = org.settings || {};
    let evs = [];
    try { evs = (await wixData.query('Events').eq('organizationId', org._id).limit(1000).find(OPTS)).items; } catch (e) { evs = []; }
    const t = d => { const x = new Date(d && d.$date ? d.$date : d); return isNaN(x) ? 0 : x.getTime(); };
    const charity = _isCharityOrg(org);
    const events = evs.slice().sort((a, b) => (t(b.startDate) || 9e15) - (t(a.startDate) || 9e15)).slice(0, 80)
      .map(e => ({ id: e._id, title: e.title || '', startDate: e.startDate || null, course: e.courseName || '', status: e.status || '', canCopy: !charity }));
    const flags = []; if (org.status) flags.push(String(org.status)); if (st.hidden) flags.push('hidden');
    const admins = (Array.isArray(st.adminList) && st.adminList.length ? st.adminList.map(a => a && a.name) : (st.admins || [])).filter(Boolean).map(String).slice(0, 20);
    // SBS-007: the admins she can View as (name + the email on this client's own list; the server checks again on every view-as call)
    const viewAs = (Array.isArray(st.adminList) ? st.adminList : []).filter(a => a && a.email && /^[^@\s]+@[^@\s]+$/.test(String(a.email)) && !/^(sskevin71@gmail\.com|sskevin71@yahoo\.com)$/i.test(String(a.email).trim()) && !/^kevin squyres$/i.test(String(a.name || '').trim()))
      .slice(0, 20).map(a => ({ name: String(a.name || a.email).slice(0, 80), email: String(a.email).trim().toLowerCase() }));
    let proposal = null; // DESK-004 step 3: the saved proposal and its draft (never blocks the client screen)
    try { proposal = await _proposalFor(org, evs, v); } catch (e) { proposal = null; }
    const outreach = outreachList(st.consultOutreach); // DESK-004 step 2b: the sponsor outreach list (desk only, drafts)
    return { ok: true, owner: !!v.owner, org: { id: org._id, title: org.title || org._id, logoUrl: org.logoUrl || org.logo || '', status: flags.join(' · ') || 'active', charity, page: CONS_CLIENT_PAGES[org._id] || '' }, admins, proposal, viewAs, outreach, events };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});
export const consultantClientAddEvent = webMethod(Permissions.SiteMember, async (orgId, patch) => {
  try {
    const { v, org } = await _consClientCheck(orgId);
    const p = patch || {};
    const r = await groupAddEvent(org._id, { title: p.title, startDate: p.startDate || '', course: p.course || '', status: 'draft' });
    await _consAudit('Added event', org, String(p.title || '').slice(0, 120), v);
    return { ok: true, eventId: r && r.eventId };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});
// DESK-004 step 4 (Dec 7 2026): the desk's Pipeline. A consultant (or Kevin) sets a client's stage and next step; owner or a
// consultant of that client only (_consClientCheck, never her own company's row). Saved on the client's Organizations row
// (settings.consultStage); a consultant's save goes in Kevin's owner log. Nothing is sent to anyone.
import { stageOf, cleanStage } from 'backend/pipeline';
export const consultantClientStage = webMethod(Permissions.SiteMember, async (orgId, patch) => {
  try {
    const { v, org } = await _consClientCheck(orgId);
    const cs = cleanStage(patch, v.name || (v.owner ? 'Kevin' : ''));
    const fresh = await wixData.get('Organizations', org._id, OPTS);
    fresh.settings = { ...(fresh.settings || {}), consultStage: cs };
    await wixData.update('Organizations', fresh, OPTS);
    await _consAudit('Pipeline stage', org, cs.stage + (cs.nextStep ? ': ' + cs.nextStep.slice(0, 80) : ''), v);
    return { ok: true, stage: cs.stage, nextStep: cs.nextStep };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});
export const consultantClientCopyEvent = webMethod(Permissions.SiteMember, async (orgId, eventId, newDate) => {
  try {
    const { v, org } = await _consClientCheck(orgId);
    const r = await groupCopyEvent(org._id, String(eventId || ''), String(newDate || ''));
    await _consAudit('Copied event', org, String(eventId || '') + ' to ' + String(newDate || ''), v);
    return { ok: true, eventId: r && r.eventId };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// SBS-006 (Dec 7 2026): Add client from the consultant desk (block bbs-cons1, Add client tile). Owner or a consultant of
// consultancyId only. Makes one Organizations row (runBy her consultancy, hidden, status setup, invites held: nothing is
// sent) and one draft Events row with no date, no prices and no money (rules in backend/addClient.js). Logged to the owner log.
import { clientRows } from 'backend/addClient';
export const consultantAddClient = webMethod(Permissions.SiteMember, async (consultancyId, form) => {
  try {
    const v = await viewer();
    if (!v.loggedIn) throw new Error('Please log in.');
    const id = String(consultancyId || '');
    const org = /^[a-z0-9-]{1,80}$/i.test(id) ? await wixData.get('Organizations', id, OPTS).catch(() => null) : null;
    if (!org || !Array.isArray((org.settings || {}).consultants)) throw new Error('Consultants only.');
    if (!v.owner && !(v.consultancy && v.consultancy.consultancyId === id)) throw new Error('Consultants only.');
    const orgs = await all('Organizations');
    const { org: row, event } = clientRows(form, id, orgs.map(o => o._id), { name: v.name, email: v.owner ? '' : v.email }, OWNER_EMAILS[0], new Date());
    if (orgs.some(o => String(o.title || '').trim().toLowerCase() === row.title.toLowerCase() && String((o.settings || {}).runBy || '') === id)) throw new Error('You already have a client with that name.');
    const made = await wixData.insert('Organizations', row, OPTS);
    let ev = null;
    try { ev = await wixData.insert('Events', event, OPTS); } catch (e) { ev = null; }
    if (!v.owner) await consultantAudit('Added client', made._id, row.title + (ev ? ' (+ draft event)' : ''), '', { wixMemberId: v.memberId, name: v.name });
    return { ok: true, id: made._id, title: made.title, eventId: ev ? ev._id : '' };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// DESK-004 step 1a (Dec 7 2026): the consultants-only Library inside her desk. Read only. Answers Kevin and a consultant of
// this consultancy (orgId must be a consultancy: an Organizations row with settings.consultants); anyone else gets an error.
// Rows: CMS collection ConsultantLibrary filtered on consultancyId (filled in step 1b, K-SBS-9). If the collection is not
// there yet or is empty, the answer says empty and the screen shows 'being moved'. Never public, no page, no sitemap.
import { libraryAccess, libraryAnswer, libraryLoadRows } from 'backend/consLibrary';
export const consultantLibrary = webMethod(Permissions.SiteMember, async (orgId, opts) => {
  try {
    const v = await viewer();
    const id = String(orgId || '');
    const org = /^[a-z0-9-]{1,80}$/i.test(id) ? await wixData.get('Organizations', id, OPTS).catch(() => null) : null;
    libraryAccess({ loggedIn: v.loggedIn, owner: !!v.owner, consultancyId: v.consultancy && v.consultancy.consultancyId }, id, !!org && Array.isArray((org.settings || {}).consultants));
    let rows = [];
    try {
      let res = await wixData.query('ConsultantLibrary').eq('consultancyId', id).limit(1000).find(OPTS);
      rows = res.items;
      while (res.hasNext() && rows.length < 10000) { res = await res.next(); rows = rows.concat(res.items); }
    } catch (e) { rows = []; } // collection not made yet (step 1b)
    return libraryAnswer(rows, opts || {});
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// DESK-004 step 1b (K-SBS-9, Kevin approved Dec 8 2026): Kevin loads the desk's Library file on the Library screen, one part
// (up to 300 rows) a call. Kevin (the owner) only; the company must be a consultancy. Rows are saved by a fixed _id
// (backend/consLibrary libRowId), so loading the same file twice saves the same rows over themselves and adds nothing.
// Admin-only collection, read through consultantLibrary only. Nothing here contacts anyone.
export const consultantLibraryLoad = webMethod(Permissions.SiteMember, async (orgId, rows) => {
  try {
    const v = await viewer();
    if (!v.loggedIn || !v.owner) throw new Error('Only Kevin can load the Library file.');
    const id = String(orgId || '');
    const org = /^[a-z0-9-]{1,80}$/i.test(id) ? await wixData.get('Organizations', id, OPTS).catch(() => null) : null;
    if (!org || !Array.isArray((org.settings || {}).consultants)) throw new Error('The Library belongs to a consulting company.');
    const p = libraryLoadRows(rows, id);
    let inserted = 0, updated = 0, failed = 0;
    if (p.rows.length) {
      const r = await wixData.bulkSave('ConsultantLibrary', p.rows, OPTS);
      inserted = r.inserted || 0; updated = r.updated || 0; failed = (r.errors || []).length;
    }
    return { ok: true, inserted, updated, failed, skipped: p.skipped, kinds: p.kinds };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// B114 part 2 (Kevin, Dec 8 2026): sponsor sign-up on the charity event page. A visitor picks a package the organizers
// show (packages.show on, not sold out) and sends company, contact name, email, phone (optional) and a note. Kept on the
// event as gameSettings.charity.sponsorRequests (status new). Organizers Confirm (a sponsor at that level, not paid) or
// Decline. Nothing is charged, nothing is emailed or texted to anyone (hard rule); the organizers answer the company themselves.
import { cleanRequest, addRequest, answerRequest, keepConfirmed } from 'backend/sponsorRequest';
const _srId = () => 'sr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function _srSyncOnLoad(ev, c) {
  const reqs = Array.isArray(c.sponsorRequests) ? c.sponsorRequests : [];
  const ids = new Set((c.sponsors || []).map(x => x && String(x.id || '')));
  if (!reqs.some(r => r && r.status === 'confirmed' && r.sponsorId && !r.synced && ids.has(String(r.sponsorId)))) return;
  const fresh = await wixData.get('Events', ev._id, OPTS);
  const fc = (fresh.gameSettings || {}).charity || {};
  const fids = new Set((fc.sponsors || []).map(x => x && String(x.id || '')));
  fc.sponsorRequests = (fc.sponsorRequests || []).map(r => (r && r.status === 'confirmed' && r.sponsorId && fids.has(String(r.sponsorId))) ? { ...r, synced: true } : r);
  fresh.gameSettings = { ...(fresh.gameSettings || {}), charity: fc };
  await wixData.update('Events', fresh, OPTS);
}
export const charitySponsorRequest = webMethod(Permissions.Anyone, async (eventId, form) => {
  try {
    const ev = await _chLoad(eventId);
    if (ev.visibility !== 'public') throw new Error('This event is private.');
    const fresh = await wixData.get('Events', ev._id, OPTS);
    const c = (fresh.gameSettings || {}).charity || {};
    const req = cleanRequest(form, publicPackages(c), Date.now(), _srId());
    const a = addRequest(c.sponsorRequests, req);
    if (!a.repeat) {
      fresh.gameSettings = { ...(fresh.gameSettings || {}), charity: { ...c, sponsorRequests: a.list } };
      await wixData.update('Events', fresh, OPTS);
    }
    return { ok: true, level: a.req.level, company: a.req.company, repeat: a.repeat };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});
export const charitySponsorAnswer = webMethod(Permissions.Anyone, async (eventId, reqId, action) => {
  try {
    const ev = await _chLoad(eventId);
    const v = await viewer();
    if (!(await _chAdmin(ev, v))) throw new Error('Only the event organizers can answer sponsor sign-ups.');
    const fresh = await wixData.get('Events', ev._id, OPTS);
    const c = (fresh.gameSettings || {}).charity || {};
    const r = answerRequest(c.sponsorRequests, c.sponsors, c.tiers, reqId, String(action || ''), v.name || v.email || '', Date.now(), 'sp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    fresh.gameSettings = { ...(fresh.gameSettings || {}), charity: { ...c, sponsorRequests: r.list, sponsors: r.sponsors } };
    await wixData.update('Events', fresh, OPTS);
    const what = 'Sponsor sign-up ' + r.req.status + ': ' + r.req.company + ' (' + r.req.level + ')';
    if (v.owner) { try { await ownerAudit(what, ev.organizationId || '', ev._id, ''); } catch (e) {} }
    else { const o = await wixData.get('Organizations', String(ev.organizationId || ''), OPTS).catch(() => null); await _consAudit(what, o, ev._id, v); }
    return { ok: true, request: r.req, sponsors: r.sponsors, requests: r.list };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// DESK-004 step 3 (Kevin, Dec 8 2026, K-SBS-10): the desk's proposal and agreement draft on a consultant's client screen.
// Saved on the client's Organizations row as settings.consultProposal (fee, deposit, dates, services, the event's
// technology fee per golfer / minimum / cap / covering sponsor, payment route). The draft text is the desk's own
// (backend/proposal.js proposalText): the client's next event (else its newest), the consultancy's name, tagline and
// published contact line. Drafts only: nothing is sent. 'I sent it today' records the date; a client at 'Lead' moves to
// 'Proposal sent' (as on the desk). Owner or a consultant of that client only (_consClientCheck).
import { propOf, cleanProposal, proposalText, SERVICES, ROUTES } from 'backend/proposal';
async function _proposalFor(org, evs, v) {
  const st = org.settings || {};
  const t = d => { const x = new Date(d && d.$date ? d.$date : d); return isNaN(x) ? 0 : x.getTime(); };
  const now = Date.now();
  const list = (evs || []).filter(e => e && e.status !== 'cancelled');
  const next = list.filter(e => t(e.startDate) >= now - 864e5).sort((a, b) => t(a.startDate) - t(b.startDate))[0]
    || list.slice().sort((a, b) => (t(b.startDate) || 0) - (t(a.startDate) || 0))[0] || null;
  const cid = String(st.runBy || (v.consultancy && v.consultancy.consultancyId) || '');
  const co = /^[a-z0-9-]{1,80}$/i.test(cid) ? await wixData.get('Organizations', cid, OPTS).catch(() => null) : null;
  const home = (co && co.settings && co.settings.home) || {};
  const brand = { name: co ? (co.title || '') : '', tagline: home.tagline || (co && co.settings && co.settings.tagline) || '', phone: '', email: String(home.contactLine || '').slice(0, 160) };
  const ch = next && next.gameSettings && next.gameSettings.charity || {};
  const event = next ? { title: next.title || '', date: next.startDate || null, course: next.courseName || '', format: next.format || '', fieldSize: Number(next.fieldLimit) || null, cause: ch.beneficiary || '' } : {};
  const p = propOf(st.consultProposal);
  const today = new Date(now).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  const d = proposalText({ brand, org: org.title || org._id, event, proposal: p, today });
  return { saved: p, hasSaved: !!st.consultProposal, text: d.text, tech: d.tech, golfers: d.golfers, eventTitle: event.title || '', services: SERVICES, routes: ROUTES };
}
export const consultantClientProposal = webMethod(Permissions.SiteMember, async (orgId, patch, sent) => {
  try {
    const { v, org } = await _consClientCheck(orgId);
    const fresh = await wixData.get('Organizations', org._id, OPTS);
    const st = fresh.settings || {};
    const p = cleanProposal(patch == null ? st.consultProposal : patch, v.name || (v.owner ? 'Kevin' : ''));
    if (sent === true) p.sentAt = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
    else if (sent === false) p.sentAt = '';
    else p.sentAt = propOf(st.consultProposal).sentAt;
    const upd = { ...st, consultProposal: p };
    if (sent === true && st.consultStage && st.consultStage.stage === 'lead') upd.consultStage = { ...st.consultStage, stage: 'proposal', nextStep: 'Follow up for a signature', at: new Date().toISOString(), by: String(v.name || '').slice(0, 80) };
    fresh.settings = upd;
    await wixData.update('Organizations', fresh, OPTS);
    await _consAudit(sent === true ? 'Proposal marked sent' : sent === false ? 'Proposal sent date undone' : 'Proposal saved', org, p.fee !== '' ? 'fee ' + p.fee : '', v);
    let evs = [];
    try { evs = (await wixData.query('Events').eq('organizationId', org._id).limit(1000).find(OPTS)).items; } catch (e) { evs = []; }
    return { ok: true, proposal: await _proposalFor(fresh, evs, v), stage: (upd.consultStage || {}).stage || '' };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// DESK-004 step 2, second half (Dec 9 2026, SBS queue): the sponsor outreach list. From the Library's Sponsors & donors tab a
// consultant (or Kevin) adds a sponsor to one client's list; on that client's screen she can take it off again. Owner or a
// consultant of that client only (_consClientCheck), and the sponsor must be a Library row of the consultancy that runs the
// client (read on the server by its id; the line is made here, never from what the page sends). Kept on the client's
// Organizations row (settings.consultOutreach), shown only on her desk. Nothing is ever sent to anyone.
import { outreachLine, outreachList, outreachAdd, outreachRemove } from 'backend/outreach';
export const consultantClientOutreach = webMethod(Permissions.SiteMember, async (orgId, action, libId) => {
  try {
    const { v, org } = await _consClientCheck(orgId);
    const lid = String(libId || '');
    if (!/^[A-Za-z0-9_-]{1,200}$/.test(lid)) throw new Error('Sponsor not found.');
    const fresh = await wixData.get('Organizations', org._id, OPTS);
    const st = fresh.settings || {};
    let list, line = null;
    if (action === 'add') {
      const cid = String(st.runBy || (v.consultancy && v.consultancy.consultancyId) || '');
      const co = /^[a-z0-9-]{1,80}$/i.test(cid) ? await wixData.get('Organizations', cid, OPTS).catch(() => null) : null;
      libraryAccess({ loggedIn: v.loggedIn, owner: !!v.owner, consultancyId: v.consultancy && v.consultancy.consultancyId }, cid, !!co && Array.isArray((co.settings || {}).consultants));
      const row = await wixData.get('ConsultantLibrary', lid, OPTS).catch(() => null);
      if (!row || String(row.consultancyId || '') !== cid) throw new Error('Sponsor not found in your Library.');
      line = outreachLine(row);
      list = outreachAdd(st.consultOutreach, line, v.name || (v.owner ? 'Kevin' : ''));
    } else if (action === 'remove') {
      list = outreachRemove(st.consultOutreach, lid);
    } else throw new Error('Unknown action.');
    fresh.settings = { ...st, consultOutreach: list };
    await wixData.update('Organizations', fresh, OPTS);
    await _consAudit(action === 'add' ? 'Outreach list: added' : 'Outreach list: removed', org, line ? line.name : lid.slice(0, 120), v);
    return { ok: true, outreach: list, name: line ? line.name : '' };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});
