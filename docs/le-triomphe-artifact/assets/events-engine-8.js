/* Le Triomphe event engine, part 8 (final review run, Nov 14 2026 evening).
   1) Header: shows "Event Center" on club-wide pages and "Cajun Four Ball" only on the flagship's own pages.
   2) Walkthrough presenter bar (admins): "Start the tour" opens stop 1 and shows a slim bar with
      stop N of 10, Prev / Next and Exit on every page, so Kevin can present without going back each time.
   Uses index.html globals (V, state, render). Preview only. */
(function(){
  if(typeof V==="undefined") return;
  const isAdmin=()=>state.role==="admin";
  const STOPS=[["Start where a member starts","#home"],["The Event Home","#my-home"],["The club calendar","#calendar"],["The flagship: Cajun Four Ball","#cfb"],["Member events","#event-mg-2027"],["Charity outings","#event-mmmi-2027"],["Club socials","#event-thx-2026"],["The admin desk","#admin-dashboard"],["The club page","#club"],["Open questions","#admin-questions"]];
  const CFB=["cfb","format","register","flights","leaderboard","scorecard","results","gallery","sponsors"];
  let step=null; try{ const s=sessionStorage.getItem("ltTour"); if(s!==null&&s!=="") step=+s; }catch(e){}
  const save=()=>{ try{ step===null?sessionStorage.removeItem("ltTour"):sessionStorage.setItem("ltTour",String(step)); }catch(e){} };

  const css=document.createElement("style");
  css.textContent=`#tourBar{position:sticky;top:0;z-index:55;display:flex;align-items:center;gap:6px;padding:6px 10px;background:#FCF8E3;border-bottom:2px solid #A9A277;font:600 14px Jost,system-ui,sans-serif;color:#002B1D}
  #tourBar[hidden]{display:none}
  #tourBar .tt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #tourBar .tt b{color:#5a5520}
  #tourBar button{min-height:40px;min-width:44px;border:2px solid #002B1D;border-radius:8px;background:#002B1D;color:#FCF8E3;font-weight:800;cursor:pointer;padding:0 10px}
  #tourBar button.x{background:#fff;color:#002B1D}
  #tourBar button:disabled{opacity:.35;cursor:default}
  #tourBar button:focus-visible{outline:3px solid #87BA45;outline-offset:1px}
  @media print{#tourBar{display:none}}`;
  document.head.appendChild(css);

  const bar=document.createElement("div"); bar.id="tourBar"; bar.hidden=true; bar.setAttribute("role","navigation"); bar.setAttribute("aria-label","Walkthrough");
  bar.innerHTML=`<button type="button" data-tour="prev" aria-label="Previous stop">‹</button><div class="tt" aria-live="polite"></div><button type="button" data-tour="next" aria-label="Next stop">›</button><button type="button" class="x" data-tour="exit">Exit</button>`;
  const anchor=document.getElementById("myBar"); if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(bar,anchor.nextSibling); else document.body.prepend(bar);

  function go(i){ step=Math.max(0,Math.min(STOPS.length-1,i)); save(); if(location.hash===STOPS[step][1]) update(); else location.hash=STOPS[step][1]; window.scrollTo(0,0); }
  function update(){
    const h=(location.hash||"#home").slice(1);
    const t2=document.querySelector("header.top .brand .t2");
    if(t2){ const want=CFB.includes(h)||h.startsWith("event-cfb")?"cfb":"ec"; if(t2.dataset.mode!==want){ t2.dataset.mode=want; t2.innerHTML=want==="cfb"?'Cajun F<span style="color:var(--gold)">⚜</span>ur Ball':"Event Center"; } }
    const show=step!==null&&isAdmin()&&h!=="admin-tour";
    bar.hidden=!show; if(!show) return;
    bar.querySelector(".tt").innerHTML=`<b>Stop ${step+1} of ${STOPS.length}</b> · ${STOPS[step][0]}`;
    bar.querySelector('[data-tour="prev"]').disabled=step===0;
    const nx=bar.querySelector('[data-tour="next"]'); nx.textContent=step===STOPS.length-1?"Done":"›"; nx.setAttribute("aria-label",step===STOPS.length-1?"Finish the tour":"Next stop");
  }
  bar.addEventListener("click",e=>{ const b=e.target.closest("[data-tour]"); if(!b) return; const a=b.dataset.tour;
    if(a==="prev") go(step-1);
    else if(a==="next"){ if(step===STOPS.length-1){ step=null; save(); location.hash="#admin-tour"; } else go(step+1); }
    else { step=null; save(); update(); } });

  /* Walkthrough page: a "Start the tour" button, and each "Open this stop" joins the presenter bar at that stop */
  const prevTour=V["admin-tour"];
  if(prevTour) V["admin-tour"]=()=>{ const h=prevTour(); if(!isAdmin()) return h;
    return h.replace('<p class="small muted">A ten-stop tour','<p><button class="btn" type="button" data-tourstart>▶ Start the tour</button> <span class="small muted">A bar with Prev / Next stays at the top while you present.</span></p><p class="small muted">A ten-stop tour'); };
  document.addEventListener("click",e=>{
    if(e.target.closest&&e.target.closest("[data-tourstart]")){ e.preventDefault(); go(0); return; }
    const a=e.target.closest&&e.target.closest(".tour-step a"); if(!a) return;
    const i=STOPS.findIndex(s=>s[1]===a.getAttribute("href")); if(i>=0){ step=i; save(); }
  });

  window.addEventListener("hashchange",()=>setTimeout(update,0));
  const view=document.getElementById("view"); if(view) new MutationObserver(()=>update()).observe(view,{childList:true});
  render(); update();
})();
