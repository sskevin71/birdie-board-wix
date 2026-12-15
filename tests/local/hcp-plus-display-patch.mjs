// Plus handicaps shown with a '+' (Kevin, Dec 15 2026: "when a player is looked up from the MGA side that is a plus HC, it
// shows as a minus next to the tee box colors"). A plus handicap is stored as a negative number (+2 is -2) and the math keeps
// using it that way; only the words on screen change: -2 is written "+2", like handicaps.js hcpText. Adds one global helper
// hcpT() to the members app, the /board app and the scorecards app, and wraps every place that printed a stored handicap,
// index, Course Handicap or team handicap raw. Typed input boxes keep the raw number (they are read back with Number()).
// Safe to run again (skips what is already done). usage: node tests/local/hcp-plus-display-patch.mjs   (then run the tests)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HELPER = "function hcpT(v){if(v===null||v===undefined||v==='')return '\\u2013';var s=String(v).trim();if(s.charAt(0)==='+')return s;var n=Number(s.replace(/\\u2212/g,'-'));return isFinite(n)&&n<0?'+'+Math.abs(n):s}";
const FILES = {
  'src/public/membersApp.js': [
    ["const esc = s => String(s == null ? '' : s).replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]));\n", null, 'helper'],
    ["<b>${t.ch == null ? '\\u2013' : t.ch}</b>", "<b>${t.ch == null ? '\\u2013' : hcpT(t.ch)}</b>"],
    ["${hc.index == null ? '–' : hc.index}", "${hc.index == null ? '–' : hcpT(hc.index)}"],
    ["${_mine && _mine.play != null ? _mine.play : '\\u2013'}", "${_mine && _mine.play != null ? hcpT(_mine.play) : '\\u2013'}"],
    ["' (MGA Tournament Handicap ' + hc.competition + ')'", "' (MGA Tournament Handicap ' + hcpT(hc.competition) + ')'"],
    ["Course hcp <b>${t.courseHandicap}</b>", "Course hcp <b>${hcpT(t.courseHandicap)}</b>"],
    ["MGA Competition Handicap <b>${t.playsTo}</b>", "MGA Competition Handicap <b>${hcpT(t.playsTo)}</b>"],
    ["${t.handicaps.map(h => h == null ? '–' : h).join(' / ')}", "${t.handicaps.map(h => h == null ? '–' : hcpT(h)).join(' / ')}"],
    ["HCP ${r.hcp == null ? '–' : r.hcp}", "HCP ${r.hcp == null ? '–' : hcpT(r.hcp)}"],
    ["<b>${(t.play ?? t.ch) == null ? '–' : (t.play ?? t.ch)}</b>", "<b>${(t.play ?? t.ch) == null ? '–' : hcpT(t.play ?? t.ch)}</b>"],
    ["GHIN Index ${m.ghinIndex == null ? '–' : m.ghinIndex} · MGA ${m.mgaHandicap == null ? '–' : m.mgaHandicap}", "GHIN Index ${m.ghinIndex == null ? '–' : hcpT(m.ghinIndex)} · MGA ${m.mgaHandicap == null ? '–' : hcpT(m.mgaHandicap)}"],
    ["'Hcp ' + esc(p.handicap)", "'Hcp ' + esc(hcpT(p.handicap))"],
    ["function hc(h){return (h===null||h===undefined||h==='')?'':'('+h+')'}", "function hc(h){return (h===null||h===undefined||h==='')?'':'('+hcpT(h)+')'}"],
    ["' \\u00B7 handicap '+e(m.handicap)", "' \\u00B7 handicap '+e(hcpT(m.handicap))"],
    ["b.textContent='Hcp '+r.hcp+' \\u270E'", "b.textContent='Hcp '+hcpT(r.hcp)+' \\u270E'", 2],
    ["b.textContent='Hcp '+cur+' \\u270E'", "b.textContent='Hcp '+hcpT(cur)+' \\u270E'"],
    ["\">Hcp '+(r.hcp==null?'\\u2013':r.hcp)+' \\u270E", "\">Hcp '+(r.hcp==null?'\\u2013':hcpT(r.hcp))+' \\u270E"],
    ["\">Hcp '+E(r.hcp==null?'\\u2013':r.hcp)+'</span>", "\">Hcp '+E(r.hcp==null?'\\u2013':hcpT(r.hcp))+'</span>"],
    ["('+E(r.hcp==null?'':r.hcp)+')</small>", "('+E(r.hcp==null?'':hcpT(r.hcp))+')</small>"],
    ["from your GHIN index '+X(r.index)+':", "from your GHIN index '+X(hcpT(r.index))+':"],
    ["(t.playingTo==null?'–':X(t.playingTo))", "(t.playingTo==null?'–':X(hcpT(t.playingTo)))"],
    ["'':'Hcp '+E(p.handicap);", "'':'Hcp '+E(hcpT(p.handicap));"],
    // Kevin, Dec 15 2026 (10:35 AM): on the MGA site each tee shows the MGA Competition Handicap (backend handicapList tees[].play)
    ["(${esc(m.onTee)} tees)</span>` : ''}</div>\n    <div class=\"chips\">${m.tees.map", "(${esc(m.onTee)} tees)</span>` : ''}</div>\n    <div class=\"muted\" style=\"font-size:16px;margin-top:4px\">MGA Competition Handicap from each tee:</div>\n    <div class=\"chips\">${m.tees.map"],
  ],
  'src/public/mgaBoardApp.js': [
    ["const esc = s => String(s == null ? '' : s).replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]));\n", null, 'helper'],
    ["<td class=\"n\">${r.index ?? '–'}</td>", "<td class=\"n\">${r.index == null ? '–' : hcpT(r.index)}</td>"],
    ["<td class=\"n\">${r.courseHandicapUsed ?? '–'}</td>", "<td class=\"n\">${r.courseHandicapUsed == null ? '–' : hcpT(r.courseHandicapUsed)}</td>"],
    ["<td class=\"n\">${x.handicap ?? '–'}</td>", "<td class=\"n\">${x.handicap == null ? '–' : hcpT(x.handicap)}</td>"],
    ["if (col.t === 'hcp') return `<b>${p.handicap ?? ''}</b>`;", "if (col.t === 'hcp') return `<b>${p.handicap == null ? '' : hcpT(p.handicap)}</b>`;"],
    [" · plays ${row.p.handicap}", " · plays ${hcpT(row.p.handicap)}"],
    ["' · hcp ' + r.handicap", "' · hcp ' + hcpT(r.handicap)"],
    ["<span class=\"muted\">hcp ${r.handicap}</span>", "<span class=\"muted\">hcp ${hcpT(r.handicap)}</span>"],
    ["(has(r.index)?'Index '+E(r.index):'no index')", "(has(r.index)?'Index '+E(hcpT(r.index)):'no index')"],
    ["(need ? '' : ' ' + E(u.teamHcp.value))", "(need ? '' : ' ' + E(hcpT(u.teamHcp.value)))"],
    ["(need ? '' : ' ' + E(r.teamHcp.value))", "(need ? '' : ' ' + E(hcpT(r.teamHcp.value)))"],
  ],
  'src/public/captureApp.js': [
    ["<script>\n(function(){\nvar $=function(i){return document.getElementById(i)};\n", "<script>\n" + HELPER + "\n(function(){\nvar $=function(i){return document.getElementById(i)};\n", 'start'],
    ["' <span class=\"muted\">· plays to '+E(r.hcp)+", "' <span class=\"muted\">· plays to '+E(hcpT(r.hcp))+"],
    ["+' plays to '+E(r.hcp)+'. This is handicap hole '", "+' plays to '+E(hcpT(r.hcp))+'. This is handicap hole '"],
    ["' · index '+E(x.index)", "' · index '+E(hcpT(x.index))"],
    ["'Plays to '+E(p.hcp)+' from the '", "'Plays to '+E(hcpT(p.hcp))+' from the '", 2],
    ["'No tee box picked yet. Plays to '+E(p.hcp)+' as typed.'", "'No tee box picked yet. Plays to '+E(hcpT(p.hcp))+' as typed.'"],
  ],
  'src/public/eventCenterApp.js': [
    // Birdie Board Solutions side (My Event Center): the normal Course Handicap per tee, written with a + for plus handicaps
    ["<script>\nvar esc=function(s){", "<script>\n" + HELPER + "\nvar esc=function(s){", 'start'],
    ["' · you play to '+E(t.playingTo)", "' · you play to '+E(hcpT(t.playingTo))"],
    ["GHIN Handicap Index <b>'+E(pt.index)+'</b>", "GHIN Handicap Index <b>'+E(hcpT(pt.index))+'</b>"],
    ["you play to <b style=\"font-size:20px\">'+E(sel.playingTo)+'</b>", "you play to <b style=\"font-size:20px\">'+E(hcpT(sel.playingTo))+'</b>"],
    ["(t.playingTo==null?'—':E(t.playingTo))", "(t.playingTo==null?'—':E(hcpT(t.playingTo)))"],
    ["(p.index==null?'—':E(p.index))", "(p.index==null?'—':E(hcpT(p.index)))"],
    ["(n==null?'—':E(n))", "(n==null?'—':E(hcpT(n)))"],
    ["' <small>('+E(f.hcp)+')</small>'", "' <small>('+E(hcpT(f.hcp))+')</small>'"],
    ["'Plays to '+g.hcp}", "'Plays to '+hcpT(g.hcp)}"],
    ["'hcp ')+p.hcp)", "'hcp ')+hcpT(p.hcp))"],
  ],
};
// Block source files that hold the same code (so a later block-apply does not put the raw numbers back).
const BLOCK_FILES = {
  'tests/local/thm-block.html': [["(need ? '' : ' ' + E(u.teamHcp.value))", "(need ? '' : ' ' + E(hcpT(u.teamHcp.value)))"], ["(need ? '' : ' ' + E(r.teamHcp.value))", "(need ? '' : ' ' + E(hcpT(r.teamHcp.value)))"]],
  'tests/local/club-block.html': [["(has(r.index)?'Index '+E(r.index):'no index')", "(has(r.index)?'Index '+E(hcpT(r.index)):'no index')"]],
  'tests/local/rimp-block.html': [["'hcp ')+p.hcp)", "'hcp ')+hcpT(p.hcp))"]],
};
let bad = 0;
const count = (h, s) => h.split(s).length - 1;
for (const [file, reps] of Object.entries(FILES)) {
  const p = path.join(root, file), src = fs.readFileSync(p, 'utf8');
  const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape ' + file);
  let h = JSON.parse(m[2]), done = 0, already = 0;
  for (const [from, to0, n0] of reps) {
    const kind = typeof n0 === 'string' ? n0 : null, n = typeof n0 === 'number' ? n0 : 1;
    if (kind === 'helper') {
      if (h.includes('function hcpT(')) { already++; continue; }
      if (count(h, from) !== 1) { console.log('FAIL ' + file + ' helper anchor found ' + count(h, from) + ' times'); bad++; continue; }
      h = h.replace(from, from + HELPER + '\n'); done++; continue;
    }
    if (kind === 'start' && h.includes('function hcpT(')) { already++; continue; }
    if (count(h, to0) >= n && count(h, from) === 0) { already++; continue; }
    if (count(h, from) !== n) { console.log('FAIL ' + file + ' wanted ' + n + ' of: ' + from + ' (found ' + count(h, from) + ')'); bad++; continue; }
    h = h.split(from).join(to0); done++;
  }
  fs.writeFileSync(p, m[1] + JSON.stringify(h) + m[3]);
  console.log(file + ': ' + done + ' changed, ' + already + ' already done');
}
for (const [file, reps] of Object.entries(BLOCK_FILES)) {
  const p = path.join(root, file); let h = fs.readFileSync(p, 'utf8'), done = 0;
  for (const [from, to] of reps) { if (h.includes(to)) continue; if (count(h, from) !== 1) { console.log('FAIL ' + file + ': ' + from); bad++; continue; } h = h.replace(from, to); done++; }
  fs.writeFileSync(p, h); console.log(file + ': ' + done + ' changed');
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
