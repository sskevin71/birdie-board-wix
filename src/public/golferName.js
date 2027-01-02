// A golfer's name the way it is written (Kevin, Jan 1 2027: "I typed in Pete Erickson, and the Erickson was lowercase, so it should be like a name format").
// Only words typed all in lowercase change, so a capital someone typed stays: McDonald, D-Dub, JR and TJ are left as they are. A whole name in
// capitals (caps lock on) is put right too. Used by the screens (tests/local/golfer-build.mjs copies this file into block bbs-golfer) and by the
// server (backend/games.js, tripDesk.js, board.web.js). Pure: no imports.
const SMALL = { de: 1, del: 1, von: 1, y: 1 }, AFTER_DE = { la: 1, las: 1, los: 1 }, AFTER_VAN = { der: 1, den: 1, de: 1, ter: 1 };
const KNOWN = { macdonald: 'MacDonald', macarthur: 'MacArthur', macgregor: 'MacGregor', macintyre: 'MacIntyre', macpherson: 'MacPherson', macleod: 'MacLeod', macmillan: 'MacMillan', macneil: 'MacNeil', macdougall: 'MacDougall', leblanc: 'LeBlanc', lejeune: 'LeJeune' };
const LETTER = /\p{L}/u, LOWER = /\p{Ll}/u, UPPER = /\p{Lu}/u;
const up1 = w => { const i = w.search(LETTER); return i < 0 ? w : w.slice(0, i) + w[i].toLocaleUpperCase('en-US') + w.slice(i + 1); };
function part(w) { // one piece of a name, all lowercase
  const core = w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (KNOWN[core]) return w.replace(core, KNOWN[core]);
  if (/^(ii|iii|iv|vi|vii|viii)$/.test(core)) return w.toUpperCase();
  if (/^([a-z]\.)+[a-z]?\.?$/.test(w)) return w.toUpperCase(); // j.r.
  return up1(w).replace(/^([^\p{L}]*)([ODL])(['’])(\p{Ll})(?=\p{L})/u, (m, a, b, c, d) => a + b + c + d.toLocaleUpperCase('en-US')) // O'Brien, D'Angelo
    .replace(/^([^\p{L}]*)Mc(\p{Ll})(?=\p{L}{2})/u, (m, a, b) => a + 'Mc' + b.toLocaleUpperCase('en-US')); // McDonald
}
/** nameCase('pete erickson') = 'Pete Erickson'. o.open: he is still typing, so another word may follow. o.keep: lowercase words to leave alone. o.box: 'first' or 'last' for a box that holds only that part. */
export function nameCase(name, o) {
  const s = String(name == null ? '' : name), opt = o || {}, keep = opt.keep || {};
  let words = s.split(/(\s+)/);
  const real = words.filter(w => LETTER.test(w));
  const shout = !opt.open && real.length > 1 && !LOWER.test(s) && real.some(w => w.replace(/[^\p{L}]/gu, '').length > 3);
  if (shout) words = words.map(w => (/^[^AEIOUY]{2,3}$/.test(w.replace(/[^A-Z]/g, '')) && !/[AEIOUY]/.test(w)) || /^\W*(II|III|IV|AJ|EJ)\W*$/.test(w) || /^([A-Z]\.)+[A-Z]?\.?$/.test(w) ? w : w.toLocaleLowerCase('en-US'));
  const one = opt.box === 'first', two = real.length > 1 || one; let n = opt.box === 'last' ? 0 : -1, prev = ''; const end = n + real.length;
  return words.map(w => {
    if (!LETTER.test(w)) return w;
    n++;
    const low = w.toLowerCase(), before = prev, last = n === end && !opt.open, next = (real[n + 1 - (opt.box === 'last' ? 1 : 0)] || '').toLowerCase(); prev = low;
    if (UPPER.test(w) || keep[low]) return w;
    if (n > 0 && !last && (SMALL[low] || (AFTER_DE[low] && before === 'de') || (AFTER_VAN[low] && (before === 'van' || before === 'von')))) return w; // de la Cruz
    if (low === 'van' && n > 0 && AFTER_VAN[next]) return w; // van der Berg
    if (n === 0 && two && /^([b-df-hj-np-tv-xz]{2}|aj|ej|oj)$/.test(w)) return w.toUpperCase(); // tj, dj, aj
    return w.split('-').map(part).join('-');
  }).join('');
}
/** On the server: only a name with no capital at all is changed, so a name someone fixed by hand stays his way. */
export const nameFix = name => { const s = String(name == null ? '' : name).replace(/\s+/g, ' ').trim(); return UPPER.test(s) ? s : nameCase(s); };
/** 5550100100 or +1 555 010 0100 = 555-010-0100; anything else stays as it is. */
export const phoneText = v => { const s = String(v == null ? '' : v).trim(), d = s.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6) : s; };
