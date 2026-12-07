# Sheldra's Consulting Desk — repo copy

- What: "Sheldra's Consulting Desk (Birdie Board Solutions)", a private Claude page owned by Kevin.
- Artifact slug: 20efe12a-42f4-4c56-bb03-02be9cc87870 (https://claude.ai/artifact/54u5U5fRRwT2qcigZB3f51)
- Copied version: 1795714850-12d0, on Dec 7 2026 (8:41 AM Central run of the SBS PM). `index.html` here is that version byte for byte (328,466 bytes, 2,934 lines).
- Current published version: 1796655244-c901 (Dec 7 2026, DESK-005; before it 1796655139-0946, DESK-001; update this line after every publish). `index.html` here is that version as the artifact read returns it (skeleton line + published page + `</body></html>`).
- Publishing: the read returns the page inside the artifact service's document skeleton (first line `<!doctype html>…<body>` and a final `</body></html>`). Publish the page without them (strip the first line up to and including `<body>` and the last `</body></html>`), or the skeleton is added twice. Publish with the Artifact tool, `url` = the desk link, after reading the live version in full.
- Rules: the SBS PM edits only this copy, tests it, then publishes it to the desk (base version = the version above). The desk's database is never written from here; Library data and contact details never come into this repo.

## Map of the page
- One index.html, one shell (sticky brand header with a scrolling tab strip, "Ask Kevin" button bottom right). Roles: owner, consultant (admins), organizer, guest.
- Desk tabs (owner and consultant): Desk (home), Pipeline, New client (intake), Event sites, Packets, Library, Money, Brand, Questions for Kevin.
- Organizer tabs: My events, Event sites, My sign-ups. Guest tabs: Events, My sign-ups.
- Views (routes `#name` or `#name-<id>`): home, pipeline, intake, client, events, event, sponsor, connect, mine, receipt, packets, packet, brand, questions, library, register, donate, day, card, board, results, photos, recap, money, proposal, tv, setup, chat, help, helpdesk.

## Database keys (counts on Dec 7 2026)
- desk/brand (1 doc: name, tagline, colours, full logo and mark files), desk/packets (not saved yet; the page falls back to its 19 default tiers)
- clients (1), events (1), askKevin (13, all answered), signups (0), chat (0), help (0)
- lib (19 docs: meta, clubs-0..6, events-0..3, people-0..5, sponsors-0). Library data stays on the desk only.
- Access rules (from the page's stored declaration): desk view/admin, clients admin, events view/interact, signups admin (own: interact), lib admin/owner, chat interact, help admin (own: interact), askKevin view/interact.
