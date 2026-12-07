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

- **LT-002 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order: move the old page onto the site) · HIGH · Status: LIVE b31868f (build agent run 1003 Dec 7; published 10:35 AM Central, live check 0 FAIL)**
  - Built: src/backend/leTriompheData.js (LT_CLUB, LT_TYPES, the 38 LT_CALENDAR entries copied from the old page with engine-7's fixes; no phone, email or street address; contacts say the numbers are on letriomphe.com) and mergeLtCalendar (a LeTriompheEvents row with status Confirmed and a startDate wins on date and words; otherwise the repo's facts; the row keeps its id and featured lines; rows with no repo entry are kept). clientData('le-triomphe') answers calendar, club, types; nothing written to Wix (the 38 rows already matched the old page's ids). App (APP_HTML letriomphe(), block bbs-ltclub-css): Home tiles The club / Cajun Four Ball / Club Calendar / Leaderboards (+ Admin Desk, Questions for admins) and 'Coming up' (next 3 dated events) in place of the Featured list; The club screen (about + Troon Privé, amenities, tees, the 18 holes with par, hours 'to confirm', reach the club, events by type; the event-desk line for admins only); Club Calendar: year buttons, month bars with type icons and counts (the month of the next event open), 'Date to confirm' last, each event a row with 'to confirm' / 'projected · to confirm' or Confirmed, tap for when, type, run by, source; Cajun Four Ball rows open its event page. Phone 390: Home 1.0-1.1 screens, calendar 1.2-1.3, The club 1.7-1.8 (cards open one at a time). Tests tests/local/lt-club.mjs (new), cl-compact.mjs (its two old Le Triomphe checks moved to the new screens), lt-brand, client-brand: all PASS. Not done: a year drop-down (year buttons kept so a refresh keeps the year); the old page's photos (not in the repo).
  - What is wanted: Le Triomphe's brand, club information and the 2026–2027 club calendar from the old page, on /le-triomphe-club, kept in the repo.
  - Today: APP_HTML `letriomphe()` has Home, Cajun Four Ball, Club Calendar, Leaderboards, Admin Desk and Questions for Byron, fed by Wix collections LeTriompheEvents, LeTriompheResults and LeTriompheQuestions (clientData in clients.web.js; 38 events were loaded Nov 13). The old page is richer: "The club" page (about, Troon Privé since Sept 2024, amenities, tee yardages, all 18 holes with par, hours "to confirm", tap-to-call contacts, plan-an-outing note, event-type counts, next three events: assets/events-engine-7.js) and a calendar with types, hosts, "to confirm" tags and links to each event page (index.html `admin-events`, the ETYPES list).
  - Plan:
    1. Data into the repo: one read-only module, e.g. src/backend/leTriompheData.js, holding the club info (no phone numbers or emails in the repo; contacts as names and roles with "call the pro shop" pointing to the club's public website), the brand (same values as LT-001), and the 38 calendar entries (id, title, type, date or "to confirm", host, which page it opens). Facts copied from docs/le-triomphe-artifact/, keeping the richer old version where the two differ.
    2. clientData('le-triomphe') merges that module with the LeTriompheEvents rows (rows win when they have a confirmed date), so nothing is written to Wix by hand. If the build agent judges a CMS sync better, it goes through the repo's own setup path (src/backend/setup.js style upsert run from the repo), never by hand.
    3. APP_HTML: a "The club" screen (icon tile on Home) and the calendar redrawn as the old page's: by month, type icons, "to confirm" tags, a year drop-down, each row opening its event page when one exists. Phone, tablet and laptop layouts; the shared client-app look (bbs-cc1 compact rules).
  - Done when: /le-triomphe-club shows The club and the full 2026 and 2027 calendar with the same facts as the old page (6 confirmed dates, the rest "to confirm"), no contact numbers in the page source, and Cox, Barnett and Willett unchanged.
  - Test: a tests/local check that the merged calendar has 38 entries with unique ids and that the payload carries no email or phone pattern; local iframe test of the screens at 390 and 1280; site check.

- **LT-003 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · HIGH · Status: OPEN**
  - What is wanted: Cajun Four Ball on the live site at the old page's depth. It is a two-man best ball over 36 holes, flighted, in September.
  - Today: APP_HTML has a "Cajun Four Ball" screen and Leaderboards (2026 Flight 2 and 2025 Flight 5 results). The old page has event page, Format and rules, Enter a team, Flights, Leaderboard, Scorecard, Past results, Photos, Sponsors and admin Event setup, Teams, Flight builder, Start sheet, Scores, Prizes, Messages (drafts).
  - Plan: run it as a real event on the shared event templates other clients use (an Events row for "cfb-2027" with organizationId le-triomphe created through the repo's path, flights, entries, /scorecards?event=… live board and scorecard, results, sponsors, photos, admin screens from My Event Center's event tools). Format details come from the old page; every open Byron question (scoring rule, flights, allowance, fee, field size, prizes, tees, dates) shows "to confirm" and is not guessed. Team entry: two players, GHIN only as an optional handicap field, one login per person. Messages stay drafts. Past results 2025 and 2026 stay as today.
  - Done when: from /le-triomphe-club a golfer can read the event, its format and rules, enter a team (preview until Kevin opens entries), see flights, start sheet, live leaderboard and scorecard on the shared pages; an admin has setup, teams, flight builder, start sheet, scores and prizes; everything shows the Le Triomphe brand (LT-001).
  - Test: tests/local sample-data run of the event screens (entry, flights, leaderboard math), site check on /le-triomphe-club and /scorecards?event=cfb-2027.

- **LT-004 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · NORMAL · Status: OPEN**
  - Member-Guest and Men's Member-Member (2026 and 2027) onto the shared event templates, at the old page's depth (event page, rules, entry, flights, pairings, live board, scorecard, results, sponsors, photos, admin desk; assets/events-engine.js and -2). Dates and formats "to confirm". Done and tested as LT-003.

- **LT-005 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order) · NORMAL · Status: OPEN**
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

## Closed

- **LT-001 · Le Triomphe logo out front (Kevin, Dec 6 2026) · URGENT · CLOSED Dec 7 2026, 10:05 AM Central** (LIVE 58abba7, published with a1e284d at 9:14 AM Central). Checked against the code: le-triomphe is in CLIENT_BRANDS with a repo default (title, green #002B1D, gold #A9A277, arch mark served by /_functions/ltLogo); the page code calls clientBrandPage (tab title, texted-link tags, header logo picture hidden); APP_HTML carries bbs-cbrand and bbs-cbrand-app. The publish run's live check (9:42 AM Central, 17e6419) passed /le-triomphe-club at 390 and 1280 with the bbs-cbrand markers, 0 FAIL; Cox, Barnett and Willett still pass. Left over: the logo is an SVG, so a texted link may show no preview picture until the club's real logo file (a PNG) is supplied (Waiting on Kevin). The live check warns /le-triomphe-club runs about 2.6 screens long; LT-002's redraw should keep Home to one screen.

## Dated reminders

## Handled rows

- Dec 7 2026, 10:05 AM Central run: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: no rows. Old page: version 1795059807-fa35 (same as the copy), 0 comments, 0 askKevin rows.
