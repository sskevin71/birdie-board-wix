// Birdie Board Solutions — "the math" under My MGA Tournament Scores (Kevin, Dec 7 2026: "when you open it up it should show
// the list of the scores ... then the math of the best two of the last five, or the one if there's only one").
// Takes the same rounds and the same competitionHandicap() result the bylaws recalc uses (mgaAdmin.web recalcHandicapsBylaws:
// one round per day of an event, its adjustedGross, eligible formats, 12 months, last 5, best 2; fewer than 5 = the lowest one)
// and turns it into lines a member can follow. Pure (no imports) so tests/local/hcp-math.mjs runs it in node.

const roundHalfUp = (x) => Math.sign(x) * Math.floor(Math.abs(x) + 0.5 + 1e-9);
const n1 = (x) => String(Math.round(x * 10) / 10);
const dkey = (r) => (r.eventId || '') + '|' + (r.day || 1);

/**
 * @param {{handicap:number|null, used:object[], counted:object[]}} res  competitionHandicap(rounds, { asOf })
 * @param {{par?:number, recent?:number, best?:number, missing?:object[]}} opts  missing = rounds in the 12 months with no adjusted score
 * @returns {{handicap:number|null, par:number, rule:string, last:object[], counted:string[], sum:number|null, average:number|null, lines:string[], missing:object[]}}
 */
export function hcpMathView(res, opts = {}) {
  const par = opts.par ?? 72, recentN = opts.recent ?? 5, bestN = opts.best ?? 2;
  const used = (res && res.used) || [], counted = (res && res.counted) || [];
  const cKeys = new Set(counted.map(dkey));
  const last = used.map(r => ({ eventId: r.eventId || '', event: r.event || '', day: r.day || 1, days: r.days || 1, date: r.date || null, score: r.adjustedGross, gross: r.gross ?? null, how: r.how || 'on file', counts: cKeys.has(dkey(r)) }));
  const missing = (opts.missing || []).map(r => ({ eventId: r.eventId || '', event: r.event || '', day: r.day || 1, days: r.days || 1, date: r.date || null, gross: r.gross ?? null }));
  if (!counted.length) return { handicap: null, par, rule: 'none', last, counted: [], sum: null, average: null, lines: ['No eligible MGA tournament scores in the last 12 months, so there is no MGA Tournament Handicap from scores yet.'], missing };
  const fewer = used.length < recentN;
  const rule = fewer ? (counted.length === 1 ? 'lowest' : 'best') : 'best';
  const scores = counted.map(r => r.adjustedGross);
  const sum = scores.reduce((a, b) => a + b, 0), average = sum / scores.length, handicap = res.handicap ?? roundHalfUp(average - par);
  const lines = [];
  if (fewer) lines.push(`You have ${used.length} eligible score${used.length === 1 ? '' : 's'} in the last 12 months (fewer than ${recentN}), so the ${counted.length === 1 ? (used.length === 1 ? 'one score counts' : 'lowest one counts') : `best ${counted.length} count`}.`);
  else lines.push(`Your last ${recentN} eligible scores are listed; the best ${bestN} count.`);
  if (scores.length > 1) lines.push(`Best ${scores.length}: ${scores.join(' + ')} = ${sum}. Average ${sum} ÷ ${scores.length} = ${n1(average)}.`);
  else lines.push(`Score that counts: ${scores[0]}.`);
  lines.push(`${n1(average)} − par ${par} = ${n1(average - par)}${n1(average - par) === String(handicap) ? '' : ', rounded = ' + handicap}. MGA Tournament Handicap: ${handicap}.`);
  if (last.some(x => x.how && x.how !== 'on file')) lines.push('Scores marked (site) were scored on this site: each hole is capped at net double bogey (par + 2 + your strokes on that hole); with no hole scores the gross is used.');
  return { handicap, par, rule, last, counted: [...cKeys], sum, average: Math.round(average * 10) / 10, lines, missing };
}
