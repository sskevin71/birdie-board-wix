/* Le Triomphe event engine, part 5 (build-out run 5, Nov 14 2026).
   Two more charity outings on the charity builder (window.LTCharity, assets/events-engine-4.js):
   - Drives for Change Memorial Golf Tournament 2027 (Simmons 3). Public facts from simmons3.com/golf-tournament,
     the 2026 sponsorship proposal PDF and the GiveSmart event page (read Nov 14 2026): Mon Oct 26 2026, 8:00 AM
     registration, 9:00 AM shotgun, 4-man scramble, $1,000 per team, 1st/2nd/3rd team prizes, longest drive and
     closest to the pin, putting challenge, Pick-a-Duck, Par Poker, sponsor levels $7,500 to $250.
   - Broussard Chamber of Commerce "Business on the Green" 2027. Public facts from the Town Planner listing
     (read Nov 14 2026): 14th annual, Mon Oct 12 2026, presented by Pye Barker & LeBlanc Kia, registration 9:00 AM,
     announcements 11:00 AM, shotgun right after, $700 per 4-man team.
   Everything else is marked "to confirm". Preview data only. Nothing is sent to anyone. */
(function(){
  if(typeof window.LTCharity!=="function"||typeof EVENTS==="undefined") return;
  const build=window.LTCharity;
  const PAR3=COURSE.filter(h=>h.p===3).map(h=>h.n), PAR5=COURSE.filter(h=>h.p===5).map(h=>h.n);
  const ev=id=>EVENTS.find(x=>x.id===id)||{};
  const ft=id=>(typeof FEATURED!=="undefined"&&FEATURED.find(x=>x.id===id))||{};

  /* calendar accuracy (Nov 14 research) */
  Object.assign(ev("chamber-2026"),{d:12,org:"Broussard Chamber of Commerce (Business on the Green, 14th annual; presented by Pye Barker & LeBlanc Kia)",src:"Town Planner listing: Mon Oct 12, 2026, $700 per 4-man team"});
  Object.assign(ev("chamber-2027"),{d:11,src:"Projected: Monday, October 11, 2027 (2026 was Monday, October 12)"});
  Object.assign(ev("dfc-2026"),{d:26,org:"Simmons 3 (2nd annual; proceeds support the Beyond the Classroom Initiative)",src:"simmons3.com/golf-tournament; 2026 sponsorship proposal; GiveSmart"});
  Object.assign(ev("dfc-2027"),{d:25,src:"Projected: Monday, October 25, 2027 (2026 was Monday, October 26)"});
  ft("dfc-2027").when="Mon Oct 25, 2027 (projected)";
  ft("chamber-2027").when="Mon Oct 11, 2027 (projected)";

  const std=(NM,SIGN,extra)=>(key,s)=>({
    setup:["Past players and sponsors",`Save the date: the ${NM} is [DATE] at Le Triomphe. Teams of four ${s.fee}. Sign up on the event page.`,`Save the date: ${NM}`,`Hello,\n\nThe ${NM} is set for [DATE] at Le Triomphe Golf & Country Club, ${s.first} shotgun.\n\nTeams of four are ${s.fee}. ${extra}\n\nEnter a team or become a sponsor on the event page.\n\nThank you,\n${SIGN}`],
    teams:["Captains with an unpaid or incomplete team",`${NM}: your team still needs [MISSING ITEM]. Finish it on the event page.`,`Your ${NM} team`,`Hello [CAPTAIN],\n\nThank you for entering the ${NM}. We still need: [MISSING ITEM] (player names, shirt sizes, or payment).\n\n${SIGN}`],
    sponsors:["Sponsors missing a logo or payment",`${NM}: thank you for sponsoring! Please send your logo for signage by [DATE].`,`Your ${NM} sponsorship`,`Hello [SPONSOR],\n\nThank you for your [TIER] sponsorship of the ${NM}. To make the signs and banner, please send a high-resolution logo by [DATE].\n\nPayment: [STATUS].\n\n${SIGN}`],
    party:["Everyone in the event",`${NM} update: [MESSAGE]`,`${NM} update`,`Hello,\n\n[MESSAGE]\n\n${SIGN}`],
    flights:["All teams",`${NM}: flights are posted. Your team is in the [FLIGHT] flight.`,`${NM} flights are posted`,`Hello,\n\nFlights for the ${NM} are set by team handicap. [TEAM] is in the [FLIGHT] flight.\n\n${SIGN}`],
    starts:["All teams",`${NM}: your team starts on hole [HOLE] at ${s.first}. Registration opens at [TIME]. You keep the card for [OTHER TEAM].`,`Your ${NM} starting hole`,`Hello,\n\nYour team starts on hole [HOLE] at the ${s.first} shotgun. Registration opens at [TIME].\n\nYou keep the card for [OTHER TEAM], and they keep yours. Cards are entered and attested on your phone before the awards.\n\n${SIGN}`],
    scores:["Teams with a card not attested",`${NM}: your card still needs [MARKER/CAPTAIN] attest. Open the event page and tap Attest before the awards.`,`Please attest your ${NM} card`,`Hello,\n\nYour team card is entered but still needs attest from [MARKER/CAPTAIN]. Open the event page and tap Attest. The committee verifies cards before the awards.\n\n${SIGN}`],
    prizes:["Prize and contest winners",`Congratulations! [TEAM] finished [PLACE] at the ${NM}.`,`${NM} results`,`Congratulations,\n\n[TEAM] finished [PLACE] at the ${NM}. Contest winners: [CONTESTS].\n\nThank you for playing.\n\n${SIGN}`],
    funds:["Players, sponsors and volunteers",`Thank you! The ${NM} raised [TOTAL].`,`Thank you: ${NM} raised [TOTAL]`,`Hello,\n\nThank you to every player, sponsor and volunteer. Together we raised [TOTAL].\n\nSee you next year,\n${SIGN}`],
    msg:["Everyone in the event",`${NM} update: [MESSAGE]`,`${NM} update`,`Hello,\n\n[MESSAGE]\n\n${SIGN}`]}[key]);

  /* ============ Drives for Change Memorial Golf Tournament 2027 ============ */
  const DN="Drives for Change Memorial Golf Tournament", DS="Simmons 3 tournament committee";
  build({
    id:"dfc-2027", p:"dc", name:DN, year:2027, k:"charity", chip:"Mon Oct 25, 2027 · projected",
    alias:{"dfc-2026":"2026"}, seed:5151, seed2:4242, sampleTeams:20, field:36,
    pastNote:`<b>2026: 2nd annual ${DN}</b> (Monday, October 26, 2026): 8:00 AM registration, 9:00 AM shotgun, four-person scramble at Le Triomphe. Proceeds support Simmons 3's Beyond the Classroom Initiative.`,
    eyebrow:"Charity outing at Le Triomphe",
    blurb:"Golfers, sponsors and community partners come together in support of Simmons 3 and its mission to educate, raise awareness and encourage safer, more responsible choices. A day of golf, connection and impact in memory of Lindy, Christopher and Kamryn.",
    facts:"Run by Simmons 3. 2026 edition: Monday, October 26, registration 8:00 AM, shotgun 9:00 AM, four-person scramble, $1,000 per team. The 2027 date is projected from that pattern.",
    glance:s=>[["Date",`<span class="tbd">Projected</span> Monday, October 25, 2027 ${esc(s.dates)}`],["Format","Four-person scramble, 18 holes"],["Start",`Registration 8:00 AM · shotgun ${esc(s.first)} (2026)`],["Team",`${esc(s.fee)} per foursome (2026): golf, cart, food, drinks, on-course hospitality and player gifts`],["Prizes","1st, 2nd and 3rd place team prizes; longest drive and closest to the pin"],["On-course games","Putting challenge, Pick-a-Duck, Par Poker"],["Add-on","Game Changer package (1 mulligan + 1 red blast per player), $150 (2026)"],["Run by","Simmons 3"]],
    benefTitle:"Simmons 3: Beyond the Classroom Initiative",
    benefHtml:`<p>Simmons 3 was founded in Acadiana in memory of <b>Lindy, Christopher and Kamryn</b>. It brings prevention presentations to students, using real stories to help them make better decisions, build character and understand the consequences of impaired driving.</p><p>Since 2022: <b>14,500 students</b> reached in <b>24 parishes</b> and <b>6 states</b> (Simmons 3, 2026 proposal). Tournament proceeds fund school outreach, student education and prevention programs across Louisiana.</p>`,
    lastYear:"2025 (first year): 116 golfers, 30+ sponsors, 45 in-kind donors. No public dollar total, so the goal here is a placeholder.",
    goal:30000, fee:"$1,000", pct:[25,20,15,10], flights:1, minDrives:0, first:"9:00 AM",
    prizes:["1st place team prizes","2nd place team prizes","3rd place team prizes"], ctp:PAR3.slice(1,2), ld:[PAR5[0]||5],
    startLine:"Registration at 8:00 AM, shotgun at 9:00 AM (2026). Food and drinks on the course; trophies and prizes after the round.",
    contestLine:"longest drive and closest to the pin, plus the signature putting challenge, Pick-a-Duck and Par Poker (five holes).",
    contestNote:"Longest drive and closest to the pin, measured on the course and posted here. The putting challenge, Pick-a-Duck and Par Poker run at their own stations. Holes and prizes to confirm.",
    confirm:["2027 date (projected Mon Oct 25)","Team price","Gross or net prizes, and flights","Tees","Contest holes","Game Changer package price and rules","Player gifts"],
    teamIncludes:"The $1,000 team price (2026) covers four golfers, carts, food, drinks, on-course hospitality and player gifts. Collared shirts and soft spikes required.",
    addOn:"Add the Game Changer package: 1 mulligan + 1 red blast per player ($150 in 2026; save $50 buying ahead)", addOnShort:"Game Changer package",
    payNote:"Simmons 3 takes online registration, checks payable to Simmons 3, Venmo and PayPal; businesses can ask for an invoice. Member-account charges need the club's OK (to confirm).",
    partyName:null, partyPrice:0, partyPerGolfer:0,
    sponsorIntro:"Sponsors expand Simmons 3's school programs and get seen by the players and community partners at the tournament. Several levels include a team.",
    tiers:[
      {k:"title",role:"Title sponsor",name:"Title Sponsor",price:7500,max:1,gets:["Includes 2 teams","\"Drives for Change presented by [you]\"","Exclusive signage at holes 1 and 18","Premier logo on the sponsor banner and event website","Recognition at the opening ceremony and in the recap"]},
      {k:"plat",role:"Major sponsor",name:"Platinum Sponsor",price:5000,max:3,gets:["Includes 1 team","Exclusive designated hole signage","Priority logo on the banner and website","Recognition at the opening ceremony and in the recap"]},
      {k:"safe",role:"On-course",name:"Safe Ride Home Sponsor",price:3000,max:1,gets:["Includes 1 team","Safe Ride pick-up zone with branded signage and flags","Priority logo on the banner and website"]},
      {k:"gold",role:"Major sponsor",name:"Gold Sponsor",price:2500,max:6,gets:["Includes 1 team","Logo on Gold sponsor signage at the clubhouse entrance","Logo on the banner and website","Recognition at the opening ceremony and in the recap"]},
      {k:"game",role:"Signature on-course game",name:"Putting green, Pick-a-Duck or Par Poker",price:2500,max:3,gets:["Includes 1 team","Your brand on the game (one sponsor per game)","Logo on the banner and website"]},
      {k:"bev",role:"On-course",name:"Beverage Cart Sponsor",price:1500,max:1,gets:["Signage on the beverage cart","Logo on the banner and website","Optional team add-on $850"]},
      {k:"range",role:"On-course",name:"Driving Range Sponsor",price:1500,max:1,gets:["Signage at the driving range","Logo on the banner and website","Optional team add-on $850"]},
      {k:"ld",role:"Contest",name:"Longest Drive Sponsor",price:1500,max:1,gets:["Signage at the contest hole","Logo on the banner and website","Optional team add-on $850"]},
      {k:"ctp",role:"Contest",name:"Closest to the Pin Sponsor",price:1500,max:1,gets:["Signage at the contest hole","Logo on the banner and website","Optional team add-on $850"]},
      {k:"silver",role:"Sponsor",name:"Silver Sponsor",price:1000,gets:["Logo on the banner and website","Group recognition at the opening ceremony","Optional team add-on $850"]},
      {k:"cart",role:"On-course",name:"Golf Cart Sponsor",price:1000,max:3,gets:["Signage on player carts (shared)","Logo on the banner and website","Optional team add-on $850"]},
      {k:"bronze",role:"Sponsor",name:"Bronze Sponsor",price:500,gets:["Logo on the banner and website","Recognition in the post-event recap"]},
      {k:"gift",role:"Player gift",name:"Towel, shirt or golf ball sponsor",price:500,max:9,gets:["Your logo on the gift tag or packaging","Up to 3 sponsors per gift"]},
      {k:"prize",role:"Entry level",name:"Game Prize Sponsor",price:250,gets:["Signage at a designated on-course game","Recognition in the post-event recap"]}],
    holePrice:250, holeTitle:"Hole sponsor signs", holeLabel:"Hole and sign wording (hole sponsor only)", holePh:"e.g. 7: your business name",
    holeBlurb:"$250 (2026): your sign at a designated hole, plus recognition in the post-event recap. Holes 1 and 18 go with the Title sponsorship. Tap Pledge below to claim an open hole.",
    sampleSponsors:[{name:"Sample sponsor A",tier:"plat",amt:5000,status:"Paid",logo:true},{name:"Sample sponsor B",tier:"gold",amt:2500,status:"Pledged",logo:false},{name:"Sample sponsor C",tier:"ld",amt:1500,status:"Paid",logo:true}],
    sampleHoles:[[4,"Sample business sign"],[12,"Sample business sign"]],
    thanks:"2027 sponsors post here as they confirm. Open levels show as available.",
    pastSponsors:"From the 2026 sponsor wall on simmons3.com (names read from logos and links; spelling to confirm): Gold: Laborde Earles (On My Side), Cleco, Ochsner. Bronze and imaging: Patout Greenwood, Ma Patout's, FlyGuys. Pick-a-Duck: Chapman's. Golf carts: The RescYou Group. Beverage cart: Giles Nissan, Viemed, Gordon. Hole sponsors include SLEMCO and Feldman. The 2025 title sponsor was Giles Gives Back.",
    past:[["2026","Mon Oct 26 · 2nd annual · 9:00 AM shotgun. Team winners <span class=\"tbd\">to add</span>"],["2025","First year: 116 golfers, 30+ sponsors, 45 in-kind donors, a live auction, a putting challenge with 75+ prizes, and street tacos from Lydia Food Store. Team winners <span class=\"tbd\">to add</span>"]],
    receiptNote:"Gift-receipt details from Simmons 3 to confirm.",
    tierNote:`Levels and prices from the 2026 sponsorship proposal; 2027 package <span class="tbd">to confirm</span>.`,
    featured:"Four-person scramble supporting Simmons 3's school prevention programs, in memory of Lindy, Christopher and Kamryn. $1,000 per team (2026).",
    homeLine:"Charity scramble for Simmons 3's Beyond the Classroom Initiative.",
    msgs:std(DN,DS,"The price covers golf, carts, food, drinks and player gifts. Proceeds support Simmons 3's Beyond the Classroom Initiative."),
    qWhen:"added Nov 14, run 5",
    questions:[
      "<b>Drives for Change</b> is Simmons 3's event held at the club. Would Simmons 3 want this page, and who is the contact (only through Byron or Kevin; nothing has been sent)?",
      "<b>2027 date</b>: is it Monday, October 25? Same 8:00 AM registration and 9:00 AM shotgun?",
      "<b>Prizes</b>: are the 1st, 2nd and 3rd place team prizes gross or net? Any flights?",
      "<b>Tees and contest holes</b> for longest drive, closest to the pin and the Par Poker holes.",
      "<b>Payment</b>: should members be able to charge a team to their member account, or is it Simmons 3's online, check, Venmo and PayPal only?",
      "<b>Fundraising goal</b> for 2027 and the 2025/2026 totals Simmons 3 is happy to show; past winners and photos."]
  });

  /* ============ Broussard Chamber: Business on the Green 2027 ============ */
  const BN="Business on the Green", BS="Broussard Chamber of Commerce golf committee";
  build({
    id:"chamber-2027", p:"bc", name:BN, year:2027, k:"charity", chip:"Mon Oct 11, 2027 · projected",
    alias:{"chamber-2026":"2026"}, seed:6262, seed2:7373, sampleTeams:22, field:36,
    pastNote:`<b>2026: 14th annual ${BN}</b> (Monday, October 12, 2026), presented by Pye Barker &amp; LeBlanc Kia: registration 9:00 AM, announcements 11:00 AM, shotgun right after. $700 per four-person team.`,
    eyebrow:"Broussard Chamber of Commerce at Le Triomphe",
    blurb:"The Broussard Chamber of Commerce's signature golf tournament, held at Le Triomphe every October. Local businesses put in teams, sponsor holes and spend a day on the course with the people they do business with.",
    facts:"2026 edition: the 14th annual, Monday, October 12, presented by Pye Barker & LeBlanc Kia. Registration 9:00 AM, announcements 11:00 AM, shotgun right after; $700 per four-person team. The 2027 date is projected from that pattern.",
    glance:s=>[["Date",`<span class="tbd">Projected</span> Monday, October 11, 2027 ${esc(s.dates)}`],["Format",`Four-person teams, shotgun start; scramble <span class="tbd">to confirm</span>`],["Schedule",`Registration 9:00 AM · announcements 11:00 AM · shotgun right after (about ${esc(s.first)})`],["Team",`${esc(s.fee)} per four-person team (2026)`],["Presented by","Pye Barker &amp; LeBlanc Kia (2026)"],["Run by","Broussard Chamber of Commerce, 108 Broad View, Broussard"],["Since","2013 (14th annual in 2026)"]],
    benefTitle:"Where it goes",
    benefHtml:`<p>Business on the Green is the <b>Broussard Chamber of Commerce's signature fundraiser</b>. Proceeds support the Chamber's work for Broussard businesses <span class="tbd">to confirm</span>.</p><p class="small muted">Any named beneficiary for 2027 <span class="tbd">to confirm</span> with the Chamber.</p>`,
    lastYear:"No public fundraising total, so the goal here is a placeholder.",
    goal:25000, fee:"$700", pct:[25,20,15,10], flights:3, minDrives:0, first:"11:15 AM",
    prizes:["Flight prizes","Prizes","Prizes"], ctp:PAR3.slice(0,2), ld:[PAR5[1]||5],
    startLine:"Registration at 9:00 AM, announcements at 11:00 AM, then the shotgun start (2026).",
    contestLine:"longest drive and closest to the pin <span class=\"tbd\">to confirm</span>.",
    contestNote:"Longest drive and closest to the pin, measured on the course and posted here. Contests, holes and prizes to confirm with the Chamber.",
    confirm:["2027 date (projected Mon Oct 11)","Format (scramble?)","Team price","Lunch and awards","Tees","Flights and prizes","Contests","Sponsor package"],
    teamIncludes:"The 2026 team price was $700 for four players. What it includes (cart, lunch, awards) is to confirm.",
    payNote:"The Chamber handles registration and payment (card, check or invoice to confirm). Member-account charges need the club's OK (to confirm).",
    partyName:null, partyPrice:0, partyPerGolfer:0,
    sponsorIntro:"Sponsoring Business on the Green puts your business in front of the Broussard business community for a full day on the course.",
    tierNote:`The Chamber's sponsor package is not public. These are placeholder levels; names, prices and benefits <span class="tbd">to confirm</span>.`,
    tiers:[
      {k:"pres",role:"Presenting sponsor",name:"Presenting Sponsor",price:0,gets:["2026: Pye Barker & LeBlanc Kia","Name in the tournament title","Benefits to confirm"]},
      {k:"lunch",role:"Food and drink",name:"Lunch or Beverage Cart Sponsor",price:0,gets:["Signage at lunch or on the cart","Benefits to confirm"]},
      {k:"contest",role:"Contest sponsor",name:"Longest Drive / Closest to the Pin",price:0,gets:["Sign at your contest hole","Benefits to confirm"]},
      {k:"hole",role:"Hole sponsor",name:"Hole Sponsor",price:0,gets:["Your sign on a hole","Benefits to confirm"]}],
    holePrice:0, holeTitle:"", holeBlurb:"",
    sampleSponsors:[{name:"Sample sponsor A",tier:"pres",amt:5000,status:"Paid",logo:true},{name:"Sample sponsor B",tier:"hole",amt:300,status:"Pledged",logo:false}],
    sampleHoles:[],
    thanks:"2027 sponsors post here as the Chamber confirms them.",
    pastSponsors:"2026 presenting sponsors: Pye Barker and LeBlanc Kia (Town Planner listing). Other 2026 sponsors <span class=\"tbd\">to add</span> from the Chamber.",
    past:[["2026","Mon Oct 12 · 14th annual · presented by Pye Barker &amp; LeBlanc Kia. Winners <span class=\"tbd\">to add</span>"],["2013 to 2025","Held at Le Triomphe each October since 2013. Past winners <span class=\"tbd\">to add</span>"]],
    receiptNote:"Receipt details from the Chamber to confirm.",
    featured:"The Broussard Chamber's signature golf day: four-person teams, a late-morning shotgun, $700 per team (2026). 15th annual projected for Mon Oct 11, 2027.",
    homeLine:"The Broussard Chamber of Commerce's annual golf tournament.",
    msgs:std(BN,BS,"Registration opens at 9:00 AM; announcements at 11:00 AM, then the shotgun."),
    qWhen:"added Nov 14, run 5",
    questions:[
      "<b>Business on the Green</b> is the Broussard Chamber's event held at the club. Would the Chamber want this page, and who is the contact (only through Byron or Kevin; nothing has been sent)?",
      "<b>2027 date</b>: Monday, October 11? Same 9:00 AM registration and 11:00 AM announcements?",
      "<b>Format</b>: is it a four-person scramble? Tees, flights, gross or net prizes, contests?",
      "<b>Team price and what it includes</b> (2026 was $700 per team): carts, lunch, awards?",
      "<b>Sponsor package</b>: levels, prices and benefits (2026 presenting sponsors: Pye Barker and LeBlanc Kia).",
      "<b>Payment</b>: does the Chamber take all payments, or can club members charge a team to their member account?"]
  });

  render();
})();
