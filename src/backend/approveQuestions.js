// What the President still has to answer before he can approve an event's rules (Kevin, Dec 29 2026: 2027 rules matched to 2026).
// By event id. An event's own details.approveQuestions wins. Remove an entry once the rule itself is settled on the event.
export const APPROVE_QUESTIONS = {
  // 2-Man Modified Pinehurst, Jan 9 2027
  '49d34d71-5982-4153-af2a-c121f6dd7099': [{ q: 'Player of the Year points: 8, 6, 4 and 2, or 10, 7, 5 and 3?', why: 'The handbook says 8, 6, 4, 2. The 2026 results paid 10, 7, 5, 3. The site is set to the handbook.', options: ['8, 6, 4 and 2', '10, 7, 5 and 3'] }],
  // Rust Buster, Feb 13 2027
  'bed4c7d5-1e1c-4ee0-b2be-9b65f30f0cf4': [{ q: '116 or 124 players?', why: 'The 2026 Turkey Trot held 116. The site is set to 124.', options: ['116', '124'] }]
};
export const questionsFor = ev => (ev && ev.details && ev.details.approveQuestions) || (ev && APPROVE_QUESTIONS[ev._id]) || [];
