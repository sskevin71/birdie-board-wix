// Birdie Board Solutions — board meeting minutes (pure functions, no Wix imports, so Node can test them).
// Minutes file under the tournament month they were taken in, and go to every board member by email right after.
// Minutes that change a rule or what the MGA tells its members are held for another board member's approval first.

const RULE_WORDS = /\b(rules?|by-?laws?|local rule|handicap (?:cutoff|cap|limit|allowance|system)|competition handicap|tee (?:rule|ages?)|eligib\w*|points? (?:table|system)|player of the year|poy|flights?|tie ?break\w*|entry fee|fees?|dues|prize (?:money|fund|structure|payout)|payouts?|skins (?:rule|buy-?in)|waitlist rule|no-?show|penalt\w*|suspen\w*|dq|disqualif\w*)\b/i;
const CHANGE_WORDS = /\b(change[ds]?|chang\w+|amend\w*|new|revis\w*|replac\w*|effective|starting|no longer|will now|vote[ds]?|approv\w*|adopt\w*|increase[ds]?|decrease[ds]?|raise[ds]?|lower(?:ed)?|eliminat\w*|add(?:ed|ing)?|remov\w*|moved?)\b/i;
const COMMS_WORDS = /\b(email (?:the )?(?:members|membership|everyone|all)|announce\w*|announcement|newsletter|notify (?:the )?members|tell (?:the )?members|post (?:on|to) the (?:website|site)|send (?:out )?(?:a )?(?:notice|letter|reminder|email|text)|press|flyer|social media|facebook|statement)\b/i;

/** Sentences that read like a rule change or a members' communication. */
export function detectFlags(notes, actions = []) {
  const text = [String(notes || '')].concat((actions || []).map(a => a.text || '')).join('\n');
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const flags = [];
  for (const s of sentences) {
    if (COMMS_WORDS.test(s)) flags.push({ kind: 'communication', text: s.slice(0, 240) });
    else if (RULE_WORDS.test(s) && CHANGE_WORDS.test(s)) flags.push({ kind: 'rule', text: s.slice(0, 240) });
  }
  const seen = new Set();
  return flags.filter(f => (seen.has(f.text) ? false : seen.add(f.text)));
}

/** Pull action items out of typed notes: lines starting "Action:", "AI:", "TODO", "- [ ]", or "@Name will …". */
export function extractActions(notes) {
  const out = [];
  for (const raw of String(notes || '').split('\n')) {
    const l = raw.trim();
    let m = l.match(/^(?:action(?: item)?|ai|todo|to do|\- ?\[ ?\])\s*[:\-]?\s*(.+)$/i);
    if (m) { out.push(parseAction(m[1])); continue; }
    m = l.match(/^@([A-Z][\w.]*(?: [A-Z][\w.]*)?)\s+(?:will|to)\s+(.+)$/);
    if (m) out.push({ ...parseAction(m[2]), owner: m[1] });
  }
  return out;
}
function parseAction(s) {
  let text = s.trim(), owner = '', due = '';
  const d = text.match(/\s*\bby\s+((?:mon|tue|wed|thu|fri|sat|sun)\w*(?:day)?|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\.? \d{1,2})\b\.?$/i);
  if (d) { due = d[1]; text = text.slice(0, d.index).trim(); }
  const o = text.match(/\s*[\(\[]\s*(?:owner:?\s*)?([A-Z][\w.]*(?: [A-Z][\w.]*)?)\s*[\)\]]\s*$/) || text.match(/\s+[\u2014\-]\s*([A-Z][\w.]*(?: [A-Z][\w.]*)?)\s*$/);
  if (o) { owner = o[1]; text = text.slice(0, o.index).trim(); }
  else { const w = text.match(/^([A-Z][a-z.]+(?: [A-Z][a-z.]+)?)\s+(?:to|will)\s+(.+)$/); if (w && !/^(The|We|All|Each|Board|Everyone|Someone)$/.test(w[1])) { owner = w[1]; text = w[2]; } } // "Kurt to email the pro"
  return { text, owner, due, done: false };
}

/** The tournament month a meeting belongs to: the event in that calendar month (Central), else the next event after it. */
export function eventForMonth(events, meetingDate) {
  const tz = { timeZone: 'America/Chicago' };
  const ym = d => new Date(d).toLocaleDateString('en-CA', tz).slice(0, 7);
  const want = ym(meetingDate);
  const live = (events || []).filter(e => e.startDate && e.status !== 'draft');
  const same = live.filter(e => ym(e.startDate) === want).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  if (same.length) return { event: same[0], month: want };
  const next = live.filter(e => new Date(e.startDate) >= new Date(meetingDate)).sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0];
  return { event: next || null, month: want };
}

/** Email to the board. m: {meetingDate, attendees, notes, actions, flags, approvedBy, recordedBy}; ev: the month's event (optional). */
export function minutesEmail(m, ev, o = {}) {
  const day = new Date(m.meetingDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
  const monthName = new Date(m.meetingDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Chicago' });
  const lines = [`${o.orgShort || 'MGA'} Board,`, '', `Minutes from the board meeting on ${day}${ev ? ` (${monthName} — ${ev.title})` : ''}.`];
  if (m.attendees) lines.push(`Present: ${m.attendees}`);
  lines.push(`Recorded by ${m.recordedBy || 'the board'}${m.approvedBy ? `; approved by ${m.approvedBy}` : ''}.`, '', 'NOTES', String(m.notes || '').trim() || '(none)', '');
  const acts = (m.actions || []).filter(a => a.text);
  lines.push('ACTION ITEMS');
  if (acts.length) acts.forEach((a, i) => lines.push(`${i + 1}. ${a.text}${a.owner ? ` — ${a.owner}` : ''}${a.due ? ` (by ${a.due})` : ''}`));
  else lines.push('(none)');
  if ((m.flags || []).length) { lines.push('', 'CHANGES APPROVED AT THIS MEETING'); m.flags.forEach(f => lines.push(`• ${f.kind === 'rule' ? 'Rule' : 'Members’ communication'}: ${f.text}`)); }
  lines.push('', o.orgTitle || 'Sterling Country Club Men’s Golf Association');
  return { subject: `Board minutes — ${day}${acts.length ? ` (${acts.length} action item${acts.length > 1 ? 's' : ''})` : ''}`, text: lines.join('\n') };
}
