// Birdie Board Solutions — the board's Find bar (pure functions, no Wix imports, so Node can test them).
// "Turkey Trot results last 3 years", "current handicaps", "handicap for Smith", "flights and pairings", "who hasn't paid" …

// Events renamed over the years still match (the November event was "The Gobbler", then the "Turkey Trot", and from 2027 the "Veterans Classic").
const SAME_EVENT = [
  ['veterans classic', 'veterans', 'turkey trot', 'gobbler', 'thanksgiving', 'turkey'],
  ['rust buster', 'rust bust', 'rustbuster'],
  ['st patrick', 'saint patrick', 'st pats', 'st pat', 'saint pat', 'shamrock'],
  ['masters'],
  ['member member', 'member-member', 'membermember'],
  ['red white blue', 'red white & blue', 'redwhiteblue', 'fourth of july'],
  ['hotter than hell', '666', '6-6-6', 'six six six'],
  ['birdie mania', 'birdiemania'],
  ['fall classic'],
  ['club championship', 'club champ'],
  ['senior', 'seniors championship', 'senior championship'],
  ['ryder cup', 'ryder'],
  ['pinehurst'],
  ['heat'],
];
const norm = s => String(s || '').toLowerCase().replace(/&|\band\b/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Which event family a title belongs to (null if none). */
export function eventFamily(title) {
  const t = norm(title);
  for (let i = 0; i < SAME_EVENT.length; i++) if (SAME_EVENT[i].some(k => t.includes(norm(k)))) return i;
  return null;
}

/** Events whose title matches the words typed (same family, or all the words appear). */
export function matchEvents(events, words) {
  const w = norm(words);
  if (!w) return [];
  const fam = eventFamily(w);
  const toks = w.split(' ').filter(x => x.length > 1 && !['the', 'mga', 'scc', 'sterling', 'tournament', 'event'].includes(x));
  return events.filter(e => {
    if (fam !== null && eventFamily(e.title) === fam) return true;
    const t = norm(e.title);
    return toks.length > 0 && toks.every(x => t.includes(x));
  });
}

const INTENTS = [
  ['results', /\b(results?|winners?|won|history|leaderboard for|how did|who won|past|previous)\b/],
  ['poy', /\b(poy|player of the year|points? (?:race|standings?|leaders?)|standings?|horse ?race)\b/],
  ['handicaps', /\b(handicaps?|hcps?|hc|index(?:es)?|ghin|competition)\b/],
  ['pairings', /\b(pairings?|groups?|tee ?times?|starting holes?|flights?|foursomes?)\b/],
  ['unpaid', /\b(paid|unpaid|owe[sd]?|fees?|charges?|charge list|bill)\b/],
  ['skins', /\b(skins?)\b/],
  ['field', /\b(signed ?up|sign ?ups?|field|who'?s playing|entries|entrants|waitlist|registered)\b/],
  ['cards', /\b(score ?cards?|print cards?)\b/],
  ['policies', /\b(polic(?:y|ies)|bylaws?|by-laws?|handbook|procedures?)\b/],
  ['minutes', /\b(minutes|meetings?|action items?)\b/],
];

/**
 * @returns {{intent:string, rest:string, years:number|null, season:number|null}}
 */
export function parseQuery(q) {
  const raw = String(q || '').trim();
  const t = ` ${norm(raw)} `;
  const yearsM = t.match(/\b(?:last|past) (\d{1,2}|two|three|four|five|ten) (?:years?|seasons?)\b/);
  const wordNum = { two: 2, three: 3, four: 4, five: 5, ten: 10 };
  const years = yearsM ? (wordNum[yearsM[1]] || Number(yearsM[1])) : (/\b(?:all years|ever|every year|all time)\b/.test(t) ? 50 : null);
  const seasonM = t.match(/\b(20\d\d)\b/);
  let intent = null;
  for (const [k, re] of INTENTS) if (re.test(t)) { intent = k; break; }
  // "show me the turkey trot" → results when an event name is typed with nothing else
  if (!intent && eventFamily(t) !== null) intent = 'results';
  // "smith" → the player's page
  const rest = norm(raw.replace(/\b(show me|show|find|give me|list|all( of)?|the|current|this year'?s?|last|past|\d+|two|three|four|five|years?|seasons?|for|of|me|please|results?|winners?|handicaps?|hcps?|index|scores?|ghin)\b/gi, ' '));
  if (!intent && rest) intent = 'player';
  return { intent: intent || 'help', rest, years, season: seasonM ? Number(seasonM[1]) : null };
}

export const FIND_CHIPS = ['Turkey Trot results last 3 years', 'Current handicaps', 'Flights and pairings', 'Who’s signed up', 'Who hasn’t paid', 'Skins', 'POY standings', 'Print scorecards', 'Policies & bylaws', 'Meeting minutes'];

/** "011026_1r.pdf" / "adc31eb9-011026_1r.pdf" → 2026-01-10 (the date the club's results sheets are named by). */
export function dateFromFileName(name) {
  const m = String(name || '').match(/(?:^|[^0-9])(\d{2})(\d{2})(\d{2})_/) || String(name || '').match(/(?:^|[^0-9])(\d{2})(\d{2})(\d{2})(?:[^0-9]|$)/);
  if (!m) return null;
  const mo = Number(m[1]), d = Number(m[2]), y = 2000 + Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
