// Data behind the board's step list (Kevin, Dec 29 2026: "Build it", as a test copy). Rules: backend/eventSteps.js.
//
// Trial (the default until the board says go): only the platform owner sees it, he can press each job as the person whose
// job it is, his presses are saved only in EventSteps with trial: true, and NOTHING else changes: no email or text goes to
// anyone, the event, its messages and its handicap lock are left alone. What would have gone out comes back to the screen.
// On: the presses are the board's own, the board is emailed, Pete's approval approves the event's messages, and James's
// day and time becomes the event's handicap lock. Trial presses never count once it is on.
import wixData from 'backend/safeData'; // wix-data with writes that send only what changed (Dec 29 2026)
import { collections as _collections } from 'wix-data.v2';
import { elevate as _elevate } from 'wix-auth';
import { STEP_COLLECTION, STEP, OFFICES, buildSteps, press, stepEmail, stepMode, officer, listeners, rowId, saidLine, whenWords } from 'backend/eventSteps';
import { waitsForRelease, readyToOpen } from 'backend/signupHold';
import { questionsFor } from 'backend/approveQuestions';
import { sheetText } from 'backend/tournamentSheet';
import { lockDateFor } from 'backend/syncRules';
import { autoEmailsOff } from 'backend/emailIdentity';
import { suggestedMessages } from 'backend/messages';
import { boardRecipients } from 'backend/boardMessage';
import { fbOrderIsTest } from 'backend/testEvent';
import { ensureEventMessages, orgInfo, sendEmail } from 'backend/messageCenter';

const SA = { suppressAuth: true, suppressHooks: true };
const ALL = async q => { let r = await q.limit(1000).find(SA), out = r.items; while (r.hasNext()) { r = await r.next(); out = out.concat(r.items); } return out; };
let _ready = false;
async function ensureCollection() {
  if (_ready) return;
  const there = await wixData.query(STEP_COLLECTION).limit(1).find(SA).then(() => true).catch(() => false);
  if (!there) await _elevate(_collections.createDataCollection)({ _id: STEP_COLLECTION, displayName: 'Event steps',
    permissions: { read: 'ADMIN', insert: 'ADMIN', update: 'ADMIN', remove: 'ADMIN' } });
  // A new collection takes a moment before it can be read: wait for it, so the very first press is not lost.
  for (let i = 0, up = there; !up && i < 12; i++) { await new Promise(r => setTimeout(r, 500)); up = await wixData.query(STEP_COLLECTION).limit(1).find(SA).then(() => true).catch(() => false); }
  _ready = true;
}
const day = d => (d ? new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }) : '');

/** Who is looking: in the trial the owner may stand in for any office; anywhere else you are yourself. */
export function standIn(me, board, mode, owner, as) {
  if (!as || mode !== 'trial' || !owner || !OFFICES[as]) return me;
  return officer(board, as) || me;
}

async function loadFacts(eventId, orgId, me, owner, as) {
  const ev = await wixData.get('Events', String(eventId || ''), SA).catch(() => null);
  if (!ev || ev.organizationId !== orgId) throw new Error('Event not found.');
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null), mode = stepMode(org);
  if (mode === 'off' || (mode === 'trial' && !owner)) return { hidden: true, mode };
  const [members, rows, messages, reviews, orders, course] = await Promise.all([
    ALL(wixData.query('Members').eq('organizationId', orgId).hasSome('role', ['admin', 'board', 'owner'])),
    ALL(wixData.query(STEP_COLLECTION).eq('eventId', ev._id)).catch(() => []),
    ALL(wixData.query('EventMessages').eq('eventId', ev._id)).catch(() => []),
    wixData.query('ProReviews').eq('eventId', ev._id).descending('sentAt').limit(1).find(SA).then(r => r.items).catch(() => []),
    wixData.query('FbOrders').eq('organizationId', orgId).descending('orderedAt').limit(100).find(SA).then(r => r.items).catch(() => []),
    ev.courseId ? wixData.get('Courses', ev.courseId, SA).catch(() => null) : null
  ]);
  const board = members.filter(m => m.active !== false && m.boardTitle);
  const own = rows.filter(r => (mode === 'trial' ? r.trial === true : r.trial !== true));
  const foodOrder = orders.find(o => o.sent === true && !fbOrderIsTest(o, []) && (String(o.eventName || '').trim().toLowerCase() === String(ev.title || '').trim().toLowerCase() || String(o.forDate || '').slice(0, 10) === day(ev.startDate))) || null;
  const lockRow = own.find(r => r.step === 'lock' && r.status === 'done');
  return { mode, trial: mode === 'trial', org, members, event: ev, board, rows: own, messages, review: reviews[0] || null, foodOrder, lockDate: (lockRow && lockRow.when) || lockDateFor(ev, org), emailsOff: autoEmailsOff(ev, org),
    rulesText: sheetText(ev, course), me: me && standIn(me, board, mode, owner, as), owner: owner && !as, realMe: me, now: new Date() };
}

