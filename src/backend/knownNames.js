// Which golfer on file is meant by a typed name (Kevin, Jan 1 2027: "why are you asking us for a handicap index when you already know the
// person is playing?"). Pure: no Wix calls, so tests/local/known-index.mjs checks it in Node. Reads: backend/knownIndex.js.
// One golfer fits: that is him. More than one fits: nobody is picked, the person choosing sees them all. Never a guess.

/** Everyday short names. A name can stand in more than one line (Jack is John or Jackson). */
const SHORT = ['peter pete petey', 'robert bob bobby rob robbie bert', 'william will bill billy willy willie liam', 'james jim jimmy jamie jay', 'john johnny jack jon', 'jonathan jon jonny jonathon johnathan', 'jackson jack',
  'richard rick ricky dick rich richie', 'michael mike mikey mick', 'joseph joe joey', 'thomas tom tommy', 'charles charlie chuck chas', 'christopher chris topher', 'christian chris', 'christine chris chrissy tina', 'christina chris chrissy tina',
  'daniel dan danny', 'david dave davey', 'edward ed eddie ted teddy', 'edwin ed eddie', 'theodore ted teddy theo', 'matthew matt matty', 'mathew matt matty', 'nathan nate', 'nathaniel nate nat', 'nicholas nick nicky', 'nicolas nick nicky',
  'steven steve', 'stephen steve steph', 'kenneth ken kenny', 'ronald ron ronnie', 'donald don donnie', 'gregory greg', 'gregg greg', 'jeffrey jeff', 'jeffery jeff', 'geoffrey geoff jeff', 'gerald jerry gerry', 'jerome jerry', 'lawrence larry', 'laurence larry',
  'leonard len lenny leo', 'samuel sam sammy', 'samantha sam', 'benjamin ben benny', 'andrew andy drew', 'anthony tony', 'alexander alex al', 'alexandra alex', 'albert al bert', 'alan al', 'allen al', 'alfred al fred', 'frederick fred freddy rick',
  'francis frank', 'franklin frank', 'patrick pat paddy', 'patricia pat patty trish', 'timothy tim timmy', 'terrence terry', 'terrance terry', 'raymond ray', 'russell russ', 'walter walt wally', 'zachary zach zack', 'joshua josh', 'jacob jake', 'bradley brad',
  'bradford brad', 'philip phil', 'phillip phil', 'douglas doug', 'stanley stan', 'stuart stu', 'stewart stu', 'vincent vince vinny', 'eugene gene', 'harold hal harry', 'henry hank harry', 'harrison harry', 'clifford cliff', 'clinton clint', 'curtis curt',
  'kurtis kurt', 'randall randy', 'randolph randy', 'rodney rod', 'roderick rod', 'roger rog', 'martin marty', 'mitchell mitch', 'maxwell max', 'calvin cal', 'dominic dom', 'dominick dom', 'elizabeth liz beth betsy', 'katherine kate katie kathy kat',
  'kathryn kate katie kathy', 'kathleen kathy kate', 'margaret maggie meg peggy', 'jennifer jen jenny', 'jessica jess jessie', 'susan sue susie', 'deborah deb debbie', 'rebecca becky', 'kimberly kim', 'victoria vicky tori', 'victor vic'].map(s => new Set(s.split(' ')));
const SUFFIX = /^(jr|sr|ii|iii|iv)$/;
const words = v => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/['’`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);

/** A name as typed: { w: ['pete', 'sampson'], sfx: '' }. "Sampson, Pete" reads the same as "Pete Sampson". */
export function readName(v) {
  let s = String(v == null ? '' : v), c = s.split(',').map(x => x.trim()).filter(Boolean);
  if (c.length > 1 && !SUFFIX.test(words(c[1]).join(''))) s = c.slice(1).join(' ') + ' ' + c[0];
  const all = words(s);
  return { w: all.filter(x => !SUFFIX.test(x)), sfx: all.find(x => SUFFIX.test(x)) || '' };
}
/** The same first name, or a short form of it (Pete and Peter, Bill and Will). */
export const sameFirst = (a, b) => !!a && !!b && a.length > 1 && b.length > 1 && (a === b || SHORT.some(s => s.has(a) && s.has(b)));

function one(typed, g) {
  const last = readName(g.last), L = last.w, W = typed.w, n = W.length - L.length;
  if (L.length && n > 0 && W.slice(n).join(' ') === L.join(' ')) {
    const head = W.slice(0, n);
    for (const f of [g.first, g.nick]) { const x = readName(f).w; if (x.length && (head.join(' ') === x.join(' ') || sameFirst(head[0], x[0]))) return true; }
  }
  return (g.aliases || []).some(a => readName(a).w.join(' ') === W.join(' ')); // a way his name was written before
}
/**
 * The golfers a typed name fits. golfers: [{ id, first, last, nick, aliases, same }] (same: his GHIN number, log-in and email; two rows that share one are one person).
 * Returns { hit, many }: hit when exactly one person fits, else many lists them (none fits: an empty list).
 */
export function whoIs(name, golfers) {
  const t = readName(name); if (t.w.length < 2) return { hit: null, many: [] };
  let fit = (golfers || []).filter(g => one(t, g));
  const people = [];
  for (const g of fit) { const keys = (g.same || []).filter(Boolean), p = people.find(x => keys.some(k => x.keys.includes(k))); if (p) { p.ids.push(g.id); p.keys.push(...keys); } else people.push({ ...g, ids: [g.id], keys }); }
  fit = people;
  const sfx = g => readName(g.last).sfx || readName(g.first).sfx;
  if (t.sfx) { const s = fit.filter(g => sfx(g) === t.sfx); if (s.length) fit = s; else return { hit: null, many: fit }; } // "Jr" typed and no Jr on file: ask
  return fit.length === 1 ? { hit: fit[0], many: [] } : { hit: null, many: fit };
}
