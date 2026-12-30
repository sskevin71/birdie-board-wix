import { notifications as _bbsNotif } from 'wix-notifications-backend';
import _bbsCrypto from 'crypto';
/* global globalThis */
// Birdie Board Solutions — event messages: suggested drafts per event, admin edits/approves, hourly sender.
// Collection EventMessages: {_id: `${eventId}-${kind}` (or custom id), organizationId, eventId, kind, sendAt, audience, subject, text, sms,
//   perPlayer, status: 'suggested'|'approved'|'sent'|'skipped', edited, warning, sentAt, sentCount, lastError}
import wixData from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
import { getSecret } from 'wix-secrets-backend';
import { contacts, triggeredEmails } from 'wix-crm-backend';
import { emailTransmissions } from '@wix/email-transmissions';
import { auth } from '@wix/essentials';
import { suggestedMessages, fillPlayer, weatherWords } from 'backend/messages';
import { lockDateFor } from 'backend/syncRules';
import { signupHeld, SIGNUP_MAIL, mailDueFrom } from 'backend/signupHold';
import { courseHandicap, tournamentHandicap, baseTee } from 'backend/handicaps';
import { buildSheet as _bbsBuildSheet, ruleLines as _bbsRuleLines, DEFAULT_DETAILS as _bbsDefaults } from 'backend/tournamentSheet';
import { buildCards as _bbsBuildCards } from 'backend/scorecards';
import { collections as _bbsCollections } from 'wix-data.v2';
import { emailIdentity, orgLink, fixOldLinks, isPracticeEvent, autoEmailsOff, STERLING } from 'backend/emailIdentity';
import { isBoardTest as _isBoardTest, boardOnlyPeople as _boardOnly } from 'backend/testEvent'; // Kevin, Dec 17 2026: board test events
/** The organization's board (Members role admin, active): a board test event's messages reach only them. */
async function _boardOf(orgId) { return (await ALL(wixData.query('Members').eq('organizationId', orgId || STERLING).eq('role', 'admin'))).filter(m => m.active !== false); }
import { elevate as _bbsElevate } from 'wix-auth';
// Sterling MGA crest (Media Manager: sterling-mga-crest.png), shown at the top of Sterling MGA emails.
const _BBS_CREST_IMG = '<img src="https://static.wixstatic.com/media/9c35bb_52c8afd698dd4e82bbad028035b92b96~mv2.png" width="120" alt="Sterling Country Club MGA" style="display:inline-block;border:0;width:120px;height:auto;margin:0 0 12px 0;">';

const SA = { suppressAuth: true };
const ALL = async (q) => { let r = await q.limit(1000).find(SA); let items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };
const DEFAULT_LATLNG = { lat: 29.957, lng: -95.583 }; // Houston National / Sterling, Houston TX

/** Forecast for the event day (Open-Meteo, free, no key; up to 16 days out). */
export async function weatherForEvent(ev) {
  try {
    const days = (new Date(ev.startDate) - Date.now()) / 864e5;
    if (days < -1 || days > 15) return null;
    const course = ev.courseId ? await wixData.get('Courses', ev.courseId, SA).catch(() => null) : null;
    const { lat, lng } = course && course.lat ? course : DEFAULT_LATLNG;
    const day = new Date(ev.startDate).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,wind_speed_10m_max&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FChicago&start_date=${day}&end_date=${day}`;
    const r = await globalThis.fetch(url); if (!r.ok) return null;
    const j = await r.json(); const d = j.daily || {};
    if (!d.temperature_2m_max || d.temperature_2m_max[0] == null) return null;
    return { high: d.temperature_2m_max[0], low: d.temperature_2m_min[0], rainChance: d.precipitation_probability_max[0], windMph: d.wind_speed_10m_max[0], summary: weatherWords(d.weather_code[0]), asOf: new Date() };
  } catch (e) { return null; }
}

export async function orgInfo(orgId) {
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  const news = (await wixData.query('News').eq('organizationId', orgId).isNotEmpty('attachment').descending('updatedAt').limit(1).find(SA)).items[0];
  const id = emailIdentity(org || { _id: orgId });
  // An MGA with no board email in its settings can name one on a Contacts row (role President / Board / Secretary).
  if (id.isMGA && !id.questionsEmail) {
    const cts = await ALL(wixData.query('Contacts').eq('organizationId', orgId));
    const c = cts.find(x => /president|board|secretary/i.test(x.role || '') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x.email || '')));
    if (c) Object.assign(id, emailIdentity({ ...(org || { _id: orgId }), settings: { ...((org && org.settings) || {}), boardEmail: c.email } }));
  }
  return { org, ...id, newsLink: news ? { title: news.title, url: news.attachment } : null };
}

/**
 * Create (first time) or refresh the suggested messages for an event. Messages the admin edited, approved, sent or skipped
 * keep their text; only their send time follows the event's dates. Returns the event's messages.
 */
export async function ensureEventMessages(eventId, { refreshText = false } = {}) {
  const ev = await wixData.get('Events', eventId, SA);
  if (!ev || ev.status === 'complete') return ALL(wixData.query('EventMessages').eq('eventId', eventId).ascending('sendAt'));
  const info = await orgInfo(ev.organizationId);
  // Practice and test events get no automatic emails (Kevin, Dec 13 2026).
  if (isPracticeEvent(ev, info.org) && !_isBoardTest(ev)) return ALL(wixData.query('EventMessages').eq('eventId', eventId).ascending('sendAt'));
  const weather = await weatherForEvent(ev);
  const sugg = suggestedMessages(ev, { ...info, weather, cutoff: lockDateFor(ev, info.org) });
  const existing = new Map((await ALL(wixData.query('EventMessages').eq('eventId', eventId))).map(m => [m._id, m]));
  const off = autoEmailsOff(ev, info.org); // e.g. the Jan 2027 Sterling event: drafts are kept for the board to see, never sent automatically
  for (const s of sugg) {
    const id = `${eventId}-${s.kind}`;
    const cur = existing.get(id);
    const row = { _id: id, organizationId: ev.organizationId, eventId, kind: s.kind, sendAt: s.sendAt, audience: s.audience, perPlayer: !!s.perPlayer, warning: off || s.warning || null };
    if (!cur) await wixData.insert('EventMessages', { ...row, subject: s.subject, text: s.text, sms: s.sms || null, edited: false,
      status: s.past || off ? 'skipped' : (s.kind === 'handicap' && info.isMGA ? 'approved' : 'suggested'), weather: weather || null }, SA);
    else if (cur.status !== 'sent') {
      const keepText = cur.edited && !refreshText;
      await wixData.update('EventMessages', { ...cur, ...row, ...(keepText ? {} : { subject: s.subject, text: s.text, sms: s.sms || cur.sms || null, edited: false, weather: weather || null }) }, SA);
    }
  }
  return ALL(wixData.query('EventMessages').eq('eventId', eventId).ascending('sendAt'));
}

/* ---------------------------------------------- sending ---------------------------------------------- */
async function secretJson(name) { try { return JSON.parse(await getSecret(name)); } catch (e) { return null; } }

/** Email: Wix triggered email (template with variables subject + body) once MGA_EMAIL = {"templateId":"…"} is set. */
async function sendEmailReal(to, subject, body, htmlOverride) {
  // Sent through Wix's Email Transmissions API: no template needed. From address is Wix's shared
  // no-reply sender; the board's display name shows. Counts toward the site's Email Marketing quota.
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to.email || ''))) return { ok: false, reason: 'no email address' };
  const htmlEsc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = htmlEsc(body).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>');
  const send = auth.elevate(emailTransmissions.sendEmailTransmission);
  const r = await send({
    emailSubject: String(subject || '').slice(0, 200),
    emailHtmlContent: htmlOverride || `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1b1f1c">${(!to.organizationId || to.organizationId === STERLING) && !to.noCrest ? '<div style="margin:0 0 14px 0;">' + _BBS_CREST_IMG + '</div>' : ''}${html}</div>`,
    emailTextContent: String(body || '').slice(0, 199000) || ' ',
    // The client's own name (Kevin, Dec 13 2026): "Sterling MGA" only on Sterling MGA email.
    senderName: String(to.senderName || (await _senderFor(to.organizationId))).slice(0, 50),
    toRecipients: [{ emailAddress: String(to.email).trim(), name: [to.firstName, to.lastName].filter(Boolean).join(' ').slice(0, 50) || undefined }],
    type: 'TRANSACTIONAL'
  });
  const t = (r && r.emailTransmission) || r || {};
  return t.status === 'REJECTED' ? { ok: false, reason: 'rejected by Wix' } : { ok: true };
}
const _senders = new Map();
async function _senderFor(orgId) {
  const id = orgId || STERLING;
  if (!_senders.has(id)) _senders.set(id, emailIdentity((await wixData.get('Organizations', id, SA).catch(() => null)) || { _id: id }).senderName);
  return _senders.get(id);
}
/** Text: Twilio once MGA_SMS = {"sid":"…","token":"…","from":"+1…"} is set. */
async function sendTextReal(phone, body) {
  const cfg = await secretJson('MGA_SMS');
  const digits = String(phone || '').replace(/\D/g, '');
  if (!cfg || !cfg.sid) return { ok: false, reason: 'Texting is not set up yet' };
  if (digits.length < 10) return { ok: false, reason: 'no cell number' };
  const r = await globalThis.fetch(`https://api.twilio.com/2010-04-01/Accounts/${cfg.sid}/Messages.json`, {
    method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${cfg.sid}:${cfg.token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: '+1' + digits.slice(-10), From: cfg.from, Body: body.slice(0, 600) }).toString() });
  return r.ok ? { ok: true } : { ok: false, reason: `Text failed (${r.status})` };
}
export async function deliveryStatus() {
  const [e, s] = await Promise.all([secretJson('MGA_EMAIL'), secretJson('MGA_SMS')]);
  return { email: true, text: !!(s && s.sid) };
}

