/* Le Triomphe event engine (build-out run 1, Nov 14 2026).
   Team events built at Cajun Four Ball depth: Member-Guest and Men's Member-Member.
   Loads after index.html's main script; uses its globals (V, state, EVENTS, ETYPES, COURSE, render, esc, money, toast, fmtDate).
   Preview data only. Nothing is sent to anyone. */
(function(){
  if(typeof V==="undefined"||typeof EVENTS==="undefined") return;

  /* ---------- event configs (real public facts only; everything else is marked "to confirm") ---------- */
  const CFG = {
    "mg-2027":{
      name:"Member-Guest", year:2027, k:"mg", pair:["Member","Guest"],
      when:"2027 · date to confirm", short:"MG",
      blurb:"The club's member and guest team weekend at Le Triomphe. Bring a guest, play the Robert Trent Jones Jr. course as a team, and compete in your flight.",
      facts:"The club posts a Member-Guest weekend each year (club Facebook video). Dates, format, field size and fee are not published online.",
      format:["Two-person teams: one Le Triomphe member and one guest.",
        "Better ball of the two partners on every hole, net of handicap strokes.",
        "Teams are flighted by combined Handicap Index so you play teams of similar ability.",
        "Groups of two teams. Each team keeps the other team's card. Scores are entered and attested digitally, then verified by the committee."],
      confirm:["Number of rounds and days (many member-guests run 2-3 days)","Net or gross, and the handicap allowance","Shotgun or tee times","Guest handicap limit and whether guests must have a GHIN","Entry fee per team and what it includes (practice round, dinners, gifts)","Prize structure per flight, plus any overall shoot-out"],
      who:"Le Triomphe members, each with one guest",
      sponsorLine:"Member-Guest sponsors to be confirmed by the club.",
      origin:"mg-2026"
    },
    "mm-2027":{
      name:"Men's Member-Member Championship", year:2027, k:"mm", pair:["Member","Member"],
      when:"2027 · date to confirm", short:"MM",
      blurb:"Two Le Triomphe members team up to play for the club's member-member title. Flighted, so every team plays for something.",
      facts:"The club posted its 2026 Men's Member-Member champions (club Facebook). Dates, format and fee are not published online.",
      format:["Two-person teams, both Le Triomphe members.",
        "Better ball of the two partners on every hole, net of handicap strokes.",
        "Teams are flighted by combined Handicap Index. Flight winners and an overall champion.",
        "Groups of two teams. Each team keeps the other team's card. Scores are entered and attested digitally, then verified by the committee."],
      confirm:["Number of rounds and days","Net or gross (or both), and the handicap allowance","Is there a separate Fall Member-Member, and how does it differ?","Entry fee per team","Prize structure per flight and for the overall title","Tie rule (card-off or playoff)"],
      who:"Male Le Triomphe members, in teams of two (to confirm)",
      sponsorLine:"Member-Member sponsors to be confirmed by the club.",
      origin:"mm-2026"
    },
    "fmm-2027":{
      name:"Fall Member-Member Championship", year:2027, k:"mm", pair:["Member","Member"],
      when:"Fall 2027 · date to confirm", short:"FMM",
      blurb:"The fall edition of the member-member. Two Le Triomphe members, one team, flighted so every team plays for its own prizes.",
      facts:"The club posted about its 2026 Fall Member-Member Championship (club Facebook). Dates, format and fee are not published online.",
      format:["Two-person teams, both Le Triomphe members.",
        "Better ball of the two partners on every hole, net of handicap strokes (to confirm; some fall member-members mix formats by round).",
        "Teams are flighted by combined Handicap Index. Flight winners and an overall fall champion.",
        "Groups of two teams. Each team keeps the other team's card. Scores are entered and attested digitally, then verified by the committee."],
      confirm:["Dates (fall, not published)","How it differs from the Men's Member-Member (format, rounds, field)","Net or gross, and the handicap allowance","Entry fee per team","Prizes per flight and overall","2026 fall champions"],
      who:"Le Triomphe members, in teams of two (to confirm)",
      sponsorLine:"Fall Member-Member sponsors to be confirmed by the club.",
      origin:"fmm-2026"
    }
  };
  const ALIAS={"mg-2026":"mg-2027","mm-2026":"mm-2027","fmm-2026":"fmm-2027"};
  const PRIOR={"mg-2026":"The 2026 Member-Guest was held (club video). 2026 results are not online yet; the golf shop can add them.","mm-2026":"2026 Men's Member-Member champions were posted by the club on Facebook. Names to be added once the golf shop confirms them.","fmm-2026":"The 2026 Fall Member-Member Championship was held (club Facebook post). Champions to be added once the golf shop confirms them."};
  Object.keys(CFG).concat(Object.keys(ALIAS)).forEach(id=>{const e=EVENTS.find(x=>x.id===id); if(e) e.built=true;});

  /* ---------- in-memory store per event ---------- */
  const ST={};
  function seed(n){ let s=n; return ()=>{s=(s*9301+49297)%233280;return s/233280;}; }
  function sampleField(id){
    const r=seed(id.length*97+11), cfg=CFG[id], teams=[];
    for(let i=0;i<12;i++){
      const a=+(2+r()*24).toFixed(1), b=+(4+r()*26).toFixed(1);
      teams.push({id:"t"+(i+1),p:[{n:`Sample ${cfg.pair[0].toLowerCase()} ${i+1}`,ghin:"",idx:a,club:"Le Triomphe"},{n:`Sample ${cfg.pair[1].toLowerCase()} ${i+1}`,ghin:"",idx:b,club:cfg.pair[1]==="Guest"?"Guest club":"Le Triomphe"}],pay:["Card","Cash at the shop","Member account"][i%3],paid:i%4!==3,sample:true});
    }
    return teams;
  }
  function sampleScores(id,teams){
    const r=seed(id.length*31+7), sc={};
    teams.forEach((t,ti)=>{ sc[t.id]={};
      [1,2].forEach(rd=>{ const thru= rd===1?18:[18,18,14,12,9,9,7,6,4,3,0,0][ti%12];
        const P=t.p.map(pl=>COURSE.map((h,k)=>k<thru?Math.max(2,h.p+Math.round(r()*2.4-0.5+pl.idx/30)):null));
        sc[t.id][rd]={P,attM:rd===1,attC:rd===1,ver:rd===1}; });
    });
    return sc;
  }
  function store(id){
    if(!ST[id]){ const teams=sampleField(id);
      ST[id]={teams,scores:sampleScores(id,teams),numFlights:3,allow:85,rounds:2,fee:"",dates:"",start:"Shotgun",first:"8:00 AM",gap:10,prizes:[300,200,100],issued:{},sampleOn:true}; }
    return ST[id];
  }

  /* ---------- scoring ---------- */
  const SLOPE=128, CR=70.1, PAR=72;
  const ph=(idx,allow)=>Math.max(0,Math.round((idx*SLOPE/113+(CR-PAR))*allow/100));
  const strokes=(p,si)=>(p>=si?1:0)+(p-18>=si?1:0)+(p-36>=si?1:0);
  function roundCalc(id,t,rd){
    const s=store(id), c=(s.scores[t.id]||{})[rd]; if(!c) return {thru:0,gross:0,net:0,holes:[]};
    const P=t.p.map(pl=>ph(pl.idx||0,s.allow)); let thru=0,gross=0,net=0,parThru=0; const holes=[];
    COURSE.forEach((h,k)=>{ const g=c.P.map(a=>a[k]); const ok=g.filter(v=>v!=null&&!isNaN(v));
      if(!ok.length){holes.push(null);return;}
      const n=g.map((v,i)=>v==null||isNaN(v)?99:v-strokes(P[i],h.si));
      const bg=Math.min(...ok), bn=Math.min(...n); thru=k+1; gross+=bg; net+=bn; parThru+=h.p; holes.push({bg,bn}); });
    return {thru,gross,net,toPar:net-parThru,holes,c};
  }
  function teamIdx(t){ return +(t.p.reduce((a,p)=>a+(+p.idx||0),0)).toFixed(1); }
  function flights(id){
    const s=store(id), arr=[...s.teams].sort((a,b)=>teamIdx(a)-teamIdx(b)), n=Math.max(1,Math.min(s.numFlights,arr.length||1)), out=[]; let st=0;
    for(let f=0;f<n;f++){ const size=Math.floor(arr.length/n)+(f<arr.length%n?1:0); out.push(arr.slice(st,st+size)); st+=size; }
    return out;
  }
  function standings(id,list){
    const s=store(id);
    const rows=list.map(t=>{ const R=[]; let tot=0,toPar=0;
      for(let rd=1;rd<=s.rounds;rd++){ const c=roundCalc(id,t,rd); R.push(c); tot+=c.net; toPar+=c.toPar||0; }
      const open=R.find(c=>c.thru<18), done=!open;
      return {t,R,tot,toPar,done,thru:open?open.thru:18}; });
    rows.sort((a,b)=>a.toPar-b.toPar||a.tot-b.tot);
    let place=0,last=null; rows.forEach((r,i)=>{ if(r.toPar!==last){place=i+1;last=r.toPar;} r.place=place; });
    rows.forEach(r=>r.tie=rows.filter(o=>o.place===r.place).length>1);
    return rows;
  }
  const tp=n=>n===0?"E":(n>0?"+"+n:String(n));
  const tname=t=>t.p.map(p=>p.n).join(" / ");

  /* ---------- routing ---------- */
  const PUB=[["","Event"],["rules","Format & rules"],["enter","Enter a team"],["flights","Flights"],["tees","Pairings"],["board","Leaderboard"],["card","Scorecard"],["results","Results"],["sponsors","Sponsors"],["photos","Photos"]];
  const ADM=[["a-setup","Setup"],["a-teams","Teams"],["a-flights","Flight builder"],["a-starts","Start sheet"],["a-scores","Scores"],["a-prizes","Prizes"],["a-msg","Messages"]];
  const isAdmin=()=>state.role==="admin";
  const href=(id,sub)=>"#event-"+id+(sub?"~"+sub:"");
  let pending=null;

  const origStub=V.eventStub;
  V.eventStub=raw=>{
    const [rid,sub0]=raw.split("~"); const sub=sub0||"";
    const id=CFG[rid]?rid:ALIAS[rid]; if(!id) return origStub(raw);
    const cfg=CFG[id], e=EVENTS.find(x=>x.id===rid)||EVENTS.find(x=>x.id===id), T=ETYPES[cfg.k];
    if(sub.startsWith("a-")&&!isAdmin()) return shell(id,rid,sub,`<section class="card"><h2>Admins only</h2><p>Admin pages open on their own when an event admin visits from their Birdie Board Solutions login. Nothing else to sign in to.</p></section>`);
    const page=(P[sub]||P[""])(id,cfg,rid,e,T);
    pending=()=>wireEv(id,sub);
    queueMicrotask(()=>{ if(pending){const f=pending;pending=null;f();} });
    return shell(id,rid,sub,page);
  };
  function shell(id,rid,sub,page){
    const cfg=CFG[id], T=ETYPES[cfg.k];
    const tabs=(sub.startsWith("a-")&&isAdmin()?ADM:PUB).map(([k,l])=>`<a href="${href(id,k)}" ${k===sub?'aria-current="page"':""}>${l}</a>`).join("");
    return `<section class="evhead" style="--c:${T.c}">
      <div class="evtop"><span class="evic" aria-hidden="true">${T.i}</span><div><div class="eyebrow" style="color:var(--gold)"><a href="#calendar" style="color:inherit">Club calendar</a> · ${cfg.year}</div>
      <h1>${esc(cfg.name)}</h1><div class="row" style="margin-top:4px"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="chip wait">Date to confirm</span>${rid!==id?`<span class="chip no">Showing 2027 · 2026 held</span>`:""}</div></div></div>
      <nav class="evtabs" aria-label="${esc(cfg.name)} sections">${tabs}${isAdmin()?`<a class="adm" href="${href(id,sub.startsWith("a-")?"":"a-setup")}">${sub.startsWith("a-")?"Player view":"Admin desk"}</a>`:""}</nav>
    </section>${rid!==id&&PRIOR[rid]?`<section class="card small"><b>${esc(e2(rid).t)} ${e2(rid).y}:</b> ${esc(PRIOR[rid])}</section>`:""}${page}`;
  }
  const e2=rid=>EVENTS.find(x=>x.id===rid)||{};

  /* ---------- public pages ---------- */
  const P={};
  P[""]=(id,cfg)=>{ const s=store(id), fl=flights(id);
    return `<div class="grid2">
    <section class="card"><div class="eyebrow">${esc(cfg.who)}</div><h2>${esc(cfg.name)} ${cfg.year}</h2><p>${esc(cfg.blurb)}</p>
      <div class="row" style="margin-top:10px"><a class="btn gold" href="${href(id,"enter")}">Enter a team</a><a class="btn ghost" href="${href(id,"board")}">Live leaderboard</a></div>
      <p class="small muted" style="margin-top:10px">${esc(cfg.facts)}</p></section>
    <section class="card"><h3>At a glance</h3><table class="small"><tbody>
      <tr><th>Dates</th><td><span class="tbd">To confirm</span> ${s.dates?esc(s.dates):""}</td></tr>
      <tr><th>Teams</th><td>${esc(cfg.pair.join(" + "))}</td></tr>
      <tr><th>Format</th><td>Better ball, net · ${s.rounds} rounds <span class="tbd">to confirm</span></td></tr>
      <tr><th>Flights</th><td>${fl.length} flights by combined Handicap Index</td></tr>
      <tr><th>Tees</th><td>Blue (Men) 70.1 / 128, par 72 <span class="tbd">to confirm</span></td></tr>
      <tr><th>Entry fee</th><td><span class="tbd">To confirm</span> card, cash at the golf shop, or member account</td></tr>
      <tr><th>Start</th><td>${esc(s.start)} ${esc(s.first)} <span class="tbd">to confirm</span></td></tr>
    </tbody></table></section></div>
    <section class="card"><h3>Leaders right now</h3><p class="small muted">Sample field shown so you can see how the board works. Real teams replace it when sign-up opens.</p>${miniBoard(id)}</section>`; };
  P.rules=(id,cfg)=>`<section class="card"><div class="eyebrow">Format and rules</div><h2>How the ${esc(cfg.name)} is played</h2>
    <ul>${cfg.format.map(x=>`<li>${esc(x)}</li>`).join("")}<li>Handicap strokes come from each player's Handicap Index on the event tees, at the committee's allowance (${store(id).allow}% in this preview).</li><li>Ties: <span class="tbd">to confirm</span> (card-off or playoff, set by the committee).</li></ul>
    <p class="small"><span class="tbd">To confirm with the golf shop</span> ${cfg.confirm.map(esc).join(" · ")}.</p></section>
    <section class="card"><h3>Course for this event</h3><p class="small muted">Blue - Men (70.1/128), from the club's event scorecard. Stroke index decides where handicap strokes fall.</p>
    <div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${COURSE.map(h=>`<th class="hn">${h.n}</th>`).join("")}</tr></thead><tbody>
    <tr><td>Par</td>${COURSE.map(h=>`<td>${h.p}</td>`).join("")}</tr><tr><td>Yards</td>${COURSE.map(h=>`<td>${h.y}</td>`).join("")}</tr><tr><td>Stroke index</td>${COURSE.map(h=>`<td>${h.si}</td>`).join("")}</tr></tbody></table></div></section>`;
  P.enter=(id,cfg)=>`<section class="card"><div class="eyebrow">${esc(cfg.name)} ${cfg.year}</div><h2>Enter your team</h2>
    <p class="small muted">Preview form. Entries stay on this screen and are not sent anywhere. GHIN is just your handicap number, not a login.</p>
    <form id="evReg" class="grid2" style="margin-top:12px">
    ${cfg.pair.map((role,i)=>`<fieldset><legend>${role}${i===0?" (team captain)":""}</legend><div class="f">
      <div><label for="er${i}n">Full name</label><input id="er${i}n" type="text" required></div>
      <div><label for="er${i}g">GHIN number</label><input id="er${i}g" type="text" inputmode="numeric"></div>
      <div><label for="er${i}i">Handicap Index</label><input id="er${i}i" type="number" step="0.1" placeholder="from GHIN"></div>
      ${role==="Guest"?`<div><label for="er${i}c">Home club</label><input id="er${i}c" type="text"></div>`:""}
      <div><label for="er${i}e">Email</label><input id="er${i}e" type="email"></div>
      <div><label for="er${i}p">Mobile</label><input id="er${i}p" type="tel"></div></div></fieldset>`).join("")}
    <fieldset><legend>Payment</legend><p class="small">Entry fee: <span class="tbd">to confirm</span> per team</p>
      <label class="check"><input type="radio" name="erpay" value="Card" checked> Pay by card</label>
      <label class="check"><input type="radio" name="erpay" value="Cash at the shop"> Pay cash or check at the golf shop</label>
      <label class="check"><input type="radio" name="erpay" value="Member account"> Charge to my member account</label></fieldset>
    <fieldset><legend>Finish</legend><label for="erNote">Note to the committee</label><textarea id="erNote" style="min-height:70px"></textarea>
      <div class="row" style="margin-top:10px"><button class="btn gold" type="submit">Submit team entry</button></div><p class="small muted" id="erOut" aria-live="polite"></p></fieldset>
    </form></section>`;
  P.flights=id=>{ const fl=flights(id); return `<section class="card"><div class="eyebrow">Flights</div><h2>Flights</h2><p class="small muted">Built from combined Handicap Index once sign-up closes. Sample field shown.</p></section>
    <div class="grid3">${fl.map((f,i)=>`<section class="poster"><h3>Flight ${i+1}</h3><div class="tw"><table><thead><tr><th>Team</th><th class="r">Team index</th></tr></thead><tbody>${f.map(t=>`<tr><td>${esc(tname(t))}</td><td class="r">${teamIdx(t).toFixed(1)}</td></tr>`).join("")}</tbody></table></div></section>`).join("")}</div>`; };
  function groups(id){ const g=[]; flights(id).forEach((f,fi)=>{ for(let i=0;i<f.length;i+=2) g.push({fl:fi+1,a:f[i],b:f[i+1]}); }); return g; }
  function startLabel(id,i){ const s=store(id);
    if(s.start==="Shotgun"){ const hole=(i%18)+1, side=i>=18?"B":"A"; return {when:s.first, hole:"#"+hole+(i>=18?side:"")}; }
    const m=/^(\d+):(\d+)\s*(AM|PM)$/i.exec(s.first)||[0,8,0,"AM"]; let mins=(+m[1]%12+(m[3].toUpperCase()==="PM"?12:0))*60+ +m[2]+i*s.gap;
    let h=Math.floor(mins/60),mm=mins%60,ap=h>=12?"PM":"AM"; h=h%12||12; return {when:`${h}:${String(mm).padStart(2,"0")} ${ap}`,hole:s.start==="Split tees"?(i%2?"#10":"#1"):"#1"}; }
  P.tees=id=>`<section class="card"><div class="eyebrow">Pairings</div><h2>Pairings and start times</h2><p class="small muted">Two teams per group, paired inside the flight. Each team keeps the other team's card. Sample field shown.</p>
    <div class="tw"><table><thead><tr><th>Start</th><th>Hole</th><th>Flight</th><th>Team</th><th>Marks the other</th></tr></thead><tbody>
    ${groups(id).map((g,i)=>{const L=startLabel(id,i);return `<tr><td>${L.when}</td><td>${L.hole}</td><td>${g.fl}</td><td>${esc(tname(g.a))}</td><td>${g.b?esc(tname(g.b)):'<span class="chip wait">Single</span>'}</td></tr>`;}).join("")}</tbody></table></div></section>`;
  function boardTable(id,list,prizes){ const s=store(id), rows=standings(id,list);
    return `<div class="tw"><table><thead><tr><th>Pos</th><th>Team</th>${Array.from({length:s.rounds},(_,i)=>`<th class="r">R${i+1}</th>`).join("")}<th class="r">Net</th><th class="r">To par</th><th class="r">Thru</th>${prizes?'<th class="r">Prize</th>':""}</tr></thead><tbody>
    ${rows.map(r=>`<tr class="${r.place===1?"p1":""}"><td class="place">${r.tie?"T":""}${r.place}</td><td class="team"><b>${esc(r.t.p[0].n)}</b>${esc(r.t.p[1].n)}</td>${r.R.map(c=>`<td class="r">${c.thru?c.net:"–"}</td>`).join("")}<td class="r"><b>${r.tot}</b></td><td class="r"><b>${tp(r.toPar)}</b></td><td class="r">${r.done?"F":r.thru||"–"}</td>${prizes?`<td class="r prize">${r.done&&r.place<=3&&!r.tie?money(s.prizes[r.place-1]):""}</td>`:""}</tr>`).join("")}</tbody></table></div>`; }
  function miniBoard(id){ const all=[];flights(id).forEach(f=>all.push(...f)); const top=standings(id,all).slice(0,5); return `<div class="tw"><table><thead><tr><th>Pos</th><th>Team</th><th class="r">To par</th><th class="r">Thru</th></tr></thead><tbody>${top.map(r=>`<tr><td class="place">${r.place}</td><td>${esc(tname(r.t))}</td><td class="r"><b>${tp(r.toPar)}</b></td><td class="r">${r.done?"F":r.thru}</td></tr>`).join("")}</tbody></table></div>`; }
  let lbF={};
  P.board=id=>{ const fl=flights(id), f=Math.min(lbF[id]||1,fl.length);
    return `<section class="card"><div class="eyebrow">Live leaderboard</div><h2>Leaderboard by flight</h2><p class="small muted">Net better ball, total to par. Places update as cards are attested. Sample scores shown: Round 1 final, Round 2 in progress.</p>
    <div class="seg" role="group" aria-label="Flight" style="margin-top:8px">${fl.map((_,i)=>`<button type="button" data-evf="${i+1}" aria-pressed="${f===i+1}">Flight ${i+1}</button>`).join("")}</div></section>
    <section class="poster"><h3>Flight ${f}</h3>${boardTable(id,fl[f-1]||[],true)}<p class="small muted" style="padding:8px 12px">Prizes per flight (preview): ${store(id).prizes.map(money).join(" · ")} <span class="tbd">to confirm</span></p></section>`; };
  let cardSel={};
  P.card=id=>{ const s=store(id), sel=cardSel[id]||{t:s.teams[0]&&s.teams[0].id,rd:2}; cardSel[id]=sel;
    const t=s.teams.find(x=>x.id===sel.t)||s.teams[0]; if(!t) return `<section class="card"><p>No teams yet.</p></section>`;
    const g=groups(id).find(x=>x.a===t||x.b===t), marker=g?(g.a===t?g.b:g.a):null;
    const c=((s.scores[t.id]=s.scores[t.id]||{})[sel.rd]=s.scores[t.id][sel.rd]||{P:[Array(18).fill(null),Array(18).fill(null)],attM:false,attC:false,ver:false});
    const calc=roundCalc(id,t,sel.rd);
    return `<section class="card"><div class="eyebrow">Digital scorecard</div><h2>Keep score for the other team</h2>
    <p class="small muted">Scores are entered and attested digitally. The marker and the competitor both attest before the card goes to the committee.</p>
    <div class="row small" style="margin:8px 0"><label for="ecT" style="margin:0">Team</label><select id="ecT" style="max-width:300px">${s.teams.map(x=>`<option value="${x.id}" ${x.id===t.id?"selected":""}>${esc(tname(x))}</option>`).join("")}</select>
    <label for="ecR" style="margin:0">Round</label><select id="ecR" style="width:auto">${Array.from({length:s.rounds},(_,i)=>`<option value="${i+1}" ${sel.rd===i+1?"selected":""}>Round ${i+1}</option>`).join("")}</select></div>
    <p class="small">Marker: <b>${marker?esc(tname(marker)):"to be paired"}</b></p>
    <div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${COURSE.map(h=>`<th class="hn">${h.n}</th>`).join("")}<th class="hn">Tot</th></tr></thead><tbody>
    <tr><td>Par</td>${COURSE.map(h=>`<td>${h.p}</td>`).join("")}<td>72</td></tr>
    ${t.p.map((pl,i)=>`<tr><td>${esc(pl.n)} <span class="muted">(${ph(pl.idx||0,s.allow)})</span></td>${COURSE.map((h,k)=>`<td><input aria-label="${esc(pl.n)} hole ${h.n}" data-ep="${i}" data-eh="${k}" inputmode="numeric" maxlength="2" value="${c.P[i][k]??""}" ${c.ver?"disabled":""}></td>`).join("")}<td>${c.P[i].reduce((a,v)=>a+(+v||0),0)||""}</td></tr>`).join("")}
    <tr class="team"><td class="team">Team net</td>${calc.holes.map(x=>`<td class="team">${x?x.bn:""}</td>`).join("")}<td class="team">${calc.net||""}</td></tr></tbody></table></div>
    <div class="row" style="margin-top:10px"><button class="btn" type="button" id="ecM" ${c.attM?"disabled":""}>Marker attest</button><button class="btn" type="button" id="ecC" ${c.attC?"disabled":""}>Competitor attest</button>
    ${c.attM?'<span class="chip ok">Marker attested</span>':'<span class="chip wait">Marker</span>'} ${c.attC?'<span class="chip ok">Competitor attested</span>':'<span class="chip wait">Competitor</span>'} ${c.ver?'<span class="chip gold">Verified by committee</span>':c.attM&&c.attC?'<span class="chip gold">With the committee</span>':""}</div>
    <p class="small muted" style="margin-top:6px">Thru ${calc.thru} · team net ${calc.net||0} (${tp(calc.toPar||0)}). Numbers in brackets are handicap strokes at ${s.allow}%.</p></section>`; };
  P.results=(id,cfg)=>{ const s=store(id), fl=flights(id), allDone=s.teams.length&&s.teams.every(t=>{for(let r=1;r<=s.rounds;r++){const c=(s.scores[t.id]||{})[r]; if(!c||!c.ver) return false;} return true;});
    return `<section class="card"><div class="eyebrow">Results</div><h2>${esc(cfg.name)} results</h2>
    <p>${allDone?"Final results, verified by the committee.":"Results post here on their own once the committee verifies the final round."}</p>
    <p class="small muted">${esc(PRIOR[cfg.origin]||"")}</p></section>
    ${allDone?`<div class="grid3">${fl.map((f,i)=>`<section class="poster"><h3>Flight ${i+1} winners</h3>${boardTable(id,f,true)}</section>`).join("")}</div>`:`<section class="card"><h3>Past champions</h3><table class="small"><tbody><tr><th>2026</th><td><span class="tbd">To add</span> from the golf shop</td></tr><tr><th>Earlier years</th><td><span class="tbd">To add</span> if the club has them</td></tr></tbody></table></section>`}`; };
  P.sponsors=(id,cfg)=>`<section class="card"><div class="eyebrow">Sponsors</div><h2>Thank you to our sponsors</h2><p class="small muted">${esc(cfg.sponsorLine)}</p></section>
    <div class="grid3"><div class="sp bb"><div><div class="eyebrow">Technology sponsor</div><b style="font-size:1.15rem;color:var(--green-deep)">Birdie Board Solutions</b><p class="small muted">Sign-up, flights, live scoring and results</p></div></div>
    ${[["Presenting sponsor","Name on every page and the trophy"],["Leaderboard sponsor","Name on every flight board"],["Hole sponsor","18 holes, Firefox to Triumph"],["Beverage cart","On-course refreshments"]].map(([a,b])=>`<div class="sp"><div><div class="eyebrow">${a}</div><b>Available</b><p class="small muted">${b}</p></div></div>`).join("")}</div>`;
  P.photos=(id,cfg)=>`<section class="card"><div class="eyebrow">Photos</div><h2>Photos</h2><p class="small muted">Players add photos from their phones during the event. Course photos below.</p></section>
    <div class="gal"><figure><img src="assets/course-tee-view.jpg" alt="Tee view at Le Triomphe"><figcaption>The Robert Trent Jones Jr. course</figcaption></figure>
    <figure><img src="assets/course-clubhouse-view.jpg" alt="Fairway toward the Le Triomphe clubhouse"><figcaption>Looking home to the clubhouse</figcaption></figure>
    <figure><img src="assets/club-scorecard.jpg" alt="Le Triomphe scorecard"><figcaption>Firefox to Triumph</figcaption></figure></div>`;

  /* ---------- admin pages ---------- */
  function msg(id,key){ const n=CFG[id].name;
    const D={setup:["All members",`Save the date: the ${cfg2(id)} at Le Triomphe is [DATES]. Sign-up opens [OPEN DATE].`,`Save the date: ${n}`,`Hello,\n\nThe ${n} is set for [DATES] at Le Triomphe. Teams are ${CFG[id].pair.join(" + ").toLowerCase()}, better ball net, flighted so every team plays for prizes.\n\nSign-up opens [OPEN DATE] on the club event page. Pay by card, cash at the golf shop, or charge your member account.\n\nLe Triomphe Golf Shop · [phone redacted]`],
      teams:["Teams missing a GHIN or payment",`${n}: your entry still needs [MISSING ITEM]. Finish it on the event page or call the golf shop at [phone redacted].`,`Your ${n} entry needs one more thing`,`Hello [PLAYER],\n\nYour ${n} entry is almost complete. We still need: [MISSING ITEM].\n\nLe Triomphe Golf Shop`],
      flights:["All entered teams",`${n} flights are posted. You and [PARTNER] are in Flight [N].`,`${n} flights are posted`,`Hello,\n\nFlights for the ${n} are set by combined Handicap Index. Your team is in Flight [N].\n\nLe Triomphe Golf Shop`],
      starts:["All entered teams",`${n} Round [R]: your group starts on [HOLE] at [TIME]. You keep the other team's card.`,`Your ${n} start time`,`Hello,\n\nRound [R]: [HOLE] at [TIME].\n\nYou keep score for the other team in your group, and they keep yours. Both cards are entered and attested on your phone before you leave the course.\n\nLe Triomphe Golf Shop`],
      scores:["Teams with a card not attested",`${n}: your Round [R] card still needs [MARKER/COMPETITOR] attest. Open the event page and tap Attest.`,`Please attest your ${n} card`,`Hello,\n\nYour Round [R] card is entered but still needs attest from [MARKER/COMPETITOR]. Open the event page and tap Attest.\n\nLe Triomphe Golf Shop`],
      prizes:["Prize winners",`Congratulations! You and [PARTNER] finished [PLACE] in Flight [N] of the ${n}. Your [AMOUNT] prize is ready at the golf shop.`,`Your ${n} prize is ready`,`Congratulations,\n\nYou finished [PLACE] in Flight [N] at the ${n}. Your prize of [AMOUNT] is ready at the golf shop.\n\nLe Triomphe Golf Shop`],
      msg:["Everyone in the event",`${n} update: [MESSAGE]`,`${n} update`,`Hello,\n\n[MESSAGE]\n\nLe Triomphe Golf Shop · [phone redacted]`]}[key];
    const k=id+"-"+key;
    return `<section class="card msg"><div class="eyebrow">Group text and email</div><h3>Auto-drafted message</h3><p class="small muted">To: ${esc(D[0])}. Edit the brackets, then copy. Nothing is sent from this page.</p>
    <div class="grid2"><div><label for="sms-${k}">Text message</label><textarea id="sms-${k}" style="min-height:96px">${esc(D[1])}</textarea><button class="btn sm" type="button" data-copy="sms-${k}">Copy text</button></div>
    <div><label for="em-${k}">Email</label><input id="ems-${k}" type="text" value="${esc(D[2])}" aria-label="Email subject" style="margin-bottom:6px"><textarea id="em-${k}">${esc(D[3])}</textarea><button class="btn sm" type="button" data-copy="em-${k}" data-subj="ems-${k}">Copy email</button></div></div></section>`; }
  const cfg2=id=>CFG[id].year+" "+CFG[id].name;
  P["a-setup"]=(id,cfg)=>{ const s=store(id); return `<section class="card"><div class="eyebrow">Admin · Setup</div><h2>${esc(cfg2(id))}</h2>
    <form class="f" style="margin-top:10px">
     <div><label for="asD">Dates</label><input id="asD" type="text" placeholder="To confirm" value="${esc(s.dates)}"></div>
     <div><label for="asR">Rounds</label><select id="asR">${[1,2,3].map(n=>`<option ${s.rounds===n?"selected":""}>${n}</option>`).join("")}</select></div>
     <div><label for="asA">Handicap allowance %</label><input id="asA" type="number" min="0" max="100" value="${s.allow}"></div>
     <div><label for="asF">Flights</label><input id="asF" type="number" min="1" max="10" value="${s.numFlights}"></div>
     <div><label for="asS">Start type</label><select id="asS">${["Shotgun","Tee times","Split tees"].map(x=>`<option ${s.start===x?"selected":""}>${x}</option>`).join("")}</select></div>
     <div><label for="asT">First start</label><input id="asT" type="text" value="${esc(s.first)}"></div>
     <div><label for="asG">Minutes between groups</label><input id="asG" type="number" value="${s.gap}"></div>
     <div><label for="asFee">Entry fee per team</label><input id="asFee" type="text" placeholder="To confirm" value="${esc(s.fee)}"></div>
     <div><label for="asP">Prizes per flight (1st, 2nd, 3rd)</label><input id="asP" type="text" value="${s.prizes.join(", ")}"></div>
    </form><div class="row" style="margin-top:10px"><button class="btn" type="button" id="asSave">Save setup</button><span class="small muted">Status: <span class="chip wait">Draft · waiting on golf shop details</span></span></div></section>
    <section class="card"><h3>Payment options</h3><p class="small">Card · Cash or check at the golf shop · Charge to member account. <span class="tbd">Card processor to confirm</span></p></section>${msg(id,"setup")}`; };
  P["a-teams"]=id=>{ const s=store(id), cf=CFG[id]; return `<section class="card"><div class="eyebrow">Admin · Teams</div><h2>Team list</h2>
    <div class="row" style="margin:8px 0"><button class="btn sm" type="button" id="atAdd">Add team</button><button class="btn sm ghost" type="button" id="atSample">${s.sampleOn?"Clear sample field":"Load sample field"}</button><span class="small muted">${s.teams.length} teams · ${s.teams.filter(t=>t.paid).length} paid</span></div>
    <div class="tw"><table><thead><tr><th>#</th><th>${cf.pair[0]}</th><th class="r">Index</th><th>${cf.pair[1]}</th><th class="r">Index</th><th>Payment</th><th>Paid</th></tr></thead><tbody>
    ${s.teams.map((t,i)=>`<tr><td>${i+1}</td><td>${esc(t.p[0].n)}${t.sample?' <span class="chip no">sample</span>':""}</td><td class="r"><input type="number" step="0.1" style="width:70px" data-ti="${i}" data-tp="0" value="${t.p[0].idx??""}" aria-label="Index"></td><td>${esc(t.p[1].n)}</td><td class="r"><input type="number" step="0.1" style="width:70px" data-ti="${i}" data-tp="1" value="${t.p[1].idx??""}" aria-label="Index"></td><td>${esc(t.pay)}</td><td><input type="checkbox" data-paid="${i}" ${t.paid?"checked":""} aria-label="Paid"></td></tr>`).join("")}</tbody></table></div></section>${msg(id,"teams")}`; };
  P["a-flights"]=id=>{ const s=store(id), fl=flights(id); return `<section class="card"><div class="eyebrow">Admin · Flight builder</div><h2>Flights by combined index</h2>
    <div class="row"><label for="afN" style="margin:0">Flights</label><input id="afN" type="number" min="1" max="10" value="${s.numFlights}" style="width:80px"></div></section>
    <div class="grid3">${fl.map((f,i)=>`<section class="poster"><h3>Flight ${i+1}</h3><p class="small muted" style="padding:6px 12px 0">${f.length} teams${f.length?` · ${teamIdx(f[0]).toFixed(1)} to ${teamIdx(f[f.length-1]).toFixed(1)}`:""}</p><div class="tw"><table><tbody>${f.map(t=>`<tr><td>${esc(tname(t))}</td><td class="r">${teamIdx(t).toFixed(1)}</td></tr>`).join("")}</tbody></table></div></section>`).join("")}</div>${msg(id,"flights")}`; };
  P["a-starts"]=id=>P.tees(id).replace("Pairings and start times","Start sheet")+msg(id,"starts");
  P["a-scores"]=id=>{ const s=store(id); let rows="";
    s.teams.forEach(t=>{ for(let rd=1;rd<=s.rounds;rd++){ const c=roundCalc(id,t,rd), x=c.c; if(!x) continue;
      rows+=`<tr><td>${esc(tname(t))}</td><td>R${rd}</td><td class="r">${c.thru||"–"}</td><td class="r">${c.gross||"–"}</td><td class="r"><b>${c.net||"–"}</b></td><td>${x.attM?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.attC?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.ver?'<span class="chip ok">Verified</span>':(x.attM&&x.attC&&c.thru===18?`<button class="btn sm" type="button" data-ver="${t.id}|${rd}">Verify</button>`:'<span class="chip no">Not ready</span>')}</td></tr>`; } });
    return `<section class="card"><div class="eyebrow">Admin · Scores</div><h2>Cards and committee verification</h2><p class="small muted">Verify a card after the round is complete and both sides have attested.</p>
    <div class="row" style="margin:6px 0"><button class="btn sm ghost" type="button" id="aSimFin">Finish sample round (demo)</button></div>
    <div class="tw"><table><thead><tr><th>Team</th><th>Round</th><th class="r">Thru</th><th class="r">Gross</th><th class="r">Net</th><th>Marker</th><th>Competitor</th><th>Committee</th></tr></thead><tbody>${rows}</tbody></table></div></section>${msg(id,"scores")}`; };
  P["a-prizes"]=id=>{ const s=store(id), fl=flights(id); return `<section class="card"><div class="eyebrow">Admin · Prizes</div><h2>Prizes by flight</h2><p class="small muted">Per flight: ${s.prizes.map(money).join(" · ")} (preview amounts, set in Setup). Paid only on finished, untied places.</p></section>
    <div class="grid3">${fl.map((f,i)=>{ const st=standings(id,f).filter(r=>r.place<=3); return `<section class="poster"><h3>Flight ${i+1}</h3><div class="tw"><table><tbody>${st.map(r=>`<tr><td class="place">${r.tie?"T":""}${r.place}</td><td>${esc(tname(r.t))}</td><td class="r prize">${r.done&&!r.tie?money(s.prizes[r.place-1]):"pending"}</td><td><label class="check"><input type="checkbox" data-iss="${i}-${r.t.id}" ${s.issued[i+"-"+r.t.id]?"checked":""}> Issued</label></td></tr>`).join("")}</tbody></table></div></section>`;}).join("")}</div>${msg(id,"prizes")}`; };
  P["a-msg"]=(id,cfg)=>`<section class="card"><div class="eyebrow">Admin · Messages</div><h2>Group text and email</h2><p class="small muted">Every admin page has its own drafted message. Use this one for updates (weather, pin sheet, awards time). Copy only; nothing sends.</p></section>${msg(id,"msg")}`;

  /* ---------- wiring ---------- */
  function wireEv(id,sub){
    const s=store(id), $$=q=>document.querySelectorAll(q), g=q=>document.querySelector(q);
    $$("[data-evf]").forEach(b=>b.onclick=()=>{lbF[id]=+b.dataset.evf;render();});
    if(sub==="enter"){ g("#evReg").addEventListener("submit",e=>{e.preventDefault(); const cf=CFG[id];
      const p=cf.pair.map((r,i)=>({n:g(`#er${i}n`).value.trim()||r,ghin:g(`#er${i}g`).value.trim(),idx:parseFloat(g(`#er${i}i`).value)||0,club:(g(`#er${i}c`)||{}).value||"Le Triomphe"}));
      const pay=(document.querySelector('input[name="erpay"]:checked')||{}).value||"Card";
      s.teams.push({id:"n"+Date.now(),p,pay,paid:false});
      g("#erOut").textContent=`Preview only: ${p[0].n} / ${p[1].n} added to this screen's team list (team index ${teamIdx({p}).toFixed(1)}). Payment: ${pay}. Nothing was sent.`; }); }
    if(sub==="card"){ const sel=cardSel[id];
      g("#ecT").onchange=e=>{sel.t=e.target.value;render();}; g("#ecR").onchange=e=>{sel.rd=+e.target.value;render();};
      $$("[data-ep]").forEach(i=>i.onchange=()=>{ const c=s.scores[sel.t][sel.rd]; const v=parseInt(i.value); c.P[+i.dataset.ep][+i.dataset.eh]=isNaN(v)?null:v; c.attM=c.attC=false; render(); });
      g("#ecM").onclick=()=>{s.scores[sel.t][sel.rd].attM=true;render();}; g("#ecC").onclick=()=>{s.scores[sel.t][sel.rd].attC=true;render();}; }
    if(!isAdmin()) return;
    if(sub==="a-setup") g("#asSave").onclick=()=>{ s.dates=g("#asD").value; s.rounds=+g("#asR").value; s.allow=Math.max(0,Math.min(100,+g("#asA").value||85)); s.numFlights=Math.max(1,+g("#asF").value||1);
      s.start=g("#asS").value; s.first=g("#asT").value; s.gap=+g("#asG").value||10; s.fee=g("#asFee").value; const pz=g("#asP").value.split(/[,\s]+/).map(Number).filter(n=>!isNaN(n)&&n>0); if(pz.length) s.prizes=pz.slice(0,3); toast("Setup saved on this screen."); render(); };
    if(sub==="a-teams"){ g("#atAdd").onclick=()=>{ s.teams.push({id:"n"+Date.now(),p:CFG[id].pair.map(r=>({n:"New "+r.toLowerCase(),ghin:"",idx:0,club:""})),pay:"Card",paid:false}); render(); };
      g("#atSample").onclick=()=>{ if(s.sampleOn){ s.teams=s.teams.filter(t=>!t.sample); s.sampleOn=false; } else { const f=sampleField(id); s.teams=f.concat(s.teams); Object.assign(s.scores,sampleScores(id,f)); s.sampleOn=true; } render(); };
      $$("[data-ti]").forEach(i=>i.onchange=()=>{ s.teams[+i.dataset.ti].p[+i.dataset.tp].idx=parseFloat(i.value)||0; });
      $$("[data-paid]").forEach(i=>i.onchange=()=>{ s.teams[+i.dataset.paid].paid=i.checked; }); }
    if(sub==="a-flights") g("#afN").onchange=e=>{ s.numFlights=Math.max(1,+e.target.value||1); render(); };
    if(sub==="a-scores"){ $$("[data-ver]").forEach(b=>b.onclick=()=>{ const [t,r]=b.dataset.ver.split("|"); s.scores[t][r].ver=true; render(); });
      g("#aSimFin").onclick=()=>{ const r=seed(5); s.teams.forEach(t=>{ for(let rd=1;rd<=s.rounds;rd++){ const c=(s.scores[t.id]=s.scores[t.id]||{})[rd]||(s.scores[t.id][rd]={P:[Array(18).fill(null),Array(18).fill(null)]}); c.P.forEach((a,pi)=>COURSE.forEach((h,k)=>{ if(a[k]==null) a[k]=Math.max(2,h.p+Math.round(r()*2.4-0.5+(t.p[pi].idx||0)/30)); })); c.attM=c.attC=true; } }); toast("Sample rounds finished and attested. Verify them to post results."); render(); }; }
    if(sub==="a-prizes") $$("[data-iss]").forEach(i=>i.onchange=()=>{ s.issued[i.dataset.iss]=i.checked; });
  }

  /* ---------- styles ---------- */
  const css=document.createElement("style"); css.textContent=`
  .evhead{background:var(--green-deep);color:var(--cream);border-radius:8px;border-top:4px solid var(--c,#A9A277);overflow:hidden}
  .evtop{display:flex;gap:12px;align-items:center;padding:14px 16px 8px}
  .evic{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:var(--c,#A9A277);color:#fff;font-weight:700;border:2px solid var(--gold)}
  .evhead h1{font-size:clamp(1.3rem,4.5vw,1.9rem);font-weight:600;color:var(--cream)}
  .evtabs{display:flex;gap:2px;overflow-x:auto;padding:0 8px;scrollbar-width:none;border-top:1px solid rgba(169,162,119,.35)}
  .evtabs a{color:#cfd8d2;text-decoration:none;padding:9px 11px;font-size:.86rem;white-space:nowrap;border-bottom:3px solid transparent}
  .evtabs a[aria-current="page"]{color:var(--cream);border-bottom-color:var(--gold)}
  .evtabs a.adm{margin-left:auto;color:var(--gold);font-weight:600}
  .mh-sec{margin-top:16px}.mh-sec h3{margin:0 0 8px}
  .bl-entry{border-left:4px solid var(--gold);padding:8px 12px;margin:10px 0;background:#fff}
  .bl-entry h4{margin:0 0 4px;color:var(--green-deep)}`;
  document.head.appendChild(css);

  /* ---------- featured cards: these events now open ---------- */
  /* ---------- Event Home additions ---------- */
  const origHome=V["my-home"];
  if(origHome) V["my-home"]=()=>{ let h=origHome(); if(!state.who) return h;
    const cards=Object.keys(CFG).map(id=>{const c=CFG[id],T=ETYPES[c.k];return `<a class="ecard" style="--c:${T.c}" href="${href(id,"")}"><div class="etop"><span class="ico" aria-hidden="true">${T.i}</span><div><h3>${esc(c.name)} ${c.year}</h3><div class="when">${esc(c.when)}</div></div></div><p>${esc(c.blurb)}</p><div class="foot"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="go">Open event ›</span></div></a>`+(isAdmin()?`<a class="ecard" style="--c:${T.c}" href="${href(id,"a-setup")}"><div class="etop"><span class="ico" aria-hidden="true">🛠️</span><div><h3>${esc(c.name)} admin</h3><div class="when">Setup · teams · flights · start sheet · scores · prizes</div></div></div><div class="foot"><span class="go">Admin desk ›</span></div></a>`:"");}).join("");
    return h+`<section class="mh-sec"><h3>Club events</h3><div class="ecards">${cards}</div>${isAdmin()?`<p class="small" style="margin-top:8px"><a href="#admin-buildlog">Site build log</a></p>`:""}</section>`; };

  /* ---------- Questions for Byron additions ---------- */
  const origQ=V["admin-questions"];
  if(origQ) V["admin-questions"]=()=>{ const h=origQ(); if(!isAdmin()) return h;
    const add=`<section class="card"><div class="eyebrow">Member-Guest and Men's Member-Member</div><h3>More questions (added Nov 14)</h3><ol class="qlist">
    <li><b>Dates</b> for the 2027 Member-Guest and Men's Member-Member.</li>
    <li><b>Format of each</b>: how many rounds/days, net or gross, handicap allowance, shotgun or tee times? (The site assumes better ball net, 2 rounds, 85% until you say otherwise.)</li>
    <li><b>Guests</b>: must guests carry a GHIN Index, any handicap limit, any limit on how often a guest can play?</li>
    <li><b>Entry fee</b> per team and what it includes; can members charge it to their account?</li>
    <li><b>Prizes</b> per flight, plus any overall champion or shoot-out.</li>
    <li><b>2026 champions</b> for both events, so the results pages can list them.</li>
    <li><b>Fall Member-Member</b>: is it a separate event from the Men's Member-Member, and how is it different?</li>
    <li><b>Louisiana Open</b>: a KATC story says the Chitimacha Louisiana Open dropped Le Triomphe. Should it come off the club calendar?</li></ol></section>`;
    return h.replace('<section class="card msg"',add+'<section class="card msg"'); };

  /* ---------- Build log admin page ---------- */
  V["admin-buildlog"]=()=>{ if(!isAdmin()) return `<section class="card"><h2>Admins only</h2><p>This page opens for event admins visiting from their Birdie Board Solutions login.</p></section>`;
    setTimeout(loadLog,0);
    return `<section class="card"><div class="eyebrow">Admin · Build log</div><h2>Site build log</h2><p class="small muted">What has been built, what is next, and anything waiting on Kevin.</p><div id="blBody" class="small">Loading…</div></section>`; };
  function loadLog(){ const el=document.getElementById("blBody"); if(!el) return;
    fetch("assets/build-log.json",{cache:"no-store"}).then(r=>r.json()).then(L=>{
      el.innerHTML=`${(L.waitingOnKevin&&L.waitingOnKevin.length)?`<div class="bl-entry" style="border-color:#b3261e"><h4>Waiting on Kevin</h4><ul>${L.waitingOnKevin.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:`<p><span class="chip ok">Nothing waiting on Kevin</span></p>`}
      <h3 style="margin-top:12px">Event status</h3><div class="tw"><table><thead><tr><th>Event</th><th>Status</th></tr></thead><tbody>${(L.status||[]).map(s=>`<tr><td>${esc(s.event)}</td><td>${esc(s.status)}</td></tr>`).join("")}</tbody></table></div>
      ${(L.entries||[]).slice().reverse().map(e=>`<div class="bl-entry"><h4>${esc(e.time)}</h4><p><b>Built:</b> ${esc(e.built)}</p><p><b>Next:</b> ${esc(e.next)}</p><p class="muted">Research credits: ${esc(e.credits)}</p></div>`).join("")}`;
    }).catch(()=>{ el.textContent="The build log file could not be loaded in this view."; }); }
  if(typeof ADMIN_TABS!=="undefined" && !ADMIN_TABS.some(t=>t[0]==="admin-buildlog")) ADMIN_TABS.splice(ADMIN_TABS.length-1,0,["admin-buildlog","Build log"]);

  render();
})();
