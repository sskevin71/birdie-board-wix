// The board's step list for each MGA event (Kevin, Dec 29 2026: "who needs to do what before anything can move forward ...
// a confirmation that, hey, Zip has ordered the food. Hey, Kurt has modified the rules"; "give him an approve button";
// "just show all the steps and say that it's done"; 6:23 PM "Build it", a test copy first).
// Pure rules only (no Wix imports; signupHold.js is pure too), so the test copy and tests/local/event-steps.mjs run the same code as the site.
// Data: eventStepsStore.js. Web methods: boardSteps, boardStepDo in board.web.js. Screen: tests/local/steps-block.html.
//
// Whose job it is follows the board title on the Members row, so it moves with the office, not with a name.
// Who may press: the person whose job it is; the President and the Tournament Chairman may also mark a job for someone
// else (it says so). An approval is only ever pressed by the person who has to approve.

import { waitsForRelease, signupHeld } from 'backend/signupHold';

export const STEP_COLLECTION = 'EventSteps';
/** settings.boardSteps.mode: 'trial' (only the platform owner sees it, nothing is emailed), 'on' (the board), 'off'. */
export const MODES = ['trial', 'on', 'off'];
export function stepMode(org) { const m = org && org.settings && org.settings.boardSteps && org.settings.boardSteps.mode; return MODES.includes(m) ? m : 'trial'; }

export const OFFICES = {
  president: { re: /^president/i, name: 'the President' },
  vice: { re: /^vice/i, name: 'the Vice President' },
  tournament: { re: /tournament/i, name: 'the Tournament Chairman' },
  handicap: { re: /handicap/i, name: 'the Handicap Chairman' },
  food: { re: /food/i, name: 'the Food & Beverage Chairman' },
  website: { re: /web/i, name: 'the Website Chairman' },
  treasurer: { re: /treasurer/i, name: 'the Treasurer' },
  proshop: { re: null, name: 'The pro shop' }
};

export const PARTS = ['Rules', 'Sign-up', 'Handicaps', 'Reminders', 'Board meeting', 'Pairings', 'Food, holes, cards', 'Tournament day', 'Results', 'Entry fees, no-shows', 'Money, scores to GHIN'];

