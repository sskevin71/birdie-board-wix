// Words on the board and members' screens that name an event's money now read the event's own set-up (Kevin, Dec 31 2026): skins are a price a
// day (they said "a game"), horse race results show the prize for each finish, and Prices shows the Hole-in-One fee that is really charged.
// Safe to run again.   usage: node tests/local/setup-words-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DO = {
  mgaBoardApp: [
    ["${st.buyIn ? `$${st.buyIn} a game` : 'no buy-in set'}", "${st.perDay ? `$${st.perDay} a player a day${st.priceFrom === 'club' ? ' (club price)' : ''}${st.skins === 'both' && st.grossPct != null ? `, ${st.grossPct}% gross and ${100 - st.grossPct}% net` : ''}` : 'no price set'}"],
    ["` : ''}</div>${d.si ? '' : '<div class=\"msg err\">Net skins need", "` : ''}</div>${(d.otherPrice || []).length ? `<div class=\"muted\">Paid a different price before it changed, and win their share of what they paid: ${d.otherPrice.map(o => `${esc(o.name)} $${o.pays} a day`).join(', ')}</div>` : ''}${d.si ? '' : '<div class=\"msg err\">Net skins need"],
    ["<th class=\"n\">Score</th><th>Note</th></tr>\n    ${st.order.map(o => `<tr><td>${esc(o.placeText)}</td><td>${esc(o.name)}</td><td>${o.hole ? 'Hole ' + o.hole : ''}</td><td class=\"n\">${o.score ?? ''}</td>", "<th class=\"n\">Score</th>${st.order.some(o => o.prize) ? '<th class=\"n\">Prize</th>' : ''}<th>Note</th></tr>\n    ${st.order.map(o => `<tr><td>${esc(o.placeText)}</td><td>${esc(o.name)}</td><td>${o.hole ? 'Hole ' + o.hole : ''}</td><td class=\"n\">${o.score ?? ''}</td>${st.order.some(x => x.prize) ? `<td class=\"n\">${o.prize ? '$' + o.prize : ''}</td>` : ''}"],
    ["Hole-in-One Club '+money(s.h1Fee)+' a tournament'", "Hole-in-One Club '+money(d.h1Year&&d.h1Year.fee!=null?d.h1Year.fee:s.h1Fee)+' a tournament'"],
    ["value=\"'+(s.h1Fee)+'\"></label>'", "value=\"'+(d.h1Year&&d.h1Year.fee!=null?d.h1Year.fee:s.h1Fee)+'\"></label>'"],
  ],
  membersApp: [
    ["${e.skins.buyIn ? ` · $${e.skins.buyIn}${e.skins.game === 'both' ? ' each game' : ''}` : ''}", "${e.skins.buyIn ? ` · $${e.skins.buyIn}${e.skins.days > 1 ? ` a day, $${e.skins.buyIn * e.skins.days} for ${e.skins.days} days` : ''}` : ''}"],
    ["${ev.skins.buyIn ? ` ($${ev.skins.buyIn}${ev.skins.game === 'both' ? ' gross + $' + ev.skins.buyIn + ' net' : ''})` : ''}", "${ev.skins.buyIn ? ` ($${ev.skins.buyIn}${ev.skins.days > 1 ? ` a day, $${ev.skins.buyIn * ev.skins.days} for ${ev.skins.days} days` : ''})` : ''}"],
    ["(ev.skins.buyIn?' ($'+ev.skins.buyIn+')':'')", "(ev.skins.buyIn?' ($'+ev.skins.buyIn+(ev.skins.days>1?' a day, $'+(ev.skins.buyIn*ev.skins.days)+' for '+ev.skins.days+' days':'')+')':'')"],
    ["<th>Out on</th></tr>${r.horseRace.order.map(o => `<tr><td>${esc(o.placeText)}</td><td>${esc(o.name)}</td><td>${o.hole ? 'Hole ' + o.hole : ''}${o.score != null ? ` (${o.score})` : ''}</td></tr>`", "<th>Out on</th>${r.horseRace.order.some(o => o.prize) ? '<th>Prize</th>' : ''}</tr>${r.horseRace.order.map(o => `<tr><td>${esc(o.placeText)}</td><td>${esc(o.name)}</td><td>${o.hole ? 'Hole ' + o.hole : ''}${o.score != null ? ` (${o.score})` : ''}</td>${r.horseRace.order.some(x => x.prize) ? `<td>${o.prize ? '$' + o.prize : ''}</td>` : ''}</tr>`"],
  ],
};
let bad = 0;
for (const app of Object.keys(DO)) {
  const f = path.join(root, 'src/public', app + '.js'), m = fs.readFileSync(f, 'utf8').match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); let h = JSON.parse(m[2]); const was = h; let miss = [];
  DO[app].forEach(([a, b], i) => { if (h.includes(b)) return; if (h.split(a).length !== 2) { miss.push(i + 1 + ' (' + (h.split(a).length - 1) + ')'); return; } h = h.replace(a, () => b); });
  if (miss.length) bad++; else if (h !== was) fs.writeFileSync(f, m[1] + JSON.stringify(h) + m[3]);
  console.log(app + ': ' + (miss.length ? 'NOT PATCHED, line ' + miss.join(', ') : h === was ? 'already done' : 'patched'));
}
process.exit(bad ? 1 : 0);
