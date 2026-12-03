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

## Open items
(none yet)

## Waiting on Kevin
(none yet)

## Closed
(none yet)

## Dated reminders
(none)

## Seen, nothing to build (row ids kept so nothing is handled twice)
- S-001 · Dec 3 2026, 1:20 PM Central · LOGIN · Kevin Squyres (Tournament Chairman, board) · HelpRequests row eef24b0a-c469-4af2-87ce-7d7ddef3a0b6, sent Nov 24 · He wrote that he could not log in. Checked his own roster row for sterling-mga: it is active, has a GHIN number in digits, a last name that matches and an email on file, and his role is board admin, so last name + GHIN sign-in on /members should work (src/backend/mga.web.js, rosterLogin). Nothing was wrong with the row and nothing was changed. The request is older than the current sign-in screen and looks like Kevin's own test. The row is left at status "new" for Kevin to clear. Status: CLOSED, no build.
- Dec 3 2026 · Tell Kevin rows from Nov 14 (BoardChat 603e4699-967c-4b0f-aa7b-6738d46ac8c6, 057a697b-84a0-499e-b5f2-5ede4a551095, 7fb8f9d3-468a-4062-946d-4f56f9768f9c) · All three are Kevin's own tests of the Tell Kevin button. Nothing to build.
- Dec 3 2026, first run: no member-to-board messages in the last 3 days, no Tell Kevin rows in the Outbox, no membership requests waiting, and no Organizations row yet for the Sterling LGA or FGA.
