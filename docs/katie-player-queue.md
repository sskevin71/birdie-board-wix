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

- **KS-002 · Dec 9 2026 · Kevin's plan (College tab) · NORMAL · Status: OPEN**
  - Wanted: the Hardin-Simmons tile on the College tab: NCAA Division III, American Southwest Conference, Abilene; coaches (to confirm on hsuathletics.com); home course Live Oak Golf Club (par 71, one middle tee 6,508 yds, 71.4 / 131); Tommy Hale Short Game Center; planned clubhouse (to confirm built); 2025–26 results; Clippd ranking (Dec 2025 snapshot); the 10 courses around Abilene.
  - Plan: facts from the plan doc only, in data/katie/hardin-simmons.json; every "confirm" in the doc shows "to confirm". Course list as library entries the stats round (KS-003) can open.
  - Done when: the tile opens the summary; nothing stated beyond the doc.
  - Test: sample-data run, data file vs screen.

- **KS-004 · Dec 9 2026 · Kevin's plan (build step 3) · HIGH · Status: OPEN**
  - Wanted: one calendar for every tour. Setup: she ticks her tours (TAPPS, Legends Junior Tour / TGA, Southern Texas PGA, Northern Texas PGA, AJGA, TJGT, Hurricane / PKB). A tour library of events (name, dates, host course, city, entry open / close, practice-round date, links to pairings, hard card, leaderboard). "I'm in" puts an event on her calendar; entry dates show as reminders. Manual add with the course type-ahead. "Open in tour app" and "Leaderboard" buttons on each event.
  - Plan: the library is repo data, data/katie/tour-events.json (one file per tour if large), shown on My Events. Filling it from the tours' public schedule pages is a separate scheduled reader Kevin sets up (see Waiting on Kevin); until then the file holds only events the plan doc names, dates "to confirm" where not stated (e.g. TAPPS 1A/2A state Apr 19–20 2027, Cottonwood Creek, Waco).
  - Done when: tick tours, see their events, tap "I'm in", the event shows on her calendar with its buttons; manual add works.
  - Test: sample-data run of setup, "I'm in" and manual add.

- **KS-005 · Dec 9 2026 · Kevin's plan (calendar link, change flags) · NORMAL · Status: OPEN**
  - Wanted: her calendar as a subscription link she adds once to her phone or Google calendar; events that changed (date moved, pairings or tee times posted) flagged on her page.
  - Plan: an .ics feed from a /_functions endpoint for her "I'm in" events, behind an unguessable per-person link; a "changed" flag when the library entry differs from what she last saw.
  - Done when: the feed opens in a calendar app with her events; a changed sample event shows the flag.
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
- The tour-schedule reader (KS-004): a separate scheduled task that reads the tours' public schedule pages and updates data/katie/. Kevin sets it up if he wants it.
- Approval to build: the dedicated Katie player page agent builds KS-items under Kevin's Dec 8 "Go" (BUILD-AGENT.md, "Katie Schaefer player page queue (… dedicated agent)"); the shared build agent does not. If Kevin did not mean that, say so and the agent stops.

## Closed
- KS-003 · LIVE cd938d4 (Dec 9 2026, about 11:40 PM Central, live site check 80 ok / 0 FAIL): stats round. With "Everything" on, the hole-by-hole screen (Play a round now and event scoring, for everybody) adds Approach (Green, Short, Long, Left, Right, Bunker), Up and down and Sand save (Yes / No), a First putt length drop-down, and Bunker L / R, Penalty and OB on the tee shot. My Stats on her player page shows her own stats rounds rolled up: scoring average, fairways, greens in regulation, scrambling, sand saves, putts per round and per GIR, 3-putts, penalty strokes, par 3/4/5 averages, miss tendencies, and Trends by month, course and event, plus a Rounds list and a Start a stats round button. Not yet: the optional club and approach distance taps; her event rounds (Entries) in the roll-up; Kevin seeing her numbers (today each signed-in player sees only her own).
- KS-001 · LIVE e5eb89f (Dec 9 2026, about 9:55 PM Central, site check green): player page shell, block bbs-plyr1 in My Event Center: her group screen opens with a Katie Schaefer player card and four tabs (My Events, My Stats, Trophy Case, College with the Hardin-Simmons basics); any Organizations row of type "player" gets it too.

## Run log
- Dec 9 2026, 9:05 PM Central: KS-001 built, tested (ks-player.mjs at 390/768/1280; ec-home, ec-compact, ec-contests still pass), preview green, published e5eb89f, live check green. Next: KS-003 stats round (HIGH), then KS-004.
- Dec 9 2026, 11:05 PM Central: no new Tell Kevin or help rows from Katie or her page. KS-003 built and tested (ks-stats.mjs: every roll-up figure on a hand-worked round, My Stats at 390/768/1280, hole screen taps saved at 390/1280; ks-player, ec-home, ec-compact, ec-contests, sc-compact, sc-lang still pass), preview green (its check rerun once after a browser-install hiccup on GitHub), published cd938d4, live check green. The preview branch ks-003 could not be deleted from here (remote refused); harmless. Next: KS-004 tour library and her calendar (HIGH).
