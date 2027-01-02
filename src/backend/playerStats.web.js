// KS-003 (Kevin's plan for Katie Schaefer's player page, Dec 8 2026; docs/katie-player-queue.md): My Stats.
// The signed-in player's own stats rounds ("Play a round now" on /scorecards, PlayerRounds rows she started, her own line in each)
// rolled up by backend/statsRollup.js. Her stats are hers only: this reads nothing but the caller's own rows and changes nothing.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { rollUp, trends } from 'backend/statsRollup';
import { sharedSide, ownBallScore, sideKind } from 'backend/playSides';

const SA = { suppressAuth: true };
const ALL = async (q) => { let r = await q.limit(1000).find(SA); let items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };
const low = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();

async function me() {
  const wm = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
  if (!wm) throw new Error('Please sign in to Birdie Board Solutions.');
  const cd = wm.contactDetails || {};
  const names = new Set([low((cd.firstName || '') + ' ' + (cd.lastName || ''))]);
  const rows = (await wixData.query('Members').eq('wixMemberId', wm._id).limit(20).find(SA).catch(() => ({ items: [] }))).items;
  rows.forEach(r => names.add(low((r.firstName || '') + ' ' + (r.lastName || ''))));
  names.delete('');
  return { id: wm._id, names };
}

async function pars(courseId, cache) {
  const id = String(courseId || '');
  if (!id) return null;
  if (!cache.has(id)) {
    const c = await (id.startsWith('courses:') ? wixData.get('Courses', id.slice(8), SA) : wixData.get('BBCourses', id, SA)).catch(() => null);
    const p = c && Array.isArray(c.holePars) && c.holePars.length === 18 && c.holePars.every(x => Number(x) > 0) ? c.holePars.map(Number) : null;
    cache.set(id, p);
  }
  return cache.get(id);
}

/** My Stats: { rounds, summary, trends }. Only rounds the caller started, and only the caller's own line in each. */
export const playerStatsMine = webMethod(Permissions.SiteMember, async () => {
  const who = await me();
  const rows = await ALL(wixData.query('PlayerRounds').eq('ownerId', who.id)).catch(() => []);
  const byRound = new Map();
  for (const r of rows) { if (!byRound.has(r.roundId)) byRound.set(r.roundId, []); byRound.get(r.roundId).push(r); }
  const cache = new Map();
  const rounds = [];
  for (const [rid, list] of byRound) {
    const mine = list.find(r => who.names.has(low(r.name))) || (list.length === 1 ? list[0] : null);
    if (!mine) continue;
    const side = sharedSide(mine, 1); if (side && sideKind(side.format) === 'one') continue; // one ball for the side: nothing in it is only hers
    rounds.push({ id: rid, date: mine.date || mine._createdDate || null, title: mine.title || mine.courseName || 'Round', ...(side && !ownBallScore(side.format) ? { teeOnly: true } : {}), course: mine.courseName || mine.title || '',
      pars: await pars(mine.courseId, cache), holes: Array.isArray(mine.holeScores) ? mine.holeScores : [], stats: Array.isArray(mine.holeStats) ? mine.holeStats : [] });
  }
  return { summary: rollUp(rounds), trends: trends(rounds) };
});