// kind: approve | done | message (words an email, then approves it) | lock (sets when handicaps lock) | auto (the site does it)
// dayOf: a tournament-day job. It is not offered as ready before that day (it can still be pressed).
// due: [what to count from, days before (-) or after (+)]
export const STEPS = [
  { id: 'rules', part: 1, label: 'Approve the rules', who: ['president'], kind: 'approve', due: ['signupOpens', -1], said: '{who} approved the rules' },
  { id: 'release', part: 1, label: 'Release the event', who: ['tournament'], kind: 'done', button: 'Release it', needs: ['rules'], due: ['signupOpens', -1], said: '{who} released the event' },
  { id: 'signupEmail', part: 2, label: 'Word the sign-up email', who: ['website'], kind: 'message', msgs: ['announce'], due: ['signupOpens', -1], said: '{who} approved the sign-up email' },
  { id: 'signupOpen', part: 2, label: 'Sign-up opens', who: [], kind: 'auto', due: ['signupOpens', 0], said: 'Sign-up is open' },
  { id: 'signupSent', part: 2, label: 'Sign-up email goes out', who: [], kind: 'auto', due: ['signupOpens', 0], said: 'The sign-up email went out' },
  { id: 'lock', part: 3, label: 'Set when handicaps lock', who: ['handicap'], kind: 'lock', button: 'Set the lock time', msgs: ['handicap'], due: ['lock', -1], said: '{who} set the handicap lock: {when}' },
  { id: 'hcpFinal', part: 3, label: 'Pull handicaps from GHIN', who: ['handicap'], kind: 'done', button: 'Handicaps are final', needs: ['lock'], due: ['lock', 0], said: 'Handicaps are final' },
  { id: 'reminders', part: 4, label: 'Word the reminder and last call', who: ['website'], kind: 'message', msgs: ['reminder', 'lastCall'], due: ['deadline', -2], said: '{who} approved the reminders' },
  { id: 'remSent', part: 4, label: 'Reminder and last call go out', who: [], kind: 'auto', due: ['deadline', 0], said: 'The last call went out' },
  { id: 'signupClosed', part: 4, label: 'Sign-up closes', who: [], kind: 'auto', due: ['deadline', 0], said: 'Sign-up is closed' },
  { id: 'crew', part: 5, label: 'Name the two at the money table', who: ['president'], kind: 'done', ask: 'Who are the two people?', button: 'Save the names', due: ['start', -1], said: 'Money table: {note}' },
  { id: 'minutes', part: 5, label: 'Send the meeting minutes', who: ['president'], kind: 'done', button: 'Minutes are out', said: 'The meeting minutes are out' },
  { id: 'pairings', part: 6, label: 'Send pairings to the pro shop', who: ['handicap'], kind: 'done', button: 'Pairings are sent', needs: ['signupClosed'], due: ['start', -2], go: 'flights', said: '{who} sent the pairings' },
  { id: 'pairingsOk', part: 6, label: 'Approve the pairings', who: ['proshop'], kind: 'done', button: 'Pro shop approved', needs: ['pairings'], due: ['start', -2], said: 'The pro shop approved the pairings' },
  { id: 'food', part: 7, label: 'Order the food', who: ['food'], kind: 'done', button: 'Food is ordered', due: ['start', -1], go: 'fb', said: '{who} has ordered the food' },
  { id: 'holes', part: 7, label: 'Set the hole locations', who: ['president'], kind: 'done', button: 'Holes are set', due: ['start', -1], said: '{who} set the holes' },
  { id: 'cards', part: 7, label: 'Print the scorecards', who: ['proshop'], kind: 'done', button: 'Cards are printed', needs: ['pairingsOk'], due: ['start', -1], said: 'The scorecards are printed' },
  { id: 'table', dayOf: true, part: 8, label: 'Skins and Hole-in-One money', who: ['tournament'], kind: 'done', button: 'Money table is done', due: ['start', 0], said: 'The money table is done' },
  { id: 'scores', dayOf: true, part: 8, label: 'Type in every card', who: ['tournament'], kind: 'done', button: 'All cards are in', due: ['start', 0], go: 'scores', said: 'All the cards are in' },
  { id: 'skins', dayOf: true, part: 9, label: 'Check the skins', who: ['treasurer'], kind: 'done', button: 'Skins are right', needs: ['scores'], due: ['start', 0], go: 'skins', said: '{who} checked the skins' },
  { id: 'checked', dayOf: true, part: 9, label: 'Check results, points and money', who: ['tournament'], kind: 'done', button: 'Results are checked', needs: ['skins'], due: ['start', 0], go: 'scores', said: 'The results are ready to approve' },
  { id: 'approved', dayOf: true, part: 9, label: 'Approve the results', who: ['website', 'vice', 'president'], any: true, kind: 'approve', needs: ['checked'], due: ['start', 0], said: '{who} approved the results' },
  { id: 'posted', dayOf: true, part: 9, label: 'Post the results', who: ['tournament'], kind: 'done', button: 'Results are posted', needs: ['approved'], due: ['start', 0], go: 'scores', said: 'The results are posted' },
  { id: 'list', part: 10, label: 'Send Glenda the final list', who: [], undecided: true, kind: 'done', button: 'List is sent', needs: ['signupClosed'], said: 'Glenda has the final list' },
  { id: 'noshows', dayOf: true, part: 10, label: 'Mark the no-shows', who: ['tournament'], kind: 'done', button: 'No-shows are marked', due: ['start', 0], go: 'field', said: 'No-shows are marked' },
  { id: 'hio', dayOf: true, part: 11, label: 'Bank the Hole-in-One cash', who: ['treasurer', 'president'], any: true, kind: 'done', button: 'Cash is in', needs: ['table'], said: 'The Hole-in-One cash is in the account' },
  { id: 'ghin', dayOf: true, part: 11, label: 'Post the scores to GHIN', who: ['proshop'], kind: 'done', button: 'Scores are posted', needs: ['posted'], said: 'The scores are posted to GHIN' }
];
export const STEP = Object.fromEntries(STEPS.map(s => [s.id, s]));
export const rowId = (eventId, stepId) => `${eventId}__${stepId}`;

