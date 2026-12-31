// How-to videos (Kevin, Dec 15 2026: "I want to create a how to video section on the main mga page and the admin mga page.
// the MGA players site should have their videos and the MGA Admin should have the admin videos. create the icon in the
// header next to MGA Home"). Pure list and helpers, shared by the backend (mga.web.js, board.web.js) and the repo's media
// sync (scripts/media-sync.mjs), so the list lives in one place.
//
// The video files are not in this branch: they are on branch `howto-media` (media/members/<key>.mp4, media/board/<key>.mp4).
// The "Media sync" workflow puts each one in the site's Media Manager as <key>-<first 8 of its sha256>.mp4 in the folder
// for its side, so a re-cut video gets a new name and the newest one wins. Member videos are public files; board videos
// are private files, opened only through a short-lived link the backend makes for a board member.

export const HOWTO_FOLDERS = { members: 'How-to videos - members', board: 'How-to videos - board', trips: 'How-to videos - trips' };

/** Member (player) videos: shown on the Sterling MGA home to every signed-in member. */
export const MEMBER_VIDEOS = [
  { key: 'm-log-in', title: 'How to log in', about: 'Your last name and GHIN number on the Sterling MGA page, or an email code if you have no GHIN number.', secs: 78 },
  { key: 'm-sign-up', title: 'Sign up for an event', about: 'Sign Up, your partner and the waitlist. Skins and the Hole-in-One Club are in the main dining room.', secs: 70 },
  { key: 'm-home', title: 'Your MGA Home', about: 'News, upcoming events, My Handicap, My MGA Tournament Scores, My 2027 Season and the Hole in One Club.', secs: 106 },
  { key: 'm-results', title: 'Results and standings', about: 'Event results, Player of the Year and the money list.', secs: 40 },
  { key: 'm-event-day', title: 'Event day', about: 'Your tee time and your group.', secs: 21 },
  { key: 'm-directory', title: 'Directory and My Account', about: 'Find a member, and keep your phone, email, spouse and birthday up to date.', secs: 54 },
  { key: 'm-join', title: 'How someone joins the MGA', about: 'The request form, who approves it, and logging in the first time.', secs: 72 },
  // Not on the members' list: it plays on the club membership director's approval page (Kevin, Dec 28 2026).
  { key: 'm-confirm-member', title: 'Confirm a new MGA member', about: 'For the club’s membership office.', secs: 64, unlisted: true }
];
/** Videos anyone can play with no log-in: people asking to join, and the membership director, have none (Kevin, Dec 28 2026). */
export const JOIN_VIDEOS = ['m-join', 'm-confirm-member'];

