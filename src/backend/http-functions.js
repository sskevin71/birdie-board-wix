import { serverError } from 'wix-http-functions';
import { verifyStripeSignature, handleStripeEvent } from 'backend/stripeWebhook';
// Birdie Board Solutions — incoming notifications.
// POST https://<site>/_functions/ghinScore  with header  x-bb-key: <BB_WEBHOOK_KEY secret>  and body {"ghin":"1234567"}
// pulls that golfer from GHIN right away (for a GHIN or club system that can notify when a score is posted).
import { ok, badRequest, forbidden, notFound, response } from 'wix-http-functions';
import wixData from 'wix-data';
import { getSecret } from 'wix-secrets-backend';
import { runSync } from 'backend/handicapSync';
import { joinClubGate } from 'backend/clubList';
import { sendEmail, orgInfo, tellVerify, alertKevin } from 'backend/messageCenter';
import { contactRoute, contactRow } from 'backend/contactUs';
import { hcpText } from 'backend/handicaps';
import { LT_MARK_SVG } from 'backend/ltLogo';

export async function post_ghinScore(request) {
  let key = '';
  try { key = await getSecret('BB_WEBHOOK_KEY'); } catch (e) { return forbidden({ body: { error: 'not enabled' } }); }
  if (!key || request.headers['x-bb-key'] !== key) return forbidden({ body: { error: 'bad key' } });
  const body = await request.body.json().catch(() => ({}));
  const ghins = [].concat(body.ghin || body.ghins || []).map(String).filter(Boolean).slice(0, 50);
  if (!ghins.length) return badRequest({ body: { error: 'ghin required' } });
  const run = await runSync('eventWeek', ghins, 'GHIN score posted');
  return ok({ headers: { 'Content-Type': 'application/json' }, body: { pulled: run.pulled, indexChanges: run.indexChanges, newScores: run.newScores, entriesUpdated: run.entriesUpdated, errors: run.errors } });
}

