/* Le Triomphe event engine, part 3 (build-out run 3, Nov 14 2026).
   Ladies Cajun Scramble 2027: 18-hole team scramble for lady members and invited guests, net divisions,
   shotgun start, drive-count tracking, contests (closest to the pin, longest drive).
   Course data for the Red and Gold Forward tees and the ladies' handicap row are read from the club scorecard
   photo in assets/club-scorecard.jpg. Everything not published is marked "to confirm".
   Loads after events-engine-2.js; uses index.html globals (V, state, EVENTS, ETYPES, COURSE, FEATURED, render, esc, money, toast).
   Preview data only. Nothing is sent to anyone. */
(function(){
  if(typeof V==="undefined"||typeof EVENTS==="undefined") return;

  const EV={
    id:"lcs-2027", name:"Ladies Cajun Scramble", year:2027, k:"ladies", when:"June 2027 · date to confirm",
    blurb:"Le Triomphe's ladies' team scramble. Lady members bring invited guests, form teams, and play one ball as a team on every shot. Divisions by team handicap, so every team plays for prizes.",
    facts:"The club promotes the Ladies Cajun Scramble each June for lady members and invited guests (club Facebook and Instagram). Le Triomphe also hosted the LGA's 94th Louisiana Women's Amateur in 2022. Dates, team size, fee and prizes are not published online.",
    confirm:["2027 date and start time","Team size (the site assumes four ladies)","How many invited guests a member may bring, and whether guests need a GHIN Index","Tees (the site assumes Red, ladies' par 73)","Team handicap method (the site assumes 25/20/15/10% of the four course handicaps)","Minimum drives per player","Entry fee per player and what it includes (lunch, prizes, carts)","Prizes per division, plus contests","Shotgun or tee times","2026 winners for the results page"]
  };
  const ALIAS={"lcs-2026":"lcs-2027"};
  ["lcs-2027","lcs-2026"].forEach(id=>{const e=EVENTS.find(x=>x.id===id); if(e) e.built=true;});

  /* Ladies' tees from the club scorecard. Par row prints 4/5 on hole 13 and 72/73 total: ladies play 13 as a par 5. */
  const LPAR=[5,4,3,4,5,3,5,3,4, 4,3,5,5,5,4,3,4,4];
  const LSI=[5,9,15,1,11,13,3,17,7, 14,18,6,2,12,8,16,10,4];
  const TEESET={
    "Red":[424,289,92,335,403,114,457,94,340, 254,93,403,344,407,324,110,290,324],
    "Gold Forward":[319,215,103,260,333,116,373,109,241, 183,119,370,255,324,240,109,232,245]
  };
  const PAR=LPAR.reduce((a,b)=>a+b,0); /* 73 */
  const HOLES=COURSE.map((h,k)=>({n:h.n,name:h.name,p:LPAR[k],si:LSI[k]}));
  const PAR3=HOLES.filter(h=>h.p===3).map(h=>h.n);

  /* ---------- store ---------- */
  function seed(n){ let s=n; return ()=>{s=(s*9301+49297)%233280;return s/233280;}; }
  let S=null;
  function sampleTeams(size){ const r=seed(6060), out=[];
    for(let t=0;t<12;t++){ const ps=[]; for(let i=0;i<size;i++) ps.push({n:`Sample player ${t*size+i+1}`,ghin:"",idx:+(6+r()*30).toFixed(1),mem:i===0?"Member":(r()<.5?"Member":"Guest"),pay:["Card","Cash at the shop","Member account"][(t+i)%3],paid:(t+i)%6!==5});
      out.push({id:"t"+(t+1),name:`Sample team ${t+1}`,ps,sample:true}); }
    return out; }
  function sampleScores(teams){ const r=seed(313), sc={};
    teams.forEach((t,ti)=>{ const thru=[18,18,18,18,16,15,14,12,11,9,7,5][ti%12], th=teamHcp(t);
      const g=HOLES.map((h,k)=>k<thru?Math.max(2,h.p+Math.round(r()*1.7-1.05+th/40)):null);
      const d=HOLES.map((h,k)=>k<thru?Math.floor(r()*t.ps.length):null);
      sc[t.id]={g,d,attM:thru===18&&ti<2,attC:thru===18&&ti<2,ver:false}; });
    return sc; }
  function store(){ if(!S){ S={size:4,tee:"Red",cr:"",slope:"",pct:[25,20,15,10],div:2,minDrives:2,start:"Shotgun",first:"8:30 AM",gap:10,
      dates:"",fee:"",prizes:[300,200,100],ctp:PAR3.slice(0,2),ld:[5],contests:{},issued:{},sampleOn:true,lbDiv:0,lbMode:"net"};
      S.teams=sampleTeams(S.size); S.scores=sampleScores(S.teams); }
    return S; }

  /* ---------- scoring ---------- */
  function ch(idx){ const s=store(), sl=parseFloat(s.slope), cr=parseFloat(s.cr);
    if(!isNaN(sl)&&!isNaN(cr)) return Math.max(0,Math.round(idx*sl/113+(cr-PAR)));
    return Math.max(0,Math.round(idx)); }
  function teamHcp(t){ const s=S||{pct:[25,20,15,10]}; const c=t.ps.map(p=>ch(p.idx||0)).sort((a,b)=>a-b);
    const pct=s.pct.slice(0,c.length); return Math.round(c.reduce((a,v,i)=>a+v*(pct[i]||0)/100,0)*10)/10; }
  function tc(t){ const s=store(), c=s.scores[t.id]; if(!c) return {thru:0,gross:0,net:0,gPar:0,nPar:0,th:teamHcp(t)};
    let thru=0,gross=0,par=0; HOLES.forEach((h,k)=>{ const v=c.g[k]; if(v==null||isNaN(v)) return; thru++; gross+=v; par+=h.p; });
    const th=teamHcp(t), full=Math.round(th), adj=thru===18?full:Math.round(full*thru/18);
    return {thru,gross,net:gross-adj,gPar:gross-par,nPar:gross-adj-par,th,c}; }
  function divisions(){ const s=store(), arr=[...s.teams].sort((a,b)=>teamHcp(a)-teamHcp(b)), n=Math.max(1,Math.min(s.div,arr.length||1)), out=[]; let st=0;
    const names=["First","Second","Third","Fourth","Fifth","Sixth"];
    for(let f=0;f<n;f++){ const size=Math.floor(arr.length/n)+(f<arr.length%n?1:0); if(size) out.push({name:(names[f]||("Division "+(f+1)))+" division",list:arr.slice(st,st+size)}); st+=size; }
    return out; }
  function standings(d,mode){ const rows=d.list.map(t=>{ const c=tc(t); return {t,c,score:mode==="gross"?c.gPar:c.nPar,done:c.thru===18}; });
    rows.sort((a,b)=>(a.c.thru?0:1)-(b.c.thru?0:1)||a.score-b.score||b.c.thru-a.c.thru);
    let place=0,last=null; rows.forEach((r,i)=>{ if(r.score!==last){place=i+1;last=r.score;} r.place=place; });
    rows.forEach(r=>r.tie=rows.filter(o=>o.place===r.place).length>1); return rows; }
  const tp=n=>n===0?"E":(n>0?"+"+n:String(n));
  /* shotgun: two teams per starting hole (A and B); B keeps A's card and A keeps B's */
  function starts(){ const s=store(), all=[]; divisions().forEach(d=>d.list.forEach(t=>all.push({t,d:d.name})));
    const out=[]; all.forEach((x,i)=>{ const slot=Math.floor(i/2), side=i%2?"B":"A";
      let when=s.first, hole;
      if(s.start==="Shotgun"){ hole="#"+((slot%18)+1)+(slot>=18?" (second wave)":""); }
      else { const m=/^(\d+):(\d+)\s*(AM|PM)$/i.exec(s.first)||[0,8,30,"AM"]; let mins=(+m[1]%12+(m[3].toUpperCase()==="PM"?12:0))*60+ +m[2]+slot*s.gap;
        let h=Math.floor(mins/60),mm=mins%60,ap=h>=12?"PM":"AM"; h=h%12||12; when=`${h}:${String(mm).padStart(2,"0")} ${ap}`; hole="#1"; }
      out.push({...x,slot,side,when,hole}); });
    return out; }
  function markerOf(t){ const st=starts(), me=st.find(x=>x.t===t); if(!me) return null; const o=st.find(x=>x.slot===me.slot&&x.t!==t); return o?o.t:null; }
  function driveCounts(t){ const c=(store().scores[t.id]||{}).d||[]; return t.ps.map((p,i)=>c.filter(v=>v===i).length); }

  /* ---------- routing ---------- */
  const PUB=[["","Event"],["rules","Format & rules"],["enter","Enter a team"],["divisions","Divisions"],["tees","Starting holes"],["board","Leaderboard"],["card","Scorecard"],["contests","Contests"],["results","Results"],["sponsors","Sponsors"],["photos","Photos"]];
  const ADM=[["a-setup","Setup"],["a-teams","Teams"],["a-divs","Division builder"],["a-starts","Start sheet"],["a-scores","Scores"],["a-prizes","Prizes & contests"],["a-msg","Messages"]];
  const isAdmin=()=>state.role==="admin";
  const href=sub=>"#event-"+EV.id+(sub?"~"+sub:"");
  const prevStub=V.eventStub;
  V.eventStub=raw=>{ const [rid,sub0]=raw.split("~"); const sub=sub0||"";
    if(rid!==EV.id&&!ALIAS[rid]) return prevStub(raw);
    if(sub.startsWith("a-")&&!isAdmin()) return shell(rid,sub,`<section class="card"><h2>Admins only</h2><p>Admin pages open on their own when an event admin visits from their Birdie Board Solutions login. Nothing else to sign in to.</p></section>`);
    const page=(P[sub]||P[""])();
    queueMicrotask(()=>wire(sub));
    return shell(rid,sub,page); };
  function shell(rid,sub,page){ const T=ETYPES[EV.k], adm=sub.startsWith("a-")&&isAdmin();
    const tabs=(adm?ADM:PUB).map(([k,l])=>`<a href="${href(k)}" ${k===sub?'aria-current="page"':""}>${l}</a>`).join("");
    return `<section class="evhead" style="--c:${T.c}"><div class="evtop"><span class="evic" aria-hidden="true">${T.i}</span><div><div class="eyebrow" style="color:var(--gold)"><a href="#calendar" style="color:inherit">Club calendar</a> · ${EV.year}</div>
      <h1>${esc(EV.name)}</h1><div class="row" style="margin-top:4px"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="chip wait">June · date to confirm</span>${rid!==EV.id?`<span class="chip no">Showing 2027 · 2026 held</span>`:""}</div></div></div>
      <nav class="evtabs" aria-label="${esc(EV.name)} sections">${tabs}${isAdmin()?`<a class="adm" href="${href(adm?"":"a-setup")}">${adm?"Player view":"Admin desk"}</a>`:""}</nav></section>
      ${rid!==EV.id?`<section class="card small"><b>2026 Ladies Cajun Scramble:</b> held in June (club post). Winners go on the results page once the golf shop shares them.</section>`:""}${page}`; }
  function courseTable(){ const s=store(), y=TEESET[s.tee]||TEESET.Red, out=y.slice(0,9).reduce((a,b)=>a+b,0), inn=y.slice(9).reduce((a,b)=>a+b,0);
    return `<div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${HOLES.map(h=>`<th class="hn">${h.n}</th>`).join("")}<th class="hn">Tot</th></tr></thead><tbody>
    <tr><td>Name</td>${HOLES.map(h=>`<td class="small">${esc(h.name)}</td>`).join("")}<td></td></tr>
    <tr><td>${esc(s.tee)} yards</td>${y.map(v=>`<td>${v}</td>`).join("")}<td>${(out+inn).toLocaleString()}</td></tr>
    <tr><td>Ladies' par</td>${HOLES.map(h=>`<td>${h.p}</td>`).join("")}<td>${PAR}</td></tr>
    <tr><td>Ladies' handicap</td>${HOLES.map(h=>`<td>${h.si}</td>`).join("")}<td></td></tr></tbody></table></div>`; }

  /* ---------- public pages ---------- */
  const P={};
  P[""]=()=>{ const s=store(), d=divisions(), y=TEESET[s.tee]||TEESET.Red;
    return `<div class="grid2"><section class="card"><div class="eyebrow">Ladies' golf at Le Triomphe</div><h2>${esc(EV.name)} ${EV.year}</h2><p>${esc(EV.blurb)}</p>
      <div class="row" style="margin-top:10px"><a class="btn gold" href="${href("enter")}">Enter a team</a><a class="btn ghost" href="${href("board")}">Live leaderboard</a></div>
      <p class="small muted" style="margin-top:10px">${esc(EV.facts)}</p></section>
      <section class="card"><h3>At a glance</h3><table class="small"><tbody>
      <tr><th>Date</th><td><span class="tbd">To confirm</span> June 2027 ${esc(s.dates)}</td></tr>
      <tr><th>Format</th><td>${s.size}-lady scramble, 18 holes, net divisions <span class="tbd">to confirm</span></td></tr>
      <tr><th>Who plays</th><td>Lady members and invited guests</td></tr>
      <tr><th>Start</th><td>${esc(s.start)}, ${esc(s.first)} <span class="tbd">to confirm</span></td></tr>
      <tr><th>Tees</th><td>${esc(s.tee)}, ${y.reduce((a,b)=>a+b,0).toLocaleString()} yds, ladies' par ${PAR}</td></tr>
      <tr><th>Divisions</th><td>${d.length}, set by team handicap</td></tr>
      <tr><th>Entry fee</th><td><span class="tbd">To confirm</span> per player: card, cash at the golf shop, or member account</td></tr>
      <tr><th>Contests</th><td>Closest to the pin on #${s.ctp.join(", #")} · longest drive on #${s.ld.join(", #")}</td></tr></tbody></table></section></div>
      <section class="card"><h3>${esc(d[0]?d[0].name:"Leaderboard")} right now</h3><p class="small muted">Sample teams shown so you can see how the board works. Real teams replace them when entries open.</p>${d[0]?table(d[0],"net",false,5):""}</section>`; };
  P.rules=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Format and rules</div><h2>How the scramble is played</h2><ul>
    <li>Teams of ${s.size}. Everyone tees off; the team picks the best shot, and every player plays her next shot from there (within one club-length, no closer to the hole). Repeat until the ball is holed.</li>
    <li>One team score per hole. On the green, mark the chosen spot and each player putts from it.</li>
    <li><b>Drives</b>: each player's drive must be used at least ${s.minDrives} times <span class="tbd">to confirm</span>. The scorecard counts drives used for you.</li>
    <li><b>Team handicap</b>: course handicaps from lowest to highest × ${s.pct.slice(0,s.size).join("% / ")}% , added together <span class="tbd">to confirm</span>. Net score = team gross minus team handicap.</li>
    <li>Teams are placed in ${s.div} divisions by team handicap, so every team plays teams of similar ability. Prizes in each division.</li>
    <li>${s.start==="Shotgun"?"Shotgun start: two teams on each starting hole. Each team keeps the other team's card.":"Tee times off #1. The other team in your time slot keeps your card."} Scores are entered and attested digitally, then verified by the committee.</li>
    <li>Ties: card-off from the last six holes, then last three, then the 18th <span class="tbd">to confirm</span>.</li></ul>
    <p class="small"><span class="tbd">To confirm with the golf shop</span> ${EV.confirm.map(esc).join(" · ")}.</p></section>
    <section class="card"><h3>The course for this event</h3><p class="small muted">${esc(s.tee)} tees, ladies' par and handicap rows from the Le Triomphe scorecard. Ladies play #13 Gator's Jaw as a par 5. Course rating and slope for the ${esc(s.tee)} tees: <span class="tbd">to confirm</span>.</p>${courseTable()}</section>`; };
  P.enter=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">${esc(EV.name)} ${EV.year}</div><h2>Enter your team</h2>
    <p class="small muted">Preview form. Entries stay on this screen and are not sent anywhere. GHIN is just a handicap number, not a login. Single players can enter too; the golf shop places them on a team.</p>
    <form id="lsReg" style="margin-top:12px;display:grid;gap:12px"><div class="f"><div><label for="lsTN">Team name (optional)</label><input id="lsTN" type="text"></div></div>
    <div class="grid2">${Array.from({length:s.size},(_,i)=>`<fieldset><legend>Player ${i+1}${i===0?" (captain, member)":""}</legend><div class="f">
      <div><label for="lsN${i}">Full name</label><input id="lsN${i}" type="text" ${i===0?"required":""}></div>
      <div><label for="lsG${i}">GHIN number</label><input id="lsG${i}" type="text" inputmode="numeric"></div>
      <div><label for="lsI${i}">Handicap Index</label><input id="lsI${i}" type="number" step="0.1" placeholder="from GHIN"></div>
      <div><label for="lsM${i}">Member or guest</label><select id="lsM${i}">${i===0?"<option>Member</option>":"<option>Member</option><option>Invited guest</option>"}</select></div></div></fieldset>`).join("")}</div>
    <div class="grid2"><fieldset><legend>Payment</legend><p class="small">Entry fee: <span class="tbd">to confirm</span> per player</p>
      <label class="check"><input type="radio" name="lspay" value="Card" checked> Pay by card</label>
      <label class="check"><input type="radio" name="lspay" value="Cash at the shop"> Pay cash or check at the golf shop</label>
      <label class="check"><input type="radio" name="lspay" value="Member account"> Charge to the captain's member account</label></fieldset>
    <fieldset><legend>Extras</legend><label class="check"><input type="checkbox" id="lsLunch" checked> Staying for lunch and awards</label>
      <label for="lsNote">Note to the golf shop</label><textarea id="lsNote" style="min-height:70px" placeholder="Cart requests, guest details, a player who needs a team"></textarea>
      <div class="row" style="margin-top:10px"><button class="btn gold" type="submit">Submit team entry</button></div><p class="small muted" id="lsOut" aria-live="polite"></p></fieldset></div></form></section>`; };
  function divPosters(admin){ return `<div class="grid3">${divisions().map(d=>`<section class="poster"><h3>${d.name}</h3><p class="small muted" style="padding:6px 12px 0">${d.list.length} teams${d.list.length?` · team handicap ${teamHcp(d.list[0]).toFixed(1)} to ${teamHcp(d.list[d.list.length-1]).toFixed(1)}`:""}</p><div class="tw"><table><thead><tr><th>Team</th><th class="r">Team hcp</th></tr></thead><tbody>${d.list.map(t=>`<tr><td><b>${esc(t.name)}</b><div class="small muted">${t.ps.map(p=>esc(p.n)).join(" · ")}</div></td><td class="r">${teamHcp(t).toFixed(1)}</td></tr>`).join("")}</tbody></table></div></section>`).join("")}</div>`; }
  P.divisions=()=>`<section class="card"><div class="eyebrow">Divisions</div><h2>Divisions by team handicap</h2><p class="small muted">Set when entries close: teams are sorted by team handicap (lowest in the First division) and split evenly. Sample teams shown.</p></section>${divPosters(false)}`;
  function startTable(){ return `<div class="tw"><table><thead><tr><th>Start</th><th>Hole</th><th>Team</th><th>Players</th><th>Keeps the card of</th></tr></thead><tbody>
    ${starts().map(x=>{const m=markerOf(x.t);return `<tr><td>${esc(x.when)}</td><td>${esc(x.hole)}${x.side}</td><td><b>${esc(x.t.name)}</b><div class="small muted">${esc(x.d)}</div></td><td class="small">${x.t.ps.map(p=>esc(p.n)).join(" · ")}</td><td>${m?esc(m.name):'<span class="chip wait">Odd team: shop keeps card</span>'}</td></tr>`;}).join("")}</tbody></table></div>`; }
  P.tees=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Starting holes</div><h2>${s.start==="Shotgun"?"Shotgun starting holes":"Tee times"}</h2><p class="small muted">${s.start==="Shotgun"?`All teams start at ${esc(s.first)}. Two teams share each starting hole (A and B) and keep each other's card.`:"Teams paired by time slot keep each other's card."} Sample teams shown.</p>${startTable()}</section>`; };
  function table(d,mode,prizes,limit){ const s=store(); let rows=standings(d,mode); if(limit) rows=rows.slice(0,limit);
    return `<div class="tw"><table><thead><tr><th>Pos</th><th>Team</th><th class="r">Gross</th><th class="r">Team hcp</th><th class="r">Net</th><th class="r">To par</th><th class="r">Thru</th>${prizes?'<th class="r">Prize</th>':""}</tr></thead><tbody>
    ${rows.map(r=>`<tr class="${r.place===1&&r.c.thru?"p1":""}"><td class="place">${r.c.thru?(r.tie?"T":"")+r.place:"–"}</td><td class="team"><b>${esc(r.t.name)}</b><span class="small muted lsps">${r.t.ps.map(p=>esc(p.n)).join(" · ")}</span></td><td class="r">${r.c.thru?r.c.gross:"–"}</td><td class="r">${r.c.th.toFixed(1)}</td><td class="r"><b>${r.c.thru?r.c.net:"–"}</b></td><td class="r"><b>${r.c.thru?tp(r.score):"–"}</b></td><td class="r">${r.done?"F":r.c.thru||"–"}</td>${prizes?`<td class="r prize">${r.done&&!r.tie&&r.place<=s.prizes.length&&mode==="net"?money(s.prizes[r.place-1]):(r.done&&r.tie&&r.place<=s.prizes.length&&mode==="net"?"tie: card-off":"")}</td>`:""}</tr>`).join("")}</tbody></table></div>`; }
  P.board=()=>{ const s=store(), d=divisions(), f=Math.min(s.lbDiv,d.length-1);
    return `<section class="card"><div class="eyebrow">Live leaderboard</div><h2>Leaderboard by division</h2><p class="small muted">Net decides prizes; gross is shown for bragging rights. Places update as cards are attested. Sample scores, mid-round. Net to par is prorated for holes played.</p>
    <div class="row" style="margin-top:8px"><div class="seg" role="group" aria-label="Division" style="flex-wrap:wrap">${d.map((x,i)=>`<button type="button" data-lsd="${i}" aria-pressed="${f===i}">${x.name.replace(" division","")}</button>`).join("")}</div>
    <div class="seg" role="group" aria-label="Scoring">${[["net","Net"],["gross","Gross"]].map(([k,l])=>`<button type="button" data-lsm="${k}" aria-pressed="${s.lbMode===k}">${l}</button>`).join("")}</div></div></section>
    <section class="poster"><h3>${d[f].name} · ${s.lbMode}</h3>${table(d[f],s.lbMode,true)}<p class="small muted" style="padding:8px 12px">Division prizes (preview): ${s.prizes.map((p,i)=>ord(i+1)+" "+money(p)).join(" · ")} per team, golf shop credit <span class="tbd">to confirm</span>.</p></section>`; };
  let sel=null;
  P.card=()=>{ const s=store(); if(!s.teams.length) return `<section class="card"><p>No teams yet.</p></section>`;
    const t=s.teams.find(x=>x.id===sel)||s.teams[0]; sel=t.id;
    const c=s.scores[t.id]=s.scores[t.id]||{g:Array(18).fill(null),d:Array(18).fill(null),attM:false,attC:false,ver:false};
    const calc=tc(t), mk=markerOf(t), dc=driveCounts(t), left=18-calc.thru;
    return `<section class="card"><div class="eyebrow">Digital scorecard</div><h2>Keep the card for the other team</h2>
    <p class="small muted">One team score per hole, plus whose drive the team used. Scores are entered and attested digitally: the marker attests, then the team captain attests, and the card goes to the committee.</p>
    <div class="row small" style="margin:8px 0"><label for="lsT" style="margin:0">Team</label><select id="lsT" style="max-width:260px">${s.teams.map(x=>`<option value="${x.id}" ${x.id===t.id?"selected":""}>${esc(x.name)}</option>`).join("")}</select></div>
    <p class="small">Marker: <b>${mk?esc(mk.name):"golf shop"}</b> · Team handicap ${calc.th.toFixed(1)} · Captain ${esc(t.ps[0].n)}</p>
    <div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${HOLES.map(h=>`<th class="hn">${h.n}</th>`).join("")}<th class="hn">Tot</th></tr></thead><tbody>
    <tr><td>Ladies' par</td>${HOLES.map(h=>`<td>${h.p}</td>`).join("")}<td>${PAR}</td></tr>
    <tr class="team"><td class="team">Team score</td>${HOLES.map((h,k)=>`<td><input aria-label="Team score hole ${h.n}" data-lsg="${k}" inputmode="numeric" maxlength="2" value="${c.g[k]??""}" ${c.ver?"disabled":""}></td>`).join("")}<td class="team">${calc.gross||""}</td></tr>
    <tr><td>Drive used</td>${HOLES.map((h,k)=>`<td><select aria-label="Drive used on hole ${h.n}" data-lsdr="${k}" style="width:3.2em;padding:1px" ${c.ver?"disabled":""}><option value="">–</option>${t.ps.map((p,i)=>`<option value="${i}" ${c.d[k]===i?"selected":""}>${i+1}</option>`).join("")}</select></td>`).join("")}<td></td></tr></tbody></table></div>
    <div class="row small" style="margin-top:8px">${t.ps.map((p,i)=>{ const need=Math.max(0,s.minDrives-dc[i]); return `<span class="chip ${need===0?"ok":need>left?"no":"wait"}">${i+1}. ${esc(p.n.replace("Sample player","P"))}: ${dc[i]} drive${dc[i]===1?"":"s"}${need?` · needs ${need}`:""}</span>`;}).join(" ")}</div>
    ${t.ps.some((p,i)=>s.minDrives-dc[i]>left)?`<p class="small" style="color:var(--bad)">A player can no longer reach ${s.minDrives} drives. The committee will see this when it verifies the card.</p>`:""}
    <div class="row" style="margin-top:10px"><button class="btn" type="button" id="lsM" ${c.attM?"disabled":""}>Marker attest</button><button class="btn" type="button" id="lsC" ${c.attC?"disabled":""}>Captain attest</button>
    ${c.attM?'<span class="chip ok">Marker attested</span>':'<span class="chip wait">Marker</span>'} ${c.attC?'<span class="chip ok">Captain attested</span>':'<span class="chip wait">Captain</span>'} ${c.ver?'<span class="chip gold">Verified by committee</span>':c.attM&&c.attC?'<span class="chip gold">With the committee</span>':""}</div>
    <p class="small muted" style="margin-top:6px">Thru ${calc.thru} · gross ${calc.gross||0} (${tp(calc.gPar||0)}) · net ${calc.net||0} (${tp(calc.nPar||0)}).</p></section>`; };
  function contestRows(admin){ const s=store(), list=[...s.ctp.map(h=>({k:"ctp-"+h,l:`Closest to the pin · #${h} ${esc(HOLES[h-1].name)}`})),...s.ld.map(h=>({k:"ld-"+h,l:`Longest drive · #${h} ${esc(HOLES[h-1].name)}`}))];
    return `<div class="tw"><table><thead><tr><th>Contest</th><th>Winner</th>${admin?"<th>Prize issued</th>":""}</tr></thead><tbody>${list.map(x=>`<tr><td>${x.l}</td><td>${admin?`<input type="text" data-lsc="${x.k}" value="${esc(s.contests[x.k]||"")}" placeholder="Winner's name" aria-label="Winner for ${x.l}">`:(s.contests[x.k]?esc(s.contests[x.k]):'<span class="muted">Posts during the round</span>')}</td>${admin?`<td><label class="check"><input type="checkbox" data-lsci="${x.k}" ${s.issued[x.k]?"checked":""}> Issued</label></td>`:""}</tr>`).join("")}</tbody></table></div>`; }
  P.contests=()=>`<section class="card"><div class="eyebrow">Contests</div><h2>On-course contests</h2><p class="small muted">Measured on the course and posted here by the golf shop. Holes and prizes <span class="tbd">to confirm</span>.</p>${contestRows(false)}</section>`;
  P.results=()=>{ const s=store(), all=s.teams.length&&s.teams.every(t=>(s.scores[t.id]||{}).ver);
    return `<section class="card"><div class="eyebrow">Results</div><h2>${esc(EV.name)} results</h2><p>${all?"Final results, verified by the committee.":"Final results post here on their own once the committee verifies every card."}</p></section>
    ${all?`<div class="grid3">${divisions().map(d=>`<section class="poster"><h3>${d.name}</h3>${table(d,"net",true,3)}</section>`).join("")}</div>`:""}
    <section class="card"><h3>Past winners</h3><table class="small"><tbody><tr><th>2026</th><td><span class="tbd">To add</span> (June 2026; names from the golf shop)</td></tr><tr><th>Earlier years</th><td><span class="tbd">To add</span></td></tr></tbody></table></section>`; };
  P.sponsors=()=>`<section class="card"><div class="eyebrow">Sponsors</div><h2>Thank you to our sponsors</h2><p class="small muted">Ladies Cajun Scramble sponsors to be confirmed by the club.</p></section>
    <div class="grid3"><div class="sp bb"><div><div class="eyebrow">Technology sponsor</div><b style="font-size:1.15rem;color:var(--green-deep)">Birdie Board Solutions</b><p class="small muted">Entries, divisions, live scoring and results</p></div></div>
    ${[["Presenting sponsor","Name on the event page and awards"],["Lunch sponsor","Awards lunch in the clubhouse"],["Contest sponsor","Closest to the pin and longest drive"],["Hole sponsor","18 holes, Firefox to Triumph"]].map(([a,b])=>`<div class="sp"><div><div class="eyebrow">${a}</div><b>Available</b><p class="small muted">${b}</p></div></div>`).join("")}</div>`;
  P.photos=()=>`<section class="card"><div class="eyebrow">Photos</div><h2>Photos</h2><p class="small muted">Players add photos from their phones during the scramble. Course photos below until the club shares event photos.</p></section>
    <div class="gal"><figure><img src="assets/course-tee-view.jpg" alt="Tee view at Le Triomphe"><figcaption>The Robert Trent Jones Jr. course</figcaption></figure>
    <figure><img src="assets/course-clubhouse-view.jpg" alt="Fairway toward the Le Triomphe clubhouse"><figcaption>Lunch and awards in the clubhouse</figcaption></figure>
    <figure><img src="assets/club-scorecard.jpg" alt="Le Triomphe scorecard showing the Red tees and ladies' handicap row"><figcaption>Red tees and the ladies' handicap row</figcaption></figure></div>`;

  /* ---------- admin ---------- */
  function msg(key){ const n=EV.name;
    const D={setup:["All lady members",`Save the date: the ${EV.year} ${n} is [DATE] at Le Triomphe. Build your team of ${store().size} and invite your guests. Sign-up opens [OPEN DATE].`,`Save the date: ${EV.year} ${n}`,`Hello ladies,\n\nThe ${EV.year} ${n} is set for [DATE], ${store().start.toLowerCase()} at [TIME]. Build a team of ${store().size} (members and invited guests) and enter on the club event page. Single players are welcome; we will place you on a team.\n\nPay by card, cash at the golf shop, or charge your member account. Lunch and awards follow in the clubhouse.\n\nLe Triomphe Golf Shop · [phone redacted]`],
      teams:["Teams missing a player, GHIN or payment",`${n}: your team entry still needs [MISSING ITEM]. Finish it on the event page or call the golf shop at [phone redacted].`,`Your ${n} entry needs one more thing`,`Hello [CAPTAIN],\n\nYour team entry for the ${n} is almost complete. We still need: [MISSING ITEM].\n\nThank you,\nLe Triomphe Golf Shop`],
      divs:["All entered teams",`${n} divisions are posted. Your team is in the [DIVISION] division. Check the event page for your starting hole.`,`${n} divisions are posted`,`Hello,\n\nDivisions for the ${n} are set by team handicap. Your team, [TEAM], is in the [DIVISION] division with [COUNT] teams.\n\nLe Triomphe Golf Shop`],
      starts:["All entered teams",`${n}: your team starts on hole [HOLE] at [TIME]. Please be at your cart 15 minutes early. You keep the card for [OTHER TEAM].`,`Your ${n} starting hole`,`Hello,\n\nYour team starts on hole [HOLE] at [TIME]. Carts leave the clubhouse 15 minutes before the start.\n\nYou keep the card for [OTHER TEAM], and they keep yours. Cards are entered and attested on your phone before you leave the course.\n\nLe Triomphe Golf Shop`],
      scores:["Teams with a card not attested",`${n}: your card still needs [MARKER/CAPTAIN] attest. Open the event page and tap Attest before lunch.`,`Please attest your ${n} card`,`Hello,\n\nYour team card is entered but still needs attest from [MARKER/CAPTAIN]. Open the event page, check the scores, and tap Attest. The committee verifies cards after both sides attest.\n\nLe Triomphe Golf Shop`],
      prizes:["Prize and contest winners",`Congratulations! Your team finished [PLACE] in the [DIVISION] division of the ${n}. Your [PRIZE] is ready at the golf shop.`,`Your ${n} prize is ready`,`Congratulations,\n\n[TEAM] finished [PLACE] in the [DIVISION] division at the ${n}. Your [PRIZE] is ready at the golf shop.\n\nContest winners: [CONTESTS].\n\nThank you for playing,\nLe Triomphe Golf Shop`],
      msg:["Everyone in the event",`${n} update: [MESSAGE]`,`${n} update`,`Hello ladies,\n\n[MESSAGE]\n\nLe Triomphe Golf Shop · [phone redacted]`]}[key];
    const k="lcs-"+key;
    return `<section class="card msg"><div class="eyebrow">Group text and email</div><h3>Auto-drafted message</h3><p class="small muted">To: ${esc(D[0])}. Edit the brackets, then copy. Nothing is sent from this page.</p>
    <div class="grid2"><div><label for="sms-${k}">Text message</label><textarea id="sms-${k}" style="min-height:96px">${esc(D[1])}</textarea><button class="btn sm" type="button" data-copy="sms-${k}">Copy text</button></div>
    <div><label for="em-${k}">Email</label><input id="ems-${k}" type="text" value="${esc(D[2])}" aria-label="Email subject" style="margin-bottom:6px"><textarea id="em-${k}">${esc(D[3])}</textarea><button class="btn sm" type="button" data-copy="em-${k}" data-subj="ems-${k}">Copy email</button></div></div></section>`; }
  P["a-setup"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Setup</div><h2>${EV.year} ${esc(EV.name)}</h2>
    <form class="f" style="margin-top:10px">
     <div><label for="lsD">Date</label><input id="lsD" type="text" placeholder="To confirm (June)" value="${esc(s.dates)}"></div>
     <div><label for="lsSz">Team size</label><select id="lsSz">${[2,3,4].map(n=>`<option ${s.size===n?"selected":""}>${n}</option>`).join("")}</select></div>
     <div><label for="lsTee">Tees</label><select id="lsTee">${Object.keys(TEESET).map(x=>`<option ${s.tee===x?"selected":""}>${x}</option>`).join("")}</select></div>
     <div><label for="lsCR">Course rating (ladies)</label><input id="lsCR" type="text" placeholder="To confirm" value="${esc(s.cr)}"></div>
     <div><label for="lsSl">Slope (ladies)</label><input id="lsSl" type="text" placeholder="To confirm" value="${esc(s.slope)}"></div>
     <div><label for="lsPct">Team handicap % (low to high)</label><input id="lsPct" type="text" value="${s.pct.join(", ")}"></div>
     <div><label for="lsDv">Divisions</label><input id="lsDv" type="number" min="1" max="6" value="${s.div}"></div>
     <div><label for="lsMd">Minimum drives per player</label><input id="lsMd" type="number" min="0" max="9" value="${s.minDrives}"></div>
     <div><label for="lsSt">Start type</label><select id="lsSt">${["Shotgun","Tee times"].map(x=>`<option ${s.start===x?"selected":""}>${x}</option>`).join("")}</select></div>
     <div><label for="lsFt">Start time</label><input id="lsFt" type="text" value="${esc(s.first)}"></div>
     <div><label for="lsFee">Entry fee per player</label><input id="lsFee" type="text" placeholder="To confirm" value="${esc(s.fee)}"></div>
     <div><label for="lsPz">Division prizes (1st, 2nd, 3rd)</label><input id="lsPz" type="text" value="${s.prizes.join(", ")}"></div>
     <div><label for="lsCtp">Closest-to-pin holes</label><input id="lsCtp" type="text" value="${s.ctp.join(", ")}"></div>
     <div><label for="lsLd">Longest-drive holes</label><input id="lsLd" type="text" value="${s.ld.join(", ")}"></div>
    </form><p class="small muted" style="margin-top:6px">Without a rating and slope, course handicap equals Handicap Index. Par-3 holes for ladies: #${PAR3.join(", #")}.</p>
    <div class="row" style="margin-top:10px"><button class="btn" type="button" id="lsSave">Save setup</button><span class="small muted">Status: <span class="chip wait">Draft · waiting on golf shop details</span></span></div></section>${msg("setup")}`; };
  P["a-teams"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Teams</div><h2>Team list</h2>
    <div class="row" style="margin:8px 0"><button class="btn sm" type="button" id="ltAdd">Add team</button><button class="btn sm ghost" type="button" id="ltSample">${s.sampleOn?"Clear sample teams":"Load sample teams"}</button><span class="small muted">${s.teams.length} teams · ${s.teams.reduce((a,t)=>a+t.ps.length,0)} players · ${s.teams.reduce((a,t)=>a+t.ps.filter(p=>p.paid).length,0)} paid · ${s.teams.reduce((a,t)=>a+t.ps.filter(p=>p.mem!=="Member").length,0)} guests</span></div>
    <div class="tw"><table><thead><tr><th>Team</th><th>Player</th><th>Member / guest</th><th class="r">Index</th><th>Payment</th><th>Paid</th></tr></thead><tbody>
    ${s.teams.map((t,ti)=>t.ps.map((p,pi)=>`<tr>${pi===0?`<td rowspan="${t.ps.length}"><b>${esc(t.name)}</b>${t.sample?' <span class="chip no">sample</span>':""}<div class="small muted">Team hcp ${teamHcp(t).toFixed(1)}</div></td>`:""}<td>${esc(p.n)}</td><td>${esc(p.mem)}</td><td class="r"><input type="number" step="0.1" style="width:70px" data-lti="${ti}-${pi}" value="${p.idx??""}" aria-label="Index for ${esc(p.n)}"></td><td>${esc(p.pay)}</td><td><input type="checkbox" data-ltp="${ti}-${pi}" ${p.paid?"checked":""} aria-label="Paid"></td></tr>`).join("")).join("")}</tbody></table></div></section>${msg("teams")}`; };
  P["a-divs"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Division builder</div><h2>Divisions by team handicap</h2>
    <div class="row"><label for="ldN" style="margin:0">Divisions</label><input id="ldN" type="number" min="1" max="6" value="${s.div}" style="width:80px"><span class="small muted">Team handicap = ${s.pct.slice(0,s.size).join("/")}% of the players' course handicaps, low to high.</span></div></section>${divPosters(true)}${msg("divs")}`; };
  P["a-starts"]=()=>`<section class="card"><div class="eyebrow">Admin · Start sheet</div><h2>Start sheet</h2><p class="small muted">${store().start==="Shotgun"?"Two teams per starting hole, in division order. Holes past 18 go to a second wave.":"Tee times off #1 in division order."} Change the start in Setup.</p>${startTable()}</section>${msg("starts")}`;
  P["a-scores"]=()=>{ const s=store(); const rows=s.teams.map(t=>{ const c=tc(t), x=c.c||{}, dc=driveCounts(t), short=t.ps.some((p,i)=>dc[i]<s.minDrives);
      return `<tr><td><b>${esc(t.name)}</b></td><td class="r">${c.thru||"–"}</td><td class="r"><b>${c.gross||"–"}</b></td><td class="r">${c.thru?c.net:"–"}</td><td>${c.thru===18?(short?'<span class="chip no">Drive minimum short</span>':'<span class="chip ok">Drives OK</span>'):'<span class="chip no">In play</span>'}</td><td>${x.attM?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.attC?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.ver?'<span class="chip ok">Verified</span>':(x.attM&&x.attC&&c.thru===18?`<button class="btn sm" type="button" data-lsv="${t.id}">Verify</button>`:'<span class="chip no">Not ready</span>')}</td></tr>`; }).join("");
    return `<section class="card"><div class="eyebrow">Admin · Scores</div><h2>Cards and committee verification</h2><p class="small muted">Verify a card when all 18 holes are in and both the marker and the captain have attested. The drives column flags a player under the minimum.</p>
    <div class="row" style="margin:6px 0"><button class="btn sm ghost" type="button" id="lsSim">Finish sample round (demo)</button><button class="btn sm ghost" type="button" id="lsVer">Verify all ready cards</button></div>
    <div class="tw"><table><thead><tr><th>Team</th><th class="r">Thru</th><th class="r">Gross</th><th class="r">Net</th><th>Drives</th><th>Marker</th><th>Captain</th><th>Committee</th></tr></thead><tbody>${rows}</tbody></table></div></section>${msg("scores")}`; };
  P["a-prizes"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Prizes and contests</div><h2>Prizes</h2><p class="small muted">Division prizes per team (preview, set in Setup): ${s.prizes.map(money).join(" · ")}. Paid on finished, untied net places.</p></section>
    <div class="grid3">${divisions().map((d,di)=>{ const st=standings(d,"net").filter(r=>r.place<=s.prizes.length&&r.c.thru); return `<section class="poster"><h3>${d.name}</h3><div class="tw"><table><tbody>${st.map(r=>`<tr><td class="place">${r.tie?"T":""}${r.place}</td><td>${esc(r.t.name)}</td><td class="r prize">${r.done&&!r.tie?money(s.prizes[r.place-1]):"pending"}</td><td><label class="check"><input type="checkbox" data-lsci="${di}-${r.t.id}" ${s.issued[di+"-"+r.t.id]?"checked":""}> Issued</label></td></tr>`).join("")||'<tr><td class="muted">No finished cards yet.</td></tr>'}</tbody></table></div></section>`;}).join("")}</div>
    <section class="card"><h3>Contest winners</h3><p class="small muted">Type the winner as the golf shop measures it. It shows on the public Contests page right away (on this screen).</p>${contestRows(true)}</section>${msg("prizes")}`; };
  P["a-msg"]=()=>`<section class="card"><div class="eyebrow">Admin · Messages</div><h2>Group text and email</h2><p class="small muted">Every admin page has its own drafted message. Use this one for updates (weather, cart assignments, lunch time). Copy only; nothing sends.</p></section>${msg("msg")}`;
  const ord=n=>n+(["th","st","nd","rd"][(n%100>10&&n%100<14)?0:(n%10<4?n%10:0)]||"th");

  /* ---------- wiring ---------- */
  function wire(sub){ const s=store(), $$=q=>document.querySelectorAll(q), g=q=>document.querySelector(q);
    $$("[data-lsd]").forEach(b=>b.onclick=()=>{s.lbDiv=+b.dataset.lsd;render();});
    $$("[data-lsm]").forEach(b=>b.onclick=()=>{s.lbMode=b.dataset.lsm;render();});
    if(sub==="enter"&&g("#lsReg")) g("#lsReg").addEventListener("submit",e=>{e.preventDefault();
      const ps=[]; for(let i=0;i<s.size;i++){ const n=(g("#lsN"+i).value||"").trim(); if(!n) continue; ps.push({n,ghin:g("#lsG"+i).value.trim(),idx:parseFloat(g("#lsI"+i).value)||0,mem:g("#lsM"+i).value==="Member"?"Member":"Guest",pay:(g('input[name="lspay"]:checked')||{}).value||"Card",paid:false}); }
      if(!ps.length) return; const name=g("#lsTN").value.trim()||(ps[0].n.split(" ").pop()+" team");
      const t={id:"n"+Date.now(),name,ps}; s.teams.push(t); const d=divisions().find(x=>x.list.includes(t));
      g("#lsOut").textContent=`Preview only: ${name} (${ps.length} player${ps.length>1?"s":""}, team handicap ${teamHcp(t).toFixed(1)}) added to this screen's team list${d?`, ${d.name}`:""}. Payment: ${ps[0].pay}. Nothing was sent.`; });
    if(sub==="card"&&g("#lsT")){ g("#lsT").onchange=e=>{sel=e.target.value;render();};
      const c=s.scores[sel];
      $$("[data-lsg]").forEach(i=>i.onchange=()=>{ const v=parseInt(i.value); c.g[+i.dataset.lsg]=isNaN(v)?null:v; c.attM=c.attC=false; render(); });
      $$("[data-lsdr]").forEach(i=>i.onchange=()=>{ c.d[+i.dataset.lsdr]=i.value===""?null:+i.value; render(); });
      g("#lsM").onclick=()=>{c.attM=true;render();}; g("#lsC").onclick=()=>{c.attC=true;render();}; }
    if(!isAdmin()) return;
    const nums=v=>v.split(/[,\s]+/).map(Number).filter(n=>!isNaN(n)&&n>0);
    if(sub==="a-setup") g("#lsSave").onclick=()=>{ s.dates=g("#lsD").value; const sz=+g("#lsSz").value; s.tee=g("#lsTee").value; s.cr=g("#lsCR").value.trim(); s.slope=g("#lsSl").value.trim();
      const pc=nums(g("#lsPct").value); if(pc.length) s.pct=pc.slice(0,4); s.div=Math.max(1,+g("#lsDv").value||1); s.minDrives=Math.max(0,+g("#lsMd").value||0);
      s.start=g("#lsSt").value; s.first=g("#lsFt").value; s.fee=g("#lsFee").value; const pz=nums(g("#lsPz").value); if(pz.length) s.prizes=pz.slice(0,5);
      const ct=nums(g("#lsCtp").value).filter(n=>n<=18); if(ct.length) s.ctp=ct; const ld=nums(g("#lsLd").value).filter(n=>n<=18); if(ld.length) s.ld=ld;
      if(sz!==s.size){ s.size=sz; if(s.sampleOn){ const keep=s.teams.filter(t=>!t.sample), f=sampleTeams(sz); s.teams=f.concat(keep); Object.assign(s.scores,sampleScores(f)); } }
      toast("Setup saved on this screen."); render(); };
    if(sub==="a-teams"){ g("#ltAdd").onclick=()=>{ s.teams.push({id:"n"+Date.now(),name:"New team",ps:Array.from({length:s.size},(_,i)=>({n:"New player "+(i+1),ghin:"",idx:0,mem:i?"Guest":"Member",pay:"Card",paid:false}))}); render(); };
      g("#ltSample").onclick=()=>{ if(s.sampleOn){ s.teams=s.teams.filter(t=>!t.sample); s.sampleOn=false; } else { const f=sampleTeams(s.size); s.teams=f.concat(s.teams); Object.assign(s.scores,sampleScores(f)); s.sampleOn=true; } render(); };
      $$("[data-lti]").forEach(i=>i.onchange=()=>{ const [a,b]=i.dataset.lti.split("-").map(Number); s.teams[a].ps[b].idx=parseFloat(i.value)||0; });
      $$("[data-ltp]").forEach(i=>i.onchange=()=>{ const [a,b]=i.dataset.ltp.split("-").map(Number); s.teams[a].ps[b].paid=i.checked; }); }
    if(sub==="a-divs") g("#ldN").onchange=e=>{ s.div=Math.max(1,+e.target.value||1); render(); };
    if(sub==="a-scores"){ $$("[data-lsv]").forEach(b=>b.onclick=()=>{ s.scores[b.dataset.lsv].ver=true; render(); });
      g("#lsSim").onclick=()=>{ const r=seed(11); s.teams.forEach(t=>{ const c=s.scores[t.id]=s.scores[t.id]||{g:Array(18).fill(null),d:Array(18).fill(null)}; const th=teamHcp(t);
          HOLES.forEach((h,k)=>{ if(c.g[k]==null) c.g[k]=Math.max(2,h.p+Math.round(r()*1.7-1.05+th/40)); if(c.d[k]==null) c.d[k]=k%t.ps.length; }); c.attM=c.attC=true; });
        toast("Sample round finished and attested. Verify the cards to post results."); render(); };
      g("#lsVer").onclick=()=>{ let n=0; s.teams.forEach(t=>{ const c=tc(t); if(c.c&&c.c.attM&&c.c.attC&&c.thru===18&&!c.c.ver){c.c.ver=true;n++;} }); toast(n+" cards verified."); render(); }; }
    if(sub==="a-prizes"){ $$("[data-lsci]").forEach(i=>i.onchange=()=>{ s.issued[i.dataset.lsci]=i.checked; });
      $$("[data-lsc]").forEach(i=>i.onchange=()=>{ s.contests[i.dataset.lsc]=i.value.trim(); }); }
  }

  /* mobile polish: grid children may shrink, so wide tables scroll inside their .tw box instead of widening the page */
  const css=document.createElement("style"); css.textContent=`main#view>*,.grid2>*,.grid3>*,.ecards>*,.gal>*{min-width:0} .lsps{display:block} @media(max-width:560px){.lsps{display:none}}`; document.head.appendChild(css);

  /* featured card text */
  if(typeof FEATURED!=="undefined"){ const f=FEATURED.find(x=>x.id==="lcs-2027"); if(f) f.desc="A team scramble for lady members and invited guests, with net divisions and on-course contests."; }

  /* Event Home */
  const prevHome=V["my-home"];
  if(prevHome) V["my-home"]=()=>{ const h=prevHome(); if(!state.who) return h; const T=ETYPES.ladies;
    const cards=`<a class="ecard" style="--c:${T.c}" href="${href("")}"><div class="etop"><span class="ico" aria-hidden="true">${T.i}</span><div><h3>${esc(EV.name)} ${EV.year}</h3><div class="when">${esc(EV.when)}</div></div></div><p>Team scramble for lady members and invited guests.</p><div class="foot"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="go">Open event ›</span></div></a>`+
      (isAdmin()?`<a class="ecard" style="--c:${T.c}" href="${href("a-setup")}"><div class="etop"><span class="ico" aria-hidden="true">🛠️</span><div><h3>${esc(EV.name)} admin</h3><div class="when">Setup · teams · divisions · start sheet · scores · prizes & contests</div></div></div><div class="foot"><span class="go">Admin desk ›</span></div></a>`:"");
    const i=h.lastIndexOf("</div>"+(isAdmin()?'<p class="small"':"</section>"));
    return i>0?h.slice(0,i)+cards+h.slice(i):h+`<section class="mh-sec"><div class="ecards">${cards}</div></section>`; };

  /* Questions for Byron */
  const prevQ=V["admin-questions"];
  if(prevQ) V["admin-questions"]=()=>{ const h=prevQ(); if(!isAdmin()) return h;
    const add=`<section class="card"><div class="eyebrow">Ladies Cajun Scramble</div><h3>More questions (added Nov 14, run 3)</h3><ol class="qlist">
    <li><b>2027 date</b> and start time (the club promotes it in June; the site assumes an 8:30 AM shotgun).</li>
    <li><b>Teams</b>: how many ladies per team, how many invited guests a member may bring, and whether guests need a GHIN Index. Can single players sign up to be placed on a team?</li>
    <li><b>Handicaps</b>: team handicap method (the site uses 25/20/15/10%), and the ladies' course rating and slope for the Red tees.</li>
    <li><b>Minimum drives</b> per player (the site assumes 2), and any other local rules (mulligans for sale, string)?</li>
    <li><b>Entry fee</b> per player, what it includes (lunch, cart, prizes), and the <b>prizes</b> per division and for contests.</li>
    <li><b>2026 winners</b> for the results page, and who runs it (golf shop or a ladies' golf committee)?</li></ol></section>`;
    return h.replace('<section class="card msg"',add+'<section class="card msg"'); };

  render();
})();
