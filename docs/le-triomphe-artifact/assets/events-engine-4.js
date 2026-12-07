/* Le Triomphe event engine, part 4 (build-out run 4, Nov 14 2026).
   Charity outings. A reusable charity-scramble builder (window.LTCharity) plus its first event:
   the Mike Maraist Memorial Invitational 2027 (Maraist Family Foundation).
   Public facts come from maraistfamilyfoundation.org/invitational.html (2026 edition, read Nov 14 2026):
   4-player scramble, 36 teams, morning shotgun, $1,600 per foursome, Friday kickoff party, sponsor tiers,
   beneficiaries, payment by card / check / PayPal with a 501(c)(3) gift receipt. Everything else is marked "to confirm".
   Loads after events-engine-3.js; uses index.html globals (V, state, EVENTS, ETYPES, COURSE, FEATURED, render, esc, money, toast).
   Preview data only. Nothing is sent to anyone. */
(function(){
  if(typeof V==="undefined"||typeof EVENTS==="undefined") return;
  const isAdmin=()=>state.role==="admin";
  const ord=n=>n+(["th","st","nd","rd"][(n%100>10&&n%100<14)?0:(n%10<4?n%10:0)]||"th");
  const tp=n=>n===0?"E":(n>0?"+"+n:String(n));
  function seed(n){ let s=n; return ()=>{s=(s*9301+49297)%233280;return s/233280;}; }
  const HOLES=COURSE.map(h=>({n:h.n,name:h.name,p:h.p,si:h.si,y:h.y}));
  const PAR=HOLES.reduce((a,h)=>a+h.p,0);
  const PAR3=HOLES.filter(h=>h.p===3).map(h=>h.n), PAR5=HOLES.filter(h=>h.p===5).map(h=>h.n);

  /* one-time styles for charity pages */
  const css=document.createElement("style");
  css.textContent=`.thermo{margin:10px 0 4px}.thermo .bar{height:16px;border-radius:8px;background:#eee8cf;overflow:hidden;border:1px solid var(--line)}
  .thermo .fill{height:100%;background:linear-gradient(90deg,#87BA45,#5c8f2b)}
  .thermo .nums{display:flex;justify-content:space-between;font-size:.82rem;margin-top:4px}
  .tier{border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:6px;background:#fff;padding:12px}
  .tier h4{margin:0 0 2px;font-size:1rem}.tier .price{font-weight:700;color:var(--green-deep)}
  .tier ul{margin:6px 0 0 1.1em;padding:0;font-size:.85rem}.tier .who{margin-top:6px;font-size:.8rem}
  .benef{border:1px solid var(--line);border-radius:6px;padding:12px;background:linear-gradient(135deg,#fff,#f6f2df)}
  .holegrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
  .holegrid .hs{border:1px dashed var(--gold);border-radius:6px;padding:8px;background:#fff;font-size:.82rem}
  .holegrid .hs.taken{border-style:solid;border-color:var(--green-deep);background:#eef5e4}
  .holegrid .hs b{display:block}`;
  document.head.appendChild(css);

  /* ============ builder ============ */
  function build(EV){
    const P0=EV.p; /* DOM prefix */
    const ALIAS=EV.alias||{};
    [EV.id,...Object.keys(ALIAS)].forEach(id=>{const e=EVENTS.find(x=>x.id===id); if(e) e.built=true;});
    let S=null;
    function sampleTeams(){ const r=seed(EV.seed||7070), out=[];
      for(let t=0;t<EV.sampleTeams;t++){ const ps=[]; for(let i=0;i<4;i++) ps.push({n:`Sample player ${t*4+i+1}`,ghin:"",idx:+(3+r()*24).toFixed(1),shirt:["M","L","XL","2XL"][(t+i)%4]});
        out.push({id:"t"+(t+1),name:`Sample team ${t+1}`,co:t%5===0?`Sample company ${t/5+1}`:"",ps,pay:["Card","Check or cash at the shop","Member account"][t%3],paid:t%7!==6,sample:true}); }
      return out; }
    function sampleScores(teams){ const r=seed(EV.seed2||919), sc={};
      teams.forEach((t,ti)=>{ const thru=[18,18,18,17,16,16,15,14,13,12,11,10,9,8,7,6,5,4][ti%18], th=teamHcp(t);
        const g=HOLES.map((h,k)=>k<thru?Math.max(2,h.p+Math.round(r()*1.6-1.15+th/40)):null);
        const d=HOLES.map((h,k)=>k<thru?Math.floor(r()*4):null);
        sc[t.id]={g,d,attM:thru===18&&ti<2,attC:thru===18&&ti<2,ver:false}; });
      return sc; }
    function store(){ if(!S){ S={pct:EV.pct.slice(),flights:EV.flights,minDrives:EV.minDrives,first:EV.first,dates:"",fee:EV.fee,goal:EV.goal,
        prizes:EV.prizes.slice(),grossPrize:true,ctp:EV.ctp.slice(),ld:EV.ld.slice(),contests:{},issued:{},sampleOn:true,lbF:0,lbMode:"net",
        sponsors:[],holes:{},party:[],donations:0};
        S.teams=sampleTeams(); S.scores=sampleScores(S.teams);
        S.sponsors=EV.sampleSponsors.map((x,i)=>({id:"s"+i,...x,sample:true}));
        EV.sampleHoles.forEach(([h,txt])=>S.holes[h]={by:"Sample sponsor",txt,sample:true});
        S.party=[{n:"Sample guest 1",q:2,pay:"Card",paid:true,sample:true},{n:"Sample guest 2",q:1,pay:"Check or cash at the shop",paid:false,sample:true}]; }
      return S; }

    /* ---- scoring (men's par from the club card; tees to confirm) ---- */
    const ch=idx=>Math.max(0,Math.round(idx));
    function teamHcp(t){ const s=S||{pct:EV.pct}; const c=t.ps.map(p=>ch(p.idx||0)).sort((a,b)=>a-b);
      return Math.round(c.reduce((a,v,i)=>a+v*(s.pct[i]||0)/100,0)*10)/10; }
    function tc(t){ const c=store().scores[t.id]; if(!c) return {thru:0,gross:0,net:0,gPar:0,nPar:0,th:teamHcp(t)};
      let thru=0,gross=0,par=0; HOLES.forEach((h,k)=>{ const v=c.g[k]; if(v==null||isNaN(v)) return; thru++; gross+=v; par+=h.p; });
      const th=teamHcp(t), full=Math.round(th), adj=thru===18?full:Math.round(full*thru/18);
      return {thru,gross,net:gross-adj,gPar:gross-par,nPar:gross-adj-par,th,c}; }
    function flights(){ const s=store(), arr=[...s.teams].sort((a,b)=>teamHcp(a)-teamHcp(b)), n=Math.max(1,Math.min(s.flights,arr.length||1)), out=[]; let st=0;
      const names=["First","Second","Third","Fourth","Fifth","Sixth"];
      for(let f=0;f<n;f++){ const size=Math.floor(arr.length/n)+(f<arr.length%n?1:0); if(size) out.push({name:(names[f]||("Flight "+(f+1)))+" flight",list:arr.slice(st,st+size)}); st+=size; }
      return out; }
    function standings(list,mode){ const rows=list.map(t=>{ const c=tc(t); return {t,c,score:mode==="gross"?c.gPar:c.nPar,done:c.thru===18}; });
      rows.sort((a,b)=>(a.c.thru?0:1)-(b.c.thru?0:1)||a.score-b.score||b.c.thru-a.c.thru);
      let place=0,last=null; rows.forEach((r,i)=>{ if(r.score!==last){place=i+1;last=r.score;} r.place=place; });
      rows.forEach(r=>r.tie=rows.filter(o=>o.place===r.place).length>1); return rows; }
    function starts(){ const s=store(), all=[]; flights().forEach(d=>d.list.forEach(t=>all.push({t,d:d.name})));
      return all.map((x,i)=>{ const slot=Math.floor(i/2), side=i%2?"B":"A"; return {...x,slot,side,when:s.first,hole:"#"+((slot%18)+1)+(slot>=18?" (second wave)":"")}; }); }
    function markerOf(t){ const st=starts(), me=st.find(x=>x.t===t); if(!me) return null; const o=st.find(x=>x.slot===me.slot&&x.t!==t); return o?o.t:null; }
    function driveCounts(t){ const c=(store().scores[t.id]||{}).d||[]; return t.ps.map((p,i)=>c.filter(v=>v===i).length); }

    /* ---- money ---- */
    function raised(){ const s=store(); const fee=parseFloat(String(s.fee).replace(/[^0-9.]/g,""))||0;
      const teams=s.teams.filter(t=>t.paid).length*fee;
      const sp=s.sponsors.filter(x=>x.status==="Paid").reduce((a,x)=>a+(+x.amt||0),0);
      const pledged=s.sponsors.filter(x=>x.status==="Pledged").reduce((a,x)=>a+(+x.amt||0),0);
      const holes=Object.values(s.holes).filter(h=>h.paid!==false).length*EV.holePrice;
      const party=s.party.filter(p=>p.paid).reduce((a,p)=>a+p.q*EV.partyPrice,0);
      const don=+s.donations||0;
      return {teams,sp,pledged,holes,party,don,total:teams+sp+holes+party+don}; }
    function thermo(){ const s=store(), r=raised(), goal=+s.goal||1, pct=Math.min(100,Math.round(r.total/goal*100));
      return `<div class="thermo" role="img" aria-label="${money(r.total)} raised of a ${money(goal)} goal"><div class="bar"><div class="fill" style="width:${pct}%"></div></div>
        <div class="nums"><span><b>${money(r.total)}</b> raised${s.sampleOn?" (sample figures)":""}</span><span>Goal ${money(goal)} <span class="tbd">to confirm</span></span></div></div>`; }

    /* ---- routing ---- */
    const PUB0=[["","Event"],["rules","Format & rules"],["enter","Enter a team"],["party","Kickoff party"],["sponsor","Sponsor"],["flights","Flights"],["tees","Starting holes"],["board","Leaderboard"],["card","Scorecard"],["contests","Contests"],["results","Results"],["sponsors","Sponsors"],["photos","Photos"]];
    const ADM0=[["a-setup","Setup"],["a-teams","Teams"],["a-sponsors","Sponsors"],["a-party","Party list"],["a-flights","Flight builder"],["a-starts","Start sheet"],["a-scores","Scores"],["a-prizes","Prizes & contests"],["a-funds","Fundraising"],["a-msg","Messages"]];
    const PUB=PUB0.filter(([k])=>EV.partyName||k!=="party"), ADM=ADM0.filter(([k])=>EV.partyName||k!=="a-party");
    const href=sub=>"#event-"+EV.id+(sub?"~"+sub:"");
    const prevStub=V.eventStub;
    V.eventStub=raw=>{ const [rid,sub0]=raw.split("~"); let sub=sub0||""; if(!EV.partyName&&(sub==="party"||sub==="a-party")) sub="";
      if(rid!==EV.id&&!ALIAS[rid]) return prevStub(raw);
      if(sub.startsWith("a-")&&!isAdmin()) return shell(rid,sub,`<section class="card"><h2>Admins only</h2><p>Admin pages open on their own when an event admin visits from their Birdie Board Solutions login. Nothing else to sign in to.</p></section>`);
      const page=(P[sub]||P[""])();
      queueMicrotask(()=>wire(sub));
      return shell(rid,sub,page); };
    function shell(rid,sub,page){ const T=ETYPES[EV.k], adm=sub.startsWith("a-")&&isAdmin();
      const tabs=(adm?ADM:PUB).map(([k,l])=>`<a href="${href(k)}" ${k===sub?'aria-current="page"':""}>${l}</a>`).join("");
      return `<section class="evhead" style="--c:${T.c}"><div class="evtop"><span class="evic" aria-hidden="true">${T.i}</span><div><div class="eyebrow" style="color:var(--gold)"><a href="#calendar" style="color:inherit">Club calendar</a> · ${EV.year}</div>
        <h1>${esc(EV.name)}</h1><div class="row" style="margin-top:4px"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="chip wait">${esc(EV.chip)}</span>${rid!==EV.id?`<span class="chip no">Showing ${EV.year} · ${esc(ALIAS[rid])} held</span>`:""}</div></div></div>
        <nav class="evtabs" aria-label="${esc(EV.name)} sections">${tabs}${isAdmin()?`<a class="adm" href="${href(adm?"":"a-setup")}">${adm?"Player view":"Admin desk"}</a>`:""}</nav></section>
        ${rid!==EV.id?`<section class="card small">${EV.pastNote}</section>`:""}${page}`; }

    /* ---- public pages ---- */
    const P={};
    P[""]=()=>{ const s=store(), f=flights();
      return `<div class="grid2"><section class="card"><div class="eyebrow">${esc(EV.eyebrow)}</div><h2>${esc(EV.name)} ${EV.year}</h2><p>${esc(EV.blurb)}</p>
        <div class="row" style="margin-top:10px"><a class="btn gold" href="${href("enter")}">Enter a team</a><a class="btn" href="${href("sponsor")}">Become a sponsor</a><a class="btn ghost" href="${href("board")}">Live leaderboard</a></div>
        <p class="small muted" style="margin-top:10px">${esc(EV.facts)}</p></section>
        <section class="card"><h3>At a glance</h3><table class="small"><tbody>${EV.glance(s).map(([a,b])=>`<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</tbody></table></section></div>
        <section class="card"><div class="eyebrow">Where the money goes</div><h3>${esc(EV.benefTitle)}</h3><div class="benef">${EV.benefHtml}</div>${thermo()}<p class="small muted">${esc(EV.lastYear)}</p></section>
        <section class="card"><h3>${esc(f[0]?f[0].name:"Leaderboard")} right now</h3><p class="small muted">Sample teams shown so you can see how the board works. Real teams replace them when entries open.</p>${f[0]?table(f[0].list,"net",false,5):""}</section>`; };
    P.rules=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Format and rules</div><h2>How the scramble is played</h2><ul>
      <li>Teams of four. Everyone tees off; the team picks the best shot, and every player plays the next shot from there (within one club-length, no closer to the hole). Repeat until the ball is holed. One team score per hole.</li>
      <li>${esc(EV.startLine)} Two teams share each starting hole (A and B) and keep each other's card.</li>
      <li><b>Drives</b>: ${s.minDrives?`each player's drive must be used at least ${s.minDrives} times`:"no minimum-drive rule"} <span class="tbd">to confirm</span>. The scorecard tracks whose drive was used either way.</li>
      <li><b>Team handicap</b>: course handicaps from lowest to highest × ${s.pct.join("% / ")}%, added together <span class="tbd">to confirm</span>. Net = team gross minus team handicap.</li>
      <li>Teams are placed in ${s.flights} flights by team handicap. Net prizes in each flight${s.grossPrize?", plus an overall low-gross prize":""} <span class="tbd">to confirm</span>.</li>
      <li>Contests: ${EV.contestLine}</li>
      <li>Scores are entered and attested digitally, then verified by the committee before the awards reception.</li>
      <li>Ties: card-off from the last six holes, then last three, then the 18th <span class="tbd">to confirm</span>.</li></ul>
      <p class="small"><span class="tbd">To confirm with the committee</span> ${EV.confirm.map(esc).join(" · ")}.</p></section>
      <section class="card"><h3>The course</h3><p class="small muted">Le Triomphe, Robert Trent Jones Jr. design, par ${PAR}. Hole names, par and handicap from the club scorecard. Tees for the outing: <span class="tbd">to confirm</span>.</p>
      <div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${HOLES.map(h=>`<th class="hn">${h.n}</th>`).join("")}<th class="hn">Tot</th></tr></thead><tbody>
      <tr><td>Name</td>${HOLES.map(h=>`<td class="small">${esc(h.name)}</td>`).join("")}<td></td></tr>
      <tr><td>Par</td>${HOLES.map(h=>`<td>${h.p}</td>`).join("")}<td>${PAR}</td></tr>
      <tr><td>Handicap</td>${HOLES.map(h=>`<td>${h.si}</td>`).join("")}<td></td></tr></tbody></table></div></section>`; };
    P.enter=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">${esc(EV.name)} ${EV.year}</div><h2>Enter a foursome</h2>
      <p class="small muted">Preview form. Entries stay on this screen and are not sent anywhere. GHIN is just a handicap number, not a login. ${esc(EV.teamIncludes)}</p>
      <form id="${P0}Reg" style="margin-top:12px;display:grid;gap:12px"><div class="f"><div><label for="${P0}TN">Team name</label><input id="${P0}TN" type="text"></div><div><label for="${P0}Co">Company (if a company team)</label><input id="${P0}Co" type="text"></div></div>
      <div class="grid2">${[0,1,2,3].map(i=>`<fieldset><legend>Player ${i+1}${i===0?" (captain)":""}</legend><div class="f">
        <div><label for="${P0}N${i}">Full name</label><input id="${P0}N${i}" type="text" ${i===0?"required":""}></div>
        <div><label for="${P0}G${i}">GHIN number (optional)</label><input id="${P0}G${i}" type="text" inputmode="numeric"></div>
        <div><label for="${P0}I${i}">Handicap Index</label><input id="${P0}I${i}" type="number" step="0.1" placeholder="from GHIN"></div>
        <div><label for="${P0}S${i}">Shirt size</label><select id="${P0}S${i}">${["S","M","L","XL","2XL","3XL"].map(x=>`<option ${x==="L"?"selected":""}>${x}</option>`).join("")}</select></div></div></fieldset>`).join("")}</div>
      <div class="grid2"><fieldset><legend>Payment</legend><p class="small">Foursome: <b>${esc(s.fee)}</b> <span class="tbd">2027 price to confirm</span></p>
        <label class="check"><input type="radio" name="${P0}pay" value="Card" checked> Pay by card</label>
        <label class="check"><input type="radio" name="${P0}pay" value="Check or cash at the shop"> Check or cash at the golf shop</label>
        <label class="check"><input type="radio" name="${P0}pay" value="Member account"> Charge a Le Triomphe member account</label>
        <p class="small muted">${esc(EV.payNote)}</p></fieldset>
      <fieldset><legend>Extras</legend>${EV.partyName?`<label class="check"><input type="checkbox" id="${P0}Party" checked> ${esc(EV.partyCheck)}</label>`:""}${EV.addOn?`<label class="check"><input type="checkbox" id="${P0}Add1"> ${esc(EV.addOn)}</label>`:""}
        <label for="${P0}Note">Note to the committee</label><textarea id="${P0}Note" style="min-height:70px" placeholder="Pairing requests, a player still to name, receipt name for the gift receipt"></textarea>
        <div class="row" style="margin-top:10px"><button class="btn gold" type="submit">Submit foursome</button></div><p class="small muted" id="${P0}Out" aria-live="polite"></p></fieldset></div></form></section>`; };
    P.party=()=>{ const s=store(), n=s.party.reduce((a,p)=>a+p.q,0); return `<section class="card"><div class="eyebrow">${esc(EV.partyWhen)}</div><h2>${esc(EV.partyName)}</h2><p>${esc(EV.partyBlurb)}</p>
      <table class="small" style="margin-top:8px"><tbody>${EV.partyFacts.map(([a,b])=>`<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</tbody></table></section>
      <section class="card"><h3>Party tickets (not playing)</h3><p class="small muted">Preview form; nothing is sent. Golfers do not need this: their tickets come with the foursome.</p>
      <form id="${P0}Pty" class="f" style="margin-top:8px"><div><label for="${P0}PN">Name</label><input id="${P0}PN" type="text" required></div>
       <div><label for="${P0}PQ">Tickets (${money(EV.partyPrice)} each)</label><input id="${P0}PQ" type="number" min="1" max="10" value="2"></div>
       <div><label for="${P0}PP">Payment</label><select id="${P0}PP"><option>Card</option><option>Check or cash at the shop</option><option>Member account</option></select></div>
       <div style="align-self:end"><button class="btn gold" type="submit">Reserve tickets</button></div></form><p class="small muted" id="${P0}POut" aria-live="polite"></p>
       <p class="small muted">${n} party tickets reserved on this screen so far${s.sampleOn?" (includes samples)":""}. Limited availability.</p></section>`; };
    function tierCards(admin){ const s=store(); return `<div class="grid3">${EV.tiers.map(t=>{ const who=s.sponsors.filter(x=>x.tier===t.k);
      return `<div class="tier"><div class="eyebrow">${esc(t.role)}</div><h4>${esc(t.name)}</h4><div class="price">${t.price?money(t.price):'<span class="tbd">price to confirm</span>'}</div><ul>${t.gets.map(g=>`<li>${esc(g)}</li>`).join("")}</ul>
        <div class="who">${who.length?who.map(x=>`<span class="chip ${x.status==="Paid"?"ok":"wait"}">${esc(x.name)}${x.sample?" (sample)":""}</span>`).join(" "):'<span class="muted">Open</span>'}${t.max?` <span class="small muted">· ${Math.max(0,t.max-who.length)} of ${t.max} open</span>`:""}</div></div>`; }).join("")}</div>`; }
    function holeGrid(){ const s=store(); return `<div class="holegrid">${HOLES.map(h=>{ const x=s.holes[h.n]; return `<div class="hs ${x?"taken":""}"><b>#${h.n} ${esc(h.name)}</b>${x?`<span>“${esc(x.txt)}”</span><div class="muted">${esc(x.by)}${x.sample?" (sample)":""}</div>`:`<span class="muted">Open · ${money(EV.holePrice)}</span>`}</div>`; }).join("")}</div>`; }
    P.sponsor=()=>`<section class="card"><div class="eyebrow">Sponsorship</div><h2>Sponsor the ${esc(EV.name)}</h2><p>${esc(EV.sponsorIntro)}</p><p class="small muted">${EV.tierNote||`Tiers and prices from the ${EV.year-1} edition; ${EV.year} package <span class="tbd">to confirm</span>.`}</p></section>
      ${tierCards(false)}
      ${EV.holePrice?`<section class="card"><h3>${esc(EV.holeTitle)}</h3><p class="small muted">${esc(EV.holeBlurb)}</p>${holeGrid()}</section>`:""}
      <section class="card"><h3>Pledge a sponsorship</h3><p class="small muted">Preview form; nothing is sent. The committee follows up for your logo and payment.</p>
      <form id="${P0}Sp" class="f" style="margin-top:8px"><div><label for="${P0}SN">Business or family name</label><input id="${P0}SN" type="text" required></div>
       <div><label for="${P0}ST">Tier</label><select id="${P0}ST">${EV.tiers.map(t=>`<option value="${t.k}">${esc(t.name)}${t.price?" · "+money(t.price):""}</option>`).join("")}${EV.holePrice?`<option value="hole">${esc(EV.holeTitle)} · ${money(EV.holePrice)}</option>`:""}</select></div>
       ${EV.holePrice?`<div><label for="${P0}SH">${esc(EV.holeLabel||"Hole and saying (hole sign only)")}</label><input id="${P0}SH" type="text" placeholder="${esc(EV.holePh||"e.g. 7: your favorite saying")}"></div>`:""}
       <div><label for="${P0}SC">Contact email or phone</label><input id="${P0}SC" type="text"></div>
       <div style="align-self:end"><button class="btn gold" type="submit">Pledge</button></div></form><p class="small muted" id="${P0}SOut" aria-live="polite"></p></section>`;
    P.sponsors=()=>`<section class="card"><div class="eyebrow">Sponsors</div><h2>Thank you to our sponsors</h2><p class="small muted">${esc(EV.thanks)}</p></section>
      <div class="grid3"><div class="sp bb"><div><div class="eyebrow">Technology sponsor</div><b style="font-size:1.15rem;color:var(--green-deep)">Birdie Board Solutions</b><p class="small muted">Entries, sponsors, live scoring and results</p></div></div>
      ${EV.tiers.map(t=>{ const who=store().sponsors.filter(x=>x.tier===t.k&&x.status!=="Prospect"); return `<div class="sp"><div><div class="eyebrow">${esc(t.role)}</div><b>${who.length?who.map(x=>esc(x.name)).join(" · "):"Available"}</b><p class="small muted">${esc(t.name)}</p></div></div>`; }).join("")}</div>
      ${EV.pastSponsors?`<section class="card"><h3>${EV.year-1} sponsors</h3><p class="small">${EV.pastSponsors}</p></section>`:""}`;
    function posters(){ return `<div class="grid3">${flights().map(d=>`<section class="poster"><h3>${d.name}</h3><p class="small muted" style="padding:6px 12px 0">${d.list.length} teams${d.list.length?` · team handicap ${teamHcp(d.list[0]).toFixed(1)} to ${teamHcp(d.list[d.list.length-1]).toFixed(1)}`:""}</p><div class="tw"><table><thead><tr><th>Team</th><th class="r">Team hcp</th></tr></thead><tbody>${d.list.map(t=>`<tr><td><b>${esc(t.name)}</b><div class="small muted">${t.ps.map(p=>esc(p.n)).join(" · ")}</div></td><td class="r">${teamHcp(t).toFixed(1)}</td></tr>`).join("")}</tbody></table></div></section>`).join("")}</div>`; }
    P.flights=()=>`<section class="card"><div class="eyebrow">Flights</div><h2>Flights by team handicap</h2><p class="small muted">Set when entries close: teams sorted by team handicap (lowest in the First flight) and split evenly. Sample teams shown.</p></section>${posters()}`;
    function startTable(){ return `<div class="tw"><table><thead><tr><th>Start</th><th>Hole</th><th>Team</th><th>Players</th><th>Keeps the card of</th></tr></thead><tbody>
      ${starts().map(x=>{const m=markerOf(x.t);return `<tr><td>${esc(x.when)}</td><td>${esc(x.hole)}${x.side}</td><td><b>${esc(x.t.name)}</b><div class="small muted">${esc(x.d)}</div></td><td class="small">${x.t.ps.map(p=>esc(p.n)).join(" · ")}</td><td>${m?esc(m.name):'<span class="chip wait">Odd team: committee keeps card</span>'}</td></tr>`;}).join("")}</tbody></table></div>`; }
    P.tees=()=>`<section class="card"><div class="eyebrow">Starting holes</div><h2>Shotgun starting holes</h2><p class="small muted">All teams start at ${esc(store().first)} <span class="tbd">to confirm</span>. Two teams per hole (A and B) keep each other's card. Sample teams shown.</p>${startTable()}</section>`;
    function table(list,mode,prizes,limit){ const s=store(); let rows=standings(list,mode); if(limit) rows=rows.slice(0,limit);
      return `<div class="tw"><table><thead><tr><th>Pos</th><th>Team</th><th class="r">Gross</th><th class="r">Team hcp</th><th class="r">Net</th><th class="r">To par</th><th class="r">Thru</th>${prizes?'<th class="r">Prize</th>':""}</tr></thead><tbody>
      ${rows.map(r=>`<tr class="${r.place===1&&r.c.thru?"p1":""}"><td class="place">${r.c.thru?(r.tie?"T":"")+r.place:"–"}</td><td class="team"><b>${esc(r.t.name)}</b><span class="small muted lsps">${r.t.ps.map(p=>esc(p.n)).join(" · ")}</span></td><td class="r">${r.c.thru?r.c.gross:"–"}</td><td class="r">${r.c.th.toFixed(1)}</td><td class="r"><b>${r.c.thru?r.c.net:"–"}</b></td><td class="r"><b>${r.c.thru?tp(r.score):"–"}</b></td><td class="r">${r.done?"F":r.c.thru||"–"}</td>${prizes?`<td class="r prize">${r.done&&mode==="net"&&r.place<=s.prizes.length?(r.tie?"tie: card-off":esc(s.prizes[r.place-1])):""}</td>`:""}</tr>`).join("")}</tbody></table></div>`; }
    P.board=()=>{ const s=store(), d=flights(), opts=[...d.map((x,i)=>[String(i),x.name.replace(" flight","")]),["all","Overall"]], f=s.lbF==="all"?"all":Math.min(+s.lbF,d.length-1);
      const list=f==="all"?s.teams:d[f].list, title=f==="all"?"Overall":d[f].name;
      return `<section class="card"><div class="eyebrow">Live leaderboard</div><h2>Leaderboard</h2><p class="small muted">Net decides flight prizes; Overall gross shows the low-gross team. Places update as cards are attested. Sample scores, mid-round; net to par is prorated for holes played.</p>
      <div class="row" style="margin-top:8px"><div class="seg" role="group" aria-label="Flight" style="flex-wrap:wrap">${opts.map(([k,l])=>`<button type="button" data-${P0}f="${k}" aria-pressed="${String(f)===k}">${l}</button>`).join("")}</div>
      <div class="seg" role="group" aria-label="Scoring">${[["net","Net"],["gross","Gross"]].map(([k,l])=>`<button type="button" data-${P0}m="${k}" aria-pressed="${s.lbMode===k}">${l}</button>`).join("")}</div></div></section>
      <section class="poster"><h3>${esc(title)} · ${s.lbMode}</h3>${table(list,s.lbMode,f!=="all")}<p class="small muted" style="padding:8px 12px">Flight prizes (preview): ${s.prizes.map((p,i)=>ord(i+1)+" "+esc(p)).join(" · ")} <span class="tbd">to confirm</span>.</p></section>`; };
    let sel=null;
    P.card=()=>{ const s=store(); if(!s.teams.length) return `<section class="card"><p>No teams yet.</p></section>`;
      const t=s.teams.find(x=>x.id===sel)||s.teams[0]; sel=t.id;
      const c=s.scores[t.id]=s.scores[t.id]||{g:Array(18).fill(null),d:Array(18).fill(null),attM:false,attC:false,ver:false};
      const calc=tc(t), mk=markerOf(t), dc=driveCounts(t), left=18-calc.thru;
      return `<section class="card"><div class="eyebrow">Digital scorecard</div><h2>Keep the card for the other team</h2>
      <p class="small muted">One team score per hole, plus whose drive the team used. Scores are entered and attested digitally: the marker attests, then the team captain attests, and the card goes to the committee.</p>
      <div class="row small" style="margin:8px 0"><label for="${P0}T" style="margin:0">Team</label><select id="${P0}T" style="max-width:260px">${s.teams.map(x=>`<option value="${x.id}" ${x.id===t.id?"selected":""}>${esc(x.name)}</option>`).join("")}</select></div>
      <p class="small">Marker: <b>${mk?esc(mk.name):"committee"}</b> · Team handicap ${calc.th.toFixed(1)} · Captain ${esc(t.ps[0].n)}</p>
      <div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${HOLES.map(h=>`<th class="hn">${h.n}</th>`).join("")}<th class="hn">Tot</th></tr></thead><tbody>
      <tr><td>Par</td>${HOLES.map(h=>`<td>${h.p}</td>`).join("")}<td>${PAR}</td></tr>
      <tr class="team"><td class="team">Team score</td>${HOLES.map((h,k)=>`<td><input aria-label="Team score hole ${h.n}" data-${P0}g="${k}" inputmode="numeric" maxlength="2" value="${c.g[k]??""}" ${c.ver?"disabled":""}></td>`).join("")}<td class="team">${calc.gross||""}</td></tr>
      <tr><td>Drive used</td>${HOLES.map((h,k)=>`<td><select aria-label="Drive used on hole ${h.n}" data-${P0}dr="${k}" style="width:3.2em;padding:1px" ${c.ver?"disabled":""}><option value="">–</option>${t.ps.map((p,i)=>`<option value="${i}" ${c.d[k]===i?"selected":""}>${i+1}</option>`).join("")}</select></td>`).join("")}<td></td></tr></tbody></table></div>
      <div class="row small" style="margin-top:8px">${t.ps.map((p,i)=>{ const need=Math.max(0,s.minDrives-dc[i]); return `<span class="chip ${need===0?"ok":need>left?"no":"wait"}">${i+1}. ${esc(p.n.replace("Sample player","P"))}: ${dc[i]} drive${dc[i]===1?"":"s"}${need?` · needs ${need}`:""}</span>`;}).join(" ")}</div>
      <div class="row" style="margin-top:10px"><button class="btn" type="button" id="${P0}AM" ${c.attM?"disabled":""}>Marker attest</button><button class="btn" type="button" id="${P0}AC" ${c.attC?"disabled":""}>Captain attest</button>
      ${c.attM?'<span class="chip ok">Marker attested</span>':'<span class="chip wait">Marker</span>'} ${c.attC?'<span class="chip ok">Captain attested</span>':'<span class="chip wait">Captain</span>'} ${c.ver?'<span class="chip gold">Verified by committee</span>':c.attM&&c.attC?'<span class="chip gold">With the committee</span>':""}</div>
      <p class="small muted" style="margin-top:6px">Thru ${calc.thru} · gross ${calc.gross||0} (${tp(calc.gPar||0)}) · net ${calc.net||0} (${tp(calc.nPar||0)}).</p></section>`; };
    function contestRows(admin){ const s=store(), list=[...s.ctp.map(h=>({k:"ctp-"+h,l:`Closest to the pin · #${h} ${esc(HOLES[h-1].name)}`})),...s.ld.map(h=>({k:"ld-"+h,l:`Longest drive · #${h} ${esc(HOLES[h-1].name)}`}))];
      return `<div class="tw"><table><thead><tr><th>Contest</th><th>Winner</th>${admin?"<th>Prize issued</th>":""}</tr></thead><tbody>${list.map(x=>`<tr><td>${x.l}</td><td>${admin?`<input type="text" data-${P0}c="${x.k}" value="${esc(s.contests[x.k]||"")}" placeholder="Winner's name" aria-label="Winner for ${x.l}">`:(s.contests[x.k]?esc(s.contests[x.k]):'<span class="muted">Posts during the round</span>')}</td>${admin?`<td><label class="check"><input type="checkbox" data-${P0}ci="${x.k}" ${s.issued[x.k]?"checked":""}> Issued</label></td>`:""}</tr>`).join("")}</tbody></table></div>`; }
    P.contests=()=>`<section class="card"><div class="eyebrow">Contests</div><h2>On-course contests</h2><p class="small muted">${esc(EV.contestNote)}</p>${contestRows(false)}</section>`;
    P.results=()=>{ const s=store(), all=s.teams.length&&s.teams.every(t=>(s.scores[t.id]||{}).ver);
      const lowG=all?standings(s.teams,"gross")[0]:null;
      return `<section class="card"><div class="eyebrow">Results</div><h2>${esc(EV.name)} results</h2><p>${all?"Final results, verified by the committee.":"Final results post here on their own once the committee verifies every card."}</p>${all&&s.grossPrize&&lowG?`<p><span class="chip gold">Overall low gross</span> <b>${esc(lowG.t.name)}</b> · ${lowG.c.gross} (${tp(lowG.c.gPar)})</p>`:""}</section>
      ${all?`<div class="grid3">${flights().map(d=>`<section class="poster"><h3>${d.name}</h3>${table(d.list,"net",true,3)}</section>`).join("")}</div>`:""}
      <section class="card"><h3>Past years</h3><table class="small"><tbody>${EV.past.map(([a,b])=>`<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</tbody></table></section>`; };
    P.photos=()=>`<section class="card"><div class="eyebrow">Photos</div><h2>Photos</h2><p class="small muted">Players add photos from their phones during the round${EV.partyName?" and the party":""}. Course photos below until the committee shares event photos.</p></section>
      <div class="gal"><figure><img src="assets/course-tee-view.jpg" alt="Tee view at Le Triomphe"><figcaption>The Robert Trent Jones Jr. course</figcaption></figure>
      <figure><img src="assets/course-clubhouse-view.jpg" alt="Fairway toward the Le Triomphe clubhouse"><figcaption>Awards reception at the clubhouse</figcaption></figure>
      <figure><img src="assets/club-scorecard.jpg" alt="Le Triomphe scorecard"><figcaption>Eighteen named holes, Firefox to Triumph</figcaption></figure></div>`;

    /* ---- admin ---- */
    function msg(key){ const D=EV.msgs(key,store()); const k=P0+"-"+key;
      return `<section class="card msg"><div class="eyebrow">Group text and email</div><h3>Auto-drafted message</h3><p class="small muted">To: ${esc(D[0])}. Edit the brackets, then copy. Nothing is sent from this page.</p>
      <div class="grid2"><div><label for="sms-${k}">Text message</label><textarea id="sms-${k}" style="min-height:96px">${esc(D[1])}</textarea><button class="btn sm" type="button" data-copy="sms-${k}">Copy text</button></div>
      <div><label for="em-${k}">Email</label><input id="ems-${k}" type="text" value="${esc(D[2])}" aria-label="Email subject" style="margin-bottom:6px"><textarea id="em-${k}">${esc(D[3])}</textarea><button class="btn sm" type="button" data-copy="em-${k}" data-subj="ems-${k}">Copy email</button></div></div></section>`; }
    P["a-setup"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Setup</div><h2>${EV.year} ${esc(EV.name)}</h2>
      <form class="f" style="margin-top:10px">
       <div><label for="${P0}D">Dates</label><input id="${P0}D" type="text" placeholder="${esc(EV.chip)}" value="${esc(s.dates)}"></div>
       <div><label for="${P0}Fe">Foursome price</label><input id="${P0}Fe" type="text" value="${esc(s.fee)}"></div>
       <div><label for="${P0}Go">Fundraising goal ($)</label><input id="${P0}Go" type="number" value="${s.goal}"></div>
       <div><label for="${P0}Pc">Team handicap % (low to high)</label><input id="${P0}Pc" type="text" value="${s.pct.join(", ")}"></div>
       <div><label for="${P0}Fl">Flights</label><input id="${P0}Fl" type="number" min="1" max="6" value="${s.flights}"></div>
       <div><label for="${P0}Md">Minimum drives per player (0 = none)</label><input id="${P0}Md" type="number" min="0" max="9" value="${s.minDrives}"></div>
       <div><label for="${P0}Ft">Shotgun time</label><input id="${P0}Ft" type="text" value="${esc(s.first)}"></div>
       <div><label for="${P0}Pz">Flight prizes (1st, 2nd, 3rd)</label><input id="${P0}Pz" type="text" value="${esc(s.prizes.join(" | "))}"></div>
       <div><label for="${P0}Ctp">Closest-to-pin holes</label><input id="${P0}Ctp" type="text" value="${s.ctp.join(", ")}"></div>
       <div><label for="${P0}Ld">Longest-drive holes</label><input id="${P0}Ld" type="text" value="${s.ld.join(", ")}"></div>
       <div><label class="check" style="margin-top:22px"><input type="checkbox" id="${P0}Gp" ${s.grossPrize?"checked":""}> Overall low-gross prize</label></div>
      </form><p class="small muted" style="margin-top:6px">Separate flight prizes with |. Par 3s: #${PAR3.join(", #")} · par 5s: #${PAR5.join(", #")}. Field size: ${EV.field} teams (${EV.field/2} holes × 2 teams).</p>
      <div class="row" style="margin-top:10px"><button class="btn" type="button" id="${P0}Save">Save setup</button><span class="small muted">Status: <span class="chip wait">Draft · waiting on committee details</span></span></div></section>${msg("setup")}`; };
    P["a-teams"]=()=>{ const s=store(), paid=s.teams.filter(t=>t.paid).length; return `<section class="card"><div class="eyebrow">Admin · Teams</div><h2>Foursomes</h2>
      <div class="row" style="margin:8px 0"><button class="btn sm" type="button" id="${P0}Add">Add foursome</button><button class="btn sm ghost" type="button" id="${P0}Smp">${s.sampleOn?"Clear sample data":"Load sample data"}</button><span class="small muted">${s.teams.length} of ${EV.field} spots · ${paid} paid · ${EV.field-s.teams.length} open</span></div>
      <div class="tw"><table><thead><tr><th>Team</th><th>Players (index · shirt)</th><th>Payment</th><th>Paid</th></tr></thead><tbody>
      ${s.teams.map((t,ti)=>`<tr><td><b>${esc(t.name)}</b>${t.sample?' <span class="chip no">sample</span>':""}${t.co?`<div class="small muted">${esc(t.co)}</div>`:""}<div class="small muted">Team hcp ${teamHcp(t).toFixed(1)}</div></td><td class="small">${t.ps.map((p,pi)=>`${esc(p.n)} · <input type="number" step="0.1" style="width:62px" data-${P0}i="${ti}-${pi}" value="${p.idx??""}" aria-label="Index for ${esc(p.n)}"> · ${esc(p.shirt||"")}`).join("<br>")}</td><td>${esc(t.pay)}</td><td><input type="checkbox" data-${P0}p="${ti}" ${t.paid?"checked":""} aria-label="Paid"></td></tr>`).join("")}</tbody></table></div></section>${msg("teams")}`; };
    P["a-sponsors"]=()=>{ const s=store(), r=raised(); return `<section class="card"><div class="eyebrow">Admin · Sponsors</div><h2>Sponsor pipeline</h2><p class="small muted">Paid ${money(r.sp)} · pledged ${money(r.pledged)} ${EV.holePrice?`· hole signs ${Object.keys(s.holes).length} of 18`:""}. Change a status and the public Sponsors page updates on this screen.</p>
      <div class="tw"><table><thead><tr><th>Sponsor</th><th>Tier</th><th class="r">Amount</th><th>Status</th><th>Logo</th></tr></thead><tbody>
      ${s.sponsors.map((x,i)=>`<tr><td><b>${esc(x.name)}</b>${x.sample?' <span class="chip no">sample</span>':""}${x.contact?`<div class="small muted">${esc(x.contact)}</div>`:""}</td><td>${esc((EV.tiers.find(t=>t.k===x.tier)||{}).name||x.tier)}</td><td class="r">${money(+x.amt||0)}</td>
        <td><select data-${P0}ss="${i}" aria-label="Status">${["Prospect","Pledged","Paid"].map(o=>`<option ${x.status===o?"selected":""}>${o}</option>`).join("")}</select></td><td><label class="check"><input type="checkbox" data-${P0}sl="${i}" ${x.logo?"checked":""}> Received</label></td></tr>`).join("")||'<tr><td colspan="5" class="muted">No sponsors yet.</td></tr>'}</tbody></table></div></section>
      ${EV.holePrice?`<section class="card"><h3>${esc(EV.holeTitle)}</h3>${holeGrid()}</section>`:""}${tierCards(true)}${msg("sponsors")}`; };
    P["a-party"]=()=>{ const s=store(), golfers=s.teams.length*4*EV.partyPerGolfer, extra=s.party.reduce((a,p)=>a+p.q,0); return `<section class="card"><div class="eyebrow">Admin · Party list</div><h2>${esc(EV.partyName)}</h2>
      <p class="small muted">Head count: ${golfers} from foursomes (${EV.partyPerGolfer} per golfer) + ${extra} party-only tickets = <b>${golfers+extra}</b>. Party-only paid: ${money(s.party.filter(p=>p.paid).reduce((a,p)=>a+p.q*EV.partyPrice,0))}.</p>
      <div class="tw"><table><thead><tr><th>Name</th><th class="r">Tickets</th><th>Payment</th><th>Paid</th></tr></thead><tbody>${s.party.map((p,i)=>`<tr><td>${esc(p.n)}${p.sample?' <span class="chip no">sample</span>':""}</td><td class="r">${p.q}</td><td>${esc(p.pay)}</td><td><input type="checkbox" data-${P0}pp="${i}" ${p.paid?"checked":""} aria-label="Paid"></td></tr>`).join("")||'<tr><td colspan="4" class="muted">No party-only tickets yet.</td></tr>'}</tbody></table></div></section>${msg("party")}`; };
    P["a-flights"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Flight builder</div><h2>Flights by team handicap</h2>
      <div class="row"><label for="${P0}Fn" style="margin:0">Flights</label><input id="${P0}Fn" type="number" min="1" max="6" value="${s.flights}" style="width:80px"><span class="small muted">Team handicap = ${s.pct.join("/")}% of the players' handicaps, low to high.</span></div></section>${posters()}${msg("flights")}`; };
    P["a-starts"]=()=>`<section class="card"><div class="eyebrow">Admin · Start sheet</div><h2>Shotgun start sheet</h2><p class="small muted">Two teams per starting hole, in flight order. Teams past 36 go to a second wave.</p>${startTable()}</section>${msg("starts")}`;
    P["a-scores"]=()=>{ const s=store(); const rows=s.teams.map(t=>{ const c=tc(t), x=c.c||{};
        return `<tr><td><b>${esc(t.name)}</b></td><td class="r">${c.thru||"–"}</td><td class="r"><b>${c.gross||"–"}</b></td><td class="r">${c.thru?c.net:"–"}</td><td>${x.attM?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.attC?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.ver?'<span class="chip ok">Verified</span>':(x.attM&&x.attC&&c.thru===18?`<button class="btn sm" type="button" data-${P0}v="${t.id}">Verify</button>`:'<span class="chip no">Not ready</span>')}</td></tr>`; }).join("");
      return `<section class="card"><div class="eyebrow">Admin · Scores</div><h2>Cards and committee verification</h2><p class="small muted">Verify a card when all 18 holes are in and both the marker and the captain have attested.</p>
      <div class="row" style="margin:6px 0"><button class="btn sm ghost" type="button" id="${P0}Sim">Finish sample round (demo)</button><button class="btn sm ghost" type="button" id="${P0}Ver">Verify all ready cards</button></div>
      <div class="tw"><table><thead><tr><th>Team</th><th class="r">Thru</th><th class="r">Gross</th><th class="r">Net</th><th>Marker</th><th>Captain</th><th>Committee</th></tr></thead><tbody>${rows}</tbody></table></div></section>${msg("scores")}`; };
    P["a-prizes"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Prizes and contests</div><h2>Prizes</h2><p class="small muted">Flight prizes (preview, set in Setup): ${s.prizes.map(esc).join(" · ")}. Awarded on finished, untied net places${s.grossPrize?"; one overall low-gross prize":""}.</p></section>
      <div class="grid3">${flights().map((d,di)=>{ const st=standings(d.list,"net").filter(r=>r.place<=s.prizes.length&&r.c.thru); return `<section class="poster"><h3>${d.name}</h3><div class="tw"><table><tbody>${st.map(r=>`<tr><td class="place">${r.tie?"T":""}${r.place}</td><td>${esc(r.t.name)}</td><td class="r prize">${r.done&&!r.tie?esc(s.prizes[r.place-1]):"pending"}</td><td><label class="check"><input type="checkbox" data-${P0}ci="${di}-${r.t.id}" ${s.issued[di+"-"+r.t.id]?"checked":""}> Issued</label></td></tr>`).join("")||'<tr><td class="muted">No finished cards yet.</td></tr>'}</tbody></table></div></section>`;}).join("")}</div>
      <section class="card"><h3>Contest winners</h3><p class="small muted">Type the winner as the committee measures it. It shows on the public Contests page right away (on this screen).</p>${contestRows(true)}</section>${msg("prizes")}`; };
    P["a-funds"]=()=>{ const s=store(), r=raised(); return `<section class="card"><div class="eyebrow">Admin · Fundraising</div><h2>Fundraising total</h2>${thermo()}
      <div class="tw"><table><tbody><tr><th>Foursomes paid</th><td class="r">${money(r.teams)}</td></tr><tr><th>Sponsors paid</th><td class="r">${money(r.sp)}</td></tr>${EV.holePrice?`<tr><th>Hole signs</th><td class="r">${money(r.holes)}</td></tr>`:""}${EV.partyName?`<tr><th>Party-only tickets</th><td class="r">${money(r.party)}</td></tr>`:""}
      <tr><th><label for="${P0}Dn" style="margin:0">Other donations</label></th><td class="r"><input id="${P0}Dn" type="number" value="${s.donations}" style="width:110px"></td></tr><tr><th>Total raised</th><td class="r"><b>${money(r.total)}</b></td></tr><tr><th>Pledged, not yet paid</th><td class="r">${money(r.pledged)}</td></tr></tbody></table></div>
      <p class="small muted">Gross receipts before event costs (food, carts, shirts, band). ${esc(EV.receiptNote)}</p></section>${msg("funds")}`; };
    P["a-msg"]=()=>`<section class="card"><div class="eyebrow">Admin · Messages</div><h2>Group text and email</h2><p class="small muted">Every admin page has its own drafted message. Use this one for updates (weather, parking, party details). Copy only; nothing sends.</p></section>${msg("msg")}`;

    /* ---- wiring ---- */
    function wire(sub){ const s=store(), $$=q=>document.querySelectorAll(q), g=q=>document.querySelector(q);
      $$(`[data-${P0}f]`).forEach(b=>b.onclick=()=>{s.lbF=b.getAttribute("data-"+P0+"f");render();});
      $$(`[data-${P0}m]`).forEach(b=>b.onclick=()=>{s.lbMode=b.getAttribute("data-"+P0+"m");render();});
      if(sub==="enter"&&g(`#${P0}Reg`)) g(`#${P0}Reg`).addEventListener("submit",e=>{e.preventDefault();
        const ps=[]; for(let i=0;i<4;i++){ const n=(g(`#${P0}N${i}`).value||"").trim(); if(!n) continue; ps.push({n,ghin:g(`#${P0}G${i}`).value.trim(),idx:parseFloat(g(`#${P0}I${i}`).value)||0,shirt:g(`#${P0}S${i}`).value}); }
        if(!ps.length) return; const name=g(`#${P0}TN`).value.trim()||(ps[0].n.split(" ").pop()+" team");
        const pay=(g(`input[name="${P0}pay"]:checked`)||{}).value||"Card";
        const t={id:"n"+Date.now(),name,co:g(`#${P0}Co`).value.trim(),ps,pay,paid:false}; s.teams.push(t);
        g(`#${P0}Out`).textContent=`Preview only: ${name} (${ps.length} player${ps.length>1?"s":""}, team handicap ${teamHcp(t).toFixed(1)}) added to this screen's team list. Payment: ${pay}.${g(`#${P0}Add1`)&&g(`#${P0}Add1`).checked?" Add-on: "+EV.addOnShort+".":""} Nothing was sent.`; });
      if(sub==="party"&&g(`#${P0}Pty`)) g(`#${P0}Pty`).addEventListener("submit",e=>{e.preventDefault(); const n=g(`#${P0}PN`).value.trim(); if(!n) return; const q=Math.max(1,+g(`#${P0}PQ`).value||1);
        s.party.push({n,q,pay:g(`#${P0}PP`).value,paid:false}); g(`#${P0}POut`).textContent=`Preview only: ${q} ticket${q>1?"s":""} for ${n} (${money(q*EV.partyPrice)}) added to this screen's party list. Nothing was sent.`; });
      if(sub==="sponsor"&&g(`#${P0}Sp`)) g(`#${P0}Sp`).addEventListener("submit",e=>{e.preventDefault(); const name=g(`#${P0}SN`).value.trim(); if(!name) return; const tier=g(`#${P0}ST`).value;
        let out;
        if(tier==="hole"){ const m=/^\s*#?(\d+)\s*[:\-–]?\s*(.*)$/.exec(g(`#${P0}SH`).value)||[]; const h=+m[1];
          if(!(h>=1&&h<=18)){ g(`#${P0}SOut`).textContent="Pick a hole number from 1 to 18, then your saying (e.g. 7: your saying)."; return; }
          if(s.holes[h]&&!s.holes[h].sample){ g(`#${P0}SOut`).textContent=`Hole ${h} is already taken. Pick another open hole.`; return; }
          s.holes[h]={by:name,txt:(m[2]||"Saying to come").trim(),paid:false}; out=`hole #${h} sign`; }
        else { const t=EV.tiers.find(x=>x.k===tier); s.sponsors.push({id:"s"+Date.now(),name,tier,amt:t.price||0,status:"Pledged",contact:g(`#${P0}SC`).value.trim(),logo:false}); out=t.name; }
        const note=`Preview only: ${name} pledged ${out}. Added to this screen's sponsor list. Nothing was sent.`; render(); setTimeout(()=>{ const o=document.querySelector(`#${P0}SOut`); if(o) o.textContent=note; },0); });
      if(sub==="card"&&g(`#${P0}T`)){ g(`#${P0}T`).onchange=e=>{sel=e.target.value;render();};
        const c=s.scores[sel];
        $$(`[data-${P0}g]`).forEach(i=>i.onchange=()=>{ const v=parseInt(i.value); c.g[+i.getAttribute("data-"+P0+"g")]=isNaN(v)?null:v; c.attM=c.attC=false; render(); });
        $$(`[data-${P0}dr]`).forEach(i=>i.onchange=()=>{ c.d[+i.getAttribute("data-"+P0+"dr")]=i.value===""?null:+i.value; render(); });
        g(`#${P0}AM`).onclick=()=>{c.attM=true;render();}; g(`#${P0}AC`).onclick=()=>{c.attC=true;render();}; }
      if(!isAdmin()) return;
      const nums=v=>v.split(/[,\s]+/).map(Number).filter(n=>!isNaN(n)&&n>0);
      if(sub==="a-setup") g(`#${P0}Save`).onclick=()=>{ s.dates=g(`#${P0}D`).value; s.fee=g(`#${P0}Fe`).value; s.goal=+g(`#${P0}Go`).value||s.goal;
        const pc=nums(g(`#${P0}Pc`).value); if(pc.length) s.pct=pc.slice(0,4); s.flights=Math.max(1,+g(`#${P0}Fl`).value||1); s.minDrives=Math.max(0,+g(`#${P0}Md`).value||0);
        s.first=g(`#${P0}Ft`).value; const pz=g(`#${P0}Pz`).value.split("|").map(x=>x.trim()).filter(Boolean); if(pz.length) s.prizes=pz.slice(0,5);
        const ct=nums(g(`#${P0}Ctp`).value).filter(n=>n<=18); if(ct.length) s.ctp=ct; const ld=nums(g(`#${P0}Ld`).value).filter(n=>n<=18); if(ld.length) s.ld=ld;
        s.grossPrize=g(`#${P0}Gp`).checked; toast("Setup saved on this screen."); render(); };
      if(sub==="a-teams"){ g(`#${P0}Add`).onclick=()=>{ s.teams.push({id:"n"+Date.now(),name:"New foursome",co:"",ps:[1,2,3,4].map(i=>({n:"New player "+i,ghin:"",idx:0,shirt:"L"})),pay:"Card",paid:false}); render(); };
        g(`#${P0}Smp`).onclick=()=>{ if(s.sampleOn){ s.teams=s.teams.filter(t=>!t.sample); s.sponsors=s.sponsors.filter(x=>!x.sample); s.party=s.party.filter(x=>!x.sample); Object.keys(s.holes).forEach(h=>{ if(s.holes[h].sample) delete s.holes[h]; }); s.sampleOn=false; }
          else { const f=sampleTeams(); s.teams=f.concat(s.teams); Object.assign(s.scores,sampleScores(f)); s.sampleOn=true; } render(); };
        $$(`[data-${P0}i]`).forEach(i=>i.onchange=()=>{ const [a,b]=i.getAttribute("data-"+P0+"i").split("-").map(Number); s.teams[a].ps[b].idx=parseFloat(i.value)||0; });
        $$(`[data-${P0}p]`).forEach(i=>i.onchange=()=>{ s.teams[+i.getAttribute("data-"+P0+"p")].paid=i.checked; }); }
      if(sub==="a-sponsors"){ $$(`[data-${P0}ss]`).forEach(i=>i.onchange=()=>{ s.sponsors[+i.getAttribute("data-"+P0+"ss")].status=i.value; render(); });
        $$(`[data-${P0}sl]`).forEach(i=>i.onchange=()=>{ s.sponsors[+i.getAttribute("data-"+P0+"sl")].logo=i.checked; }); }
      if(sub==="a-party") $$(`[data-${P0}pp]`).forEach(i=>i.onchange=()=>{ s.party[+i.getAttribute("data-"+P0+"pp")].paid=i.checked; render(); });
      if(sub==="a-flights") g(`#${P0}Fn`).onchange=e=>{ s.flights=Math.max(1,+e.target.value||1); render(); };
      if(sub==="a-funds") g(`#${P0}Dn`).onchange=e=>{ s.donations=+e.target.value||0; render(); };
      if(sub==="a-scores"){ $$(`[data-${P0}v]`).forEach(b=>b.onclick=()=>{ s.scores[b.getAttribute("data-"+P0+"v")].ver=true; render(); });
        g(`#${P0}Sim`).onclick=()=>{ const r=seed(23); s.teams.forEach(t=>{ const c=s.scores[t.id]=s.scores[t.id]||{g:Array(18).fill(null),d:Array(18).fill(null)}; const th=teamHcp(t);
            HOLES.forEach((h,k)=>{ if(c.g[k]==null) c.g[k]=Math.max(2,h.p+Math.round(r()*1.6-1.15+th/40)); if(c.d[k]==null) c.d[k]=k%4; }); c.attM=c.attC=true; });
          toast("Sample round finished and attested. Verify the cards to post results."); render(); };
        g(`#${P0}Ver`).onclick=()=>{ let n=0; s.teams.forEach(t=>{ const c=tc(t); if(c.c&&c.c.attM&&c.c.attC&&c.thru===18&&!c.c.ver){c.c.ver=true;n++;} }); toast(n+" cards verified."); render(); }; }
      if(sub==="a-prizes"){ $$(`[data-${P0}ci]`).forEach(i=>i.onchange=()=>{ s.issued[i.getAttribute("data-"+P0+"ci")]=i.checked; });
        $$(`[data-${P0}c]`).forEach(i=>i.onchange=()=>{ s.contests[i.getAttribute("data-"+P0+"c")]=i.value.trim(); }); }
    }

    /* featured card */
    if(typeof FEATURED!=="undefined"){ const f=FEATURED.find(x=>x.id===EV.id); if(f&&EV.featured) f.desc=EV.featured; }
    /* Event Home */
    const prevHome=V["my-home"];
    if(prevHome) V["my-home"]=()=>{ const h=prevHome(); if(!state.who) return h; const T=ETYPES[EV.k];
      const cards=`<a class="ecard" style="--c:${T.c}" href="${href("")}"><div class="etop"><span class="ico" aria-hidden="true">${T.i}</span><div><h3>${esc(EV.name)} ${EV.year}</h3><div class="when">${esc(EV.chip)}</div></div></div><p>${esc(EV.homeLine)}</p><div class="foot"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="go">Open event ›</span></div></a>`+
        (isAdmin()?`<a class="ecard" style="--c:${T.c}" href="${href("a-setup")}"><div class="etop"><span class="ico" aria-hidden="true">🛠️</span><div><h3>${esc(EV.name)} admin</h3><div class="when">Setup · foursomes · sponsors${EV.partyName?" · party":""} · flights · start sheet · scores · fundraising</div></div></div><div class="foot"><span class="go">Admin desk ›</span></div></a>`:"");
      const i=h.lastIndexOf("</div>"+(isAdmin()?'<p class="small"':"</section>"));
      return i>0?h.slice(0,i)+cards+h.slice(i):h+`<section class="mh-sec"><div class="ecards">${cards}</div></section>`; };
    /* Questions for Byron */
    const prevQ=V["admin-questions"];
    if(prevQ&&EV.questions) V["admin-questions"]=()=>{ const h=prevQ(); if(!isAdmin()) return h;
      const add=`<section class="card"><div class="eyebrow">${esc(EV.name)}</div><h3>More questions (${esc(EV.qWhen)})</h3><ol class="qlist">${EV.questions.map(q=>`<li>${q}</li>`).join("")}</ol></section>`;
      return h.replace('<section class="card msg"',add+'<section class="card msg"'); };
    return {href,store};
  }
  window.LTCharity=build;

  /* ============ Mike Maraist Memorial Invitational 2027 ============ */
  const NM="Mike Maraist Memorial Invitational", SIGN="Mike Maraist Memorial Invitational committee";
  build({
    id:"mmmi-2027", p:"mm", name:NM, year:2027, k:"charity", chip:"Mar 26-27, 2027 · projected",
    alias:{"mmmi-2026":"2026"}, seed:7070, seed2:919, sampleTeams:24, field:36,
    pastNote:`<b>2026 Mike Maraist Memorial Invitational</b> (March 27-28, 2026): a field of 36 foursomes, a kickoff party with Ryan Foret &amp; the Foret Tradition, and <b>$60,000 raised</b> for the St. Bernadette Community Clinic and the Northside High School Health Clinic (Maraist Family Foundation).`,
    eyebrow:"Charity outing at Le Triomphe",
    blurb:"A down-home weekend at Le Triomphe that celebrates Mike Maraist and his spirit, friendships, kindness and generosity. Friday night kickoff party, Saturday morning four-person scramble, all raising money for a local non-profit.",
    facts:"Run by the Maraist Family Foundation. 2026 edition: 36 teams of four, shotgun start the morning of Saturday, March 28, $1,600 per foursome, kickoff party Friday, March 27 at 6:00 PM. The 2027 dates are projected from that pattern.",
    glance:s=>[["Dates",`<span class="tbd">Projected</span> Fri Mar 26 (party) · Sat Mar 27, 2027 (golf) ${esc(s.dates)}`],["Format","Four-person scramble, 18 holes, flighted"],["Field","36 foursomes (2026)"],["Start",`Morning shotgun, ${esc(s.first)} <span class="tbd">to confirm</span>`],["Foursome",`${esc(s.fee)} (2026 price) · card, check or cash at the shop, or member account`],["Each golfer gets","Event shirt and hat, gift bag, breakfast, on-course food stations, awards reception, two kickoff party tickets"],["Run by","Maraist Family Foundation, a 501(c)(3)"]],
    benefTitle:"2026 beneficiaries",
    benefHtml:`<p><b>St. Bernadette Community Clinic</b> and the <b>Northside High School Health Clinic</b>: both provide free, comprehensive medical, mental health and dental care for the uninsured and underinsured.</p><p class="small muted">The foundation picks a local non-profit each year. 2027 beneficiary <span class="tbd">to confirm</span>.</p>`,
    lastYear:"2026: $60,000 raised (Maraist Family Foundation). The bar shows this screen's sample entries against a goal that matches last year.",
    goal:60000, fee:"$1,600", pct:[25,20,15,10], flights:3, minDrives:0, first:"8:30 AM",
    prizes:["Flight trophies + prizes","Prizes","Prizes"], ctp:PAR3.slice(0,2), ld:[PAR5[1]||5],
    startLine:"Shotgun start Saturday morning; breakfast first, food stations on the course, awards reception after the round.",
    contestLine:"longest drive and closest to the pin, each with its own contest sponsor and signage.",
    contestNote:"Longest drive and closest to the pin, measured on the course and posted here. Holes and prizes to confirm.",
    confirm:["2027 dates (projected Mar 26-27)","2027 beneficiary","Foursome price","Shotgun time","Tees","Team handicap method, flights and prizes","Mulligans or other add-ons","Contest holes"],
    teamIncludes:"The foursome price covers four golfers, shirts and hats, gift bags, breakfast, on-course food, the awards reception and two kickoff party tickets per golfer.",
    payNote:"The foundation takes card, check (preferred: no fees) and PayPal, and sends a gift receipt for the charitable contribution. Member-account charges need the club's OK (to confirm).",
    partyCheck:"Count my foursome's kickoff party tickets (2 per golfer)",
    partyWhen:"Friday night before the golf · Le Triomphe", partyName:"Kickoff party",
    partyBlurb:"A down-home, fun Mike party, not a gala. Think crawfish and cowboy boots, not caviar and sequins.",
    partyFacts:[["2026","Friday, March 27, 6:00 PM at Le Triomphe"],["2027",`<span class="tbd">Projected</span> Friday, March 26, 6:00 PM`],["Music","Ryan Foret &amp; the Foret Tradition (2026)"],["Golfers","Two tickets each (themselves + one guest), included with the foursome"],["Not playing?","Party-only tickets $100, limited availability (2026)"]],
    partyPrice:100, partyPerGolfer:2,
    sponsorIntro:"Sponsors make the day possible and put the whole field behind a local cause. Every tier is named for one of Mike's sayings.",
    tiers:[
      {k:"ld",role:"Event sponsor",name:"Little Darlin'",price:15000,gets:["Logo on all print and digital material","Logo on high-visibility signage around the course","Two teams of four","8 extra kickoff party tickets","Promotional table and items in player gift bags"]},
      {k:"hyc",role:"Event sponsor",name:"Hear Your Confession",price:7500,gets:["Logo on all print and digital material","Logo on high-visibility signage","One team of four","4 extra kickoff party tickets","Promotional table and gift-bag items"]},
      {k:"cart",role:"Cart rental sponsor",name:"Let's Go for a Drive",price:5000,max:1,gets:["Logo on every golf cart","Logo on all print and digital material","Logo on high-visibility signage","4 extra kickoff party tickets","Promotional table and gift-bag items"]},
      {k:"range",role:"Driving range sponsor",name:"How 'Bout Them Saints",price:2000,max:1,gets:["Logo on all print and digital material","Signage at the range","Promotional table and gift-bag items"]},
      {k:"putt",role:"Putting green sponsor",name:"Always Keep Your Powder Dry",price:2000,max:1,gets:["Logo on all print and digital material","Signage at the putting green","Promotional table and gift-bag items"]},
      {k:"bev",role:"Beverage cart sponsor",name:"Every Dog Has His Day but Fido Has Two!",price:2000,gets:["Name or logo on beverage cart signage","Name or logo on digital material","Promotional table and gift-bag items"]},
      {k:"h18",role:"18th hole sponsor",name:"Don't Start Dancin' Faster Than the Music",price:1000,max:1,gets:["Logo on all print and digital material","Signage on #18 Triumph","Promotional table and gift-bag items"]},
      {k:"contest",role:"Contest sponsor",name:"Longest drive / closest to the pin",price:1000,gets:["Logo on all print and digital material","Logo on the sign at your contest hole"]},
      {k:"welcome",role:"Welcome tee sponsor",name:"Welcome Tee",price:0,gets:["Listed on the 2026 sponsor wall","Benefits and price to confirm"]}],
    holePrice:500, holeTitle:"Name a hole in honor of Mike",
    holeBlurb:"$500: name a hole after your favorite Mike Maraist nugget of wisdom, with a custom sign at your hole. Tap Sponsor to claim an open hole.",
    sampleSponsors:[{name:"Sample sponsor A",tier:"ld",amt:15000,status:"Paid",logo:true},{name:"Sample sponsor B",tier:"hyc",amt:7500,status:"Pledged",logo:false},{name:"Sample sponsor C",tier:"contest",amt:1000,status:"Paid",logo:true}],
    sampleHoles:[[3,"Sample saying for hole 3"],[18,"Sample saying for hole 18"]],
    thanks:"2027 sponsors post here as they confirm. Open tiers show as available.",
    pastSponsors:"From the foundation's 2026 sponsor wall (names read from the logos; spelling to confirm): Little Darlin': Lourdes Health, Freemin General Contractors, Safe Space Storage, Starr Power Tongs. Hear Your Confession: Custom Fab, Prime Electric and others. Greens &amp; cart: the Picard Group and others. Contests: Acadiana Dodge, ProCor Chemicals, Montz Harcus. Plus Welcome Tee sponsors and special guests.",
    past:[["2026","Mar 27-28 · 36 foursomes · <b>$60,000 raised</b> for St. Bernadette Community Clinic and the Northside HS Health Clinic. Team winners <span class=\"tbd\">to add</span>"],["Earlier years",'<span class="tbd">To add</span> from the foundation']],
    receiptNote:"The foundation sends gift receipts as a 501(c)(3).",
    featured:"Friday crawfish-and-boots kickoff party, Saturday four-person scramble. 36 foursomes; 2026 raised $60,000 for local free clinics.",
    homeLine:"Charity scramble and kickoff party for the Maraist Family Foundation.",
    msgs:(key,s)=>({
      setup:["Past players and sponsors",`Save the date: the ${NM} is [FRIDAY DATE] (kickoff party) and [SATURDAY DATE] (scramble) at Le Triomphe. Foursomes ${s.fee}. Sign up on the event page.`,`Save the date: ${NM} 2027`,`Hello,\n\nThe 2027 ${NM} is set for [FRIDAY DATE] (kickoff party, 6:00 PM) and [SATURDAY DATE] (four-person scramble, ${s.first} shotgun) at Le Triomphe Golf & Country Club.\n\nFoursomes are ${s.fee} and include shirts and hats, gift bags, breakfast, food on the course, the awards reception and two party tickets per golfer. This year's proceeds benefit [BENEFICIARY].\n\nEnter a team or become a sponsor on the event page.\n\nThank you,\n${SIGN}`],
      teams:["Captains with an unpaid or incomplete foursome",`${NM}: your foursome still needs [MISSING ITEM]. Finish it on the event page.`,`Your ${NM} foursome`,`Hello [CAPTAIN],\n\nThank you for entering the ${NM}. We still need: [MISSING ITEM] (player names, shirt sizes, or payment).\n\nChecks are preferred (no fees); card and PayPal work too. You will receive a gift receipt.\n\n${SIGN}`],
      sponsors:["Sponsors missing a logo or payment",`${NM}: thank you for sponsoring! Please send your logo for signage by [DATE].`,`Your ${NM} sponsorship`,`Hello [SPONSOR],\n\nThank you for your [TIER] sponsorship of the ${NM}. To make the signs and printed material, please send a high-resolution logo by [DATE].\n\nPayment: [STATUS]. You will receive a gift receipt for your contribution.\n\n${SIGN}`],
      party:["Golfers and party guests",`${NM} kickoff party: [FRIDAY DATE], 6:00 PM at Le Triomphe. Crawfish and cowboy boots, not caviar and sequins. Bring your ticket guest!`,`Kickoff party: ${NM}`,`Hello,\n\nThe kickoff party is [FRIDAY DATE] at 6:00 PM at Le Triomphe, with live music from [BAND]. Golfers have two tickets each.\n\nIt's a down-home Mike party, not a gala.\n\n${SIGN}`],
      flights:["All foursomes",`${NM}: flights are posted. Your team is in the [FLIGHT] flight.`,`${NM} flights are posted`,`Hello,\n\nFlights for the ${NM} are set by team handicap. [TEAM] is in the [FLIGHT] flight.\n\n${SIGN}`],
      starts:["All foursomes",`${NM}: your team starts on hole [HOLE] at ${s.first}. Breakfast opens at [TIME]. You keep the card for [OTHER TEAM].`,`Your ${NM} starting hole`,`Hello,\n\nYour team starts on hole [HOLE] at the ${s.first} shotgun. Breakfast opens at [TIME]; carts leave 15 minutes before the start.\n\nYou keep the card for [OTHER TEAM], and they keep yours. Cards are entered and attested on your phone before the awards reception.\n\n${SIGN}`],
      scores:["Teams with a card not attested",`${NM}: your card still needs [MARKER/CAPTAIN] attest. Open the event page and tap Attest before the awards.`,`Please attest your ${NM} card`,`Hello,\n\nYour team card is entered but still needs attest from [MARKER/CAPTAIN]. Open the event page and tap Attest. The committee verifies cards before the awards reception.\n\n${SIGN}`],
      prizes:["Prize and contest winners",`Congratulations! [TEAM] finished [PLACE] in the [FLIGHT] flight of the ${NM}.`,`${NM} results`,`Congratulations,\n\n[TEAM] finished [PLACE] in the [FLIGHT] flight at the ${NM}. Contest winners: [CONTESTS].\n\nThank you for playing and for supporting [BENEFICIARY].\n\n${SIGN}`],
      funds:["Players, sponsors and volunteers",`Thank you! The ${NM} raised [TOTAL] for [BENEFICIARY].`,`Thank you: ${NM} raised [TOTAL]`,`Hello,\n\nWe are filled with gratitude for the sponsors, volunteers, friends and family who made this year's tournament a success. Together we raised [TOTAL] for [BENEFICIARY].\n\nSee you next year,\n${SIGN}`],
      msg:["Everyone in the event",`${NM} update: [MESSAGE]`,`${NM} update`,`Hello,\n\n[MESSAGE]\n\n${SIGN}`]}[key]),
    qWhen:"added Nov 14, run 4",
    questions:[
      "<b>Who runs the Mike Maraist Memorial Invitational site?</b> It is the Maraist Family Foundation's event held at the club. Would the foundation want this page, and who is the contact (only through Byron or Kevin; nothing has been sent)?",
      "<b>2027 dates</b>: is it Friday Mar 26 (party) and Saturday Mar 27 (golf)? Shotgun time?",
      "<b>2027 beneficiary</b> (2026: St. Bernadette Community Clinic and the Northside HS Health Clinic) and the fundraising goal (2026 raised $60,000).",
      "<b>Format details</b>: tees, team handicap method, flights or gross/net prizes, mulligans or other add-ons for sale.",
      "<b>Sponsors</b>: is the 2027 package the same as 2026 (Little Darlin' $15,000 down to name-a-hole $500)? Price for Welcome Tee sponsors?",
      "<b>Payment</b>: should club members be able to charge a foursome to their member account, or is it card / check / PayPal to the foundation only?",
      "<b>Past winners</b> and event photos the foundation is happy to show."]
  });

  render();
})();