const T = d => { const v = d && d.$date ? d.$date : d; const t = v ? new Date(v).getTime() : NaN; return isNaN(t) ? null : t; };
const dayKey = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
const addDays = (key, n) => { const d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dayWords = key => (key ? new Date(key + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }) : '');
export const whenWords = d => { const t = T(d); return t === null ? '' : new Date(t).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }).replace(' at ', ', '); };
const first = m => String((m && (m.nickname || m.firstName)) || '').trim();
export const personName = m => `${first(m)} ${(m && m.lastName) || ''}`.trim();

/** The board member in an office. A treasurer about to take over ("Incoming Treasurer") has the job already (Kevin, Dec 29 2026). */
export function officer(board, office) {
  const o = OFFICES[office]; if (!o || !o.re) return null;
  const hit = (board || []).filter(m => m.active !== false && o.re.test(String(m.boardTitle || '').replace(/^incoming\s+/i, '').trim()));
  return hit.find(m => /^incoming/i.test(m.boardTitle || '')) || hit[0] || null;
}
/** Who hears about each step: the board, without an officer whose replacement has already taken over the job. */
export function listeners(board) {
  return (board || []).filter(m => m.active !== false && m.boardTitle && !Object.keys(OFFICES).some(o => OFFICES[o].re && OFFICES[o].re.test(m.boardTitle) && officer(board, o)._id !== m._id && /^incoming/i.test(officer(board, o).boardTitle)));
}
const isOffice = (m, office, board) => { const o = officer(board, office); return !!(m && o && o._id === m._id); };

/** A short mark of the rules as they read now: when they change after the approval, the approval no longer counts. */
export function rulesMark(text) { let h = 5381; for (const c of String(text || '').replace(/\s+/g, ' ').trim()) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); }

/**
 * What the list shows. facts: { event, org, board, rows, messages, review, foodOrder, lockDate, emailsOff, rulesText, me, owner, now }
 * me: the Members row of the person looking. owner: the platform owner. rows: this event's EventSteps rows.
 */