/** The words Pete and James can change: the event's own messages, or the ones it would be given. */
async function wordsFor(f, orgId) {
  const list = f.messages.length ? f.messages : suggestedMessages(f.event, { ...(await orgInfo(orgId)), cutoff: f.lockDate }), out = {};
  for (const m of list) if (['announce', 'reminder', 'lastCall', 'handicap'].includes(m.kind)) out[m.kind] = { kind: m.kind, subject: m.subject || '', text: m.text || '', sendAt: m.sendAt || null, status: m.status || 'suggested', perPlayer: !!m.perPlayer };
  for (const r of f.rows) (r.words || []).forEach(w => { if (out[w.kind]) Object.assign(out[w.kind], { subject: w.subject, text: w.text }); });
  return out;
}

export async function stepsFor(eventId, orgId, me, owner, as) {
  const f = await loadFacts(eventId, orgId, me, owner, as);
  if (f.hidden) return { hidden: true, mode: f.mode };
  const v = buildSteps(f);
  return { ...v, mode: f.mode, as: as || '', me: { id: f.me._id, name: String(f.me.nickname || f.me.firstName || '') }, rulesText: f.rulesText, questions: questionsFor(f.event),
    lockDate: f.lockDate, lockText: whenWords(f.lockDate), words: await wordsFor(f, orgId) };
}

export async function stepPress(eventId, orgId, me, owner, as, p) {
  p = p || {};
  await ensureCollection();
  const f = await loadFacts(eventId, orgId, me, owner, as);
  if (f.hidden) throw new Error('This is not open to the board yet.');
  const res = press(f, { step: String(p.step || ''), what: String(p.what || ''), note: p.note, answers: Array.isArray(p.answers) ? p.answers : [], when: p.when, questions: questionsFor(f.event) });
  if (res.error) throw new Error(res.error);
  const trial = f.mode === 'trial', s = STEP[res.row.step];
  const words = (s.msgs && res.row.status === 'done' && Array.isArray(p.words) ? p.words : []).filter(w => w && s.msgs.includes(w.kind)).map(w => ({ kind: w.kind, subject: String(w.subject || '').trim().slice(0, 200), text: String(w.text || '').trim().slice(0, 6000) }));
  if (words.some(w => !w.subject || !w.text)) throw new Error('The email needs a subject and a message.');
  // A trial press keeps its own row, so it can never stand in for the board's real one.
  const id = rowId(f.event._id, s.id) + (trial ? '__trial' : ''), cur = await wixData.get(STEP_COLLECTION, id, SA).catch(() => null);
  if (cur && p.what === 'done' && cur.status === 'done' && !(s.id === 'rules' && buildSteps(f).steps.find(x => x.id === 'rules').state === 'changed')) throw new Error(`${cur.by || 'Someone'} already did this.`);
  const tellBoard = res.tell === 'board';
  const row = { ...res.row, _id: id, trial, pressedBy: f.realMe._id, told: tellBoard && res.row.status === 'done', ...(words.length ? { words } : {}) };
  // The board's real settings move only when it is on, and before the step reads as done.
  if (!trial && res.row.status === 'done') {
    if (s.kind === 'lock') { const ev = await wixData.get('Events', f.event._id, SA); ev.handicapLockRule = 'custom'; ev.handicapLockDate = new Date(res.row.when); await wixData.update('Events', ev, SA); }
    if (s.msgs && !f.emailsOff) {
      const list = await ensureEventMessages(f.event._id, {});
      for (const m of list.filter(x => s.msgs.includes(x.kind) && x.status !== 'sent')) { const w = words.find(x => x.kind === m.kind); await wixData.update('EventMessages', { ...m, ...(w ? { subject: w.subject, text: w.text, edited: true } : {}), approvedAt: new Date(), status: 'approved' }, SA); }
    }
  }
  if (cur) await wixData.update(STEP_COLLECTION, row, SA); else await wixData.insert(STEP_COLLECTION, row, SA);
  const after = { ...f, rows: f.rows.filter(r => r.step !== s.id).concat([row]), ...(s.kind === 'lock' && row.when ? { lockDate: row.when } : {}) };
  const opened = await openIfReady(after); // released on or after its sign-up date: open now, not at the next hourly check
  let mail = null;
  if (res.tell !== 'none') {
    const link = `https://www.birdieboardsolutions.com/board?view=steps&ev=${encodeURIComponent(f.event._id)}`;
    const m = stepEmail(res, buildSteps(after), link);
    const all = boardRecipients(listeners(f.board)).to, one = o => { const w = officer(f.board, o); return w ? boardRecipients([w]).to : []; };
    const to = res.tell === 'fixer' ? one('tournament') : res.tell === 'approver' ? one('president') : all;
    let sent = 0;
    if (!trial) for (const t of to) { const r = await sendEmail({ email: t.email, firstName: t.firstName, organizationId: orgId }, m.subject, m.text).catch(() => ({ ok: false })); if (r && r.ok) sent++; }
    mail = { subject: m.subject, text: m.text, to: to.map(t => t.firstName), sent, trial };
  }
  return { mail, opened, view: await stepsFor(eventId, orgId, me, owner, as) };
}

