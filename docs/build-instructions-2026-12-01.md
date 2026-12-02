# Birdie Board Solutions — complete build instructions for the build agent

From Kevin, Dec 1, 2026 (copied from the Chief of Staff project doc claude/birdie-board-solutions/build-instructions-all-2026-12-01.md so the cloud agent can read it). This is every remaining build task from the 100-ideas review (Nov 27), Kevin's decisions (Nov 28) and the Part 1 build (Nov 28).

Work the sections in order, AFTER the Dec 2 design pass (B128) in BUILD-AGENT.md. Publish each task once it works, then check it on the live site. Log each task in Drive as usual ("BBS Wix build – run YYYY-MM-DD HHMM").

---

## RULES FOR EVERY TASK

- Always write "Birdie Board Solutions" in full. Never "Birdie Board" alone, "Ask Birdie" or "The Birdie Board". Legal pages use "Birdie Board Solutions LLC".
- No Birdie Board Solutions prices anywhere until Kevin posts pricing. A charity's own sponsor and entry prices are allowed on its own event page.
- Client events stay off Google:
  - Client pages keep noindex and sign-in.
  - No client names in public copy (Sterling, Willett, Cox, Barnett, Le Triomphe, Bill Henry, Signature Brand Strategies).
- Never mention Kevin's employer.
- Go easy on horse race wording. Stress the benefit to the MGA, the club and the travel golfer.
- Keep the Tell Kevin button on every page.
- A signed-in user always sees their tiles and the floating Back button.
- Working features only: no mockups, and no "coming soon" presented as live.
- One uniform look:
  - Colors: Deep Navy #0B1F33, Championship Gold #C9A86A, Ivory #F8F6EF.
  - Tagline: "A Higher Game".
  - Big type and picture-icon tiles.
  - Kevin's Dec 2 compact-screen rule in BUILD-AGENT.md applies to every new screen.
- Phone first:
  - Check at 390 px.
  - No sideways scrolling from 360 to 1280 px.
  - Text at least 16 px.
- Public pages show their text at once, using native text rather than a late-loading embed.
- Never present GHIN, Handicap Index, Course Rating or Slope Rating as a Birdie Board Solutions feature. Birdie Board Solutions does not issue handicaps.
- No emails or texts sent, no accounts opened, no money spent.

## WHERE TO BUILD
- Build the way BUILD-AGENT.md in this repo says. These instructions do not change how or where the site is built.
- Page code IDs named below (c1dmp, h0w0t and so on) are the Wix page files under src/pages.
- If a step can't be done from the repo (for example deleting page sections or app settings), do every other part of the task, then list that step under "Waiting on Kevin" with exact click-by-click steps.

## WORKING WITH CLIENT AND MEMBER DATA
- You may change the Sterling MGA, client and member pages, apps and data when a task needs it.
- Before changing real rows (scores, money, members, logins), save a copy of the rows you will change, so they can be restored.
- Never delete real people's data.
- Test with clearly marked test rows, and remove them when done.
- Log every real-data change: which collection, which rows, before and after.
- Do not touch "My Site 2" (the old draft site).

---

## SECTION 1 — PART 1 LEFTOVERS (do first)

**B106c — Delete the 7 hidden old sections on Home (Kevin approved Dec 1).** Sections section4 to section10 still hold the old H1 "Run your whole golf event from players' phones.", the client names Sterling CC MGA, Willett 2-Man Challenge and Cox Classic 13, the iPhone/Android app line and "Every logo placement is tracked". First confirm each is hidden on desktop, tablet and mobile; delete only those 7. Editor-only: if it can't be done from the repo, list click-by-click steps under Waiting on Kevin. Done when the live homepage HTML contains none of those strings.

**B106b — Section headings in native text.** Pages Home, How It Works, For Charity Events, For Clubs & Leagues, For Golfers, About. H1, tagline and intro are already native text set from page code onReady (c1dmp, h0w0t, or97u, l8w3w, g9en6, sy7bv). Do the same for every H2 and remove it from its embed so nothing shows twice. Done when every H2 is in the live server HTML, no doubled text or gaps at 390 px or desktop.

**B108b — Truth check of the stored page text.** Search BBSiteCopy and any other site-copy collection for: GHIN/USGA handicaps as a feature; App Store / Google Play; pay online; every logo tracked; live fundraising total; shot tracking, fairways or putts; merchandise; client names; any price. Reword any that show on a live page; log every original line. Clubs page: "Email and text members" → e.g. "Draft member emails and notices". Keep "Log in with last name and GHIN number" but don't present GHIN as a product feature.

