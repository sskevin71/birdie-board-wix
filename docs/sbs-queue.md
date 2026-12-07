# Signature Brand Strategies queue

Written by the scheduled task "Sheldra's site PM – Signature Brand Strategies" (set up by Kevin, Dec 6 2026).
It covers Sheldra's part of Birdie Board Solutions: the Signature Brand Strategies (SBS) client group (`signature-brand-strategies`, /signature-brand-strategies), the HFD Golf Classic (`hfd-golf-classic`, event `2027-hfd-golf-classic`, /hfd-golf-classic and its live board), and Sheldra's Consulting Desk (a private Claude page, being moved onto the live site in stages).
The cloud build agent reads this file every run, alongside docs/sterling-queue.md (see BUILD-AGENT.md, "Signature Brand Strategies queue").
The plan this queue follows is sections 5, 7 and 8 of the Claude doc "Build notes — Signature Brand Strategies, HFD Golf Classic & charity scramble pages" (https://claude.ai/artifact/48uLFpvHfZ7ZtJbrCjsayA).

PM setup: DONE Dec 7 2026 (8:41 AM Central run)

How it works
- The SBS PM reads what Sheldra, her clients and their pages send through the site (Tell Kevin, help requests) and comments on the Consulting Desk, and writes an action plan here.
- Each item: id (SBS-001 … for the live site, DESK-001 … for the Consulting Desk), date and time, who asked (name and role only), what they said in one line, what is wrong or wanted, the plan (files or screens, what "done" looks like, how to test), urgency (URGENT, HIGH, NORMAL, IDEA), and status.
- Status: OPEN → BUILDING (build agent, with its run time) → LIVE (build agent, with the commit) → CLOSED (SBS PM, after it has checked the live site).
- SBS-items and DESK-items that move desk parts onto the live site are built by the build agent. DESK-items that only change the Consulting Desk page are built by the SBS PM.
- Items under "Waiting on Kevin" are not built until Kevin says so.

## Open items

- **SBS-005 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · HIGH · Status: BUILDING (run 1435 Dec 7: piece 1 = consultantHome returns her clients (logo, next event, events count, status, admin names only); My Clients tile in bbs-cons1 shows a tile per client that opens it in My Event Center, or its own page (HFD). Next: the client screen inside the desk (Events + New event / Copy, Sponsors, Who's signed up, Money, Admins))**
  - PM note Dec 7 2026, 3:50 PM Central: plan re-checked against the code after SBS-004: `ownerSites`, `_gEv`, `_gMain`, `_orgStatus`, `_orgAdmins`, `groupAddEvent`, `groupCopyEvent`, `organizerSaveGroupAdmins` (board.web.js) and `consultantScope` / `requireConsultantFor` (owner.js) are all there. Two additions: (a) the 'My Clients' tile already drawn by bbs-cons1 on /signature-brand-strategies (and the bbs-consdesk tile in My Event Center) is what opens the new bbs-cons2 screen; (b) use `requireConsultantFor(orgId)` for every client-page call, and `consultantScope(wm).orgIds` for the list, rather than a new check.
  - What is wanted: her client icons, and inside each one that client's event setup and management.
  - Today: Kevin's Clients screen (`ownerSites` in board.web.js, block `bbs-cl1` in eventCenterApp.js) shows every client with logo, next event, status, admins and View as, owner only. Charity event setup exists (`drawCharityEdit`, block `bbs-ched1`), plus `groupAddEvent` and `groupCopyEvent`.
  - Plan:
    1. Backend `consultantClients()` (consultant or owner): the same row shape as `ownerSites` (id, title, kind, logoUrl, next event, events count, status, admins names only, page), filtered to the consultancy's clients (runBy). Reuse `_gEv`, `_gMain`, `_orgStatus`, `_orgAdmins`; admins' emails are returned only for View as (SBS-007) and never shown.
    2. Screen (new block `bbs-cons2`, opened from the My Clients tile): icon tiles, one per client, with its logo (or initials), name, next event date and a status pill; sorted by next event. A tile opens the client page: Events (each event's Set up / edit event, + New event via `groupAddEvent` from the charity preset, Copy last year via `groupCopyEvent`), Sponsors, Who's signed up and Money (the existing charity organizer tabs for that event, the same screens /hfd-golf-classic organizers get), Pages (link to the client's page, e.g. /hfd-golf-classic), Admins (names; add/remove through `organizerSaveGroupAdmins`, which must accept a consultant of that client).
    3. Every save goes through the existing group/charity calls, which accept her because of SBS-003; each is logged with `consultantAudit`.
  - Done when: with sample data (SBS with HFD and one more client), the consultant sees two client tiles, opens HFD, opens Set up / edit event, changes the course and saves; the change is saved and an audit row says it was the consultant; she cannot open a client of another consultancy (backend refuses, screen says so).
  - Test: tests/local/cons-clients.mjs (backend scope with mock rows + block render at 390/1280); site check.

- **SBS-006 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · HIGH · Status: OPEN (after SBS-005)**
  - What is wanted: Add client, and one generic client and event page so a new client does not need a hand-made Wix page.
  - Today: no Add client anywhere. Each client has its own Wix page made by hand (/hfd-golf-classic); the repo cannot make new Wix pages. charityGet/charitySave in src/backend/clients.web.js work on any event id.
  - Plan:
    1. Add client form (block `bbs-cons3`, from the Add client tile): client name, type (charity, corporate outing, other: a drop-down), logo upload, contact name (name only, no phone or email box), and the client's own admins (name + email, used only for their sign-in match; invites are not sent, they are held like Sheldra's until Kevin says send). Backend `consultantAddClient(form)` creates an Organizations row: id from the name (slug, unique), `settings.runBy` = her consultancy, `settings.adminList` = her + Kevin + the client admins (each with inviteStatus "hold - do not send until Kevin says"), the owner stamp (automatic, backend/data.js hook), `settings.hidden: true` (off Google), status "setup"; and one Events row from the charity preset (title "<client> golf tournament", status setup, no date, no prices). Logged with `consultantAudit`.
    2. Generic page: the site's existing /charity route if one exists, else one new Wix page "/charity" that Kevin makes once in the editor from the HFD page (Waiting on Kevin, added when this item starts if needed: the build agent cannot make Wix pages). Its page code reads `?event=<id>` (and `?client=<id>`) and loads charityApp.js with that event, the same as /hfd-golf-classic does with its fixed id; the client's brand through `eventBrand(eventId)` (SBS-001 code), falling back to its runBy consultancy's brand. noindex on the page. /hfd-golf-classic keeps working unchanged.
    3. The new client's tile (SBS-005) shows "Page: /charity?event=<id>".
  - Rules: no prices, no payments, nothing sent; hidden from Google; client admins see only their own client.
  - Done when: with sample data, Add client makes one Organizations row (runBy SBS, hidden, held invites) and one setup Events row, the client shows in My Clients, and /charity?event=<id> renders its page with its brand; /hfd-golf-classic unchanged.
  - Test: tests/local/cons-addclient.mjs (backend with mock rows: fields written, nothing else touched, duplicate names get a new slug, a non-consultant is refused) + page render test; site check adds /charity?event=2027-hfd-golf-classic once the page exists.

- **SBS-007 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · HIGH · Status: OPEN (after SBS-005)**
  - What is wanted: Sheldra can "View as" any admin of her own clients, to help them live.
  - Today: `ownerViewAs`, `ownerAsMyGroups`, `ownerAsGroupPage` are owner only; the view-as note is kept on Kevin's own Members row (`ownerViewSet`, `viewAsOf`), and the MGA pages are view-only while it is on. Group saves take a `viewingAs` argument and are saved as the signed-in member.
  - Plan:
    1. `consultantViewAs(a)`, `consultantAsMyGroups(a)`, `consultantAsGroupPage(a, orgId, eventId)` in board.web.js: allowed only when the person picked is on the adminList of one of her clients (check server-side: the email must be on that client's list, never just passed in), and never Kevin, another consultant, or anyone on the Sterling MGA roster. The group pages answer exactly as for that person (reuse `_myGroups(as)`, `_groupPage(orgId, eventId, as)`), restricted to her clients.
    2. The view-as note for a consultant lives on the consultancy row (`settings.consultantViews[wixMemberId] = { name, email, until }`, 12 hours) or a small ConsultantViews collection keyed by her member id; never on Kevin's row. Exit clears it.
    3. Anything saved while viewing is saved as Sheldra and logged with `consultantAudit(..., viewingAs)` ("Viewed as", every save). The "Viewing as" bar shows on every page she opens until Exit (same bar as Kevin's).
    4. Client admins she views as cannot see that she viewed unless the client has `showOwner` on (same rule as Kevin).
  - Done when: with sample data, the consultant views as the HFD organizer and sees exactly what that organizer sees; trying to view as a Sterling board member or a client of another consultancy is refused by the backend; a save while viewing writes the audit row with her as the actor.
  - Test: tests/local/cons-viewas.mjs; site check.

- **DESK-003 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · NORMAL · Status: OPEN (step 1 done by the SBS PM Dec 7 2026, 9:49 AM Central; step 2 ready for the build agent)**
  - What is wanted: the SBS brand and the full HFD packet move from the desk onto the live site, keeping the richer desk version where the two differ.
  - Source (desk database, read by the SBS PM): desk/brand (name, tagline "Strategic communications · Public relations · Events", colours #0b2e1c / #c49a52, full logo and mark files); events/hfd-2027 (about, cause, course, date and date note, edition, extras, features, field size, format, goal, inclusions, last year, sponsor intro, sponsors, sponsors note, tiers and tier note, sources); clients/hfd (stage, next step, key dates, notes; no contact details move). The desk says the 2027 date is Mon May 17 2027 at Sterling Country Club (Kevin, Nov 18); the build notes guessed Pine Forest. Fire Outreach of Houston, a 501(c)(3), hosts; proceeds go to the Houston Firefighters Protection Fund.
  - Plan:
    1. The SBS PM exports the desk records (no contact details: no emails, phones or addresses) into the repo as data files: data/sbs/brand.json, data/sbs/hfd-2027-packet.json, and the two logo files as data/sbs/sbs-logo-full.png and data/sbs/sbs-logo-mark.png. These files are the only source; nothing is typed into Wix by hand. DONE Dec 7 2026, 9:49 AM Central: data/sbs/brand.json, data/sbs/hfd-2027-packet.json (17 tiers, 14 past sponsors, 5 extras, 5 inclusions, 7 sources, plus the client notes; organizer list and all contact fields left out), data/sbs/sbs-logo-full.png and data/sbs/sbs-logo-mark.png (byte for byte from desk/brand), data/sbs/README.md. Exported from desk version 1796655244-c901 (desk/brand v1, events/hfd-2027 v5, clients/hfd v4). Note: the packet's `event.date` is 2027-05-17 and `event.course` Sterling Country Club (Kevin, Nov 18); the live HFD row may still say otherwise, and the sync fills only empty fields, so a different live date or course stays and goes to the run log for Kevin.
    2. Build agent: a repo-side sync, run by the publish workflow like the site's other data loads (or a one-time step in .github/workflows that the build agent adds), that fills only empty or poorer fields: SBS row `settings.home` tagline and colours where empty, `logoUrl` already set (keep); HFD `Events.gameSettings.charity` tiers (17 with prices), past sponsors (14), extras, inclusions and sources where the live copy has fewer. Never overwrite something Sheldra or Kevin entered on the live site; write a line per field changed to the run log. Logos go up through the existing upload path (groupUploadImage / the media upload the site uses), not by hand.
    3. Prices in the packet are the client's sponsor prices (Sheldra's), not Birdie Board Solutions prices; they show only to organizers until Sheldra opens them.
  - Rules: data reaches Wix only through the repo's own sync path; no contact details in the repo; nothing sent; nothing paid.
  - Done when: the HFD organizer page shows the desk's 17 tiers and 14 past sponsors and the SBS home its tagline and colours, and the desk copy is unchanged.
  - Test: tests/local/desk-sync.mjs (merge rules: empty filled, richer list wins, live edits kept, no contact fields); site check on /hfd-golf-classic and /signature-brand-strategies.

- **DESK-004 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · NORMAL · Status: OPEN (after SBS-004 and DESK-003; built by the build agent)**
  - What is wanted: the desk's Library (consultants only), sponsor packets and outreach list, proposals and pipeline onto her home, in that order.
  - Plan (each its own step, each from the desk's own code and data, each behind SBS-003's consultant check):
    1. Library: a new collection (or set of collections) for clubs, courses, tournaments, sponsors; read only through a backend call that answers consultants and Kevin only; never public, never in the site's sitemap. The Library rows (and every contact in them) go from the desk to Wix through a sync the build agent writes that reads the desk export the SBS PM places outside the repo (Library contacts never go in the repo). How that export travels needs Kevin (added to Waiting on Kevin when this step starts). Screen: the desk's search, filters and tabs (`V.library`).
    2. Sponsor packets and outreach list: the desk's packet library (desk/packets tiers) as presets for any client event's Levels tile; the outreach list from the Library's sponsors (no sending from the site).
    3. Proposals: the desk's proposal builder (`V.proposal`) on each client page (SBS-005), saved as drafts; nothing sent.
    4. Pipeline: the desk's 8 stages (`V.pipeline`) as a My Clients view.
  - Rules: no messages sent from any of these; client pages off Google; the desk stays up until each part is live.

## Waiting on Kevin

- **K-SBS-1 · Sheldra's sign-in for the live site.** ANSWERED by Kevin, Dec 7 2026 (~10 AM Central): she signs in with her own email (the same one already on the SBS and HFD admin lists, kept out of this repo) and sets her own password. Checked Dec 7: a site member account with that email already exists (member id c88fbb57-4e91-464e-bf69-4e0540831895, created Nov 19 2026), so SBS-003 can add her to `settings.consultants` on the SBS row by that member id once SBS-003 is built. Still on hold: sending her admin invite (Kevin has not said "send"); with her account already made she may not need it.
- **K-SBS-2 · Home page Log In routing (SBS-004 step 4).** Not buildable as planned: a Custom Code snippet can only call /_functions, which cannot tell who is signed in (build agent, Dec 7). Today Sheldra signs in and taps the 'Signature Brand Strategies desk' tile at the top of My Event Center. Recommend: leave it that way; nothing for you to paste.
- **K-SBS-3 · Share the Consulting Desk with Sheldra.** Only you can share it. Kevin asked how (Dec 7); steps sent: Share on the desk, add her email, Their access: Editor, Invite. She needs a Claude account with the same email. Recommend: share it with her now (edit access) and keep it until each part is live on the site.
- **K-SBS-4 · Sheldra's open questions (section 5).** On the desk you answered these on Nov 19: Sheldra sets the sponsor list, entry fee and field size, tier and title prices, payment methods and her own fee herself; Fire Outreach of Houston is a 501(c)(3); how money is collected is hers to set up. Still open: the fundraising goal and the tech fee. Recommend: close this unless you want to set those two; nothing is built on them.
- **K-SBS-5 · Does SBS join the Marketing Director's portfolio?** Asked Nov 19. Recommend: decide when Sheldra's home is live (SBS-004); nothing waits on it now.
- **K-SBS-6 · HFD organizer contact for pilot P3 (around Mon May 17, 2027).** If there is no contact by Feb 15, 2027, P3 moves to the Go Tejano event (Mon May 3, 2027). Reminder set for Feb 1, 2027 (Dated reminders).
- **K-SBS-7 · Hide the site header strip on SBS pages too?** Needs you in the Wix editor. Recommend: leave it, same as Sterling (the logo is already out front).

## Closed

- **SBS-008** (NORMAL, check, LIVE 4799852) · CLOSED Dec 7 2026, 3:50 PM Central by the SBS PM: the site check now taps the header Log In at 390 on /signature-brand-strategies and /hfd-golf-classic; Site check runs 47925115077 and 47925127142 (3:38 PM Central) both print 'ok login … sign-in box opened', no 401/403. The Dec 3 sign-in warning no longer shows on SBS or HFD.
- **SBS-004** (HIGH, LIVE eaa2786 + 37a19ab) · CLOSED Dec 7 2026, 3:50 PM Central by the SBS PM: consultantHome / consultantDesk in clients.web.js (owner or a consultant of that consultancy only); /signature-brand-strategies shows the desk bar (block bbs-cons1: My Clients, Add client, Library coming, My Events, Tell Kevin) only to Sheldra and Kevin; My Event Center shows her a 'Signature Brand Strategies desk' tile (bbs-consdesk). Both blocks are in the site check's BLOCKS list; signed-out SBS page ok at 390 and 1280 (3:38 PM check). Step 4 (home-page Log In routing) not built: see K-SBS-2.
- **SBS-003** (HIGH, LIVE 925fe12) · CLOSED Dec 7 2026, 3:50 PM Central by the SBS PM: src/backend/consultant.js (pure rules) plus consultantScope / requireConsultantFor / consultantAudit in owner.js; an extra yes only in _gRole, organizerGate, _adminOrgIds and clients.web.js isOrgAdmin; Kevin's owner checks unchanged. The SBS row's settings.consultants holds one entry, Sheldra (checked read-only with the Wix connector). tests/local/consultant-scope.mjs passes.

- **DESK-005** (NORMAL, built by the SBS PM) · CLOSED Dec 7 2026 · published as desk version 1796655244-c901 (repo 6bb2880): in dark mode the gold link buttons ("+ New client call" and the rest) were gold text on gold; they now keep dark text (about 7:1 contrast) in light and dark. Found during the DESK-001 test run; tested the same way.
- **DESK-001** (URGENT, built by the SBS PM) · CLOSED Dec 7 2026 · published as desk version 1796655139-0946 (repo de2b8d1): the desk header shows Signature Brand Strategies' full logo from desk/brand (mark as fallback) on a light chip in SBS green and gold, with no "Your consulting company" placeholder before it loads; the foot reads "Powered by Birdie Board Solutions". Tested 390/1280, light/dark, owner/guest/no database, all 28 routes: no errors, no sideways scroll.
- **DESK-002** (NORMAL, check) · CLOSED Dec 7 2026 by the SBS PM: every Nov 19 sprint claim is present in the desk code (sponsor packets and sign-up, payments placeholder, registration with prepaid extras and donation meter, check-in and teams, leaderboard, scorecard and results, photos and recap with thank-you drafts, proposals, money board, Clubhouse TV, research Library), and each view opened without errors in the local harness with sample data (owner, guest, no database; 390/1280; light/dark). Overlaps with the live site: sponsor levels and sponsors, Extras and Donations, check-in, and the live board are already on the HFD pages; photos and recap, proposals, money board, TV mode, pipeline and the Library are desk only. DESK-004's order (Library, sponsor packets and outreach, proposals, pipeline) stands; photos/recap and TV mode for charity events are left for later (not in Kevin's plan). One display bug found: DESK-005.
- **SBS-001** (URGENT, LIVE b997b72) · CLOSED Dec 7 2026 by the SBS PM: SBS logo large at the top and "Powered by Birdie Board Solutions" at the foot on /signature-brand-strategies, /hfd-golf-classic and the HFD live board (clientBrand.js, block bbs-cbrand); the Dec 7 8:36 AM site check passes all three (the credit is a required marker).
- **SBS-002** (NORMAL, LIVE 586a1f3) · CLOSED Dec 7 2026 by the SBS PM: Contact on Edit my page is a 3-row box and the home keeps its line breaks (clientApp.js #f-contactLine; test ho-contact.mjs).

## Dated reminders

- 2027-02-01 · Tell Kevin: the HFD organizer contact for pilot P3 is needed by Feb 15, 2027, or P3 moves to the Go Tejano event (Mon May 3, 2027). (K-SBS-6) · not yet told

## Checks (section 5)

- Dec 7 2026: B104-c (charity pages without Rooms and Who's going, with sponsor levels, sponsors and logo upload; HFD under SBS): done in the website repo (`_gIsCharity` returns the charity view; HFD runBy SBS). Only bb_app-1's board still lists it. Nothing to build.
- Dec 7 2026: Sterling board members no longer see SBS: the Dec 3 fix is in the code (`organizerGate` gives Sterling board officers `sterlingOnly` with only the groups whose admin list has their email; `_gateAs` for view-as the same). OK.
- Dec 7 2026: signed-out Log In on /signature-brand-strategies: not checkable from the code; the site check does not tap Log In. Became SBS-008.
- Dec 7 2026, newest site check (run 47843912988, 8:36 AM Central): /signature-brand-strategies, /hfd-golf-classic and /scorecards?event=2027-hfd-golf-classic ok at 390 and 1280 (long-screen warnings only, the same fixed embed height every client page has).

## Handled rows

- Run Dec 7 2026, 3:47 PM Central: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: none. Desk comments: none. Desk version unchanged (1796655244-c901). Site checks 47925115077 / 47925127142 (3:38 PM): SBS and HFD ok at 390 and 1280, login ok. Closed SBS-003, SBS-004, SBS-008.

- Run Dec 7 2026, 9:48 AM Central: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: none. Desk comments: none. Desk version unchanged (1796655244-c901). Site check (publish run 47851584461): SBS, HFD and HFD scorecards ok at 390 and 1280.
- Run Dec 7 2026, 8:47 AM Central: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: none (newest rows Nov 24). Desk comments: none. Desk version unchanged before publish (1795714850-12d0).
- Run Dec 7 2026, 8:41 AM Central: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: none from Sheldra, SBS, HFD or their pages. Desk comments: none.

