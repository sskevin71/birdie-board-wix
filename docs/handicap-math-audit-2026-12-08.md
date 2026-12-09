# Handicap math audit (Kevin's order, Dec 8 2026, item 2) — run 2036 Dec 8

One source: src/backend/handicaps.js (courseHandicap, roundHalfUp, applyAllowance, handicapOnTee, strokesOnHole) and src/backend/teamHandicap.js.
Tees used: the real Sterling tees are in the Wix Tees collection, not the repo; tests use the Sterling-style values of tests/local/hcp-ontee.mjs (White 125/70.4, Gold 117/67.9, Red 112/65.1, par 72) and a non-Sterling tee (123/69.6 par 72, 131/71.8, a par-71 tee). Indexes -5.0..54.0 by 0.1.

## Agree with the source
- board.web.js, mga.web.js, messageCenter, syncRules, birdieMania: call courseHandicap / tournamentHandicap / handicapOnTee / applyAllowance.
- Plays to (handicapOnTee): 7140 of 7140 cases. tournamentSheet.js prints words only.
- Strokes per hole: the six event apps and captureApp strokes() = strokesOnHole (1170 of 1170 each).
- No own math: membersApp, mgaBoardApp, eventCenterApp, charityApp, clientApp.

## Fixed in this run (backend; test tests/local/hcp-audit-backend.mjs)
- scorecards.js playingHandicap (cards, print sheet, pairings): Math.round on a plus handicap (-7 x 50% gave -3, source -4) -> roundHalfUp.
- skins.js net skins allowance: same -> applyAllowance.
- teamHandicap.js half(): Math.floor(x+.5) (plus team -1.5 gave -1, source -2) -> roundHalfUp.
- mga.web.js captureSave, holesSave, setEntryHandicap: an individual's net took NO allowance (boardSaveScores did): now the event's allowance on every save path.

## Fixed run 2236 Dec 8 (LIVE 870000b; test hcp-audit-backend.mjs checks every app)
- Six event apps: Course Handicap and the allowance helper (plus trip net skins, Group Game Day player allowance) -> roundHalfUp rule. rackApp allowance -> same.

## Still as is (Kevin's call / not a computed number)
- Event-app 2-man scramble / alt shot team handicap to 0.1; alt shot not sorted lowest first.
- captureApp with no tee: the handicap box is prefilled with the index (min 0), a starting guess the scorer edits.

## Was: not fixed yet (the player apps)
- Six event apps (one shared bundle: tripApp fa, groupsApp Li, willettApp xi, ryderApp mi, santaApp Xr, mgApp bi) Course Handicap: Math.round with no epsilon (index 22.6 on Red 112/65.1 = 15.4999 -> 15, source 16; 2 of 3546 cases) and plus side (-2.5 -> -2, source -3).
- captureApp playsTo: same two. captureApp with no tee picked: Math.max(0, round(index)) drops plus handicaps to 0.
- Event-app and rackApp allowances (Math.round): plus handicaps only (12 of 1173 cases).
- Event-app 2-man scramble / alt shot team handicap rounds to 0.1, not a whole number; alt shot does not sort lowest first (Kevin's call whether trip games follow teamHandicap.js).
