// Puts the hooks for block bbs-sides (who plays what, the pair's card, where drives go; Kevin, Jan 1 2027) into the hole-by-hole script of src/public/captureApp.js,
// and the block itself (sides-block.html). Safe to run again: after editing the block, or after a merge took the other side's app file.
// usage: node tests/local/sides-patch.mjs [src/public/captureApp.js]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), app = process.argv[2] || path.join(here, '../../src/public/captureApp.js');
const src = fs.readFileSync(app, 'utf8'), m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]), n = 0, was = 0;
const put = (a, b, ...more) => { // more: [a, b] again, for the page with the index on file put in (known-index-apply.mjs, run before this one)
  const all = [[a, b], ...more]; if (all.some(x => h.includes(x[1]))) { was++; return; } const hit = all.filter(x => h.split(x[0]).length === 2); if (hit.length !== 1) throw new Error(hit.length + ' places for: ' + a.slice(0, 90)); h = h.replace(hit[0][0], () => hit[0][1]); n++; };
// the page says when it is the Sterling MGA's own Play a round: nothing of this shows there
put("if(m.type==='init'){if(m.__hh)return;INIT=m;", "if(m.type==='init'){if(m.__hh)return;INIT=m;if(window.bbsSides)bbsSides.off=!!m.mgaClub&&!m.eventId;");
// one score for the whole team is no longer guessed once it is known who plays what
put("function teamFmt(){var f=", "function teamFmt(){if(bbsSides.any(D)||asks())return false;var f=", ["function teamFmt(){var b=", "function teamFmt(){if(bbsSides.any(D)||asks())return false;var b="]); // var b: with the format box in
put("function byKey(k){return D.players", "/* An event in a team format, or one with more than one format: who plays what is asked before the first hole (bbsSides). */\nfunction asks(){var v=bbsSides.view(D);return !!(v&&v.can&&!bbsSides.any(D)&&(v.want||v.mixed)&&!D.rounds&&D.players.length>1&&D.players.length<=12&&!D.players.some(function(p){return p.teamId}))}\nfunction openWho(w){O.W=w&&w.groups?w:bbsSides.start(D);O.werr='';O.screen='who';O.rows=null;keep();draw();up()}\nfunction byKey(k){return D.players");
put("s:O.screen,t:O.team?1:0", "s:O.screen==='drives'?(O.back||'pick'):O.screen,w:O.screen==='who'?O.W:undefined,t:O.team?1:0");
put("if(k&&k.sel&&k.sel.length&&!k.r)openHH({keep:k});", "if(k&&((k.sel&&k.sel.length)||k.s==='who')&&!k.r)openHH({keep:k});");
put("if(O.sel.length&&(k.s==='hole'||k.s==='sum')){start(k.h,k.s==='sum');return}}", "if(O.sel.length&&(k.s==='hole'||k.s==='sum'||k.s==='card')){start(k.h,k.s==='sum');if(k.s==='card'&&O.rows){O.screen='card';keep();draw()}return}if(k.s==='who'&&bbsSides.view(D)){openWho(k.w);return}}\nelse if(asks()){openWho();return}");
put("function mkRows(){var ps=O.sel.map(byKey).filter(Boolean);", "function mkRows(){var ps=O.sel.map(byKey).filter(Boolean);if(bbsSides.any(D)){O.team=false;return bbsSides.rows(D,ps)}");
put("(O&&O.team))return [];return D.players.filter(function(p){return (!keys||keys.indexOf(p.key)>=0)&&!p.tee})}", "(O&&O.team))return [];return D.players.filter(function(p){return (!keys||keys.indexOf(p.key)>=0)&&!p.tee&&!(p.side&&p.side.id!=='own'&&bbsSides.view(D)&&bbsSides.view(D).formats.some(function(f){return f.name===p.side.format&&f.kind==='one'}))})}");
// screens
put("if(O.screen==='home')return drawHome(c);", "if(O.screen==='who')return drawWho(c);if(O.screen==='card')return drawCards(c);if(O.screen==='drives')return drawDrives(c);if(O.screen==='home')return drawHome(c);");
put("function drawPick(c){var o=O,h=", `/* Who plays what (Kevin, Jan 1 2027): saved for everyone in this event or round, then straight to the first hole. */
function drawWho(c){var o=O,v=bbsSides.view(D),ps=D.players;if(!o.W)o.W=bbsSides.start(D);
c.innerHTML='<div class="card"><div class="center muted">'+E(D.event.title)+(D.days>1?' · '+E(dayLabel(o.day)):'')+'</div>'+bbsSides.form(o.W,v,ps)+(o.werr?'<div class="note" role="alert" style="margin-top:10px">'+E(o.werr)+'</div>':'')+'<div class="center" style="margin-top:14px"><button type="button" class="btn gold wide" id="hhWS"><span class="ic">⛳</span> Save and score</button></div></div><div class="card center"><button type="button" class="btn ghost" id="hhWB"><span class="ic">‹</span> Not now</button></div>';
bbsSides.bind(c,o.W,v,ps,function(){o.werr='';keep();draw()});
on(c,'#hhWB',function(){o.W=null;o.screen='pick';if(!o.sel.length)preselect();keep();draw();up()});
on(c,'#hhWS',function(){var s=bbsSides.sides(o.W,v,ps);if(s.err){o.werr=s.err;draw();var n=c.querySelector('.note');if(n&&n.scrollIntoView)n.scrollIntoView({block:'center'});return}
var W=o.W;o.busy=true;draw();(RID?call('roundSides',RID,s):call('holesSides',EV,o.day,s)).then(function(){return fetchD(RID?0:o.day)}).then(function(){if(O!==o)return;o.busy=false;o.W=null;o.team=false;if(ps.length<=6){o.sel=D.players.map(function(p){return p.key});start(-1)}else{if(!o.sel.length)preselect();o.screen='pick';keep();draw();up()}}).catch(function(e){if(O!==o)return;o.busy=false;o.W=W;o.werr=(e&&e.message)||'Something went wrong';draw()})})}
function drawCards(c){var o=O;c.innerHTML=bbsSides.cards(o,D,D.event.title,D.days>1?dayLabel(o.day):'')+'<div class="card center"><p class="muted" style="margin-top:0">• is a stroke on that hole'+(o.rows.some(function(r){return Number(r.hcp)<0})?', + is a stroke given back':'')+'.</p><button type="button" class="btn gold wide" id="hhKeep"><span class="ic">✏️</span> Keep scoring</button></div>';on(c,'#hhKeep',function(){o.screen='hole';keep();draw();up()})}
/* Where drives go: the tee shots keyed in his own rounds and games (backend teeShots). back: the screen it was opened from. */
function openDrives(only){var o=O,b=o.screen;save().then(function(ok){if(!ok||O!==o)return;o.back=b;o.screen='drives';o.T=null;keep();draw();up();call('teeShots').then(function(r){if(O!==o||o.screen!=='drives')return;o.T={people:(r&&r.people)||[],who:0,only:only&&((r&&r.people)||[]).some(function(p){return p.rounds.some(function(x){return x.id===only})})?only:''};draw()}).catch(function(e){if(O!==o||o.screen!=='drives')return;o.T={people:[]};o.err=(e&&e.message)||'Something went wrong';draw()})})}
function drawDrives(c){var o=O;if(!o.T){c.innerHTML='<div class="card center"><span class="spin"></span> Loading…</div>';return}
c.innerHTML=(o.err?'<div class="card err">'+E(o.err)+'</div>':'')+bbsSides.drives(o.T)+'<div class="card center"><button type="button" class="btn ghost" id="hhDB"><span class="ic">‹</span> Back</button></div>';
on(c,'[data-dw]',function(el){o.T.who=+el.getAttribute('data-dw');draw()});var s=$('sdD');if(s)s.onchange=function(){o.T.only=s.value;draw()};on(c,'#hhDB',backDrives)}
function backDrives(){O.screen=O.back||(EV?'pick':'home');O.err='';O.T=null;keep();draw();up()}
function drawPick(c){var o=O,h=`);
// the players screen: who plays what, with Change; the old tick box only where nobody has said
put("h+='<div class=\"card\"><h3 class=\"center\">'+((D.groups||[]).length?'Or tick", "var sv=bbsSides.view(D);if(sv&&sv.can&&D.players.length>1)h+='<div class=\"card center\"><h3>Who plays what</h3><p style=\"margin:6px 0 10px\">'+(bbsSides.says(D)||'Everyone on one format, or more than one in the same group.')+'</p><button type=\"button\" class=\"btn ghost\" id=\"hhWho\"><span class=\"ic\">👥</span> '+(bbsSides.any(D)?'Change who plays what':'Pick who plays what')+'</button></div>';\nh+='<div class=\"card\"><h3 class=\"center\">'+((D.groups||[]).length?'Or tick");
put("h+='<label class=\"hhck\" style=\"border-bottom:0;margin-top:6px\"><input type=\"checkbox\" id=\"hhTeam\"", "h+=(bbsSides.any(D)?'<input type=\"checkbox\" id=\"hhTeam\" hidden>':'<label class=\"hhck\" style=\"border-bottom:0;margin-top:6px\"><input type=\"checkbox\" id=\"hhTeam\"");
put("<span class=\"muted\">(scramble, alternate shot)</span></span></label>'+\n", "<span class=\"muted\">(scramble, alternate shot)</span></span></label>')+\n");
put("$('hhTeam').onchange=function(){", "on(c,'#hhWho',function(){openWho()});on(c,'#hhDr',function(){openDrives('')});\n$('hhTeam').onchange=function(){");
put("h+='<div class=\"card center\"><button class=\"btn ghost\" type=\"button\" id=\"hhX\"><span class=\"ic\">‹</span> '+BL()+'</button></div>';\nc.innerHTML=h;\non(c,'[data-day]'", "h+='<div class=\"card center\">'+(sv?'<button type=\"button\" class=\"btn ghost\" id=\"hhDr\"><span class=\"ic\">🎯</span> Where drives go</button><p></p>':'')+'<button class=\"btn ghost\" type=\"button\" id=\"hhX\"><span class=\"ic\">‹</span> '+BL()+'</button></div>';\nc.innerHTML=h;\non(c,'[data-day]'");
// the hole screen
put("o.rows.forEach(function(r,ri){var v=r.holes[i],s=r.stats[i]||{},sk=r.team?0:strokes(r.hcp,i);\nh+='<div class=\"card\">", "o.rows.forEach(function(r,ri){var v=r.holes[i],s=r.stats[i]||{},sk=r.team?0:strokes(r.hcp,i);h+=bbsSides.head(o,ri)+bbsSides.entry(o,ri,D);\nh+='<div class=\"card\">");
put("<span class=\"lb\">Tee shot</span>", "<span class=\"lb\">'+bbsSides.teeLabel(r)+'</span>");
put("h+='</div>'}\nh+='</div>'});\nvar all=", "h+='</div>'}\nh+='</div>'+bbsSides.foot(o,ri,D)});\nvar all=");
put("<span class=\"ic\">📊</span> Round so far</button> <button", "<span class=\"ic\">📊</span> Round so far</button> '+(bbsSides.view(D)?'<button type=\"button\" class=\"btn ghost\" id=\"hhCd\"><span class=\"ic\">📋</span> Scorecards</button> ':'')+'<button");
put("on(c,'#hhPk',function(){toPick()});", "on(c,'#hhPk',function(){toPick()});on(c,'#hhCd',function(){save().then(function(ok){if(!ok||!O)return;O.screen='card';keep();draw();up()})});");
// the round so far
put("<button type=\"button\" class=\"btn ghost\" id=\"hhDet\">", "'+(bbsSides.view(D)?'<button type=\"button\" class=\"btn ghost\" id=\"hhCd\"><span class=\"ic\">📋</span> Scorecards</button> <button type=\"button\" class=\"btn ghost\" id=\"hhDr\"><span class=\"ic\">🎯</span> Where drives go</button><p></p>':'')+'<button type=\"button\" class=\"btn ghost\" id=\"hhDet\">");
put("c.innerHTML=h;on(c,'#hhFin',function(){exit()});", "c.innerHTML=h;on(c,'#hhCd',function(){O.screen='card';keep();draw();up()});on(c,'#hhDr',function(){openDrives(RID||EV)});on(c,'#hhFin',function(){exit()});");
// Play a round: the list of rounds, and the new-round form
put("O.list=(r&&r.rounds)||[];draw()}).catch", "O.list=(r&&r.rounds)||[];SV=(r&&r.sides)||null;draw()}).catch");
put("CL=null,ME='',LAST='';", "CL=null,ME='',LAST='',SV=null;");
put("h+='</div>';c.innerHTML=h;\non(c,'#hhNew',function(){openNew()});", "h+='</div>'+(SV&&!bbsSides.off?'<div class=\"card center\"><button type=\"button\" class=\"btn ghost\" id=\"hhDr\"><span class=\"ic\">🎯</span> Where drives go</button></div>':'');c.innerHTML=h;on(c,'#hhDr',function(){openDrives('')});\non(c,'#hhNew',function(){openNew()});");
put("id=\"hhAP\"><span class=\"ic\">➕</span> Add another player</button></div></div>'+\n", "id=\"hhAP\"><span class=\"ic\">➕</span> Add another player</button></div></div><div id=\"hhSides\"></div>'+\n");
put("sug()}\n/* On the players screen of a round", `drawSides();sug()}
/* The new-round form asks it as soon as two players are named: one format for all, or who is in which (Kevin, Jan 1 2027). */
function newPs(){var f=O.f,k=0;f.players.forEach(function(p){if(!p._k)p._k='n'+(f.nk=(f.nk||0)+1)});var seen={};return f.players.filter(function(p){var n=lc(p.name);if(n.length<2||seen[n])return false;seen[n]=1;return true}).map(function(p){return{key:p._k,name:String(p.name).replace(/\\s+/g,' ').trim()}})}
function drawSides(){var box=$('hhSides'),f=O&&O.f;if(!box||!f)return;var ps=newPs();if(!SV||bbsSides.off||ps.length<2){box.innerHTML='';return}if(!f.W)f.W={mode:'same',fmt:'',groups:[],auto:true};bbsSides.sync(f.W,SV,ps);box.innerHTML='<div class="card">'+bbsSides.form(f.W,SV,ps)+'</div>';bbsSides.bind(box,f.W,SV,ps,drawSides)}
/* On the players screen of a round`);
put("[].forEach.call(c.querySelectorAll('[data-pn]'),function(el){var tm=null;el.oninput=function(){var i=+el.getAttribute('data-pn');f.players[i].name=el.value;", "[].forEach.call(c.querySelectorAll('[data-pn]'),function(el){var tm=null;el.oninput=function(){var i=+el.getAttribute('data-pn');f.players[i].name=el.value;drawSides();",
  ["var P0=f.players[i];P0.name=el.value;", "var P0=f.players[i];P0.name=el.value;drawSides();"]);
