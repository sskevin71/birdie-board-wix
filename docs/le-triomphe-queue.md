# Le Triomphe queue

Written by the scheduled task "Birdie Board – Le Triomphe agent" (Kevin's order, Dec 6 2026; set up Dec 7 2026).
It covers everything Le Triomphe on Birdie Board Solutions: Le Triomphe Golf & Country Club, Broussard, Louisiana (`le-triomphe`, /le-triomphe-club, page code src/pages/Le Triomphe.d9gk9.js, shared client app src/public/clientApp.js APP_HTML, data through src/backend/clients.web.js), its event pages and live boards, and moving the old Claude page ("Le Triomphe — Cajun Four Ball", copied read-only to docs/le-triomphe-artifact/) onto the live site in stages.
The cloud build agent reads this file every run, alongside docs/sterling-queue.md and docs/sbs-queue.md (see BUILD-AGENT.md, "Le Triomphe queue").
Admins: Byron Squyres (club admin) and Kevin (owner). The club only, no MGA.

PM setup: DONE 2026-12-07

How it works
- The Le Triomphe agent reads what Le Triomphe admins, members and pages send through the site (Tell Kevin, help requests) and anything new on the old Claude page, and writes an action plan here.
- Each item: id (LT-001 …), date and time, who asked (name and role only), what they said in one line, what is wrong or wanted, the plan (files or screens, what "done" looks like, how to test), urgency (URGENT, HIGH, NORMAL, IDEA), and status.
- Status: OPEN → BUILDING (build agent, with its run time) → LIVE (build agent, with the commit) → CLOSED (Le Triomphe agent, after it has checked the live site).
- Data the site needs (brand, club info, calendar, event details) goes into repo files and reaches the site from the repo. Nobody writes Le Triomphe rows in Wix by hand.
- Facts only. Anything not confirmed is shown as "to confirm" and listed under Waiting on Kevin. Group text and email are drafts only; nothing sends.
- Items under "Waiting on Kevin" are not built until Kevin says so.

Rules for every LT-item (Kevin's standing rules): one login per person (never a password, PIN or GHIN gate; GHIN is a handicap field only); Kevin (owner) sees and does everything; signed-in users always have tiles back to home, event and admin screens and the floating Back button; signing in never assumes a Sterling member; client pages stay off Google (noindex, no client names in public marketing copy); every page fits laptop, tablet and phone like a normal app; mostly icons that open or drop down, all data on one screen where possible; drop-downs instead of typing; the site does the math; Tell Kevin on every page; uniform look; "Birdie Board Solutions" always in full. Use the shared client app and the shared event templates: no Le Triomphe-only copy of a screen another client already has.

## Open items

- **LT-003 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · HIGH · Status: BUILDING, piece 1 LIVE 69b64fd (run 1435 Dec 7, live check 60 ok, 0 FAIL: the draft Events row cfb-2027 for le-triomphe (same fields groupAddEvent writes; facts from the old page only, the rest 'to confirm'); Cajun Four Ball screen 'Format and rules' card and, for admins, 'Set up in My Event Center' (opens /dashboard?view=g~le-triomphe~cfb-2027); test lt-cfb.mjs. Next pieces: team entry preview, flights, start sheet and the /scorecards?event=cfb-2027 board once Byron's answers arrive)**
  - What is wanted: Cajun Four Ball on the live site at the old page's depth. It is a two-man best ball over 36 holes, flighted, in September.
  - Today: APP_HTML has a "Cajun Four Ball" screen and Leaderboards (2026 Flight 2 and 2025 Flight 5 results). The old page has event page, Format and rules, Enter a team, Flights, Leaderboard, Scorecard, Past results, Photos, Sponsors and admin Event setup, Teams, Flight builder, Start sheet, Scores, Prizes, Messages (drafts).
  - Plan: run it as a real event on the shared event templates other clients use (an Events row for "cfb-2027" with organizationId le-triomphe created through the repo's path, flights, entries, /scorecards?event=… live board and scorecard, results, sponsors, photos, admin screens from My Event Center's event tools). Format details come from the old page; every open Byron question (scoring rule, flights, allowance, fee, field size, prizes, tees, dates) shows "to confirm" and is not guessed. Team entry: two players, GHIN only as an optional handicap field, one login per person. Messages stay drafts. Past results 2025 and 2026 stay as today.
  - Done when: from /le-triomphe-club a golfer can read the event, its format and rules, enter a team (preview until Kevin opens entries), see flights, start sheet, live leaderboard and scorecard on the shared pages; an admin has setup, teams, flight builder, start sheet, scores and prizes; everything shows the Le Triomphe brand (LT-001).
  - Test: tests/local sample-data run of the event screens (entry, flights, leaderboard math), site check on /le-triomphe-club and /scorecards?event=cfb-2027.
  - PM check, Dec 7 2026, 4:30 PM Central: piece 1 checked against the code (Le Triomphe page code bbs-manage only opens /dashboard?view=g~le-triomphe~<event> for a plain event id; Cajun Four Ball screen 'Format and rules' card) and the Publish site run for 37fb4f4 (site check: /le-triomphe-club ok at 390 and 1280, app content about 610 px; the 2.7-screen warning is the Wix page frame, as on every client page). Plan still fits.
  - Next pieces do NOT wait for Byron: build them now with every unconfirmed fact shown as 'to confirm' (team entry as a preview until Kevin opens entries, flights and flight builder, start sheet, /scorecards?event=cfb-2027 board and scorecard on sample data, sponsors, photos placeholder).
  - Also in the next piece (Kevin's Dec 6 rule 1): put the cfb-2027 row's facts in a repo data file, data/le-triomphe/cfb-2027.json (shape like data/sbs/hfd-2027-packet.json, no emails, phones or GHIN numbers), and make it the source the row is synced from. LT-003 is not closed until that file exists and matches the live row.
  - Build agent, run 1636 Dec 7: data/le-triomphe/cfb-2027.json made (row = the live Events row cfb-2027 field for field, read with the Wix connector; toConfirm list; no contact details or GHIN numbers) with data/le-triomphe/README.md (sync rule: fill empty fields only) and tests/local/lt-data.mjs (file vs a saved live row: every field 'same' on Dec 7). No site change.
  - PM check, Dec 7 2026, 5:30 PM Central: data/le-triomphe/cfb-2027.json (ef95424) read against the live Events row cfb-2027: every field the same; no contact details or GHIN numbers; toConfirm matches Byron's questions. The data-file condition is met. Still open: the next pieces listed above (team entry preview, flights and flight builder, start sheet, /scorecards?event=cfb-2027 board and scorecard, sponsors, photos placeholder). Note: the row was written to Wix with the connector and then copied into the repo; there is no repo-to-Wix sync step yet (see Waiting on Kevin, 'Repo-to-Wix data sync').

- **LT-004 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · NORMAL · Status: BUILDING, piece 1 LIVE 32cae2e (run 1636 Dec 7, live check 60 ok, 0 FAIL): draft Events rows mg-2027 (Member-Guest) and mm-2027 (Men's Member-Member) for le-triomphe made with the Wix connector, the club's published facts only (team make-up, once a year), everything else 'to confirm' (the old page's draft format lines, e.g. better ball net, are NOT used: its own confirm list asks them); repo copies data/le-triomphe/mg-2027.json, mm-2027.json (lt-data.mjs all same); /le-triomphe-club home tile 'Member-Guest & Member-Member' after Cajun Four Ball → screen memberev (facts cards, calendar entries, admins: one button per event to open it in My Event Center); calendar entries mg/mm 2026-2027 open it (leTriompheData page 'memberev'). Test lt-memberev.mjs. Next: team entry preview, flights, start sheet and live board for these and cfb-2027 on the shared tools.**
  - Member-Guest and Men's Member-Member (2026 and 2027) onto the shared event templates, at the old page's depth (event page, rules, entry, flights, pairings, live board, scorecard, results, sponsors, photos, admin desk; assets/events-engine.js and -2). Dates and formats "to confirm". Done and tested as LT-003.
  - Seen Dec 7 2026, 5:30 PM Central: the build agent has started this on branch lt-memberev (06251b6, preview running): draft Events rows mg-2027 and mm-2027 for le-triomphe (made 5:17 PM Central with the Wix connector), repo copies in data/le-triomphe/, a 'Member-Guest & Member-Member' tile and screen on /le-triomphe-club, test lt-memberev.mjs. Not on main yet; the build agent marks BUILDING / LIVE here.

- **LT-005 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · NORMAL · Status: BUILDING, piece 1 LIVE bcea58e (run 1636 Dec 7, live check 60 ok, 0 FAIL): draft Events rows fmm-2027 (Fall Member-Member) and cc-2027 (Men's Club Championship) for le-triomphe (Wix connector; the club's published facts only, the old page's assumed formats, e.g. 36 holes / low gross champion, NOT used; the rest 'to confirm'); repo copies data/le-triomphe/fmm-2027.json, cc-2027.json; Fall Member-Member card + admin button on the memberev screen; new home tile 'Club Championship' → screen clubchamp (facts, calendar, admin Set up); calendar entries fmm / cc 2026-2027 open them. Test lt-memberev.mjs. Next: as LT-004.**
  - Fall Member-Member and Men's Club Championship, the same way as LT-004 (assets/events-engine-3.js).

- **LT-006 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · NORMAL · Status: OPEN**
  - Ladies Cajun Scramble (a morning scramble for lady members and invited guests, June 2027, date to confirm), the same way as LT-004.

- **LT-007 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · NORMAL · Status: OPEN**
  - The charity outings on the charity event app (src/public/charityApp.js, the app /hfd-golf-classic uses; one page per outing or one generic charity event page, whichever SBS-006 settles on) with sponsor tiers: Mike Maraist Memorial Invitational (with kickoff party), Drives for Change and the Broussard Chamber outing (assets/events-engine-4.js and -5). The sponsor tiers and amounts are the old page's 2026 figures and must say "2026 tiers, 2027 to confirm". Nothing about collecting money goes live without Kevin (see Waiting on Kevin). The Le Triomphe brand shows through bbs-cbrand in charityApp.js.

- **LT-008 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · NORMAL · Status: OPEN**
  - Club socials as simple RSVP pages (Easter Brunch, Mother's Day Brunch, 4th of July Pool Party, Labor Day Golf Games, Thanksgiving Take-Out, New Year's Eve Party, Cuvée Wine Dinner; assets/events-engine-6.js): overview, RSVP form (preview until Kevin opens it) and an admin RSVP list. AJGA, LHSAA and Louisiana Open stay calendar listings only.

## Waiting on Kevin

- Questions for Byron (from the old page; Kevin asks Byron himself). Recommendation for each: ask Byron at one sitting and put the answers in this file; until then the site shows "to confirm".
  1. How many Cajun Four Ball flights (about 3 remembered; the 2025 board says Flight 5)?
  2. Exact scoring rule: gross, net, or gross with handicap flights ("4 balls counting over 2 days")?
  3. Handicap allowance and how the team index is figured.
  4. Entry fee per team and what it includes.
  5. Field size, member-only or guests, waitlist.
  6. Does the shop run pairings in Golf Genius, and should Birdie Board Solutions import from it?
  7. 2027 dates (past years: the last or second-to-last weekend of September).
  8. Prize structure per flight, ties, any overall or low-gross prize.
  9. Tees: event card Blue 6,188 yds vs club card Blue 6,150 — which for 2027?
  10. Who runs it at the club, and who else needs an admin login?
- The old page's askKevin list is empty (0 rows) and it has no comments (Dec 7).
- Byron's sign-in for the one login. Recommendation: Kevin sends the invite himself when he is ready; nothing is sent by an agent.
- The real Le Triomphe logo file (LT-001 uses a redraw of the arch mark until then). Recommendation: Kevin asks the club for its logo file, or Byron uploads it in an Edit my page panel once there is one for this client.
- Money on the charity and club event pages (entry fees, sponsor payments). Recommendation: keep "pay at the club / member account" wording only until Kevin decides.
- When to retire the old Claude page. Recommendation: after LT-003 is LIVE and Kevin has checked it.
- Repo-to-Wix data sync (Kevin's Dec 6 rule 1). Today the build agent writes Le Triomphe Events rows (cfb-2027, mg-2027, mm-2027) straight into Wix with the connector and then copies them into data/le-triomphe/; BUILD-AGENT.md has no repo sync step and still allows connector writes for rows a feature needs. Recommendation: Kevin tells the build agent to add one small sync step run by the Publish site workflow (reads data/<client>/*.json, fills empty fields of the matching Events rows, never overwrites what an admin entered), used by Le Triomphe and SBS alike, and to stop hand-writing rows once it exists. Until then the repo files stay the record and the PM checks file against row at each close.

## Closed

- **LT-002 · Le Triomphe brand, club info and the 2026–2027 club calendar from the old page (Kevin, Dec 6 2026) · HIGH · CLOSED Dec 7 2026, 11:30 AM Central** (LIVE b31868f, published 10:22 AM Central). Checked against the code: src/backend/leTriompheData.js holds LT_CLUB, LT_TYPES and the 38 calendar entries, with no phone or email pattern; clientData('le-triomphe') answers calendar (mergeLtCalendar), club and types; tests/local/lt-club.mjs passes. The publish run's live check passed /le-triomphe-club at 390 and 1280 (app content about 590 px, Home now one screen; the 2.7-screen warning is the Wix page frame around the app, the same on every client page); Cox, Barnett and Willett unchanged. Left over: a year drop-down (year buttons kept) and the old page's photos, which are not in the repo; both can ride with LT-003.

- **LT-001 · Le Triomphe logo out front (Kevin, Dec 6 2026) · URGENT · CLOSED Dec 7 2026, 10:05 AM Central** (LIVE 58abba7, published with a1e284d at 9:14 AM Central). Checked against the code: le-triomphe is in CLIENT_BRANDS with a repo default (title, green #002B1D, gold #A9A277, arch mark served by /_functions/ltLogo); the page code calls clientBrandPage (tab title, texted-link tags, header logo picture hidden); APP_HTML carries bbs-cbrand and bbs-cbrand-app. The publish run's live check (9:42 AM Central, 17e6419) passed /le-triomphe-club at 390 and 1280 with the bbs-cbrand markers, 0 FAIL; Cox, Barnett and Willett still pass. Left over: the logo is an SVG, so a texted link may show no preview picture until the club's real logo file (a PNG) is supplied (Waiting on Kevin). The live check warns /le-triomphe-club runs about 2.6 screens long; LT-002's redraw should keep Home to one screen.

## Dated reminders

## Handled rows

- Dec 7 2026, 10:05 AM Central run: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: no rows. Old page: version 1795059807-fa35 (same as the copy), 0 comments, 0 askKevin rows.
- Dec 7 2026, 11:30 AM Central run: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: no rows. Old page: version 1795059807-fa35 (same as the copy), 0 comments, 0 askKevin rows. LT-002 closed; LT-003 plan still fits the code (next for the build agent).
- Dec 7 2026, 3:30 PM Central run: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: no rows. Old page: version 1795059807-fa35 (same as the copy), 0 comments, 0 askKevin rows. LT-003 is BUILDING on branch lt-cfb (piece 1, 9e6dfe5, preview running; not on main yet). Seen: the draft Events row cfb-2027 for le-triomphe already exists in Wix (made 3:16 PM Central with the Wix connector). Check at close: Kevin's Dec 6 rule 1 wants event data to reach Wix from repo files, so LT-003 is not closed until the row's facts also sit in a repo data file (data/le-triomphe/, like data/sbs/) that the row is synced from.
- Dec 7 2026, 4:30 PM Central run: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: no rows (newest rows Nov 24 and Nov 14, none Le Triomphe). Old page: version 1795059807-fa35 (same as the copy), 0 comments, 0 askKevin rows. LT-003 piece 1 LIVE 69b64fd checked (see LT-003); next-piece notes added.
- Dec 7 2026, 5:30 PM Central run: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: no rows. Old page: version 1795059807-fa35 (same as the copy), 0 comments, 0 askKevin rows. LT-003 data file checked (matches the live row). LT-004 seen building on lt-memberev. Newest site check (04a2cc2) passed. Build agent running (preview in progress), not fired.
