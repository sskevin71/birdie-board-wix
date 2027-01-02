// Puts the "index on file" part into the Scorecards app, block bbs-holes (Kevin, Jan 1 2027: "why are you asking us for a handicap index when
// you already know the person is playing?"). Each step replaces one exact piece of text, and stops when that text is not there once.
// Run again after a merge took the other side's app file: node tests/local/known-index-apply.mjs   (backend: knownNames.js, knownIndex.js)
import fs from 'fs';
const app = 'src/public/captureApp.js', src = fs.readFileSync(app, 'utf8'), m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/);
if (!m) throw new Error('shape'); let h = JSON.parse(m[2]);
if (h.includes('function knNote(')) { console.log('already in'); process.exit(0); }
const put = (a, b) => { const n = h.split(a).length - 1; if (n !== 1) throw new Error(n + ' times: ' + a.slice(0, 90)); h = h.replace(a, () => b); };
const after = (a, b) => put(a, a + b);

// ---- helpers
put(`function teeOpts(tees,cur){`, `/* The Handicap Index on file (Kevin, Jan 1 2027): a golfer the site knows fills in by himself (backend golferIndex / holesInfo). One golfer fits: his
   index goes in. More than one: you pick. A box you typed in is never changed, and every index can be typed over. */
function ixS(n){return n==null||n===''?'':Number(n)<0?'+'+(-Number(n)):String(n)}
function knDay(d){try{var x=new Date(d);return d&&!isNaN(x)?x.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/Chicago'}):''}catch(e){return ''}}
function knNote(p,i,cur,can){var s='font-size:1rem;margin-top:4px',F=p.file,b=function(x,t){return '<button type="button" class="btn sm ghost knb" data-kn="'+i+'" data-kv="'+E(ixS(x.index))+'" style="display:block;width:100%;min-height:44px;text-align:left;margin:4px 0">'+t+'</button>'};
if(F&&F.index!=null){var who=lc(F.name)===lc(p.name)?'':' for '+E(F.name),dy=knDay(F.asOf),tail=who+(dy?', '+dy:'');
if(cur===Number(F.index))return '<div class="knok" style="'+s+';color:#1f6b3b">✓ Index on file'+tail+'</div>';return can?b(F,'Use '+E(ixS(F.index))+', the index on file'+tail):''}
if(F&&can)return cur==null?'<div class="muted" style="'+s+'">No index on file yet for '+E(F.name)+'. Type it if you know it.</div>':'';
if((p.many||[]).length&&can&&cur==null)return '<div style="'+s+'"><b>More than one golfer fits this name. Pick one:</b>'+p.many.map(function(x){return x.index==null?'<div class="muted" style="margin:4px 0">'+E(x.name)+': no index on file</div>':b(x,E(x.name)+' · index '+E(ixS(x.index)))}).join('')+'</div>';
return ''}
/* New round and Add a player: looks the typed name up once it is a first and last name. p: {name, index, hcp, auto, file, many} */
function knFill(p,n){if(p.index!==''&&!p.auto)return;p.index=ixS(n);p.auto=true;if(p.hcp===''||p.autoH){p.hcp=ixS(Math.round(Math.abs(n)+1e-9)*Math.sign(n)||0);p.autoH=true}}
function knClear(p){p.file=null;p.many=[];if(p.auto){p.index='';p.auto=false}if(p.autoH){p.hcp='';p.autoH=false}}
function knLook(p){var nm=String(p.name||'').replace(/\\s+/g,' ').trim();if(p.lkN===nm)return p.lkP||Promise.resolve();knClear(p);p.lkN=nm;p.lkP=null;if(!/\\S\\S*\\s+\\S\\S/.test(nm))return Promise.resolve();
return p.lkP=call('golferIndex',nm).then(function(r){if(p.lkN!==nm)return;r=r||{};p.file=r.hit||null;p.many=r.many||[];if(p.file&&p.file.index!=null)knFill(p,p.file.index)}).catch(function(){if(p.lkN===nm){p.lkN=null;p.lkP=null}})}
function knSoon(list){return Promise.race([Promise.all(list.map(knLook)),new Promise(function(r){setTimeout(r,5000)})])}
function teeOpts(tees,cur){`);

// ---- New round: your own name right away, every name as it is typed