**B107b — Cookie banner link.** In the Usercentrics for Wix app settings, point the privacy policy link ("More information") to https://www.birdieboardsolutions.com/privacy. Change nothing else. (App setting: if not reachable from the repo or Wix connector, Waiting on Kevin with steps.)

**B110b — FAQ on phones.** On the live homepage at 390 px and 768 px open each of the 6 accordion answers; same on /faq. Fix any answer that is cut off or covers the section below.

**EMBED SWAP** — done by page code (see BUILD-AGENT.md). Skip.

---

## SECTION 2 — BUILD BEFORE JAN 1 (in this order)

**B112 — Always-on public demo event.** A demo organization and event in the platform data (new rows only, clearly marked demo) and a new public page /demo, linked from Home and How It Works. Done when: /demo shows a live leaderboard by flight, gross and net, made-up team names only (no real member, client or sponsor names); scores advance on a loop so the board is always "in play"; a "Clubhouse TV" button opens the full-screen board with a sample sponsor slot (made-up sponsor); three ways to follow are shown and work (QR code, link, TV view); a "Try scoring" button opens the big-button score screen on a sample card, nothing a visitor types saved past their visit; the page paints at once and works at 390 px and on a TV-size window; /demo can be indexed and links to /contact. Why first: fallback for the December MGA demo; charity chairs see the product in 30 seconds. (If /demo needs a new Wix page, put the demo on an existing public page path the repo can serve, or list the one editor step — "add a blank page named Demo at /demo" — under Waiting on Kevin and build everything else.)

**B121 — Phone and accessibility check of every screen.** Public pages plus signed-in Sterling MGA and client screens. Every page at 390 px: no sideways scroll, no clipped buttons, no text under 16 px; contrast WCAG AA (incl. gold on ivory, gold on navy); every button keyboard-reachable and labelled; tap targets ≥ 44 px; floating Back and the user's tiles on every signed-in page. Log defects found and fixed; anything not fixed becomes its own task.

**B113 — Sponsor tracking and sponsor report.** Each sponsor logo view counted by placement (hole sign, leaderboard, TV, result card, web). Organizer screen shows views, unique viewers and clicks per sponsor by placement. One tap makes a post-event sponsor report (print preview and PDF) with event name, field size and those numbers; works for name-only sponsors. Real counts only. Tested on the B112 demo event. Once live, restore the Charity page line: "Every logo placement is tracked, so you can show sponsors what they got and sign them up again next year."

**B114 — Sponsor packages on charity event pages, and sponsor sign-up.** Event page lists each package: name, the charity's own price, what's included, how many left (or "Sold out"). Sponsor sign-up form records company, contact, package and logo upload; organizer sees and confirms it. Only the charity's own prices. Charity event pages stay off Google unless the organizer chooses public (B127).

**B115 — Charity add-ons and the money-raised meter.** Organizer turns mulligan packs and raffle entries on/off per event and sets amounts. At registration or check-in a team can be marked as having bought add-ons; totals update. "Raised so far" on the organizer screen; if ticked, also on the event page and TV view. Tracking only (organizer marks what is paid). Once live, restore the Home line "Live fundraising total".

**B116 — Printables.** One-page rules sheet per format (scramble, shamble, best ball first) with the event's local rules and a QR code to the live board; cart sign per team (names, starting hole, join QR); QR poster for the registration table. Each prints cleanly on US Letter with the event or organization logo. Plain-English rules; never present an outside rule book as its own.

**B117 — Charity fundraising calculator.** New public page /charity-calculator, linked from /for-charity-events. Sliders and number boxes: players, entry fee, sponsor income, mulligans and raffle, course cost per player, food and prizes. Shows gross raised, costs and net to the charity, live. No Birdie Board Solutions price or fee. "Send me this" opens the demo form with the numbers filled in; nothing emailed by the page.

**B118 — Charity chair checklist and first-timer guide.** PDF "Charity golf chair checklist" (12 weeks out through event day, one page front and back, brand colors, contact details, no prices), linked from /for-charity-events. New page /first-scramble: what a scramble is; what to bring and wear; who hits when and the A/B/C/D roles; etiquette and pace; what non-golfers can do; how phone scoring works; Print button giving a clean one-page print.

