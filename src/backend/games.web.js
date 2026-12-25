// A golfer's own games page (block bbs-games in public/eventCenterApp.js; Kevin, Dec 25 2026). The invited friends need no log-in: the
// private link's key says which page it is. Who may do what is checked in backend/games.js on every call.
import { Permissions, webMethod } from 'wix-web-module';
import { gamesRead, gamesSetAnswer, gamesSetVote, gamesHostDo } from 'backend/games';
import { Say } from 'backend/gamesCore';

// On the live site a thrown error reaches the page as "Unable to handle the request", so a refusal goes back as { say: 'plain words' } (Dashboard.wnss9.js turns it into the message).
const plain = p => p.catch(e => { if (e instanceof Say) return { say: e.message }; throw e; });

export const gamesPage = webMethod(Permissions.Anyone, async (q) => plain(gamesRead(q)));
export const gamesAnswer = webMethod(Permissions.Anyone, async (q, eventId, pid, answer) => plain(gamesSetAnswer(q, eventId, pid, answer)));
export const gamesHost = webMethod(Permissions.SiteMember, async (q, action, f) => plain(gamesHostDo(q, action, f)));
export const gamesVote = webMethod(Permissions.Anyone, async (q, eventId, pid, opt) => plain(gamesSetVote(q, eventId, pid, String(opt || ''))));
