/* global globalThis */
// Birdie Board Solutions — GHIN connector.
// Off until GHIN access is granted. Turn it on by adding a secret named GHIN_CONFIG in the Wix Secrets Manager:
//   {"mode":"api","baseUrl":"<GHIN API base URL from the USGA/association>","user":"…","password":"…"}
// (or {"mode":"api","baseUrl":"…","token":"…"} if GHIN issues an API key instead of a login).
// Every pull goes through fetchGolfer(), so whatever the licensed GHIN API looks like, only this file changes.
import { getSecret } from 'wix-secrets-backend';

let cfg = null, session = null;

async function config() {
  if (cfg) return cfg;
  try { cfg = JSON.parse(await getSecret('GHIN_CONFIG')); } catch (e) { cfg = { mode: 'off' }; }
  return cfg;
}

/** Is a GHIN connection configured? */
export async function ghinStatus() {
  const c = await config();
  return { configured: c.mode === 'api' && !!c.baseUrl, mode: c.mode || 'off' };
}

async function token(c) {
  if (c.token) return c.token;
  if (session && session.expires > Date.now()) return session.token;
  const res = await globalThis.fetch(`${c.baseUrl}/golfer_login.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user: { email_or_ghin: c.user, password: c.password, remember_me: true }, token: 'birdie-board' }),
  });
  if (!res.ok) throw new Error(`GHIN login failed (${res.status})`);
  const j = await res.json();
  session = { token: (j.golfer_user && j.golfer_user.golfer_user_token) || j.token, expires: Date.now() + 6 * 3600e3 };
  return session.token;
}

async function get(c, path) {
  const res = await globalThis.fetch(`${c.baseUrl}${path}`, { headers: { Authorization: `Bearer ${await token(c)}`, Accept: 'application/json' } });
  if (res.status === 401) { session = null; throw new Error('GHIN sign-in expired'); }
  if (res.status === 429) throw new Error('GHIN rate limit — will retry on the next run');
  if (!res.ok) throw new Error(`GHIN ${res.status} on ${path.split('?')[0]}`);
  return res.json();
}

const num = v => (v === null || v === undefined || v === '' || isNaN(Number(String(v).replace('+', '-')))) ? null : Number(String(v).replace(/^\+/, '-'));

/**
 * One golfer's current Index and recent posted scores.
 * @returns {{ghin, name, index, lowIndex, revisedAt, scores:{id, playedAt, postedAt, course, tee, adjustedGross, differential, type, holes, rating, slope}[]}}
 */
export async function fetchGolfer(ghin) {
  const c = await config();
  if (c.mode !== 'api' || !c.baseUrl) throw new Error('GHIN is not connected yet');
  const g = await get(c, `/golfers/search.json?per_page=1&page=1&golfer_id=${encodeURIComponent(ghin)}`);
  const gl = (g.golfers || [])[0];
  if (!gl) throw new Error(`GHIN ${ghin} not found`);
  const s = await get(c, `/scores.json?golfer_id=${encodeURIComponent(ghin)}&offset=0&limit=25&statuses=Validated`);
  return {
    ghin: String(ghin),
    name: [gl.first_name, gl.last_name].filter(Boolean).join(' '),
    index: num(gl.handicap_index ?? gl.hi_value),
    lowIndex: num(gl.low_hi ?? gl.low_hi_display),
    revisedAt: gl.rev_date || gl.revision_date || null,
    scores: (s.scores || []).map(x => ({
      id: String(x.id), playedAt: x.played_at, postedAt: x.posted_at || x.created_at || null,
      course: x.course_name || x.facility_name || '', tee: x.tee_name || '',
      adjustedGross: num(x.adjusted_gross_score), differential: num(x.differential),
      type: x.score_type_display_full || x.score_type || '', holes: x.number_of_holes || 18,
      rating: num(x.course_rating), slope: num(x.slope_rating),
    })),
  };
}
