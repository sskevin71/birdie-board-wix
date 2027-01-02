// The "are you in?" text for a golfer's own games page (Kevin, Jan 1 2027), sent from his business number through Quo (his phone service).
// OFF until the secret QUO_SMS is on the site: {"key":"…","from":"+1…","groups":["<group id>"]}. Only the groups named there can text, because every text
// comes from his number and is paid from his Quo credit. This switch is its own: MGA texting (MGA_SMS, backend/messageCenter.js) is not touched by it.
// Quo's API (quo.com/docs, the page as of Oct 26 2026): POST /v1/messages { from, to: [number], content }, the key in Authorization, 202 when it is queued.
import { getSecret } from 'wix-secrets-backend';

async function setup(orgId) {
  let c = null; try { c = JSON.parse(await getSecret('QUO_SMS')); } catch (e) { return null; }
  return c && c.key && /^(\+1\d{10}|PN\w+)$/.test(String(c.from || '')) && Array.isArray(c.groups) && c.groups.includes(orgId) ? c : null;
}
export async function textingOn(orgId) { return !!(await setup(orgId)); }

const WHY = { 400: 'the phone company has not approved this number for texting', 401: 'the texting key was not accepted', 402: 'the Quo account needs payment', 403: 'today’s texting limit is used up', 429: 'too many texts at once' };
/** { ok } or { ok: false, reason } in plain words. Never throws, never tries twice: a second try could text the golfer twice. */
export async function sendGameText(orgId, phone, body) {
  const c = await setup(orgId), digits = String(phone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (!c) return { ok: false, reason: 'texting is not switched on' };
  if (digits.length !== 10) return { ok: false, reason: 'the cell number is not a US number' };
  try {
    const r = await globalThis.fetch('https://api.quo.com/v1/messages', { method: 'POST', headers: { Authorization: String(c.key), 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: c.from, to: ['+1' + digits], content: String(body).slice(0, 600) }) });
    return r.ok ? { ok: true } : { ok: false, reason: WHY[r.status] || 'the phone service answered ' + r.status };
  } catch (e) { return { ok: false, reason: 'the phone service did not answer' }; }
}