/* ---------------- The golf pro's pairings approval page: GET shows the pairings, POST records Approve / Request changes ---------------- */
const SA = { suppressAuth: true };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const html = body => ok({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, body });
function page(review, ev, done) {
  const day = ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' }) : '';
  const status = { sent: 'Waiting for your review', approved: 'Approved', changes: 'Changes requested' }[review.status] || review.status;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pairings for approval</title>
<style>body{margin:0;font:18px/1.45 system-ui,sans-serif;background:#f6f4ee;color:#1b1f1c}header{background:#1F3A2B;color:#fff;padding:14px 16px}h1{font-size:20px;margin:0}main{max-width:720px;margin:0 auto;padding:14px}
.card{background:#fff;border:1px solid #e3dfd3;border-radius:12px;padding:12px 14px;margin:0 0 10px}.muted{color:#5b6660;font-size:15px}b.g{color:#1F3A2B}
table{width:100%;border-collapse:collapse;font-size:16px}td{padding:6px 4px;border-bottom:1px solid #eee}textarea{width:100%;box-sizing:border-box;font-size:17px;padding:10px;border:2px solid #e3dfd3;border-radius:8px;min-height:90px}
button{width:100%;min-height:54px;font-size:19px;font-weight:700;border-radius:10px;border:0;margin:6px 0;cursor:pointer}.ok{background:#1F3A2B;color:#fff}.alt{background:#fff;color:#1F3A2B;border:2px solid #1F3A2B}.msg{padding:12px;border-radius:8px;background:#e5f4ea;margin:0 0 10px}</style></head><body>
<header><h1>${esc(ev.title)} — pairings for approval</h1><div>${esc(day)}${ev.startTime ? ' · ' + esc(ev.startTime) + (String(ev.startType).toLowerCase() === 'shotgun' ? ' shotgun' : '') : ''}</div></header><main>
${done ? `<div class="msg">${esc(done)}</div>` : ''}<p class="muted">Sent by ${esc(review.sentBy || 'the MGA board')} · Status: <b>${esc(status)}</b>${review.note ? `<br>Note: ${esc(review.note)}` : ''}</p>
${(review.groups || []).map(g => `<div class="card"><b class="g">${esc(g.start || g.label)}</b><table>${g.players.map(p => `<tr><td>${esc(p.name)}</td><td class="muted">${p.flight ? 'Flt ' + p.flight : ''}</td><td class="muted">${esc(p.tee || '')}</td><td class="muted">${p.handicap != null ? 'Hcp ' + esc(hcpText(p.handicap)) : ''}</td></tr>`).join('')}</table></div>`).join('') || '<p>No players yet.</p>'}
<form method="post"><input type="hidden" name="t" value="${esc(review.token)}"><label class="muted" for="n">Changes or notes for the board (optional)</label><textarea id="n" name="note">${esc(review.responseNote || '')}</textarea>
<button class="ok" name="action" value="approve">Approve pairings</button><button class="alt" name="action" value="changes">Request changes</button></form></main></body></html>`;
}
async function reviewFor(token) {
  if (!token || !/^[a-z0-9]{16,40}$/.test(token)) return null;
  return wixData.get('ProReviews', token, SA).catch(() => null);
}
export async function get_pairings(request) {
  const r = await reviewFor(request.query && request.query.t);
  if (!r) return notFound({ headers: { 'Content-Type': 'text/html' }, body: '<p>This link is no longer valid. Ask the MGA board for a new one.</p>' });
  const ev = await wixData.get('Events', r.eventId, SA);
  return html(page(r, ev));
}
export async function post_pairings(request) {
  const form = new URLSearchParams(await request.body.text());
  const r = await reviewFor(form.get('t'));
  if (!r) return notFound({ body: 'Link not valid' });
  const action = form.get('action') === 'approve' ? 'approved' : 'changes';
  Object.assign(r, { status: action, responseNote: String(form.get('note') || '').slice(0, 2000), respondedAt: new Date() });
  await wixData.update('ProReviews', r, SA);
  const ev = await wixData.get('Events', r.eventId, SA);
  // let the board see it in their chat too
  await wixData.insert('BoardChat', { organizationId: r.organizationId, memberId: `pro-${r.token}`, memberName: r.proName || 'Golf pro', eventId: r.eventId,
    text: action === 'approved' ? `Approved the ${ev.title} pairings.${r.responseNote ? ' ' + r.responseNote : ''}` : `Requested changes to the ${ev.title} pairings: ${r.responseNote || '(no note)'}`, fromBoard: false, at: new Date(), seenByBoard: false }, SA).catch(() => null);
  return html(page(r, ev, action === 'approved' ? 'Thanks — the board has your approval.' : 'Thanks — the board will make the changes and send you the pairings again.'));
}


/* ---------- Join the MGA: public request form + no-login approval links ----------
   GET  /_functions/join            the form (share this link with the club's membership director)
   POST /_functions/join            saves the request, sends the director her approval link
   GET  /_functions/membership?t=…  the director's or president's approval page (token = who is deciding)
   POST /_functions/membership      records the decision; director yes → president; president yes → roster */
const JOIN_ORG = 'sterling-mga';
const tok = () => [1, 2, 3, 4].map(() => Math.random().toString(36).slice(2, 10)).join('');
const siteBase = async (orgId) => { const info = await orgInfo(orgId).catch(() => ({})); return (info.siteUrl || 'https://www.birdieboardsolutions.com/members?club=sterling-mga').replace(/\/members.*$/, ''); };
async function orgBits(orgId) {
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  const st = (org && org.settings) || {};
  const pres = (await wixData.query('Members').eq('organizationId', orgId).eq('boardTitle', 'President').find(SA)).items[0] || null;
  return { title: (org && org.title) || 'the MGA', director: st.membershipDirector || null, president: pres ? { name: `${pres.firstName} ${pres.lastName}`, firstName: pres.firstName, email: pres.email || '' } : null };
}
function shell(title, inner) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{margin:0;font:18px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#eef5ec;color:#1b1f1c}
header{background:linear-gradient(90deg,rgba(20,45,30,.94),rgba(20,45,30,.6)),url('https://static.wixstatic.com/media/9c35bb_49e144b5b81f4d339a724116884b8634~mv2.jpg/v1/fill/w_1200,h_300,al_c,q_80/h.jpg') center/cover;color:#fff;padding:22px 18px}
header h1{margin:0;font-size:24px}main{max-width:640px;margin:0 auto;padding:16px}.card{background:#fff;border:1px solid #e6e1d2;border-radius:16px;padding:16px;margin:0 0 14px;box-shadow:0 6px 18px rgba(31,58,43,.06)}
label{display:block;font-weight:600;margin:12px 0 4px}input,select,textarea{width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #cfcab9;border-radius:10px;min-height:48px}
.chk{display:flex;gap:10px;align-items:flex-start;font-weight:400}.chk input{width:24px;min-height:24px;margin-top:3px}
.btn{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:12px;padding:14px 18px;font:600 18px system-ui;min-height:52px;cursor:pointer;background:#1F3A2B;color:#fff;margin:6px 8px 0 0}.btn.alt{background:#fff;color:#1F3A2B;border:2px solid #1F3A2B}.btn.red{background:#9a3b1b}
.muted{color:#5b6660;font-size:15px}.ok{background:#e5f4ea;border-left:5px solid #1d7a3e;padding:12px;border-radius:8px}.err{background:#fbe9e3;border-left:5px solid #9a3b1b;padding:12px;border-radius:8px}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0}dt{color:#5b6660}dd{margin:0;font-weight:600}</style></head>
<body><header><h1>⛳ ${esc(title)}</h1></header><main>${inner}</main></body></html>`;
}
const joinForm = (o, err, v) => shell(`Join the ${o.title}`, `${err ? `<p class="err">${esc(err)}</p>` : ''}
<div class="card"><p style="margin-top:0">Welcome to the club! The Men's Golf Association runs the weekend tournaments, Player of the Year and season events.</p>
<p class="muted" style="margin-bottom:0"><b>Who can join:</b> MGA membership is open to <b>full, 7-day members</b> of the club. Your request goes to the club's membership director to confirm your membership, then to the MGA president.</p></div>
<form class="card" method="post">
<input type="hidden" name="org" value="${esc(v.org || JOIN_ORG)}">
<label for="f">First name</label><input id="f" name="firstName" required value="${esc(v.firstName || '')}" autocomplete="given-name">
<label for="l">Last name</label><input id="l" name="lastName" required value="${esc(v.lastName || '')}" autocomplete="family-name">
<label for="e">Email</label><input id="e" name="email" type="email" required value="${esc(v.email || '')}" autocomplete="email">
<label for="p">Cell phone</label><input id="p" name="phone" type="tel" value="${esc(v.phone || '')}" autocomplete="tel">
<label for="g">GHIN number</label><input id="g" name="ghin" inputmode="numeric" value="${esc(v.ghin || '')}" placeholder="Leave blank if you don't have one yet">
<label for="m">Your club membership</label><select id="m" name="membershipType" required>
${['Full (7-day) membership', 'Something else / not sure'].map(x => `<option ${v.membershipType === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
<label for="j">When did you join the club?</label><input id="j" name="joinedClub" type="month" value="${esc(v.joinedClub || '')}">
<label for="n">Anything else? (optional)</label><textarea id="n" name="note" rows="3">${esc(v.note || '')}</textarea>
<label class="chk"><input type="checkbox" name="confirm" value="1" ${v.confirm ? 'checked' : ''}> I have a full, 7-day membership at the club, and I'd like to join the MGA.</label>
<button class="btn" type="submit">📋 Send my request</button></form>`);

export async function get_join(request) {
  const orgId = (request.query && request.query.org) || JOIN_ORG;
  return html(joinForm(await orgBits(orgId), '', { org: orgId }));
}
export async function post_join(request) {
  const f = Object.fromEntries(new URLSearchParams(await request.body.text()));
  const orgId = f.org || JOIN_ORG;
  const o = await orgBits(orgId);
  const v = { ...f, confirm: !!f.confirm };
  const email = String(f.email || '').trim().toLowerCase();
  const ghin = String(f.ghin || '').replace(/\D/g, '');
  if (!f.firstName || !f.lastName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return html(joinForm(o, 'Please fill in your name and a good email address.', v));
  if (!f.confirm || !/^Full/.test(f.membershipType || '')) return html(joinForm(o, "The MGA is open to full, 7-day club members. If you have that membership, check the box and pick it from the list. If you're not sure, ask the club's membership office.", v));
  if (ghin) {
    const onRoster = (await wixData.query('Members').eq('organizationId', orgId).eq('ghin', ghin).find(SA)).items[0];
    if (onRoster) return html(shell(`Join the ${o.title}`, `<div class="card"><p class="ok">Good news: GHIN ${esc(ghin)} is already on the ${esc(o.title)} roster. Log in on the Members page with your last name and GHIN number.</p></div>`));
  }
  const gate = await joinClubGate(orgId, f, email, o.title);
  if (gate.blocked) return html(shell(`Join the ${o.title}`, `<div class="card"><p>${esc(gate.message)}</p></div>`));
  const dupe = (await wixData.query('MembershipRequests').eq('organizationId', orgId).eq('email', email).ne('status', 'declined').find(SA)).items[0];
  if (dupe) return html(shell(`Join the ${o.title}`, `<div class="card"><p class="ok">We already have your request from ${esc(new Date(dupe.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}. It's with ${dupe.status === 'president' ? 'the MGA president' : 'the membership director'} now.</p></div>`));
  const req = await wixData.insert('MembershipRequests', {
    organizationId: orgId, firstName: String(f.firstName).trim().slice(0, 40), lastName: String(f.lastName).trim().slice(0, 40), email,
    phone: String(f.phone || '').slice(0, 30), ghin, membershipType: String(f.membershipType || '').slice(0, 60), joinedClub: String(f.joinedClub || '').slice(0, 20),
    note: String(f.note || '').slice(0, 1000), status: 'director', directorToken: tok(), presidentToken: tok(), submittedAt: new Date(), ...gate.fields
  }, SA);
  await notifyStage(req, o, 'director');
  return html(shell(`Join the ${o.title}`, `<div class="card"><h2 style="margin-top:0">✅ Request sent. Thanks, ${esc(req.firstName)}!</h2>
<p>The club's membership director will confirm your membership, then the MGA president approves it. You'll get an email when you're in, with how to log in.</p></div>`));
}
// Tell the next person in line. Email when it's set up; the board chat always gets the link too.
async function notifyStage(req, o, stage) {
  const base = await siteBase(req.organizationId);
  const name = `${req.firstName} ${req.lastName}`;
  const who = stage === 'director' ? o.director : o.president;
  const t = stage === 'director' ? req.directorToken : req.presidentToken;
  const link = `${base}/_functions/membership?t=${t}`;
  let emailed = false;
  if (who && who.email) {
    const ask = stage === 'director' ? `Can you confirm ${name} has a full, 7-day club membership?` : `${name}'s club membership was confirmed by ${o.director ? o.director.name : 'the membership director'}. Please approve or decline adding him to the ${o.title}.`;
    emailed = (await sendEmail({ email: who.email, firstName: (who.firstName || who.name || '').split(' ')[0] }, `MGA membership request: ${name}`, `${ask}\n\nOne tap, no login:\n${link}`).catch(() => ({ ok: false }))).ok;
  }
  const whoName = who ? who.name : (stage === 'director' ? 'the membership director' : 'the president');
  await wixData.insert('BoardChat', { organizationId: req.organizationId, memberId: 'membership', memberName: 'Membership requests', eventId: null,
    text: `${name}${req.ghin ? ' (GHIN ' + req.ghin + ')' : ''} asked to join. Waiting on ${whoName}${emailed ? ' (emailed)' : ' (not emailed yet; send them this link)'}: ${link}`,
    fromBoard: false, by: 'Join form', at: new Date(), seenByBoard: false, seenByPlayer: true }, SA).catch(() => null);
  return { link, emailed };
}
async function reqFor(token) {
  const t = String(token || '');
  if (t.length < 20) return null;
  let r = (await wixData.query('MembershipRequests').eq('directorToken', t).find(SA)).items[0];
  if (r) return { r, role: 'director' };
  r = (await wixData.query('MembershipRequests').eq('presidentToken', t).find(SA)).items[0];
  return r ? { r, role: 'president' } : null;
}
function reviewPage(o, x, done) {
  const r = x.r, role = x.role;
  const name = `${r.firstName} ${r.lastName}`;
  const details = `<dl><dt>Name</dt><dd>${esc(name)}</dd><dt>Email</dt><dd>${esc(r.email)}</dd><dt>Phone</dt><dd>${esc(r.phone || '—')}</dd><dt>GHIN</dt><dd>${esc(r.ghin || 'none yet')}</dd><dt>Club membership</dt><dd>${esc(r.membershipType || '')}</dd><dt>Joined club</dt><dd>${esc(r.joinedClub || '—')}</dd>${r.note ? `<dt>Note</dt><dd>${esc(r.note)}</dd>` : ''}</dl>`;
  const myTurn = (role === 'director' && r.status === 'director') || (role === 'president' && r.status === 'president');
  const statusTxt = { director: 'Waiting on the membership director', president: 'Waiting on the MGA president', approved: 'Approved and added to the roster', declined: 'Declined' }[r.status] || r.status;
  const buttons = role === 'director'
    ? `<button class="btn" name="d" value="yes">✅ Yes, full 7-day member</button><button class="btn red" name="d" value="no">✖️ Not a full 7-day member</button>`
    : `<button class="btn" name="d" value="yes">✅ Approve: add to the MGA</button><button class="btn red" name="d" value="no">✖️ Decline</button>`;
  return shell(`${o.title}: membership request`, `${done ? `<p class="ok">${esc(done)}</p>` : ''}<div class="card"><h2 style="margin-top:0">${esc(name)}</h2>${details}<p class="muted" style="margin-bottom:0">${esc(statusTxt)}</p></div>
${myTurn ? `<form class="card" method="post"><input type="hidden" name="t" value="${esc(role === 'director' ? r.directorToken : r.presidentToken)}">
<p style="margin-top:0">${role === 'director' ? 'Does this person have a full, 7-day membership at the club?' : 'Add this member to the MGA?'}</p>
<label for="n">Note (optional)</label><textarea id="n" name="note" rows="2"></textarea>${buttons}</form>` : ''}`);
}
export async function get_membership(request) {
  const x = await reqFor(request.query && request.query.t);
  if (!x) return notFound({ headers: { 'Content-Type': 'text/html' }, body: '<p>This link is no longer valid. Ask the MGA board for a new one.</p>' });
  return html(reviewPage(await orgBits(x.r.organizationId), x));
}
export async function post_membership(request) {
  const form = new URLSearchParams(await request.body.text());
  const x = await reqFor(form.get('t'));
  if (!x) return notFound({ body: 'Link not valid' });
  const res = await decideMembership(x.r, x.role, form.get('d') === 'yes', String(form.get('note') || '').slice(0, 500), x.role === 'director' ? 'membership director' : 'president');
  return html(reviewPage(await orgBits(x.r.organizationId), { r: res.r, role: x.role }, res.message));
}
// Shared by the links and the board's Approve/Decline buttons.
async function decideMembership(r, role, yes, note, byName) {
  const o = await orgBits(r.organizationId);
  const name = `${r.firstName} ${r.lastName}`;
  if ((role === 'director' && r.status !== 'director') || (role === 'president' && r.status !== 'president')) return { r, message: 'This request was already decided.' };
  const stamp = { yes, note, by: byName, at: new Date() };
  let message, chat;
  if (role === 'director') {
    r.directorDecision = JSON.stringify(stamp);
    if (yes) { r.status = 'president'; message = 'Thank you. The MGA president has it now.'; }
    else { r.status = 'declined'; r.decidedAt = new Date(); message = 'Thank you. The request is closed.'; chat = `${o.director ? o.director.name : 'The membership director'} said ${name} is not a full 7-day member. Request closed.${note ? ' Note: ' + note : ''}`; }
  } else {
    r.presidentDecision = JSON.stringify(stamp);
    r.decidedAt = new Date();
    if (yes) {
      const id = r.ghin ? `m-${r.ghin}` : `m-new-${Date.now().toString(36)}`;
      const exists = await wixData.get('Members', id, SA).catch(() => null);
      const row = Object.assign(exists || { _id: id }, { organizationId: r.organizationId, firstName: r.firstName, lastName: r.lastName, email: r.email, cell: r.phone || (exists && exists.cell) || '', ghin: r.ghin || (exists && exists.ghin) || '', role: (exists && exists.role) || 'member', active: true, approvedForPartnerList: true, activeSeasons: [...new Set([...((exists && exists.activeSeasons) || []), new Date().getFullYear()])], joinedMga: new Date() });
      exists ? await wixData.update('Members', row, SA) : await wixData.insert('Members', row, SA);
      r.status = 'approved'; r.memberId = id;
      message = `${name} is on the roster.`;
      chat = `${byName === 'president' && o.president ? o.president.name : byName} approved ${name}. Added to the roster${r.ghin ? '' : ' (no GHIN yet: add it on the Handicaps tab)'}.`;
      const base = await siteBase(r.organizationId);
      await sendEmail({ email: r.email, firstName: r.firstName }, `Welcome to the ${o.title}`, `Welcome aboard, ${r.firstName}!\n\nYou're on the ${o.title} roster. Log in on the Members page with your last name and GHIN number to sign up for events and see results:\n${base}/members?club=${r.organizationId || 'sterling-mga'}`).catch(() => null);
    } else { r.status = 'declined'; message = 'Declined. The request is closed.'; chat = `${o.president ? o.president.name : 'The president'} declined ${name}.${note ? ' Note: ' + note : ''}`; }
  }
  await wixData.update('MembershipRequests', r, SA);
  if (r.status === 'president') await notifyStage(r, o, 'president');
  if (chat) await wixData.insert('BoardChat', { organizationId: r.organizationId, memberId: 'membership', memberName: 'Membership requests', eventId: null, text: chat, fromBoard: false, by: byName, at: new Date(), seenByBoard: false, seenByPlayer: true }, SA).catch(() => null);
  return { r, message };
}


/** Tell Kevin from any page (site-wide button). Signed-in people send their token so the note lands under their name. */
export async function post_tellKevin(request) {
  const J = { 'Content-Type': 'application/json' };
  try {
    const b = await request.body.json();
    const text = String(b.text || '').trim().slice(0, 4000);
    if (!text) return badRequest({ headers: J, body: { ok: false, error: 'Type or say something first.' } });
    const p = tellVerify(b.token);
    const page = String(b.page || 'Site').slice(0, 200);
    const url = /^https?:\/\//.test(String(b.url || '')) ? String(b.url).slice(0, 500) : '';
    const who = p ? p.n : (String(b.name || '').trim().slice(0, 80) || 'A visitor');
    const email = p ? p.e : String(b.email || '').trim().slice(0, 120);
    const line = who + (p && p.b ? ' (' + p.b + ')' : '') + (email ? ' <' + email + '>' : '') + (p ? '' : ' (not signed in)') + ', on ' + page + (url ? ' (' + url + ')' : '') + ': ' + text;
    // Contact us (Kevin, Dec 6 2026): a Sterling MGA member's note goes to the MGA board's chat; Kevin still gets his alert.
    const route = contactRoute(p, b);
    try {
      if (route) await wixData.insert('BoardChat', contactRow(route, text, { email: p ? '' : email }), { suppressAuth: true });
      else await wixData.insert('BoardChat', { organizationId: (p && p.o) || 'bbs', memberId: 'feedback', memberName: 'Feedback for Kevin', eventId: null, text: line, fromBoard: false, by: who, at: new Date(), seenByBoard: false, seenByPlayer: true }, { suppressAuth: true });
    } catch (e) {}
    const sent = await alertKevin({ who, page: route ? 'Contact us (' + route.club + ') · ' + page : page, url, text, email, title: p && p.b });
    return ok({ headers: J, body: { ok: true, sent: sent, who: who, known: !!p, contact: route ? route.club : null } });
  } catch (e) {
    return badRequest({ headers: J, body: { ok: false, error: String((e && e.message) || e) } });
  }
}


// Stripe webhook (Birdie Board Solutions payments). Stripe posts to /_functions/stripeWebhook
export async function post_stripeWebhook(request) {
  const raw = await request.body.text();
  const sig = request.headers['stripe-signature'];
  if (!(await verifyStripeSignature(raw, sig))) return badRequest({ body: 'bad signature' });
  try {
    await handleStripeEvent(JSON.parse(raw));
    return ok({ body: 'ok' });
  } catch (e) {
    console.error('stripeWebhook', e);
    return serverError({ body: 'retry' });
  }
}

// Serves the page apps kept in public/ (GitHub) so page code can point an HTML embed at them
// with $w('#id').src — no editor change needed. /_functions/bbsApp/<name>
import { MEMBERS_HTML } from 'public/membersApp';
import { EVENT_CENTER_HTML } from 'public/eventCenterApp';
import { MGA_BOARD_HTML } from 'public/mgaBoardApp';
const BBS_APPS = { members: MEMBERS_HTML, eventcenter: EVENT_CENTER_HTML, mgaboard: MGA_BOARD_HTML };
export function get_bbsApp(request) {
  const html = BBS_APPS[String((request.path || [])[0] || '').toLowerCase()];
  if (!html) return notFound({ body: 'Not found' });
  return ok({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }, body: html });
}

// Kevin, Dec 6 2026 (texting): the build agent's site check asks whether texting is set up. Yes or no only: never the
// secret, its parts or a phone number. /_functions/bbsDelivery
import { deliveryStatus } from 'backend/messageCenter';
export async function get_bbsDelivery() {
  let s = { email: false, text: false };
  try { const d = await deliveryStatus(); s = { email: !!d.email, text: !!d.text }; } catch (e) {}
  return ok({ headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' }, body: JSON.stringify(s) });
}

// Dec 1 list B112 (run 2036 Dec 6 2026): always-on public demo event, https://www.birdieboardsolutions.com/_functions/demo
// (?view=tv for the clubhouse TV board). Made-up teams; the board is worked out from the clock, nothing is stored.
// Run 2236 Dec 6: Wix adds "Content-Security-Policy: default-src 'self'; script-src 'nonce-…'" to these responses, which
// blocked the page's inline style and script (the live page showed as plain text). The style is now its own same-site
// file (default-src 'self' allows it). The script is its own file too, but Wix's script-src allows only its own nonce, so
// on the live site it does not run (a header of our own is replaced by Wix's): the page works without it (Gross / Net
// and Flight are links the server answers; Try scoring and Copy link are hidden).
import { demoHtml, demoCss, demoJs } from 'backend/demoPage';
// Any other query values (a preview link's own) go on the style and script addresses too, so a preview loads its own files.
const demoKeep = (q) => Object.keys(q).filter(k => !/^(view|mode|fp|lang)$/.test(k) && /^[\w.-]{1,40}$/.test(k)).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(String(q[k]).slice(0, 200))).join('&amp;');
export function get_demo(request) {
  const q = (request && request.query) || {};
  return ok({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' },
    body: demoHtml({ view: q.view === 'tv' ? 'tv' : '', mode: q.mode, fp: q.fp, ext: 1, keep: demoKeep(q), lang: q.lang === 'es' || q.lang === 'fr' ? q.lang : '' }) });
}
// B127 piece 2 (Dec 1 list): public events page, drawn on the server so search engines can read it. Same list as
// Find golf events (backend/publicEventsData.js): curated rows + events their organizers made public; summary only.
// B125 piece 3: ?lang=es Spanish, ?lang=fr French (the page's own words and dates; organizers' text as typed).
import { eventsHtml, eventsCss } from 'backend/eventsPage';
import { loadPublicEvents } from 'backend/publicEventsData';
export async function get_events(request) {
  const q = (request && request.query) || {};
  let events = [];
  try { events = (await loadPublicEvents()).events || []; } catch (e) { events = []; }
  return ok({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, body: eventsHtml({ events, keep: demoKeep(q), lang: q.lang === 'es' || q.lang === 'fr' ? q.lang : '' }) });
}
export function get_eventsCss() {
  return ok({ headers: { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, body: eventsCss() });
}
// B126 (Dec 1 list): Golf basics pages, drawn on the server (src/backend/learnPage.js): /_functions/learn and
// /_functions/learn/<course|clubs|rounds|lingo> (or ?t=<slug>); ?lang=es Spanish (B125 piece 1), ?lang=fr French (piece 2). No data read; style is its own file /_functions/learnCss.
import { learnHtml, learnCss } from 'backend/learnPage';
import { LEARN_ES } from 'backend/learnEs';
import { LEARN_FR } from 'backend/learnFr';
export function get_learn(request) {
  const q = (request && request.query) || {};
  const slug = String(((request && request.path) || [])[0] || q.t || '').toLowerCase().slice(0, 20);
  const keep = Object.keys(q).filter(k => k !== 't' && k !== 'lang' && /^[\w.-]{1,40}$/.test(k)).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(String(q[k]).slice(0, 200))).join('&amp;');
  return ok({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }, body: learnHtml({ slug, keep, lang: q.lang === 'es' || q.lang === 'fr' ? q.lang : '', tr: { es: LEARN_ES, fr: LEARN_FR } }) });
}
export function get_learnCss() {
  return ok({ headers: { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }, body: learnCss() });
}
// How-to videos for someone who runs a golf trip (Kevin, Dec 31 2026): the page, its style, and the way to each video. No log-in: his
// welcome email links here, and the first video is how to log in. Only the public trip videos are ever opened (backend/howToVideos.js).
import { tripVideosHtml, tripVideosCss } from 'backend/tripVideosPage';
import { howToList, howToLink } from 'backend/howToMedia';
import { TRIP_VIDEOS, screenList } from 'backend/howToVideos';
export async function get_tripVideos(request) {
  let list; try { list = await howToList('trips'); } catch (e) { list = screenList('trips', {}); }
  return ok({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }, body: tripVideosHtml({ list, keep: demoKeep((request && request.query) || {}) }) });
}
export async function get_tripVideo(request) {
  const key = String(((request && request.path) || [])[0] || '');
  if (!TRIP_VIDEOS.some(v => v.key === key)) return notFound({ body: 'Not found' });
  try { return response({ status: 302, headers: { Location: (await howToLink('trips', key, true)).url, 'Cache-Control': 'no-store' } }); }
  catch (e) { return notFound({ headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: 'That video is not ready yet. Please try again later.' }); }
}
export function get_tripVideosCss() {
  return ok({ headers: { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, body: tripVideosCss() });
}
// LT-001 (Kevin, Dec 6 2026): Le Triomphe's arch mark as a picture (the client brand's default logo until the club sends a file).
export function get_ltLogo() {
  return ok({ headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' }, body: LT_MARK_SVG });
}
export function get_demoCss() {
  return ok({ headers: { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, body: demoCss() });
}
export function get_demoJs(request) {
  const q = (request && request.query) || {};
  return ok({ headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, body: demoJs(q.view === 'tv' ? 'tv' : '', q.lang === 'es' || q.lang === 'fr' ? q.lang : '') });
}

// Dec 1 list B113 sponsor tracking, piece 2 (run 0236 Dec 7 2026): a page that shows sponsors posts one small batch of
// counts to /_functions/sponsorViews: { eventId, viewer, placement, items: [{ sponsor, views, clicks }] } (viewer = a random
// id the browser keeps; no name, email or member id). Checked by cleanBatch, kept only for an event that exists, at most
// RATE_MAX batches per viewer and event in RATE_MINUTES, one insert-only row per batch in SponsorViews (backend only).
// Called by the charity event page (block bbs-spv in src/public/charityApp.js, piece 3, run 0436 Dec 7) for visitors only.
import { cleanBatch, rateOk, viewRow, RATE_MINUTES } from 'backend/sponsorStats';
export async function post_sponsorViews(request) {
  const J = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  try {
    // The page sends with navigator.sendBeacon as text/plain (a simple request, so no CORS pre-flight is needed): read text.
    let body = null; try { body = JSON.parse(await request.body.text()); } catch (e) { body = null; }
    const b = cleanBatch(body);
    if (!b) return badRequest({ headers: J, body: { ok: false, error: 'Nothing to count.' } });
    const ev = await wixData.get('Events', b.eventId, { suppressAuth: true }).catch(() => null);
    if (!ev) return notFound({ headers: J, body: { ok: false, error: 'No such event.' } });
    const since = new Date(Date.now() - RATE_MINUTES * 60000);
    const recent = await wixData.query('SponsorViews').eq('viewer', b.viewer).eq('eventId', b.eventId).ge('at', since).count({ suppressAuth: true }).catch(() => 0);
    if (!rateOk(recent)) return ok({ headers: J, body: { ok: true, kept: false } });
    await wixData.insert('SponsorViews', viewRow(b, new Date()), { suppressAuth: true });
    return ok({ headers: J, body: { ok: true, kept: true } });
  } catch (e) {
    return badRequest({ headers: J, body: { ok: false, error: 'Not kept.' } });
  }
}

// KS-005 (Kevin's plan for Katie Schaefer's player page, docs/katie-player-queue.md): her calendar as a subscription link she adds
// once to her phone or Google calendar. GET /_functions/playerCal/<player row id>/<secret>.ics. The secret is made on her
// My Events tab ("Make my calendar link"); "New link" replaces it and the old link stops working. Anything else: not found.
import { icsFeed, feedKeyOk, isPlayerOrg, cleanCal, playerName } from 'backend/playerCalCore';
import { TOUR_LIBRARY } from 'backend/tourLibrary';
export async function get_playerCal(request) {
  const nf = () => notFound({ headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, body: 'Not found' });
  const p = (request && request.path) || [];
  const orgId = String(p[0] || '').slice(0, 100), key = String(p[1] || '').replace(/\.ics$/i, '');
  if (!orgId || !feedKeyOk(key)) return nf();
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  if (!isPlayerOrg(org)) return nf();
  const cal = cleanCal((org.settings || {}).playerCal);
  if (!cal.feed || cal.feed.length !== key.length) return nf();
  let diff = 0; for (let i = 0; i < key.length; i++) diff |= key.charCodeAt(i) ^ cal.feed.charCodeAt(i);
  if (diff) return nf();
  return ok({ headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="golf-calendar.ics"', 'Cache-Control': 'private, max-age=900', 'X-Robots-Tag': 'noindex' },
    body: icsFeed(cal, TOUR_LIBRARY, { name: playerName(org) }) });
}
