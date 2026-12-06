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
- **S-004 · Dec 5 2026, 9:36 AM Central · REQUEST, ordered by Kevin (approved, build it) · NORMAL · Status: LIVE (build agent): budget part LIVE 3dafdb3 as P1 item 7 (MGA Business tile on the Sterling MGA home, budget and actual against budget shown only when a board member turns Show to members on in /board → Treasurer → Budget); documents part LIVE 39bbacd (run 2026-12-05 2036): /board ☰ menu → MGA Business files monthly statements (money area), meeting agendas, meeting minutes (a file, a link, or a meeting's final minutes) and other documents (minutes area), each hidden until Show to members, Take down hides it (nothing deleted); MoneyBook rows kind bizdoc; members' MGA Business lists only shown documents by section and year (mgaBusiness, src/backend/bizDocs.js). Tests biz-docs.mjs, board-bizdoc.mjs, mem-biz.mjs. Statements stay a separate upload: the Treasurer's P&L lines are still board-only** (after S-003)
  - Who: the Sterling MGA president, passed on and ordered by Kevin Squyres (owner; Tournament Chairman, board).
  - What they want: the Help tile on the Sterling MGA home becomes "MGA Business", where members can read the yearly budget, actual against budget and the meeting minutes, so they see what the board discusses and where their money goes. On the board side, the board uploads meeting agendas, monthly statements and the like, so nothing lives on a memory stick and it carries over when the board changes. Help for members goes through Message the Board.
  - Today: the board already keeps agendas and minutes (Minutes rows, block bbs-evmin, boardEventMinutes and related calls in board.web.js) and the budget (MoneyBook kind budget, block bbs-budget, boardBudget). Members cannot see any of it; there is no place for a monthly statement file.
  - Plan:
    1. /board (src/public/mgaBoardApp.js, new block e.g. bbs-biz): an "MGA Business" part with sections Budget, Actual vs budget, Monthly statements, Meeting agendas, Meeting minutes. Upload a file (PDF, Word, Excel, picture) or link an existing Minutes row / budget year; title, date, year. Each document has a "Show to members" switch that starts OFF; nothing is shown to members until a board member turns it on. Who may upload or switch: the same people who may change Minutes or Treasurer today (boardAreas), through admin() / _vaNoWrite. Files stay on their row; nothing is deleted ("Take down" sets it hidden).
    2. Backend: a new collection or kind (e.g. BusinessDocs: organizationId, section, title, date, year, fileUrl, minutesId, budgetYear, showMembers, by, at) with board save calls in board.web.js and one member read call in mga.web.js that returns only rows with showMembers true for the member's own organization.
    3. /members (Sterling MGA only): the Help tile becomes an "MGA Business" tile (same icon set) opening a screen grouped by section and year, newest first, each document opening or downloading; final minutes shown read-only; budget and actual vs budget as plain tables when they come from MoneyBook. The Message the Board tile stays as it is.
  - Done when: a board member uploads a statement and turns Show to members on; a signed-in Sterling MGA member sees it under MGA Business; a document left off is not returned by the backend at all; other clients keep their Help tile.
  - Test: tests/local/board-biz.mjs (upload, switch, gate by boardAreas, View As cannot save) and tests/local/mem-biz.mjs (only shown documents, grouped by year). Then the "Site check" workflow.

- **S-005 · Dec 5 2026, 9:36 AM Central · REQUEST, ordered by Kevin · NORMAL · Status: OPEN, needs one thing from Kevin first (see Waiting on Kevin)**
  - Who: the Sterling MGA president, passed on by Kevin Squyres.
  - What they want: every Message the Board message from a member also arrives by email at the Sterling MGA's own club inbox (a Gmail address given in the president's notes).
  - Today: chatSend in src/backend/mga.web.js saves a BoardChat row and tries a text to board members; no email goes out.
  - Plan: in chatSend, after the row is saved, send one email (sendEmail in src/backend/messageCenter.js) to the address in a new field boardInbox on the member's Organizations row: subject "MGA message from <member name>", the text, and a link to /board chat. Never block or fail the message if the email fails; no email when boardInbox is empty; only Sterling MGA has the field today. Do not put the address in code or in this file.
  - Done when: a test member's message saves as today and one email goes to the inbox on the row; with no boardInbox nothing is sent.
  - Test: extend the chat test with a mock sendEmail; then one real message from Kevin's own account after the field is set.

