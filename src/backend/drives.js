// Birdie Board Solutions — minimum drives per player (Kevin, Dec 5 2026): every event's rules can say how many tee shots
// (drives) each player's drive must be used, per 18 holes (e.g. 4 each over 18) or on each 9 holes (e.g. 2 each per 9).
// Kept on the event row as minDrives = { count, per: 18 | 9 }, or null when the event has no such rule.
// Pure helpers (no Wix imports) so tests/local/drives.mjs can run them in node.
export function normDrives(x) {
  if (x == null || x === '' || x === false) return null;
  const per = Number(x.per) === 9 ? 9 : 18;
  const count = Math.floor(Number(x.count));
  if (!(count >= 1)) throw new Error('Type how many drives each player must take.');
  if (count > per) throw new Error(`At most ${per} drives per player ${per === 9 ? 'on each 9 holes' : 'over 18 holes'}.`);
  return { count, per };
}
/** "Minimum 4 drives per player over 18 holes" / "Minimum 2 drives per player on each 9 holes" ('' when none). */
export function drivesText(m) {
  if (!m || !(Number(m.count) >= 1)) return '';
  const n = Number(m.count);
  return `Minimum ${n} drive${n === 1 ? '' : 's'} per player ${Number(m.per) === 9 ? 'on each 9 holes (front and back)' : 'over 18 holes'}`;
}