put(`p0&&p0.index===''&&lc(p0.name)===lc(ME))p0.index=String(Number(r.myIndex)<0?'+'+Math.abs(Number(r.myIndex)):r.myIndex);draw()`, `p0&&p0.index===''&&lc(p0.name)===lc(ME))knFill(p0,Number(r.myIndex));draw()`);
put(`'Pick each player’s tee box. Type a Handicap Index and the strokes are worked out from that tee.'`, `'Pick each player’s tee box. An index we have on file fills in by itself, and the strokes are worked out from that tee. You can type over it.'`);
put(`'Just you, or as many as you like. The handicap is optional.'`, `'Just you, or as many as you like. A handicap we have on file fills in by itself.'`);
put(`aria-label="Player '+(i+1)+' handicap, optional" value="'+E(p.hcp)+'"></div>')+'</div>'});`, `aria-label="Player '+(i+1)+' handicap, optional" value="'+E(p.hcp)+'"></div>')+'<div data-kx="'+i+'">'+knNote(p,i,parseIx(p.index),true)+'</div></div>'});`);
put(`var pp=function(i){var el=c.querySelector('[data-pp="'+i+'"]');if(el)el.textContent=playsTxt(ts,f.players[i].tee,f.players[i].index)};`, `var pp=function(i){var el=c.querySelector('[data-pp="'+i+'"]');if(el)el.textContent=playsTxt(ts,f.players[i].tee,f.players[i].index)};
var kx=function(i){var p=f.players[i],el=c.querySelector('[data-kx="'+i+'"]');if(!p||!el)return;el.innerHTML=knNote(p,i,parseIx(p.index),true);[].forEach.call(el.querySelectorAll('[data-kn]'),function(b){b.onclick=function(){var v=b.getAttribute('data-kv');p.index='';p.hcp='';p.auto=false;p.autoH=false;knFill(p,parseIx(v));kshow(i)}})};
var kshow=function(i){var p=f.players[i],a=c.querySelector('[data-pi="'+i+'"]'),b=c.querySelector('[data-ph="'+i+'"]');if(!p)return;if(a)a.value=p.index;if(b)b.value=p.hcp;pp(i);kx(i);if(p.file){var bx=c.querySelector('[data-pl="'+i+'"]');if(bx)bx.innerHTML=''}};
var klook=function(p){knLook(p).then(function(){var i=f.players.indexOf(p);if(O===o&&O.f===f&&O.screen==='new'&&!O.busy&&i>=0&&c.querySelector('[data-pn="'+i+'"]'))kshow(i)})};
f.players.forEach(function(p,i){kx(i);if(p.name)klook(p)});`);
put(`f.players[i].name=el.value;clearTimeout(tm);`, `var P0=f.players[i];P0.name=el.value;if(P0.lkN!=null&&P0.lkN!==el.value.replace(/\\s+/g,' ').trim()){knClear(P0);P0.lkN=null;P0.lkP=null;kshow(i)}clearTimeout(tm);`);
put(`tm=setTimeout(function(){call('storeSterlingLookup',el.value).then(function(list){if(!box||!list||!list.length){`, `tm=setTimeout(function(){klook(P0);call('storeSterlingLookup',el.value).then(function(list){if(!box||!list||!list.length||P0.file){`);
put(`p.name=x.first+' '+x.last;if(x.index!=null){p.index=String(x.index<0?'+'+(-x.index):x.index);if(!hasT&&!p.hcp)p.hcp=hcpT(Math.sign(x.index)*Math.round(Math.abs(x.index)))}draw()`, `p.name=x.first+' '+x.last;if(x.index!=null){knClear(p);p.lkN=p.name.replace(/\\s+/g,' ').trim();p.lkP=null;p.file={name:p.name,index:x.index,asOf:null};p.index='';p.hcp='';p.auto=false;p.autoH=false;knFill(p,x.index)}draw()/* this very golfer was picked: no second look-up */`);
put(`f.players[+el.getAttribute('data-ph')].hcp=(/^\\s*\\+/.test(el.value)?'+':'')+el.value.replace(/\\D/g,'')}`, `var p=f.players[+el.getAttribute('data-ph')];p.autoH=false;p.hcp=(/^\\s*\\+/.test(el.value)?'+':'')+el.value.replace(/\\D/g,'')}`);
put(`var i=+el.getAttribute('data-pi');f.players[i].index=el.value;pp(i)}`, `var i=+el.getAttribute('data-pi');f.players[i].index=el.value;f.players[i].auto=false;pp(i);kx(i)}`);
put(`o.busy=true;o.err='';draw();
call('roundStart',`, `o.busy=true;o.err='';draw();
/* A name typed a moment ago is looked up before the round starts. Two golfers with the name: asked once. */
knSoon(ps).then(function(){if(O!==o)return;var two=ps.filter(function(p){return (p.many||[]).length&&p.index===''&&p.hcp===''&&!p.asked});if(two.length){two.forEach(function(p){p.asked=true});o.busy=false;o.err='More than one golfer fits '+two.map(function(p){return p.name}).join(', ')+'. Pick one under the name, or tap Start again to play without a handicap.';draw();return}
call('roundStart',`);
put(`.then(function(r){RID=r.id;openHH({})}).catch(function(e){if(!O)return;o.busy=false;o.err=(e&&e.message)||'Something went wrong';draw()})});
sug()}`, `.then(function(r){RID=r.id;openHH({})}).catch(function(e){if(!O)return;o.busy=false;o.err=(e&&e.message)||'Something went wrong';draw()})})});
sug()}`);

