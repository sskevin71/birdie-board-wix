// Checks src/backend/mgaTemplate.js (the Sterling MGA build as the template for the next MGA; Kevin Dec 16 2026). Made-up data.
// usage: node tests/local/mga-template.mjs
import { MGA_FEATURES, MGA_DEFAULTS, MGA_ASK, mgaSlug, newMgaRow, mgaSettings } from '../../src/backend/mgaTemplate.js';
import fs from 'fs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const err = f => { try { f(); return ''; } catch (e) { return e.message; } };
ok(MGA_FEATURES.length >= 15 && MGA_FEATURES.every(f => f.area && f.name && f.where), 'feature list: ' + MGA_FEATURES.length + ' features, each with area and page');
const txt = JSON.stringify([MGA_FEATURES, MGA_DEFAULTS, MGA_ASK]);
ok(!/sterling|kurt|lilley|joaquina|mgasccinfo|dining room|canyon grill|@gmail/i.test(txt.replace(/"template":"sterling-mga"/, '')), 'no Sterling names, people, addresses or rules text in the template');
ok(mgaSlug('Sample Country Club', []) === 'sample-country-club-mga' && mgaSlug('Sample LGA', []) === 'sample-lga' && mgaSlug('Sample CC MGA', ['sample-cc-mga']) === 'sample-cc-mga-2', 'ids end in -mga and never clash');
const r = newMgaRow({ name: 'Sample Country Club MGA', clubName: 'Sample Country Club', boardEmail: 'Board@Example.org', homeCourse: 'courses:sample-cc', primaryColor: '#123456', admins: [{ name: 'Sample President', email: 'pres@example.org' }, { name: 'Dup', email: 'PRES@example.org' }] }, ['sterling-mga'], 'owner@example.org', new Date('2026-12-16T21:00:00Z'));
ok(r._id === 'sample-country-club-mga' && r.type === 'MGA/LGA' && r.rosterLogin === true && r.status === 'setup' && r.homeCourse === 'sample-cc' && r.primaryColor === '#123456' && r.accentColor === '#C9A227', 'the new row is an MGA with roster log-in, in set-up, on its home course');
ok(r.settings.testMode === true && r.settings.hidden === true && r.settings.boardEmail === 'board@example.org' && r.settings.askBoardEmail === 'board@example.org' && r.settings.clubName === 'Sample Country Club', 'starts in test mode, hidden, with its own board email and club name');
ok(r.settings.flightTargetSize === 12 && r.settings.handicapLock === 'tuesday' && r.settings.scorecard.w === 4.25 && r.settings.template === 'sterling-mga', 'carries the Sterling working rules as defaults');
ok(r.settings.adminList.length === 2 && r.settings.adminList[1].inviteStatus.startsWith('hold') && r.settings.adminList[0].email === 'owner@example.org', 'board list: owner + one admin (duplicate dropped), invites held');
r.settings.scorecard.w = 9; ok(MGA_DEFAULTS.scorecard.w === 4.25, 'a new row never changes the template');
ok(/name/.test(err(() => newMgaRow({}))) && /board email/.test(err(() => newMgaRow({ name: 'Sample MGA', clubName: 'Sample CC', boardEmail: 'nope' }))) && /email for/.test(err(() => newMgaRow({ name: 'Sample MGA', clubName: 'Sample CC', boardEmail: 'a@b.org', admins: [{ name: 'X', email: 'bad' }] }))), 'plain-words reasons for a bad form');
const m = mgaSettings({ settings: { flightTargetSize: 10, scorecard: { paper: 'legal' }, testMode: false } });
ok(m.flightTargetSize === 10 && m.scorecard.paper === 'legal' && m.scorecard.w === 4.25 && m.testMode === false && m.tieRule === 'playoff', 'an MGA\'s own settings win field by field over the defaults');
ok(mgaSettings(null).competitionPar === 72, 'no settings: the defaults');
const doc = fs.readFileSync(new URL('../../docs/mga-template.md', import.meta.url), 'utf8');
ok(MGA_ASK.every(a => doc.includes(a.label)), 'docs/mga-template.md lists every set-up question');
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
