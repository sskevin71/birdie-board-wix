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
- **S-002 · Dec 5 2026, 8:55 AM Central · REQUEST, ordered by Kevin (approved, build it) · NORMAL · Status: OPEN** (Kevin, 9:13 AM Central: "Get to work now. Run."; build agent started by hand at 9:13 AM)
  - Who: Kevin Squyres (owner of Birdie Board Solutions; Tournament Chairman, Sterling MGA board).
  - What he said: give the Sterling MGA members one link of their own; it should open the Sterling MGA home page (the page the "MGA Home" tile opens, /members, not the board's Admin page /board), carry the Sterling MGA's name and logo instead of the Birdie Board Solutions logo, and when the person is not signed in, show a sign-in pop-up over that page.
  - Today: /members is the Sterling MGA page, but signed out it shows a plain "Member Log In" card (renderLogin in src/public/membersApp.js) under the site's Birdie Board Solutions header, and the Birdie Board Solutions mark sits at the foot of the app (block bbs-footlast). The club logo only appears after sign-in (getDashboard returns org.logoUrl). The home page's own Log In button also sends non-MGA clients to /members, so /members cannot simply turn Sterling for everyone.
  - The link to give members: **https://www.birdieboardsolutions.com/members?club=sterling-mga** (no new Wix page is needed; a new page or a router would need the Wix editor). It must keep working with the personal sign-in links (?ln=&gh= prefill) and with ?view= / ?event=.
  - Plan:
    1. src/pages/Members.r4pxi.js: read wixLocation.query.club. Only ids starting "sterling-" count; anything else is ignored. Send it in the 'init' message as `club`. Add a public backend call (mga.web.js, e.g. `clubBrand(orgId)`, also in ALLOWED) that returns only title, logoUrl, primaryColor, accentColor of that Organizations row (sterling-mga today: "Sterling Country Club MGA", its logo, #1F3A2B, #C9A227) and nothing else. In branded mode set the browser tab title to "Sterling Country Club MGA" and the link-preview image to the club logo with wix-seo-frontend, so a texted link shows the Sterling logo. Hide the site header (the Birdie Board Solutions logo strip) on this page in branded mode from page code; find the header element's id first. If page code cannot hide it, say so in the run log and put it under Waiting on Kevin (it would need the editor).
    2. src/public/membersApp.js (new block, e.g. bbs-clubland; decode and encode with tests/local/codec.mjs): branded mode is on when init carries club=sterling-mga OR the signed-in member belongs to sterling-mga. Top of every screen: the club logo and "Sterling Country Club MGA" in the club colours. In branded mode the Birdie Board Solutions logo does not show anywhere on the page (bbs-footlast mark hidden); one small plain-text line "Powered by Birdie Board Solutions" at the foot and the legal footer text stay.
    3. Signed out in branded mode: the Sterling MGA home page shows behind (logo, name, a one-line welcome) with a sign-in pop-up on top: "Member Log In", Last name, GHIN number, the first-time email box, Log In, "Having trouble logging in?" and the "Not a Sterling MGA member?" button, all keeping the ids and doLogin they have now (prefill still fills them). The pop-up can be closed; closing it leaves a "Log In" button on the page that opens it again. After a good sign-in the pop-up closes and the member's home loads.
    4. Not changed: /members with no club in the address (non-MGA clients see today's screen), /board, the sign-in rules in rosterLogin.
  - Done when: on a phone (390 x 844) and desktop (1280 x 800), the link above, signed out, shows the Sterling logo and name with the sign-in pop-up and no Birdie Board Solutions logo; signing in lands on the member's Sterling MGA home with the club header; /members with no club looks as it does today; the tab title reads "Sterling Country Club MGA".
  - Test: a new tests/local/mem-clubland.mjs on the members harness (mem-mocks.js): signed out with club → pop-up visible, logo img is the club logo, no img with alt "Birdie Board Solutions"; signed in Sterling → club header, no pop-up; no club, signed out → today's login card; prefill still fills both fields. Then the "Site check" workflow on preview and live.

## Waiting on Kevin
- S-002 follow-up (IDEA): a short address of the club's own, such as a Sterling MGA domain name, pointing at the link in S-002. It costs money and is set in Wix site settings, so only Kevin can choose it. Recommendation: hand out the S-002 link first; buy a domain only if members find the long address awkward. Kevin, Dec 5, 9:13 AM Central: long address for now, no domain. If one is bought later, forward it at the domain company (no masking) to the S-002 link; nothing on the site changes.

## Closed
(none yet)

## Dated reminders
(none)

## Seen, nothing to build (row ids kept so nothing is handled twice)
- S-001 · Dec 3 2026, 1:20 PM Central · LOGIN · Kevin Squyres (Tournament Chairman, board) · HelpRequests row eef24b0a-c469-4af2-87ce-7d7ddef3a0b6, sent Nov 24 · He wrote that he could not log in. Checked his own roster row for sterling-mga: it is active, has a GHIN number in digits, a last name that matches and an email on file, and his role is board admin, so last name + GHIN sign-in on /members should work (src/backend/mga.web.js, rosterLogin). Nothing was wrong with the row and nothing was changed. The request is older than the current sign-in screen and looks like Kevin's own test. The row is left at status "new" for Kevin to clear. Status: CLOSED, no build.
- Dec 3 2026 · Tell Kevin rows from Nov 14 (BoardChat 603e4699-967c-4b0f-aa7b-6738d46ac8c6, 057a697b-84a0-499e-b5f2-5ede4a551095, 7fb8f9d3-468a-4062-946d-4f56f9768f9c) · All three are Kevin's own tests of the Tell Kevin button. Nothing to build.
- Dec 3 2026, first run: no member-to-board messages in the last 3 days, no Tell Kevin rows in the Outbox, no membership requests waiting, and no Organizations row yet for the Sterling LGA or FGA.
