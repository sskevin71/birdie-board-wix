// Birdie Board Solutions B106 (Nov 28 2026): native headline and intro so the page paints at once
// and crawlers read it. The HTML embed below holds the rest of the page (its own copy of this hero is hidden).
const HERO_G9EN6 = '<h1 style="font-family:georgia,serif;font-size:40px;line-height:1.2;color:#ffffff;margin:0 0 8px 0">Your golf, all in one place</h1><p style="font-family:georgia,serif;font-style:italic;font-size:22px;line-height:1.3;color:#c9a54c;margin:0 0 14px 0">Fewer group texts. More birdies.</p><p style="font-family:helvetica,arial,sans-serif;font-size:20px;line-height:1.5;color:#F8F6EF;margin:0">Sign up, see your pairing, follow the live leaderboard and keep every result. All from your phone.</p>';

$w.onReady(function () {
	$w('#text3').html = HERO_G9EN6;
});