export function buildSteps(facts) {
  const { event: ev, board = [], me = null, lockDate = null, emailsOff = '', review = null, foodOrder = null } = facts;
  const now = T(facts.now) || Date.now(), today = dayKey(now), rows = {}, msgs = {};
  (facts.rows || []).forEach(r => { rows[r.step] = r; });
  (facts.messages || []).forEach(m => { msgs[m.kind] = m; });
  const base = { signupOpens: T(ev.signupOpens), deadline: T(ev.deadline), start: T(ev.startDate), lock: T(lockDate) };
  const mark = rulesMark(facts.rulesText);
  const waitsRel = waitsForRelease(ev), held = signupHeld(ev); // this event's sign-up waits for the approval and the release
  const helper = !!me && (!!facts.owner || isOffice(me, 'president', board) || isOffice(me, 'tournament', board));
  const list = STEPS.map(s => {
    const row = rows[s.id], people = s.who.map(o => (o === 'proshop' ? { office: o, name: 'Pro shop', id: '' } : { office: o, name: first(officer(board, o)) || OFFICES[o].name, id: (officer(board, o) || {})._id || '' }));
    const x = { id: s.id, part: s.part, label: s.label, kind: s.kind, any: !!s.any, undecided: !!s.undecided, button: s.button || (s.kind === 'approve' ? 'Approve' : s.kind === 'message' ? 'Approve the email' : 'Done'), ask: s.ask || '', when: null, go: s.go || '', needs: held && s.id === 'signupOpen' ? ['rules', 'release'] : held && s.id === 'signupSent' ? ['release', 'signupOpen'] : s.needs || [],
      who: s.kind === 'auto' ? 'The site' : s.undecided ? 'Not decided' : people.map(p => p.name).join(s.any ? ' or ' : ' and ').replace(/^(.*) or (.*) or (.*)$/, '$1, $2 or $3'),
      mine: !!me && people.some(p => p.id && p.id === me._id), due: '', state: 'todo', by: '', at: null, note: '', forOther: false, dueText: '', late: false };
    if (s.due && base[s.due[0]] !== null) x.due = addDays(dayKey(base[s.due[0]]), s.due[1]);
    // An event the current site runs (Jan 2027) had its sign-up open before these steps existed: the rules are due the day before sign-up closes.
    if (emailsOff && ['rules', 'release'].includes(s.id) && base.deadline !== null) x.due = addDays(dayKey(base.deadline), -1);
    const site = on => { x.state = 'done'; x.by = x.by || 'The site'; x.at = on || x.at; };
    if (row && row.status === 'done') { x.state = 'done'; x.by = row.by || ''; x.at = row.at || null; x.note = row.note || ''; x.forOther = !!row.forOther; x.answers = row.answers || []; x.when = row.when || null; }
    else if (row && row.status === 'skip') { x.state = 'skip'; x.by = row.by || ''; x.at = row.at || null; x.note = row.note || ''; }
    else if (row && row.status === 'back') { x.state = 'back'; x.by = row.by || ''; x.at = row.at || null; x.note = row.note || ''; x.answers = row.answers || []; }
    if (s.id === 'rules' && x.state === 'done' && row.mark && row.mark !== mark) { x.state = 'changed'; }
    if (x.state === 'todo') {
      if (s.id === 'signupOpen' && ev.status !== 'draft' && base.signupOpens !== null && now >= base.signupOpens) site(new Date(T(ev.signupOpenedAt) || base.signupOpens));
      if (s.id === 'signupClosed' && base.deadline !== null && now >= base.deadline) site(new Date(base.deadline));
      if (s.id === 'signupSent') { const m = msgs.announce; if (m && m.status === 'sent') site(m.sentAt); }
      if (s.id === 'remSent') { const m = msgs.lastCall; if (m && m.status === 'sent') site(m.sentAt); }
      if (s.id === 'pairings' && review && review.sentAt) { x.by = String(review.sentBy || '').split(' ')[0]; site(review.sentAt); }
      if (s.id === 'pairingsOk' && review && review.status === 'approved') { x.by = review.proName || 'Pro shop'; site(review.respondedAt); }
      if (s.id === 'food' && foodOrder) { x.by = String(foodOrder.orderedBy || '').split(' ')[0]; site(foodOrder.orderedAt); }
      if (s.id === 'posted' && T(ev.resultsPublishedAt)) site(ev.resultsPublishedAt);
      if (emailsOff && ['signupEmail', 'signupSent', 'reminders', 'remSent'].includes(s.id)) { x.state = 'other'; x.note = 'The current site sends these for this event.'; }
    }
    x.over = x.state === 'done' || x.state === 'skip' || x.state === 'other';
    return x;
  });
  const by = Object.fromEntries(list.map(x => [x.id, x]));
  for (const x of list) {
    const s = STEP[x.id];
    x.waits = x.needs.filter(n => !by[n].over).map(n => ({ id: n, label: by[n].label, who: by[n].who }));
    x.early = !!s.dayOf && base.start !== null && today < dayKey(base.start);
    x.open = !x.over && !x.waits.length && !x.early;
    x.late = !x.over && !!x.due && x.due < today && s.kind !== 'auto';
    x.dueText = !x.due ? '' : x.due === today ? 'Today' : dayWords(x.due);
    x.canPretend = !!facts.trial && !x.over && s.kind === 'auto';
    x.canPress = !x.over && s.kind !== 'auto' && !x.waits.length && (x.mine || (helper && s.kind !== 'approve'));
    x.canSkip = !x.over && s.kind !== 'approve' && s.kind !== 'auto' && helper;
    if (waitsRel && x.id === 'release') { x.opens = !held ? '' : base.signupOpens !== null && now < base.signupOpens ? `Sign-up opens on ${dayWords(dayKey(base.signupOpens))}, not before. Its email goes out then, once the words are approved.` : 'Sign-up opens right away. Its email goes out within the hour, once the words are approved.'; x.canSkip = false; x.canPress = x.canPress && (x.mine || !!facts.owner); } // the Release is Kevin's own press
    x.canUndo = (x.state === 'done' || x.state === 'skip') && !!rows[x.id] && !!me && (rows[x.id].byId === me._id || (helper && s.kind !== 'approve'));
    x.canResend = x.id === 'rules' && x.state === 'back' && helper;
    if (x.id === 'rules' && x.state === 'back') x.canPress = false;
  }
  const count = list.filter(x => STEP[x.id].kind !== 'auto' && x.state !== 'other' && x.state !== 'skip');
  return { event: { id: ev._id, title: ev.title || '', start: dayKey(base.start || now), startText: dayWords(dayKey(base.start || now)) }, today, mark, helper, emailsOff,
    steps: list, parts: PARTS.map((t, i) => ({ n: i + 1, title: t })), done: count.filter(x => x.over).length, total: count.length,
    mine: list.filter(x => x.canPress && x.mine && !x.early).map(x => x.id) };
}

