// Birdie Board Solutions — Dec 1 list B115: "Raised so far" for a charity event. Pure (no Wix imports) so
// tests/local/charity-raised.mjs can run it in node. Same sums as the organizer's Money tab in charityApp.js (q()):
// money the organizer has marked as in = paid sponsors + paid team fees (the team's own amount, else the team fee,
// else 4 x the player fee) + extras sold + donations. Nothing is guessed: pledges and unpaid fees are not counted.
// Visitors get the figure only while the organizer has 'Show raised so far on the event page' on (charity key showRaised).
function num(a) {
  const s = String(a == null ? '' : a);
  const n = Number(s.replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && s.trim() !== '' ? n : null;
}
export function raisedSoFar(c) {
  c = c || {};
  const teamFee = num(c.teamFee) || (num(c.playerFee) ? num(c.playerFee) * 4 : null);
  const sum = (list, f) => (Array.isArray(list) ? list : []).reduce((t, x) => t + (x ? (f(x) || 0) : 0), 0);
  const sponsors = sum((c.sponsors || []).filter((s) => s && s.paid), (s) => num(s.amount));
  const teams = sum((c.teams || []).filter((t) => t && t.paid), (t) => { const a = num(t.amount); return a != null ? a : (teamFee || 0); });
  const extras = sum(c.extraSales, (x) => num(x.amount));
  const donations = sum(c.donations, (x) => num(x.amount));
  return Math.round(sponsors + teams + extras + donations);
}
export function publicRaised(c) {
  return c && c.showRaised === true ? raisedSoFar(c) : null;
}