/** Each entered player's numbers for the handicap notice. */
export async function playerNumbers(eventId) {
  const ev = await wixData.get('Events', eventId, SA);
  const [entries, members, hcps, tees] = await Promise.all([
    ALL(wixData.query('Entries').eq('eventId', eventId).eq('status', 'entered')), ALL(wixData.query('Members').eq('organizationId', ev.organizationId)),
    ALL(wixData.query('Handicaps').eq('organizationId', ev.organizationId).descending('asOf')), ALL(wixData.query('Tees').eq('courseId', ev.courseId || 'sterling'))]);
  const mb = new Map(members.map(m => [m._id, m])), latest = new Map(); for (const h of hcps) if (!latest.has(h.memberId)) latest.set(h.memberId, h);
  return entries.filter(e => e.memberId).map(e => {
    const m = mb.get(e.memberId) || {}, h = latest.get(e.memberId) || {};
    const tee = tees.find(t => t.title === (e.teeChoice || m.chosenTee || 'White')) || tees.find(t => t.title === 'White') || {};
    const ch = e.courseHandicapUsed ?? (h.index != null && tee.slope ? courseHandicap(h.index, tee) : null);
    return { entryId: e._id, memberId: e.memberId, firstName: m.nickname || m.firstName, lastName: m.lastName, email: m.email, cell: m.cell || m.phone,
      tee: tee.title || e.teeChoice, rating: tee.rating, slope: tee.slope, index: e.indexUsed ?? h.index ?? null, courseHandicap: ch, competition: h.competitionHandicap ?? null,
      playsTo: e.tournamentHandicap ?? tournamentHandicap(ch, h.competitionHandicap, h.adjustment || 0, tee, baseTee(tees, m.chosenTee)), locked: !!e.handicapLocked };
  });
}

