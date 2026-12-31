# Aerial photos of Diamondhead Cardinal's 18 holes (Kevin, Dec 30 2026)

`hole-01.jpg` to `hole-18.jpg`: NOAA Emergency Response Imagery, September 2, 2021 (after Hurricane Ida), open to reuse with credit. Light evened out; each is turned so the green is at the top.
That flight stopped just short of the course's east edge, so on 16 the far half (the green too) and on 17 the tees come from NOAA's September 4, 2005 photo (after Katrina), with its haze taken out. Swap both for a newer photo when one is to hand.
Not Google Maps: its terms don't allow saving or tracing the pictures.

`course.json`: par, stroke index and yards from the GolfPass scorecard (Gold 5,596 yards; an older card has 5,507); each tee box and green as a dot on the photo; `ypp` is yards per photo dot; `geo` turns a photo dot into longitude and latitude.
Tees were placed by eye on the boxes in the photo and measure within 11 yards of the card. Placed by the card instead, because the box can't be seen: Blue on 10 (under trees) and every tee on 17. The green on 16 is a best guess.
The holes were found by matching lengths, bunkers and water to the card and to published hole descriptions.

## On the Cox Classic page (test copy, Dec 30 2026)
Kevin: "Add the hole map". Branch only, not live. Pieces: `tests/local/holemap-block.html` (tile, menu line, Golf Days buttons, opens the map; put in with `node tests/local/cl-apply.mjs`), `src/pages/Cox Classic` (sends `holeMap: true` and the map), `src/public/aerialApp.js` (made by `node tests/local/aerial-build.mjs`), `src/styles/global.css` bbs-holemap (the app's box fills the screen while the map is open). Test: `tests/local/cox-holemap.mjs`. A copy to try: `node tests/local/cox-copy-build.mjs <folder>`.
Before going live: Kevin's yes; the photos into the site's own media and `HOSTED` in `aerial-build.mjs` changed to match (today they come from this branch on GitHub); take "test copy" off the two lines in `aerial-block.html`.