/** Board (admin) videos: shown on MGA Admin (/board) to board members only. Numbers follow the board's list of 20. */
export const BOARD_PARTS = [
  { part: 'Set up a tournament', videos: [
    { key: 'b01-getting-around', n: 1, title: 'Getting around the MGA Board', about: 'Today, the menu, the event picker and Back.', secs: 90 },
    { key: 'b02-new-tournament-basics', n: 2, title: 'Start a new tournament: the Basics', about: 'New event, name, date, course, start and entry fee.', secs: 109 },
    { key: 'b03-sign-up-and-field', n: 3, title: 'Sign-up & field', about: 'Team size, field size, the wait list, dates and opening sign-up.', secs: 83 },
    { key: 'b04-format-and-prizes', n: 4, title: 'Format & prizes', about: 'Format, flights, prizes and Player of the Year points.', secs: 93 },
    { key: 'b05-handicaps-for-the-event', n: 5, title: 'Handicaps for the event', about: 'Allowance, team handicap, partner limit and cutoff.', secs: 90 },
    { key: 'b06-tees', n: 6, title: 'Tees', about: 'The tee rule, forward tees by age, and who picks.', secs: 64 },
    { key: 'b07-rules-and-tournament-sheet', n: 7, title: 'Rules, event day and the tournament sheet', about: 'Local rules, event day details and the preview.', secs: 82 },
    { key: 'b08-skins-ctp-horse-race', n: 8, title: 'Skins, closest to the hole and horse race', about: 'Skins game, buy-in, side games and horse race.', secs: 72 },
    { key: 'b09-messages-to-players', n: 9, title: 'Messages to players', about: 'Suggested messages, approving them and the test.', secs: 68 }
  ] },
  { part: 'The week before', videos: [
    { key: 'b10-the-field', n: 10, title: 'The Field: members and guests', about: 'Signing players up, guests, lists and tees.', secs: 59 },
    { key: 'b11-reminders-and-stats', n: 11, title: 'Sign-up reminders and stats', about: 'Who has signed up, reminders and past years.', secs: 70 },
    { key: 'b12-flights-and-pairings', n: 12, title: 'Flights & pairings', about: 'Sign-up count, suggested flights, holes and tee times, Refresh.', secs: 78 },
    { key: 'b13-scorecards-qr', n: 13, title: 'Scorecards with QR codes', about: 'Card layout, card size and the cards players scan.', secs: 60 },
    { key: 'b14-handicap-chairman', n: 14, title: 'Handicaps: the Handicap Chairman', about: 'Loading handicaps, cutoffs, locks, tees and sending each player his handicap.', secs: 143 }
  ] },
  { part: 'Tournament day', videos: [
    { key: 'b15-morning-check-in', n: 15, title: 'Morning check-in', about: 'The phone Skins & HIO sign-up, the check-in sheet and Hole-in-One money.', secs: 78 },
    { key: 'b16-scores-wd-no-show', n: 16, title: 'Entering scores, WD and No Show', about: 'Typing cards in, WD, No Show and closest to the hole.', secs: 57 },
    { key: 'b17-results', n: 17, title: 'Preview, publish and send results', about: 'Preview, the Balanced check, publish and send.', secs: 77 },
    { key: 'b18-skins-check', n: 18, title: 'Skins check and skin results', about: 'Checking the skins and sending the results.', secs: 59 }
  ] },
  { part: 'Board jobs', videos: [
    { key: 'b19-treasurer', n: 19, title: 'Treasurer: money, budget and the monthly report', about: 'Finance, budgets, the skins and Hole-in-One ledger.', secs: 200 },
    { key: 'b20-food-and-beverage', n: 20, title: 'Food & beverage orders', about: 'Ordering from the club menu for an event.', secs: 83 }
  ] },
  { part: 'Keeping score', videos: [
    { key: 'b21-how-to-keep-score', n: 21, title: 'How to keep score', about: 'Hole by hole on a phone, typing in the paper card, or a photo of the card.', secs: 143 }
  ] },
  { part: 'New members', videos: [
    { key: 'b22-new-members', n: 22, title: 'Approve a new MGA member', about: 'The two emails, Approve or Decline, and Membership requests on MGA Admin.', secs: 81 }
  ] }
];

/** Running a golf trip (Kevin, Dec 31 2026: "create his videos, how to log in, how to create the event ... all the features"). Public files:
 *  the organizer opens them from his welcome email, before he has a log-in. The page is backend/tripVideosPage.js. */
