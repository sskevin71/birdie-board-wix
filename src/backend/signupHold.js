// Events whose sign-up waits for the board (Kevin, Dec 29 2026, 8:15 PM: "Make it wait"): sign-up never opens on its date by
// itself. It opens when the President has approved the rules AND the Tournament Chairman has pressed Release on the event's
// steps, and never before the event's own sign-up open date. The sign-up email waits with it. Opened by the site
// (eventStepsStore.js), so these events have no dated switch file in data/. A board member can still open it by hand on Events.
// Pure: no Wix imports.
export const WAITS_FOR_RELEASE = ['bed4c7d5-1e1c-4ee0-b2be-9b65f30f0cf4']; // Rust Buster, Feb 13 2027
const T = d => { const v = d && d.$date ? d.$date : d, t = v ? new Date(v).getTime() : NaN; return isNaN(t) ? null : t; };

export const waitsForRelease = ev => !!ev && (WAITS_FOR_RELEASE.includes(ev._id) || !!(ev.details && ev.details.signupWaits === true));
/** Still waiting: nobody has opened it yet (a draft is not open to members). */
export const signupHeld = ev => waitsForRelease(ev) && ev.status === 'draft';
/** Its date has come and it is still waiting: members are told "soon", never offered a button. */
export const heldPastDate = (ev, now = new Date()) => { const t = T(ev && ev.signupOpens); return signupHeld(ev) && t !== null && new Date(now).getTime() >= t; };
/** Member emails that ask people to sign up. */
export const SIGNUP_MAIL = ['announce', 'reminder', 'lastCall'];
/** view: buildSteps of the board's own (never trial) presses. */
export function readyToOpen(ev, view, mode, now = new Date()) {
  if (mode !== 'on' || !signupHeld(ev)) return false;
  const n = new Date(now).getTime(), from = T(ev.signupOpens), to = T(ev.deadline), is = id => (view.steps.find(s => s.id === id) || {}).state === 'done';
  return from !== null && n >= from && (to === null || n < to) && is('rules') && is('release');
}
/** From when a sign-up email counts as late: its own time, or when sign-up really opened. */
export const mailDueFrom = (m, ev) => Math.max(T(m.sendAt) || 0, m.kind === 'announce' ? Math.max(T(ev && ev.signupOpenedAt) || 0, T(m.approvedAt) || 0) : 0);
