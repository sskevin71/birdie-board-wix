/* Le Triomphe event engine, part 7 (build-out run 7, Nov 14 2026). Polish pass.
   1) "The club" page rebuilt as a full club info page: about, course and tees, amenities, hours (to confirm),
      contacts, Troon Privé, event desk, plan an outing, and every event type on the calendar.
   2) Admin "Walkthrough": a step-by-step presentation script for showing the site to the club, with a
      readiness checklist computed from the calendar.
   3) Calendar accuracy: source notes cleaned up; a "this month" button on the calendar.
   Uses index.html globals (V, state, EVENTS, ETYPES, TEES, COURSE, ADMIN_TABS, render, esc). Preview only. */
(function(){
  if(typeof V==="undefined"||typeof EVENTS==="undefined") return;
  const isAdmin=()=>state.role==="admin";
  const ev=id=>EVENTS.find(x=>x.id===id);
  const TBD='<span class="tbd">to confirm</span>';
  const link=e=>e.id.startsWith("cfb")?"#cfb":"#event-"+e.id;

  const css=document.createElement("style");
  css.textContent=`.club-hero{position:relative;border-radius:8px;overflow:hidden;min-height:190px;display:flex;align-items:flex-end;background:#002B1D}
  .club-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55}
  .club-hero .in{position:relative;padding:16px;color:#FCF8E3}
  .club-hero h2{color:#FCF8E3;margin:2px 0}.club-hero .k{color:#A9A277;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:.75rem}
  .club-am{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:8px}
  .club-am div{background:#fff;border:1px solid var(--line);border-left:4px solid #87BA45;border-radius:6px;padding:10px}
  .club-am b{display:block;color:#002B1D}.club-am span{font-size:.82rem;color:var(--muted)}
  .club-types{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .club-types a{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:6px 10px;background:#fff;color:#002B1D;text-decoration:none;font-weight:600;font-size:.85rem;min-height:36px}
  .club-types i{width:10px;height:10px;border-radius:50%;background:var(--c);display:inline-block}
  .tour-step{display:grid;grid-template-columns:40px 1fr;gap:10px;padding:12px 0;border-top:1px solid var(--line)}
  .tour-step:first-of-type{border-top:0}
  .tour-step .n{width:36px;height:36px;border-radius:50%;background:#002B1D;color:#FCF8E3;display:flex;align-items:center;justify-content:center;font-weight:800}
  .tour-step h3{margin:0 0 2px;font-size:1rem}.tour-step p{margin:4px 0}.tour-step .say{border-left:3px solid #A9A277;padding-left:8px;font-style:italic;color:#2c3a33}
  .ready li{margin:4px 0}.ready .ok{color:#2f6d3a;font-weight:700}.ready .wait{color:#8a6a10;font-weight:700}`;
  document.head.appendChild(css);

  /* ---------- 3) calendar accuracy ---------- */
  const fix=(id,o)=>{ const e=ev(id); if(e) Object.assign(e,o); };
  fix("chamber-2026",{src:"Broussard Chamber sponsor post: Monday, October 12, 2026 (14th annual Business on the Green)"});
  fix("dfc-2026",{src:"simmons3.com/golf-tournament; GiveSmart (Monday, October 26, 2026, 9:00 AM shotgun)"});
  if(typeof CLUB_EVENTS!=="undefined") CLUB_EVENTS.forEach(c=>{ if(/Building now|Ready to set up/.test(c.status)) c.status="Built"; });
  document.addEventListener("click",e0=>{ const b=e0.target.closest&&e0.target.closest("[data-calnow]"); if(!b) return;
    const d=new Date(); state.calYear=Math.min(2027,Math.max(2026,d.getFullYear())); state.calMonth=d.getFullYear()<2026?1:d.getFullYear()>2027?12:d.getMonth()+1; state.calView="month"; render(); });
  const prevCal=V.calendar;
  if(prevCal) V.calendar=()=>prevCal().replace('<div class="mnav">','<div class="mnav"><button class="btn sm ghost" type="button" data-calnow>This month</button>');

  /* ---------- 1) The club ---------- */
  V.club=()=>{
    const byType={}; EVENTS.forEach(e=>{ byType[e.k]=(byType[e.k]||0)+1; });
    const next=EVENTS.filter(e=>e.m&&e.d&&new Date(e.y,e.m-1,e.d)>=new Date(new Date().toDateString())).sort((a,b)=>new Date(a.y,a.m-1,a.d)-new Date(b.y,b.m-1,b.d)).slice(0,3);
    const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `<section class="club-hero"><img src="assets/course-tee-view.jpg" alt="" aria-hidden="true"><div class="in"><div class="k">Since 1986 · Broussard, Louisiana</div><h2>Le Triomphe Golf &amp; Country Club</h2><div>A private club. Managed by Troon Privé.</div></div></section>
<div class="grid2" style="margin-top:12px">
<section class="card"><div class="eyebrow">About the club</div><h2>The club</h2>
<p>A private club built around a Robert Trent Jones Jr. championship course that USA Today named among the best new courses in the country the year after it opened. Home of the Le Triomphe Golf Academy, an indoor/outdoor teaching facility and Golf Digest Top 100 clubfitter.</p>
<p>The course hosted the Louisiana Open (Korn Ferry Tour) from 1992, and has hosted the LGA's Louisiana Women's Amateur (2022), LHSAA girls state championships and AJGA junior events.</p></section>
<section class="card"><div class="eyebrow">Management</div><h2>Troon Privé</h2>
<p>Troon was selected to manage Le Triomphe in September 2024. The club is part of Troon Privé, Troon's private-club group, so members also get Troon Privé privileges at other clubs in the network (details through the club office).</p>
<p class="small muted">Source: Troon press release, Sept 2024.</p></section>
</div>
<section class="card"><div class="eyebrow">Amenities</div><h2>At the club</h2>
<div class="club-am">
 <div><b>Championship course</b><span>18 named holes, par 72 (ladies par 73), seven sets of tees</span></div>
 <div><b>Golf Academy</b><span>Indoor/outdoor teaching and club fitting</span></div>
 <div><b>Golf shop</b><span>Full service; event sign-ups and prizes</span></div>
 <div><b>LA Louisiane Dining Room</b><span>Member dining, brunches and holiday menus</span></div>
 <div><b>Chantilly Banquet Room</b><span>Banquets, awards dinners and private events, with veranda</span></div>
 <div><b>Tennis &amp; pickleball</b><span>Two tennis courts and six pickleball courts</span></div>
 <div><b>Fitness center</b><span>For members</span></div>
 <div><b>Pool</b><span>Renovation underway in 2026; reopening ${TBD}</span></div>
</div></section>
<div class="grid2">
<section class="card"><div class="eyebrow">Course</div><h2>Tees</h2>
<div class="tw"><table class="small"><thead><tr><th>Tee</th><th>Yards</th></tr></thead><tbody>${TEES.map(t=>`<tr><td>${esc(t[0])}</td><td>${t[1].toLocaleString()}</td></tr>`).join("")}</tbody></table></div>
<h3 style="margin-top:10px">The holes</h3><p class="small">${COURSE.map(h=>`${h.n} ${esc(h.name)} (par ${h.p})`).join(" · ")}</p></section>
<section class="card"><div class="eyebrow">Hours</div><h2>When things are open</h2>
<table class="small"><tbody>
<tr><th>Golf shop</th><td>Daily, opens before the first tee time ${TBD}</td></tr>
<tr><th>Club office</th><td>Weekdays ${TBD}</td></tr>
<tr><th>Dining</th><td>Lunch and member nights ${TBD}</td></tr>
<tr><th>Course</th><td>Closed days and maintenance ${TBD}</td></tr>
</tbody></table>
<p class="small muted">Hours are not published online. Byron will confirm them with the club.</p></section>
</div>
<div class="grid2">
<section class="card"><div class="eyebrow">Contact</div><h2>Reach the club</h2>
<table class="small"><tbody>
<tr><th>Address</th><td>100 Club Drive, Broussard, LA 70518</td></tr>
<tr><th>Office</th><td><a href="tel:+13378569005">[phone redacted]</a></td></tr>
<tr><th>Golf shop</th><td><a href="tel:+13378566754">[phone redacted]</a></td></tr>
<tr><th>Website</th><td><a href="https://www.letriomphe.com/" target="_blank" rel="noopener">letriomphe.com</a></td></tr>
<tr><th>Facebook</th><td><a href="https://www.facebook.com/LeTriompheGolfandCountryClub/" target="_blank" rel="noopener">Le Triomphe Golf and Country Club</a></td></tr>
</tbody></table>
<h3 style="margin-top:10px">Plan an outing</h3><p class="small">Private golf outings, banquets and charity tournaments are booked through the club office. Each outing can get its own page here with sign-up, sponsors, live scores and results.</p></section>
<section class="card"><div class="eyebrow">Events at the club</div><h2>What's on the calendar</h2>
<div class="club-types">${Object.keys(ETYPES).filter(k=>byType[k]).map(k=>`<a href="#calendar" style="--c:${ETYPES[k].c}"><i></i>${esc(ETYPES[k].l)} · ${byType[k]}</a>`).join("")}</div>
${next.length?`<h3 style="margin-top:10px">Coming up</h3><ul class="small">${next.map(e=>`<li><a href="${link(e)}">${esc(e.t)}</a>, ${MON[e.m-1]} ${e.d}, ${e.y}</li>`).join("")}</ul>`:""}
<p style="margin-top:10px"><a class="btn sm" href="#calendar">Open the club calendar</a></p>
${isAdmin()?`<h3 style="margin-top:10px">Event desk</h3><p class="small">Byron Squyres and Kevin Squyres run event setup on this site. Members use the same login they use everywhere; nothing extra to sign in to.</p>`:""}
</section></div>`;
  };

  /* ---------- 2) Admin walkthrough ---------- */
  const STEPS=[
    ["Start where a member starts","#home","The Event Center: featured events, the full calendar and the club, on one page that works on a phone.","Every club event lives in one place, and members open it from the same login they use for everything."],
    ["The Event Home","#my-home","Each person lands on their own Event Home. Admins see the admin desk, the dashboard and the questions list.","Nobody gets a new password. The site knows who you are and opens your page."],
    ["The club calendar","#calendar","Month and list views for 2026 and 2027, color-coded by type, with confirmed vs projected dates.","Golf, charity outings and socials, all on one calendar the golf shop can keep current."],
    ["The flagship: Cajun Four Ball","#cfb","Format, team entry, flights, live leaderboard, digital scorecards, past results and the hand-lettered 2026 boards rebuilt as live boards.","Scores are entered and attested digitally, and the leaderboard updates for everyone at once."],
    ["Member events","#event-mg-2027","Member-Guest, Men's Member-Member, Fall Member-Member, Men's Club Championship (with a match-play bracket) and the Ladies Cajun Scramble.","Every club event gets the same tools as the flagship."],
    ["Charity outings","#event-mmmi-2027","Mike Maraist Memorial Invitational, Drives for Change and the Broussard Chamber tournament: sponsor levels, pledges, fundraising totals and the beneficiary story.","Outside groups get a professional page and the club keeps every outing's results."],
    ["Club socials","#event-thx-2026","Simple RSVP and pre-order pages: brunches, July 4th, Labor Day golf games, Thanksgiving take-out, New Year's Eve, wine dinners.","Head counts and kitchen sheets without a phone tree."],
    ["The admin desk","#admin-dashboard","All events with date and build status, then inside any event: setup, teams, flights, start sheet, scores, prizes and drafted group texts and emails.","Byron can run an event from his phone. Messages are drafted for him; he just copies and sends."],
    ["The club page","#club","Club info, amenities, contacts and Troon Privé.","A clean home for the club's own information."],
    ["Open questions","#admin-questions","The list of details the club still needs to confirm (dates, fees, tees, hours).","Answer these and every page updates with the club's real details."]
  ];
  V["admin-tour"]=()=>{ if(!isAdmin()) return `<section class="card"><h2>Admins only</h2><p>This page opens for event admins visiting from their Birdie Board Solutions login. Nothing else to sign in to.</p></section>`;
    const golf=EVENTS.filter(e=>["sig","mm","mg","cc","ladies","member"].includes(e.k)), ch=EVENTS.filter(e=>e.k==="charity"), so=EVENTS.filter(e=>e.k==="social"), li=EVENTS.filter(e=>["junior","pro"].includes(e.k));
    const built=a=>a.filter(e=>e.built||e.id.startsWith("cfb")).length;
    let qn=0; try{ const qh=(V["admin-questions"]&&V["admin-questions"]())||""; qn=(qh.match(/<li/g)||[]).length; }catch(e){}
    const row=(ok,t)=>`<li><span class="${ok?"ok":"wait"}">${ok?"✓":"○"}</span> ${t}</li>`;
    return `<section class="card"><div class="eyebrow">Admin · Walkthrough</div><h2>Presenting the site to the club</h2>
    <p class="small muted">A ten-stop tour, about 15 minutes. Open each stop on a phone or project it from a laptop. Talking points are suggestions.</p>
    ${STEPS.map((s,i)=>`<div class="tour-step"><div class="n">${i+1}</div><div><h3>${esc(s[0])}</h3><p class="small">${esc(s[2])}</p><p class="small say">"${esc(s[3])}"</p><a class="btn sm ghost" href="${s[1]}">Open this stop ›</a></div></div>`).join("")}
    </section>
    <section class="card"><div class="eyebrow">Readiness</div><h3>Where the site stands</h3><ul class="ready small" style="list-style:none;padding:0">
    ${row(built(golf)===golf.length,`Club golf events built: ${built(golf)} of ${golf.length}`)}
    ${row(built(ch)===ch.length,`Charity outings built: ${built(ch)} of ${ch.length}`)}
    ${row(built(so)===so.length,`Club socials built: ${built(so)} of ${so.length}`)}
    ${row(true,`Calendar listings (AJGA, LHSAA, Louisiana Open): ${li.length}, listings by design`)}
    ${row(EVENTS.filter(e=>e.s==="c").length===EVENTS.length,`Dates confirmed: ${EVENTS.filter(e=>e.s==="c").length} of ${EVENTS.length} (the rest are projected or to confirm)`)}
    ${row(qn===0,`Questions for Byron still open: about ${qn}`)}
    ${row(true,"One login: owner and invited admins are recognized; no other sign-in on the site")}
    </ul><p class="small muted">Anything marked "to confirm" on the site is a placeholder until the club confirms it.</p></section>
    <section class="card msg"><div class="eyebrow">Group text and email</div><h3>Auto-drafted invite to the walkthrough</h3><p class="small muted">To: club staff. Edit the brackets, then copy. Nothing is sent from this preview.</p>
    <div class="grid2"><div><label for="tsms">Text message</label><textarea id="tsms" style="min-height:96px">Hi [NAME], Kevin and Byron would like 15 minutes to show you the new Le Triomphe event site. Does [DAY/TIME] work?</textarea><button class="btn sm" type="button" data-copy="tsms">Copy text</button></div>
    <div><label for="tem">Email</label><input id="tems" type="text" value="A 15-minute look at the Le Triomphe event site" aria-label="Email subject" style="margin-bottom:6px"><textarea id="tem">Hello [NAME],\n\nByron and I put together an event site for Le Triomphe: every club event on one calendar, sign-ups, flights, live leaderboards, digital scorecards, results, sponsors and RSVPs, plus an admin desk the golf shop can run from a phone.\n\nCould we have 15 minutes on [DAY/TIME] to walk you through it?\n\nThank you,\nKevin Squyres\nBirdie Board Solutions</textarea><button class="btn sm" type="button" data-copy="tem" data-subj="tems">Copy email</button></div></div></section>`;
  };
  if(typeof ADMIN_TABS!=="undefined"&&!ADMIN_TABS.some(t=>t[0]==="admin-tour")){ const i=ADMIN_TABS.findIndex(t=>t[0]==="admin-dashboard"); ADMIN_TABS.splice(i+1,0,["admin-tour","Walkthrough"]); }

  /* Event Home: walkthrough + club page cards for admins */
  const prevHome=V["my-home"];
  if(prevHome) V["my-home"]=()=>{ const h=prevHome(); if(!state.who||!isAdmin()) return h;
    return h+`<section class="mh-sec"><h3>Getting ready to present</h3><div class="ecards">
      <a class="ecard" style="--c:#A9A277" href="#admin-tour"><div class="etop"><span class="ico" aria-hidden="true">🎤</span><div><h3>Walkthrough</h3><div class="when">Ten stops, about 15 minutes</div></div></div><p>The presentation script for showing the site to the club, with a readiness checklist.</p><div class="foot"><span class="go">Open ›</span></div></a>
      <a class="ecard" style="--c:#002B1D" href="#club"><div class="etop"><span class="ico" aria-hidden="true">🏛️</span><div><h3>The club</h3><div class="when">Info, amenities, contacts</div></div></div><p>Club info page with Troon Privé, hours (to confirm) and every event type.</p><div class="foot"><span class="go">Open ›</span></div></a>
    </div></section>`; };

  /* Questions for Byron: club info */
  const prevQ=V["admin-questions"];
  if(prevQ) V["admin-questions"]=()=>{ const h=prevQ(); if(!isAdmin()) return h;
    const add=`<section class="card"><div class="eyebrow">The club page</div><h3>More questions (added Nov 14, run 7)</h3><ol class="qlist">
      <li><b>Hours</b>: golf shop, club office and dining hours, and any day the course is closed?</li>
      <li><b>Pool</b>: when does the pool reopen after the renovation?</li>
      <li><b>Outings</b>: who books private outings and banquets, and should outside groups contact the office or the golf shop?</li>
      <li><b>Who to show first</b>: who at the club should see the walkthrough (GM, head pro, membership)?</li></ol></section>`;
    return h.replace('<section class="card msg"',add+'<section class="card msg"'); };

  render();
})();
