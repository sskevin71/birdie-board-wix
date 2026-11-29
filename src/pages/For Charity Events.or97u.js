// Birdie Board Solutions B106 (Nov 28 2026): native headline and intro so the page paints at once
// and crawlers read it. The HTML embed below holds the rest of the page (its own copy of this hero is hidden).
const HERO_OR97U = '<h1 style="font-family:georgia,serif;font-size:40px;line-height:1.2;color:#0d1b2a;margin:0 0 8px 0">Charity tournaments, run from players’ phones</h1><p style="font-family:georgia,serif;font-style:italic;font-size:22px;line-height:1.3;color:#c9a54c;margin:0 0 14px 0">Your committee gets to play too.</p><p style="font-family:helvetica,arial,sans-serif;font-size:20px;line-height:1.5;color:#0d1b2a;margin:0">Online registration, live scoring, sponsor exposure and clean results, so your committee can spend the day with golfers instead of spreadsheets.</p>';

$w.onReady(function () {
	$w('#text3').html = HERO_OR97U;
});