export const TRIP_PARTS = [
  { part: 'Start here', videos: [
    { key: 't01-log-in', title: 'Log in for the first time', about: 'Sign up once, then log in the same way every time.', secs: 48 },
    { key: 't02-find-your-way', title: 'Find your way around', about: 'The buttons that run your trip, and what your players see.', secs: 36 }
  ] },
  { part: 'Set up the trip', videos: [
    { key: 't03-new-trip', title: 'Set up a new trip', about: 'The name, the dates, and guys trip or couples trip.', secs: 24 },
    { key: 't04-hotel-golf-cost', title: 'Hotel, golf days and cost', about: 'Where you stay, where you play, and what it costs.', secs: 42 },
    { key: 't05-add-your-guys', title: 'Add your guys', about: 'One at a time, a whole list, or last year’s guys.', secs: 37 },
    { key: 't06-rooms', title: 'Rooms and roommates', about: 'Who is in which room.', secs: 27 }
  ] },
  { part: 'Money', videos: [
    { key: 't07-take-zelle', title: 'Take Zelle payments', about: 'Your guys pay you, you get an email, and it shows paid.', secs: 49 },
    { key: 't08-paid-in-full', title: 'Mark someone paid in full', about: 'For cash, a check, or part of the money.', secs: 28 }
  ] },
  { part: 'Golf', videos: [
    { key: 't09-golf-groups', title: 'Make the golf groups', about: 'The site makes them, you change what you want.', secs: 31 },
    { key: 't10-handicaps', title: 'Put in the handicaps', about: 'So everybody gets his strokes.', secs: 24 },
    { key: 't11-score-a-round', title: 'Score a round', about: 'Hole by hole on your phone.', secs: 36 },
    { key: 't12-print-scorecards', title: 'Print the scorecards', about: 'With names, pars and strokes.', secs: 25 },
    { key: 't13-hole-map', title: 'Use the hole map', about: 'Every hole from the air, with yards to the green.', secs: 28 },
    { key: 't14-contests', title: 'Set up contests', about: 'Closest to the pin, long drive and more.', secs: 29 }
  ] },
  { part: 'Stay in touch', videos: [
    { key: 't15-message-your-guys', title: 'Message your guys', about: 'Trip details, rooms and balance reminders.', secs: 32 },
    { key: 't16-tell-kevin', title: 'Ask for a change', about: 'Say it or type it. It goes straight to Kevin.', secs: 26 },
    { key: 't17-next-year', title: 'Copy the trip for next year', about: 'So you don’t start over.', secs: 21 }
  ] }
];
export const TRIP_VIDEOS = TRIP_PARTS.reduce((a, p) => a.concat(p.videos), []).map((v, i) => Object.assign({ n: i + 1 }, v));

export const BOARD_VIDEOS = BOARD_PARTS.reduce((a, p) => a.concat(p.videos), []);

/** The list for one side ('members' or 'board'), or [] for anything else. */
export function videosFor(side) { return side === 'board' ? BOARD_VIDEOS : side === 'members' ? MEMBER_VIDEOS : side === 'trips' ? TRIP_VIDEOS : []; }

/** A file name the media sync gives a video: <key>-<8 hex>.mp4. */
export function mediaName(key, sha) { return `${key}-${String(sha || '').slice(0, 8).toLowerCase()}.mp4`; }

/** The key a media file belongs to, or '' (names the sync did not make are ignored). */
export function keyOfName(name) { const m = /^([a-z0-9-]+)-([0-9a-f]{8})\.mp4$/.exec(String(name || '')); return m ? m[1] : ''; }

/** Newest media file per known key: { key: file }. `files` are Media Manager files with a name and a created date. */
export function pickFiles(files, side) {
  const known = new Set(videosFor(side).map(v => v.key)), out = {};
  for (const f of files || []) {
    const name = f.originalFileName || f.displayName || f.name || '';
    const k = keyOfName(name); if (!k || !known.has(k)) continue;
    const t = new Date(f._createdDate || f.createdDate || 0).getTime() || 0;
    if (!out[k] || t > out[k].t) out[k] = { t, file: f };
  }
  const res = {}; for (const k of Object.keys(out)) res[k] = out[k].file; return res;
}

const mins = s => { s = Math.round(Number(s) || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/** What the screen draws: { parts: [{ part, videos: [{ key, n, title, about, length, ready }] }], ready, total }. */
export function screenList(side, have) {
  const has = k => !!(have && have[k]);
  const out = v => ({ key: v.key, n: v.n || 0, title: v.title, about: v.about, length: mins(v.secs), ready: has(v.key) });
  const parts = side === 'board' ? BOARD_PARTS.map(p => ({ part: p.part, videos: p.videos.map(out) }))
    : side === 'trips' ? TRIP_PARTS.map(p => ({ part: p.part, videos: p.videos.map(v => out(TRIP_VIDEOS.find(x => x.key === v.key))) }))
    : side === 'members' ? [{ part: '', videos: MEMBER_VIDEOS.filter(v => !v.unlisted).map((v, i) => Object.assign(out(v), { n: i + 1 })) }] : [];
  const all = parts.reduce((a, p) => a.concat(p.videos), []);
  return { parts, total: all.length, ready: all.filter(v => v.ready).length };
}
