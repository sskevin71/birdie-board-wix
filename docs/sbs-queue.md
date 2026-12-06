# Signature Brand Strategies queue

Written by the scheduled task "Sheldra's site PM – Signature Brand Strategies" (set up by Kevin, Dec 6 2026).
It covers Sheldra's part of Birdie Board Solutions: the Signature Brand Strategies (SBS) client group (`signature-brand-strategies`, /signature-brand-strategies), the HFD Golf Classic (`hfd-golf-classic`, event `2027-hfd-golf-classic`, /hfd-golf-classic and its live board), and Sheldra's Consulting Desk (a private Claude page, being moved onto the live site in stages).
The cloud build agent reads this file every run, alongside docs/sterling-queue.md (see BUILD-AGENT.md, "Signature Brand Strategies queue").
The plan this queue follows is sections 5, 7 and 8 of the Claude doc "Build notes — Signature Brand Strategies, HFD Golf Classic & charity scramble pages" (https://claude.ai/artifact/48uLFpvHfZ7ZtJbrCjsayA).

PM setup: PENDING (the PM's first run adds SBS-003 to SBS-007, DESK-001 to DESK-004, the Waiting on Kevin items and the desk copy, then sets this line to DONE with the date)

How it works
- The SBS PM reads what Sheldra, her clients and their pages send through the site (Tell Kevin, help requests) and comments on the Consulting Desk, and writes an action plan here.
- Each item: id (SBS-001 … for the live site, DESK-001 … for the Consulting Desk), date and time, who asked (name and role only), what they said in one line, what is wrong or wanted, the plan (files or screens, what "done" looks like, how to test), urgency (URGENT, HIGH, NORMAL, IDEA), and status.
- Status: OPEN → BUILDING (build agent, with its run time) → LIVE (build agent, with the commit) → CLOSED (SBS PM, after it has checked the live site).
- SBS-items and DESK-items that move desk parts onto the live site are built by the build agent. DESK-items that only change the Consulting Desk page are built by the SBS PM.
- Items under "Waiting on Kevin" are not built until Kevin says so.

## Open items

- **SBS-001 · Dec 6 2026, 11:35 AM Central · REQUEST, ordered by Kevin (approved, build it) · URGENT · Status: LIVE b997b72 (build agent, run 1236 Dec 6)**
  - Built (run 1236): clubBrand answers signature-brand-strategies and hfd-golf-classic (HFD through settings.runBy, one step) only when the row has a logo; new eventBrand(eventId) for /scorecards (SBS/HFD events only); rules in src/backend/clientBrand.js. Page code (src/public/clientBrandPage.js) sets tab title and og tags and hides the header's Birdie Board Solutions logo picture; block bbs-cbrand (tests/local/cbrand-block.html) in HOME_HTML, charityApp.js and captureApp.js draws the logo large at the top in SBS colours (steps aside where the app already shows the same logo: the signed-in home hero, the live board's event header) and 'Powered by Birdie Board Solutions' at the foot. The logo comes from Organizations.logoUrl, which Edit my page saves. Tests client-brand.mjs; site check marker 'Powered by Birdie Board Solutions' on /signature-brand-strategies, /hfd-golf-classic and /scorecards?event=2027-hfd-golf-classic (live 58 ok, 0 FAIL).
  - Who: Kevin Squyres (owner), for Sheldra (Signature Brand Strategies).
  - What he wants: Sheldra's logo out front, the same treatment the Sterling MGA got: the Birdie Board Solutions logos removed or made small so the SBS logo stands out.
  - Today: `clubBrand(orgId)` in src/backend/mga.web.js (line ~158) returns a client's title, logo and two colours, but only answers ids starting `sterling-`. Page code `brandPage()` in src/pages/Members.r4pxi.js hides the site header's Birdie Board Solutions logo picture, sets the tab title and preview picture to the club and shows "Powered by Birdie Board Solutions" small at the foot (blocks `bbs-clubland` on /members, `bbs-clubhead` on /board). The SBS and HFD pages (src/pages/Signature Brand Strategies.emu26.js, src/pages/HFD Golf Classic.qi4gt.js) and the HFD live board (/scorecards, src/pages/Scorecards.h5paf.js) have none of this.
  - Plan:
    1. Let `clubBrand` (or a new read-only client-brand call) answer any client whose Organizations row has a logo and colours in settings.home, starting with `signature-brand-strategies` and `hfd-golf-classic` (HFD uses SBS's brand through settings.runBy unless it has its own). Return only title, logo address and two colours; nothing else from the row. Add the method to each page's ALLOWED list.
    2. On /signature-brand-strategies, /hfd-golf-classic and the HFD live board (and Sheldra's landing once SBS-004 exists): hide the header's Birdie Board Solutions logo picture as brandPage() does for Sterling, show the SBS logo large at the top in SBS's colours, set the tab title and texted-link preview picture to SBS, and show "Powered by Birdie Board Solutions" small at the foot.
    3. The logo and colours come from SBS's own "Edit my page" panel (settings.home), so Sheldra can change them herself. If settings.home has no logo yet, the page keeps today's look (no broken picture). The desk's SBS logo files and colours (#0b2e1c, #c49a52) come over in DESK-003.
    4. The site's header strip (its colour and menu) stays, same as Sterling: hiding it needs the Wix editor.
    5. The credit always reads "Birdie Board Solutions" in full.
  - Done when: signed out on a phone, /signature-brand-strategies and /hfd-golf-classic show the SBS logo large at the top with no Birdie Board Solutions logo picture in the header, the tab title says Signature Brand Strategies, and the foot says "Powered by Birdie Board Solutions"; the Sterling pages are unchanged; other clients' pages are unchanged.
  - Test: a tests/local check for clubBrand (SBS and HFD answer, an unknown id and a row with no logo do not, nothing beyond the four fields is returned), then the "Site check" workflow on both pages and the HFD board.

- **SBS-002 · Dec 6 2026 · BROKEN (found in the Dec 3 compact pass) · NORMAL · Status: LIVE 586a1f3 (build agent, run 1236 Dec 6)**
  - Built (run 1236): Contact is a 3-row textarea (#f-contactLine, maxlength 300); the home already shows it with its line breaks (nl()); clientHomeSave keeps \n. Test ho-contact.mjs; live 58 ok, 0 FAIL.
  - What is wrong: the Contact box in the SBS home's "Edit my page" panel (src/public/clientApp.js, HOME_HTML) is one line, so a contact saved with a line break loses the break the next time the page is saved.
  - Plan: make Contact a multi-line box (textarea, 3 rows) and show it on the home with its line breaks kept; Save still sends only what changed.
  - Done when: a contact with two lines saves, reloads and saves again with both lines intact.
  - Test: a tests/local round-trip check, then the site check on /signature-brand-strategies.

## Waiting on Kevin

## Closed

## Dated reminders

## Handled rows
