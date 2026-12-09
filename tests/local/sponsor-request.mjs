// B114 part 2 (Dec 9 2026): sponsor sign-up rules (src/backend/sponsorRequest.js). Made-up data only.
//   node tests/local/sponsor-request.mjs
import { openLevels, cleanRequest, addRequest, answerRequest, keepConfirmed, REQ_MAX_NEW } from '../../src/backend/sponsorRequest.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const err = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
const PK = [{ level: 'Title', price: 5000, left: 0 }, { level: 'Birdie', price: 400, left: 3 }, { level: 'In kind', price: null, left: null }];
const TI = [{ level: 'Title', price: 5000, slots: 1 }, { level: 'Birdie', price: 400, slots: 4 }, { level: 'In kind' }];
const F = { level: 'Birdie', company: '  Sample  Roofing ', contact: 'Pat Sample', email: 'Pat@Example.com', phone: '555-0100', note: 'Hole 7\nplease' };
ok(openLevels(PK).join() === 'Birdie,In kind', 'open levels: sold out left out');
const r = cleanRequest(F, PK, Date.UTC(2026, 11, 9), 'r1');
ok(r.company === 'Sample Roofing' && r.email === 'pat@example.com' && r.status === 'new' && r.level === 'Birdie' && r.note === 'Hole 7\nplease' && r.at === '2026-12-09T00:00:00.000Z', 'clean: trims, lower-case email, status new');
ok(/still open/.test(err(() => cleanRequest({ ...F, level: 'Title' }, PK))), 'sold-out level refused');
ok(/still open/.test(err(() => cleanRequest({ ...F, level: 'Nope' }, PK))), 'unknown level refused');
ok(/still open/.test(err(() => cleanRequest(F, []))), 'packages off (none shown): refused');
ok(/company/.test(err(() => cleanRequest({ ...F, company: ' ' }, PK))) && /name of the person/.test(err(() => cleanRequest({ ...F, contact: '' }, PK))) && /email/.test(err(() => cleanRequest({ ...F, email: 'x@y' }, PK))) && /phone/.test(err(() => cleanRequest({ ...F, phone: 'call me' }, PK))), 'company, contact, email and phone checked');
ok(err(() => cleanRequest({ ...F, website: 'http://spam' }, PK)) === 'Thank you.', 'honeypot box filled: not kept');
ok(cleanRequest({ ...F, company: 'x'.repeat(500), note: 'y'.repeat(900) }, PK).company.length === 120 && cleanRequest({ ...F, note: 'y'.repeat(900) }, PK).note.length === 400, 'lengths capped');
let a = addRequest([], r); ok(a.list.length === 1 && !a.repeat, 'add: kept');
const a2 = addRequest(a.list, { ...r, id: 'r2', company: 'SAMPLE ROOFING' }); ok(a2.repeat && a2.list.length === 1 && a2.req.id === 'r1', 'add: same company, level and email waiting: kept once');
const many = []; for (let i = 0; i < REQ_MAX_NEW; i++) many.push({ ...r, id: 'm' + i, email: i + '@example.com' });
ok(/many sign-ups/.test(err(() => addRequest(many, { ...r, id: 'x', email: 'new@example.com' }))), 'add: too many waiting refused');
const sp0 = [{ id: 's0', company: 'Old Co', level: 'Birdie', paid: true }];
const c = answerRequest(a.list, sp0, TI, 'r1', 'confirm', 'Sample Organizer', Date.UTC(2026, 11, 9), 'sp1');
ok(c.sponsors.length === 2 && c.sponsors[1].company === 'Sample Roofing' && c.sponsors[1].level === 'Birdie' && c.sponsors[1].amount === 400 && c.sponsors[1].paid === false && c.sponsors[1].email === 'pat@example.com' && c.sponsors[1].id === 'sp1', 'confirm: a sponsor at that level, the level price, not paid');
ok(c.req.status === 'confirmed' && c.req.sponsorId === 'sp1' && c.req.answeredBy === 'Sample Organizer' && a.list[0].status === 'new' && sp0.length === 1, 'confirm: request marked, inputs not changed');
ok(/already confirmed/.test(err(() => answerRequest(c.list, c.sponsors, TI, 'r1', 'confirm'))), 'answered twice refused');
const d = answerRequest(a.list, sp0, TI, 'r1', 'decline', 'Sample Organizer');
ok(d.req.status === 'declined' && d.sponsors.length === 1, 'decline: no sponsor added');
ok(/not on this event/.test(err(() => answerRequest(a.list, sp0, TI, 'zz', 'confirm'))) && /Confirm or decline/.test(err(() => answerRequest(a.list, sp0, TI, 'r1', 'delete'))), 'unknown request or action refused');
// A screen loaded before the confirm saves its old list: the confirmed sponsor is put back once; after a save carries it, a delete sticks
const k1 = keepConfirmed(sp0, c.list, c.sponsors);
ok(k1.back === 1 && k1.sponsors.map(x => x.id).join() === 's0,sp1' && !k1.requests[0].synced, 'stale save: confirmed sponsor kept');
const k2 = keepConfirmed(c.sponsors, c.list, c.sponsors);
ok(k2.back === 0 && k2.requests[0].synced === true, 'save that carries it: marked synced');
const k3 = keepConfirmed(sp0, k2.requests, c.sponsors);
ok(k3.back === 0 && k3.sponsors.length === 1, 'after synced: the organizers can delete it');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
