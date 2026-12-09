// DESK-004 step 3 (Kevin, Dec 8 2026, K-SBS-10: build proposals with the technology fee amount as the desk has it):
// the Consulting Desk's proposal and agreement draft (docs: the desk page's SERVICES, propOf, feeCalc, proposalText,
// copied in words and order) for a consultant's client on the live site. Pure: no Wix imports.
// Kept on the client's Organizations row as settings.consultProposal. Drafts only: nothing is sent from the site.
// Never carries Library contacts, sponsor contacts or anyone's email or phone (the consultancy's own contact only).

export const SERVICES = [
  ['plan', 'Tournament plan and timeline, from 12 weeks out to the recap'],
  ['course', 'Course selection and contract (date, field size, carts, food and beverage minimums)'],
  ['budget', 'Budget and fundraising goal'],
  ['packet', 'Sponsorship packet, tiers and pricing'],
  ['outreach', 'Sponsor outreach and follow-up'],
  ['site', 'Event website on Birdie Board Solutions: registration, sponsor sign-up, donations'],
  ['vendors', 'Vendors: food, signs, golfer gifts, trophies'],
  ['auction', 'Silent auction and raffle'],
  ['volunteers', 'Volunteer recruiting and schedule'],
  ['dayof', 'Event-day management: check-in, contests, live leaderboard, awards'],
  ['recap', 'Recap, photos and sponsor thank-yous'],
  ['report', 'Final money report for the client']
];
export const SERVICES_DEFAULT = ['plan', 'course', 'budget', 'packet', 'outreach', 'site', 'vendors', 'volunteers', 'dayof', 'recap', 'report'];
export const ROUTES = { A: 'Card online (not connected yet)', B: 'Their own Zelle, Venmo, Cash App, PayPal or check', AB: 'Both' };
const FIELD_DEFAULT = 144, FORMAT_DEFAULT = '4-person scramble'; // the desk's Charity Events & Scrambles preset

export const priced = v => v !== '' && v != null && !isNaN(v);
const num = v => { if (v === '' || v == null) return ''; const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : ''; };
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
const line = (v, n) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').trim().slice(0, n);
export const money = n => (n === '' || n == null || isNaN(n)) ? '' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
const lines = x => String(x || '').split(/\n+/).map(v => v.trim()).filter(Boolean);

/** Technology fee as the desk works it out: per golfer x golfers, at least the minimum, at most the cap; 0 when no rate. */
export function feeCalc(golfers, f) {
  f = f || {}; const per = Number(f.perGolfer) || 0; if (!per) return 0;
  let v = per * (Number(golfers) || 0);
  if (f.min !== '' && f.min != null && Number(f.min)) v = Math.max(v, Number(f.min));
  if (f.cap !== '' && f.cap != null && Number(f.cap)) v = Math.min(v, Number(f.cap));
  return v;
}

/** What is saved (and shown in the form): the desk's propOf plus the event's technology fee and payment route. */
export function propOf(saved) {
  const p = saved || {}, tf = p.techFee || {};
  return {
    fee: num(p.fee), deposit: num(p.deposit), depositDue: iso(p.depositDue), balanceDue: iso(p.balanceDue),
    services: Array.isArray(p.services) ? p.services.filter(k => SERVICES.some(s => s[0] === k)) : SERVICES_DEFAULT.slice(),
    extra: String(p.extra || '').replace(/[<>]/g, '').slice(0, 1200), validDays: Math.min(365, Math.max(1, Math.round(Number(p.validDays) || 30))),
    techFee: { perGolfer: num(tf.perGolfer), min: num(tf.min), cap: num(tf.cap), coveredBy: line(tf.coveredBy, 80) },
    route: ROUTES[p.route] ? p.route : 'A', sentAt: iso(p.sentAt), updatedAt: p.updatedAt || '', by: line(p.by, 80)
  };
}
/** Checks a save from the screen (plain words on a bad value). */
export function cleanProposal(patch, who, now) {
  const p = propOf(patch);
  if (priced(p.deposit) && priced(p.fee) && Number(p.deposit) > Number(p.fee)) throw new Error('The deposit is more than the fee.');
  if (priced(p.techFee.min) && priced(p.techFee.cap) && Number(p.techFee.cap) && Number(p.techFee.min) > Number(p.techFee.cap)) throw new Error('The technology fee minimum is more than its cap.');
  return { ...p, updatedAt: (now || new Date()).toISOString(), by: line(who, 80) };
}
function fmtDate(s, tz) {
  if (!s) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(s)) ? new Date(s + 'T12:00:00Z') : new Date(s && s.$date ? s.$date : s);
  return isNaN(d) ? '' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: tz || 'America/Chicago' });
}

/** The draft, line for line as the desk writes it. ctx: { brand:{name,tagline,phone,email}, org, contactName, contactRole,
 *  event:{title,date,course,format,fieldSize,cause}, proposal, today (YYYY-MM-DD) }. Returns { text, tech, golfers }. */