// ---- Add a player, in a round
put(`<button type="button" class="btn sm" id="hhAB">➕ Add</button></div>`, `<button type="button" class="btn sm" id="hhAB">➕ Add</button></div><div id="hhAK"></div>`);
put(`on(c,'#hhAB',function(){var nm=$('hhAN').value,`, `(function(){var el=$('hhAN');if(!el)return;var A=o.add={name:'',index:'',hcp:''},tm=null,ib=$('hhAI'),hb=$('hhAH'),sh=function(){var k=$('hhAK');if(!k||$('hhAN')!==el)return;if(ib)ib.value=A.index;if(hb)hb.value=A.hcp;k.innerHTML=knNote(A,0,ib?parseIx(A.index):A.auto?parseIx(A.index):A.hcp===''?null:parseIx(A.hcp),true);[].forEach.call(k.querySelectorAll('[data-kn]'),function(b){b.onclick=function(){A.index='';A.hcp='';A.auto=false;A.autoH=false;knFill(A,parseIx(b.getAttribute('data-kv')));sh()}})};A.show=sh;
el.oninput=function(){A.name=el.value;if(A.lkN!=null&&A.lkN!==el.value.replace(/\\s+/g,' ').trim()){knClear(A);A.lkN=null;A.lkP=null;sh()}clearTimeout(tm);tm=setTimeout(function(){knLook(A).then(sh)},350)};if(ib)ib.oninput=function(){A.index=ib.value;A.auto=false};if(hb)hb.oninput=function(){A.hcp=hb.value;A.autoH=false}})();
on(c,'#hhAB',function(){var A=o.add;if(A&&String(A.name).trim()&&!A.sure){A.sure=true;knSoon([A]).then(function(){if(O!==o||$('hhAN')==null)return;A.show();if((A.many||[]).length&&A.index===''&&A.hcp===''){$('hhMsg').textContent='Pick which golfer this is, or tap Add again to play without a handicap.';return}$('hhAB').click();A.sure=false});return}
var nm=$('hhAN').value,`);

