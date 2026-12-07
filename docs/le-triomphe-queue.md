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

- **LT-001 · Dec 6 2026 (ordered), written Dec 7 2026, 8:20 AM Central · REQUEST, ordered by Kevin (approved, build it) · URGENT · Status: LIVE a1e284d (build agent, run 0836 Dec 7: clientBrand.js le-triomphe + BRAND_DEFAULTS; /_functions/ltLogo serves the arch mark (backend/ltLogo.js, SVG: a texted link may not show an SVG preview picture, a PNG from the club fixes that); page code clientBrandPage; APP_HTML blocks bbs-cbrand + bbs-cbrand-app; test tests/local/lt-brand.mjs)**
  - Who: Kevin Squyres (owner).
  - What he wants: Le Triomphe's logo out front, the same treatment the Sterling MGA got and Signature Brand Strategies got in SBS-001.
  - Today: SBS-001 is LIVE (b997b72). src/backend/clientBrand.js `brandFor()` answers Sterling clubs and the ids in `CLIENT_BRANDS` (`signature-brand-strategies`, `hfd-golf-classic`) only when the Organizations row has a logo; `eventBrandFor()` does the same for /scorecards events of those clients. Page helper src/public/clientBrandPage.js sets the tab title and og tags, hides the header's Birdie Board Solutions logo picture and answers the app's `bbs-brandq`; block `bbs-cbrand` (tests/local/cbrand-block.html) draws the logo large at the top and "Powered by Birdie Board Solutions" at the foot, but only in HOME_HTML, charityApp.js and captureApp.js. /le-triomphe-club uses APP_HTML, which has no bbs-cbrand, and its page code (src/pages/Le Triomphe.d9gk9.js) never calls clientBrandPage. APP_HTML today only shows a text line "Le Triomphe Golf & Country Club · Birdie Board Solutions" and a badge "LT".
  - Plan (reuse SBS-001's one generic client-brand call; do not build a second one):
    1. src/backend/clientBrand.js: add `'le-triomphe'` to `CLIENT_BRANDS`. Brand comes from the le-triomphe Organizations row (logoUrl / logo, primaryColor, accentColor), so an admin can change it.
    2. The row has no logo yet and no Wix row is written by hand. So also add a repo default for le-triomphe only, used for any field the row leaves empty: title "Le Triomphe Golf & Country Club", primary `#002B1D`, accent `#A9A277`, and the arch mark as the logo. The mark exists only as the inline SVG in docs/le-triomphe-artifact/index.html (`V.home`). Put it in the repo as a file the site serves over https, then point the default logoUrl at that address. If it cannot be served from the repo, use the next-best route the build agent can reach from the repo and say which under this item. `brandImg()` accepts only https or wix:image addresses. A real logo file from the club replaces the default once Kevin supplies it (see Waiting on Kevin).
    3. src/pages/Le Triomphe.d9gk9.js: `import { clubBrand } from 'backend/mga.web'` and `clientBrandPage`; `const brandMsg = clientBrandPage($w, frame, clubBrand(ORG));` and `if (brandMsg(m)) return;` first in onMessage, exactly as src/pages/Signature Brand Strategies.emu26.js does.
    4. src/public/clientApp.js APP_HTML: add block `bbs-cbrand` (same block as tests/local/cbrand-block.html; it only draws when the page answers `bbs-brandq`, so /cox-classic, /barnett-classic and /willett-2man stay unchanged because their pages never answer). When the brand is drawn, the old "LT" badge and text line step aside so the logo is not shown twice. Add the block id to tests/smoke.mjs BLOCKS for /le-triomphe-club.
    5. Le Triomphe event pages and live boards: `eventBrandFor` covers /scorecards?event=<id> once le-triomphe is in CLIENT_BRANDS (Events.organizationId "le-triomphe"). Do the same for any other event page Le Triomphe events open in (charity pages in LT-008 use charityApp.js, which already carries bbs-cbrand).
    6. The header strip itself stays (hiding it needs the Wix editor), same as Sterling and SBS.
  - Done when: on a phone and a laptop, /le-triomphe-club, signed out and signed in, shows the Le Triomphe logo large at the top in green and gold. The header has no Birdie Board Solutions logo picture, the tab title says Le Triomphe Golf & Country Club, a texted link previews Le Triomphe, and the foot says "Powered by Birdie Board Solutions". A Le Triomphe event on /scorecards does the same. Sterling, SBS, HFD, Cox, Barnett and Willett pages are unchanged.
  - Test: extend tests/local/client-brand.mjs. le-triomphe answers with the row's values. With an empty row it answers with the repo default. It returns nothing beyond id, title, logoUrl and the two colours. An unknown id still answers null. Then a local iframe test of APP_HTML with and without a `bbs-brand` answer, a smoke marker "Powered by Birdie Board Solutions" on /le-triomphe-club, and the "Site check" workflow (`#only=/le-triomphe-club`, then the full check).

- **LT-002 · Dec 7 2026, 8:20 AM Central · REQUEST (Kevin's Dec 6 order: move the old page onto the site) · HIGH · Status: OPEN**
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

## Dated reminders

## Handled rows
