// Birdie Board Solutions: one group, more than one format (Kevin, Jan 1 2027: "is everyone playing the same format?"; two partners on a modified Pinehurst
// scorecard while the third player in the group "will play his own ball" on "his own scorecard"; and "when I have Pinehurst pulled up ... pull up a Pinehurst
// scoring system").
// Who plays what is kept on each player's own row, a day at a time: playSides = { d1: { id, format } }.
//   id 's1', 's2' ...  the players who share one card (a pair or a team); id 'own' = his own ball on his own card. No record = nobody was asked yet.
//   Rows: Entries (an event), TripMembers (a golf trip), PlayerRounds (Play a round). Never on a Sterling MGA event: the board's set-up governs those.
// Pure (no Wix imports) so tests/local/play-sides.mjs runs it in node. Screens: block bbs-sides in public/captureApp.js.
import { teamBallKind } from 'backend/teamBall';
import { Say } from 'backend/say';

export const OWN = 'own', OWN_BALL = 'Own ball';
/** The formats offered for a side. size: how many share the card ([least, most]). The words say how it is played and what goes on the card (tournamentSheet.js has the same rules for the printed sheet). */
export const SIDE_FORMATS = [
  { name: '2-man Modified Pinehurst', size: [2, 2], how: 'Both tee off, then each plays the other’s tee shot until it is holed. Low gross and low net count on each hole.' },
  { name: '2-man Pinehurst, one ball', size: [2, 2], how: 'Both tee off and each plays the other’s tee shot. Pick the better ball, then take turns until it is holed. One team score.' },
  { name: '2-man best ball', size: [2, 2], how: 'Each plays their own ball. Low gross and low net count on each hole.' },
  { name: 'Shamble', size: [2, 5], how: 'Everyone tees off, pick the best drive, then each plays their own ball in from there. Low gross and low net count on each hole.' },
  { name: '2-man scramble', size: [2, 2], how: 'Everyone hits, pick the best shot, everyone hits from there. One team score.' },
  { name: '3-man scramble', size: [3, 3], how: 'Everyone hits, pick the best shot, everyone hits from there. One team score.' },
  { name: '4-man scramble', size: [4, 4], how: 'Everyone hits, pick the best shot, everyone hits from there. One team score.' },
  { name: 'Alternate shot', size: [2, 2], how: 'One ball. Take turns hitting it until it is holed. One team score.' }
];
const lc = v => String(v || '').replace(/\s+/g, ' ').trim().toLowerCase();
export const sideFormat = name => SIDE_FORMATS.find(f => lc(f.name) === lc(name)) || null;
/** The listed format an event's own words mean ("Pinehurst", "2-person best ball", "4-person scramble"), or '' for an own-ball format. The club's
 *  Pinehurst is the modified one (the Jan 9 event), so plain "Pinehurst" starts there; the one-ball kind is next to it in the list. */
export function listedFormat(words) {
  const f = lc(words); if (!f) return '';
  if (/modified\s*(pinehurst|chapman)/.test(f)) return SIDE_FORMATS[0].name;
  if (/chapman|one ball/.test(f)) return SIDE_FORMATS[1].name;
  if (/pinehurst/.test(f)) return SIDE_FORMATS[0].name;
  if (/shamble/.test(f)) return 'Shamble';
  if (/best\s*-?\s*ball|four\s*-?\s*ball|better\s*ball|low\s*ball/.test(f)) return '2-man best ball';
  if (/alternate|foursome/.test(f)) return 'Alternate shot';
  if (/scramble|captain/.test(f)) { const n = (f.match(/(\d)\s*-?\s*(?:man|person|player|lady|woman)/) || [])[1]; return n === '2' || n === '3' ? n + '-man scramble' : '4-man scramble'; }
  return '';
}
/** Each player his own ball ('own': every score is keyed) or the side plays one ball ('one': one score is keyed for it). */
export const sideKind = format => teamBallKind(format);

/** What is saved for this player on this day: { id, format }, or null when nobody has said yet. */
export function sideOf(row, day) { const s = row && row.playSides && row.playSides['d' + (Number(day) || 1)]; return s && s.id ? { id: String(s.id), format: String(s.format || '') } : null; }
/** The players who share this player's card on this day: null = on his own card. */
export function sharedSide(row, day) { const s = sideOf(row, day); return s && s.id !== OWN ? s : null; }

/**
 * Checks what the screen sent. sides: [{ format, keys: [player key] }]; valid: every player's { key, name }. Players on no side play their own ball.
 * Gives Map(key -> { id, format }) for every player, or throws in plain words.
 */
export function cleanSides(sides, valid) {
  const names = new Map((valid || []).map(p => [String(p.key), p.name])), out = new Map(), list = Array.isArray(sides) ? sides.slice(0, 40) : [];
  let n = 0;
  for (const s of list) {
    const keys = [...new Set((Array.isArray(s && s.keys) ? s.keys : []).map(String))].filter(k => names.has(k));
    if (!keys.length) continue;
    const f = sideFormat(s.format); if (!f) throw new Say('Pick a format for ' + keys.map(k => names.get(k)).join(' and ') + '.');
    const [lo, hi] = f.size;
    if (keys.length < lo || keys.length > hi) throw new Say(f.name + ' takes ' + (lo === hi ? lo : lo + ' to ' + hi) + ' players on a side. ' + (keys.length < lo ? 'Pick ' + (lo - keys.length) + ' more to play with ' + keys.map(k => names.get(k)).join(' and ') + '.' : 'Take ' + (keys.length - hi) + ' off.'));
    const id = 's' + (++n);
    for (const k of keys) { if (out.has(k)) throw new Say(names.get(k) + ' is on two sides. Pick one.'); out.set(k, { id, format: f.name }); }
  }
  for (const k of names.keys()) if (!out.has(k)) out.set(k, { id: OWN, format: OWN_BALL });
  return out;
}
/** Does the side's format put the other player's tee shot in this player's hands? Then his own score is not a score of his own ball. */
export const swapsTeeShots = format => /pinehurst|chapman/i.test(String(format || ''));
/** Is a hole score on this side the player's own ball from tee to cup? (stroke play and best ball: yes) */
export const ownBallScore = format => !format || lc(format) === lc(OWN_BALL) || /best\s*ball/i.test(format);
