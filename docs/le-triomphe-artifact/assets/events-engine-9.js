/* Le Triomphe event engine, part 9 (Nov 19 2026). Kevin's Nov 18 order: every person gets an
   "Add a golf event" button at the top of their Event Home.
   - Big button, 52px tall, full width, at the top of #my-home for every viewer.
   - Opens a setup sheet with the event-type dropdown in Kevin's order.
   - Event admins (Kevin, Byron): the event is added to the calendar on this screen and they are its admin
     (Kevin stays super-admin on every event). It shows on their Event Home under "Events you added".
   - Anyone else: saving sends an "Add-event request" to Kevin through the Ask Kevin inbox
     ("Kevin will turn this on for you"). Nothing else is written.
   Uses index.html globals (V, state, EVENTS, ETYPES, render, esc, toast). Preview only. */
(function(){
  if(typeof V==="undefined"||typeof EVENTS==="undefined") return;
  const TYPES=[
    ["indiv","Individual & Groups (<24)","member"],
    ["charity","Charity Events & Scrambles","charity"],
    ["trip","Golf Trip","outside"],
    ["mga","MGA/LGA","outside"],
    ["club","Club/League","member"],
    ["fga","Fun Golf Association (FGA)","member"]
  ];
  const mine=[];
  const isAdmin=()=>state.role==="admin";
  const q=s=>document.querySelector(s);

  const css=document.createElement("style");
  css.textContent=`#aeBig{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;margin:0 0 14px;border:2px solid #002B1D;border-radius:12px;background:#87BA45;color:#002B1D;font:800 18px Jost,system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,43,29,.15)}
  #aeBig:hover{filter:brightness(1.05)}#aeBig:focus-visible{outline:3px solid #A9A277;outline-offset:2px}
  #aeSheet{position:fixed;inset:0;z-index:72;background:rgba(0,20,14,.55);display:flex;align-items:flex-end;justify-content:center}
  #aeSheet[hidden]{display:none}
  #aeSheet .in{background:#FCF8E3;color:#16251f;width:min(560px,100%);max-height:90vh;overflow:auto;border-radius:18px 18px 0 0;border-top:4px solid #87BA45;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px))}
  @media(min-width:640px){#aeSheet{align-items:center}#aeSheet .in{border-radius:18px}}
  #aeSheet h2{margin:0 0 4px;color:#002B1D}
  #aeSheet label{display:block;font-weight:700;margin:10px 0 4px;color:#16251f;font-size:.9rem}
  #aeSheet input,#aeSheet select{width:100%;box-sizing:border-box;padding:10px;border:1px solid #c9c4a6;border-radius:8px;font:16px system-ui,sans-serif;background:#fff}
  #aeSheet .r{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
  #aeSheet .r button{flex:1;min-height:46px;border-radius:10px;font-weight:800;font-size:16px;cursor:pointer;border:2px solid #002B1D}
  #aeSave{background:#002B1D;color:#FCF8E3}#aeCancel{background:#fff;color:#002B1D}
  #aeOut{margin:10px 0 0;font-weight:700}
  .ae-mine{margin:0 0 14px}.ae-mine h3{margin:0 0 8px}`;
  document.head.appendChild(css);

  const sheet=document.createElement("div");
  sheet.id="aeSheet"; sheet.hidden=true; sheet.setAttribute("role","dialog"); sheet.setAttribute("aria-modal","true"); sheet.setAttribute("aria-labelledby","aeH");
  sheet.innerHTML=`<div class="in"><h2 id="aeH">Add a golf event</h2>
   <p class="small muted" style="margin:0" id="aeLead"></p>
   <label for="aeType">Event type</label><select id="aeType">${TYPES.map(t=>`<option value="${t[0]}">${esc(t[1])}</option>`).join("")}</select>
   <label for="aeName">Event name</label><input id="aeName" type="text" placeholder="e.g. Thursday Men's Game">
   <label for="aeDate">Date</label><input id="aeDate" type="date">
   <label for="aeWhere">Course</label><input id="aeWhere" type="text" value="Le Triomphe Golf & Country Club">
   <label for="aeSize">Expected players</label><input id="aeSize" type="number" min="2" inputmode="numeric" placeholder="optional">
   <div class="r"><button id="aeSave" type="button">Save event</button><button id="aeCancel" type="button">Close</button></div>
   <p id="aeOut" role="status" aria-live="polite"></p></div>`;
  document.body.appendChild(sheet);
  let opener=null;
  function open(btn){ opener=btn||null;
    q("#aeLead").textContent=isAdmin()?"You will be this event's admin. Kevin stays super-admin on every event.":"Fill it in and save. Kevin will turn this on for you.";
    q("#aeOut").textContent=""; sheet.hidden=false; setTimeout(()=>q("#aeType").focus(),30); }
  function close(){ sheet.hidden=true; if(opener&&document.body.contains(opener)) opener.focus(); else { const b=q("#aeBig"); if(b) b.focus(); } }
  q("#aeCancel").onclick=close;
  sheet.addEventListener("click",e=>{ if(e.target===sheet) close(); });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!sheet.hidden) close(); });
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#aeBig"); if(b){ e.preventDefault(); open(b); } });

  q("#aeSave").onclick=async()=>{
    const type=TYPES.find(t=>t[0]===q("#aeType").value)||TYPES[0];
    const name=q("#aeName").value.trim();
    if(!name){ q("#aeOut").textContent="Give the event a name first."; q("#aeName").focus(); return; }
    const dm=/^(\d{4})-(\d{2})-(\d{2})$/.exec(q("#aeDate").value||"");
    const where=q("#aeWhere").value.trim(), size=q("#aeSize").value.trim();
    if(isAdmin()){
      const ev={id:"add-"+Date.now().toString(36),t:name,y:dm?+dm[1]:2027,m:dm?+dm[2]:undefined,d:dm?+dm[3]:undefined,
        k:ETYPES[type[2]]?type[2]:"member",s:dm?"c":"t",org:`${type[1]} · created by ${state.who} (event admin)`,src:`Added from ${state.who}'s Event Home${where?" · "+where:""}${size?" · about "+size+" players":""}`,addedType:type[1],admin:state.who};
      EVENTS.push(ev); mine.push(ev);
      if(ev.m){ state.calYear=ev.y; state.calMonth=ev.m; }
      close(); toast(`${name} added. You are its admin.`); location.hash="#my-home"; render();
      return;
    }
    let db=null; try{ if(window.claude&&claude.use) db=await claude.use("db"); }catch(e){}
    const text=`Add-event request: ${name} (${type[1]})${dm?", "+q("#aeDate").value:""}${where?", "+where:""}${size?", about "+size+" players":""}.`;
    if(!db){ q("#aeOut").textContent="Kevin will turn this on for you. Saving isn't available here, so tap Ask Kevin and send him this event."; return; }
    try{ const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      await db.doc("askKevin/"+id).set({q:text,name:state.who||"",page:"my-home",at:Date.now(),answer:"",kind:"add-event"});
      q("#aeOut").textContent="Sent. Kevin will turn this on for you."; }
    catch(e){ q("#aeOut").textContent="Kevin will turn this on for you. Tap Ask Kevin and send him this event."; }
  };

  /* Event Home: big button on top for everyone, plus "Events you added" */
  const prevHome=V["my-home"];
  if(prevHome) V["my-home"]=()=>{
    const h=prevHome();
    const btn=`<button id="aeBig" type="button" aria-haspopup="dialog">➕ Add a golf event</button>`;
    const list=mine.length?`<section class="ae-mine"><h3>Events you added</h3><div class="ecards">${mine.map(e=>{const T=ETYPES[e.k];return `<a class="ecard" style="--c:${T.c}" href="#event-${e.id}"><div class="etop"><span class="ico" aria-hidden="true">${T.i}</span><div><h3>${esc(e.t)}</h3><div class="when">${fmtDate(e)}</div></div></div><p>${esc(e.addedType)}</p><div class="foot"><span class="chip gold">${esc(e.t)} Admin</span><span class="go">Open ›</span></div></a>`;}).join("")}</div></section>`:"";
    return btn+list+h;
  };
  /* Viewers who aren't recognized still get the button and an empty state on #my-home */
  const prevHome2=V["my-home"];
  V["my-home"]=()=>{ const h=prevHome2(); if(state.who) return h;
    return h.replace(/<section class="card"><h2>Your Event Home<\/h2>/,'<section class="card"><h2>Your Event Home</h2><p><b>No events yet. Add your first golf event.</b></p>'); };

  render();
})();
