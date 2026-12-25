// A golfer's own games page (block bbs-games in public/eventCenterApp.js; Kevin, Dec 25 2026). The invited friends need no log-in: the
// private link's key says which page it is. Who may do what is checked in backend/games.js on every call.
import { Permissions, webMethod } from 'wix-web-module';
import { gamesRead, gamesSetAnswer, gamesHostDo } from 'backend/games';

export const gamesPage = webMethod(Permissions.Anyone, async (q) => gamesRead(q));
export const gamesAnswer = webMethod(Permissions.Anyone, async (q, eventId, pid, answer) => gamesSetAnswer(q, eventId, pid, answer));
export const gamesHost = webMethod(Permissions.SiteMember, async (q, action, f) => gamesHostDo(q, action, f));
