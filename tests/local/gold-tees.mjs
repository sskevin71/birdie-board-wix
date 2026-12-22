// Checks src/backend/goldTees.js (P1 item 6 part 2, Dec 5 2026). usage: node tests/local/gold-tees.mjs
import { goldOfferDue, teeChoices, birthdayAt, ageOn, goldOfferDraft, goldEmailDue } from '../../src/backend/goldTees.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = { y: 2026, m: 12, d: 5 };
ok(birthdayAt('1961-12-19', 65) === '2026-12-19', '65th birthday date');
ok(birthdayAt('1960-02-29', 65) === '2025-03-01', 'Feb 29 birthday lands on Mar 1 in a common year');
ok(ageOn('1961-12-05', T) === 65 && ageOn('1961-12-06', T) === 64, 'age turns on the birthday itself');
let d = goldOfferDue({ birthdate: '1961-12-25' }, T); ok(d && d.days === 20 && d.turns65 === '2026-12-25', 'due exactly 20 days before 65 (SA-14)');
ok(!goldOfferDue({ birthdate: '1961-12-26' }, T), 'not due 21 days before');
ok(goldOfferDue({ birthdate: '1961-12-19' }, T), 'still due 14 days before');
ok(goldOfferDue({ birthdate: '1961-11-25' }, T), 'still due after the birthday until answered (turned 65 Nov 25)');
ok(!goldOfferDue({ birthdate: '1961-11-20' }, T), 'not listed when he was 65 more than two weeks before the list started');
ok(!goldOfferDue({ birthdate: '1961-12-10', chosenTee: 'Gold' }, T), 'not due when already on Gold');
ok(!goldOfferDue({ birthdate: '1961-12-10', goldOffer: { answer: 'no' } }, T), 'not due once answered');
ok(!goldOfferDue({ birthdate: '1961-12-10', active: false }, T), 'not due for an inactive member');
ok(!goldOfferDue({}, T), 'no birthday, no offer');
ok(goldOfferDue({ birthdate: '1962-12-10' }, { y: 2027, m: 12, d: 1 }), 'a year later the next class turns up');
ok(JSON.stringify(teeChoices({ birthdate: '1970-01-01' }, T)) === '["White"]', 'under 65: White only');
ok(JSON.stringify(teeChoices({ birthdate: '1961-12-10' }, T)) === '["White","Gold"]', 'two weeks before 65: Gold may be picked');
ok(JSON.stringify(teeChoices({ birthdate: '1961-12-25' }, T)) === '["White","Gold"]' && JSON.stringify(teeChoices({ birthdate: '1961-12-26' }, T)) === '["White"]', '20 days before 65: Gold may be picked, 21 not (SA-14)');
for (const b of ['1961-12-25', '1961-12-15', '1961-12-05']) { const e = goldEmailDue({ birthdate: b, email: 'a@b.co' }, T), o = goldOfferDue({ birthdate: b }, T), c = teeChoices({ birthdate: b }, T).includes('Gold'); ok(!!e === !!o && !!o === c, 'email, board line and Gold choice open together (' + b + ')'); }
ok(JSON.stringify(teeChoices({ birthdate: '1940-01-01' }, T)) === '["White","Gold","Red"]', '80+: Red too');
ok(JSON.stringify(teeChoices({}, T)) === '["White"]', 'no birthday: White');
ok(JSON.stringify(teeChoices({ chosenTee: 'Blue' }, T)) === '["White","Blue"]', 'his current tee is always offered');
const dr = goldOfferDraft({ firstName: 'Sam', nickname: '' }, '2026-12-19', 'Sterling Country Club MGA');
ok(/Hi Sam/.test(dr.text) && /Saturday, December 19, 2026/.test(dr.text) && /gold tees/.test(dr.subject), 'draft names him and the day');
// SA-7 (Kevin, Dec 18 2026): the member's own email, 20 days before 65, once
const M = { birthdate: '1961-12-25', email: 'sam@example.com' };
let g = goldEmailDue(M, T); ok(g && g.days === 20 && g.turns65 === '2026-12-25', 'email due exactly 20 days before 65');
ok(!goldEmailDue({ ...M, birthdate: '1961-12-26' }, T), 'not due 21 days before');
ok(goldEmailDue({ ...M, birthdate: '1961-12-05' }, T) && !goldEmailDue({ ...M, birthdate: '1961-12-04' }, T), 'due on the birthday itself, not after');
ok(!goldEmailDue({ ...M, goldOffer: { emailedFor: '2026-12-25' } }, T), 'sent once per 65th birthday');
ok(!goldEmailDue({ ...M, goldOffer: { answer: 'yes' } }, T) && !goldEmailDue({ ...M, chosenTee: 'Gold' }, T) && !goldEmailDue({ ...M, active: false }, T), 'not after the board answered, on Gold already, or inactive');
ok(!goldEmailDue({ birthdate: '1961-12-25' }, T) && !goldEmailDue({ ...M, email: 'not an address' }, T), 'no email address: nothing sent');
const de = goldOfferDraft({ firstName: 'Sam' }, '2026-12-25', 'Sterling Country Club MGA', 'mgasccinfo@gmail.com');
ok(/Reply yes or no to mgasccinfo@gmail\.com and the board will set it/.test(de.text), 'the sent email asks him to reply to the board mailbox');
ok(/Reply yes or no to this email/.test(dr.text), 'the board\'s own draft still says reply to this email');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
