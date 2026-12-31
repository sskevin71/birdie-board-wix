// The six big event apps read their numbers from Setup (Kevin, Dec 31 2026: "any and all items that we measure for a tournament should come from the
// setup"; "middle of next year we go to $30 a man per day ... we'll type in the $30").
//  - Every dropdown of amounts, points or counts on Setup has "Other…": type your own number. A number that is not on the list is shown as it is,
//    where it used to show the first choice or a dash.
//  - Pay asks for the amount the event is set up with (backend/payAmounts.js sends it as `setup`), not a second built-in amount.
//  - Ryder Cup: what a match is worth comes from Setup; the sample screen before anyone signs up shows the event's own points and money.
// Safe to run again.   usage: node tests/local/setup-numbers-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OWN = `<script id="bbs-own">
/* Own numbers in Setup's dropdowns (Dec 31 2026). bbsOwn(setting, value, true) = its choices, with the value in use when it is not one of them. */
(function(){
function num(v){return typeof v==='number'&&isFinite(v)}
function counts(c){return c.filter(function(x){return num(x[0])}).length>=3}
function fmt(n){return Number(n).toLocaleString('en-US')}
function label(c,v){var s=null;for(var i=c.length-1;i>=0;i--)if(num(c[i][0])&&c[i][0]>0&&String(c[i][1]).indexOf(fmt(c[i][0]))>=0){s=c[i];break}
 if(!s)return fmt(v);var k=s[0],t=String(s[1]),two=fmt(k*2),one=fmt(k),at=function(txt,a,b){return txt.replace(new RegExp('(^|[^\\\\d,.])'+a.replace(/[.]/g,'\\\\.')+'(?![\\\\d,.]*\\\\d)','g'),function(m,p){return p+b})};
 return at(at(t,two,'\\u0001'),one,fmt(v)).replace(/\\u0001/g,fmt(v*2))}
window.bbsOwn=function(l,v,pick){var c=(l&&l.choices)||[];if(!counts(c))return c;var n=v===''||v==null?NaN:Number(v),o=c.slice();
 if(isFinite(n)&&!c.some(function(x){return String(x[0])===String(n)})){var i=o.findIndex(function(x){return num(x[0])&&x[0]>n});o.splice(i<0?o.length:i,0,[n,label(c,n)])}
 if(pick)o.push(['__own','Other\\u2026']);return o};
document.addEventListener('change',function(e){var s=e.target;if(!s||s.tagName!=='SELECT'||s.value!=='__own')return;e.stopImmediatePropagation();e.preventDefault();
 var was=s.getAttribute('data-was'),old=document.getElementById(s.id+'-own');if(old)old.remove();
 var w=document.createElement('span');w.id=s.id+'-own';w.style.cssText='display:flex;gap:8px;margin-top:8px';
 var i=document.createElement('input');i.type='number';i.min='0';i.step='any';i.inputMode='decimal';i.placeholder='Type your own';i.setAttribute('aria-label','Your own number');i.style.cssText='flex:1;min-width:0;min-height:48px;font-size:17px';
 var b=document.createElement('button');b.type='button';b.textContent='Use it';b.style.cssText='min-height:48px;padding:0 18px;font:inherit;font-weight:800;border:0;border-radius:10px;background:#0B1F33;color:#fff;cursor:pointer';
 var go=function(){var n=Number(i.value);if(i.value===''||!isFinite(n)||n<0||n>1000000){i.focus();return}
  var c=[].filter.call(s.options,function(o){return o.value!=='__own'}).map(function(o){return [o.value!==''&&isFinite(Number(o.value))?Number(o.value):o.value,o.textContent]}),o=[].find.call(s.options,function(x){return x.value===String(n)});
  if(!o){o=document.createElement('option');o.value=String(n);o.textContent=label(c,n);s.insertBefore(o,s.options[s.options.length-1])}
  s.value=String(n);w.remove();s.dispatchEvent(new Event('change',{bubbles:true}))};
 b.addEventListener('click',go);i.addEventListener('keydown',function(k){if(k.key==='Enter'){k.preventDefault();go()}});w.appendChild(i);w.appendChild(b);s.parentNode.insertBefore(w,s.nextSibling);i.focus();
 if(was!=null)s.value=was},true);
document.addEventListener('focusin',function(e){var s=e.target;if(s&&s.tagName==='SELECT'&&s.value!=='__own')s.setAttribute('data-was',s.value)});
document.addEventListener('mousedown',function(e){var s=e.target;if(s&&s.tagName==='SELECT'&&s.value!=='__own')s.setAttribute('data-was',s.value)},true);
})();
</script>`;
const V = '[\\w$]+';
let bad = 0;
for (const app of ['ryderApp', 'santaApp', 'willettApp', 'tripApp', 'mgApp', 'groupsApp']) {
  const f = path.join(root, 'src/public', app + '.js'), src = fs.readFileSync(f, 'utf8'), m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); let h = JSON.parse(m[2]); const was = h, said = [];
  const rep = (name, re, to, want, done) => { const n = (h.match(new RegExp(re.source, 'g')) || []).length; if (n) h = h.replace(new RegExp(re.source, 'g'), to); const have = done ? h.split(done).length - 1 : n; if (have < want) { bad++; said.push(`${name}: ${have} of ${want}`); } };
  // helper
  const a = h.indexOf('<script id="bbs-own">'); if (a >= 0) h = h.slice(0, a) + OWN + h.slice(h.indexOf('</script>', a) + 9); else h = h.replace(/<\/title>/, () => '</title>' + OWN);
  // what a rule says: "c.choices.find(d=>String(d[0])===String(EXPR))" and "list.find(...)?.choices.find(...)"
  rep('label', new RegExp(`(${V}(?:\\.find\\(${V}=>${V}\\.key===${V}\\)|\\(${V}\\))\\?|${V})\\.choices\\.find\\((${V})=>String\\(\\2\\[0\\]\\)===String\\((${V}(?:\\[${V}\\.key\\])?)\\)\\)`), (x, who, v, ex) => `bbsOwn(${who.replace(/\?$/, '')},${ex}).find(${v}=>String(${v}[0])===String(${ex}))`, 1, 'bbsOwn(');
  // the dropdowns on Setup
  if (app === 'tripApp') rep('dropdowns', new RegExp(`,(${V})\\.choices,(\\1\\.key in ${V}\\?${V}\\[\\1\\.key\\]:${V}\\[\\1\\.key\\])\\)`), (x, l, cur) => `,bbsOwn(${l},${cur},!0),${cur})`, 1, ',!0),');
  else rep('dropdowns', new RegExp(`\\.\\.\\.(${V})\\.choices\\.map\\(\\(\\[(${V}),(${V})\\]\\)=>(${V})\\("option",\\{value:String\\(\\2\\),selected:String\\(\\2\\)===String\\(((?:[^(){}]|\\([^()]*\\))+)\\)\\}`), (x, l, k, t, mk, cur) => `...bbsOwn(${l},${cur},!0).map(([${k},${t}])=>${mk}("option",{value:String(${k}),selected:String(${k})===String(${cur})}`, 1, ',!0).map(');
  // Pay: the event's own amount
  rep('pay amount', new RegExp(`(function ${V}\\((${V}),(${V})\\)\\{let (${V})=${V}\\(\\3\\),(${V})=\\2\\?\\.events\\?\\.\\[\\3\\];return\\{saved:!!\\5,[^}]*?)amount:\\5\\?\\5\\.amount\\?\\?null:\\4\\.amount,what:\\5\\?\\.what\\|\\|\\4\\.what`), (x, head, e, t, n, o) => `${head}amount:${o}?${o}.amount??null:${e}?.setup?.[${t}]?.amount??${n}.amount,what:${o}?.what||${e}?.setup?.[${t}]?.what||${n}.what`, 1, '?.setup?.[');
  if (app === 'ryderApp') {
    rep('match points', /function _\$\(e\)\{let t=\{\};/, () => 'function _$(e,rs){let mw=Number(rs?.matchWin??1),mh=Number(rs?.matchHalf??mw/2);let t={};', 1, 'mh=Number(rs?.matchHalf');
    rep('match points: add up', /a==="H"\?\(n\.A\+=\.5,n\.B\+=\.5\):n\[a\]\+=1/, () => 'a==="H"?(n.A+=mh,n.B+=mh):n[a]+=mw', 1, 'n.A+=mh');
    rep('match points: board', /w=_\$\(k\);/, () => 'w=_$(k,n);', 1, 'w=_$(k,n)');
    rep('match points: standing', /M\.up>0\?r\.A\+=1:M\.up<0\?r\.B\+=1:\(r\.A\+=\.5,r\.B\+=\.5\)/, () => 'M.up>0?r.A+=mw:M.up<0?r.B+=mw:(r.A+=mh,r.B+=mh)', 1, 'r.A+=mw');
    rep('match points: values', /function ti\(e,t,n\)\{let o=sa\(t\),/, () => 'function ti(e,t,n){let mw=Number(n?.matchWin??1),mh=Number(n?.matchHalf??mw/2);let o=sa(t),', 1, 'function ti(e,t,n){let mw=');
    rep('match points: total', /let l=o\*3\*2,c=l\/2\+\.5,d=l-i,/, () => 'let q=o*3*2,l=q*mw,c=l/2+Math.min(mw,mh||mw),d=q-i,', 1, 'l=q*mw');
    rep('match points: won', /s\.A>=c\?\(p="won",u="A"\):s\.B>=c\?/, () => 's.A>s.B+d*mw?(p="won",u="A"):s.B>s.A+d*mw?', 1, 's.A>s.B+d*mw');
    rep('match points: Setup', /(label:"Set amount per winner",choices:\[[\d,]+\]\.map\(e=>\[e,`\$\$\{e\}`\]\)\},)(?!\{key:"matchWin")/, x => x + '{key:"matchWin",label:"A match won is worth (front, back and overall each)",choices:[[1,"1 point"],[2,"2 points"],[3,"3 points"]]},{key:"matchHalf",label:"A match halved is worth",choices:[[.5,"\\xBD point each"],[1,"1 point each"],[1.5,"1\\xBD points each"],[0,"Nothing"]]},', 1, '{key:"matchWin"');
    rep('match points: start', /(Md=\{bill:\{)(?!matchWin)/, x => x + 'matchWin:1,matchHalf:.5,', 1, 'Md={bill:{matchWin:1');
    rep('match points: start (MGA)', /(gap:8\},sterling:\{)(?!matchWin)/, x => x + 'matchWin:1,matchHalf:.5,', 1, 'sterling:{matchWin:1');
    rep('sample shows the set-up', /t\.ev=n\.exists\?n\.data\(\):null,t\.sample=!\(t\.ev\?\.players\|\|\[\]\)\.length,t\.sample&&!t\.sx&&\(t\.sx=ni\(e\)\),/, () => 't.ev=n.exists?{...zT(),...n.data()}:null,t.sample=!(t.ev?.players||[]).length,t.sample&&!t.sx&&(t.sx=ni(e)),t.sx&&t.ev&&(t.sx.settings={...t.sx.settings||{},...t.ev.settings||{}}),', 1, 't.sx.settings={');
    rep('Setup is kept before the first player', /(l\.settings=\{\.\.\.l\.settings\|\|\{\},\.\.\.s\}\},"Setup saved\.")\)/, (x, a) => a + ',{real:!0})', 1, '"Setup saved.",{real:!0})');
    rep('and shows on the sample', /a\.ev=s,a\.sample=!\(s\.players\|\|\[\]\)\.length,(?!a\.sample&&a\.sx)/, x => x + 'a.sample&&a.sx&&(a.sx.settings={...a.sx.settings||{},...s.settings||{}}),', 1, 'a.sample&&a.sx&&(a.sx.settings=');
    rep('no second copy of the money in the notes', /\(pro shop captains; \$70, \$140 pro shop credit to each winner;[^)]*?POY 8\/3\)/, () => '(pro shop captains; its points and money are on Setup)', 1, 'its points and money are on Setup');
    rep('Setup note', /(?<!:null,)m\("p",\{class:"mut"\},'Every rule is a dropdown\./, () => 'A.cfg==="sterling"?m("p",{class:"rc-pend"},"The entry, points and prize money are this tournament\'s own set-up. Change one here and it changes on the board\'s event form, the rules sheet and the season points too, and the change is recorded."):null,m("p",{class:"mut"},\'Every rule is a dropdown.', 1, "tournament's own set-up. Change one here");
  }
  if (h !== was && !said.length) fs.writeFileSync(f, m[1] + JSON.stringify(h) + m[3]);
  console.log(app + ': ' + (said.length ? 'NOT PATCHED: ' + said.join('; ') : h === was ? 'already done' : 'patched'));
}
process.exit(bad ? 1 : 0);
