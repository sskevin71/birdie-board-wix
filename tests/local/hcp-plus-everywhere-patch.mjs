// Plus handicaps read "+N" everywhere (Kevin, Dec 21 2026, after the Test 2027 MGA Masters: "Kurt Lilley is showed as a -2. It's not a
// -2, it's a +2 ... Anywhere there is a plus handicapper, ensure the plus sign is next to the number, not a minus.").
// A plus handicap is stored as a negative number (+2 is -2) and every net/strokes calculation keeps using it that way; only what a person
// reads or types changes: -2 is written "+2" (like handicaps.js hcpText) and a typed "+2" is read back as -2.
// Follows hcp-plus-display-patch.mjs (Dec 15), which added hcpT() to the members, /board, scorecards and My Event Center apps but missed
// the scorecards app's tee-colored handicap chip (Kurt's -2) and a few other screens. The six event apps, charity and rack get the same
// three helpers (hcpT show, hcpV fill a box, hcpN read a box) from hcp-plus-everywhere.json.
// Every change is also made in any tests/local/*.html block source holding the same code, so a later block apply does not undo it.
// Safe to run again (skips what is already done). usage: node tests/local/hcp-plus-everywhere-patch.mjs   (then run the tests)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
// [from, to, howMany=1]
const STERLING = {
  captureApp: [
    // the tee-colored handicap chip on the Scorecards list and the Check the scores screen (Kurt's -2)
    ["(p.hcp==null?'–':esc(p.hcp))", "(p.hcp==null?'–':esc(hcpT(p.hcp)))"],
    // ✏️ Handicap box (admin): shows +2, and a typed +2 is saved as a plus 2 (Number('+2') was 2: a plus 2 would have got 2 strokes)
    ["<input id=\"hcv\" inputmode=\"decimal\"", "<input id=\"hcv\" inputmode=\"text\" placeholder=\"e.g. 12 or +2\""],
    ["value=\"'+(r.hcp==null?'':esc(r.hcp))+'\"", "value=\"'+(r.hcp==null?'':esc(hcpT(r.hcp)))+'\""],
    ["call('setEntryHandicap',EV,r.entryId,Number(v),'Set from scorecard')", "call('setEntryHandicap',EV,r.entryId,String(v).trim(),'Set from scorecard')"],
    // own round: "Plays to +2 from the White tees."
    ["'Plays to '+p+' from the '+tee+' tees.'", "'Plays to '+hcpT(p)+' from the '+tee+' tees.'"],
    // own round: the player's own GHIN index fills his box as +2 (String(-2) was refused by the box's own check)
    ["p0.index=String(r.myIndex)", "p0.index=String(Number(r.myIndex)<0?'+'+Math.abs(Number(r.myIndex)):r.myIndex)"],
    ["Handicap Index, optional\" value=\"'+E(p.index)+'\"", "Handicap Index, optional\" value=\"'+E(p.index==null||p.index===''?'':(Number(p.index)<0?'+'+Math.abs(Number(p.index)):p.index))+'\""],
  ],
  membersApp: [
    ["${ev.competition != null ? ` (${ev.competition})` : ''}", "${ev.competition != null ? ` (${hcpT(ev.competition)})` : ''}"],
    ["String(d.handicapCard.index)", "hcpT(d.handicapCard.index)"],
    ["cur=b.getAttribute('data-hcp-v');", "cur=b.getAttribute('data-hcp-v');cur=cur==null||cur===''?'':hcpT(cur);"],
    // Explain my handicap: every handicap reads +N; the sums keep the minus a plus number has in the math and then say it is a plus handicap
    ["function R(v,d){var n=N(v),k=Math.pow(10,d)", "function Q(v){var n=N(v);return n!==null&&n<0?X(S(v))+', which is a plus handicap: <b>'+X(P(v))+'</b>':'<b>'+X(P(v))+'</b>'}\nfunction R(v,d){var n=N(v),k=Math.pow(10,d)"],
    ["', which rounds to ')+'<b>'+X(S(t.ch))+'</b></div></div>'", "', which rounds to ')+Q(t.ch)+'</div></div>'"],
    ["' = <b>'+X(S(t.comp))+'</b>'", "' = '+Q(t.comp)"],
    ["', which rounds to ')+'<b>'+X(S(t.comp))+'</b>'", "', which rounds to ')+Q(t.comp)"],
    ["Course Handicap '+X(S(t.ch))+', MGA Tournament Handicap '+X(S(t.comp))+'. That gives <b>'+X(S(t.lower))+'</b>", "Course Handicap '+X(P(t.ch))+', MGA Tournament Handicap '+X(P(t.comp))+'. That gives <b>'+X(P(t.lower))+'</b>"],
    ["<b>'+X(S(t.lower))+'</b>", "<b>'+X(P(t.lower))+'</b>", 3],
    ["' for you: '+X(S(t.lower))+' '+(a>0?'+':MINUS)+' '+X(Math.abs(a))+' = <b>'+X(S(t.play))+'</b></div>'", "' for you: '+X(P(t.lower))+' becomes <b>'+X(P(t.play))+'</b></div>'"],
  ],
  mgaBoardApp: [
    // Field list import: the handicap box shows +2 (a typed +2 was already read as a plus)
    ["value=\"${x.hcp ?? ''}\"></td>", "value=\"${x.hcp == null || x.hcp === '' ? '' : hcpT(x.hcp)}\"></td>"],
    ["const changed = h !== String(x.hcp ?? '');", "const changed = h !== (x.hcp == null || x.hcp === '' ? '' : String(hcpT(x.hcp)));"],
    // Field: a player's handicap box shows +2 and a typed +2 saves as a plus 2 (was Number('+2') = 2)
    ["value=\"${r.tournamentHandicap ?? ''}\" onchange=\"upd('${r._id}',{tournamentHandicap:this.value===''?null:Number(this.value)})\"", "value=\"${r.tournamentHandicap == null || r.tournamentHandicap === '' ? '' : hcpT(r.tournamentHandicap)}\" onchange=\"upd('${r._id}',{tournamentHandicap:this.value.trim()===''?null:Number(this.value.trim().replace('+','-').replace('\\u2212','-'))})\""],
    // Club list: member edit box and the check list
    ["value=\"'+(has(r.index)?E(r.index):'')+'\"", "value=\"'+(has(r.index)?E(hcpT(r.index)):'')+'\""],
    ["(r.index!==''?' ('+E(r.index)+')':'')", "(r.index!==''?' ('+E(hcpT(r.index))+')':'')"],
    ["' tees · sample handicap ' + E(s.handicap)", "' tees · sample handicap ' + E(hcpT(s.handicap))"],
    // Scores & results team handicap box: a plus team reads "net = gross + 2", not "gross − -2"
    ["' · net = gross − ' + E(u.teamHcp.value));", "' · net = gross ' + (Number(u.teamHcp.value) < 0 ? '+ ' + E(Math.abs(Number(u.teamHcp.value))) : '− ' + E(u.teamHcp.value)));"],
    ["hc.textContent = need ? '–' : String(u.teamHcp.value);", "hc.textContent = need ? '–' : String(hcpT(u.teamHcp.value));"],
  ],
  eventCenterApp: [
    ["function short(g){return g.gross||g.hcp==null?'Gross':String(g.hcp)}", "function short(g){return g.gross||g.hcp==null?'Gross':String(hcpT(g.hcp))}"],
    ["(f.hcp==null?'—':E(f.hcp))", "(f.hcp==null?'—':E(hcpT(f.hcp)))"],
    ["'team handicap ' + t.value + ' ('", "'team handicap ' + hcpT(t.value) + ' ('"],
    ["E(p.hcp==null?'':p.hcp)", "E(p.hcp==null?'':hcpT(p.hcp))"],
  ],
};
const JSONLIST = JSON.parse(fs.readFileSync(path.join(here, 'hcp-plus-everywhere.json'), 'utf8'));
const ALL = {};
for (const [k, v] of Object.entries(STERLING)) ALL[k] = v.map(([from, to, n]) => ({ from, to, n: n || 1 }));
for (const [k, v] of Object.entries(JSONLIST)) ALL[k] = v.map(x => ({ from: x.from, to: x.to, n: x.n || 1 }));
const count = (h, s) => h.split(s).length - 1;
const blocks = fs.readdirSync(here).filter(f => f.endsWith('.html')).map(f => path.join(here, f));
let bad = 0;
for (const [app, reps] of Object.entries(ALL)) {
  const p = path.join(root, 'src/public', app + '.js'), src = fs.readFileSync(p, 'utf8');
  const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape ' + app);
  let h = JSON.parse(m[2]), done = 0, already = 0;
  for (const { from, to, n } of reps) {
    if (count(h, to) >= 1 && (to.includes(from) || count(h, from) === 0)) { already++; continue; }
    if (count(h, from) !== n) { console.log('FAIL ' + app + ' wanted ' + n + ' of: ' + from.slice(0, 120) + ' (found ' + count(h, from) + ')'); bad++; continue; }
    h = h.split(from).join(to); done++;
  }
  fs.writeFileSync(p, m[1] + JSON.stringify(h) + m[3]);
  console.log(app + ': ' + done + ' changed, ' + already + ' already done');
}
// block sources (the helper script tag of the event apps is not in a block; skip it)
for (const b of blocks) {
  let h = fs.readFileSync(b, 'utf8'), done = 0;
  for (const reps of Object.values(ALL)) for (const { from, to } of reps) {
    if (from.startsWith('<script>window.__BBS_Q=')) continue;
    if (h.includes(from) && !(to.includes(from) && h.includes(to))) { h = h.split(from).join(to); done++; }
  }
  if (done) { fs.writeFileSync(b, h); console.log(path.basename(b) + ': ' + done + ' changed'); }
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
