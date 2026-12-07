# Sterling Country Club queue

Written by the scheduled task "Birdie Board – Sterling Country Club agent" (set up by Kevin, Dec 3 2026).
It covers Sterling Country Club: the Sterling MGA, the Sterling LGA and the Sterling FGA.
The cloud build agent reads this file at the start of every run (see BUILD-AGENT.md, "Sterling Country Club queue").

How it works
- The Sterling agent reads what members, board members and the pro shop send through the site (Tell Kevin, help requests, messages to the board, membership requests) and writes an action plan here.
- Each item: id (S-001, S-002 …), date and time, who asked (name and role only), what they said in one line, what is wrong or wanted, the plan (files or screens, and what "done" looks like), urgency (URGENT = something that worked is broken for a member; NORMAL; IDEA), and status.
- Status: OPEN → BUILDING (build agent, with its run time) → LIVE (build agent, with the commit) → CLOSED (Sterling agent, after it has checked the live site and, where needed, Kevin has told the person).
- The build agent takes URGENT items before anything else and NORMAL items before the B128 list. IDEA items wait for Kevin.
- Items under "Waiting on Kevin" are not built until Kevin says so.

## Standing rule (Kevin, Dec 7 2026) — applies to every item and every message
- Sterling MGA members go straight to the Sterling MGA link (https://www.birdieboardsolutions.com/members?club=sterling-mga), never the Birdie Board Solutions home page, and log in with last name + GHIN number (no email + password). Any plan, help text, email or video for Sterling people follows this. Details: BUILD-AGENT.md, "STERLING MGA: NO BIRDIE BOARD SOLUTIONS FRONT DOOR".

## Open items
(none)

## Waiting on Kevin
- S-003 Tournament / Competition names (president: "switch the Tournament and Competition handicap verbiage"): it is not clear whether he wants the two names swapped everywhere (members page, How did I get this handicap, /board, printed sheets) or only on the home page. The numbers do not change either way. Recommendation: swap the names everywhere so one number has one name; Kevin to confirm with the president.
- Birthdate and 65th birthday (president, for later in the year, not for go-live): add Birthdate to My Account (the Members row already has a birthdate field), and 20 days before a member turns 65 send him an email offering to "Opt in" to the Gold tees. It sends email to members, so it waits for Kevin. Recommendation: build the Birthdate box now (member's own row only, not shown to others) and the email in the spring, with the board choosing the wording.
- S-002 follow-up (IDEA): a short address of the club's own, such as a Sterling MGA domain name, pointing at the link in S-002. It costs money and is set in Wix site settings, so only Kevin can choose it. Recommendation: hand out the S-002 link first; buy a domain only if members find the long address awkward. Kevin, Dec 5, 9:13 AM Central: long address for now, no domain. If one is bought later, forward it at the domain company (no masking) to the S-002 link; nothing on the site changes.


## Closed
- **S-004 · CLOSED Dec 6 2026** · MGA Business for the Sterling MGA: the Help tile is now "MGA Business"; in /board the board files monthly statements, agendas, minutes and other papers, each hidden until a board member turns Show to members on (Take down hides, nothing deleted), and the budget / actual against budget show only when the Treasurer turns them on. Built in 3dafdb3 and 39bbacd (src/backend/bizDocs.js, shownBizDocs returns only shown rows for the member's own group). Checked against the code and the "Site check" run on 36f86ab (success, contains both commits); biz-docs test passes. Kevin or the president to upload one statement and turn it on to try it.
- **S-005 · CLOSED Dec 6 2026** · Message the Board email: chatSend (src/backend/mga.web.js) now emails each member message to the group's boardInbox when set, else for the Sterling MGA to the email on Kevin's own member row; a failed email never blocks the message. Built in 6562966; checked against the code and the "Site check" run on 36f86ab (success). Kevin to send one real test message from a member account to confirm the email arrives.
- **S-002 · CLOSED Dec 5 2026** · Sterling MGA link https://www.birdieboardsolutions.com/members?club=sterling-mga: signed out shows the club logo and name with the sign-in pop-up, no Birdie Board Solutions logo picture; built in d7e092e (block bbs-clubland, test mem-clubland.mjs). Checked against the code and the "Site check" run on d9d682b (success). The site header strip itself still shows (needs the Wix editor); Kevin to open the link on his phone.
- **S-003 · CLOSED Dec 5 2026** · Sterling MGA home (All 2027 Events, Welcome with 3 news, Upcoming Event, My Handicap, My Season, menu with My Event Center): built in 96883bf (block bbs-sterhome, test mem-sterhome.mjs). Checked against the code and the "Site check" run on d9d682b (success). Tournament/Competition naming still waits on Kevin.

## Dated reminders
(none)

## Seen, nothing to build (row ids kept so nothing is handled twice)
- Dec 7 2026 · Kevin (live): Corky Tubb stays on the Sterling MGA roster as he is (Kevin: leave him on). His index stays at the Sep 22 number until the club's file has a good GHIN number for him. George Hernandez, George Stoeckert and Hector Valderrama are not MGA members: nothing to do.
- Dec 7 2026, about 9:10 AM Central · Kevin (live) sent the 2026 MGA Horse Race final results sheet (Nov 22: 1 John Camacho $400, 2 Larry Boortz $300, 3 Mike Poe $200, 4 John Olson $200, 5 Greg Chapman $100, 6 Mark Terry $100, 7th-24th $25 each, John Wood no show). Posted as the event's results sheet (Events 2ab04fc1, resultsPdf, the same field boardSetResultsPdf sets; file in Wix Media, header picture made smaller so it could be uploaded) and the event set to complete. The hole-by-hole knockout log and Results rows were not entered (the sheet has no holes); the event does not count for POY, so the money list is unchanged. The released field differs from who played: Camacho, Poe, Olson and Chapman in; Chesnutt, Dale Scott, Tony Hogg and Lashbrook out.
- Dec 7 2026, 8:50 AM Central · Kevin (live) sent the club's Dec 7 handicap directory (230 lines). Loaded the same way as backend importIndexes (mga.web.js): one new Handicaps row per roster member matched by GHIN number, source "pro shop CSV", asOf Dec 7 2026, the MGA Tournament Handicap (competitionHandicap, scores used) and any board adjustment carried over from each member's previous row. 226 loaded (186 changed, 39 the same, 1 first index), 0 failed; the previous rows (Sep 22 workbook) are kept. The hourly handicap job refreshes the unlocked Santa's Revenge entries (Dec 12) before Tuesday's noon lock. No code changed.
- S-001 · Dec 3 2026, 1:20 PM Central · LOGIN · Kevin Squyres (Tournament Chairman, board) · HelpRequests row eef24b0a-c469-4af2-87ce-7d7ddef3a0b6, sent Nov 24 · He wrote that he could not log in. Checked his own roster row for sterling-mga: it is active, has a GHIN number in digits, a last name that matches and an email on file, and his role is board admin, so last name + GHIN sign-in on /members should work (src/backend/mga.web.js, rosterLogin). Nothing was wrong with the row and nothing was changed. The request is older than the current sign-in screen and looks like Kevin's own test. The row is left at status "new" for Kevin to clear. Status: CLOSED, no build.
- Dec 3 2026 · Tell Kevin rows from Nov 14 (BoardChat 603e4699-967c-4b0f-aa7b-6738d46ac8c6, 057a697b-84a0-499e-b5f2-5ede4a551095, 7fb8f9d3-468a-4062-946d-4f56f9768f9c) · All three are Kevin's own tests of the Tell Kevin button. Nothing to build.
- Dec 3 2026, first run: no member-to-board messages in the last 3 days, no Tell Kevin rows in the Outbox, no membership requests waiting, and no Organizations row yet for the Sterling LGA or FGA.
