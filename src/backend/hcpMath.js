// Birdie Board Solutions — "the math" under My MGA Tournament Scores (Kevin, Dec 7 2026: "when you open it up it should show
// the list of the scores ... then the math of the best two of the last five, or the one if there's only one").
// Takes the same rounds and the same competitionHandicap() result the bylaws recalc uses (mgaAdmin.web recalcHandicapsBylaws:
// one round per day of an event, its adjustedGross, eligible formats, 12 months, last 5, best 2; fewer than 5 = the lowest one)
// and turns it into lines a member can follow. Pure (no imports) so tests/local/hcp-math.mjs runs it in node.

const roundHalfUp = (x) => Math.sign(x) * Math.floor(Math.abs(x) + 0.5 + 1e-9);
const n1 = (x) => String(Math.round(x * 10) / 10);
const dkey = (r) => (r.eventId || '') + '|' + (r.day || 1);
/** A handicap as golfers write it: a minus number is a plus handicap (-2 -> '+2'). */
export const hcpTxt = (x) => (x === null || x === undefined || x === '' || isNaN(Number(x)) ? '–' : (Number(x) < 0 ? '+' + Math.abs(Number(x)) : String(Number(x))));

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
  if (!counted.length) return { handicap: null, par, rule: 'none', last, counted: [], sum: null, average: null, lines: ['No eligible MGA tournament scores in the last 12 months, so there is no score average yet; your Course Handicap is your MGA Tournament Handicap.'], missing };
  const fewer = used.length < recentN;
  const rule = fewer ? (counted.length === 1 ? 'lowest' : 'best') : 'best';
  const scores = counted.map(r => r.adjustedGross);
  const sum = scores.reduce((a, b) => a + b, 0), average = sum / scores.length, handicap = res.handicap ?? roundHalfUp(average - par);
  const lines = [];
  if (fewer) lines.push(`You have ${used.length} eligible score${used.length === 1 ? '' : 's'} in the last 12 months (fewer than ${recentN}), so the ${counted.length === 1 ? (used.length === 1 ? 'one score counts' : 'lowest one counts') : `best ${counted.length} count`}.`);
  else lines.push(`Your last ${recentN} eligible scores are listed; the best ${bestN} count.`);
  if (scores.length > 1) lines.push(`Best ${scores.length}: ${scores.join(' + ')} = ${sum}. Average ${sum} ÷ ${scores.length} = ${n1(average)}.`);
  else lines.push(`Score that counts: ${scores[0]}.`);
  lines.push(`${n1(average)} − par ${par} = ${n1(average - par)}${n1(average - par) === String(handicap) ? '' : ', rounded = ' + handicap}. Score average: ${hcpTxt(handicap)}.`);
  if (last.some(x => x.how && x.how !== 'on file')) lines.push('Scores marked (site) were scored on this site: each hole is capped at net double bogey (par + 2 + your strokes on that hole); with no hole scores the gross is used.');
  return { handicap, par, rule, last, counted: [...cKeys], sum, average: Math.round(average * 10) / 10, lines, missing };
}

/**
 * Sterling queue S-007 (Kurt Lilley, Dec 7 2026: "+2 on My MGA Tournament Scores, +1 on the home page; they must match") with
 * S-008 as Kevin set it (Dec 7 2026, 12:40 PM: three numbers; MGA Tournament Handicap = the lower of the Course Handicap and
 * the score average, plus any board adjustment; the score average only in the working, labelled "Score average (best 2 of
 * your last 5)"). One number, one source: the number shown is the home tile's (the latest Handicaps row on his own tee:
 * handicapOnTee play). The scores' working stays under it; when the scores give a different score average than the one on
 * file, the screen says so and when the one on file was last worked out (a member screen never writes a handicap).
 * @param {{handicap:number|null, lines:string[]}} view  hcpMathView(...): handicap = the score average from the scores
 * @param {{own:number|null, comp:number|null, ch:number|null, play:number|null, adjustment:number, tee:string|null, asOf:any}|null} onFile
 *        own = the score average on file as earned; comp = moved to his own tee; ch = Course Handicap on that tee;
 *        play = MGA Tournament Handicap (the home tile's number)
 * @returns {{shown:number|null, live:number|null, same:boolean, head:string, lines:string[]}}
 */
export function hcpOnFile(view, onFile) {
  const num = (x) => (x === null || x === undefined || x === '' || isNaN(Number(x)) ? null : Number(x));
  const live = num(view && view.handicap);
  const lines = ((view && view.lines) || []).slice();
  if (!onFile) return { shown: null, live, same: true, head: '', lines: lines.concat('No handicap is on file for you yet; the board loads them from the pro shop.') };
  const own = num(onFile.own), comp = onFile.comp !== undefined ? num(onFile.comp) : own, ch = num(onFile.ch), play = num(onFile.play), adj = Number(onFile.adjustment) || 0;
  const d = onFile.asOf ? new Date(onFile.asOf) : null;
  const when = d && !isNaN(d) ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }) : null;
  const same = live === own;
  const out = same ? lines : lines.map(l => l.replace(/Score average: (\S+)\.$/, 'These scores give a score average of $1.'));
  if (!same && own !== null) out.push(`The score average on file is ${hcpTxt(own)}${when ? ', last worked out ' + when : ''}. ${live === null ? 'There are no eligible scores in the last 12 months to check it against' : 'The scores above give ' + hcpTxt(live)}; the board\'s next handicap recalculation brings the one on file up to date, and every screen then shows it.`);
  if (comp !== null && own !== null && comp !== own) out.push(`Score average moved to your ${onFile.tee ? onFile.tee + ' ' : 'own '}tees by slope and rating: ${hcpTxt(own)} becomes ${hcpTxt(comp)}.`);
  if (play !== null) {
    const low = ch === null ? comp : comp === null ? ch : Math.min(ch, comp);
    out.push(`MGA Tournament Handicap = the lower of your Course Handicap ${hcpTxt(ch)} and your score average ${hcpTxt(comp)} = ${hcpTxt(low)}${adj ? `, with the board adjustment ${adj > 0 ? '+' : '−'}${Math.abs(adj)} = ${hcpTxt(play)}` : ''}.`);
  }
  return { shown: play, live, same, head: play === null ? '' : `Your MGA Tournament Handicap: ${hcpTxt(play)}${onFile.tee ? ' (' + onFile.tee + ' tees)' : ''}`, lines: out };
}