async function audience(msg, ev) {
  if (msg.perPlayer) return playerNumbers(ev._id);
  const members = await ALL(wixData.query('Members').eq('organizationId', ev.organizationId).ne('active', false));
  const person = m => ({ firstName: m.nickname || m.firstName, lastName: m.lastName, email: m.email, cell: m.cell });
  if (msg.audience === 'all members') return members.map(person);
  if (msg.audience === 'played' || msg.audience === 'entered') {
    // played: entered players (and W/D, DQ) — everyone who teed it up; entered: the current field
    const st = msg.audience === 'played' ? ['entered', 'WD', 'DQ'] : ['entered'];
    const ids = new Set((await ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', st))).map(e => e.memberId).filter(Boolean));
    const all = await ALL(wixData.query('Members').eq('organizationId', ev.organizationId));
    return all.filter(m => ids.has(m._id)).map(person);
  }
  const entered = new Set((await ALL(wixData.query('Entries').eq('eventId', ev._id).hasSome('status', ['entered', 'waitlist']))).map(e => e.memberId));
  return members.filter(m => !entered.has(m._id)).map(m => ({ firstName: m.nickname || m.firstName, lastName: m.lastName, email: m.email, cell: m.cell }));
}

export async function sendMessage(msg) {
  // a promotion (LGA / FGA / club event) isn't an MGA event: it goes to the members of the organization that sent it
  const ev = msg.promoId ? { _id: msg.promoId, organizationId: msg.organizationId } : await wixData.get('Events', msg.eventId, SA);
  let people = (msg.kind === 'pairings' && !msg.promoId ? await playerNumbers(ev._id) : await audience(msg, ev));
  if (!msg.promoId && _isBoardTest(ev)) people = _boardOnly(people, await _boardOf(ev.organizationId)); // test: board members only
  let emails = 0, texts = 0; const problems = new Set();
  const _pp = (msg.kind === 'pairings' && !msg.promoId) ? await pairingsContext(ev).catch(() => null) : null;
  const orgId = ev.organizationId || msg.organizationId;
  for (const p0 of people) {
    const p = { ...p0, organizationId: orgId };
    const subject = msg.perPlayer ? fillPlayer(msg.subject, p) : msg.subject, body = msg.perPlayer ? fillPlayer(msg.text, p) : msg.text;
    if (p.email) { const r = await (() => { const _pe = _pp ? playerPairingEmail(ev, _pp, p) : null; return _pe ? sendEmail(p, _pe.subject, _pe.body, _pe.html) : sendEmail(p, subject, body); })().catch(e => ({ ok: false, reason: String(e.message || e) })); r.ok ? emails++ : problems.add(r.reason); }
    if ((msg.perPlayer || msg.textAll) && msg.sms && p.cell) { const r = await sendText(p.cell, fillPlayer(msg.sms, p), orgId).catch(e => ({ ok: false, reason: String(e.message || e) })); r.ok ? texts++ : problems.add(r.reason); }
  }
  const done = emails > 0 || texts > 0;
  await wixData.update('EventMessages', { ...msg, status: done ? 'sent' : msg.status, sentAt: done ? new Date() : null, sentCount: emails, textCount: texts, people: people.length, lastError: [...problems].slice(0, 3).join('; ') || null }, SA);
  return { people: people.length, emails, texts, problems: [...problems] };
}

/** Hourly job: send approved messages whose time has come. */
export async function jobSendMessages() {
  const due = await ALL(wixData.query('EventMessages').eq('status', 'approved').le('sendAt', new Date()));
  const out = [];
  for (const m of due) {
    const ev = m.promoId ? { _id: m.promoId, organizationId: m.organizationId } : await wixData.get('Events', m.eventId, SA).catch(() => null);
    // Sign-up waits for the board's release (backend/signupHold.js): so do its emails. Not sent, not marked missed.
    if (!m.promoId && ev && signupHeld(ev) && SIGNUP_MAIL.includes(m.kind) && !(ev.deadline && new Date() > new Date(ev.deadline))) continue;
    const tooLate = !ev || Date.now() - mailDueFrom(m, ev) > 12 * 3600e3 || (m.perPlayer && ev.deadline && new Date() > new Date(ev.deadline)) || (ev.deadline && m.kind !== 'handicap' && m.kind !== 'custom' && new Date() > new Date(ev.deadline));
    if (tooLate) { await wixData.update('EventMessages', { ...m, status: 'missed', lastError: m.lastError || 'Not sent in time' }, SA); continue; }
    if (!m.promoId) { const org = await wixData.get('Organizations', ev.organizationId, SA).catch(() => null);
      const why = autoEmailsOff(ev, org);
      if (why) { await wixData.update('EventMessages', { ...m, status: 'skipped', lastError: why }, SA); continue; } }
    // A draft nobody edited is written again from the event just before it goes, so the name, date, link and wording are
    // the event's own today (a renamed event kept its old name in a saved draft; Kevin, Dec 13 2026).
    let cur = m;
    if (!m.edited && !m.promoId && m.eventId) { await ensureEventMessages(m.eventId).catch(() => null); cur = (await wixData.get('EventMessages', m._id, SA).catch(() => null)) || m; }
    if (cur.status !== 'approved') continue;
    out.push({ id: m._id, ...(await sendMessage(cur)) });
  }
  // keep suggestions fresh (weather) for events in the next 16 days
  const soon = await ALL(wixData.query('Events').ge('startDate', new Date()).le('startDate', new Date(Date.now() + 16 * 864e5)).ne('status', 'draft'));
  for (const ev of soon) await ensureEventMessages(ev._id);
  return out;
}

/** Who a quick send would reach (count only), for the confirm step. */
export async function audienceCount(eventId, audienceName) {
  const ev = await wixData.get('Events', eventId, SA);
  let people = await audience({ audience: audienceName, perPlayer: false }, ev);
  if (_isBoardTest(ev)) people = _boardOnly(people, await _boardOf(ev.organizationId)); // test: board members only
  return { people: people.length, withEmail: people.filter(p => p.email).length, withCell: people.filter(p => p.cell).length };
}
/** Push-button send: saves the message on the event (so the board sees it was sent) and sends it now. */
export async function quickSend(eventId, kind, audienceName, subject, text, sms) {
  const ev = await wixData.get('Events', eventId, SA);
  const row = { _id: `${eventId}-${kind}-${Date.now()}`, organizationId: ev.organizationId, eventId, kind, sendAt: new Date(), audience: audienceName, subject, text, sms: sms || null,
    perPlayer: false, textAll: !!sms, status: 'approved', edited: true };
  await wixData.insert('EventMessages', row, SA);
  const r = await sendMessage(row);
  if (!r.emails && !r.texts) { // never leave a push-button send queued for the hourly job to send later
    const cur = await wixData.get('EventMessages', row._id, SA);
    await wixData.update('EventMessages', { ...cur, status: 'unsent' }, SA);
  }
  return { ...r, subject, text, sms: sms || null };
}

/** Promotion email for another group's event (LGA, FGA, the club). */
export function promoMessage(p, o = {}) {
  const day = p.date ? new Date(p.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' }) : '';
  const lines = [o.greeting || `Dear ${o.orgShort || 'MGA'} Members,`, '', `${o.reminder ? 'A reminder from' : 'Passing this along from'} ${p.host || 'the club'}: ${p.title}${day ? ` on ${day}` : ''}.`, ''];
  if (p.details) lines.push(p.details, '');
  if (p.price) lines.push(`Cost: ${p.price}`);
  if (p.registerBy) lines.push(`Register by ${new Date(p.registerBy).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' })}.`);
  if (p.registerUrl) lines.push(`Register: ${p.registerUrl}`);
  if (p.flyerUrl) lines.push(`Flyer: ${p.flyerUrl}`);
  if (p.contact) lines.push(`Questions: ${p.contact}`);
  lines.push('', `This is ${p.host || 'the club'}'s event \u2014 sign up through them, not the ${o.orgShort || 'MGA'} website.`, '', o.signOff || o.orgTitle || 'Sterling Country Club MGA');
  return { subject: `${o.reminder ? 'Reminder: ' : ''}${p.host ? p.host + ' \u2014 ' : ''}${p.title}${day ? ` (${day})` : ''}`, text: lines.join('\n') };
}
/** Send (or schedule) a promotion email to every member. */
export async function sendPromo(promo, { subject, text, at = null, kind = 'promo' } = {}) {
  const row = { _id: `${promo._id}-${kind}-${Date.now()}`, organizationId: promo.organizationId, eventId: null, promoId: promo._id, kind, sendAt: at ? new Date(at) : new Date(), audience: 'all members',
    subject, text, sms: null, perPlayer: false, status: 'approved', edited: true };
  await wixData.insert('EventMessages', row, SA);
  if (at && new Date(at) > new Date()) return { scheduled: true, sendAt: row.sendAt };
  const r = await sendMessage(row);
  if (!r.emails) { const cur = await wixData.get('EventMessages', row._id, SA); await wixData.update('EventMessages', { ...cur, status: 'unsent' }, SA); }
  return { ...r, subject, text };
}


/* ---------- The one-tap log-in email (Kevin, Dec 15 2026; rules in backend/loginEmail.js) ----------
   Sent for real even while test mode is on: only this email, only from the MGA Admin button. Logged in the Outbox as channel
   'login-email' (or 'login-email-test' for the board member's own test copy); the body is not logged. */
// Log-in code emails go out for real even while test mode is on (Kevin, Dec 15 2026: "go live"): a member with no GHIN
// on file can only log in with the code, so it must reach him. The Outbox log never holds the code.
export async function sendLoginCodeLive(to, subject, body) {
  const r = await sendEmailReal(to, subject, body).catch(e => ({ ok: false, reason: String((e && e.message) || e) }));
  await outboxLog('login-code', to.email, to.email, subject, '', r.ok ? 'sent' : 'not sent: ' + (r.reason || 'error'));
  return r;
}
// Message the board (Kevin, Dec 15 2026): Kevin's message to the board goes out for real even while test mode is on.
// Logged as channel 'board-message' with the message, so MGA Admin can show what was sent.
export async function sendBoardMessageLive(to, subject, body, test) {
  const r = await sendEmailReal(to, subject, body).catch(e => ({ ok: false, reason: String((e && e.message) || e) }));
  await outboxLog(test ? 'board-message-test' : 'board-message', to.email, to.email, subject, test ? '' : body, r.ok ? 'sent' : 'not sent: ' + (r.reason || 'error'));
  return r;
}
/** Board messages sent, newest first: [{ subject, body, at, to: [emails], failed: n }] (one per send). */
export async function boardMessagesSent(limit) {
  const rows = (await wixData.query('Outbox').eq('channel', 'board-message').descending('at').limit(200).find(SA).catch(() => ({ items: [] }))).items;
  const out = [];
  for (const r of rows) {
    const at = new Date(r.at || r._createdDate || 0).getTime();
    const g = out.find(x => x.subject === r.subject && Math.abs(x.t - at) < 10 * 60000);
    if (g) { if (String(r.result).startsWith('sent')) g.to.push(r.originalTo); else g.failed++; continue; }
    out.push({ subject: r.subject, body: r.body, at: new Date(at), t: at, to: String(r.result).startsWith('sent') ? [r.originalTo] : [], failed: String(r.result).startsWith('sent') ? 0 : 1 });
  }
  return out.slice(0, limit || 20).map(({ t, ...x }) => x);
}
/** Marks an address as having had the member log-in email (board members who got the board version), so the member send skips them. */
export async function markLoginEmailSent(email, subject) {
  await outboxLog('login-email', email, email, subject, '', 'sent');
}
export async function sendLoginEmailLive(to, subject, body, test) {
  const r = await sendEmailReal(to, subject, body).catch(e => ({ ok: false, reason: String((e && e.message) || e) }));
  await outboxLog(test ? 'login-email-test' : 'login-email', to.email, to.email, subject, '', r.ok ? 'sent' : 'not sent: ' + (r.reason || 'error'));
  return r;
}
export async function loginEmailSentTo() {
  const rows = await ALL(wixData.query('Outbox').eq('channel', 'login-email').eq('result', 'sent'));
  return rows.map(r => r.originalTo);
}

/* ---------- TEST MODE (soft launch) ----------
   Until Organizations.settings.testMode is set to false, every email and text the site sends
   goes to the test address/phone instead of the real person, with who it was meant for in the
   subject. Every attempt is logged in the Outbox collection. Only the first 3 copies of the
   same message in 10 minutes are actually sent; the rest are just logged. */
const TEST_ROUTE = { email: 'sskevin71@yahoo.com', phone: '3379624458' };
async function testRoute() {
  try {
    const o = await wixData.get('Organizations', 'sterling-mga', SA);
    const s = (o && o.settings) || {};
    return s.testMode === false ? null : { email: s.testEmail || TEST_ROUTE.email, phone: s.testPhone || TEST_ROUTE.phone };
  } catch (e) { return Object.assign({}, TEST_ROUTE); }
}
async function outboxLog(channel, originalTo, sentTo, subject, body, result) {
  await wixData.insert('Outbox', { channel, originalTo: String(originalTo || ''), sentTo: String(sentTo || ''), subject: String(subject || '').slice(0, 300), body: String(body || '').slice(0, 4000), result: String(result || ''), at: new Date() }, SA).catch(() => null);
}
async function testCopiesSent(channel, subject) {
  const since = new Date(Date.now() - 10 * 60000);
  return wixData.query('Outbox').eq('channel', channel).eq('subject', String(subject || '').slice(0, 300)).ge('at', since).startsWith('result', 'sent').count(SA).catch(() => 0);
}
async function testTotalSent(channel) {
  const since = new Date(Date.now() - 10 * 60000);
  return wixData.query('Outbox').eq('channel', channel).ge('at', since).startsWith('result', 'sent').count(SA).catch(() => 0);
}
export async function sendEmail(to, subject, body, html) {
  to = typeof to === 'string' ? { email: to } : (to || {});
  // A draft saved before Dec 13 2026 can still hold the old wixstudio address: send the client's own link instead.
  const _o = { _id: to.organizationId || STERLING };
  subject = fixOldLinks(subject, _o); body = fixOldLinks(body, _o); if (html) html = fixOldLinks(html, _o);
  const t = await testRoute();
  if (!t) return sendEmailReal(to, subject, body, html);
  const subj = `[TEST for ${to.email || 'no email'}] ${subject}`;
  if (await testCopiesSent('email', subj.replace(/^\[TEST for [^\]]*\] /, '[TEST] ')) >= 3 || await testTotalSent('email') >= 15) { await outboxLog('email', to.email, '', subj, body, 'logged only (test limit: 3 copies of a message, 15 per 10 min)'); return { ok: true, test: true }; }
  const r = await sendEmailReal(Object.assign({}, to, { email: t.email }), subj, `(Test mode: this was meant for ${to.firstName || ''} ${to.lastName || ''} <${to.email || 'no email'}>)\n\n${body}`, html ? _bbsTestBanner(to) + html : undefined).catch(e => ({ ok: false, reason: String(e && e.message || e) }));
  await outboxLog('email', to.email, t.email, subj.replace(/^\[TEST for [^\]]*\] /, '[TEST] '), body, r.ok ? 'sent' : 'not sent: ' + (r.reason || 'error'));
  return Object.assign({ test: true }, r);
}
export async function sendText(phone, body, orgId) {
  body = fixOldLinks(body, { _id: orgId || STERLING });
  const t = await testRoute();
  if (!t) return sendTextReal(phone, body);
  const key = String(body || '').slice(0, 60);
  if (await testCopiesSent('text', key) >= 3 || await testTotalSent('text') >= 15) { await outboxLog('text', phone, '', key, body, 'logged only (test limit: 3 copies of a message, 15 per 10 min)'); return { ok: true, test: true }; }
  const r = await sendTextReal(t.phone, `[TEST for ${phone || 'no cell'}] ${body}`).catch(e => ({ ok: false, reason: String(e && e.message || e) }));
  await outboxLog('text', phone, t.phone, key, body, r.ok ? 'sent' : 'not sent: ' + (r.reason || 'error'));
  return Object.assign({ test: true }, r);
}

// ---- Personal pairings email (Birdie Board Solutions) ----
// One email per player: their tee, time, flight and group in large type, a rules
// reminder from the tournament sheet, then the full pairings and flights laid out
// like the sheets the pro shop puts on the counter.
const _bbsE = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function _bbsLongDate(d) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }); } catch (e) { return ''; }
}
function _bbsTee(label) {
  const t = String(label == null ? '' : label).trim();
  if (!t) return '';
  if (/^tee\b/i.test(t)) return t.replace(/^tee\s*/i, 'Tee ');
  if (/^hole\s*/i.test(t)) return 'Tee #' + t.replace(/^hole\s*#?/i, '');
  return 'Tee ' + (t.startsWith('#') ? t : '#' + t);
}
function _bbsHcp(h) {
  if (h === null || h === undefined || h === '' || isNaN(Number(h))) return '';
  const n = Number(h);
  return n < 0 ? '+' + Math.abs(n) : String(n);
}
function _bbsTime(t) { return String(t || '').replace(/\s*(am|pm)$/i, (m, x) => ' ' + x.toUpperCase()); }
function _bbsFn(x) { return x && typeof x === 'object' ? x.name : x; }
function _bbsFh(x) { return x && typeof x === 'object' ? _bbsHcp(x.handicap) : ''; }
function _bbsRows(sheet) { return Array.isArray(sheet) ? sheet : ((sheet && sheet.rows) || []); }

export function playerPairingEmail(ev, ctx, person) {
  if (!ctx || !Array.isArray(ctx.cards) || !person) return null;
  let card = null, me = null;
  for (const c of ctx.cards) for (const p of (c.players || [])) if (!me && person.entryId && p.entryId === person.entryId) { card = c; me = p; }
  if (!me) {
    const full = `${person.firstName || ''} ${person.lastName || ''}`.trim().toLowerCase();
    const last = String(person.lastName || '').trim().toLowerCase();
    for (const c of ctx.cards) for (const p of (c.players || [])) {
      const n = String(p.name || '').toLowerCase();
      if (!me && (n === full || (last && n.endsWith(' ' + last) && n.startsWith(String(person.firstName || '').toLowerCase().slice(0, 1))))) { card = c; me = p; }
    }
  }
  if (!me) return null;

  const title = ev.title || 'MGA Event';
  const courseName = ctx.venue || ev.courseName || (ctx.course && ctx.course.title) || '';
  const when = _bbsLongDate(ev.startDate);
  const shotgun = String(ev.startType || '').toLowerCase() === 'shotgun';
  const start = _bbsTime(card.start || ev.startTime || '');
  const tee = _bbsTee(card.label);
  const first = person.firstName || String(me.name || '').split(' ')[0] || 'there';
  const hcp = _bbsHcp(me.handicap);
  const rows = _bbsRows(ctx.sheet);
  const row = re => { const r = rows.find(x => re.test(String(x.label || ''))); return r ? [].concat(r.lines || []).filter(Boolean) : []; };
  const before = [...row(/^check/i), ...row(/^range/i), ...row(/^carts?$/i)];
  const format = row(/^format$/i);
  const seen = new Set();
  const rules = [...row(/^rules?$/i), ...(ctx.rules || [])].filter(l => { const k = String(l).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  const after = [...row(/^side/i), ...row(/^food/i)];
  const closing = (ctx.d && ctx.d.closing) || 'Good Luck, Play Well, Have Fun';
  const flightNums = Object.keys(ctx.flights || {}).sort((a, b) => Number(a) - Number(b));

  const subject = `${title}: ${tee}, ${start}${shotgun ? ' shotgun' : ''}`;

  // ---------- plain text ----------
  const T = [];
  T.push(`Hi ${first},`, '', `${title}`, [when, courseName].filter(Boolean).join(' at '), '');
  T.push(`YOUR START:  ${tee}`, `TIME:        ${start}${shotgun ? ' shotgun start' : ''}`);
  if (me.flight) T.push(`FLIGHT:      ${me.flight}`);
  if (me.tee) T.push(`TEES:        ${me.tee}`);
  if (hcp) T.push(`HANDICAP:    ${hcp}`);
  T.push('', 'YOUR GROUP:', ...card.players.map(p => `  ${p.name}${_bbsHcp(p.handicap) ? ' (' + _bbsHcp(p.handicap) + ')' : ''}${p === me ? '  <- you' : ''}`));
  if (before.length) T.push('', 'BEFORE YOU PLAY:', ...before.map(l => `  - ${l}`));
  if (format.length || rules.length) T.push('', 'RULES REMINDER:', ...format.map(l => `  - ${l}`), ...rules.map(l => `  - ${l}`));
  if (after.length) T.push('', ...after.map(l => `  - ${l}`));
  T.push('', `FULL PAIRINGS - ${title}`, [courseName, when].filter(Boolean).join(' - '));
  for (const c of ctx.cards) T.push(`${_bbsTee(c.label)}   ${_bbsTime(c.start || ev.startTime || '')}`, ...c.players.map(p => `    ${p.name}${_bbsHcp(p.handicap) ? '  ' + _bbsHcp(p.handicap) : ''}`));
  if (flightNums.length) { T.push('', 'FLIGHTS'); for (const f of flightNums) T.push(`Flight ${f}`, ...ctx.flights[f].map(n => `    ${_bbsFn(n)}${_bbsFh(n) ? '  ' + _bbsFh(n) : ''}`)); }
  T.push('', 'Printed pairings and flights are also on the counter in the pro shop.', '', closing);
  const body = T.join('\n');

  // ---------- HTML ----------
  const green = '#0B1F33', gold = '#C9A86A', ink = '#1b1f1c', muted = '#4a5550';
  const font = 'font-family:Arial,Helvetica,sans-serif;';
  const serif = "font-family:'Times New Roman',Times,serif;";
  const tile = (label, value, size, bg, border, w) => `<td valign="top" width="${w || ''}" style="padding:5px;">
      <div style="background:${bg};border:${border};border-radius:14px;padding:12px 12px;">
        <div style="${font}font-size:14px;font-weight:bold;letter-spacing:1px;white-space:nowrap;color:${muted};text-transform:uppercase;">${label}</div>
        <div style="${font}font-size:${size}px;font-weight:bold;color:${green};line-height:1.1;margin-top:4px;white-space:nowrap;">${value}</div>
      </div></td>`;
  const bullets = list => list.map(l => `<tr><td valign="top" style="${font}font-size:20px;color:${gold};padding:4px 10px 4px 0;">&#9679;</td><td style="${font}font-size:19px;line-height:1.45;color:${ink};padding:4px 0;">${_bbsE(l)}</td></tr>`).join('');
  const section = (heading, inner) => `<tr><td style="padding:22px 22px 4px 22px;">
      <div style="${font}font-size:22px;font-weight:bold;color:${green};border-bottom:3px solid ${gold};padding-bottom:6px;margin-bottom:10px;">${heading}</div>${inner}</td></tr>`;

  const small = [];
  if (me.flight) small.push(tile('Flight', _bbsE(me.flight), 30, '#F8F6EF', '1px solid #E6DFCC'));
  if (me.tee) small.push(tile('Tees', _bbsE(me.tee), 26, '#F8F6EF', '1px solid #E6DFCC'));
  if (hcp) small.push(tile('Handicap', _bbsE(hcp), 30, '#F8F6EF', '1px solid #E6DFCC'));

  const group = card.players.map(p => p === me
    ? `<tr><td style="${font}font-size:24px;font-weight:bold;color:${ink};padding:9px 14px;background:#FFF6D6;border-left:6px solid ${gold};">${_bbsE(p.name)} <span style="font-size:17px;color:${muted};font-weight:normal;">(you)</span>${_bbsHcp(p.handicap) ? `<span style="float:right;font-size:20px;color:${green};">${_bbsE(_bbsHcp(p.handicap))}</span>` : ''}</td></tr>`
    : `<tr><td style="${font}font-size:24px;color:${ink};padding:9px 14px;border-left:6px solid #E6DFCC;">${_bbsE(p.name)}${_bbsHcp(p.handicap) ? `<span style="float:right;font-size:20px;color:${muted};">${_bbsE(_bbsHcp(p.handicap))}</span>` : ''}</td></tr>`).join('<tr><td style="height:6px;line-height:6px;font-size:0;">&nbsp;</td></tr>');

  // Full pairings: same look as the pro-shop sheet (bold italic "Tee #1A   9:00 am", rule, names)
  const pairBlock = c => {
    const mine = c === card;
    return `<div style="margin:0 0 14px 0;${mine ? `background:#FFF6D6;border:2px solid ${gold};border-radius:8px;padding:6px 8px;` : 'padding:0 2px;'}">
      <div style="${serif}font-size:20px;font-weight:bold;font-style:italic;color:#000;border-bottom:2px solid #000;padding-bottom:2px;white-space:nowrap;text-align:left;">${_bbsE(_bbsTee(c.label))}&nbsp;&nbsp;&nbsp;${_bbsE(String(c.start || ev.startTime || '').toLowerCase())}</div>
      ${nameRows((c.players || []).map(p => ({ name: p.name, h: _bbsHcp(p.handicap), me: p === me })), x => x.me)}
    </div>`;
  };
  const nameRows = (list, isMe) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:2px;">${list.map((x, i) => {
      const bg = isMe(x) ? '#FFE9A8' : (i % 2 ? '#F3EEE2' : '#ffffff');
      return `<tr><td align="left" style="${serif}font-size:18px;color:#000;padding:4px 6px 4px 12px;background:${bg};${isMe(x) ? 'font-weight:bold;' : ''}">${_bbsE(x.name)}</td><td align="right" style="${serif}font-size:17px;color:#333;padding:4px 8px;background:${bg};white-space:nowrap;${isMe(x) ? 'font-weight:bold;' : ''}">${_bbsE(x.h)}</td></tr>`;
    }).join('')}</table>`;
  // Columns that sit side by side on a computer and stack on a phone (no media queries needed).
  const twoCol = (items, render) => {
    const half = Math.ceil(items.length / 2);
    const col = list => `<div style="display:inline-block;vertical-align:top;width:100%;max-width:290px;margin:0 6px;">${list.map(render).join('')}</div>`;
    return `<div style="text-align:center;font-size:0;">${col(items.slice(0, half))}${col(items.slice(half))}</div>`;
  };
  const flightBlock = f => `<div style="margin:0 0 14px 0;${String(f) === String(me.flight) ? `background:#FFF6D6;border:2px solid ${gold};border-radius:8px;padding:6px 8px;` : 'padding:0 2px;'}">
      <div style="${serif}font-size:20px;font-weight:bold;font-style:italic;color:#000;border-bottom:2px solid #000;padding-bottom:2px;text-align:left;">Flight ${_bbsE(f)}</div>
      ${nameRows(ctx.flights[f].map(n => ({ name: _bbsFn(n), h: _bbsFh(n) })), x => x.name === me.name)}</div>`;

  const html = `<div style="background:#F8F6EF;padding:12px 4px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:660px;table-layout:fixed;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #E6DFCC;">
  <tr><td style="background:${green};padding:22px 22px 20px 22px;">${ctx.orgId && ctx.orgId !== STERLING ? '' : _BBS_CREST_IMG}
    <div style="${font}font-size:14px;font-weight:bold;letter-spacing:2px;color:${gold};text-transform:uppercase;">${_bbsE(ctx.orgTitle || 'Sterling Country Club MGA')}</div>
    <div style="${font}font-size:30px;font-weight:bold;color:#ffffff;line-height:1.2;margin-top:6px;">${_bbsE(title)}</div>
    <div style="${font}font-size:19px;color:#E9E4D6;margin-top:6px;">${_bbsE([when, courseName].filter(Boolean).join(' · '))}</div>
  </td></tr>
  <tr><td style="padding:22px 22px 6px 22px;${font}font-size:24px;color:${ink};">Hi ${_bbsE(first)}, here's where you start:</td></tr>
  <tr><td style="padding:6px 12px 0 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      ${tile('Your tee', _bbsE(tee.replace(/^Tee\s*/, '')), 48, '#FFF6D6', `3px solid ${gold}`, '45%')}
      ${tile(shotgun ? 'Shotgun' : 'Tee time', _bbsE(start), 36, '#FFF6D6', `3px solid ${gold}`, '55%')}
    </tr></table>
    ${small.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${small.join('')}</tr></table>` : ''}
  </td></tr>
  ${section('Your group', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${group}</table>`)}
  ${before.length ? section('Before you play', `<table role="presentation" cellpadding="0" cellspacing="0">${bullets(before)}</table>`) : ''}
  ${(format.length || rules.length) ? section('Rules reminder', `<table role="presentation" cellpadding="0" cellspacing="0">${bullets([...format, ...rules])}</table>`) : ''}
  ${after.length ? section('After the round', `<table role="presentation" cellpadding="0" cellspacing="0">${bullets(after)}</table>`) : ''}
  ${section('Full pairings', `<div style="${serif}text-align:center;margin:4px 0 14px 0;"><div style="${font}font-size:15px;color:${muted};margin-bottom:6px;">Number after each name = playing handicap</div><div style="font-size:22px;font-weight:bold;font-style:italic;">${_bbsE(title)}</div><div style="font-size:18px;font-weight:bold;">${_bbsE(courseName)}</div><div style="font-size:17px;font-weight:bold;">${_bbsE(when)}</div></div>${twoCol(ctx.cards, pairBlock)}`)}
  ${flightNums.length ? section('Flights', twoCol(flightNums, flightBlock)) : ''}
  <tr><td style="padding:18px 22px 24px 22px;${font}font-size:18px;color:${muted};line-height:1.5;">
    Printed pairings and flights are also on the counter in the pro shop.<br><br>
    <span style="font-size:22px;font-weight:bold;color:${green};">${_bbsE(closing)}</span>
  </td></tr>
</table></div>`;

  return { subject, body, html };
}

// Groups, flights, tournament-sheet lines and local rules for the personal pairings email.
export async function pairingsContext(ev) {
  const courseId = ev.courseId || 'sterling';
  const [course, tees, entries] = await Promise.all([
    wixData.get('Courses', courseId, SA).catch(() => null),
    ALL(wixData.query('Tees').eq('courseId', courseId)),
    ALL(wixData.query('Entries').eq('eventId', ev._id).eq('status', 'entered'))
  ]);
  const cards = (_bbsBuildCards(ev, course, tees, entries) || {}).cards || [];
  let sheet = { rows: [] };
  try { sheet = _bbsBuildSheet(ev, course) || sheet; } catch (e) { /* sheet is optional */ }
  const d = Object.assign({}, _bbsDefaults, ev.details || {});
  let rules = [];
  try { rules = _bbsRuleLines(d) || []; } catch (e) { /* rules are optional */ }
  const flights = {};
  cards.forEach(c => (c.players || []).forEach(p => { if (p.flight) (flights[p.flight] = flights[p.flight] || []).push({ name: p.name, handicap: p.handicap }); }));
  const cn = ev.courseName || (course && course.title) || '';
  const venue = (!cn || /sterling/i.test(cn)) ? 'Sterling Country Club' : cn;
  const org = await wixData.get('Organizations', ev.organizationId || STERLING, SA).catch(() => null);
  return { course, cards, sheet, rules, flights, d, venue, orgId: ev.organizationId || STERLING, orgTitle: (org && org.title) || '' };
}

const _bbsTestBanner = to => `<div style="background:#FFF3CD;border:1px solid #E0C36A;padding:10px 14px;font:16px Arial,Helvetica,sans-serif;color:#5a4500;">Test mode: this was meant for ${String((to && to.firstName) || '').replace(/[<>&]/g, '')} ${String((to && to.lastName) || '').replace(/[<>&]/g, '')}</div>`;

// ---- Board elections: nominations, nominee acceptance, secret ballot ----
// Works for any organization (MGA, LGA, ...): everything is keyed by organizationId.
// BoardElections  one row per election (title, seats, dates, status draft/open/archived)
// BoardNominees   `${electionId}-${memberId}`: who was nominated, accepted?, approved for ballot?, incumbent?
// BoardVoters     `${electionId}-${memberId}`: only records THAT a member voted (one ballot each)
// BoardVotes      one row per pick with no voter on it, so the vote stays secret
// Each group's own link (Sterling MGA: /members?club=sterling-mga), not the old wixstudio address (Kevin, Dec 13 2026).
const _elPortal = e => orgLink({ _id: (e && e.organizationId) || STERLING });
let _elecReady = false;
async function ensureElectionCollections() {
  if (_elecReady) return;
  for (const id of ['BoardElections', 'BoardNominees', 'BoardVoters', 'BoardVotes']) {
    const ok = await wixData.query(id).limit(1).find(SA).then(() => true).catch(() => false);
    if (!ok) {
      try {
        await _bbsElevate(_bbsCollections.createDataCollection)({
          _id: id, displayName: id,
          permissions: { read: 'ADMIN', insert: 'ADMIN', update: 'ADMIN', remove: 'ADMIN' }
        });
      } catch (e) { console.error('Could not create collection ' + id, e); }
    }
  }
  _elecReady = true;
}
const _elT = d => (d ? new Date(d).getTime() : 0);
const _elName = m => `${m.nickname || m.firstName || ''} ${m.lastName || ''}`.trim();
const _elSort = (a, b) => String(a.name).split(' ').slice(-1)[0].localeCompare(String(b.name).split(' ').slice(-1)[0]) || String(a.name).localeCompare(String(b.name));
const _elDay = d => (d ? new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' }) : '');
const _elWhen = d => (d ? new Date(d).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }) : '');

export function electionStage(e, now = new Date()) {
  if (!e || e.status !== 'open') return e && e.status === 'archived' ? 'archived' : 'draft';
  const t = now.getTime();
  if (_elT(e.votingClose) && t >= _elT(e.votingClose)) return 'closed';
  if (_elT(e.votingOpen) && t >= _elT(e.votingOpen)) return 'voting';
  if (!_elT(e.nominationsClose) || t < _elT(e.nominationsClose)) return 'nominations';
  return 'between';
}
export async function currentElection(orgId) {
  await ensureElectionCollections();
  const r = await wixData.query('BoardElections').eq('organizationId', orgId).ne('status', 'archived').descending('_createdDate').limit(1).find(SA);
  return r.items[0] || null;
}
async function _elMembers(orgId) {
  return ALL(wixData.query('Members').eq('organizationId', orgId).ne('active', false));
}
async function _elNominees(e) {
  return ALL(wixData.query('BoardNominees').eq('electionId', e._id));
}

// What a member sees on the portal.
export async function electionForMember(member) {
  if (!member) return null;
  const e = await currentElection(member.organizationId);
  const stage = electionStage(e);
  if (!e || stage === 'draft' || stage === 'archived') return null;
  const [noms, voted, members] = await Promise.all([
    _elNominees(e),
    wixData.get('BoardVoters', `${e._id}-${member._id}`, SA).catch(() => null),
    stage === 'nominations' ? _elMembers(member.organizationId) : Promise.resolve([])
  ]);
  const mine = noms.find(n => n.memberId === member._id);
  return {
    id: e._id, title: e.title, seats: Number(e.seats) || 3, stage, note: e.note || '',
    nominationsClose: e.nominationsClose || null, votingOpen: e.votingOpen || null, votingClose: e.votingClose || null,
    incumbents: noms.filter(n => n.incumbent && n.accepted !== false).map(n => n.name),
    myNominations: noms.filter(n => (n.nominatedBy || []).includes(member._id)).map(n => n.name),
    myStatus: mine && !mine.incumbent ? (mine.accepted === true ? 'accepted' : mine.accepted === false ? 'declined' : 'pending') : null,
    voted: !!voted,
    ballot: noms.filter(n => n.accepted === true && n.approved).map(n => ({ id: n.memberId, name: n.name, incumbent: !!n.incumbent })).sort(_elSort),
    members: members.map(m => ({ id: m._id, name: _elName(m) })).filter(m => m.name).sort(_elSort)
  };
}

function _elNominationEmail(e, m) {
  const seats = Number(e.seats) || 3;
  const body = [
    `Hi ${m.nickname || m.firstName || ''},`, '',
    `Congratulations! You have been nominated for the ${e.title}.`, '',
    `There ${seats === 1 ? 'is 1 seat' : `are ${seats} seats`} open. Before your name can go on the ballot, please let us know if you are willing to serve.`, '',
    `Log in to the member site with your last name and GHIN number, then tap ACCEPT or DECLINE at the top of your home page:`,
    _elPortal(e), '',
    e.votingOpen ? `Voting runs ${_elDay(e.votingOpen)}${e.votingClose ? ' through ' + _elDay(e.votingClose) : ''}.` : '',
    '', 'Thank you for helping keep our MGA strong and active!'
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  const big = 'font-family:Arial,Helvetica,sans-serif;';
  const html = `<div style="background:#F8F6EF;padding:12px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E6DFCC;">
<tr><td style="background:#0B1F33;padding:22px;">${(e && e.organizationId === 'sterling-mga') ? _BBS_CREST_IMG : ''}<div style="${big}font-size:14px;font-weight:bold;letter-spacing:2px;color:#C9A86A;">YOU'VE BEEN NOMINATED</div><div style="${big}font-size:28px;font-weight:bold;color:#fff;margin-top:6px;">${_bbsE(e.title)}</div></td></tr>
<tr><td style="padding:22px;${big}font-size:21px;line-height:1.5;color:#1b1f1c;">Hi ${_bbsE(m.nickname || m.firstName || '')},<br><br>Congratulations! A fellow member nominated you for the board. There ${seats === 1 ? 'is <b>1 seat</b>' : `are <b>${seats} seats</b>`} open.<br><br>Before your name can go on the ballot, please tell us if you are willing to serve.</td></tr>
<tr><td style="padding:0 22px 8px 22px;"><a href="${_elPortal(e)}" style="display:block;background:#C9A86A;color:#1b1f1c;text-decoration:none;text-align:center;${big}font-size:24px;font-weight:bold;padding:18px;border-radius:14px;">Accept or decline</a>
<div style="${big}font-size:17px;color:#4a5550;margin-top:10px;">Log in with your last name and GHIN number. The Accept / Decline buttons are at the top of your home page.</div></td></tr>
${e.votingOpen ? `<tr><td style="padding:14px 22px;${big}font-size:20px;color:#1b1f1c;"><b>Voting:</b> ${_bbsE(_elDay(e.votingOpen))}${e.votingClose ? ' &ndash; ' + _bbsE(_elDay(e.votingClose)) : ''}</td></tr>` : ''}
<tr><td style="padding:10px 22px 24px 22px;${big}font-size:20px;font-weight:bold;color:#0B1F33;">Thank you for helping keep our MGA strong and active!</td></tr></table></div>`;
  return { subject: `You've been nominated for the ${e.title}`, body, html };
}

async function _elAddNominee(e, m, byId) {
  const key = `${e._id}-${m._id}`;
  const cur = await wixData.get('BoardNominees', key, SA).catch(() => null);
  if (cur) {
    if (byId && !(cur.nominatedBy || []).includes(byId)) { cur.nominatedBy = [...(cur.nominatedBy || []), byId]; await wixData.update('BoardNominees', cur, SA); }
    return { added: false, emailed: false };
  }
  await wixData.insert('BoardNominees', { _id: key, electionId: e._id, organizationId: e.organizationId, memberId: m._id, name: _elName(m), nominatedBy: byId ? [byId] : [], accepted: null, approved: false, incumbent: false }, SA);
  let emailed = false;
  if (m.email) {
    const msg = _elNominationEmail(e, m);
    const r = await sendEmail({ firstName: m.nickname || m.firstName, lastName: m.lastName, email: m.email }, msg.subject, msg.body, msg.html).catch(() => ({}));
    emailed = !!(r && r.ok);
  }
  return { added: true, emailed };
}

export async function electionNominate(member, ids) {
  const e = await currentElection(member.organizationId);
  if (electionStage(e) !== 'nominations') throw new Error('Nominations are not open right now.');
  ids = [...new Set((ids || []).filter(Boolean))].slice(0, Math.max(4, Number(e.seats) || 3));
  if (!ids.length) throw new Error('Pick at least one member to nominate.');
  const byId = new Map((await _elMembers(member.organizationId)).map(m => [m._id, m]));
  let added = 0;
  for (const id of ids) { const m = byId.get(id); if (!m) continue; const r = await _elAddNominee(e, m, member._id); if (r.added) added++; }
  return { ok: true, count: ids.length, added };
}

export async function electionRespond(member, accept) {
  const e = await currentElection(member.organizationId);
  if (!e) throw new Error('There is no board election right now.');
  const n = await wixData.get('BoardNominees', `${e._id}-${member._id}`, SA).catch(() => null);
  if (!n) throw new Error('We could not find your nomination.');
  n.accepted = !!accept; n.respondedAt = new Date();
  await wixData.update('BoardNominees', n, SA);
  return { accepted: n.accepted };
}

export async function electionVote(member, ids) {
  const e = await currentElection(member.organizationId);
  if (electionStage(e) !== 'voting') throw new Error('Voting is not open right now.');
  const seats = Number(e.seats) || 3;
  ids = [...new Set((ids || []).filter(Boolean))];
  if (!ids.length) throw new Error('Pick at least one name.');
  if (ids.length > seats) throw new Error(`You can vote for up to ${seats}.`);
  const onBallot = new Set((await _elNominees(e)).filter(n => n.accepted === true && n.approved).map(n => n.memberId));
  if (ids.some(id => !onBallot.has(id))) throw new Error('One of those names is not on the ballot.');
  try { await wixData.insert('BoardVoters', { _id: `${e._id}-${member._id}`, electionId: e._id, votedAt: new Date() }, SA); }
  catch (err) { throw new Error('You have already voted. Thank you!'); }
  await wixData.bulkInsert('BoardVotes', ids.map(id => ({ electionId: e._id, nomineeId: id })), SA);
  return { ok: true, count: ids.length };
}

// ---- board side ----
export async function electionBoardView(orgId) {
  const e = await currentElection(orgId);
  const members = (await _elMembers(orgId)).map(m => ({ id: m._id, name: _elName(m) })).filter(m => m.name).sort(_elSort);
  const out = { election: e, stage: electionStage(e), members, nominees: [], ballotsCast: 0, results: null, membersCount: members.length };
  if (!e) return out;
  const [noms, voters] = await Promise.all([_elNominees(e), ALL(wixData.query('BoardVoters').eq('electionId', e._id))]);
  out.nominees = noms.map(n => ({ id: n.memberId, name: n.name, nominations: (n.nominatedBy || []).length, accepted: n.accepted === undefined ? null : n.accepted, approved: !!n.approved, incumbent: !!n.incumbent })).sort(_elSort);
  out.ballotsCast = voters.length;
  if (out.stage === 'closed') {
    const tally = {};
    (await ALL(wixData.query('BoardVotes').eq('electionId', e._id))).forEach(v => { tally[v.nomineeId] = (tally[v.nomineeId] || 0) + 1; });
    out.results = out.nominees.filter(n => n.approved && n.accepted === true).map(n => ({ name: n.name, votes: tally[n.id] || 0, incumbent: n.incumbent })).sort((a, b) => b.votes - a.votes);
  }
  return out;
}

export async function electionSave(orgId, data) {
  await ensureElectionCollections();
  data = data || {};
  const cur = data._id ? await wixData.get('BoardElections', data._id, SA).catch(() => null) : null;
  const d = v => (v ? new Date(v) : null);
  const rec = Object.assign(cur || { organizationId: orgId, status: 'draft' }, {
    title: String(data.title || (cur && cur.title) || 'Board Election').slice(0, 120),
    seats: Math.max(1, Math.min(9, Number(data.seats) || 3)),
    nominationsClose: d(data.nominationsClose), votingOpen: d(data.votingOpen), votingClose: d(data.votingClose),
    note: String(data.note || '').slice(0, 1000)
  });
  if (['draft', 'open', 'archived'].includes(data.status)) rec.status = data.status;
  const saved = cur ? await wixData.update('BoardElections', rec, SA) : await wixData.insert('BoardElections', rec, SA);
  // Incumbents up for re-election go straight onto the ballot (the board can still remove them).
  if (Array.isArray(data.incumbentIds)) {
    const byId = new Map((await _elMembers(orgId)).map(m => [m._id, m]));
    for (const id of data.incumbentIds) {
      const m = byId.get(id); if (!m) continue;
      const key = `${saved._id}-${id}`;
      const n = await wixData.get('BoardNominees', key, SA).catch(() => null);
      const row = Object.assign(n || { _id: key, electionId: saved._id, organizationId: orgId, memberId: id, name: _elName(m), nominatedBy: [] }, { incumbent: true, accepted: true, approved: true });
      if (n) await wixData.update('BoardNominees', row, SA); else await wixData.insert('BoardNominees', row, SA);
    }
  }
  return saved;
}

// action: approve | unapprove | remove | accepted | declined | add (add = board enters a paper nomination; emails the nominee)
export async function electionNomineeAction(orgId, memberId, action, byId) {
  const e = await currentElection(orgId);
  if (!e) throw new Error('Set up the election first.');
  if (action === 'add') {
    const m = (await _elMembers(orgId)).find(x => x._id === memberId);
    if (!m) throw new Error('Member not found.');
    return _elAddNominee(e, m, byId);
  }
  const key = `${e._id}-${memberId}`;
  const n = await wixData.get('BoardNominees', key, SA).catch(() => null);
  if (!n) throw new Error('Nominee not found.');
  if (action === 'remove') { await wixData.remove('BoardNominees', key, SA); return { removed: true }; }
  if (action === 'approve') n.approved = true;
  if (action === 'unapprove') n.approved = false;
  if (action === 'accepted') n.accepted = true;
  if (action === 'declined') n.accepted = false;
  await wixData.update('BoardNominees', n, SA);
  return { ok: true };
}

function _elAnnounceEmail(e, kind, incumbents) {
  const big = 'font-family:Arial,Helvetica,sans-serif;';
  const seats = Number(e.seats) || 3;
  const voting = kind === 'voting';
  const head = voting ? 'VOTING IS OPEN!' : 'NOMINATIONS ARE OPEN!';
  const lines = voting
    ? [`Please vote for up to ${seats} members for the ${e.title}.`, e.votingClose ? `Voting closes ${_elWhen(e.votingClose)}.` : '']
    : [`There ${seats === 1 ? 'is 1 seat' : `are ${seats} seats`} available on the ${e.title}.`, 'Serving on the Board is a great opportunity to help shape our tournaments, activities, and the future of the MGA. Please consider nominating a fellow member, or yourself!', 'Before you nominate someone, please check that they are willing to serve if elected. Each nominee also gets an email asking them to accept.'];
  const dates = [
    !voting && e.nominationsClose ? ['Nominations close', _elWhen(e.nominationsClose)] : null,
    e.votingOpen ? ['Voting', `${_elDay(e.votingOpen)}${e.votingClose ? ' through ' + _elDay(e.votingClose) : ''}`] : null
  ].filter(Boolean);
  const subject = voting ? `Vote now: ${e.title}` : `${e.title}: nominations are open`;
  const body = [head, '', ...lines.filter(Boolean), '',
    incumbents.length ? `Up for re-election: ${incumbents.join(', ')}` : '',
    ...dates.map(([a, b]) => `${a}: ${b}`), '',
    `${voting ? 'Vote' : 'Nominate'} here (log in with your last name and GHIN number):`, _elPortal(e), '',
    e.note || '', 'Thank you for helping keep our MGA strong and active!'].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  const html = `<div style="background:#F8F6EF;padding:12px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E6DFCC;">
<tr><td style="background:#0B1F33;padding:24px 22px;text-align:center;">${(e && e.organizationId === 'sterling-mga') ? _BBS_CREST_IMG : ''}<div style="${big}font-size:16px;font-weight:bold;letter-spacing:2px;color:#C9A86A;">${_bbsE(String(e.title).toUpperCase())}</div><div style="${big}font-size:32px;font-weight:bold;color:#fff;margin-top:8px;">${head}</div></td></tr>
<tr><td style="padding:22px;${big}font-size:21px;line-height:1.5;color:#1b1f1c;">${lines.filter(Boolean).map(l => `<p style="margin:0 0 14px 0;">${_bbsE(l)}</p>`).join('')}</td></tr>
${incumbents.length ? `<tr><td style="padding:0 22px 10px 22px;"><div style="background:#F8F6EF;border:1px solid #E6DFCC;border-radius:12px;padding:14px 16px;${big}"><div style="font-size:15px;font-weight:bold;letter-spacing:1px;color:#4a5550;">UP FOR RE-ELECTION</div><div style="font-size:22px;font-weight:bold;color:#0B1F33;margin-top:4px;">${incumbents.map(_bbsE).join(', ')}</div></div></td></tr>` : ''}
${dates.map(([a, b]) => `<tr><td style="padding:6px 22px;"><div style="background:#FFF6D6;border:3px solid #C9A86A;border-radius:12px;padding:12px 16px;${big}"><div style="font-size:15px;font-weight:bold;letter-spacing:1px;color:#4a5550;">${_bbsE(a.toUpperCase())}</div><div style="font-size:23px;font-weight:bold;color:#0B1F33;margin-top:2px;">${_bbsE(b)}</div></div></td></tr>`).join('')}
<tr><td style="padding:16px 22px 6px 22px;"><a href="${_elPortal(e)}" style="display:block;background:#0B1F33;color:#fff;text-decoration:none;text-align:center;${big}font-size:24px;font-weight:bold;padding:18px;border-radius:14px;">${voting ? 'Vote now' : 'Nominate a member'}</a>
<div style="${big}font-size:17px;color:#4a5550;margin-top:8px;text-align:center;">Log in with your last name and GHIN number.</div></td></tr>
${e.note ? `<tr><td style="padding:10px 22px;${big}font-size:19px;color:#1b1f1c;">${_bbsE(e.note)}</td></tr>` : ''}
<tr><td style="padding:14px 22px 24px 22px;${big}font-size:20px;font-weight:bold;color:#0B1F33;text-align:center;">Thank you for helping keep our MGA strong and active!</td></tr></table></div>`;
  return { subject, body, html };
}

// kind: 'nominations' | 'voting'. Sends to every active member with an email (test mode still applies).
export async function electionAnnounce(orgId, kind, previewOnly) {
  const e = await currentElection(orgId);
  if (!e) throw new Error('Set up the election first.');
  const incumbents = (await _elNominees(e)).filter(n => n.incumbent && n.accepted !== false).map(n => n.name);
  const msg = _elAnnounceEmail(e, kind === 'voting' ? 'voting' : 'nominations', incumbents);
  if (previewOnly) return msg;
  const members = await _elMembers(orgId);
  let sent = 0, skipped = 0;
  for (const m of members) {
    if (!m.email) { skipped++; continue; }
    const r = await sendEmail({ firstName: m.nickname || m.firstName, lastName: m.lastName, email: m.email }, msg.subject, msg.body, msg.html).catch(() => ({}));
    if (r && r.ok) sent++; else skipped++;
  }
  return { sent, skipped };
}


// ---- Tell Kevin: signed identity token (site-wide button) ----
const _TELL_KEY = '86c6bc245b292de9c6ee2d7d392a501290d3ab61db6386a8';
export function tellSign(p) {
  const body = Buffer.from(JSON.stringify(Object.assign({}, p, { x: Date.now() + 30 * 864e5 }))).toString('base64url');
  const sig = _bbsCrypto.createHmac('sha256', _TELL_KEY).update(body).digest('base64url');
  return body + '.' + sig;
}
export function tellVerify(tok) {
  try {
    const parts = String(tok || '').split('.');
    if (parts.length !== 2) return null;
    const exp = _bbsCrypto.createHmac('sha256', _TELL_KEY).update(parts[0]).digest('base64url');
    if (exp !== parts[1]) return null;
    const p = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!p.x || p.x < Date.now()) return null;
    return p;
  } catch (e) { return null; }
}


// ---- Tell Kevin alerts: phone push (Wix app), text if texting is set up, and email ----
const _KEVIN_EMAIL = 'sskevin71@gmail.com';
const _KEVIN_CELL = '3379624558';
export async function alertKevin({ who, page, url, text, email, title }) {
  const out = { push: false, text: false, email: false };
  const t = String(text || '').trim();
  const short = t.length > 160 ? t.slice(0, 157) + '...' : t;
  const head = 'Tell Kevin: ' + (who || 'Someone');
  try {
    await _bbsNotif.notify(head + (title ? ' (' + title + ')' : '') + ' on ' + page + ': ' + short, ['Mobile', 'Dashboard', 'Browser'], {
      title: head, actionTitle: 'Open the page', actionTarget: url ? { url } : undefined, recipients: { role: 'Owner' }
    });
    out.push = true;
  } catch (e) { out.pushError = String((e && e.message) || e); }
  try {
    const r = await sendTextReal(_KEVIN_CELL, head + ' on ' + page + ': ' + short + (url ? ' ' + url : ''));
    out.text = !!(r && r.ok); if (!out.text) out.textError = r && r.reason;
  } catch (e) { out.textError = String((e && e.message) || e); }
  try {
    const body = 'From: ' + (who || 'Someone') + (title ? ' (' + title + ')' : '') + (email ? ' <' + email + '>' : '') +
      '\nPage: ' + page + (url ? '\nLink: ' + url : '') + '\nWhen: ' + new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' }) + '\n\n' + t;
    await sendEmail(_KEVIN_EMAIL, head + ' on ' + page, body);
    out.email = true;
  } catch (e) { out.emailError = String((e && e.message) || e); }
  await outboxLog('tellKevin', who || '', 'Kevin', page, t, JSON.stringify(out));
  return out;
}
