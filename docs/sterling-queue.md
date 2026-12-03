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

## Dated reminders
- 2027-01-01: Scott Villarreal's term as Treasurer ends (Kevin, Dec 3 2026: "We'll remove Scott's access January 1st. He'll then just drop to My Events and MGA only."). On or after this date tell Kevin it is time to take Scott off the MGA admin side (his roster row: role back to member, board title and board areas cleared). Do not change it yourself. Until then all eight board members keep full access (Kevin: "role limits are fine"). Status: not told yet.

## Open items
(none yet)

## Waiting on Kevin
(none yet)

## Closed
(none yet)
