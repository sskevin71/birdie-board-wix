// Birdie Board Solutions B106 (Nov 28 2026): native headline and intro so the page paints at once
// and crawlers read it. The HTML embed below holds the rest of the page (its own copy of this hero is hidden).
const HERO_L8W3W = '<h1 style="font-family:georgia,serif;font-size:40px;line-height:1.2;color:#0d1b2a;margin:0 0 8px 0">Run your club’s whole season in one place</h1><p style="font-family:georgia,serif;font-style:italic;font-size:22px;line-height:1.3;color:#c9a54c;margin:0 0 14px 0">No more Sunday-night spreadsheets.</p><p style="font-family:helvetica,arial,sans-serif;font-size:20px;line-height:1.5;color:#0d1b2a;margin:0">For country clubs, MGAs, LGAs and leagues: signups, flights, results, Player of the Year and prize money, with a member portal your golfers can read without zooming.</p>';

$w.onReady(function () {
	$w('#text3').html = HERO_L8W3W;
});
