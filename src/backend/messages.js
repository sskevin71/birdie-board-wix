import { waitlistSignupText } from 'backend/waitlist';
// Birdie Board Solutions — suggested event messages (pure functions, no Wix imports, so Node can test them).
// Every event gets a suggested set of messages the admin can edit, replace with his own, approve or skip:
//   announce   sign up is open            (when sign up opens)
//   reminder   still time to sign up      (about a day before the deadline)
//   handicap   each player's own numbers  (right after the handicap cutoff — email + text — while he can still cancel)
//   lastCall   sign up closes tonight     (morning of the deadline)
// Drafts are written from the event (name, date, time, format, fee, deadline), the season / holiday, and the forecast.
import { reminderEmail, clockText } from 'backend/tournamentSheet';


/** Golf shows plus handicaps (stored as negatives, e.g. -3.7) as "+3.7". Display only. */
export const hcpText = x => {
  if (x === null || x === undefined || x === '') return '';
  const n = Number(x);
  if (!isFinite(n)) return String(x);
  return n < 0 ? '+' + String(Math.abs(n)) : String(x);
};

const HOUR = 3600e3;
const tz = { timeZone: 'America/Chicago' };
const dayName = d => new Date(d).toLocaleDateString('en-US', { weekday: 'long', ...tz });
const longDate = d => new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', ...tz });
const shortDate = d => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric', ...tz });
const clock = d => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', ...tz });
const monthOf = d => Number(new Date(d).toLocaleDateString('en-US', { month: 'numeric', ...tz }));

/** A line for the season, holiday or the event's name (the "The turkey can wait. The deadline can't." line). */
export function seasonalLine(ev) {
  const t = String(ev.title || '').toLowerCase();
  const m = ev.startDate ? monthOf(ev.startDate) : null;
  if (/turkey|thanksgiving|gobbl/.test(t)) return "The turkey can wait. The deadline can't.";
  if (/christmas|holiday|jingle|santa|ugly sweater/.test(t)) return 'Give yourself an early present — a Saturday on the course with the guys.';
  if (/red,? white|fourth|4th of july|independence|firecracker/.test(t)) return 'Celebrate the Fourth with some fireworks off the tee.';
  if (/hotter than hell|heat|dog days/.test(t)) return "It's going to be hot. Bring water, sunscreen and your A game.";
  if (/st\.? ?patrick|shamrock|paddy/.test(t)) return 'Wear your green and bring the luck of the Irish.';
  if (/masters/.test(t)) return "It's tournament week — let's see who wears the jacket.";
  if (/rust buster|new year|kickoff|opener/.test(t)) return 'Time to knock the rust off and start the season right.';
  if (/member[- ]member|partner|ryder/.test(t)) return 'Grab your partner and get your team in early.';
  if (/championship|club champ|senior/.test(t)) return 'A title is on the line. Come defend your ground.';
  if (m === null) return '';
  if ([12, 1, 2].includes(m)) return 'Bundle up — winter golf is still golf.';
  if ([3, 4, 5].includes(m)) return 'Spring golf at its best. Don’t miss it.';
  if ([6, 7, 8].includes(m)) return 'Summer golf in Houston: early start, cold drinks, low scores.';
  return 'Fall golf weather is here. Come enjoy it.';
}

/** Forecast line (from weatherForDate) — e.g. "Saturday's forecast: high 68°F, mostly sunny." plus a tip. */
export function weatherLine(ev, w) {
  if (!w || w.high == null) return '';
  const tips = [];
  if (w.high >= 92) tips.push('stay hydrated');
  if (w.low != null && w.low <= 45) tips.push('dress in layers for a cold start');
  if ((w.rainChance || 0) >= 50) tips.push('pack the rain gear');
  if ((w.windMph || 0) >= 18) tips.push("it'll be breezy — keep it low");
  const desc = w.summary ? `, ${w.summary.toLowerCase()}` : '';
  const rain = (w.rainChance || 0) >= 30 ? `, ${w.rainChance}% chance of rain` : '';
  return `${dayName(ev.startDate)}'s forecast: high ${Math.round(w.high)}°F${desc}${rain}.${tips.length ? ` ${tips[0].charAt(0).toUpperCase()}${tips[0].slice(1)}${tips[1] ? ` and ${tips[1]}` : ''}.` : ''}`;
}

