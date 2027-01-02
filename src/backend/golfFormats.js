// Golf formats the event forms know (Kevin, Jan 1 2027: "it doesn't give me like 2-man Pinehurst or any other events ... let me start
// typing it in and then you pull it up"; "if someone types in a format that you don't have ... go search the web for that format. And
// then come back ... I don't know what this format is. Can you teach me?").
// One list for the site. The format box on My Event Center carries a copy (tests/local/fmt-build.mjs writes it into the block, and
// fmt-box.mjs checks that the two are the same). Pure: no Wix imports. The look-up and the taught formats are in backend/formatBook.js.
//
// How each format is played is written in our own words, checked Jan 1 2027 against USGA rules 3 and 21 to 23, Wikipedia's "Variations of golf",
// golfcompendium.com and club pages. Clubs play some of these differently; the event's own set-up and rules always win.
//
// WHAT THE SITE SCORES on a client event (its entries have no teams): each player's strokes, gross and net. So:
//   'all'    the live board ranks it, gross and net (individual stroke play)
//   'team'   own-ball team formats the side card works out (backend/playSides.js, when it is in the site): low gross and low net for each team,
//            once it is set who plays together. Until then the live board shows no places and no net.
//   'gross'  one ball a team, low score: the live board puts the scores in gross order. Net is not worked out, because each player's own
//            handicap is not the team's handicap.
//   'keep'   every hole score is kept, but the site does not work out points, matches, best balls or the winner.
// A format that was looked up, taught or only typed is always 'keep'. It is never ranked.