const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined ? '' : v[k]));
/** "Zip has ordered the food": what the board is told. */
export function saidLine(stepId, v) { return fill(STEP[stepId].said, v).replace(/The The /, 'The ').trim(); }

/**
 * One press. Returns { row, tell: 'board' | 'fixer' | 'approver' | 'none', line, error }. Never writes or sends.
 * p: { step, what: 'done' | 'back' | 'skip' | 'undo' | 'resend' | 'pretend' (trial), note, answers, when, questions }
 */
export function press(facts, p) {
  const v = buildSteps(facts), x = v.steps.find(s => s.id === p.step), s = STEP[p.step], me = facts.me, no = error => ({ error });
  if (!x || !s) return no('That step is not on the list.');
  if (!me) return no('Please log in.');
  const old = (facts.rows || []).find(r => r.step === p.step) || null, note = String(p.note || '').trim().slice(0, 600), at = new Date(T(facts.now) || Date.now());
  const who = first(me), forOther = !x.mine && s.kind !== 'approve' && !x.undecided;
  const log = ((old && old.log) || []).concat([{ at, by: personName(me), what: p.what, note }]).slice(-40);
  const row = (status, more) => ({ ...(old || {}), _id: rowId(facts.event._id, p.step), organizationId: facts.event.organizationId || 'sterling-mga', eventId: facts.event._id, step: p.step, status, by: who, byId: me._id, forOther: false, at, note, log, ...(more || {}) });
  if (p.what === 'undo') {
    if (!x.canUndo) return no(x.over ? `Only ${x.by || 'the person who pressed it'} can take this back.` : 'This is not marked yet.');
    return { row: row('open', { mark: '' }), tell: old && old.told ? 'board' : 'none', line: `Not done after all: ${x.label.charAt(0).toLowerCase()}${x.label.slice(1)}` };
  }
  if (p.what === 'resend') {
    if (!x.canResend) return no('There is nothing to send back to the President.');
    return { row: row('open', { note }), tell: 'approver', line: 'The rules are ready for you to look at again' };
  }
  if (x.over) return no(x.state === 'other' ? x.note : `${x.by || 'Someone'} already did this.`);
  if (p.what === 'skip') { if (!x.canSkip) return no('Only the President or the Tournament Chairman can mark a job as not needed.'); return { row: row('skip'), tell: 'none', line: '' }; }
  // Trial only: play an automatic step, so the steps after it can be tried.
  if (p.what === 'pretend') { if (!x.canPretend) return no('That is not something this button does.'); return { row: row('done', { by: 'The site' }), tell: 'board', line: saidLine(p.step, { who: 'The site', event: facts.event.title || 'event' }) }; }
  if (x.waits.length) return no(`Waiting on ${x.waits.map(w => `${w.who}: ${w.label.charAt(0).toLowerCase()}${w.label.slice(1)}`).join(', and ')}.`);
  if (p.what === 'back') {
    if (s.id !== 'rules') return no('Only the rules can be sent back.');
    if (!x.mine) return no(`Only ${x.who} can answer this one.`);
    if (!note) return no('Say what to change.');
    return { row: row('back', { answers: p.answers || [] }), tell: 'fixer', line: `${who} sent the rules back` };
  }
  if (p.what !== 'done') return no('That is not something this button does.');
  if (x.state === 'back') return no('The rules were sent back. They need fixing first.');
  if (!x.canPress) return no(s.id === 'release' && x.opens ? `Only ${x.who} can release this event.` : s.kind === 'approve' ? `Only ${x.who} can approve this.` : `This one is ${x.who === 'Pro shop' ? 'the pro shop' : x.who}'s job.`);
  if (s.ask && !note) return no(s.ask);
  const qs = p.questions || [], ans = (p.answers || []).map(a => String(a || '').trim().slice(0, 300));
  if (s.id === 'rules' && qs.some((q, i) => !ans[i])) return no(qs.length === 1 ? 'Answer the question first.' : 'Answer every question first.');
  if (s.kind === 'lock') { const t = T(p.when), start = T(facts.event.startDate); if (t === null) return no('Pick the day and time.'); if (start !== null && t > start) return no('Handicaps have to lock before the event.'); }
  const more = { forOther, ...(s.id === 'rules' ? { mark: v.mark, answers: qs.map((q, i) => ({ q: q.q || q, a: ans[i] })) } : {}), ...(s.kind === 'lock' ? { when: new Date(T(p.when)) } : {}) };
  const owner = forOther ? x.who : who;
  return { row: row('done', more), tell: 'board', line: saidLine(p.step, { who: s.any || !forOther ? who : owner, event: facts.event.title || 'event', note, when: whenWords(p.when) }) };
}