export function proposalText(ctx) {
  const c = ctx || {}, b = c.brand || {}, p = propOf(c.proposal), e = c.event || {};
  const org = line(c.org, 120) || 'the client', payee = org;
  const when = e.date ? fmtDate(e.date) : 'date to confirm', course = line(e.course, 120) || 'course to confirm';
  const golfers = Number(e.fieldSize) || FIELD_DEFAULT, tech = feeCalc(golfers, p.techFee), cov = p.techFee.coveredBy;
  const svc = SERVICES.filter(([k]) => p.services.includes(k)).map(([, l]) => l).concat(lines(p.extra));
  const fee = priced(p.fee) ? money(p.fee) : '[fee to set]', dep = priced(p.deposit) && Number(p.deposit) ? Number(p.deposit) : 0;
  const route = p.route, how = route === 'B' ? "the client's own QR code, Zelle, Venmo, Cash App, PayPal or check" : route === 'AB' ? "online card payment to the client's own Stripe account (to be connected) or the client's own QR code, Zelle, Venmo, Cash App, PayPal or check" : "online card payment to the client's own Stripe account (to be connected)";
  const bn = line(b.name, 120);
  const L = [];
  L.push('PROPOSAL AND AGREEMENT (DRAFT)');
  L.push((bn || 'Your consulting company') + (b.tagline ? ' · ' + line(b.tagline, 160) : ''));
  L.push('');
  L.push('Prepared for: ' + org + (c.contactName ? ' (attention: ' + line(c.contactName, 80) + (c.contactRole ? ', ' + line(c.contactRole, 80) : '') + ')' : ''));
  L.push('Event: ' + (line(e.title, 160) || org + ' Golf Classic') + ' · ' + when + ' · ' + course + ' · ' + (line(e.format, 80) || FORMAT_DEFAULT) + ', ' + golfers + ' golfers');
  if (e.cause) L.push('Proceeds go to: ' + line(e.cause, 160));
  L.push('Date of this draft: ' + fmtDate(c.today || new Date().toISOString().slice(0, 10)));
  L.push('');
  L.push("1. What we'll do");
  svc.forEach(x => L.push('• ' + x));
  L.push('');
  L.push('2. Consulting fee');
  L.push((bn || 'Our') + ' fee for this event is ' + fee + ', paid by ' + org + ' directly to ' + (bn || 'us') + '.');
  if (dep) L.push('A ' + money(dep) + ' deposit is due ' + (p.depositDue ? fmtDate(p.depositDue) : 'when this agreement is signed') + '; the balance of ' + (priced(p.fee) ? money(Math.max(0, Number(p.fee) - dep)) : '[balance]') + ' is due ' + (p.balanceDue ? fmtDate(p.balanceDue) : 'after the event') + '.');
  else L.push('Payment is due ' + (p.balanceDue ? fmtDate(p.balanceDue) : '[due date to set]') + '.');
  L.push('');
  L.push('3. Who pays what');
  L.push('• Golfers, sponsors and donors pay ' + payee + ' directly by ' + how + '. ' + (bn || 'We') + ' and Birdie Board Solutions never hold event money.');
  L.push('• Event technology by Birdie Board Solutions (event website, registration, sponsor sign-up, donations, live leaderboard, results and recap): ' + (tech ? money(tech) + ' technology fee' : 'technology fee to confirm') + ', covered by ' + (cov ? 'the ' + cov + ' sponsorship' : 'a sponsorship, such as the Scoring / Live Leaderboard sponsor') + ', not by ' + org + '.');
  L.push('• Course, food and beverage, signs, golfer gifts and awards: paid by ' + org + ' from the event budget' + (priced(c.budget) && Number(c.budget) ? ' (planned at ' + money(c.budget) + ')' : '') + '.');
  L.push('• ' + (bn || 'Our') + ' consulting fee: paid by ' + org + ' as set out in section 2.');
  L.push('');
  L.push('4. Terms (draft)');
  L.push('• This proposal is good for ' + p.validDays + ' days.');
  L.push('• Either side can end this agreement in writing; work done and costs already committed are still owed.');
  L.push('• ' + org + ' approves sponsor tiers, prices and any public wording before they\'re published.');
  L.push('• Final terms to be confirmed before signing.');
  L.push('');
  L.push('Accepted for ' + org + ': ____________________  Date: ________');
  L.push('Accepted for ' + (bn || 'the consultant') + ': ____________________  Date: ________');
  L.push('');
  L.push((bn || '') + ([b.phone, b.email].filter(Boolean).length ? ' · ' + [b.phone, b.email].filter(Boolean).map(x => line(x, 120)).join(' · ') : ''));
  return { text: L.join('\n'), tech, golfers };
}