**B119 — Scramble scoring guide.** New page /scramble-scoring from the app's own format catalog and tie rules: 2- and 4-person scrambles, team handicap shares as the app applies them, gross and net, flights, tie-breaks. Every rule matches the app; USGA recommendations labelled with source. Texas and Florida scrambles only if the app runs them. Links to /demo and /contact.

**B120 — Roster import for any event.** Build on the Willett and Sterling imports. Accepts .csv and .xlsx with name, email, phone, handicap and team/partner in any column order; preview of found, guessed and missing columns before creating anything; "Did you mean" check for near-duplicate names; add-to-field or replace with a count shown first; bad rows listed, not dropped; works on a phone; tested with a 144-player file; on an existing group (e.g. Sterling MGA) shows what will change and waits for an admin to confirm.

**B122 — Homepage clip and scoring tour clip (after B112).** 15-second silent homepage loop (phone score entry, then the TV board updating), made-up names, under 3 MB, poster image first. 60-second tour on /how-it-works (join by QR, enter a hole, fix a mistake, see the board) with captions and a written transcript. Only live screens.

**B123 — Google Analytics.** Needs Kevin's Google sign-in: Waiting on Kevin. Tag fires only after cookie consent; demo-form send recorded as an event; Search Console shows the sitemap submitted and read; no personal data in page addresses or event names.

---

## SECTION 3 — NEW FROM KEVIN'S NOV 28 DECISIONS

**B124 — Game-format education videos.** ~1 minute each: how to play, how to score, how the bets work. Step 1: write scripts for the first 6 (scramble, skins, Nassau, Wolf, Vegas, Stableford) and log them for Kevin to check; do not film or publish until he approves. Step 2 after approval: produce with made-up names, captions and a transcript; "How this game works" button on every event using that format; collect on /learn. Then the rest the same way (Florida/Texas scramble; shamble, best ball/four-ball, alternate shot/foursomes, Chapman/Pinehurst; stroke play, gross vs net and flights, match play, quota; Hammer, Snake, Rabbit; closest to the pin and long drive; horse race (light touch); Peoria, Callaway, double Peoria; tiebreakers). Only formats the app runs; note any it doesn't. Also "How to keep scramble score" and "How to flight by handicap".

**B125 — Language button.** Main page and event pages, in the header next to Tell Kevin. Spanish then French; choice remembered on the device. Public pages and player event screens (sign-up, scorecard, leaderboard) translated; names, course names and numbers stay as entered. Layout holds at 390 px in each language.

**B126 — Golf basics pages under /learn.** Parts of a course; clubs guide; 9-hole vs 18-hole vs par-3; golf lingo dictionary (fun and shareable). Plain English, a simple drawing or icon per section, each page paints at once.

**B127 — Opt-in public event listing.** "Make my event public" switch in each event's setup, private by default. When on, the event's public summary (name, date, course, charity, how to register) appears in the public events list and may be indexed; when off nothing is public or indexed. Players' scores and personal details never public either way.

---

## SECTION 4 — LATER (Q1 2027) — do not start until Sections 1–3 are done
Format explainer pages; calculators (course handicap, gross-to-net, which format) labelled "estimate"; Callaway and double Peoria; reusable MGA/league template from the Sterling build with league schedule, subs and absentee rules; season awards; public golf events calendar (third-party and opt-in events only); scoring integrity page; plain-English USGA/GHIN/state association guide (after trademark line, no unverified claims); Houston and Texas location pages (never name a client event); short clips (live draw, waitlist/partner picker); leaderboard embed code; year-over-year view; admin roles explainer and opt-in member directory; app speed, installable app, push notifications; weather and alerts (drafts only); testimonials and review badges after first charity events; monthly post and newsletter; "Do I need a handicap?" flowchart; how to get a handicap (link out); site search (never searches client events).

## PARKED (Kevin reviews later)
Ideas 12, 13, 29, 30, 49, 61, 63, 64, 65 (as a "vision" page), 66 and 100. Idea 18, never under the name "Ask Birdie".

## WAITING ON KEVIN (do not build until he says)
Pricing page and pricing on Home; Stripe checkout; texting (Quo number registration); tied flight places on the winnings sheet ((a) card-off, (b) split, (c) organizer picks per event with card-off default — recommended); App Store / Google Play lines; GHIN lookup and score posting (after USGA approval); TGA partner page; Google Business Profile; attorney review of /privacy and /terms and confirming the Texas LLC.