/*fm-shared*/
const SC = 'Scrambles', OW = 'Teams, everyone plays their own ball', ON = 'Partners, one ball', IN = 'On your own', PT = 'Points and match games';
/* n name saved on the event; z team sizes (1 = on your own); b ball: own, one or mix; w won by: low, pts, match or other; h how it is played; a other names; p shown first */
const F = (g, n, z, b, w, h, a, p) => ({ g, n, z, b, w, h, a: a || [], p: p ? 1 : 0 });
export const FORMATS = [
  F(SC, '4-person scramble', [4], 'one', 'low', 'Everyone hits, the team picks the best shot, and everyone plays from there until it is holed. One score a hole.', ['four person scramble', 'foursome scramble', 'best shot'], 1),
  F(SC, '3-person scramble', [3], 'one', 'low', 'Three players hit, pick the best shot, and all play from there until it is holed. One score a hole.', ['threesome scramble'], 1),
  F(SC, '2-person scramble', [2], 'one', 'low', 'Both partners hit, pick the better shot, and both play from there until it is holed. One score a hole.', ['partner scramble'], 1),
  F(IN, 'Stroke play', [1], 'own', 'low', 'Play your own ball and count every stroke. The lowest total wins.', ['medal play', 'individual stroke play', 'individual', 'low gross', 'low net', 'gross and net'], 1),
  F(ON, '2-person Pinehurst (Chapman)', [2], 'one', 'low', 'Both partners tee off, then each plays the other’s tee shot. Pick the better ball and take turns hitting it until it is holed.', ['chapman', 'pinehurst chapman', 'chapman pinehurst', 'chapman system', 'pinehurst system', 'american foursomes'], 1),
  F(OW, '2-person Modified Pinehurst', [2], 'own', 'low', 'Both partners tee off, then each plays the other’s tee shot and keeps that ball to the hole. The better ball counts. Some clubs use this name for greensomes.', ['modified pinehurst', 'modified chapman'], 1),
  F(OW, '2-person best ball', [2], 'own', 'low', 'Each partner plays their own ball the whole hole. The lower score counts for the team.', ['better ball', 'four ball', 'fourball', 'four-ball', 'two man best ball', 'better ball of partners'], 1),
  F(OW, 'Shamble', [2, 3, 4], 'own', 'low', 'Everyone tees off and the team picks the best drive. From there each player plays their own ball in. Your rules say which scores count.', ['champagne scramble', 'bramble', 'texas shamble'], 1),
  F(ON, 'Alternate shot', [2], 'one', 'low', 'Partners share one ball and take turns hitting it. One tees off on odd holes, the other on even holes.', ['foursomes', 'foursome alternate shot', 'alternating shot', 'alt shot'], 1),
  F(SC, "Captain's choice", [3, 4, 5], 'one', 'low', 'A scramble: everyone hits, the captain picks the shot to use, and everyone plays from there until it is holed.', ['captains choice'], 1),
  F(PT, 'Stableford', [1, 2, 4], 'own', 'pts', 'Points on each hole: bogey 1, par 2, birdie 3, eagle 4, albatross 5, anything worse 0. The most points wins.', ['points game', 'net stableford', 'team stableford'], 1),
  F(PT, 'Match play', [1, 2], 'own', 'match', 'You play one opponent hole by hole. The lower score wins the hole, and whoever wins the most holes wins the match.', ['singles match play', 'head to head', 'one on one'], 1),
  F(PT, 'Ryder Cup', [2], 'mix', 'match', 'Two sides play a set of matches, usually best ball, alternate shot and singles. Each match is worth a point, and the side with the most points wins.', ['team match play', 'cup matches', 'presidents cup', 'solheim cup'], 1),
  F(PT, 'Skins', [1], 'own', 'other', 'The lowest score on a hole, with nobody tied, wins that hole’s skin. Your rules say whether a tied hole carries over.', ['skins game'], 1),

  F(SC, '5-person scramble', [5], 'one', 'low', 'Five players hit, pick the best shot, and all play from there until it is holed. One score a hole.', ['fivesome scramble']),
  F(SC, 'Texas scramble', [3, 4], 'one', 'low', 'A scramble where the team must use a set number of tee shots from each player.', ['minimum drives scramble']),
  F(SC, 'Florida scramble', [3, 4], 'one', 'low', 'A scramble where the player whose shot is used sits out the next shot, then comes back in.', ['step aside scramble', 'step-aside', 'stand aside scramble', 'dropout scramble', 'drop out scramble', 'stand out scramble']),
  F(SC, 'Miami scramble', [4], 'one', 'low', 'A scramble where the player whose drive is used sits out until the team reaches the green, then putts.', ['miami']),
  F(SC, 'Las Vegas scramble', [4], 'one', 'low', 'Players are numbered 1 to 4. After the drives, roll a die and use that player’s drive. On a 5 or 6 the team picks.', ['vegas scramble', 'dice scramble']),
  F(SC, 'Ambrose', [2, 3, 4], 'one', 'low', 'A scramble played with a team handicap, so the lowest net team score wins.', ['ambrose scramble', 'net scramble', 'handicap scramble']),
  F(SC, 'Worst ball scramble', [2, 4], 'one', 'low', 'A scramble backwards: the team plays from its worst shot every time, putts included.', ['reverse scramble', 'worst shot scramble', 'worst ball']),
  F(SC, 'Get out scramble', [4], 'one', 'other', 'A scramble where the first bogey knocks a team out. The team that lasts longest wins.', ['elimination scramble']),
  F(SC, 'One-person scramble', [1], 'one', 'low', 'Hit two balls every time, pick the better one, and hit two more from there until you hole out.', ['one man scramble', 'solo scramble', 'individual scramble', 'two ball scramble']),
  F(SC, 'ABCD scramble', [4], 'one', 'low', 'A scramble with teams built from one A, one B, one C and one D player by handicap, so the teams are even.', ['abcd', 'a b c d']),
  F(SC, 'Shootout scramble', [2, 4], 'one', 'other', 'Teams start together in a scramble, and the highest score on each hole goes out until one team is left.', ['scramble shootout']),

  F(OW, '4-person best ball', [4], 'own', 'low', 'Everyone plays their own ball. The lowest score on the team counts on each hole.', ['one best ball of four', '1 best ball of 4', 'team best ball', 'foursome best ball', 'low ball']),
  F(OW, '3-person best ball', [3], 'own', 'low', 'Everyone plays their own ball. The lowest of the three scores counts on each hole.', ['threesome best ball']),
  F(OW, '2 best balls of 4', [4], 'own', 'low', 'Everyone plays their own ball. The two lowest scores on the team are added together on each hole.', ['two best balls', 'best 2 of 4', 'two best balls of four', 'best two balls']),
  F(OW, '3 best balls of 4', [4], 'own', 'low', 'Everyone plays their own ball. The three lowest scores on the team are added together on each hole.', ['three best balls', 'best 3 of 4', 'three best balls of four']),
  F(OW, '1 gross and 1 net best ball', [4], 'own', 'low', 'Everyone plays their own ball. On each hole add the lowest gross score and another player’s lowest net score.', ['one gross one net', '1 gross 1 net', 'gross net best ball']),
  F(OW, 'Cha cha cha (1-2-3 best ball)', [4], 'own', 'low', 'One score counts on the first hole, two on the second, three on the third, then start again.', ['cha-cha-cha', '1-2-3', '123 best ball', 'one two three best ball', 'progressive best ball']),
  F(OW, 'Waltz', [3, 4], 'own', 'pts', 'One Stableford score counts on the first hole, two on the second, three on the third, then start again. Most points wins.', ['1-2-3 waltz', 'irish waltz', '3-2-1 waltz', 'reverse waltz']),
  F(OW, 'Irish four ball', [4], 'own', 'pts', 'Everyone plays their own ball. The best two Stableford scores on the team count on each hole. Most points wins.', ['irish stableford', 'bowmaker', 'fourball alliance', 'four ball alliance', 'irish 4 ball']),
  F(OW, 'Arizona shuffle', [3, 4], 'own', 'low', 'The par says how many scores count: one on par 3s, two on par 4s, three on par 5s.', ['arizona', 'par 3 4 5 best ball']),
  F(OW, '40 balls', [4], 'own', 'low', 'The team must count exactly 40 of its 72 scores, and decides on each hole how many to use.', ['forty balls', '40 scores', '40 ball']),
  F(OW, '30 balls', [3], 'own', 'low', 'A threesome counts exactly 30 of its 54 scores, and decides on each hole how many to use.', ['thirty balls', '30 scores', '30 ball']),
  F(OW, '2-by-4', [4], 'own', 'low', 'The two best net scores count on most holes. All four count on 1, 9, 10 and 18.', ['two by four', '2x4', '2 by 4']),
  F(OW, 'Money ball', [3, 4], 'mix', 'low', 'One marked ball passes to a new player each hole, and that score always counts, along with the team’s best other score. Many events put a team out if it loses the ball.', ['yellow ball', 'pink ball', 'devil ball', 'pink lady', 'red ball', 'orange ball', 'mystery ball', 'moneyball']),
  F(OW, 'Lone ranger', [3, 4], 'mix', 'low', 'A different player is the lone ranger on each hole. That player’s score counts, added to the best of the others.', ['scramble ramble', 'designated player']),
  F(OW, 'High-low', [2], 'own', 'pts', 'Two against two: one point for the better low score and one for the better high score on each hole.', ['low ball high ball', 'high ball low ball', 'hi-lo', 'hi lo', 'high low']),
  F(OW, 'Low ball, low total', [2], 'own', 'pts', 'Two against two: one point for the lowest single score and one for the lower team total on each hole.', ['low ball low total']),
  F(OW, 'Aggregate', [2, 3, 4], 'own', 'low', 'Everyone plays their own ball and every score is added to the team total.', ['four ball aggregate', 'combined score', 'combined net', 'total score', 'both balls count', 'all scores count']),
  F(OW, 'Best ball match play', [2], 'own', 'match', 'Two against two: each plays their own ball, and the side with the lowest score wins the hole.', ['four ball match play', 'fourball matches', 'better ball match']),
  F(OW, 'Team quota', [2, 4], 'own', 'pts', 'Each player has a points target from their handicap. The team that beats its combined target by the most wins.', ['4-person team quota', 'two man quota']),
  F(OW, 'Blind partner', [2], 'own', 'low', 'Play your own round. Partners are drawn after everyone has teed off, and the two scores are put together.', ['blind draw', 'blind partners', 'mystery partner', 'blind draw best ball']),
  F(OW, 'Russian Stableford', [2], 'own', 'pts', 'Multiply the partners’ Stableford points on each hole. If either one scores 0, the hole is 0.', ['multiplier stableford', 'two person net multiplier']),
  F(OW, 'Team Stableford, best 2 of 4', [4], 'own', 'pts', 'Everyone plays their own ball for Stableford points. The best two scores on the team count on each hole.', ['stableford best two', 'four man stableford']),

  F(ON, 'Greensomes', [2], 'one', 'low', 'Both partners tee off and pick the better drive. The one whose drive was not used hits next, then take turns.', ['greensome', 'scotch foursomes', 'canadian foursomes', 'scotch twosome', 'modified alternate shot', 'select drive alternate shot']),
  F(ON, 'Gruesomes', [2], 'one', 'match', 'Two against two: both partners tee off, the other side picks which drive you must play, then you take turns.', ['gruesome', 'bloodsomes', 'bloodsome', 'yellowsomes']),
  F(ON, 'St. Andrews foursomes', [2], 'one', 'low', 'Both partners tee off and pick the better drive. Who hits second on odd and even holes is set before the round.', ['fensomes', 'st andrews greensomes']),
  F(ON, 'Alternate shot match play', [2], 'one', 'match', 'Two against two: each side shares one ball and takes turns. The lower score wins the hole.', ['foursomes match play']),
  F(ON, 'Scotch twosomes (mixed)', [2], 'one', 'low', 'A couple or mixed pair shares one ball and takes turns hitting it, often after picking the better of two drives.', ['scotch', 'mixed alternate shot', 'couples alternate shot', 'mixed foursomes', 'jack and jill']),
  F(ON, '2-person 6-6-6', [2], 'mix', 'low', 'Three formats in one round, six holes each: usually best ball, then a scramble, then alternate shot.', ['6-6-6', '666', 'six six six', 'three formats', 'combo format', 'triple six']),
  F(ON, 'Patsome', [2], 'mix', 'low', 'Six holes of best ball, six of greensomes, then six of alternate shot.', ['patsomes']),
  F(ON, 'Member-guest', [2], 'mix', 'match', 'A member and a guest play as a team against the other teams in their flight, usually in short best ball matches. The points winners meet in a playoff.', ['member guest', 'invitational', 'nine hole matches']),
  F(ON, 'Member-member', [2], 'mix', 'low', 'Two members play as a team, often a different format each day. Your rules say how each day is scored.', ['member member', 'two man classic', 'partners tournament']),
  F(ON, 'Nine and nine', [2], 'mix', 'low', 'Nine holes in one format and nine in another, such as best ball then a scramble.', ['split format', '9 and 9', 'front nine back nine formats']),
  F(ON, 'Monkey foursome', [4], 'one', 'other', 'Each of the four carries one club, all different, and they take turns hitting one ball with whatever club they have.', ['monkey tournament']),

  F(IN, 'Modified Stableford', [1, 2], 'own', 'pts', 'Points that reward going for it: eagle 5, birdie 2, par 0, bogey -1, double bogey or worse -3. The most points wins.', ['plus minus stableford', 'aggressive stableford']),
  F(IN, 'Maximum score', [1], 'own', 'low', 'Stroke play with a cap on each hole, such as double par or net double bogey. Pick up once you reach it.', ['max score', 'double par max', 'esc']),
  F(IN, 'Par or bogey', [1], 'own', 'match', 'You play a match against the course. Beat par and you win the hole, miss it and you lose it.', ['bogey competition', 'par competition', 'against par', 'match against par', 'against bogey']),
  F(IN, 'Quota', [1], 'own', 'pts', 'Your points target is 36 minus your handicap (some clubs use 39). Bogey 1, par 2, birdie 4, eagle 8. Beat your target by the most to win.', ['chicago', 'points quota', 'chicago system', 'point quota', '39s', 'game 36']),
  F(IN, 'Peoria', [1], 'own', 'low', 'A one-day handicap from a few secret holes picked before play. The lowest net score wins.', ['peoria system', 'new peoria', 'double peoria', 'bankers', 'secret holes']),
  F(IN, 'Callaway', [1], 'own', 'low', 'A one-day handicap: a chart says how many of your worst holes to take off, based on your gross score.', ['callaway system', 'callaway scoring']),
  F(IN, 'System 36', [1], 'own', 'low', 'A one-day handicap: par or better 2 points, bogey 1, worse 0. Take your points from 36, and that is your handicap.', ['36 system']),
  F(IN, 'Flag tournament', [1], 'own', 'other', 'You get par plus your handicap in strokes. Plant your flag where the last one stops. The farthest flag wins.', ['tombstone', 'last man standing', 'plant your flag', 'flags']),
  F(IN, 'String', [1, 2, 4], 'own', 'low', 'Each player gets a length of string, often a foot for each handicap stroke. Use it to move a ball without a stroke, and cut off what you use.', ['string game', 'string it out', 'string tournament']),
  F(IN, 'Ringer', [1], 'own', 'low', 'Play two or more rounds and keep your best score on each hole.', ['eclectic', 'ringer score', 'selected score', 'eclectic tournament', 'select score']),
  F(IN, 'Three blind mice', [1], 'own', 'low', 'Three holes are drawn after the round and thrown out. The lowest total on the other 15 wins.', ['3 blind mice', 'blind holes']),
  F(IN, 'Three little pigs', [1, 2, 4], 'own', 'low', 'Throw out your three worst holes and add up the other 15.', ['3 little pigs', 'throw out', 'throw-out tournament', 'best 15 holes']),
  F(IN, 'Kickers', [1], 'own', 'other', 'Pick your own handicap before you play. A secret number is drawn after, and the closest net score wins.', ['kickers tournament', 'blind bogey', 'honest john']),
  F(IN, 'Horse race', [1, 2], 'own', 'other', 'A big group starts together and the highest score on each hole goes out, until one player or team is left. Ties chip off.', ['derby', 'shootout', 'shoot out', 'elimination']),
  F(IN, 'Knockout', [1, 2], 'own', 'match', 'A bracket: win your match and you move on.', ['bracket', 'single elimination', 'ladder', 'knock out', 'march madness']),
  F(IN, 'Two clubs and a putter', [1], 'own', 'low', 'Play the round with only two clubs and a putter. The lowest score wins.', ['3 club', 'three club challenge', '3-club monte', 'three clubs', 'one club challenge']),
  F(IN, 'T and F', [1, 2], 'own', 'low', 'Only the holes that start with T or F count: 2, 3, 4, 5, 10, 12, 13, 14 and 15.', ['t&f', 'ts and fs', 'tee and eff']),
  F(IN, 'Par 3 tournament', [1, 2, 4], 'own', 'low', 'Every hole is a par 3. Play your own ball and the lowest total wins.', ['par 3 contest', 'short course', 'par three']),
  F(IN, 'Night golf', [1, 2, 4], 'mix', 'low', 'Played after dark with glow balls. Your rules say whether it is a scramble or everyone plays their own ball.', ['glow ball', 'glow golf', 'glow ball scramble']),

  F(PT, 'Nassau', [1, 2], 'own', 'match', 'Three contests in one round: the front nine, the back nine and all 18.', ['5-5-5', 'front back total', '2-2-2']),
  F(PT, 'Wolf', [1], 'own', 'pts', 'For four players. One is the wolf on each hole and picks a partner after a drive, or plays alone for more points.', ['wolfman', 'lone wolf', 'pig']),
  F(PT, 'Bingo bango bongo', [1], 'own', 'pts', 'Three points a hole: first on the green, closest once all are on, and first in the hole.', ['bingle bangle bungle', 'bbb']),
  F(PT, 'Nines', [1], 'own', 'pts', 'For three players: nine points a hole, five for the low score, three for the middle and one for the high.', ['5-3-1', 'nine point', '9 point game', 'nine points']),
  F(PT, 'Split sixes', [1], 'own', 'pts', 'For three players: six points a hole, four for the low score, two for the middle and none for the high.', ['sixes points', '6 point game', 'english', 'six point']),
  F(PT, 'Round robin', [2], 'own', 'match', 'A foursome changes partners every six holes, so everyone plays with everyone.', ['sixes', 'hollywood', 'switch partners']),
  F(PT, 'Vegas', [2], 'own', 'pts', 'Two against two: partners put their scores side by side, low one first, so a 4 and a 5 is 45. The lower number wins the difference.', ['las vegas', 'daytona', 'las vegas game', 'backstabber']),
  F(PT, 'Hammer', [1, 2], 'own', 'match', 'Match play where either side can call “hammer” to double the hole. The other side accepts or gives up the hole.', ['the hammer']),
  F(PT, 'Rabbit', [1], 'own', 'other', 'The first to win a hole outright holds the rabbit. Whoever holds it after 9 and after 18 wins.', ['catch the rabbit']),
  F(PT, 'Snake', [1], 'own', 'other', 'Three-putt and you hold the snake until someone else three-putts. Whoever holds it at the end pays.', ['three putt snake']),
  F(PT, 'Defender', [1], 'own', 'pts', 'One player defends each hole in turn. Beat everyone and gain 3 points. Lose and the others gain 1 each.', ['hog']),
  F(PT, 'Dots', [1], 'own', 'pts', 'Points for good shots: greenies, sandies, birdies, chip-ins and more. Your rules say what each is worth.', ['junk', 'garbage', 'trash']),
  F(PT, 'Singles and best ball match', [2], 'own', 'match', 'Two against two with three matches at once: two singles and one best ball.', ['three matches']),
];

