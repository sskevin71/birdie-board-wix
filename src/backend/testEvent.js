// Birdie Board Solutions — board test events (Kevin, Dec 17 2026: "Test 2027 MGA Masters", a full 124-player test the
// Sterling MGA board runs start to finish on the live site). Pure (no Wix imports) so tests/local/test-event.mjs runs it.
//
// A board test event is an Events row with testEvent: true. It is kept apart from everything real:
//   - members who are not on the board never see it (home, Sign Up list, calendar, rules, tee times, event day);
//     only board admins can sign up for it;
//   - its results go to a season of their own (Events.season 9000 + year, e.g. 9027), so they never reach the real
//     player of the year standings, money list or My Results; the board sees its points and money on its own results;
//   - it never counts for the Hole-in-One Club or My Season (back pay, owed lines), and its scores never count for anyone's
//     MGA Tournament Handicap (its format carries the words "test event");
//   - every email or text it makes goes to Sterling MGA board members only: messages to players reach only the board
//     members among them; emails that would go to the pro shop or the club go to the board member named in
//     Events.testRouteTo (a Members id) instead; texts to anyone not on the board are not sent. Automatic emails are on
//     for it (to the board only), so the board sees each one arrive.
// Older practice events (title "Practice ..." / "QA test ...", practice / testData flags) stay as they were: hidden and
// no automatic emails at all.

export const TEST_SEASON_BASE = 9000;
const TITLE = /^\s*(practice|qa test|test)\b/i;
export const TEST_FORMAT_WORDS = 'test event';

/** The board's test event (testEvent: true). */
export function isBoardTest(ev) { return !!(ev && ev.testEvent === true); }

/** Any test or practice event: a board test event, a practice/testData flag, or a title starting Practice / QA test / Test. */
export function isTestEvent(ev) {
  return !!(ev && (ev.testEvent === true || ev.practice || ev.testData || TITLE.test(String(ev.title || ''))));
}

/** A season number that belongs to test events only (9000 + year). */
export function isTestSeason(s) { return Number(s) >= TEST_SEASON_BASE; }

/** Is this viewer a board admin of the organization (Members row role admin)? */
export function isBoardRow(m) { return !!(m && m.role === 'admin' && m.active !== false); }

/** Events a member may see: test events only for board admins. */
export function visibleEvents(events, viewer) {
  if (isBoardRow(viewer)) return events || [];
  return (events || []).filter(e => !isTestEvent(e));
}

/** Real events only (Hole-in-One Club, My Season, back pay, club money, stats). */
export function realEvents(events) { return (events || []).filter(e => !isTestEvent(e)); }

/** People (with email) a board test event's message may reach: only the board members among them. */
export function boardOnlyPeople(people, board) {
  const em = new Set((board || []).map(b => String(b.email || '').trim().toLowerCase()).filter(Boolean));
  const cells = new Set((board || []).map(b => String(b.cell || b.phone || '').replace(/\D/g, '')).filter(Boolean));
  return (people || []).filter(p => {
    const e = String(p.email || '').trim().toLowerCase(), c = String(p.cell || '').replace(/\D/g, '');
    return (e && em.has(e)) || (!e && c && cells.has(c));
  });
}

/** Is this cell number a board member's? */
export function isBoardCell(cell, board) {
  const c = String(cell || '').replace(/\D/g, '');
  return !!c && (board || []).some(b => String(b.cell || b.phone || '').replace(/\D/g, '') === c);
}

/** Where a pro shop / club email goes for a board test event: the board member in testRouteTo, never the pro or the club. */
export function testRecipient(ev, routeMember) {
  if (!isBoardTest(ev)) return null;
  if (!routeMember || !routeMember.email) return { email: '', name: '', none: true };
  return { email: routeMember.email, name: routeMember.nickname || routeMember.firstName || '', memberId: routeMember._id, none: false };
}

/** A food and beverage order made for a board test event day, or whose "what it is for" says test, goes to the board. */
export function fbOrderIsTest(order, testEvents) {
  const name = String((order && order.eventName) || '');
  if (/\btest\b/i.test(name)) return true;
  const day = String((order && order.forDate) || '');
  return (testEvents || []).some(e => {
    if (!isBoardTest(e) || !e.startDate) return false;
    const a = new Date(e.startDate), b = new Date(e.endDate || e.startDate);
    const d = new Date(day + 'T12:00:00Z');
    return !isNaN(d) && d >= new Date(a.toISOString().slice(0, 10) + 'T00:00:00Z') && d <= new Date(b.toISOString().slice(0, 10) + 'T23:59:59Z');
  });
}
