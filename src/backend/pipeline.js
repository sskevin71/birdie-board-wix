// DESK-004 step 4 (Dec 7 2026): the Consulting Desk's 8 pipeline stages for a consultant's clients, as on Sheldra's desk
// (docs/sbs-desk/index.html STAGES: names, next-step hints and colours copied). Pure: no wix imports.
// A client's stage is kept on its Organizations row as settings.consultStage { stage, nextStep, at, by }.
export const PIPE_STAGES = [
  { k: 'lead', l: 'Lead', next: 'Send the proposal', c: '#7a8a80' },
  { k: 'proposal', l: 'Proposal sent', next: 'Follow up for a signature', c: '#3a6ea5' },
  { k: 'signed', l: 'Signed', next: 'Book the course and lock the date', c: '#5a4fa0' },
  { k: 'setup', l: 'Setup', next: 'Finish the sponsor packet and open registration', c: '#a0661f' },
  { k: 'open', l: 'Registration open', next: 'Push sign-ups and sponsors', c: '#1f7a4d' },
  { k: 'eventday', l: 'Event day', next: 'Run check-in, scoring and contests', c: '#b0412e' },
  { k: 'wrap', l: 'Wrap-up / recap', next: 'Send the recap and sponsor thank-yous', c: '#2f7f86' },
  { k: 'paid', l: 'Paid out', next: 'Close out fees and file the notes', c: '#4d5a52' }
];
const KEYS = PIPE_STAGES.map(s => s.k);

// What a client row shows: its stage ('' = not set yet: never guessed) and next step.
export function stageOf(org) {
  const s = ((org && org.settings) || {}).consultStage || {};
  return { stage: KEYS.includes(s.stage) ? s.stage : '', nextStep: typeof s.nextStep === 'string' ? s.nextStep : '', at: s.at || '', by: s.by || '' };
}

// Checks a save from the desk. Throws a plain-words error on a bad stage. Next step: plain text, one line, 200 characters.
export function cleanStage(patch, who, now) {
  const p = patch || {};
  const stage = String(p.stage || '');
  if (!KEYS.includes(stage)) throw new Error('Pick a stage.');
  const nextStep = String(p.nextStep == null ? '' : p.nextStep).replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').trim().slice(0, 200);
  return { stage, nextStep, at: (now || new Date()).toISOString(), by: String(who || '').slice(0, 80) };
}