/* ---------- Finding a format as it is typed ---------- */
const NUMS = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', nine: '9', twosome: '2', threesome: '3', foursome: '4', fivesome: '5' };
const UNIT = /^(man|men|mans|woman|women|lady|ladies|person|persons|people|player|players)$/;
const NOISE = /^(golf|format|formats|game|games|the|a|an|of|and|style|play|tournament|event|team|teams|ball|balls|system|shot|shots)$/;
/** The typed words, lower case, numbers as digits: "Two-Man Pinehurst" is { t: ['2', 'pinehurst'], size: 2, unit: 'man' }. */
export function readQuery(q) {
  const raw = String(q == null ? '' : q).toLowerCase().replace(/[\u2019']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  const out = { t: [], size: 0, unit: '', text: raw.join(' ') };
  raw.forEach(function (w, i) {
    if (UNIT.test(w)) { if (i) { out.unit = /^m/.test(w) ? 'man' : /^w/.test(w) ? 'woman' : /^l/.test(w) ? 'lady' : /^pl/.test(w) ? 'player' : 'person'; if (/^[2-6]$/.test(out.t[out.t.length - 1])) out.size = Number(out.t[out.t.length - 1]); } return; }
    out.t.push(NUMS[w] && !(w === 'foursome' && raw.length === 1) ? NUMS[w] : w);
  });
  return out;
}
const flat = s => readQuery(s).t.join(' ');
/** The name to save for this format and the words typed: the typed size and the typed word ("2-man") are kept. */
export function nameFor(f, q) {
  const r = typeof q === 'object' && q ? q : readQuery(q);
  let n = f.n;
  if (r.size && f.z.indexOf(r.size) >= 0 && f.z.length > 1 && !/^\d/.test(n)) n = r.size + '-' + (r.unit || 'person') + ' ' + n;
  return r.unit && r.unit !== 'person' ? n.replace(/^(\d)-person /, '$1-' + r.unit + ' ') : n;
}
/** True when the words typed are this format's own name or one of its other names (any size word). */
function same(f, r) {
  const q = r.t.join(' '), bare = r.size ? r.t.slice(0) : null;
  if (bare) bare.splice(bare.indexOf(String(r.size)), 1);
  return [f.n].concat(f.a).some(function (x) { const y = flat(x), z = y.replace(/^[2-6] /, ''); return y === q || (r.size && f.z.indexOf(r.size) >= 0 && (y === bare.join(' ') || z === bare.join(' '))); });
}
/** "Pinehurst" alone is two games: one ball (Chapman), or each keeps the other's tee shot (Modified). The box asks which. */
export function plainPinehurst(name) { const r = readQuery(name); return r.t.filter((w, i) => !(r.size && w === String(r.size))).join(' ') === 'pinehurst'; }
/** The format this name is, or null. Brackets are ignored: "Cha cha cha" and "Cha cha cha (1-2-3 best ball)" are the same. */
export function knownFormat(name, more) {
  const s = String(name || '').trim(); if (!s || plainPinehurst(s)) return null;
  const all = (more || []).concat(FORMATS), r = readQuery(s), r2 = readQuery(s.replace(/\([^)]*\)/g, ' '));
  for (const q of [r, r2]) { if (!q.t.length) continue; const size = all.filter(f => same(f, q)); if (size.length) return size.filter(f => !q.size || f.z.indexOf(q.size) >= 0)[0] || size[0]; }
  return null;
}
/** Formats for the words typed, best first. more = the group's own taught formats (same shape). Nothing typed = the whole list. */
export function findFormats(q, more) {
  const all = (more || []).concat(FORMATS), r = readQuery(q);
  if (!r.t.length) return r.unit ? [] : all;
  const words = r.t.filter((w, i) => !(r.size && w === String(r.size)) && (i === r.t.length - 1 || !NOISE.test(w)));
  const hits = [];
  all.forEach(function (f, i) {
    if (r.size && f.z.indexOf(r.size) < 0) return;
    const names = [f.n].concat(f.a).map(flat), last = words.length - 1;
    let best = 0;
    names.forEach(function (n, k) {
      const nw = n.split(' ');
      const ok = words.every(function (w, j) { return nw.some(x => x === w || (w.length > (j === last ? 0 : 3) && x.indexOf(w) === 0)) || (w.length > 3 && n.replace(/ /g, '').indexOf(w) >= 0) || (w.length > 4 && nw.some(x => x.length > 4 && near(x, w))); });
      if (!ok) return;
      const whole = words.join(' '), sc = (n === whole || n.replace(/^[2-6] /, '') === whole ? 60 : n.indexOf(whole) === 0 || n.replace(/^[2-6] /, '').indexOf(whole) === 0 ? 40 : 20) - (k ? 4 : 0) + (f.p ? 6 : 0) - Math.min(5, nw.length - words.length);
      if (sc > best) best = sc;
    });
    if (!words.length) best = 20 + (f.p ? 6 : 0);
    if (best) hits.push({ f, s: best, i });
  });
  return hits.sort((a, b) => b.s - a.s || a.i - b.i).map(h => h.f);
}
/* one wrong, missing, extra or swapped letter */
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x === y || x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
/* Is the side card (backend/playSides.js: who plays together, team low gross and low net) in the site? tests/local/fmt-build.mjs writes this line. */
const SIDES_ON = false;
/** The own-ball team formats the side card works out, and the name each has there. Every other own-ball format counts scores another way. */
export const CARD = { '2-person Modified Pinehurst': '2-man Modified Pinehurst', '2-person best ball': '2-man best ball', 'Shamble': 'Shamble' };
/** What the site does with the scores: 'all', 'team', 'gross' or 'keep' (see the top of this file). */
export function siteScores(f) { return !f || f.src ? 'keep' : f.n === 'Stroke play' ? 'all' : SIDES_ON && CARD[f.n] ? 'team' : f.b === 'one' && f.w === 'low' && f.z[0] > 1 ? 'gross' : 'keep'; }
export const SCORE_WORDS = {
  all: 'The site scores this one: places, gross and net.',
  team: 'Pick who plays together when you score, and the site works out each team’s low gross and low net.',
  gross: 'The site puts teams in order by gross score. It does not work out a team net.',
  keep: 'The site keeps every score, but it does not work out the winner. You do that part.'
};
export const SCORE_TAG = { all: 'Site scores it', team: 'Team gross and net', gross: 'Gross order only', keep: 'Scores kept, no winner' };
/*fm-end*/

const BALL = { own: 'own', one: 'one', mix: 'mix' }, WON = { low: 'low', pts: 'pts', match: 'match', other: 'other' };
const txt = (v, n) => String(v == null ? '' : v).replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** Where a looked-up format was read: only Wikipedia's own https pages are kept as a link. */
export const safeLink = u => (/^https:\/\/en\.wikipedia\.org\/wiki\/[^\s"'<>\\]{1,300}$/.test(String(u || '')) ? String(u) : '');
/** A taught or looked-up format, cleaned: same shape as the list, with src 'taught' or 'web'. null when it says nothing. */
export function cleanFormat(x) {
  const o = x || {}, n = txt(o.n, 80), h = txt(o.h, 600), src = o.src === 'web' ? 'web' : 'taught';
  if (n.length < 2 || h.length < 8) return null;
  const z = (Array.isArray(o.z) ? o.z : [o.z]).map(Number).filter(k => k >= 1 && k <= 6);
  const f = { g: src === 'web' ? 'Looked up' : 'Taught by you', n, z: z.length ? z : [1, 2, 3, 4, 5, 6], b: BALL[o.b] || 'own', w: WON[o.w] || 'other', h, a: [], p: 0, src };
  if (src === 'web') f.link = safeLink(o.link);
  return f;
}
/**
 * What is kept on the event as gameSettings.formatInfo when an organizer picks or types a format in the box: what the site does with
 * the scores, and how the format is played. known: the list's own entry or one this group taught (the server looks it up; the page's word
 * is not taken for it). A format nobody explained is src 'typed'.
 */
export function formatInfo(name, known, now) {
  const n = txt(name, 300); if (!n) return null;
  const f = known || null, scores = siteScores(f), o = { name: n, src: f ? (f.src || 'list') : 'typed', scores, at: now || new Date().toISOString() };
  if (f) { o.how = f.h; o.ball = f.b; o.won = f.w; if (f.link) o.link = f.link; }
  return o;
}
/** The event's own format note, only while it is about the format the event has now. Never on a Sterling MGA event. What the site does with the
 *  scores is worked out again each time, so an event saved before the site could score its format follows. */
export function formatNote(ev) {
  const i = ev && ev.gameSettings && ev.gameSettings.formatInfo;
  if (!(i && typeof i === 'object' && ev.organizationId !== 'sterling-mga' && txt(i.name, 300) === txt(ev.format, 300) && SCORE_WORDS[i.scores])) return null;
  return { ...i, scores: i.src === 'list' ? siteScores(knownFormat(i.name)) : SIDES_ON && i.src === 'typed' && plainPinehurst(i.name) ? 'team' : 'keep' };
}
/** The side-card format to start "who plays together" on, or ''. listed: playSides.js listedFormat, which reads any words; a format from the
 *  box says exactly what it is, so "4-person best ball" or "Best ball match play" never starts as a 2-man best ball. */
export function sideWant(ev, listed) {
  const i = formatNote(ev); if (!i || (i.src === 'typed' && plainPinehurst(i.name))) return listed(ev && ev.format);
  const f = i.src === 'list' ? knownFormat(i.name) : null; if (!f) return '';
  return CARD[f.n] || (i.scores === 'gross' && !(readQuery(i.name).size > 4) ? listed(i.name) : '');
}
/** The live board's note for a format the site does not fully score, with its rows put right: 'gross' = gross order, no net; 'keep' = no
 *  places and no net, in name order. sided: who plays together is set, so the board already has each team's own low gross and low net.
 *  null when the site scores it (stroke play), for every older event, and for the MGA. */
export function boardNote(ev, flights, sided) {
  const i = formatNote(ev); if (!i || i.scores === 'all' || (sided && i.scores !== 'keep')) return null;
  const isOut = r => r.status === 'WD' || r.status === 'NS', gross = i.scores === 'gross', v = r => (r.grossToPar == null ? 999 : r.grossToPar);
  for (const f of flights) {
    f.rows.forEach(r => { r.net = null; r.netToPar = null; if (!isOut(r)) r.pos = ''; });
    f.rows.sort((a, b) => isOut(a) - isOut(b) || (a.thru ? 0 : 1) - (b.thru ? 0 : 1) || (gross ? v(a) - v(b) || b.thru - a.thru : 0) || String(a.name).localeCompare(String(b.name)));
    if (gross) { let pos = 0, last = null; const on = f.rows.filter(r => r.thru && !isOut(r)); on.forEach((r, k) => { if (v(r) !== last) { pos = k + 1; last = v(r); } r.pos = (on.filter(x => v(x) === v(r)).length > 1 ? 'T' : '') + pos; }); }
  }
  return { order: gross ? 'gross' : 'none', says: SCORE_WORDS[i.scores], format: i.name };
}