const SIDES_UP = "var sd=null;if(SV&&!bbsSides.off&&f.W&&ps.length>1){var np=newPs();sd=bbsSides.sides(f.W,SV,np);if(sd.err){o.err=sd.err;draw();return}sd=sd.map(function(g){return{format:g.format,names:g.keys.map(function(k){return np.filter(function(p){return p.key===k})[0].name})}})}\n";
put("o.busy=true;o.err='';draw();\ncall('roundStart',{courseId:f.courseId,courseName:f.course,date:f.date,", SIDES_UP + "o.busy=true;o.err='';draw();\ncall('roundStart',{courseId:f.courseId,courseName:f.course,date:f.date,sides:sd,",
  ["o.busy=true;o.err='';draw();\n/* A name typed a moment ago", SIDES_UP + "o.busy=true;o.err='';draw();\n/* A name typed a moment ago"]);
put("date:f.date,players:", "date:f.date,sides:sd,players:", ["date:f.date,sides:sd,players:", "date:f.date,sides:sd,players:"]);
// Back: the card and the drives go back to where they were opened
put("if(O.screen==='sum'){O.screen='hole';keep();draw();return}", "if(O.screen==='sum'||O.screen==='card'){O.screen='hole';keep();draw();return}if(O.screen==='drives'){backDrives();return}if(O.screen==='who'){O.W=null;if(!O.sel.length)preselect();O.screen='pick';keep();draw();return}");
// a tee pick is sent again when the player still plays gross although an index is on file
put("if(el.value&&(el.value!==p.tee||String(iv).trim()!==cur))jobs.push", "if(el.value&&(el.value!==p.tee||String(iv).trim()!==cur||(p.gross&&cur!=='')))jobs.push");
// the live board and the clubhouse TV: each format its own part, by name
put("status:p.status,flight:f.flight,mine:p.mine})})});if(out.length)return out}", "status:p.status,flight:f.flight,part:f.name||'',thru:p.thru,mine:p.mine})})});if(out.length)return out}");
put(" rows.forEach(function(x,i){if(x.r.mine)x.mine=1;var st=x.r.status==='WD'||x.r.status==='NS';h+=", " if(rows.some(function(x){return x.r.part})){var ord=[];(LIVE.flights||[]).forEach(function(f){ord.push(f.name||'')});rows.sort(function(a,b){return ord.indexOf(a.r.part)-ord.indexOf(b.r.part)})}var pt=null,pn=0;\n rows.forEach(function(x,i){if(x.r.part){if(x.r.part!==pt){pt=x.r.part;pn=i;h+='<tr><th colspan=\"5\" style=\"text-align:left;padding-top:14px\">'+esc(pt)+'</th></tr>'}i-=pn}if(x.r.mine)x.mine=1;var st=x.r.status==='WD'||x.r.status==='NS';h+=");
put("Flight '+esc(P.flight)+'</div>'", "'+esc(P.name||'Flight '+P.flight)+'</div>'");
put("pages.push({flight:f.flight,rows:", "pages.push({flight:f.flight,name:f.name||'',rows:");
fs.writeFileSync(app, m[1] + JSON.stringify(h) + m[3]);
console.log('sides hooks: ' + n + ' put in, ' + was + ' already there');
const r = spawnSync(process.execPath, [path.join(here, 'block-apply.mjs'), app, path.join(here, 'sides-block.html'), 'sides'], { stdio: 'inherit' }); process.exit(r.status || 0);
