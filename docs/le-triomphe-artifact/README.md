# Old Le Triomphe build — read-only copy (source material only)

- Artifact: "Le Triomphe — Cajun Four Ball (Birdie Board Solutions)", slug `21d79d62-d6aa-4fec-898f-eb47f8d3275f`, https://claude.ai/artifact/5BP74uWukric85sZCMwTYa
- Version copied: `1795059807-fa35`, on 2026-12-07 (about 8:15 AM Central), by the Le Triomphe agent setup run.
- Every text file was copied at that one version, byte for byte (sha256 checked against list_files), then contact details were redacted:
  personal email addresses became `[email redacted]` and phone numbers became `[phone redacted]` (index.html, assets/events-engine.js,
  -2, -3 and -7). No other change. Hard rule: no email, phone number, GHIN number or address in this repo.
- Never publish to, edit, declare capabilities on, write the database of, or change who can see the old artifact. It stays up until
  each part is live on /le-triomphe-club (see docs/le-triomphe-queue.md).

## Files

Text (copied): `index.html` (88 KB, the app shell, views and Cajun Four Ball), `assets/build-log.json` (9 runs, Nov 13–19),
`assets/events-engine.js` and `-2` … `-9.js` (the other events, charity builder, socials, club page, walkthrough, Add a golf event).

Pictures (not copied, by name only): `assets/board-2025-flight5.jpg`, `assets/board-2026-flight2.jpg`, `assets/byron-kevin-tee-2.jpg`,
`assets/club-scorecard.jpg`, `assets/course-clubhouse-view.jpg`, `assets/course-tee-view.jpg`, `assets/hero-byron-kevin-tee.jpg`.

## Map

- Brand: green `#002B1D`, gold `#A9A277`, cream `#FCF8E3`, accent `#87BA45`; the arch mark is an inline SVG in index.html (`V.home`).
- Player tabs (PUBLIC_TABS): Event Center (home), Cajun Four Ball, Format, Enter a team, Flights, Leaderboard, Scorecard, Past results,
  Photos, Sponsors, Club calendar, The club. Also My Event Home (#my-home) and per-event pages `#event-<id>`.
- Admin tabs (ADMIN_TABS): Event setup, Teams, Flight builder, Start sheet, Scores, Prizes, Messages (text/email drafts only),
  Club calendar, Questions for Byron, Player view; plus Walkthrough (#admin-tour, engine 7–8).
- Events: 38 ids, 2026 and 2027 of each: cfb (Cajun Four Ball), mg (Member-Guest), mm (Men's Member-Member), fmm (Fall Member-Member),
  cc (Men's Club Championship), lcs (Ladies Cajun Scramble), mmmi (Mike Maraist Memorial Invitational), dfc (Drives for Change),
  chamber (Broussard Chamber), easter, mday, jul4, labor, thx, nye, cuvee (socials, RSVP pages), ajga, lhsaa, laopen (listings only).
- Build log status (Nov 14 run 8, "ready to present"): club golf 14/14, charity 6/6, socials 12/12 built; 6 of 38 dates confirmed.
  `waitingOnKevin` is empty in the log; the open questions are the ten "Questions for Byron" in index.html (`V["admin-questions"]`).
- Database: one collection, `askKevin` — 0 rows on 2026-12-07. Comments on the artifact: 0 threads on 2026-12-07.
