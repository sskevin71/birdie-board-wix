// Event emails are specific to their client and event (Kevin, Dec 13 2026).
//   node tests/local/email-identity.mjs [out.md]   prints ok / FAIL lines; with out.md also writes every sample draft there
// Builds every automatic draft (announce, reminder, last call, handicap + text) and the push-button drafts (field, results,
// pairings, course alert) for the Sterling MGA 2-Man Modified Pinehurst, an individual golfer's game and the HFD charity
// classic, then checks links, sender names, contact lines and handicap names.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { emailIdentity, orgLink, fixOldLinks, isPracticeEvent, isMGA, autoEmailsOff } from '../../src/backend/emailIdentity.js';
const here = path.dirname(fileURLToPath(import.meta.url));
// messages.js imports 'backend/tournamentSheet' (a Wix path): load a copy with that path pointed at the file.
const src = fs.readFileSync(path.join(here, '../../src/backend/messages.js'), 'utf8').replace(/from 'backend\/(\w+)'/g, (m, f) => "from '" + path.join(here, '../../src/backend/' + f + '.js') + "'");
fs.writeFileSync('/tmp/ei-messages.mjs', src);
const M = await import('/tmp/ei-messages.mjs');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

const ORGS = {
  sterling: { _id: 'sterling-mga', title: 'Sterling Country Club MGA', type: 'MGA/LGA', settings: { testMode: true } },
  sterlingBoard: { _id: 'sterling-mga', title: 'Sterling Country Club MGA', type: 'MGA/LGA', settings: { boardEmail: 'board@sample-mga.org', siteUrl: 'https://sskevin71.wixstudio.com/my-site-3/members' } },
  kris: { _id: 'kris-cadwell', title: 'Kris Cadwell', type: 'individual golfer', settings: { notMGA: true } },
  hfd: { _id: 'hfd-golf-classic', title: '21st Annual Houston Firefighters Charity Golf Classic', type: 'charity tournament', settings: { notMGA: true } },
  cox: { _id: 'cox-classic', title: 'Cox Classic', type: 'golf trip (away)', settings: {} }
};
const EVENTS = {
  sterling: { _id: 'p1', title: '2-Man Modified Pinehurst', startDate: '2027-01-09T15:00:00Z', startTime: '0900', onlineSignup: false, startType: 'Shotgun', format: '2-man Modified Pinehurst', entryFee: 50,
    signupOpens: '2026-12-13T07:00:00Z', deadline: '2027-01-08T00:00:00Z' },
  kris: { _id: 'k1', title: "Hard Work Friday's", startDate: '2027-01-15T15:00:00Z', signupOpens: '2027-01-02T07:00:00Z', deadline: '2027-01-14T00:00:00Z' },
  hfd: { _id: 'h1', title: '21st Annual Houston Firefighters Charity Golf Classic', startDate: '2027-05-17T13:00:00Z', startTime: '8:00 AM', startType: 'Shotgun', format: 'Scramble',
    signupOpens: '2027-03-01T07:00:00Z', deadline: '2027-05-10T00:00:00Z' }
};
const out = [];
const BANNED = [/wixstudio/i, /plays? to\b/i, /playing to/i, /Tell Kevin/i, /MGA Score Average/i, /Men’s Golf Association/];

