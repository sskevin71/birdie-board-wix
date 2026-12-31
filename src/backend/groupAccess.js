// Who sees a group (Kevin, Dec 30 2026: "Unless someone signs in and searches to join the group, they can't join it, they can't see
// it."). Pure rules, no Wix imports, so tests can run them. The reads and writes are in backend/groupJoin.js.
//   A group shows in a person's My Event Center only when
//     - he is on its admin or viewer list, or its consultant;
//     - its organizer put him on the trip or invited him (his own email, or his full name on the organizer's list);
//     - a sign-up in its event is his own row (memberId). A site's GUESS at who a name on a sheet might be (suggestedMemberId,
//       a last-name match nobody confirmed) never counts;
//     - he searched for the group, asked to join, and its organizer said yes.
const lc = v => String(v == null ? '' : v).trim().toLowerCase();
const words = v => lc(v).replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const MIN_LETTERS = 3, MAX_HITS = 8, MAX_ASKS = 200;

/** True when an event row is this person's own sign-up. A guessed name never is. */
export function ownEntry(entry, memberIds) { return !!(entry && entry.memberId && memberIds && memberIds.has(entry.memberId)); }

/** Groups a signed-in person may find by name. Never an MGA (its members come in through the MGA), a golfer's own games
 *  (he invites his golfers), a business client or charity event (public sign-up), the test group, or a group whose organizer
 *  turned it off (settings.findable false). */
export function canFind(org) {
  const id = String((org && org._id) || ''), s = (org && org.settings) || {};
  return !!id && !/^sterling-/.test(id) && !/capture-test/.test(id) && s.games !== true && s.findable !== false && !/individual golfer|^client\b|charity|MGA\/LGA/i.test(String(org.type || ''));
}
/** Groups whose name (or organizer) holds every word typed. Name only goes back: no players, dates or contact details. */
export function findGroups(orgs, q) {
  const w = words(q);
  if (w.replace(/ /g, '').length < MIN_LETTERS) return [];
  const t = w.split(' ');
  return (orgs || []).filter(canFind).filter(o => { const n = ' ' + words(o.title) + ' ' + words((o.settings || {}).organizer) + ' '; return t.every(x => n.includes(' ' + x)); })
    .sort((a, b) => String(a.title).localeCompare(String(b.title))).slice(0, MAX_HITS);
}

/** A group's join book: { asks: [{ id, name, email, at, answer: '' | 'yes' | 'no', by, answeredAt }] }. id = the person's log-in id. */
export function cleanBook(d) { return { asks: Array.isArray(d && d.asks) ? d.asks.filter(a => a && a.id) : [] }; }
const mine = (book, me) => cleanBook(book).asks.find(a => (me.id && a.id === me.id) || (a.email && me.emails && me.emails.has(lc(a.email))));
/** 'in' (organizer said yes), 'asked', 'no', or ''. */
export function askState(book, me) { const a = mine(book, me || {}); return !a ? '' : a.answer === 'yes' ? 'in' : a.answer === 'no' ? 'no' : 'asked'; }
export function addAsk(book, me, now) {
  const b = cleanBook(book);
  if (!me || !me.id) throw new Error('Please log in.');
  if (mine(b, me)) return b; // one ask per person, whatever the answer was
  if (b.asks.filter(a => !a.answer).length >= MAX_ASKS) throw new Error('This group has too many requests waiting. Ask its organizer.');
  return { asks: b.asks.concat([{ id: String(me.id), name: String(me.name || '').replace(/[<>]/g, ' ').trim().slice(0, 80), email: lc(me.email).slice(0, 120), at: (now || new Date()).toISOString(), answer: '' }]) };
}
export function answerAsk(book, id, yes, by, now) {
  const b = cleanBook(book);
  if (!b.asks.some(a => a.id === String(id))) throw new Error('That request is not there any more.');
  return { asks: b.asks.map(a => a.id === String(id) ? { ...a, answer: yes ? 'yes' : 'no', by: String(by || '').slice(0, 80), answeredAt: (now || new Date()).toISOString() } : a) };
}
export const waiting = book => cleanBook(book).asks.filter(a => !a.answer);
export const joined = book => cleanBook(book).asks.filter(a => a.answer === 'yes');
