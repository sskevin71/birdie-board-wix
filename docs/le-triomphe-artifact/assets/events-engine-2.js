/* Le Triomphe event engine, part 2 (build-out run 2, Nov 14 2026).
   Individual events: Men's Club Championship 2027 (36-hole stroke play, gross Championship flight + net flights,
   optional match-play bracket for the Championship flight).
   Loads after events-engine.js; uses index.html globals (V, state, EVENTS, ETYPES, COURSE, FEATURED, render, esc, money, toast).
   Preview data only. Nothing is sent to anyone. */
(function(){
  if(typeof V==="undefined"||typeof EVENTS==="undefined") return;

  const CC={
    id:"cc-2027", name:"Men's Club Championship", year:2027, k:"cc", when:"2027 · date to confirm",
    blurb:"The club's individual title. Every man plays his own ball for 36 holes. The low gross player in the Championship flight is Le Triomphe's club champion; every other flight plays net for its own prizes.",
    facts:"The club posted its 2026 Men's Tournament Champion on Facebook. Dates, format, eligibility and fee are not published online.",
    confirm:["Dates for 2027","Stroke play, match play, or a stroke-play qualifier into match play","Number of rounds (the site assumes 36 holes over two days)","Tees for the Championship flight and the other flights","Handicap limit for the Championship flight, and how many players it takes","Net flights: how many, and the handicap allowance","Senior division?","Entry fee and prizes (trophy, golf shop credit)","2026 champion's name for the honor roll","Tie rule for the title (hole-by-hole playoff?)"]
  };
  const ALIAS={"cc-2026":"cc-2027"};
  ["cc-2027","cc-2026"].forEach(id=>{const e=EVENTS.find(x=>x.id===id); if(e) e.built=true;});

  /* ---------- store ---------- */
  function seed(n){ let s=n; return ()=>{s=(s*9301+49297)%233280;return s/233280;}; }
  let S=null;
  function sampleField(){ const r=seed(4242), out=[];
    for(let i=0;i<24;i++){ out.push({id:"p"+(i+1),n:`Sample player ${i+1}`,ghin:"",idx:+(i<8?0.4+r()*5.5:3+r()*25).toFixed(1),pay:["Card","Cash at the shop","Member account"][i%3],paid:i%5!==4,sample:true}); }
    return out; }
  function sampleScores(players){ const r=seed(777), sc={};
    players.forEach((p,pi)=>{ sc[p.id]={};
      [1,2].forEach(rd=>{ const thru=rd===1?18:[18,18,16,15,13,12,11,9,9,8,7,6,5,4,3,0][pi%16];
        sc[p.id][rd]={g:COURSE.map((h,k)=>k<thru?Math.max(2,h.p+Math.round(r()*2.4-1.1+p.idx/14)):null),attM:rd===1,attC:rd===1,ver:rd===1}; }); });
    return sc; }
  function store(){ if(!S){ const players=sampleField();
      S={players,scores:sampleScores(players),rounds:2,allow:100,champSize:8,netFlights:3,format:"stroke",bracketSize:8,
         dates:"",fee:"",start:"Tee times",first:"8:00 AM",gap:10,prizes:[150,100,50],champPrize:"Trophy + name on the club champions board",
         bracket:{},issued:{},sampleOn:true}; }
    return S; }

  /* ---------- scoring ---------- */
  const SLOPE=128, CR=70.1, PAR=72;
  const chcp=(idx,allow)=>Math.max(0,Math.round((idx*SLOPE/113+(CR-PAR))*allow/100));
  const strokes=(p,si)=>(p>=si?1:0)+(p-18>=si?1:0)+(p-36>=si?1:0);
  function rc(p,rd){ const s=store(), c=(s.scores[p.id]||{})[rd]; if(!c) return {thru:0,gross:0,net:0,gPar:0,nPar:0};
    const ch=chcp(p.idx||0,s.allow); let thru=0,gross=0,net=0,par=0;
    COURSE.forEach((h,k)=>{ const v=c.g[k]; if(v==null||isNaN(v)) return; thru++; gross+=v; net+=v-strokes(ch,h.si); par+=h.p; });
    return {thru,gross,net,gPar:gross-par,nPar:net-par,c}; }
  function flights(){ const s=store(), arr=[...s.players].sort((a,b)=>a.idx-b.idx);
    const champ=arr.slice(0,Math.min(s.champSize,arr.length)), rest=arr.slice(champ.length), n=Math.max(1,Math.min(s.netFlights,rest.length||1)), out=[{name:"Championship",gross:true,list:champ}];
    let st=0; for(let f=0;f<n;f++){ const size=Math.floor(rest.length/n)+(f<rest.length%n?1:0); if(size) out.push({name:"Flight "+String.fromCharCode(65+f),gross:false,list:rest.slice(st,st+size)}); st+=size; }
    return out; }
  function standings(fl,uptoRound){ const s=store(), R=uptoRound||s.rounds;
    const rows=fl.list.map(p=>{ const rr=[]; let tot=0,tp=0; for(let rd=1;rd<=R;rd++){ const c=rc(p,rd); rr.push(c); tot+=fl.gross?c.gross:c.net; tp+=fl.gross?c.gPar:c.nPar; }
      const open=rr.find(c=>c.thru<18); return {p,rr,tot,tp,done:!open,thru:open?open.thru:18}; });
    rows.sort((a,b)=>a.tp-b.tp||a.tot-b.tot);
    let place=0,last=null; rows.forEach((r,i)=>{ if(r.tp!==last){place=i+1;last=r.tp;} r.place=place; });
    rows.forEach(r=>r.tie=rows.filter(o=>o.place===r.place).length>1); return rows; }
  const tp=n=>n===0?"E":(n>0?"+"+n:String(n));
  function groups(){ const g=[]; flights().forEach(f=>{ for(let i=0;i<f.list.length;i+=3) g.push({fl:f.name,ps:f.list.slice(i,i+3)}); }); return g; }
  function startLabel(i){ const s=store();
    if(s.start==="Shotgun") return {when:s.first,hole:"#"+((i%18)+1)};
    const m=/^(\d+):(\d+)\s*(AM|PM)$/i.exec(s.first)||[0,8,0,"AM"]; let mins=(+m[1]%12+(m[3].toUpperCase()==="PM"?12:0))*60+ +m[2]+i*s.gap;
    let h=Math.floor(mins/60),mm=mins%60,ap=h>=12?"PM":"AM"; h=h%12||12; return {when:`${h}:${String(mm).padStart(2,"0")} ${ap}`,hole:s.start==="Split tees"?(i%2?"#10":"#1"):"#1"}; }
  function markerOf(p){ const g=groups().find(x=>x.ps.includes(p)); if(!g||g.ps.length<2) return null; const i=g.ps.indexOf(p); return g.ps[(i+1)%g.ps.length]; }

  /* bracket: seeds from Championship flight stroke play (Round 1 if match play follows a qualifier) */
  function seeds(){ const s=store(), f=flights()[0]; return standings(f,s.format==="match"?1:s.rounds).slice(0,s.bracketSize).map(r=>r.p); }
  function bracketRounds(){ const s=store(), sd=seeds(), n=sd.length; if(n<2) return [];
    const order=n>=8?[[0,7],[3,4],[2,5],[1,6]]:n>=4?[[0,3],[1,2]]:[[0,1]];
    const rounds=[]; let cur=order.map(([a,b])=>[sd[a],sd[b]]), ri=0;
    const names=cur.length===4?["Quarterfinals","Semifinals","Final"]:cur.length===2?["Semifinals","Final"]:["Final"];
    while(cur.length){ const ms=cur.map((m,mi)=>({key:ri+"-"+mi,a:m[0],b:m[1],w:s.bracket[ri+"-"+mi]})); rounds.push({name:names[ri],ms});
      if(ms.length===1) break; const nx=[]; for(let i=0;i<ms.length;i+=2) nx.push([pick(ms[i]),pick(ms[i+1])]); cur=nx; ri++; }
    return rounds; }
  function pick(m){ if(!m||!m.w) return null; return m.w==="a"?m.a:m.b; }
  const pn=p=>p?esc(p.n):'<span class="muted">TBD</span>';

  /* ---------- routing ---------- */
  const PUB=[["","Event"],["rules","Format & rules"],["enter","Enter"],["flights","Flights"],["tees","Pairings"],["board","Leaderboard"],["card","Scorecard"],["bracket","Bracket"],["results","Results"],["sponsors","Sponsors"],["photos","Photos"]];
  const ADM=[["a-setup","Setup"],["a-players","Players"],["a-flights","Flight builder"],["a-starts","Start sheet"],["a-scores","Scores"],["a-bracket","Bracket"],["a-prizes","Prizes"],["a-msg","Messages"]];
  const isAdmin=()=>state.role==="admin";
  const href=sub=>"#event-cc-2027"+(sub?"~"+sub:"");
  const prevStub=V.eventStub;
  V.eventStub=raw=>{ const [rid,sub0]=raw.split("~"); const sub=sub0||"";
    if(rid!==CC.id&&!ALIAS[rid]) return prevStub(raw);
    if(sub.startsWith("a-")&&!isAdmin()) return shell(rid,sub,`<section class="card"><h2>Admins only</h2><p>Admin pages open on their own when an event admin visits from their Birdie Board Solutions login. Nothing else to sign in to.</p></section>`);
    const page=(P[sub]||P[""])();
    queueMicrotask(()=>wire(sub));
    return shell(rid,sub,page); };
  function shell(rid,sub,page){ const T=ETYPES[CC.k], adm=sub.startsWith("a-")&&isAdmin();
    const tabs=(adm?ADM:PUB).map(([k,l])=>`<a href="${href(k)}" ${k===sub?'aria-current="page"':""}>${l}</a>`).join("");
    return `<section class="evhead" style="--c:${T.c}"><div class="evtop"><span class="evic" aria-hidden="true">${T.i}</span><div><div class="eyebrow" style="color:var(--gold)"><a href="#calendar" style="color:inherit">Club calendar</a> · ${CC.year}</div>
      <h1>${esc(CC.name)}</h1><div class="row" style="margin-top:4px"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="chip wait">Date to confirm</span>${rid!==CC.id?`<span class="chip no">Showing 2027 · 2026 held</span>`:""}</div></div></div>
      <nav class="evtabs" aria-label="${esc(CC.name)} sections">${tabs}${isAdmin()?`<a class="adm" href="${href(adm?"":"a-setup")}">${adm?"Player view":"Admin desk"}</a>`:""}</nav></section>
      ${rid!==CC.id?`<section class="card small"><b>2026 Men's Club Championship:</b> held; the club posted its 2026 champion on Facebook. The name goes on the honor roll once the golf shop confirms it.</section>`:""}${page}`; }

  /* ---------- public pages ---------- */
  const P={};
  P[""]=()=>{ const s=store(), fl=flights();
    return `<div class="grid2"><section class="card"><div class="eyebrow">Le Triomphe men's individual title</div><h2>${esc(CC.name)} ${CC.year}</h2><p>${esc(CC.blurb)}</p>
      <div class="row" style="margin-top:10px"><a class="btn gold" href="${href("enter")}">Enter</a><a class="btn ghost" href="${href("board")}">Live leaderboard</a></div>
      <p class="small muted" style="margin-top:10px">${esc(CC.facts)}</p></section>
      <section class="card"><h3>At a glance</h3><table class="small"><tbody>
      <tr><th>Dates</th><td><span class="tbd">To confirm</span> ${esc(s.dates)}</td></tr>
      <tr><th>Format</th><td>${s.rounds*18}-hole individual stroke play${s.format==="match"?", Championship flight then match play":""} <span class="tbd">to confirm</span></td></tr>
      <tr><th>Flights</th><td>Championship (gross, low ${s.champSize} indexes) + ${fl.length-1} net flights</td></tr>
      <tr><th>Tees</th><td>Blue (Men) 70.1 / 128, par 72 <span class="tbd">to confirm</span></td></tr>
      <tr><th>Entry fee</th><td><span class="tbd">To confirm</span> card, cash at the golf shop, or member account</td></tr>
      <tr><th>Title</th><td>${esc(s.champPrize)}</td></tr></tbody></table></section></div>
      <section class="card"><h3>Championship flight right now</h3><p class="small muted">Sample field shown so you can see how the board works. Real players replace it when entries open.</p>${table(fl[0],false,5)}</section>`; };
  P.rules=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Format and rules</div><h2>How the ${esc(CC.name)} is played</h2><ul>
    <li>Individual stroke play: every player holes out on every hole. ${s.rounds} rounds of 18.</li>
    <li><b>Championship flight</b>: the ${s.champSize} lowest Handicap Indexes in the field, scored gross. Low gross after ${s.rounds*18} holes is the club champion.</li>
    <li><b>Net flights</b>: everyone else, split into equal flights by Handicap Index and scored net at ${s.allow}% of course handicap.</li>
    <li>Optional: the committee can run the title as <b>match play</b>, seeding the top ${s.bracketSize} from a Round 1 stroke-play qualifier.</li>
    <li>Groups of three. The next player in your group keeps your card. Scores are entered and attested digitally, then verified by the committee.</li>
    <li>Ties for the title: <span class="tbd">to confirm</span> (hole-by-hole playoff is usual). Ties in net flights: card-off from the last round <span class="tbd">to confirm</span>.</li></ul>
    <p class="small"><span class="tbd">To confirm with the golf shop</span> ${CC.confirm.map(esc).join(" · ")}.</p></section>
    <section class="card"><h3>Course for this event</h3><p class="small muted">Blue - Men (70.1/128). Stroke index decides where net strokes fall.</p>
    <div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${COURSE.map(h=>`<th class="hn">${h.n}</th>`).join("")}</tr></thead><tbody>
    <tr><td>Par</td>${COURSE.map(h=>`<td>${h.p}</td>`).join("")}</tr><tr><td>Yards</td>${COURSE.map(h=>`<td>${h.y}</td>`).join("")}</tr><tr><td>Stroke index</td>${COURSE.map(h=>`<td>${h.si}</td>`).join("")}</tr></tbody></table></div></section>`; };
  P.enter=()=>`<section class="card"><div class="eyebrow">${esc(CC.name)} ${CC.year}</div><h2>Enter the championship</h2>
    <p class="small muted">Preview form. Entries stay on this screen and are not sent anywhere. GHIN is just your handicap number, not a login.</p>
    <form id="ccReg" class="grid2" style="margin-top:12px"><fieldset><legend>Player</legend><div class="f">
      <div><label for="ccN">Full name</label><input id="ccN" type="text" required></div>
      <div><label for="ccG">GHIN number</label><input id="ccG" type="text" inputmode="numeric"></div>
      <div><label for="ccI">Handicap Index</label><input id="ccI" type="number" step="0.1" placeholder="from GHIN"></div>
      <div><label for="ccE">Email</label><input id="ccE" type="email"></div>
      <div><label for="ccP">Mobile</label><input id="ccP" type="tel"></div></div>
      <label class="check" style="margin-top:8px"><input type="checkbox" id="ccChamp"> I want to play in the Championship flight if my index qualifies</label></fieldset>
    <fieldset><legend>Payment</legend><p class="small">Entry fee: <span class="tbd">to confirm</span></p>
      <label class="check"><input type="radio" name="ccpay" value="Card" checked> Pay by card</label>
      <label class="check"><input type="radio" name="ccpay" value="Cash at the shop"> Pay cash or check at the golf shop</label>
      <label class="check"><input type="radio" name="ccpay" value="Member account"> Charge to my member account</label>
      <div class="row" style="margin-top:10px"><button class="btn gold" type="submit">Submit entry</button></div><p class="small muted" id="ccOut" aria-live="polite"></p></fieldset></form></section>`;
  P.flights=()=>`<section class="card"><div class="eyebrow">Flights</div><h2>Flights</h2><p class="small muted">Set by Handicap Index when entries close. Championship flight plays gross; the others play net. Sample field shown.</p></section>
    <div class="grid3">${flights().map(f=>`<section class="poster"><h3>${f.name}</h3><p class="small muted" style="padding:6px 12px 0">${f.gross?"Gross":"Net"} · ${f.list.length} players</p><div class="tw"><table><thead><tr><th>Player</th><th class="r">Index</th></tr></thead><tbody>${f.list.map(p=>`<tr><td>${esc(p.n)}</td><td class="r">${p.idx.toFixed(1)}</td></tr>`).join("")}</tbody></table></div></section>`).join("")}</div>`;
  P.tees=()=>`<section class="card"><div class="eyebrow">Pairings</div><h2>Pairings and start times</h2><p class="small muted">Groups of three inside each flight. The next player in your group keeps your card. Sample field shown.</p>
    <div class="tw"><table><thead><tr><th>Start</th><th>Hole</th><th>Flight</th><th>Players</th></tr></thead><tbody>
    ${groups().map((g,i)=>{const L=startLabel(i);return `<tr><td>${L.when}</td><td>${L.hole}</td><td>${g.fl}</td><td>${g.ps.map(p=>esc(p.n)).join(" · ")}</td></tr>`;}).join("")}</tbody></table></div></section>`;
  function table(f,prizes,limit){ const s=store(); let rows=standings(f); if(limit) rows=rows.slice(0,limit);
    return `<div class="tw"><table><thead><tr><th>Pos</th><th>Player</th>${Array.from({length:s.rounds},(_,i)=>`<th class="r">R${i+1}</th>`).join("")}<th class="r">${f.gross?"Gross":"Net"}</th><th class="r">To par</th><th class="r">Thru</th>${prizes?'<th class="r">Prize</th>':""}</tr></thead><tbody>
    ${rows.map(r=>`<tr class="${r.place===1?"p1":""}"><td class="place">${r.tie?"T":""}${r.place}</td><td>${esc(r.p.n)} <span class="muted small">(${r.p.idx.toFixed(1)})</span></td>${r.rr.map(c=>`<td class="r">${c.thru?(f.gross?c.gross:c.net):"–"}</td>`).join("")}<td class="r"><b>${r.tot||"–"}</b></td><td class="r"><b>${tp(r.tp)}</b></td><td class="r">${r.done?"F":r.thru||"–"}</td>${prizes?`<td class="r prize">${r.done&&!r.tie?(f.gross&&r.place===1?"Club champion":(!f.gross&&r.place<=3?money(s.prizes[r.place-1]):"")):""}</td>`:""}</tr>`).join("")}</tbody></table></div>`; }
  let lbF=0;
  P.board=()=>{ const fl=flights(), f=Math.min(lbF,fl.length-1);
    return `<section class="card"><div class="eyebrow">Live leaderboard</div><h2>Leaderboard by flight</h2><p class="small muted">Championship flight is gross; other flights are net. Places update as cards are attested. Sample scores: Round 1 final, Round 2 in progress.</p>
    <div class="seg" role="group" aria-label="Flight" style="margin-top:8px;flex-wrap:wrap">${fl.map((x,i)=>`<button type="button" data-ccf="${i}" aria-pressed="${f===i}">${x.name}</button>`).join("")}</div></section>
    <section class="poster"><h3>${fl[f].name}${fl[f].gross?" · gross":" · net"}</h3>${table(fl[f],true)}</section>`; };
  let sel=null;
  P.card=()=>{ const s=store(); if(!s.players.length) return `<section class="card"><p>No players yet.</p></section>`;
    sel=sel||{p:s.players[0].id,rd:2}; const p=s.players.find(x=>x.id===sel.p)||s.players[0]; sel.p=p.id;
    const c=((s.scores[p.id]=s.scores[p.id]||{})[sel.rd]=s.scores[p.id][sel.rd]||{g:Array(18).fill(null),attM:false,attC:false,ver:false});
    const ch=chcp(p.idx||0,s.allow), calc=rc(p,sel.rd), mk=markerOf(p);
    return `<section class="card"><div class="eyebrow">Digital scorecard</div><h2>Keep score for your fellow competitor</h2>
    <p class="small muted">Scores are entered and attested digitally. The marker and the player both attest before the card goes to the committee.</p>
    <div class="row small" style="margin:8px 0"><label for="ccT" style="margin:0">Player</label><select id="ccT" style="max-width:260px">${s.players.map(x=>`<option value="${x.id}" ${x.id===p.id?"selected":""}>${esc(x.n)}</option>`).join("")}</select>
    <label for="ccR" style="margin:0">Round</label><select id="ccR" style="width:auto">${Array.from({length:s.rounds},(_,i)=>`<option value="${i+1}" ${sel.rd===i+1?"selected":""}>Round ${i+1}</option>`).join("")}</select></div>
    <p class="small">Marker: <b>${mk?esc(mk.n):"to be paired"}</b> · Course handicap ${ch}</p>
    <div class="tw"><table class="sc"><thead><tr><th class="hn">Hole</th>${COURSE.map(h=>`<th class="hn">${h.n}</th>`).join("")}<th class="hn">Tot</th></tr></thead><tbody>
    <tr><td>Par</td>${COURSE.map(h=>`<td>${h.p}</td>`).join("")}<td>72</td></tr>
    <tr><td>Strokes</td>${COURSE.map(h=>`<td class="muted">${strokes(ch,h.si)?"•".repeat(strokes(ch,h.si)):""}</td>`).join("")}<td>${ch}</td></tr>
    <tr><td>${esc(p.n)}</td>${COURSE.map((h,k)=>`<td><input aria-label="${esc(p.n)} hole ${h.n}" data-cg="${k}" inputmode="numeric" maxlength="2" value="${c.g[k]??""}" ${c.ver?"disabled":""}></td>`).join("")}<td>${calc.gross||""}</td></tr>
    <tr class="team"><td class="team">Net</td>${COURSE.map((h,k)=>`<td class="team">${c.g[k]!=null?c.g[k]-strokes(ch,h.si):""}</td>`).join("")}<td class="team">${calc.net||""}</td></tr></tbody></table></div>
    <div class="row" style="margin-top:10px"><button class="btn" type="button" id="ccM" ${c.attM?"disabled":""}>Marker attest</button><button class="btn" type="button" id="ccC" ${c.attC?"disabled":""}>Player attest</button>
    ${c.attM?'<span class="chip ok">Marker attested</span>':'<span class="chip wait">Marker</span>'} ${c.attC?'<span class="chip ok">Player attested</span>':'<span class="chip wait">Player</span>'} ${c.ver?'<span class="chip gold">Verified by committee</span>':c.attM&&c.attC?'<span class="chip gold">With the committee</span>':""}</div>
    <p class="small muted" style="margin-top:6px">Thru ${calc.thru} · gross ${calc.gross||0} (${tp(calc.gPar||0)}) · net ${calc.net||0} (${tp(calc.nPar||0)}).</p></section>`; };
  function bracketView(admin){ const s=store(), R=bracketRounds();
    if(!R.length) return `<section class="card"><p>Not enough players for a bracket yet.</p></section>`;
    const champ=pick(R[R.length-1].ms[0]);
    return `<div class="brk">${R.map((r,ri)=>`<section class="poster"><h3>${r.name}</h3><div style="padding:8px 10px;display:grid;gap:8px">${r.ms.map(m=>`<div class="bm">${["a","b"].map(side=>{const pl=m[side], won=m.w===side;
      return `<div class="bp ${won?"won":""}">${admin&&m.a&&m.b?`<button type="button" class="bpb" data-bw="${m.key}|${side}" aria-pressed="${won}">${pn(pl)}</button>`:`<span>${pn(pl)}</span>`}${won?'<span class="chip ok">Won</span>':""}</div>`;}).join("")}</div>`).join("")}</div></section>`).join("")}</div>
      ${champ?`<section class="card" style="border-top:4px solid var(--gold)"><div class="eyebrow">Club champion ${CC.year}</div><h2>${esc(champ.n)}</h2></section>`:""}
      <p class="small muted">Seeds 1-${s.bracketSize} from the Championship flight ${s.format==="match"?"Round 1 qualifier":"stroke-play standings"}: 1 v ${s.bracketSize}, 4 v 5, 3 v 6, 2 v 7.</p>`; }
  P.bracket=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Match play</div><h2>Championship bracket</h2>
    <p class="small muted">${s.format==="match"?"The committee is running the title as match play. Results post as matches finish.":"Optional. This bracket is used only if the committee picks match play for the title; it shows how seeding would look from the current standings."} <span class="tbd">Format to confirm</span></p></section>${bracketView(false)}`; };
  P.results=()=>{ const s=store(), fl=flights(), allDone=s.players.length&&s.players.every(p=>{for(let r=1;r<=s.rounds;r++){const c=(s.scores[p.id]||{})[r]; if(!c||!c.ver) return false;} return true;});
    return `<section class="card"><div class="eyebrow">Results</div><h2>${esc(CC.name)} results</h2><p>${allDone?"Final results, verified by the committee.":"Results post here on their own once the committee verifies the final round."}</p></section>
    ${allDone?`<div class="grid3">${fl.map(f=>`<section class="poster"><h3>${f.name}</h3>${table(f,true,3)}</section>`).join("")}</div>`:""}
    <section class="card"><h3>Club champions honor roll</h3><table class="small"><tbody><tr><th>2026</th><td><span class="tbd">To add</span> (posted on the club's Facebook; name to confirm with the golf shop)</td></tr><tr><th>Earlier years</th><td><span class="tbd">To add</span> from the clubhouse board</td></tr></tbody></table></section>`; };
  P.sponsors=()=>`<section class="card"><div class="eyebrow">Sponsors</div><h2>Thank you to our sponsors</h2><p class="small muted">Club Championship sponsors to be confirmed by the club.</p></section>
    <div class="grid3"><div class="sp bb"><div><div class="eyebrow">Technology sponsor</div><b style="font-size:1.15rem;color:var(--green-deep)">Birdie Board Solutions</b><p class="small muted">Entries, flights, live scoring and results</p></div></div>
    ${[["Trophy sponsor","Name on the club champion's trophy"],["Leaderboard sponsor","Name on every flight board"],["Hole sponsor","18 holes, Firefox to Triumph"]].map(([a,b])=>`<div class="sp"><div><div class="eyebrow">${a}</div><b>Available</b><p class="small muted">${b}</p></div></div>`).join("")}</div>`;
  P.photos=()=>`<section class="card"><div class="eyebrow">Photos</div><h2>Photos</h2><p class="small muted">Players add photos from their phones during the championship. Course photos below.</p></section>
    <div class="gal"><figure><img src="assets/course-tee-view.jpg" alt="Tee view at Le Triomphe"><figcaption>The Robert Trent Jones Jr. course</figcaption></figure>
    <figure><img src="assets/course-clubhouse-view.jpg" alt="Fairway toward the Le Triomphe clubhouse"><figcaption>Looking home to the clubhouse</figcaption></figure></div>`;

  /* ---------- admin ---------- */
  function msg(key){ const n=CC.name;
    const D={setup:["All men's members",`Save the date: the ${CC.year} ${n} at Le Triomphe is [DATES]. Entries open [OPEN DATE].`,`Save the date: ${n}`,`Hello,\n\nThe ${CC.year} ${n} is set for [DATES] at Le Triomphe: ${store().rounds*18} holes of individual stroke play. The Championship flight plays for the club title; every other flight plays net for its own prizes.\n\nEnter on the club event page. Pay by card, cash at the golf shop, or charge your member account.\n\nLe Triomphe Golf Shop · [phone redacted]`],
      players:["Players missing a GHIN or payment",`${n}: your entry still needs [MISSING ITEM]. Finish it on the event page or call the golf shop at [phone redacted].`,`Your ${n} entry needs one more thing`,`Hello [PLAYER],\n\nYour ${n} entry is almost complete. We still need: [MISSING ITEM].\n\nLe Triomphe Golf Shop`],
      flights:["All entered players",`${n} flights are posted. You are in the [FLIGHT] flight.`,`${n} flights are posted`,`Hello,\n\nFlights for the ${n} are set by Handicap Index. You are in the [FLIGHT] flight (${"[GROSS/NET]"}).\n\nLe Triomphe Golf Shop`],
      starts:["All entered players",`${n} Round [R]: you tee off [HOLE] at [TIME] with [PLAYERS].`,`Your ${n} tee time`,`Hello,\n\nRound [R]: [HOLE] at [TIME], with [PLAYERS].\n\nThe next player in your group keeps your card. Cards are entered and attested on your phone before you leave the course.\n\nLe Triomphe Golf Shop`],
      scores:["Players with a card not attested",`${n}: your Round [R] card still needs [MARKER/PLAYER] attest. Open the event page and tap Attest.`,`Please attest your ${n} card`,`Hello,\n\nYour Round [R] card is entered but still needs attest from [MARKER/PLAYER]. Open the event page and tap Attest.\n\nLe Triomphe Golf Shop`],
      bracket:["Championship flight",`${n} match play: you play [OPPONENT] in the [ROUND]. Finish by [DEADLINE] and report the result to the golf shop.`,`Your ${n} match`,`Hello [PLAYER],\n\nYour [ROUND] match in the ${n} is against [OPPONENT]. Please set a time and finish by [DEADLINE]. The bracket on the event page updates as results come in.\n\nLe Triomphe Golf Shop`],
      prizes:["Prize winners",`Congratulations! You finished [PLACE] in the [FLIGHT] flight of the ${n}. Your [PRIZE] is ready at the golf shop.`,`Your ${n} prize is ready`,`Congratulations,\n\nYou finished [PLACE] in the [FLIGHT] flight at the ${n}. Your [PRIZE] is ready at the golf shop.\n\nLe Triomphe Golf Shop`],
      msg:["Everyone in the event",`${n} update: [MESSAGE]`,`${n} update`,`Hello,\n\n[MESSAGE]\n\nLe Triomphe Golf Shop · [phone redacted]`]}[key];
    const k="cc-"+key;
    return `<section class="card msg"><div class="eyebrow">Group text and email</div><h3>Auto-drafted message</h3><p class="small muted">To: ${esc(D[0])}. Edit the brackets, then copy. Nothing is sent from this page.</p>
    <div class="grid2"><div><label for="sms-${k}">Text message</label><textarea id="sms-${k}" style="min-height:96px">${esc(D[1])}</textarea><button class="btn sm" type="button" data-copy="sms-${k}">Copy text</button></div>
    <div><label for="em-${k}">Email</label><input id="ems-${k}" type="text" value="${esc(D[2])}" aria-label="Email subject" style="margin-bottom:6px"><textarea id="em-${k}">${esc(D[3])}</textarea><button class="btn sm" type="button" data-copy="em-${k}" data-subj="ems-${k}">Copy email</button></div></div></section>`; }
  P["a-setup"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Setup</div><h2>${CC.year} ${esc(CC.name)}</h2>
    <form class="f" style="margin-top:10px">
     <div><label for="csD">Dates</label><input id="csD" type="text" placeholder="To confirm" value="${esc(s.dates)}"></div>
     <div><label for="csF">Format</label><select id="csF"><option value="stroke" ${s.format==="stroke"?"selected":""}>Stroke play (all rounds)</option><option value="match" ${s.format==="match"?"selected":""}>Round 1 qualifier, then match play</option></select></div>
     <div><label for="csR">Stroke-play rounds</label><select id="csR">${[1,2,3].map(n=>`<option ${s.rounds===n?"selected":""}>${n}</option>`).join("")}</select></div>
     <div><label for="csC">Championship flight size</label><input id="csC" type="number" min="2" max="32" value="${s.champSize}"></div>
     <div><label for="csB">Bracket size</label><select id="csB">${[2,4,8].map(n=>`<option ${s.bracketSize===n?"selected":""}>${n}</option>`).join("")}</select></div>
     <div><label for="csN">Net flights</label><input id="csN" type="number" min="1" max="8" value="${s.netFlights}"></div>
     <div><label for="csA">Net allowance %</label><input id="csA" type="number" min="0" max="100" value="${s.allow}"></div>
     <div><label for="csS">Start type</label><select id="csS">${["Tee times","Split tees","Shotgun"].map(x=>`<option ${s.start===x?"selected":""}>${x}</option>`).join("")}</select></div>
     <div><label for="csT">First start</label><input id="csT" type="text" value="${esc(s.first)}"></div>
     <div><label for="csG">Minutes between groups</label><input id="csG" type="number" value="${s.gap}"></div>
     <div><label for="csFee">Entry fee</label><input id="csFee" type="text" placeholder="To confirm" value="${esc(s.fee)}"></div>
     <div><label for="csP">Net flight prizes (1st, 2nd, 3rd)</label><input id="csP" type="text" value="${s.prizes.join(", ")}"></div>
    </form><div class="row" style="margin-top:10px"><button class="btn" type="button" id="csSave">Save setup</button><span class="small muted">Status: <span class="chip wait">Draft · waiting on golf shop details</span></span></div></section>${msg("setup")}`; };
  P["a-players"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Players</div><h2>Player list</h2>
    <div class="row" style="margin:8px 0"><button class="btn sm" type="button" id="cpAdd">Add player</button><button class="btn sm ghost" type="button" id="cpSample">${s.sampleOn?"Clear sample field":"Load sample field"}</button><span class="small muted">${s.players.length} players · ${s.players.filter(p=>p.paid).length} paid</span></div>
    <div class="tw"><table><thead><tr><th>#</th><th>Player</th><th class="r">Index</th><th>Payment</th><th>Paid</th></tr></thead><tbody>
    ${s.players.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.n)}${p.sample?' <span class="chip no">sample</span>':""}</td><td class="r"><input type="number" step="0.1" style="width:70px" data-pi="${i}" value="${p.idx??""}" aria-label="Index for ${esc(p.n)}"></td><td>${esc(p.pay)}</td><td><input type="checkbox" data-ppaid="${i}" ${p.paid?"checked":""} aria-label="Paid"></td></tr>`).join("")}</tbody></table></div></section>${msg("players")}`; };
  P["a-flights"]=()=>{ const s=store(); return `<section class="card"><div class="eyebrow">Admin · Flight builder</div><h2>Flights by Handicap Index</h2>
    <div class="row"><label for="cfC" style="margin:0">Championship size</label><input id="cfC" type="number" min="2" max="32" value="${s.champSize}" style="width:80px"><label for="cfN" style="margin:0">Net flights</label><input id="cfN" type="number" min="1" max="8" value="${s.netFlights}" style="width:80px"></div></section>
    <div class="grid3">${flights().map(f=>`<section class="poster"><h3>${f.name}</h3><p class="small muted" style="padding:6px 12px 0">${f.gross?"Gross":"Net"} · ${f.list.length} players${f.list.length?` · ${f.list[0].idx.toFixed(1)} to ${f.list[f.list.length-1].idx.toFixed(1)}`:""}</p><div class="tw"><table><tbody>${f.list.map(p=>`<tr><td>${esc(p.n)}</td><td class="r">${p.idx.toFixed(1)}</td></tr>`).join("")}</tbody></table></div></section>`).join("")}</div>${msg("flights")}`; };
  P["a-starts"]=()=>P.tees().replace("Pairings and start times","Start sheet")+msg("starts");
  P["a-scores"]=()=>{ const s=store(); let rows="";
    s.players.forEach(p=>{ for(let rd=1;rd<=s.rounds;rd++){ const c=rc(p,rd), x=c.c; if(!x) continue;
      rows+=`<tr><td>${esc(p.n)}</td><td>R${rd}</td><td class="r">${c.thru||"–"}</td><td class="r"><b>${c.gross||"–"}</b></td><td class="r">${c.net||"–"}</td><td>${x.attM?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.attC?'<span class="chip ok">Attested</span>':'<span class="chip wait">Waiting</span>'}</td><td>${x.ver?'<span class="chip ok">Verified</span>':(x.attM&&x.attC&&c.thru===18?`<button class="btn sm" type="button" data-cver="${p.id}|${rd}">Verify</button>`:'<span class="chip no">Not ready</span>')}</td></tr>`; } });
    return `<section class="card"><div class="eyebrow">Admin · Scores</div><h2>Cards and committee verification</h2><p class="small muted">Verify a card after the round is complete and both marker and player have attested.</p>
    <div class="row" style="margin:6px 0"><button class="btn sm ghost" type="button" id="cSimFin">Finish sample round (demo)</button><button class="btn sm ghost" type="button" id="cVerAll">Verify all ready cards</button></div>
    <div class="tw"><table><thead><tr><th>Player</th><th>Round</th><th class="r">Thru</th><th class="r">Gross</th><th class="r">Net</th><th>Marker</th><th>Player</th><th>Committee</th></tr></thead><tbody>${rows}</tbody></table></div></section>${msg("scores")}`; };
  P["a-bracket"]=()=>`<section class="card"><div class="eyebrow">Admin · Bracket</div><h2>Match-play bracket</h2><p class="small muted">Tap the winner of each match. Later rounds fill in on their own. Format is set in Setup (now: ${store().format==="match"?"match play":"stroke play, bracket optional"}).</p>
    <div class="row"><button class="btn sm ghost" type="button" id="cbReset">Clear results</button></div></section>${bracketView(true)}${msg("bracket")}`;
  P["a-prizes"]=()=>{ const s=store(), fl=flights(); return `<section class="card"><div class="eyebrow">Admin · Prizes</div><h2>Prizes</h2><p class="small muted">Championship: ${esc(s.champPrize)}. Net flights: ${s.prizes.map(money).join(" · ")} each (preview, set in Setup). Paid only on finished, untied places.</p></section>
    <div class="grid3">${fl.map((f,fi)=>{ const st=standings(f).filter(r=>r.place<=(f.gross?1:3)); return `<section class="poster"><h3>${f.name}</h3><div class="tw"><table><tbody>${st.map(r=>`<tr><td class="place">${r.tie?"T":""}${r.place}</td><td>${esc(r.p.n)}</td><td class="r prize">${r.done&&!r.tie?(f.gross?"Champion":money(s.prizes[r.place-1])):"pending"}</td><td><label class="check"><input type="checkbox" data-ciss="${fi}-${r.p.id}" ${s.issued[fi+"-"+r.p.id]?"checked":""}> Issued</label></td></tr>`).join("")}</tbody></table></div></section>`;}).join("")}</div>${msg("prizes")}`; };
  P["a-msg"]=()=>`<section class="card"><div class="eyebrow">Admin · Messages</div><h2>Group text and email</h2><p class="small muted">Every admin page has its own drafted message. Use this one for updates (weather, pin sheet, awards time). Copy only; nothing sends.</p></section>${msg("msg")}`;

  /* ---------- wiring ---------- */
  function wire(sub){ const s=store(), $$=q=>document.querySelectorAll(q), g=q=>document.querySelector(q);
    $$("[data-ccf]").forEach(b=>b.onclick=()=>{lbF=+b.dataset.ccf;render();});
    if(sub==="enter"&&g("#ccReg")) g("#ccReg").addEventListener("submit",e=>{e.preventDefault(); const n=g("#ccN").value.trim()||"New player", idx=parseFloat(g("#ccI").value)||0, pay=(g('input[name="ccpay"]:checked')||{}).value||"Card";
      s.players.push({id:"n"+Date.now(),n,ghin:g("#ccG").value.trim(),idx,pay,paid:false}); const f=flights().find(x=>x.list.some(p=>p.n===n));
      g("#ccOut").textContent=`Preview only: ${n} (index ${idx.toFixed(1)}) added to this screen's player list${f?`, ${f.name} flight`:""}. Payment: ${pay}. Nothing was sent.`; });
    if(sub==="card"&&g("#ccT")){ g("#ccT").onchange=e=>{sel.p=e.target.value;render();}; g("#ccR").onchange=e=>{sel.rd=+e.target.value;render();};
      $$("[data-cg]").forEach(i=>i.onchange=()=>{ const c=s.scores[sel.p][sel.rd]; const v=parseInt(i.value); c.g[+i.dataset.cg]=isNaN(v)?null:v; c.attM=c.attC=false; render(); });
      g("#ccM").onclick=()=>{s.scores[sel.p][sel.rd].attM=true;render();}; g("#ccC").onclick=()=>{s.scores[sel.p][sel.rd].attC=true;render();}; }
    if(!isAdmin()) return;
    if(sub==="a-setup") g("#csSave").onclick=()=>{ s.dates=g("#csD").value; s.format=g("#csF").value; s.rounds=+g("#csR").value; s.champSize=Math.max(2,+g("#csC").value||8); s.bracketSize=+g("#csB").value; s.netFlights=Math.max(1,+g("#csN").value||1);
      s.allow=Math.max(0,Math.min(100,+g("#csA").value||100)); s.start=g("#csS").value; s.first=g("#csT").value; s.gap=+g("#csG").value||10; s.fee=g("#csFee").value;
      const pz=g("#csP").value.split(/[,\s]+/).map(Number).filter(n=>!isNaN(n)&&n>0); if(pz.length) s.prizes=pz.slice(0,3); s.bracket={}; toast("Setup saved on this screen."); render(); };
    if(sub==="a-players"){ g("#cpAdd").onclick=()=>{ s.players.push({id:"n"+Date.now(),n:"New player",ghin:"",idx:0,pay:"Card",paid:false}); render(); };
      g("#cpSample").onclick=()=>{ if(s.sampleOn){ s.players=s.players.filter(p=>!p.sample); s.sampleOn=false; } else { const f=sampleField(); s.players=f.concat(s.players); Object.assign(s.scores,sampleScores(f)); s.sampleOn=true; } s.bracket={}; render(); };
      $$("[data-pi]").forEach(i=>i.onchange=()=>{ s.players[+i.dataset.pi].idx=parseFloat(i.value)||0; });
      $$("[data-ppaid]").forEach(i=>i.onchange=()=>{ s.players[+i.dataset.ppaid].paid=i.checked; }); }
    if(sub==="a-flights"){ g("#cfC").onchange=e=>{ s.champSize=Math.max(2,+e.target.value||8); s.bracket={}; render(); }; g("#cfN").onchange=e=>{ s.netFlights=Math.max(1,+e.target.value||1); render(); }; }
    if(sub==="a-scores"){ $$("[data-cver]").forEach(b=>b.onclick=()=>{ const [p,r]=b.dataset.cver.split("|"); s.scores[p][r].ver=true; render(); });
      g("#cSimFin").onclick=()=>{ const r=seed(9); s.players.forEach(p=>{ for(let rd=1;rd<=s.rounds;rd++){ const c=(s.scores[p.id]=s.scores[p.id]||{})[rd]||(s.scores[p.id][rd]={g:Array(18).fill(null)}); COURSE.forEach((h,k)=>{ if(c.g[k]==null) c.g[k]=Math.max(2,h.p+Math.round(r()*2.4-1.1+(p.idx||0)/14)); }); c.attM=c.attC=true; } }); toast("Sample rounds finished and attested. Verify them to post results."); render(); };
      g("#cVerAll").onclick=()=>{ let n=0; s.players.forEach(p=>{ for(let rd=1;rd<=s.rounds;rd++){ const c=rc(p,rd); if(c.c&&c.c.attM&&c.c.attC&&c.thru===18&&!c.c.ver){c.c.ver=true;n++;} } }); toast(n+" cards verified."); render(); }; }
    if(sub==="a-bracket"){ $$("[data-bw]").forEach(b=>b.onclick=()=>{ const [k,side]=b.dataset.bw.split("|"); s.bracket[k]=side;
        const [ri]=k.split("-").map(Number); Object.keys(s.bracket).forEach(x=>{ if(+x.split("-")[0]>ri) delete s.bracket[x]; }); render(); });
      g("#cbReset").onclick=()=>{ s.bracket={}; render(); }; }
    if(sub==="a-prizes") $$("[data-ciss]").forEach(i=>i.onchange=()=>{ s.issued[i.dataset.ciss]=i.checked; });
  }

  const css=document.createElement("style"); css.textContent=`
  .brk{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
  .bm{border:1px solid var(--line);border-radius:6px;overflow:hidden;background:#fff}
  .bp{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 10px;min-height:40px}
  .bp+.bp{border-top:1px solid var(--line)}
  .bp.won{background:#eef7ee;font-weight:600}
  .bpb{background:none;border:0;padding:4px 0;font:inherit;color:var(--green-deep);cursor:pointer;text-align:left;flex:1;min-height:32px}
  .bpb:hover{text-decoration:underline}`;
  document.head.appendChild(css);

  /* featured card */
  if(typeof FEATURED!=="undefined"&&!FEATURED.some(f=>f.id==="cc-2027")){
    const at=FEATURED.findIndex(f=>f.id==="mm-2027")+1||FEATURED.length;
    FEATURED.splice(at,0,{id:"cc-2027",when:"2027 · date to confirm",desc:"The club's individual title: 36 holes, gross Championship flight plus net flights."},
                         {id:"fmm-2027",when:"Fall 2027 · date to confirm",desc:"The fall edition of the member-member, flighted by team index."});
  }

  /* Event Home */
  const prevHome=V["my-home"];
  if(prevHome) V["my-home"]=()=>{ const h=prevHome(); if(!state.who) return h; const T=ETYPES.cc;
    const cards=`<a class="ecard" style="--c:${T.c}" href="${href("")}"><div class="etop"><span class="ico" aria-hidden="true">${T.i}</span><div><h3>${esc(CC.name)} ${CC.year}</h3><div class="when">${esc(CC.when)}</div></div></div><p>Individual stroke play for the club title, plus net flights.</p><div class="foot"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="go">Open event ›</span></div></a>`+
      (isAdmin()?`<a class="ecard" style="--c:${T.c}" href="${href("a-setup")}"><div class="etop"><span class="ico" aria-hidden="true">🛠️</span><div><h3>${esc(CC.name)} admin</h3><div class="when">Setup · players · flights · start sheet · scores · bracket · prizes</div></div></div><div class="foot"><span class="go">Admin desk ›</span></div></a>`:"");
    const i=h.lastIndexOf("</div>"+(isAdmin()?'<p class="small"':"</section>"));
    return i>0?h.slice(0,i)+cards+h.slice(i):h+`<section class="mh-sec"><div class="ecards">${cards}</div></section>`; };

  /* Questions for Byron */
  const prevQ=V["admin-questions"];
  if(prevQ) V["admin-questions"]=()=>{ const h=prevQ(); if(!isAdmin()) return h;
    const add=`<section class="card"><div class="eyebrow">Men's Club Championship and Fall Member-Member</div><h3>More questions (added Nov 14, run 2)</h3><ol class="qlist">
    <li><b>Club Championship dates</b> for 2027, and the <b>2026 champion's name</b> for the honor roll.</li>
    <li><b>Format</b>: 36 holes of stroke play, match play, or a stroke-play qualifier into match play? (The site assumes 36-hole stroke play, gross Championship flight of the 8 lowest indexes, 3 net flights at 100%.)</li>
    <li><b>Championship flight</b>: handicap limit, how many players, and which tees?</li>
    <li><b>Senior division</b> or other divisions?</li>
    <li><b>Entry fee and prizes</b> (trophy, golf shop credit per flight), and the tie rule for the title.</li>
    <li><b>Fall Member-Member</b>: dates, and how it differs from the Men's Member-Member (format, rounds, who can play). 2026 fall champions?</li></ol></section>`;
    return h.replace('<section class="card msg"',add+'<section class="card msg"'); };

  render();
})();