/** WMO weather code → words (Open-Meteo). */
export function weatherWords(code) {
  const c = Number(code);
  if (c === 0) return 'Sunny';
  if ([1, 2].includes(c)) return 'Mostly sunny';
  if (c === 3) return 'Cloudy';
  if ([45, 48].includes(c)) return 'Foggy';
  if (c >= 51 && c <= 57) return 'Drizzle';
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'Rain';
  if (c >= 71 && c <= 77) return 'Snow';
  if (c >= 95) return 'Thunderstorms';
  return '';
}

/**
 * The suggested messages for an event, with when each goes out.
 * @param ev event (title, startDate, deadline, signupOpens, startTime, startType, format, entryFee)
 * @param o {cutoff: Date, orgTitle, siteUrl, weather, questionsEmail, supportEmail, newsLink}
 * @returns [{kind, sendAt, audience, subject, text, sms?, perPlayer?, warning?}]
 */
export function suggestedMessages(ev, o = {}) {
  const out = [];
  const tagline = [seasonalLine(ev), weatherLine(ev, o.weather)].filter(Boolean).join(' ');
  const base = { orgTitle: o.orgTitle, orgShort: o.orgShort, clubName: o.clubName, isMGA: o.isMGA, siteUrl: o.siteUrl, questionsEmail: o.questionsEmail, supportEmail: o.supportEmail,
    questionsLine: o.questionsLine, supportLine: o.supportLine, loginLine: o.loginLine, greeting: o.greeting, signOff: o.signOff, newsLink: o.newsLink, tagline };
  const now = o.now ? new Date(o.now) : new Date();
  const deadline = ev.deadline ? new Date(ev.deadline) : null;
  if (ev.signupOpens) {
    const m = reminderEmail(ev, { ...base, kind: 'announce' });
    out.push({ kind: 'announce', sendAt: new Date(ev.signupOpens), audience: 'all members', ...m });
  }
  if (deadline) {
    out.push({ kind: 'reminder', sendAt: new Date(deadline.getTime() - 28 * HOUR), audience: 'members not signed up', ...reminderEmail(ev, { ...base, kind: 'reminder' }) });
    out.push({ kind: 'lastCall', sendAt: new Date(deadline.getTime() - 9 * HOUR), audience: 'members not signed up', ...reminderEmail(ev, { ...base, kind: 'last-call' }) });
  }
  if (o.cutoff) {
    const at = new Date(new Date(o.cutoff).getTime() + 15 * 60e3);
    const late = deadline && at >= deadline;
    out.push({ kind: 'handicap', sendAt: late ? new Date(deadline.getTime() - 24 * HOUR) : at, audience: 'each player entered', perPlayer: true,
      subject: o.isMGA === false ? `Your handicap for ${dayName(ev.startDate)}'s ${ev.title}: {courseHandicap}` : `Your ${o.orgShort || 'MGA'} Competition Handicap for ${dayName(ev.startDate)}'s ${ev.title}: {playsTo}`,
      text: handicapTemplate(ev, o), sms: smsTemplate(ev, o),
      warning: late ? 'The handicap cutoff is after the cancel deadline, so players would get their numbers too late to withdraw. This message is set for 24 hours before the deadline instead — consider an earlier cutoff.' : null });
  }
  return out.sort((a, b) => a.sendAt - b.sendAt).map(m => ({ ...m, past: m.sendAt < now }));
}

/** Per-player handicap message (placeholders filled by fillPlayer). Names per Kevin, Dec 9 2026: GHIN Handicap Index,
 *  Course Handicap, MGA Tournament Handicap, and MGA Competition Handicap = the lower one, the number he plays to. */