// identity
const st = emailIdentity(ORGS.sterling), stb = emailIdentity(ORGS.sterlingBoard), kr = emailIdentity(ORGS.kris), hf = emailIdentity(ORGS.hfd), cx = emailIdentity(ORGS.cox);
ok(st.siteUrl === 'https://www.birdieboardsolutions.com/members?club=sterling-mga', 'Sterling link is the Sterling MGA page: ' + st.siteUrl);
ok(stb.siteUrl === st.siteUrl, 'an old wixstudio siteUrl setting is ignored');
ok(st.senderName === 'Sterling Country Club Men\u2019s Golf Association' && st.greeting === 'Dear MGA Members,' && st.signOff === 'Sterling Country Club MGA Board' && kr.senderName === 'Kris Cadwell' && hf.senderName === 'Houston Firefighters Charity Golf Classic', 'sender is the client\'s own name');
ok(/sccmgaboard@gmail\.com/.test(st.questionsLine) && /Ask the MGA Board/.test(st.questionsLine) && st.questionsEmail === 'sccmgaboard@gmail.com', 'Sterling questions: the MGA board inbox and the Ask the MGA Board button');
ok(/board@sample-mga\.org/.test(stb.questionsLine), 'Sterling with a board email set: questions go to that email');
ok(!/birdieboardsolutions\.com/i.test(st.questionsLine + st.supportLine), 'Sterling contact lines never send members to Birdie Board Solutions');
ok(hf.questionsEmail === 'events@birdieboardsolutions.com' && hf.siteUrl === 'https://www.birdieboardsolutions.com/hfd-golf-classic', 'HFD: events@ and its own page');
ok(kr.siteUrl === 'https://www.birdieboardsolutions.com/', 'individual golfer: Birdie Board Solutions home (signs in to his own page)');
ok(isMGA(ORGS.sterling) && !isMGA(ORGS.kris) && !isMGA(ORGS.hfd) && !isMGA(ORGS.cox), 'only the MGA is an MGA');
ok(fixOldLinks('Sign up: https://sskevin71.wixstudio.com/my-site-3/members. Board: https://sskevin71.wixstudio.com/my-site-3/board', ORGS.sterling)
  === 'Sign up: https://www.birdieboardsolutions.com/members?club=sterling-mga Board: https://www.birdieboardsolutions.com/board', 'saved drafts: old links swapped at send time');
ok(isPracticeEvent({ title: 'Practice: Client Setup (Individual Stroke Play)' }, ORGS.sterling) && isPracticeEvent({ title: 'x' }, { settings: { testData: true } }) && !isPracticeEvent(EVENTS.sterling, ORGS.sterling), 'practice and test events are spotted');
ok(autoEmailsOff({ title: '2-Man Modified Pinehurst', startDate: '2027-01-09T15:00:00Z' }, ORGS.sterling).includes('February 1, 2027'), 'Jan 9 2027 Sterling event: automatic emails off (old site sends them)');
ok(autoEmailsOff({ title: 'Rust Buster', startDate: '2027-02-13T15:00:00Z' }, ORGS.sterling) === '', 'Feb 13 2027 Rust Buster: automatic emails on');
ok(autoEmailsOff({ title: 'x', startDate: '2027-01-09T15:00:00Z' }, { ...ORGS.sterling, settings: { autoEmailsFrom: '' } }) === '', 'settings.autoEmailsFrom can lift the limit');
ok(autoEmailsOff({ title: 'Hard Work', startDate: '2027-01-09T15:00:00Z' }, ORGS.kris) === '', 'other clients are not affected');
ok(orgLink({ _id: 'le-triomphe' }) === 'https://www.birdieboardsolutions.com/le-triomphe-club', 'Le Triomphe link');