## Waiting on Kevin
- S-005: the club inbox address must be put on the sterling-mga Organizations row (field boardInbox) before the email can go out. The address is in the president's notes Kevin uploaded on Dec 5; it is kept out of this file and out of commits. Recommendation: Kevin tells the build agent the address in its chat, or sets the field in the Wix CMS.
- S-003 Tournament / Competition names (president: "switch the Tournament and Competition handicap verbiage"): it is not clear whether he wants the two names swapped everywhere (members page, How did I get this handicap, /board, printed sheets) or only on the home page. The numbers do not change either way. Recommendation: swap the names everywhere so one number has one name; Kevin to confirm with the president.
- Birthdate and 65th birthday (president, for later in the year, not for go-live): add Birthdate to My Account (the Members row already has a birthdate field), and 20 days before a member turns 65 send him an email offering to "Opt in" to the Gold tees. It sends email to members, so it waits for Kevin. Recommendation: build the Birthdate box now (member's own row only, not shown to others) and the email in the spring, with the board choosing the wording.
- S-002 follow-up (IDEA): a short address of the club's own, such as a Sterling MGA domain name, pointing at the link in S-002. It costs money and is set in Wix site settings, so only Kevin can choose it. Recommendation: hand out the S-002 link first; buy a domain only if members find the long address awkward. Kevin, Dec 5, 9:13 AM Central: long address for now, no domain. If one is bought later, forward it at the domain company (no masking) to the S-002 link; nothing on the site changes.

## Closed
- **S-002 · CLOSED Dec 5 2026** · Sterling MGA link https://www.birdieboardsolutions.com/members?club=sterling-mga: signed out shows the club logo and name with the sign-in pop-up, no Birdie Board Solutions logo picture; built in d7e092e (block bbs-clubland, test mem-clubland.mjs). Checked against the code and the "Site check" run on d9d682b (success). The site header strip itself still shows (needs the Wix editor); Kevin to open the link on his phone.
- **S-003 · CLOSED Dec 5 2026** · Sterling MGA home (All 2027 Events, Welcome with 3 news, Upcoming Event, My Handicap, My Season, menu with My Event Center): built in 96883bf (block bbs-sterhome, test mem-sterhome.mjs). Checked against the code and the "Site check" run on d9d682b (success). Tournament/Competition naming still waits on Kevin.

## Dated reminders
(none)

## Seen, nothing to build (row ids kept so nothing is handled twice)
- S-001 · Dec 3 2026, 1:20 PM Central · LOGIN · Kevin Squyres (Tournament Chairman, board) · HelpRequests row eef24b0a-c469-4af2-87ce-7d7ddef3a0b6, sent Nov 24 · He wrote that he could not log in. Checked his own roster row for sterling-mga: it is active, has a GHIN number in digits, a last name that matches and an email on file, and his role is board admin, so last name + GHIN sign-in on /members should work (src/backend/mga.web.js, rosterLogin). Nothing was wrong with the row and nothing was changed. The request is older than the current sign-in screen and looks like Kevin's own test. The row is left at status "new" for Kevin to clear. Status: CLOSED, no build.
- Dec 3 2026 · Tell Kevin rows from Nov 14 (BoardChat 603e4699-967c-4b0f-aa7b-6738d46ac8c6, 057a697b-84a0-499e-b5f2-5ede4a551095, 7fb8f9d3-468a-4062-946d-4f56f9768f9c) · All three are Kevin's own tests of the Tell Kevin button. Nothing to build.
- Dec 3 2026, first run: no member-to-board messages in the last 3 days, no Tell Kevin rows in the Outbox, no membership requests waiting, and no Organizations row yet for the Sterling LGA or FGA.
