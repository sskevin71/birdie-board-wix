// Who may enter scores for an event (Kevin, Dec 30 2026, for the Jan 9 Pinehurst: "only from a board perspective or a handful of
// people that we select to do scoring"). Off (as it always was): the board, the picked scorers and every player in the event.
// On (Events.scorersOnly true, the "Who can enter scores" card on MGA Admin > Scores & results): the board and the picked scorers
// only. The picked people are Events.captureMembers (Members ids). When scoring opens is a separate rule (backend/scoringTime.js).
// Pure (no imports).
export const SCORERS_LINE = 'Scores for this event are entered by the MGA board and the scorers it picked. If you need to score, ask a board member to add you.';
export const scorersOnly = ev => !!ev && ev.scorersOnly === true;
export const scorerIds = ev => (ev && Array.isArray(ev.captureMembers) ? ev.captureMembers.map(String) : []);
/** May this person score? admin = on the board; ids = their Members ids; inEvent = they are playing in it. */
export const mayScore = (ev, { admin, ids, inEvent }) => !!admin || (ids || []).some(id => scorerIds(ev).includes(String(id))) || (!!inEvent && !scorersOnly(ev));
