/* Le Triomphe event engine, part 6 (build-out run 6, Nov 14 2026).
   Club socials as simple RSVP pages (no scoring): Easter Brunch, Mother's Day Brunch, 4th of July Pool Party,
   Labor Day Golf Games (sign-up), Thanksgiving Take-Out (pre-order), New Year's Eve Party, Cuvee Wine Dinner,
   for both 2026 and 2027. Plus an admin "All events" dashboard with build status for every calendar event.
   Public facts: the club's member events list (new-hire orientation PDF) names these socials; dates are fixed
   holidays or projected. Times, prices, menus and capacity are NOT public and are marked "to confirm".
   Uses index.html globals (V, state, EVENTS, ETYPES, FEATURED, render, esc, money, toast). Preview only: RSVPs stay
   on this screen and nothing is sent to anyone. */
(function(){
  if(typeof V==="undefined"||typeof EVENTS==="undefined") return;
  const isAdmin=()=>state.role==="admin";
  const ev=id=>EVENTS.find(x=>x.id===id);
  const MON=["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DOW=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const TBD='<span class="tbd">to confirm</span>';
  const when=e=>{ if(!e||!e.m) return "Date to be announced"; if(!e.d) return MON[e.m-1]+" "+e.y; const dt=new Date(e.y,e.m-1,e.d); return DOW[dt.getDay()]+", "+MON[e.m-1]+" "+e.d+", "+e.y; };
  const TODAY=new Date(); TODAY.setHours(0,0,0,0);
  const isPast=e=>e&&e.m&&e.d&&new Date(e.y,e.m-1,e.d)<TODAY;

  const css=document.createElement("style");
  css.textContent=`.soc-hero{border-radius:6px;padding:16px;background:linear-gradient(135deg,#FCF8E3,#f3edd2);border:1px solid var(--line)}
  .soc-hero .big{font:700 1.25rem/1.25 Jost,system-ui,sans-serif;color:var(--green-deep)}
  .soc-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:10px 0}
  .soc-kpis div{background:#fff;border:1px solid var(--line);border-top:3px solid var(--gold);border-radius:6px;padding:10px}
  .soc-kpis b{display:block;font-size:1.4rem;color:var(--green-deep)}.soc-kpis span{font-size:.78rem;color:var(--muted)}
  .soc-meter{height:12px;border-radius:6px;background:#eee8cf;overflow:hidden;border:1px solid var(--line)}
  .soc-meter i{display:block;height:100%;background:linear-gradient(90deg,#87BA45,#5c8f2b)}
  .soc-out{margin-top:10px;padding:10px;border-left:4px solid #87BA45;background:#f3f8ec;border-radius:4px}
  .dash-f{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
  .dash-f button{border:1px solid var(--green-deep);background:#fff;color:var(--green-deep);border-radius:999px;padding:5px 12px;font-weight:600;min-height:36px;cursor:pointer}
  .dash-f button[aria-pressed="true"]{background:var(--green-deep);color:#FCF8E3}
  table.dash td,table.dash th{vertical-align:top}table.dash .badge,table.dash .chip{white-space:nowrap}table.dash td:first-child{white-space:nowrap}`;
  document.head.appendChild(css);

  /* ---------- the social events (facts kept to what is public; the rest to confirm) ---------- */
  const PAY=["Charge to my member account","Card","Pay at the club"];
  const DEF={
    easter:{name:"Easter Brunch",icon:"🐣",kind:"rsvp",blurb:"Easter Sunday brunch in the clubhouse for members and their families.",
      details:[["Where","Clubhouse dining room"],["Seatings",TBD],["Price","Adults and children "+TBD],["Dress","Club casual "+TBD]],
      kids:true,seatings:["11:00 AM","12:30 PM","2:00 PM"],priceA:0,priceK:0,cap:150,
      q:["<b>Easter Brunch</b>: seating times, adult and child prices, capacity, and is there an egg hunt or Easter Bunny visit?"]},
    mday:{name:"Mother's Day Brunch",icon:"💐",kind:"rsvp",blurb:"Mother's Day brunch in the clubhouse. Bring the whole family.",
      details:[["Where","Clubhouse dining room"],["Seatings",TBD],["Price","Adults and children "+TBD],["Extras","Flowers or photo spot "+TBD]],
      kids:true,seatings:["11:00 AM","12:30 PM","2:00 PM"],priceA:0,priceK:0,cap:150,
      q:["<b>Mother's Day Brunch</b>: seating times, prices, capacity and any extras for moms?"]},
    jul4:{name:"4th of July Pool Party",icon:"🎆",kind:"rsvp",blurb:"Independence Day at the club pool: food, music and family fun.",
      details:[["Where","Club pool "+TBD+" (pool renovation was underway in 2026)"],["Time",TBD],["Food","Cookout menu "+TBD],["Fireworks",TBD]],
      kids:true,seatings:["All afternoon"],priceA:0,priceK:0,cap:250,
      q:["<b>4th of July</b>: will the renovated pool be open for 2027? Time, food, price per adult and child, and is there a fireworks view?"]},
    labor:{name:"Labor Day Golf Games",icon:"⛳",kind:"golf",blurb:"Holiday golf games for members. Sign up, and the golf shop sets the groups.",
      details:[["Format","Fun team games "+TBD],["Start","Shotgun or tee times "+TBD],["Entry","Per player "+TBD],["After golf","Cookout or drinks "+TBD]],
      kids:false,seatings:["Morning","Afternoon"],priceA:0,priceK:0,cap:120,
      q:["<b>Labor Day Golf Games</b>: format (scramble, shamble, skins?), start time, entry fee, prizes, and is there a cookout after?"]},
    thx:{name:"Thanksgiving Take-Out",icon:"🦃",kind:"order",blurb:"Order a Thanksgiving meal from the club kitchen and pick it up, ready to serve at home.",
      details:[["Pickup","Thanksgiving week "+TBD],["Menu","Turkey and sides "+TBD],["Sizes","Serves 4-6 or 8-10 "+TBD]],
      kids:false,seatings:["Wednesday 2:00-4:00 PM","Wednesday 4:00-6:00 PM","Thursday 9:00-11:00 AM"],priceA:0,priceK:0,cap:80,
      menu:[["meal6","Thanksgiving dinner, serves 4-6"],["meal10","Thanksgiving dinner, serves 8-10"],["pie","Extra pie"],["side","Extra side"]],
      q:["<b>Thanksgiving Take-Out</b>: menu, sizes and prices, order deadline, pickup days and times, and the number of orders the kitchen can take."]},
    nye:{name:"New Year's Eve Party",icon:"🥂",kind:"rsvp",blurb:"Ring in the new year at the club: dinner, music and a midnight toast.",
      details:[["Where","Clubhouse"],["Time",TBD],["Music","Band or DJ "+TBD],["Price","Per person "+TBD]],
      kids:false,seatings:["Dinner and party","Party only (after dinner)"],priceA:0,priceK:0,cap:180,
      q:["<b>New Year's Eve</b>: start time, dinner or heavy hors d'oeuvres, band or DJ, price per person, dress code, and adults only?"]},
    cuvee:{name:"Cuvée Wine Dinner",icon:"🍷",kind:"rsvp",blurb:"A paired wine dinner hosted with the club's Cuvée Wine Club.",
      details:[["Host","Cuvée Wine Club"],["Date",TBD],["Courses","Courses and wines "+TBD],["Price","Per person "+TBD]],
      kids:false,seatings:["Reception and dinner"],priceA:0,priceK:0,cap:60,
      q:["<b>Cuvée Wine Dinner</b>: how often does the Cuvée Wine Club hold dinners, the 2027 dates, price, seats, and is it open to all members?"]}
  };
  const IDS=[];
  ["2026","2027"].forEach(y=>Object.keys(DEF).forEach(k=>{ const e=ev(k+"-"+y); if(e){ e.built=true; IDS.push(e.id); } }));

  /* ---------- per-event screen state (preview only) ---------- */
  const ST={};
  function store(id){ if(ST[id]) return ST[id]; const k=id.split("-")[0], D=DEF[k];
    const s=ST[id]={k,deadline:"",time:"",priceA:D.priceA,priceK:D.priceK,cap:D.cap,pay:{acct:true,card:true,club:true},rows:[],sampleOn:true};
    const names=["Sample family A","Sample family B","Sample member C","Sample member D","Sample family E","Sample member F"];
    names.forEach((n,i)=>s.rows.push({id:"r"+i,n,ad:[2,4,1,2,3,2][i],kd:D.kids?[2,1,0,0,2,0][i]:0,slot:D.seatings[i%D.seatings.length],
      pay:PAY[i%3],paid:i%3!==2,note:i===1?"One vegetarian":"",items:D.menu?{[D.menu[i%2][0]]:1}:null,hcp:D.kind==="golf"?[8.4,14.1,21.6,5.2,17.9,11][i]:null,
      ci:false,sample:true}));
    return s; }
  const heads=r=>(r.ad||0)+(r.kd||0);
  const tot=s=>s.rows.reduce((a,r)=>a+heads(r),0);

  const href=(id,sub)=>"#event-"+id+(sub?"~"+sub:"");
  const PUB=[["","Overview"],["rsvp","RSVP"]], ADM=[["a-rsvps","RSVP list"],["a-setup","Setup"],["a-msg","Messages"]];
  const label=(D,sub)=>D.kind==="order"?(sub==="rsvp"?"Order":"Orders"):D.kind==="golf"?(sub==="rsvp"?"Sign up":"Sign-ups"):(sub==="rsvp"?"RSVP":"RSVP list");

  const prevStub=V.eventStub;
  V.eventStub=raw=>{ const [id,sub0]=raw.split("~"); if(!IDS.includes(id)) return prevStub(raw);
    const sub=sub0||"", e=ev(id), D=DEF[id.split("-")[0]];
    if(sub.startsWith("a-")&&!isAdmin()) return shell(e,D,sub,`<section class="card"><h2>Admins only</h2><p>Admin pages open on their own when an event admin visits from their Birdie Board Solutions login. Nothing else to sign in to.</p></section>`);
    const page=(P[sub]||P[""])(e,D,store(id));
    queueMicrotask(()=>wire(e,D,sub));
    return shell(e,D,sub,page); };

  function shell(e,D,sub,page){ const T=ETYPES[e.k], adm=sub.startsWith("a-")&&isAdmin();
    const other=EVENTS.find(x=>x.id===(e.k&&(e.id.split("-")[0]+"-"+(e.y===2026?2027:2026))));
    const tabs=(adm?ADM:PUB).map(([k,l])=>`<a href="${href(e.id,k)}" ${k===sub?'aria-current="page"':""}>${k===""?l:(k==="rsvp"||k==="a-rsvps")?label(D,k):l}</a>`).join("");
    return `<section class="evhead" style="--c:${T.c}"><div class="evtop"><span class="evic" aria-hidden="true">${D.icon}</span><div><div class="eyebrow" style="color:var(--gold)"><a href="#calendar" style="color:inherit">Club calendar</a> · ${e.y}</div>
      <h1>${esc(D.name)} ${e.y}</h1><div class="row" style="margin-top:4px"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="chip ${e.s==="c"?"ok":"wait"}">${e.s==="c"?"Confirmed":e.s==="p"?"Projected date":"Date TBD"}</span>${isPast(e)?'<span class="chip no">Already held</span>':""}${other?`<a class="chip gold" href="${href(other.id,"")}">See ${other.y}</a>`:""}</div></div></div>
      <nav class="evtabs" aria-label="${esc(D.name)} sections">${tabs}${isAdmin()?`<a class="adm" href="${href(e.id,adm?"":"a-rsvps")}">${adm?"Member view":"Admin desk"}</a>`:""}</nav></section>${page}`; }

  const P={};
  P[""]=(e,D,s)=>`<div class="grid2"><section class="card"><div class="eyebrow">Club social</div><h2>${esc(D.name)}</h2>
      <div class="soc-hero" style="margin-top:8px"><div class="big">${esc(when(e))}${s.time?" · "+esc(s.time):""}</div><p style="margin:6px 0 0">${esc(D.blurb)}</p></div>
      <div class="row" style="margin-top:12px">${isPast(e)?`<span class="small muted">This one has passed. See the next one on the calendar.</span>`:`<a class="btn gold" href="${href(e.id,"rsvp")}">${D.kind==="order"?"Place an order":D.kind==="golf"?"Sign up":"RSVP now"}</a>`}<a class="btn ghost" href="#calendar">Club calendar</a></div>
      <p class="small muted" style="margin-top:10px">${e.s==="c"?"Date confirmed.":"The date is "+(e.s==="p"?"projected from the holiday or past years":"not published yet")+" and is to confirm with the club."} Source: ${esc(e.src||"")}.</p></section>
    <section class="card"><h3>Details</h3><table class="small"><tbody>
      <tr><th>Date</th><td>${esc(when(e))}</td></tr>
      ${D.details.map(([a,b])=>`<tr><th>${a}</th><td>${b}</td></tr>`).join("")}
      <tr><th>${D.kind==="order"?"Order by":D.kind==="golf"?"Sign up by":"RSVP by"}</th><td>${s.deadline?esc(s.deadline):TBD}</td></tr>
      <tr><th>Payment</th><td>${[s.pay.acct&&"member account",s.pay.card&&"card",s.pay.club&&"pay at the club"].filter(Boolean).join(", ")}</td></tr>
      <tr><th>Organizer</th><td>${esc(e.org||"Club")}</td></tr></tbody></table>
      <div style="margin-top:12px"><div class="small"><b>${tot(s)}</b> of about ${s.cap} ${D.kind==="order"?"orders and meals":"spots"} spoken for${s.sampleOn?" (sample RSVPs shown)":""}</div><div class="soc-meter" role="img" aria-label="${Math.min(100,Math.round(tot(s)/s.cap*100))}% full"><i style="width:${Math.min(100,Math.round(tot(s)/s.cap*100))}%"></i></div></div></section></div>`;

  P.rsvp=(e,D,s)=>{ const k=D.kind;
    return `<section class="card"><div class="eyebrow">${esc(D.name)} ${e.y}</div><h2>${k==="order"?"Order your Thanksgiving meal":k==="golf"?"Sign up to play":"RSVP"}</h2>
    <p class="small muted">Preview form. Your ${k==="order"?"order":"reply"} stays on this screen and is not sent anywhere.${k==="golf"?" GHIN is just a handicap number, not a login.":""}</p>
    <form id="socF" style="margin-top:12px;display:grid;gap:12px">
      <div class="f"><div><label for="socN">Member name</label><input id="socN" type="text" required autocomplete="name"></div>
      <div><label for="socP">Mobile</label><input id="socP" type="tel" autocomplete="tel"></div>
      <div><label for="socE">Email</label><input id="socE" type="email" autocomplete="email"></div></div>
      ${k==="order"?`<fieldset><legend>Your order</legend><div class="f">${D.menu.map(([id,l])=>`<div><label for="socI-${id}">${esc(l)}</label><input id="socI-${id}" type="number" min="0" max="20" value="0" inputmode="numeric"></div>`).join("")}</div><p class="small muted">Menu and prices ${TBD}.</p></fieldset>`
       :k==="golf"?`<fieldset><legend>Players</legend><div class="f"><div><label for="socA">How many players (you plus guests)</label><input id="socA" type="number" min="1" max="4" value="1" inputmode="numeric"></div>
         <div><label for="socH">Your GHIN number (optional)</label><input id="socH" type="text" inputmode="numeric"></div><div><label for="socX">Handicap index</label><input id="socX" type="number" step="0.1" inputmode="decimal"></div></div>
         <label for="socW" style="margin-top:8px">Want to play with</label><input id="socW" type="text" placeholder="Names, or leave blank and the shop will place you"></fieldset>`
       :`<fieldset><legend>Your party</legend><div class="f"><div><label for="socA">Adults</label><input id="socA" type="number" min="1" max="20" value="2" inputmode="numeric"></div>
         ${D.kids?`<div><label for="socK">Children</label><input id="socK" type="number" min="0" max="20" value="0" inputmode="numeric"></div>`:""}</div></fieldset>`}
      <div class="f"><div><label for="socS">${k==="order"?"Pickup time":k==="golf"?"Wave":"Seating"}</label><select id="socS">${D.seatings.map(x=>`<option>${esc(x)}</option>`).join("")}</select></div>
        <div><label for="socPay">Payment</label><select id="socPay">${PAY.filter((p,i)=>[s.pay.acct,s.pay.card,s.pay.club][i]).map(p=>`<option>${esc(p)}</option>`).join("")}</select></div></div>
      <div><label for="socNote">${k==="golf"?"Anything the golf shop should know":"Allergies, dietary needs or seating requests"}</label><textarea id="socNote" style="min-height:70px"></textarea></div>
      <div><button class="btn gold" type="submit">${k==="order"?"Place order":k==="golf"?"Sign up":"Send RSVP"}</button></div>
    </form><div id="socOut" role="status" aria-live="polite"></div></section>`; };

  P["a-rsvps"]=(e,D,s)=>{ const k=D.kind, ad=s.rows.reduce((a,r)=>a+(r.ad||0),0), kd=s.rows.reduce((a,r)=>a+(r.kd||0),0), paid=s.rows.filter(r=>r.paid).length, ci=s.rows.filter(r=>r.ci).length;
    const bySlot=D.seatings.map(sl=>[sl,s.rows.filter(r=>r.slot===sl).reduce((a,r)=>a+heads(r),0)]);
    const items=D.menu?D.menu.map(([id,l])=>[l,s.rows.reduce((a,r)=>a+((r.items&&r.items[id])||0),0)]):[];
    return `<section class="card"><div class="eyebrow">Admin · ${esc(D.name)} ${e.y}</div><h2>${label(D,"a-rsvps")}</h2>
    <div class="soc-kpis"><div><b>${s.rows.length}</b><span>${k==="order"?"orders":k==="golf"?"sign-ups":"RSVPs"}</span></div>
      <div><b>${tot(s)}</b><span>${k==="order"?"meals and items":k==="golf"?"players":"guests"} of ~${s.cap}</span></div>
      ${D.kids?`<div><b>${ad} / ${kd}</b><span>adults / children</span></div>`:""}
      <div><b>${paid}</b><span>paid or on account</span></div><div><b>${ci}</b><span>${k==="order"?"picked up":"checked in"}</span></div></div>
    <h3>${k==="order"?"Kitchen sheet":k==="golf"?"Players per wave":"Head count by seating"}</h3>
    <div class="tw"><table class="small"><tbody>${(k==="order"?items:bySlot).map(([a,b])=>`<tr><th>${esc(a)}</th><td>${b}</td></tr>`).join("")}${k==="order"?bySlot.map(([a,b])=>`<tr><th>Pickup ${esc(a)}</th><td>${b} orders</td></tr>`).join(""):""}</tbody></table></div>
    <div class="row" style="justify-content:space-between;margin-top:12px"><h3 style="margin:0">List</h3><div class="row"><button class="btn sm ghost" type="button" id="socSmp">${s.sampleOn?"Hide sample rows":"Show sample rows"}</button><button class="btn sm ghost" type="button" id="socCsv">Copy list</button></div></div>
    <div class="tw"><table class="small"><thead><tr><th>Name</th><th>${k==="order"?"Order":k==="golf"?"Players · index":"Party"}</th><th>${k==="order"?"Pickup":k==="golf"?"Wave":"Seating"}</th><th>Payment</th><th>Paid</th><th>${k==="order"?"Picked up":"Here"}</th><th>Notes</th></tr></thead><tbody>
    ${s.rows.map((r,i)=>`<tr><td>${esc(r.n)}${r.sample?' <span class="chip no">sample</span>':""}</td>
      <td>${k==="order"?esc(Object.entries(r.items||{}).filter(([,v])=>v).map(([id,v])=>v+" × "+((D.menu.find(m=>m[0]===id)||[])[1]||id)).join(", ")):k==="golf"?`${r.ad}${r.hcp!=null?" · "+r.hcp:""}`:`${r.ad} adult${r.ad===1?"":"s"}${r.kd?", "+r.kd+" child"+(r.kd===1?"":"ren"):""}`}</td>
      <td>${esc(r.slot)}</td><td>${esc(r.pay)}</td>
      <td><input type="checkbox" data-socpaid="${i}" ${r.paid?"checked":""} aria-label="Paid: ${esc(r.n)}"></td>
      <td><input type="checkbox" data-socci="${i}" ${r.ci?"checked":""} aria-label="Checked in: ${esc(r.n)}"></td><td>${esc(r.note||"")}</td></tr>`).join("")||`<tr><td colspan="7" class="muted">No ${k==="order"?"orders":"replies"} yet.</td></tr>`}
    </tbody></table></div><textarea id="socCsvT" hidden></textarea></section>${msg(e,D,"a-rsvps")}`; };

  P["a-setup"]=(e,D,s)=>`<section class="card"><div class="eyebrow">Admin · ${esc(D.name)} ${e.y}</div><h2>Setup</h2>
    <p class="small muted">Changes stay on this screen. Date on the calendar: ${esc(when(e))} (${e.s==="c"?"confirmed":"to confirm"}).</p>
    <div class="f" style="margin-top:10px"><div><label for="ssT">Time</label><input id="ssT" type="text" value="${esc(s.time)}" placeholder="e.g. 11:00 AM to 2:00 PM"></div>
      <div><label for="ssD">${D.kind==="order"?"Order by":"RSVP by"}</label><input id="ssD" type="text" value="${esc(s.deadline)}" placeholder="e.g. Friday before"></div>
      <div><label for="ssA">${D.kind==="order"?"Base meal price":D.kind==="golf"?"Entry per player":"Price per adult"} ($)</label><input id="ssA" type="number" min="0" value="${s.priceA||""}" placeholder="to confirm"></div>
      ${D.kids?`<div><label for="ssK">Price per child ($)</label><input id="ssK" type="number" min="0" value="${s.priceK||""}" placeholder="to confirm"></div>`:""}
      <div><label for="ssC">Capacity</label><input id="ssC" type="number" min="1" value="${s.cap}"></div></div>
    <fieldset style="margin-top:12px"><legend>Payment options</legend>
      <label><input type="checkbox" id="spA" ${s.pay.acct?"checked":""}> Member account</label><br>
      <label><input type="checkbox" id="spC" ${s.pay.card?"checked":""}> Card</label><br>
      <label><input type="checkbox" id="spP" ${s.pay.club?"checked":""}> Pay at the club</label></fieldset>
    <div style="margin-top:12px"><button class="btn" type="button" id="ssSave">Save setup</button></div>
    <h3 style="margin-top:16px">To confirm with Byron</h3><ul class="small">${D.q.map(x=>`<li>${x}</li>`).join("")}</ul></section>${msg(e,D,"a-setup")}`;

  P["a-msg"]=(e,D,s)=>msg(e,D,"a-msg");

  function msg(e,D,page){ const nm=D.name+" "+e.y, w=when(e), k=D.kind, by="[RSVP DATE]";
    const M={
      "a-setup":["All members",`Le Triomphe: ${nm} is ${w}. ${k==="order"?"Order your meal":"RSVP"} on the club event page by ${by}.`,`Save the date: ${nm}`,`Hello,\n\n${D.blurb}\n\nWhen: ${w}, [TIME]\n${k==="order"?"Order by":"RSVP by"}: ${by}\nPayment: member account, card, or pay at the club.\n\n${k==="order"?"Place your order":"RSVP"} on the club event page.\n\nLe Triomphe Golf & Country Club`],
      "a-rsvps":[k==="order"?"Members with an order":"Members who replied",k==="order"?`Le Triomphe: your Thanksgiving order is ready for pickup [DAY] at [TIME]. See you at the clubhouse!`:`Le Triomphe: reminder, ${nm} is ${w} at [TIME]. We have you down for [NUMBER]. Reply here if anything changes.`,k==="order"?"Your Thanksgiving order":`See you at ${nm}`,k==="order"?`Hello [NAME],\n\nThank you for your Thanksgiving order: [ORDER].\n\nPickup: [DAY], [TIME] at the clubhouse.\nPayment: [PAYMENT].\n\nHappy Thanksgiving,\nLe Triomphe Golf & Country Club`:`Hello [NAME],\n\nWe have you down for ${nm} on ${w}: [NUMBER] guests, [SEATING].\n\nPayment: [PAYMENT]. If your plans change, reply to this email or tap Ask on the event page.\n\nSee you there,\nLe Triomphe Golf & Country Club`],
      "a-msg":["Everyone who replied",`${nm} update: [MESSAGE]`,`${nm} update`,`Hello,\n\n[MESSAGE]\n\nLe Triomphe Golf & Country Club`]
    }[page];
    return `<section class="card msg" aria-labelledby="sm-${page}"><div class="eyebrow">Group text and email</div><h3 id="sm-${page}">Auto-drafted message</h3>
      <p class="small muted">To: ${esc(M[0])}. Edit the brackets, then copy. Nothing is sent from this preview.</p>
      <div class="grid2"><div><label for="ssms-${page}">Text message</label><textarea id="ssms-${page}" style="min-height:96px">${esc(M[1])}</textarea><button class="btn sm" type="button" data-copy="ssms-${page}">Copy text</button></div>
      <div><label for="sem-${page}">Email</label><input id="sems-${page}" type="text" value="${esc(M[2])}" aria-label="Email subject" style="margin-bottom:6px"><textarea id="sem-${page}">${esc(M[3])}</textarea><button class="btn sm" type="button" data-copy="sem-${page}" data-subj="sems-${page}">Copy email</button></div></div></section>`; }

  function wire(e,D,sub){ const s=store(e.id), g=x=>document.querySelector(x);
    if(sub==="rsvp"&&g("#socF")) g("#socF").onsubmit=ev0=>{ ev0.preventDefault(); const n=g("#socN").value.trim()||"Member";
      const r={id:"n"+Date.now(),n,ad:+(g("#socA")?g("#socA").value:0)||0,kd:g("#socK")?(+g("#socK").value||0):0,slot:g("#socS").value,pay:g("#socPay").value,paid:g("#socPay").value!=="Pay at the club",note:g("#socNote").value.trim(),ci:false};
      if(D.kind==="order"){ r.items={}; D.menu.forEach(([id])=>r.items[id]=+g("#socI-"+id).value||0); r.ad=Object.values(r.items).reduce((a,b)=>a+b,0); if(!r.ad){ g("#socOut").innerHTML='<div class="soc-out">Add at least one item to the order.</div>'; return; } }
      if(D.kind==="golf"){ r.hcp=parseFloat(g("#socX").value); if(isNaN(r.hcp)) r.hcp=null; if(g("#socW").value.trim()) r.note=("Play with: "+g("#socW").value.trim()+" "+r.note).trim(); }
      s.rows.push(r);
      g("#socOut").innerHTML=`<div class="soc-out"><b>Preview only.</b> ${esc(n)}: ${D.kind==="order"?r.ad+" item(s), pickup "+esc(r.slot):D.kind==="golf"?r.ad+" player(s), "+esc(r.slot)+" wave":r.ad+" adult(s)"+(r.kd?", "+r.kd+" child(ren)":"")+", "+esc(r.slot)}. Payment: ${esc(r.pay)}. Added to this screen's list; nothing was sent.</div>`;
      g("#socF").reset(); };
    if(sub==="a-rsvps"&&isAdmin()){
      document.querySelectorAll("[data-socpaid]").forEach(i=>i.onchange=()=>{ s.rows[+i.dataset.socpaid].paid=i.checked; render(); });
      document.querySelectorAll("[data-socci]").forEach(i=>i.onchange=()=>{ s.rows[+i.dataset.socci].ci=i.checked; render(); });
      g("#socSmp").onclick=()=>{ if(s.sampleOn){ s.rows=s.rows.filter(r=>!r.sample); s.sampleOn=false; } else { delete ST[e.id]; const f=store(e.id); f.rows=f.rows.concat(s.rows.filter(r=>!r.sample)); } render(); };
      g("#socCsv").onclick=()=>{ const t=["Name,Party,Slot,Payment,Paid,Notes"].concat(s.rows.map(r=>[r.n,heads(r),r.slot,r.pay,r.paid?"yes":"no",r.note||""].map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(","))).join("\n");
        if(typeof copy==="function") copy(t); }; }
    if(sub==="a-setup"&&isAdmin()) g("#ssSave").onclick=()=>{ s.time=g("#ssT").value.trim(); s.deadline=g("#ssD").value.trim(); s.priceA=+g("#ssA").value||0; if(g("#ssK")) s.priceK=+g("#ssK").value||0;
      s.cap=Math.max(1,+g("#ssC").value||s.cap); s.pay={acct:g("#spA").checked,card:g("#spC").checked,club:g("#spP").checked};
      if(!s.pay.acct&&!s.pay.card&&!s.pay.club) s.pay.club=true; toast("Setup saved on this screen."); render(); };
  }

  /* ---------- featured cards: the next two socials ---------- */
  if(typeof FEATURED!=="undefined"){
    [["thx-2026","Thu Nov 26, 2026 · pickup times to confirm","Order a Thanksgiving meal from the club kitchen and pick it up ready to serve."],
     ["nye-2026","Thu Dec 31, 2026","Dinner, music and a midnight toast at the clubhouse. RSVP online."]].forEach(([id,w,d],i)=>{ if(!FEATURED.some(f=>f.id===id)) FEATURED.splice(1+i,0,{id,when:w,desc:d}); });
  }

  /* ---------- admin: all-events dashboard ---------- */
  const DASH={f:"all"};
  const STAGE=e=>{ if(["junior","pro"].includes(e.k)) return ["Calendar listing","no","Runs on its own system (by design)"];
    if(e.built) return ["Built","ok",""]; return ["Listing only","wait",""]; };
  const FILT=[["all","All"],["golf","Club golf"],["charity","Charity"],["social","Socials"],["listing","Listings"],["tbd","Date to confirm"]];
  const inF=e=>{ const f=DASH.f; if(f==="all") return true; if(f==="golf") return ["sig","mm","mg","cc","ladies","member"].includes(e.k); if(f==="charity") return e.k==="charity"; if(f==="social") return e.k==="social";
    if(f==="listing") return ["junior","pro"].includes(e.k); if(f==="tbd") return e.s!=="c"; return true; };
  V["admin-dashboard"]=()=>{ if(!isAdmin()) return `<section class="card"><h2>Admins only</h2><p>This page opens for event admins visiting from their Birdie Board Solutions login. Nothing else to sign in to.</p></section>`;
    const all=EVENTS.slice().sort((a,b)=>a.y-b.y||(a.m||13)-(b.m||13)||(a.d||40)-(b.d||40));
    const up=all.filter(e=>e.m&&e.d&&new Date(e.y,e.m-1,e.d)>=TODAY).slice(0,4);
    const n=f=>all.filter(f).length;
    const linkFor=e=>e.id.startsWith("cfb")?"#cfb":"#event-"+e.id;
    return `<section class="card"><div class="eyebrow">Admin · All events</div><h2>Every club event, 2026 and 2027</h2>
      <p class="small muted">Build status and dates for every event on the club calendar. Tap an event to open its page; built events have an Admin desk inside.</p>
      <div class="soc-kpis"><div><b>${all.length}</b><span>events on the calendar</span></div><div><b>${n(e=>e.built||e.id.startsWith("cfb"))}</b><span>built with sign-up pages</span></div>
        <div><b>${n(e=>["junior","pro"].includes(e.k))}</b><span>calendar listings (AJGA, LHSAA, Open)</span></div><div><b>${n(e=>e.s==="c")}</b><span>dates confirmed</span></div><div><b>${n(e=>e.s!=="c")}</b><span>dates to confirm</span></div></div>
      <h3>Coming up next</h3><div class="ecards">${up.map(e=>{const T=ETYPES[e.k]; return `<a class="ecard" style="--c:${T.c}" href="${linkFor(e)}"><div class="etop"><span class="ico" aria-hidden="true">${T.i}</span><div><h3>${esc(e.t)}</h3><div class="when">${esc(when(e))}</div></div></div><div class="foot"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="go">Open ›</span></div></a>`;}).join("")}</div>
      <div class="dash-f" role="group" aria-label="Filter events">${FILT.map(([k,l])=>`<button type="button" data-dash="${k}" aria-pressed="${DASH.f===k}">${l}</button>`).join("")}</div>
      <div class="tw"><table class="small dash"><thead><tr><th>Date</th><th>Event</th><th>Type</th><th>Date status</th><th>Build</th></tr></thead><tbody>
      ${all.filter(inF).map(e=>{ const T=ETYPES[e.k], st=e.id.startsWith("cfb")?["Built (flagship)","ok",""]:STAGE(e);
        return `<tr><td>${esc(e.m?(MON[e.m-1].slice(0,3)+(e.d?" "+e.d+(e.d2?"-"+e.d2:""):"")+" "+e.y):e.y+" · TBD")}</td><td><a href="${linkFor(e)}">${esc(e.t)}</a>${isPast(e)?' <span class="chip no">held</span>':""}</td>
          <td><span class="badge" style="--c:${T.c}">${T.l}</span></td><td><span class="chip ${e.s==="c"?"ok":"wait"}">${e.s==="c"?"Confirmed":e.s==="p"?"Projected":"TBD"}</span></td>
          <td><span class="chip ${st[1]}">${st[0]}</span>${st[2]?`<div class="muted">${st[2]}</div>`:""}</td></tr>`;}).join("")}
      </tbody></table></div></section>
      <section class="card msg"><div class="eyebrow">Group text and email</div><h3>Auto-drafted message</h3><p class="small muted">To: all members. Edit the brackets, then copy. Nothing is sent from this preview.</p>
      <div class="grid2"><div><label for="dsms">Text message</label><textarea id="dsms" style="min-height:96px">Le Triomphe: coming up at the club: [EVENT 1] on [DATE], [EVENT 2] on [DATE]. Sign up or RSVP on the club event page.</textarea><button class="btn sm" type="button" data-copy="dsms">Copy text</button></div>
      <div><label for="dem">Email</label><input id="dems" type="text" value="Coming up at Le Triomphe" aria-label="Email subject" style="margin-bottom:6px"><textarea id="dem">Hello,\n\nHere is what's coming up at the club:\n\n${up.map(e=>"- "+e.t+": "+when(e)).join("\n")}\n\nSign up, RSVP and see results on the club event page.\n\nLe Triomphe Golf &amp; Country Club</textarea><button class="btn sm" type="button" data-copy="dem" data-subj="dems">Copy email</button></div></div></section>`; };
  document.addEventListener("click",ev0=>{ const b=ev0.target.closest&&ev0.target.closest("[data-dash]"); if(!b) return; DASH.f=b.dataset.dash; render(); });
  if(typeof ADMIN_TABS!=="undefined"&&!ADMIN_TABS.some(t=>t[0]==="admin-dashboard")) ADMIN_TABS.splice(0,0,["admin-dashboard","All events"]);

  /* ---------- Event Home: socials for everyone, dashboard for admins ---------- */
  const prevHome=V["my-home"];
  if(prevHome) V["my-home"]=()=>{ const h=prevHome(); if(!state.who) return h;
    const next=IDS.map(ev).filter(e=>e&&e.m&&e.d&&!isPast(e)).sort((a,b)=>new Date(a.y,a.m-1,a.d)-new Date(b.y,b.m-1,b.d)).slice(0,3);
    const cards=next.map(e=>{const D=DEF[e.id.split("-")[0]],T=ETYPES[e.k]; return `<a class="ecard" style="--c:${T.c}" href="#event-${e.id}"><div class="etop"><span class="ico" aria-hidden="true">${D.icon}</span><div><h3>${esc(D.name)}</h3><div class="when">${esc(when(e))}</div></div></div><p>${esc(D.blurb)}</p><div class="foot"><span class="badge" style="--c:${T.c}">${T.l}</span><span class="go">${D.kind==="order"?"Order":"RSVP"} ›</span></div></a>`;}).join("");
    const dash=isAdmin()?`<a class="ecard" style="--c:#002B1D" href="#admin-dashboard"><div class="etop"><span class="ico" aria-hidden="true">📋</span><div><h3>All events dashboard</h3><div class="when">Every event, date status and build status</div></div></div><div class="foot"><span class="go">Open ›</span></div></a>`:"";
    return h+`<section class="mh-sec"><h3>Club socials</h3><div class="ecards">${dash}${cards}</div></section>`; };

  /* ---------- Questions for Byron ---------- */
  const prevQ=V["admin-questions"];
  if(prevQ) V["admin-questions"]=()=>{ const h=prevQ(); if(!isAdmin()) return h;
    const add=`<section class="card"><div class="eyebrow">Club socials</div><h3>More questions (added Nov 14, run 6)</h3><ol class="qlist">${Object.values(DEF).map(D=>`<li>${D.q[0]}</li>`).join("")}
      <li><b>Socials in general</b>: does the club take RSVPs today by phone, email or the member site, and who in dining should see the RSVP lists?</li>
      <li><b>Member account</b>: can every social be charged to the member account, and do guests of members pay the same price?</li></ol></section>`;
    return h.replace('<section class="card msg"',add+'<section class="card msg"'); };

  render();
})();
