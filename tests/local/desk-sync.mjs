// DESK-003 step 2 (Dec 7 2026): merge rules of src/backend/deskSync.js (desk export -> live rows): empty filled, richer list wins
// only over the untouched starter levels, live edits kept, no contact fields. Also checks the real packet in data/sbs.
// usage: node tests/local/desk-sync.mjs
import fs from 'node:fs';
import { mergeHfd, mergeBrand, deskTiers, tiersUntouched } from '../../src/backend/deskSync.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const packet = JSON.parse(fs.readFileSync(new URL('../../data/sbs/hfd-2027-packet.json', import.meta.url), 'utf8'));
const brand = JSON.parse(fs.readFileSync(new URL('../../data/sbs/brand.json', import.meta.url), 'utf8'));
const START = ['Title', 'Presenting', 'Eagle', 'Birdie', 'Par', 'Hole', 'Cart', 'Beverage', 'Lunch', 'In-kind'].map((l, i) => ({ level: l, price: null, slots: i ? null : 1 }));
const live = () => ({ _id: '2027-hfd-golf-classic', description: '', format: '4-person scramble', fieldLimit: 144, startDate: { $date: '2027-05-17T12:00:00Z' }, courseName: 'Sterling Country Club',
  gameSettings: { titleSponsor: 'American Fire Systems', host: 'Fire Outreach of Houston', charity: { tiers: START.map(t => ({ ...t })), extras: [], contests: [], beneficiary: 'Houston Firefighters Protection Fund', fieldTeams: 36,
    sponsors: [{ company: 'American Fire Systems', level: 'Title', email: '', phone: '', contact: '', paid: false, amount: null }] } } });
const r = mergeHfd(live(), packet), c = r.gameSettings.charity;
ok(c.tiers.length === 17 && c.tiers[0].level === 'Title' && c.tiers[1].level === 'Gold Sponsor' && c.tiers[1].price === 7500 && c.tiers[1].slots === 1 && /8 players/.test(c.tiers[1].perks), 'starter levels (no prices) replaced by the desk\'s 17; Title keeps the live name its sponsor uses');
ok(c.tiers.every(t => t.price === null || t.price > 0) && c.tiers.find(t => /Hospitality/.test(t.level)).price === null, 'blank desk prices stay blank (never 0)');
ok(!/Birdie Board Solutions/i.test(JSON.stringify(c.tiers)) && /live leaderboard/.test(c.tiers.find(t => /Scoring/.test(t.level)).perks), 'a desk line about the Birdie Board Solutions fee is left out (hard rule)');
ok(c.tierNote === '2026 prices · 2027 prices to confirm', 'price note kept with the levels');
ok(c.pastSponsors.length === 14 && c.pastSponsors.every(s => Object.keys(s).join() === 'company,tier'), '14 past sponsors, names and tier only');
ok(c.extras.length === 5 && c.extras.every(x => x.price === null), '5 extras, no prices');
ok(c.inclusions.length === 5 && c.sources.length === 7, 'inclusions and sources');
ok(c.sponsors.length === 1 && c.sponsors[0].company === 'American Fire Systems' && c.sponsors[0].level === 'Title', 'live sponsors untouched');
ok(c.beneficiary === 'Houston Firefighters Protection Fund' && c.fieldTeams === 36 && r.gameSettings.titleSponsor === 'American Fire Systems', 'live values kept');
ok(r.eventPatch.description && /Houston Firefighters Protection Fund/.test(r.eventPatch.description) && !('format' in r.eventPatch) && !('fieldLimit' in r.eventPatch), 'empty description filled; format and field size kept');
ok(r.notes.length === 0, 'date and course agree (nothing to report)');
const txt = JSON.stringify(r);
ok(!/@[a-z0-9-]+\.[a-z]/i.test(txt.replace(/"email":""/g, '')) && !/\(\d{3}\)\s?\d{3}-\d{4}|\b\d{3}-\d{3}-\d{4}\b/.test(txt), 'no contact details in what is written');
// live edits kept
const ed = live(); ed.gameSettings.charity.tiers[2].price = 2500; ed.description = 'Typed by Sheldra'; ed.gameSettings.charity.extras = [{ name: 'Mulligans', price: 20 }]; ed.gameSettings.charity.pastSponsors = [{ company: 'Typed', tier: '' }];
const r2 = mergeHfd(ed, packet);
ok(r2.gameSettings.charity.tiers.length === 10 && r2.gameSettings.charity.tiers[2].price === 2500, 'levels with a price typed on the site are kept');
ok(r2.gameSettings.charity.extras.length === 1 && r2.gameSettings.charity.extras[0].price === 20 && r2.gameSettings.charity.pastSponsors.length === 1 && !('description' in r2.eventPatch), 'typed extras, past sponsors and description kept');
const again = mergeHfd(Object.assign(live(), { description: r.eventPatch.description, gameSettings: r.gameSettings }), packet);
ok(again.changes.length === 0, 'a second run changes nothing');
ok(tiersUntouched([]) && tiersUntouched(START) && !tiersUntouched([{ level: 'A', perks: 'x' }]), 'tiersUntouched');
ok(deskTiers([{ name: 'Hole Sponsor', price: '', qty: '' }], []).map(t => JSON.stringify(t)).join() === '{"level":"Hole Sponsor","price":null,"slots":null,"perks":""}', 'deskTiers blank fields');
const d1 = mergeHfd(Object.assign(live(), { startDate: { $date: '2027-05-10T12:00:00Z' }, courseName: 'Pine Forest' }), packet);
ok(d1.notes.length === 2 && /2027-05-10/.test(d1.notes[0]), 'a different date / course on the site is reported, never changed');
const b0 = mergeBrand({ primaryColor: '#0b2e1c', accentColor: '#c49a52', settings: { home: { tagline: 'Strategic communications · Public relations · Events' } } }, brand);
ok(b0.changes.length === 0, 'SBS row already has tagline and colours: nothing to write');
const b1 = mergeBrand({ settings: { home: { headline: 'X' } } }, brand);
ok(b1.changes.join() === 'settings.home.tagline,primaryColor,accentColor' && b1.patch.settings.home.headline === 'X' && b1.patch.primaryColor === '#0b2e1c', 'empty tagline and colours filled, other home fields kept');
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