// ---- Tee boxes and handicaps: in a round, then in an event
put(`'Plays to '+E(hcpT(p.hcp))+' from the '+E(p.tee)+' tees.'):(p.hcp==null?'No tee box picked yet.':'No tee box picked yet. Plays to '+E(hcpT(p.hcp))+' as typed.'))+'</div></div>'});`, `'Plays to '+E(hcpT(p.hcp))+' from the '+E(p.tee)+' tees.'):(p.hcp==null?'No tee box picked yet.':'No tee box picked yet. Plays to '+E(hcpT(p.hcp))+' as typed.'))+'</div>'+(p.hcp==null||p.index!=null?knNote(p,i,p.index==null?null:Number(p.index),true):'')+'</div>'});`);
put(`var miss=O.team?0:ps.filter(function(x){return !x.p.tee}).length;`, `var miss=O.team?0:ps.filter(function(x){return !x.p.tee}).length,look=ps.some(function(x){return !thru(x.p.holes)&&(x.p.auto||x.p.hcp==null)});`);
put(`'<details style="padding:10px 4px;border-bottom:1px solid var(--line)"'+(miss||O.gate?' open':'')+'>`, `'<details style="padding:10px 4px;border-bottom:1px solid var(--line)"'+(miss||look||O.gate?' open':'')+'>`);
put(`'Plays to '+E(hcpT(p.hcp))+' from the '+E(p.tee)+' tees.'):'No tee box picked yet.')+'</div></div>'});`, `'Plays to '+E(hcpT(p.hcp))+' from the '+E(p.tee)+' tees.'):'No tee box picked yet.')+'</div>'+knNote(p,i,p.index==null?null:Number(p.index),!!p.canIndex)+'</div>'});`);
put(`if(el.value&&(el.value!==p.tee||String(iv).trim()!==cur))jobs.push([p.key,el.value,iv])});`, `if(el.value&&(el.value!==p.tee||String(iv).trim()!==cur))jobs.push([p.key,el.value,!RID&&cur!==''&&!String(iv).trim()?'none':iv])});`);
put(`on(c,'#hhTS',function(){saveTees(c)});`, `on(c,'#hhTS',function(){saveTees(c)});
on(c,'details [data-kn]',function(el){var ix=c.querySelector('[data-ei="'+el.getAttribute('data-kn')+'"]');if(ix){ix.value=el.getAttribute('data-kv');saveTees(c)}});`);

// ---- Two golfers fit a name: asked once before scoring starts, from a group button too (an error card opens the folded players card, block bbs-sc1)
put(`O.gate=true;O.rows=null;O.screen='pick';keep();draw();up();return}O.gate=false;`, `O.gate=true;O.rows=null;O.screen='pick';keep();draw();up();return}O.gate=false;
var two=O.team||O.knAsk||RID?[]:O.sel.map(byKey).filter(function(p){return p&&p.canIndex&&p.hcp==null&&p.index==null&&(p.many||[]).length&&!thru(p.holes)});
if(two.length){O.knAsk=true;O.rows=null;O.screen='pick';O.err='More than one golfer fits '+two.map(function(p){return p.name}).join(', ')+'. Pick one under “Tee boxes and handicaps”, or tap Start scoring again to play without a handicap.';keep();draw();up();return}`);
put(`if(!needTee(O.sel).length)O.gate=false;keep();draw();`, `if(!needTee(O.sel).length)O.gate=false;O.err='';keep();draw();`);

// ---- Spanish and French
const es = `'No tee box picked yet.': 'Todavía no hay salida elegida.', 'More than one golfer fits this name. Pick one:': 'Más de un golfista tiene este nombre. Elija uno:', `;
const fr = `'No tee box picked yet.': 'Pas encore de départ choisi.', 'More than one golfer fits this name. Pick one:': 'Plusieurs golfeurs portent ce nom. Choisissez :', `;
put(`'Index': 'Índice', `, `'Index': 'Índice', ` + es); put(`'Index': 'Index', '💾`, `'Index': 'Index', ` + fr + `'💾`);
put(`['Handicap Index for (.+)', 'Índice de hándicap de $1']`, `['Handicap Index for (.+)', 'Índice de hándicap de $1'], ['✓ Index on file for (.+), (.+)', '✓ Índice registrado de $1, $2'], ['✓ Index on file, (.+)', '✓ Índice registrado, $1'], ['Use (\\\\+?[\\\\d.]+), the index on file(.*)', 'Usar $1, el índice registrado$2'], ['No index on file yet for (.+)\\\\. Type it if you know it\\\\.', 'Todavía no hay índice de $1. Escríbalo si lo sabe.']`);
put(`['Handicap Index for (.+)', 'Index de handicap de $1']`, `['Handicap Index for (.+)', 'Index de handicap de $1'], ['✓ Index on file for (.+), (.+)', '✓ Index enregistré de $1, $2'], ['✓ Index on file, (.+)', '✓ Index enregistré, $1'], ['Use (\\\\+?[\\\\d.]+), the index on file(.*)', 'Utiliser $1, l’index enregistré$2'], ['No index on file yet for (.+)\\\\. Type it if you know it\\\\.', 'Pas encore d’index pour $1. Saisissez-le si vous le connaissez.']`);
fs.writeFileSync(app, m[1] + JSON.stringify(h) + m[3]); console.log('applied', h.length);