export function handicapTemplate(ev, o = {}) {
  const mga = o.isMGA !== false;
  const short = o.orgShort || 'MGA';
  const when = `${longDate(ev.startDate)}${ev.startTime ? ` (${clockText(ev.startTime)}${String(ev.startType).toLowerCase() === 'shotgun' ? ' shotgun' : ' tee times'})` : ''}`;
  return [
    '{firstName},', '',
    `Here are your numbers for the ${ev.title} on ${when}:`, '',
    'Tee: {tee}{teeRatingSlope}',
    'GHIN Handicap Index: {index}',
    'Course Handicap from that tee: {courseHandicap}',
    ...(mga ? [`${short} Tournament Handicap: {competition}`, `${short} Competition Handicap: {playsTo} (the lower of the two: this is your handicap for the event)`] : []), '',
    '{lockedLine}',
    (o.questionsLine || (mga ? `Questions? Tap Ask the ${short} Board on the ${short} page.` : 'Questions? Contact the event organizer.')) + ' Please don\u2019t reply to this email.', '',
    o.signOff || o.orgTitle || 'Sterling Country Club MGA',
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}
export function smsTemplate(ev, o = {}) {
  const mga = o.isMGA !== false;
  const short = o.orgShort || 'MGA';
  const who = o.isSterling !== false && mga ? 'Sterling MGA' : (o.orgTitle || short);
  return mga
    ? `${who} ${ev.title} ${shortDate(ev.startDate)}: your ${short} Competition Handicap is {playsTo} from the {tee} tees (Course Handicap {courseHandicap}, ${short} Tournament Handicap {competition}).${o.siteUrl ? ` ${o.siteUrl}` : ''}`
    : `${who} ${ev.title} ${shortDate(ev.startDate)}: your Course Handicap is {courseHandicap} from the {tee} tees.${o.siteUrl ? ` ${o.siteUrl}` : ''}`;
}

/** Fill a per-player template. p: {firstName, tee, rating, slope, index, courseHandicap, competition, playsTo, locked} */
export function fillPlayer(tpl, p) {
  const v = x => (x === null || x === undefined || x === '' ? '—' : String(x));
  const h = x => (x === null || x === undefined || x === '' ? '—' : hcpText(x));
  return String(tpl)
    .replace(/\{firstName\}/g, p.firstName || 'Golfer')
    .replace(/\{tee\}/g, v(p.tee))
    .replace(/\{teeRatingSlope\}/g, p.rating && p.slope ? ` (${p.rating} / ${p.slope})` : '')
    .replace(/\{index\}/g, h(p.index))
    .replace(/\{courseHandicap\}/g, h(p.courseHandicap))
    .replace(/\{competition\}/g, h(p.competition))
    .replace(/\{playsTo\}/g, h(p.playsTo))
    .replace(/\{lockedLine\}/g, p.locked ? 'These numbers are now locked for this event.' : 'These numbers lock at the handicap cutoff.');
}

const money2 = n => `$${Number(n).toFixed(2).replace(/\.00$/, '')}`;

/**
 * Results email/text for an event. flights: [{number, gross:[{placeText, player, score, prize}], net:[...]}]; skins: [{label, winners:[{name, skins, money}], value}]
 * @returns {{subject, text, sms}}
 */
export function resultsMessage(ev, flights, skins = [], o = {}) {
  const org = o.signOff || o.orgTitle || 'Sterling Country Club MGA';
  const mga = o.isMGA !== false;
  const lines = [o.greeting || (mga ? `Dear ${o.orgShort || 'MGA'} Members,` : 'Hi everyone,'), '', `Here are the results from the ${ev.title} on ${longDate(ev.startDate)}. Thanks to everyone who played${o.thanks ? ` — ${o.thanks}` : ''}.`, ''];
  for (const f of flights || []) {
    lines.push(`FLIGHT ${f.number}`);
    for (const [kind, rows] of [['Gross', f.gross || []], ['Net', f.net || []]]) {
      if (!rows.length) continue;
      lines.push(`  ${kind}: ` + rows.map(r => `${String(r.placeText || '').replace(' ' + kind, '')} ${r.player}${r.score != null ? ` (${r.score})` : ''}${r.prize ? ` ${money2(r.prize)}` : ''}`).join('; '));
    }
    lines.push('');
  }
  for (const g of skins || []) {
    if (!g.winners || !g.winners.length) continue;
    lines.push(`${String(g.label).toUpperCase()}${g.value ? ` (${money2(g.value)} a skin)` : ''}`);
    lines.push('  ' + g.winners.map(w => `${w.name} ${w.skins}${w.skins > 1 ? ' skins' : ' skin'}${w.money ? ` ${money2(w.money)}` : ''}`).join('; '), '');
  }
  if (!(flights || []).length && !(skins || []).some(g => g.winners && g.winners.length)) lines.push(`Results will be posted on the ${o.pageName || 'website'}.`, '');
  lines.push(mga ? `Full results, Player of the Year points and handicaps are on the ${o.pageName || 'MGA page'}${o.siteUrl ? `: ${o.siteUrl}` : ''}.` : `Full results are on the ${o.pageName || 'event page'}${o.siteUrl ? `: ${o.siteUrl}` : ''}.`, '', org);
  const winnersShort = (flights || []).map(f => { const w = (f.gross || [])[0], n = (f.net || [])[0]; return `F${f.number}: ${w ? w.player.split(',')[0] : ''}${n ? ` / ${n.player.split(',')[0]} net` : ''}`; }).join('; ');
  return { subject: `Results: ${ev.title} — ${shortDate(ev.startDate)}`, text: lines.join('\n'),
    sms: `${mga && o.isSterling !== false ? 'Sterling MGA' : (o.orgTitle || o.orgShort || 'MGA')} ${ev.title} results are posted${winnersShort ? `. ${winnersShort}` : ''}${o.siteUrl ? `. ${o.siteUrl}` : ''}`.slice(0, 600) };
}

/** Pairings / tee times for players (and the pro). groups: [{label, start, players:[{name, flight, tee, handicap}]}] */
export function pairingsMessage(ev, groups, o = {}) {
  const when = `${longDate(ev.startDate)}${ev.startTime ? `, ${clockText(ev.startTime)}${String(ev.startType).toLowerCase() === 'shotgun' ? ' shotgun' : ''}` : ''}`;
  const lines = [o.greeting || (o.isMGA === false ? 'Hi everyone,' : `Dear ${o.orgShort || 'MGA'} Members,`), '', `Pairings for the ${ev.title} — ${when}:`, ''];
  for (const g of groups || []) {
    lines.push(g.start || g.label);
    for (const p of g.players) lines.push(`  ${p.name}${p.flight ? ` · Flight ${p.flight}` : ''}${p.tee ? ` · ${p.tee}` : ''}${p.handicap != null ? ` · Hcp ${hcpText(p.handicap)}` : ''}`);
    lines.push('');
  }
  if (o.link) lines.push(o.link, '');
  lines.push(o.signOff || o.orgTitle || 'Sterling Country Club MGA');
  return { subject: `Pairings: ${ev.title} — ${shortDate(ev.startDate)}`, text: lines.join('\n') };
}

/** Tournament reminder with the current field (from sign ups) — so members see who's playing and get in. */
export function fieldMessage(ev, entries, o = {}) {
  const inField = entries.filter(e => e.status === 'entered').map(e => e.playerName || e.guestName).sort((a, b) => a.localeCompare(b));
  const wait = entries.filter(e => e.status === 'waitlist').sort((a, b) => (a.waitlistPosition || 99) - (b.waitlistPosition || 99)).map(e => e.playerName || e.guestName);
  const left = ev.fieldLimit ? ev.fieldLimit - inField.length : null;
  const when = `${longDate(ev.startDate)}${ev.startTime ? `, ${clockText(ev.startTime)}${String(ev.startType).toLowerCase() === 'shotgun' ? ' shotgun' : ''}` : ''}`;
  const mga = o.isMGA !== false, page = o.pageName || (mga ? `${o.orgShort || 'MGA'} page` : 'event page');
  const lines = [o.greeting || (mga ? `Dear ${o.orgShort || 'MGA'} Members,` : 'Hi everyone,'), '', `The ${ev.title} is ${when}.${o.tagline ? ' ' + o.tagline : ''}`, ''];
  if (ev.deadline) lines.push(`Sign up closes ${dayName(ev.deadline)}, ${new Date(ev.deadline).toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...tz })} at ${clock(ev.deadline)}${left !== null ? left > 0 ? ` — ${left} spots left` : ' — the field is full; new sign ups go on the waitlist' : ''}. ${ev.onlineSignup === false ? ' ' + (ev.signupNote || `Sign up the way the board announced for this event; it is not on the ${page}.`) : ` Sign up on the ${page}${o.siteUrl ? `: ${o.siteUrl}` : ''}.`}`, '');
  lines.push(`SIGNED UP (${inField.length})`, ...(inField.length ? inField : ['No one yet — be the first.']), '');
  if (wait.length) lines.push(`Waitlist: ${wait.join('; ')}`, '');
  if (ev.onlineSignup === false) lines.push(mga ? `Questions? Tap Ask the ${o.orgShort || 'MGA'} Board on the ${page}${o.siteUrl ? `: ${o.siteUrl}` : ''}.` : `Questions? ${o.questionsEmail ? 'Email ' + o.questionsEmail + '.' : 'Contact the organizer.'}`, '', o.signOff || o.orgTitle || 'Sterling Country Club MGA');
  else lines.push(mga ? `Not on the list and meant to be? Sign up on the ${page}, or tap Ask the ${o.orgShort || 'MGA'} Board there.` : `Not on the list and meant to be? Sign up on the ${page}.${o.questionsEmail ? ` Questions: ${o.questionsEmail}.` : ''}`, '', o.signOff || o.orgTitle || 'Sterling Country Club MGA');
  return { subject: `${ev.title} — ${inField.length} signed up${ev.deadline ? `, sign up closes ${shortDate(ev.deadline)}` : ''}`, text: lines.join('\n'),
    sms: `${ev.title} ${shortDate(ev.startDate)}: ${inField.length} signed up${left > 0 ? `, ${left} spots left` : ''}.${ev.deadline ? ` Sign up closes ${shortDate(ev.deadline)} ${clock(ev.deadline)}` : ''}${o.siteUrl ? ` ${o.siteUrl}` : ''}` };
}

/** On-the-day alert to everyone in the field (frost delay, rain, shotgun moved, pace of play). */
export function courseAlertMessage(ev, note, o = {}) {
  const t = String(note || '').trim();
  return { subject: `${ev.title}: ${t.split(/[.!\n]/)[0].slice(0, 80) || 'Update'}`, text: [`${ev.title} — ${longDate(ev.startDate)}`, '', t || '(type the update)', '', o.signOff || o.orgTitle || 'Sterling Country Club MGA'].join('\n'),
    sms: `${ev.title}: ${t}`.slice(0, 300) };
}

/** Who the pro shop should charge: entry fees not yet charged (entered and late cancels / no-shows owe), plus skins buy-ins. */
export function chargeListMessage(ev, entries, o = {}) {
  // Two-day events (Kevin, Dec 18 2026, Test Masters sweep): skins are $20 a day, both days or neither, so the charge is the
  // buy-in x games x days ("$40 skins (2 days)"); it used to bill one day.
  const days = Math.max(1, Math.round(Number(o.skinsDays) || 1));
  const fee = Number(ev.entryFee) || 0, skins = e => (o.skinsFor ? Number(o.skinsFor(e)) || 0 : (Number(o.skinsBuyIn) || 0) * (o.skinsGames || 0) * days); // skinsFor: the event's own price, player by player (Dec 31 2026)
  const owes = entries.filter(e => !e.feeCharged && ['entered', 'late cancel', 'NS', 'WD', 'DQ'].includes(e.status)).sort((a, b) => String(a.playerName || a.guestName).localeCompare(String(b.playerName || b.guestName)));
  let total = 0;
  const rows = owes.map(e => {
    const sk = e.status === 'entered' && (o.skinsAll ? e.skins !== false : e.skins) ? skins(e) : 0, amt = fee + sk; total += amt;
    const parts = [fee ? `$${fee} entry` : '', sk ? `$${sk} skins${days > 1 ? ` (${days} days)` : ''}` : ''].filter(Boolean);
    return `${(e.playerName || e.guestName || '').padEnd(24)} ${parts.join(' + ') || '$0'}${parts.length > 1 ? ` = $${amt}` : ''}${e.status !== 'entered' ? ` (${e.status === 'NS' ? 'no-show' : e.status})` : ''}${e.isGuest ? ' (guest)' : ''}`;
  });
  const lines = [o.greeting || 'Hi,', '', `Charges for the ${ev.title} on ${longDate(ev.startDate)} — please bill these to each member's club account:`, '', ...(rows.length ? rows : ['Nothing to charge — every fee is marked charged.']), '', `${owes.length} players · $${total} total`, '', 'Thanks!', o.from || (o.orgTitle || 'Sterling Country Club MGA')];
  return { subject: `Charges: ${ev.title} — ${owes.length} players, $${total}`, text: lines.join('\n'), count: owes.length, total };
}

/** What the Sign Up screen says when a sign-up goes through (P1 item 9, Dec 5 2026: kept here so the board's sample preview
 * shows the same words). full: waitlisted; waitPos: his place on the waitlist; tee: tee title; handicap: tournament handicap. */
export function signupConfirmText({ full, waitPos, tee, handicap } = {}) {
  // Kevin, Dec 15 2026: wait-listed players are told a spot means a text and an email (backend/waitlist.js)
  return full ? waitlistSignupText(waitPos)
    : `You are signed up${tee ? ` from the ${tee} tees` : ''}${handicap != null ? ` — you play to ${handicap}` : ''}.`;
}
