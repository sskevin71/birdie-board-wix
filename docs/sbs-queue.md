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

- **SBS-003 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (build notes section 8) · HIGH · Status: OPEN**
  - Who: Kevin Squyres (owner), for Sheldra (Signature Brand Strategies).
  - What is wanted: a consultant role, so Sheldra (and later anyone else at SBS) can run her own clients without being the platform owner.
  - Today: every owner tool is locked to Kevin's Wix member id (`_ownerOnly` in src/backend/board.web.js ~2608, `PLATFORM_OWNER_ID` / `isPlatformOwner` in src/backend/owner.js). Group admin rights come from `settings.adminList` emails (`_gRole`, `_adminOrgIds`, `organizerGate`). The SBS and HFD rows each list Kevin and Sheldra (Sheldra's invite on hold). HFD has `settings.runBy: signature-brand-strategies`; `_gEventsFor` already shows run-by events under SBS. Neither row has `settings.consultants`.
  - Plan:
    1. New backend module src/backend/consultant.js: `consultantOf(wm)` reads the signed-in member (`currentMember.getMember()`), finds every Organizations row whose `settings.consultants` lists that Wix member id (match on `wixMemberId` only; name and email are display only) and returns `{ consultancyId, name }` or null. `consultantClients(consultancyId)` returns the ids of every Organizations row whose `settings.runBy` equals the consultancy id, plus the consultancy itself. `requireConsultantFor(orgId)` throws "Consultants of this client only." unless the signed-in member is the owner or a consultant whose client list holds orgId. Cache per request only.
    2. Wire it in as an extra yes, never a no: in `_gRole` a consultant of the group (or of its runBy consultancy) is 'admin'; in `organizerGate`/`_adminOrgIds` her client ids are added to `orgIds`; in clients.web.js (`clientHomeSave`, `charitySave`, `storeCanEdit` scope) and the charity Set up / edit event saves the same check. Kevin's paths (`me.owner`, `_ownerOnly`) are untouched.
    3. `settings.consultants` shape: `[{ wixMemberId, name, addedAt }]` on the SBS row only (no email stored there). Writing Sheldra's entry needs her Wix member id, which waits on Kevin (see Waiting on Kevin i); until then the role exists but nobody holds it. The build agent does not add her.
    4. Audit: a consultant's writes on a client go to OwnerAudit through a new `consultantAudit(action, orgId, detail, viewingAs)` (same row shape, plus `actorMemberId`, `actorName`, `actorRole: 'consultant'`), so Kevin's owner log shows them.
  - Rules: every check in backend code against the signed-in member; a consultant sees and changes only groups whose `settings.runBy` is her consultancy, plus the consultancy itself; never Sterling or any other client; Kevin's owner powers unchanged; one login per person.
  - Done when: with sample data, a member listed in SBS `settings.consultants` gets 'admin' on SBS and HFD and nothing on Sterling MGA, Cox Classic, Willett 2-Man or Le Triomphe; a member not listed gets exactly what they get today; Kevin gets exactly what he gets today.
  - Test: tests/local/consultant-scope.mjs (mock wix-data rows: SBS with one consultant, HFD runBy SBS, a third client runBy SBS, Sterling MGA, Cox Classic; check `_gRole`, `_adminOrgIds`, `requireConsultantFor`, clientHomeSave and charitySave for owner, consultant, plain SBS admin, Sterling board member, stranger). Then the site check (signed-out pages unchanged).