/** Jobs that can start now and are not done: the next few, soonest first. */
export function nextUp(view, n = 3) {
  return view.steps.filter(x => x.open && x.kind !== 'auto' && !x.undecided).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).slice(0, n);
}

/** The email. to: 'board' | 'fixer' | 'approver'. view: buildSteps after the press. */
export function stepEmail(result, view, link) {
  const e = view.event, r = result.row, L = [];
  L.push(result.line + '.', '', `${e.title}, ${e.startText}`);
  if (result.tell === 'fixer') L.push('', 'What to change:', r.note);
  if (r.status === 'done' && r.forOther) L.push(`Marked by ${r.by}.`);
  if (r.step === 'rules' && (r.answers || []).length) L.push('', ...r.answers.map(a => (a.q ? `${a.q} ${a.a}` : '')).filter(Boolean));
  if (r.step === 'rules' && r.status === 'done' && r.note) L.push('', `Note: ${r.note}`);
  const nx = nextUp(view);
  if (result.tell === 'board' && nx.length) L.push('', 'Next:', ...nx.map(x => `${x.who}: ${x.label.charAt(0).toLowerCase()}${x.label.slice(1)}${x.dueText ? ', ' + (x.late ? 'was due ' : 'by ') + x.dueText : ''}`));
  L.push('', result.tell === 'approver' ? 'Look and approve:' : 'See every step:', link);
  return { subject: `${e.title}: ${result.line}`, text: L.join('\n') };
}