/**
 * Opens an event whose sign-up waits for the board (backend/signupHold.js): the board's own approval and release, never a trial
 * press, and never before its sign-up open date. Reads the event again first, so a board member's own change is never undone.
 */
async function openIfReady(f) {
  if (!waitsForRelease(f.event) || !readyToOpen(f.event, buildSteps(f), f.mode, new Date())) return false;
  const ev = await wixData.get('Events', f.event._id, SA);
  if (!readyToOpen(ev, buildSteps({ ...f, event: ev }), f.mode, new Date())) return false;
  ev.status = 'open'; ev.onlineSignup = true; ev.signupOpenedAt = new Date();
  await wixData.update('Events', ev, SA);
  return true;
}

/**
 * Hourly, only when the board has the steps on: what the site did by itself (sign-up opened, the last call went out, the pro
 * shop approved the pairings from its email, Zip's order went to the club) is written down once and the board is told once.
 * Anything older than two days is written down without an email, so turning the steps on never sends a pile of old news.
 */
export async function stepsSweep(orgId) {
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  if (stepMode(org) !== 'on') return { mode: stepMode(org), told: 0, opened: 0 };
  await ensureCollection();
  const now = Date.now(), evs = await ALL(wixData.query('Events').eq('organizationId', orgId).ge('startDate', new Date(now - 14 * 864e5)).le('startDate', new Date(now + 75 * 864e5)));
  let told = 0, opened = 0;
  for (const ev of evs) {
    if (ev.status === 'draft' && waitsForRelease(ev)) { if (await openIfReady(await loadFacts(ev._id, orgId, null, false, '')).catch(e => { console.error('Open sign-up', ev._id, e); return false; })) { opened++; ev.status = 'open'; } }
    if (ev.status === 'draft' || ev.testEvent === true) continue;
    const f = await loadFacts(ev._id, orgId, null, false, ''), v = buildSteps(f);
    for (const x of v.steps.filter(s => s.state === 'done' && !f.rows.some(r => r.step === s.id && r.status === 'done'))) {
      const at = new Date(x.at || now), fresh = now - at.getTime() < 2 * 864e5, id = rowId(ev._id, x.id), cur = f.rows.find(r => r.step === x.id);
      const row = { ...(cur || {}), _id: id, organizationId: orgId, eventId: ev._id, step: x.id, status: 'done', by: x.by, byId: '', at, note: '', trial: false, auto: true, told: fresh, log: ((cur && cur.log) || []).concat([{ at, by: x.by, what: 'done by the site', note: '' }]) };
      try { if (cur) await wixData.update(STEP_COLLECTION, row, SA); else await wixData.insert(STEP_COLLECTION, row, SA); } catch (e) { continue; } // another run has it
      f.rows = f.rows.filter(r => r.step !== x.id).concat([row]);
      if (!fresh) continue;
      const m = stepEmail({ row, tell: 'board', line: saidLine(x.id, { who: x.by, event: ev.title || 'event' }) }, buildSteps(f), `https://www.birdieboardsolutions.com/board?view=steps&ev=${encodeURIComponent(ev._id)}`);
      for (const t of boardRecipients(listeners(f.board)).to) await sendEmail({ email: t.email, firstName: t.firstName, organizationId: orgId }, m.subject, m.text).catch(() => null);
      told++;
    }
  }
  return { mode: 'on', told, opened };
}

/** The trial starts over: only trial rows go, never the board's own. */
export async function stepsReset(eventId, orgId, owner) {
  const org = await wixData.get('Organizations', orgId, SA).catch(() => null);
  if (stepMode(org) !== 'trial' || !owner) throw new Error('Only a trial can start over.');
  const rows = (await ALL(wixData.query(STEP_COLLECTION).eq('eventId', String(eventId || ''))).catch(() => [])).filter(r => r.trial === true);
  for (const r of rows) await wixData.remove(STEP_COLLECTION, r._id, SA);
  return { removed: rows.length };
}

export async function jobSteps() { return stepsSweep('sterling-mga').catch(e => { console.error('Event steps', e); return null; }); }