- **SBS-004 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · HIGH · Status: OPEN (after SBS-003)**
  - What is wanted: Sheldra signs in and lands on her own SBS home, set up like Kevin's owner view but for her clients only.
  - Today: /signature-brand-strategies shows the SBS client home (HOME_HTML in src/public/clientApp.js, page src/pages/Signature Brand Strategies.emu26.js) with the SBS logo out front (SBS-001). My Event Center (/dashboard, src/public/eventCenterApp.js) is where a signed-in admin lands; the home page's Log In routing is in Wix custom code, not the repo.
  - Plan:
    1. New backend call `consultantHome()` (Permissions.SiteMember; uses SBS-003's check): returns the consultancy's brand (title, logo, two colours, same four fields clubBrand gives), her client count, the next three events across her clients (title, date, course, status only) and open help requests count for her clients. Nothing else.
    2. On /signature-brand-strategies, when `consultantHome()` answers (signed-in consultant or Kevin), draw a consultant bar above the public home: tiles My Clients (SBS-005), Add client (SBS-006), My Events (her clients' events, newest first, each opening Set up / edit event), Library (DESK-004, a "coming" tile until then), Tell Kevin (the site's existing Tell Kevin). New block id `bbs-cons1` in HOME_HTML; add it to tests/smoke.mjs BLOCKS. Signed out or not a consultant: page exactly as today.
    3. My Event Center: a consultant who opens /dashboard sees a "Signature Brand Strategies desk" tile at the top that opens /signature-brand-strategies (eventCenterApp.js; owner screens unchanged).
    4. Log In routing: the build agent writes docs/custom-code/consultant-login-addon.html, a small paste-in for the site's Custom Code that, after a member signs in from the home page, asks `consultantHome()` and sends a consultant to /signature-brand-strategies (everyone else unchanged). Nothing changes until Kevin pastes it (Waiting on Kevin ii). Without the paste, Sheldra gets there from the My Event Center tile.
  - Done when: with sample data, a consultant sees the five tiles in SBS colours with the SBS logo large and "Powered by Birdie Board Solutions" at the foot; signed out and as a non-consultant the page is unchanged; Kevin sees the same tiles.
  - Test: tests/local/cons-home.mjs (block in an iframe with mock answers for consultant, owner, signed out; 390 and 1280 px, no sideways scroll); site check on /signature-brand-strategies and /dashboard.

- **SBS-005 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · HIGH · Status: OPEN (after SBS-004)**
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

- **SBS-008 · Dec 7 2026, 8:41 AM Central · CHECK (build notes section 5: the Dec 3 sign-in script warning) · NORMAL · Status: OPEN**
  - What is wrong: unknown. On Dec 3 a Wix sign-in script warning (403) showed on /signature-brand-strategies. The site check opens the page signed out (ok at 390 and 1280 on the Dec 7 8:36 AM run) but never taps the header Log In, so nobody has checked that the log-in box opens.
  - Plan: in tests/smoke.mjs, for /signature-brand-strategies and /hfd-golf-classic at 390 px, tap the site header's "Log In" once, wait up to 8 s for the Wix sign-in dialog (any visible dialog/iframe with a sign-in form), record `ok|FAIL login <page>` and any console 403 lines, then close the dialog (Escape or its close button). Never type into it, never tap a sign-in or sign-up button inside it.
  - Done when: the site check prints `ok login /signature-brand-strategies 390` (or a FAIL the SBS PM turns into a fix item).
  - Test: the site check on demand with `#only=/signature-brand-strategies`.

- **DESK-001 · Dec 7 2026, 8:41 AM Central · REQUEST, ordered by Kevin (same logo treatment as SBS-001, on the desk) · URGENT · Status: OPEN (built by the SBS PM)**
  - What is wanted: the Consulting Desk shows SBS's own logo and colours out front, with Birdie Board Solutions small at the foot.
  - Today (desk version 1795714850-12d0, copy in docs/sbs-desk/index.html): the header is a 40 px box (`#bLogo`) that shows "YC" and "Your consulting company" until the database loads, then the SBS mark from desk/brand (`markUrl`); the full logo (`fullLogoUrl`) is only on the Brand tab. Colours already come from desk/brand (#0b2e1c and #c49a52 through `applyBrand`). The foot reads "Event technology by Birdie Board Solutions. Private preview. Nothing on this site is sent to anyone."
  - Plan (one file, docs/sbs-desk/index.html): in `applyBrand()` show `fullLogoUrl` in the header (height 44 px on a phone, 52 px from 640 px, max width 180/240 px, on a light chip so the dark green does not swallow it), falling back to `markUrl`, then `logoUrl`, then initials; hide the name line when the full logo (which carries the name) is shown, keep the tagline from 640 px; no "YC / Your consulting company" before load (header shows an empty brand-coloured box until desk/brand arrives). Foot: "Powered by Birdie Board Solutions" small (0.8125 rem, muted), then the existing "Private preview. Nothing on this site is sent to anyone." Nothing else changed.
  - Done when: published desk shows the SBS logo in the header in SBS green and gold on every tab, light and dark, 390 and 1280 px, and the foot credit reads "Powered by Birdie Board Solutions".
  - Test: local headless browser (390/1280, light/dark, mock db with the desk/brand record shape): no page errors, no sideways scroll, every tab opens; then publish_files with base_version 1795714850-12d0.

- **DESK-002 · Dec 7 2026, 8:41 AM Central · CHECK (build notes section 5: the Nov 19 sprint claims) · NORMAL · Status: OPEN (code check done; working check comes with the DESK-001 test run)**
  - Code check against desk version 1795714850-12d0 (each claim has its own view in the page code):
    - Sponsor packets and sign-up: present (`V.packets`, `V.packet`, `V.sponsor`; packet library in desk/packets, 19 default tiers). Overlaps the live HFD organizer page (sponsor levels, sponsors) and the charity Set up / edit event Levels and Sponsors tiles.
    - Payments placeholder: present (`V.connect`; card online "not connected yet", or the client's own Zelle/Venmo/Cash App/PayPal/check). Live site: nothing sent or charged; payments wait on Kevin.
    - Registration with prepaid extras and donation meter: present (`V.register`, `V.donate`). Overlaps the live HFD Extras and Donations tabs (charityApp.js, charityRaised.js).
    - Check-in, teams: present (`V.day`). Live site has check-in for its event apps; the charity page has a check-in list.
    - Leaderboard and results, scorecard: present (`V.board`, `V.card`, `V.results`). Overlaps the live /scorecards?event=2027-hfd-golf-classic board (the live one is the one golfers use).
    - Photo recaps and thank-you drafts: present (`V.photos`, `V.recap`). Not on the live charity page.
    - Proposals and money board: present (`V.proposal`, `V.money`, run-of-show checklist on each client). Not on the live site.
    - Clubhouse TV mode: present (`V.tv`). The live event apps have a TV mode; the charity page does not.
    - Research Library: present (`V.library`, desk only, lib/* records: 1,783 clubs, 2,026 courses, 1,310 events, 362 sponsors, 2,854 people). Not on the live site.
    - Also on the desk, not in the claims: pipeline (`V.pipeline`, 8 stages), New client intake (`V.intake`), event chat and help desk (`V.chat`, `V.help`, `V.helpdesk`), Ask Kevin (13 questions, all answered by Kevin Nov 18-19).
  - Still to do (SBS PM): open each view in the local test harness with mock data and mark which work; then sharpen DESK-004.

- **DESK-003 · Dec 7 2026, 8:41 AM Central · REQUEST, Kevin's plan (section 8) · NORMAL · Status: OPEN (planned by the SBS PM, built by the build agent)**
  - What is wanted: the SBS brand and the full HFD packet move from the desk onto the live site, keeping the richer desk version where the two differ.
  - Source (desk database, read by the SBS PM): desk/brand (name, tagline "Strategic communications · Public relations · Events", colours #0b2e1c / #c49a52, full logo and mark files); events/hfd-2027 (about, cause, course, date and date note, edition, extras, features, field size, format, goal, inclusions, last year, sponsor intro, sponsors, sponsors note, tiers and tier note, sources); clients/hfd (stage, next step, key dates, notes; no contact details move). The desk says the 2027 date is Mon May 17 2027 at Sterling Country Club (Kevin, Nov 18); the build notes guessed Pine Forest. Fire Outreach of Houston, a 501(c)(3), hosts; proceeds go to the Houston Firefighters Protection Fund.
  - Plan:
    1. The SBS PM exports the desk records (no contact details: no emails, phones or addresses) into the repo as data files: data/sbs/brand.json, data/sbs/hfd-2027-packet.json, and the two logo files as data/sbs/sbs-logo-full.png and data/sbs/sbs-logo-mark.png. These files are the only source; nothing is typed into Wix by hand. (SBS PM does this on a later run and marks it here.)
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

- **K-SBS-1 · Sheldra's sign-in for the live site.** Her Wix login is needed to tie the consultant role (SBS-003) to her; her admin invite on the SBS and HFD rows is on hold until you say send. Recommend: tell the PM which login she uses (or have her sign up once with it), then say "send" for the invite; the build agent adds her to `settings.consultants` by member id only.
- **K-SBS-2 · Home page Log In routing (SBS-004).** It lives in Wix custom code. Recommend: yes — the build agent writes docs/custom-code/consultant-login-addon.html and you paste it once; without it Sheldra reaches her home from a My Event Center tile.
- **K-SBS-3 · Share the Consulting Desk with Sheldra.** Only you can share it. Recommend: share it with her now (edit access) and keep it until each part is live on the site.
- **K-SBS-4 · Sheldra's open questions (section 5).** On the desk you answered these on Nov 19: Sheldra sets the sponsor list, entry fee and field size, tier and title prices, payment methods and her own fee herself; Fire Outreach of Houston is a 501(c)(3); how money is collected is hers to set up. Still open: the fundraising goal and the tech fee. Recommend: close this unless you want to set those two; nothing is built on them.
- **K-SBS-5 · Does SBS join the Marketing Director's portfolio?** Asked Nov 19. Recommend: decide when Sheldra's home is live (SBS-004); nothing waits on it now.
- **K-SBS-6 · HFD organizer contact for pilot P3 (around Mon May 17, 2027).** If there is no contact by Feb 15, 2027, P3 moves to the Go Tejano event (Mon May 3, 2027). Reminder set for Feb 1, 2027 (Dated reminders).
- **K-SBS-7 · Hide the site header strip on SBS pages too?** Needs you in the Wix editor. Recommend: leave it, same as Sterling (the logo is already out front).

## Closed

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

- Run Dec 7 2026, 8:41 AM Central: HelpRequests, BoardChat feedback and Outbox tellKevin since Dec 4: none from Sheldra, SBS, HFD or their pages. Desk comments: none.