for (const [k, info] of [['sterling', st], ['kris', kr], ['hfd', hf]]) {
  const ev = EVENTS[k];
  const o = { ...info, weather: null, cutoff: new Date(new Date(ev.deadline).getTime() - 36 * 3600e3), now: new Date('2026-12-01T00:00:00Z') };
  const msgs = M.suggestedMessages(ev, o);
  const quick = [
    ['field', M.fieldMessage(ev, [{ status: 'entered', playerName: 'Sample, Sam' }], info)],
    ['results', M.resultsMessage(ev, [{ number: 1, gross: [{ placeText: '1st Gross', player: 'Sample, Sam', score: 70, prize: 100 }], net: [] }], [], info)],
    ['pairings', M.pairingsMessage(ev, [{ start: 'Hole 1', players: [{ name: 'Sample, Sam', handicap: 8 }] }], info)],
    ['course alert', M.courseAlertMessage(ev, 'Frost delay: shotgun moves to 9:30.', info)]
  ];
  out.push(`## ${info.orgTitle} — ${ev.title}\n\nFrom: ${info.senderName} · link: ${info.siteUrl}\n`);
  for (const m of msgs) {
    const all = [m.subject, m.text, m.sms || ''].join('\n');
    out.push(`### Automatic: ${m.kind} (${m.audience})\n\nSubject: ${m.subject}\n\n${'```'}\n${m.text}\n${'```'}\n${m.sms ? `Text: ${m.sms}\n` : ''}`);
    ok(all.includes(ev.title), `${k} ${m.kind}: names the event`);
    ok(m.text.includes(info.orgTitle), `${k} ${m.kind}: signed by ${info.orgTitle}`);
    ok(!BANNED.some(re => re.test(all)), `${k} ${m.kind}: no old link, "plays to", Tell Kevin or old names`);
    if (k === 'sterling') ok(!/birdie ?board/i.test(all.replace(st.siteUrl, '')) && (m.kind === 'handicap' || all.includes(st.siteUrl)), `${k} ${m.kind}: Sterling page link only, no Birdie Board Solutions`);
    else ok(!/\bMGA\b/.test(all), `${k} ${m.kind}: no MGA wording on a non-MGA email`);
  }
  for (const [name, m] of quick) {
    const all = [m.subject, m.text, m.sms || ''].join('\n');
    out.push(`### Push-button: ${name}\n\nSubject: ${m.subject}\n\n${'```'}\n${m.text}\n${'```'}\n${m.sms ? `Text: ${m.sms}\n` : ''}`);
    ok(all.includes(ev.title) && m.text.includes(info.orgTitle), `${k} ${name}: names the event and the group`);
    ok(!BANNED.some(re => re.test(all)), `${k} ${name}: no old link or old names`);
    if (k !== 'sterling') ok(!/\bMGA\b/.test(all), `${k} ${name}: no MGA wording`);
  }
  if (k === 'sterling') {
    const h = msgs.find(m => m.kind === 'handicap');
    ok(/MGA Competition Handicap: \{playsTo\}/.test(h.text) && /MGA Tournament Handicap: \{competition\}/.test(h.text) && /GHIN Handicap Index/.test(h.text), 'Sterling handicap email uses the four Dec 9 names');
    const filled = M.fillPlayer(h.text, { firstName: 'Sam', tee: 'White', index: 9.1, courseHandicap: 10, competition: 8, playsTo: 8, locked: true });
    ok(/MGA Competition Handicap: 8/.test(filled) && /locked/.test(filled), 'handicap email fills in');
  }
}
// the Jan 9 Pinehurst as it is on the live site: start time "0900", online sign-up off
{ const ev = EVENTS.sterling, o = { ...st, cutoff: new Date('2027-01-06T18:00:00Z'), now: new Date('2026-12-01T00:00:00Z') };
  const all = M.suggestedMessages(ev, o).map(m => m.text).join('\n') + M.fieldMessage(ev, [], st).text;
  ok(!/0900/.test(all) && /9:00 AM/.test(all), 'Pinehurst: start time reads 9:00 AM, not 0900');
  ok(!/must sign up on the MGA page|Sign up on the MGA page/.test(all) && /not on the MGA page/.test(all), 'Pinehurst: online sign-up is off, so no draft tells members to sign up on the page');
  const on = M.suggestedMessages({ ...ev, onlineSignup: true }, o).map(m => m.text).join('\n');
  ok(/All players must sign up on the MGA page/.test(on), 'an event with online sign-up on still says to sign up on the MGA page'); }
if (process.argv[2]) { fs.writeFileSync(process.argv[2], '# Sample event emails after the Dec 13 2026 fix\n\nMade by tests/local/email-identity.mjs with sample data (no real members).\n\n' + out.join('\n')); console.log('wrote ' + process.argv[2]); }
console.log(bad ? `${bad} FAIL` : 'PASS'); process.exit(bad ? 1 : 0);
