// Which log-in a person came in by (Kevin, Dec 30 2026: "MGA members that sign in with the MGA login should only see MGA stuff.").
// The MGA log-in (last name + GHIN number, /members) opens the MGA and nothing else: no My Event Center, no other group. The
// log-in on My Event Center (email) opens a person's own events, groups and trips, with a button to the MGA when he is a member.
// Kept in this browser only and it only decides what is SHOWN; who may open a group is checked on the server (backend/groupAccess.js).
import { local } from 'wix-storage-frontend';
import { authentication } from 'wix-members-frontend';
const KEY = 'bbsDoor';
export const MGA_HOME = '/members?club=sterling-mga';
export function cameByMga() { try { local.setItem(KEY, JSON.stringify({ d: 'mga', t: Date.now() })); } catch (e) { } }
export function leftMga() { try { local.removeItem(KEY); } catch (e) { } }
function read() { try { return JSON.parse(local.getItem(KEY) || 'null'); } catch (e) { return null; } }
export function mgaDoor() { try { const v = read(); return authentication.loggedIn() && !!v && v.d === 'mga'; } catch (e) { return false; } }
/** A log-in happened on some page: unless it is the MGA log-in just now (it marks itself first), the mark goes. */
export function otherLogin() { const v = read(); if (v && Date.now() - Number(v.t || 0) > 60000) leftMga(); }
/** Links that are for one group or one games page still open: he was sent them. Everything else on My Event Center goes to MGA Home. */
export function directLink(query) { const q = query || {}; let v = String(q.view || ''); try { v = decodeURIComponent(v); } catch (e) { } return !!q.games || /^g~[a-z0-9-]+/.test(v); }
