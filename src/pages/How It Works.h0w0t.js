// Birdie Board Solutions B106 (Nov 28 2026): native headline and intro so the page paints at once
// and crawlers read it. The HTML embed below holds the rest of the page (its own copy of this hero is hidden).
// B112 (Dec 6 2026): the hero links to the live demo at /_functions/demo.
const HERO_H0W0T = '<h1 style="font-family:georgia,serif;font-size:40px;line-height:1.2;color:#0d1b2a;margin:0 0 8px 0">How Birdie Board Solutions works</h1><p style="font-family:georgia,serif;font-style:italic;font-size:22px;line-height:1.3;color:#c9a54c;margin:0 0 14px 0">Tee it up. We’ll do the math.</p><p style="font-family:helvetica,arial,sans-serif;font-size:20px;line-height:1.5;color:#0d1b2a;margin:0">Set your event up once. Golfers join from their phones, scores go in hole by hole, and standings and results take care of themselves.</p><p style="text-align:left;font-family:helvetica,arial,sans-serif;font-size:18px;margin:12px 0 0"><a href="https://www.birdieboardsolutions.com/_functions/demo" style="color:#0d1b2a;font-weight:700">▶ See a live demo event</a></p>';

$w.onReady(function () {
	$w('#text3').html = HERO_H0W0T;
});
