# Katie player page queue

Written for Kevin's player page for Katie Schaefer (Dec 9 2026). Her tab on the site today is the Organizations row `cayti-shaffer` ("Cayti Shaffer", type "individual golfer"); no code in the repo names her yet, so her tab comes through the general My Event Center group page.
The plan this queue follows is the Claude doc "Katie Schaefer — player page game plan" (https://claude.ai/artifact/CbZcg3cNfryGQhHqNn3BeB), in its build order.
The cloud build agent reads this file every run, alongside the Sterling, SBS and Le Triomphe queues (see BUILD-AGENT.md, "Katie player page queue").

How it works
- Each item: id (KS-001 …), date and time, who asked, what is wanted, the plan (files or screens, what "done" looks like, how to test), urgency (URGENT, HIGH, NORMAL, IDEA), and status.
- Status: OPEN → BUILDING (build agent, with its run time) → LIVE (build agent, with the commit) → CLOSED (after the live site has been checked).
- Facts only. Anything not confirmed shows "to confirm" and is listed under Waiting on Kevin. Her data (tours, events, courses) goes in repo files under data/katie/ and reaches the site from the repo, never written in Wix by hand.
- Items under "Waiting on Kevin" are not built until Kevin says so.

Rules for every KS-item: this page is for a competitive junior / college golfer: her events, her numbers, her memories. No money games, no scrambles, no prices, no payments. One login per person (GHIN is a handicap field only). Kevin (owner) sees and does everything. The page stays off Google (noindex). Private to Katie and Kevin until Kevin answers the sharing question. No photos or video of Katie are stored until Kevin answers the age question. Every screen fits phone, tablet and laptop; icons and drop-downs; the site does the math; Tell Kevin on every page; "Birdie Board Solutions" always in full. Use the shared apps (clientApp.js, the round / hole-by-hole screens, captureApp) rather than a Katie-only copy of a screen another client already has.

## Open items

- **KS-005 · Dec 9 2026 · Kevin's plan (calendar link, change flags) · NORMAL · Status: BUILDING (run Dec 10 2026, 5:05 AM Central)**
  - Wanted: her calendar as a subscription link she adds once to her phone or Google calendar; events that changed (date moved, pairings or tee times posted) flagged on her page.
  - Plan: an .ics feed from a /_functions endpoint for her "I'm in" events (settings.playerCal on her row, library in backend/tourLibrary.js, built by backend/playerCalCore.js), behind an unguessable per-person link with a "new link" button. The Changed flag itself went LIVE with KS-004.
  - Done when: the feed opens in a calendar app with her events.
  - Test: feed validated in a test; flag shown on sample data.

- **KS-006 · Dec 9 2026 · Kevin's plan (build step 4a) · NORMAL · Status: OPEN**
  - Wanted: a prep card per event: course (tee, par, yardage, rating / slope, hole-by-hole card), logistics (entry dates, practice round and how to book it, hotel, drive time), rules sheet link, field and pairings links, her history on the course, her private hole-by-hole prep notes, ranking value (Junior Golf Scoreboard 36+ holes, AJGA stars), a reusable packing checklist, and after the event the result linking to the trophy case.
  - Plan: course facts from the course library; anything missing shows "to confirm"; notes and checklist are hers only.
  - Done when: a sample event opens its prep card with every section.
  - Test: sample-data run.

- **KS-007 · Dec 9 2026 · Kevin's plan (build step 4b) · NORMAL · Status: OPEN**
  - Wanted: trophy case, one entry per event: scorecard photo read by the existing "Claude read and populate scores" button, result (finish, rounds, total, to par, field size, leaderboard link), photos and video, honors, a journal line, and a season timeline exportable as a one-page summary for the Hardin-Simmons coaches.
  - Plan: build the entries, result and season summary now; scorecard photos, photos and video wait for the age answer (see Waiting on Kevin).
  - Done when: a sample season shows the timeline and the one-page summary.
  - Test: sample-data run; summary fits one page.

## Waiting on Kevin

- Her name: the plan says Katie Schaefer; her row says "Cayti Shaffer". Which spelling is right? Recommend: Katie Schaefer (her player page already shows it; the row title stays until Kevin says).
- Which private school, and which tours she is a member of (ask her to list her 5–6 apps).
- Is she 18 yet? If not, a parent approves her account and photos; no photos or video of her are stored until this is answered.
- Should the page be private to her, or shareable with family and her future coach? Recommend: private by default (as built).
- Is "Argos" Arccos, or a different app? Recommend: no tie-in either way (no open connection).
- The tour-schedule reader (KS-004): a separate scheduled task that re-reads the tours' public schedule pages and updates data/katie/tour-events.json. Kevin sets it up if he wants it. Until then this agent refreshes the library by hand-run Firecrawl reads now and then. Recommend: yes, weekly, Mondays (it also feeds the Changed flag).
- Her school's TAPPS class: the library has the TAPPS 1A state championship (Apr 19–20 2027, Cottonwood Creek, Waco), as the plan names; if her school is another class, its state event goes in instead.
- Tangle Oaks Golf Club (Hawley), one of the 10 courses around Abilene, is not in the site's course library, and the repo has no path that adds course rows (this agent may not write Wix data by hand). Recommend: Kevin adds it the usual way he adds courses, or says the build agent may add that one row; the College tab then shows it as in the library.
- Approval to build: the dedicated Katie player page agent builds KS-items under Kevin's Dec 8 "Go" (BUILD-AGENT.md, "Katie Schaefer player page queue (… dedicated agent)"); the shared build agent does not. If Kevin did not mean that, say so and the agent stops.

## Closed
- KS-002 · LIVE 9b2743e (Dec 10 2026, about 3:30 AM Central, preview and live site check green, 0 FAIL): College tab, the Hardin-Simmons tile. Four views: Team (NCAA DIII / ASC, coaches "to confirm", home event, Tommy Hale Short Game Center, planned clubhouse "to confirm", courses the team uses, Clippd), Home course (Live Oak Golf Club: par 71, about 6,977 from the tips, middle tee 6,508 / 71.4 / 131, in the course library; hole-by-hole card "to confirm"), Results (2025–26 and the Dec 2025 Clippd ranking) and Courses nearby (the doc's 10 plus 4, each marked in the course library or not), with Start a stats round. Data in data/katie/hardin-simmons.json. Every course except Tangle Oaks (Hawley) was already in the course library; Tangle Oaks waits (see Waiting on Kevin).
- KS-004 · LIVE 55a7300 (Dec 10 2026, about 1:35 AM Central, preview and live site check 80 ok / 0 FAIL): tour library and her calendar. My Events now has Calendar (her events in date order with Open in tour app, Event page / Leaderboard buttons, entry reminders for events she watches, a Changed flag when a tour moves a date or posts a link, and her events on the site), Tour library (events of the tours she ticked), My tours (tick boxes for TAPPS, Legends Junior Tour, Southern and Northern Texas PGA, AJGA, TJGT, Hurricane, PKB) and Add event (name, days, course type-ahead, tour, link). Library in data/katie/tour-events.json, read from the public pages: TAPPS 1A state and the 14 Legends Junior Tour 2027 events with entry-open dates. Not yet: events of STPGA, NTPGA, AJGA, TJGT, Hurricane and PKB (each says so and links its schedule); entry-close dates (the LJT page shows only when entry opens).
- KS-003 · LIVE cd938d4 (Dec 9 2026, about 11:40 PM Central, live site check 80 ok / 0 FAIL): stats round. With "Everything" on, the hole-by-hole screen (Play a round now and event scoring, for everybody) adds Approach (Green, Short, Long, Left, Right, Bunker), Up and down and Sand save (Yes / No), a First putt length drop-down, and Bunker L / R, Penalty and OB on the tee shot. My Stats on her player page shows her own stats rounds rolled up: scoring average, fairways, greens in regulation, scrambling, sand saves, putts per round and per GIR, 3-putts, penalty strokes, par 3/4/5 averages, miss tendencies, and Trends by month, course and event, plus a Rounds list and a Start a stats round button. Not yet: the optional club and approach distance taps; her event rounds (Entries) in the roll-up; Kevin seeing her numbers (today each signed-in player sees only her own).
- KS-001 · LIVE e5eb89f (Dec 9 2026, about 9:55 PM Central, site check green): player page shell, block bbs-plyr1 in My Event Center: her group screen opens with a Katie Schaefer player card and four tabs (My Events, My Stats, Trophy Case, College with the Hardin-Simmons basics); any Organizations row of type "player" gets it too.

## Run log
- Dec 9 2026, 9:05 PM Central: KS-001 built, tested (ks-player.mjs at 390/768/1280; ec-home, ec-compact, ec-contests still pass), preview green, published e5eb89f, live check green. Next: KS-003 stats round (HIGH), then KS-004.
- Dec 9 2026, 11:05 PM Central: no new Tell Kevin or help rows from Katie or her page. KS-003 built and tested (ks-stats.mjs: every roll-up figure on a hand-worked round, My Stats at 390/768/1280, hole screen taps saved at 390/1280; ks-player, ec-home, ec-compact, ec-contests, sc-compact, sc-lang still pass), preview green (its check rerun once after a browser-install hiccup on GitHub), published cd938d4, live check green. The preview branch ks-003 could not be deleted from here (remote refused); harmless. Next: KS-004 tour library and her calendar (HIGH).
- Dec 10 2026, 1:05 AM Central: no new Tell Kevin or help rows from Katie or her page. KS-004 built: tour library read from the public TAPPS 1A championship page and the TGA Legends Junior Tour page (3 Firecrawl page reads; the TJGT page read held no dates, its schedule is a separate site), data/katie/tour-events.json → backend/tourLibrary.js; My Events Calendar / Tour library / My tours / Add event. Tested (ks-cal.mjs: library checks, calendar logic, the tab at 390/768/1280; ks-player, ks-stats, ec-home, ec-compact, ec-contests still pass), preview green, published 55a7300, live check 80 ok / 0 FAIL. Next: KS-002 College tab (NORMAL), then KS-005 calendar link, KS-006, KS-007. Quiet hours: nothing sent; the morning report goes out on the first run after 6 AM.
- Dec 10 2026, 3:05 AM Central: no new Tell Kevin or help rows from Katie or her page; shared build agent not running. KS-002 built: data/katie/hardin-simmons.json from the plan doc, synced into block bbs-plyr1 (tests/local/ks-college-sync.mjs); course library read only (BBCourses: Live Oak and 13 of the 14 nearby courses are there). Tested (ks-college.mjs at 390/768/1280; ks-player, ks-stats, ks-cal, ec-home, ec-compact, ec-contests still pass), preview green, published 9b2743e, live check green. Next: KS-005 calendar link, then KS-006 prep card, KS-007 trophy case. Quiet hours: nothing sent; the morning report goes out on the first run after 6 AM.
