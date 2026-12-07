import wixSeoFrontend from 'wix-seo-frontend';
// Birdie Board Solutions B106 (Nov 28 2026): native headline and intro so the home page paints at once
// and crawlers read it. The HTML embed below holds the rest of the page (its own copy of this headline is hidden).
// B112 (Dec 6 2026): the hero links to the live demo at /_functions/demo.
const HERO_C1DMP = '<p style="text-align:center;font-family:helvetica,arial,sans-serif;font-size:13px;letter-spacing:0.2em;color:#C9A86A;margin:0 0 10px 0">BIRDIE BOARD SOLUTIONS • A HIGHER GAME</p><h1 style="text-align:center;font-family:georgia,serif;font-size:40px;line-height:1.2;color:#ffffff;margin:0 0 10px 0">1 platform that does it all.</h1><p style="text-align:center;font-family:helvetica,arial,sans-serif;font-size:19px;line-height:1.5;color:#F8F6EF;margin:0">Scores, MGA, trips, Wolf games, charity scrambles — one login, one home for your entire golf life.</p><p style="text-align:center;font-family:helvetica,arial,sans-serif;font-size:18px;margin:12px 0 0"><a href="https://www.birdieboardsolutions.com/_functions/demo" style="color:#C9A86A;font-weight:700">▶ See a live demo event</a></p>';

// B109 (Nov 28 2026): Organization schema for the homepage (Wix adds the WebSite schema itself).
const ORG_SCHEMA = {"@context":"https://schema.org","@type":"Organization","name":"Birdie Board Solutions","legalName":"Birdie Board Solutions LLC","url":"https://www.birdieboardsolutions.com","logo":"https://static.wixstatic.com/media/9c35bb_fb2c21a9bab44c07863a1a76e91f1721~mv2.png","email":"events@birdieboardsolutions.com","telephone":"+1-832-364-6039","address":{"@type":"PostalAddress","addressLocality":"Houston","addressRegion":"TX","addressCountry":"US"},"slogan":"A Higher Game"};

$w.onReady(function () {
	$w('#text21').html = HERO_C1DMP;
	return wixSeoFrontend.setStructuredData([ORG_SCHEMA]).catch(() => {});
});
