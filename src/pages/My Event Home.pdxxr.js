import wixLocation from 'wix-location';
import { currentMember } from 'wix-members-frontend';
import { authentication } from 'wix-members-frontend';
import wixWindowFrontend from 'wix-window-frontend';

// Birdie Board Solutions - My Event Home. Kevin's design rule: a picture icon on every tile.
// Display only: once the tiles are filled from the 'Le Triomphe Event Home Cards' collection, puts a picture in front of each tile's title (#text5 inside #repeater1).
// The collection rows, links and buttons are untouched.
const BBS_TILE_ICONS = [
	{ re: /le triomphe/i, ic: '⛳' },
	{ re: /cajun four ball/i, ic: '🏆' },
	{ re: /admin desk/i, ic: '🛠️' },
	{ re: /calendar/i, ic: '📅' },
	{ re: /leaderboard/i, ic: '📊' },
	{ re: /questions/i, ic: '❓' },
	{ re: /ask kevin/i, ic: '💬' }
];

function bbsTileIcon($item) {
	try {
		const t = $item('#text5');
		const s = String(t.text || '').trim();
		if (!s || s.charCodeAt(0) > 0x2000) return; // empty, or already has a picture
		let ic = '⛳';
		for (const r of BBS_TILE_ICONS) { if (r.re.test(s)) { ic = r.ic; break; } }
		t.text = ic + ' ' + s;
	} catch (e) { console.log('bbsTileIcon', String(e)); }
}

$w.onReady(function () {
	$w('#dataset1').onReady(() => {
		$w('#repeater1').forEachItem(($item) => bbsTileIcon($item));
	});
});

// bbs-mehlinks (Nov 25 2026): the tiles' buttons did nothing, because the Link text in the collection is not wired to the button and five of the
// links name pages that were never built. Each button now opens the matching screen of the Le Triomphe Event Center (/le-triomphe-club),
// and "Ask" scrolls down to the Ask Kevin form on this page. The collection rows are untouched.
const BBS_TILE_LINKS = [
	{ re: /^\/cajun-four-ball#leaderboard$/i, to: '/le-triomphe-club?view=results&arg=2026' },
	{ re: /^\/cajun-four-ball$/i, to: '/le-triomphe-club?view=cajun' },
	{ re: /^\/le-triomphe-admin-desk$/i, to: '/le-triomphe-club?view=desk' },
	{ re: /^\/le-triomphe-calendar$/i, to: '/le-triomphe-club?view=calendar&arg=2027' },
	{ re: /^\/questions-for-byron$/i, to: '/le-triomphe-club?view=questions' }
];

function bbsTileLink($item, itemData) {
	try {
		let link = '';
		const d = itemData || {};
		if (typeof d.link === 'string') link = d.link.trim();
		if (!link) { for (const k of Object.keys(d)) { if (k.charAt(0) !== '_' && typeof d[k] === 'string' && d[k].charAt(0) === '/') { link = d[k].trim(); break; } } }
		$item('#button3').onClick(() => {
			if (/#ask-kevin$/i.test(link)) { $w('#form1').scrollTo(); return; }
			for (const r of BBS_TILE_LINKS) { if (r.re.test(link)) { wixLocation.to(r.to); return; } }
			if (link) wixLocation.to(link);
		});
	} catch (e) { console.log('bbsTileLink', String(e)); }
}

// bbs-mehwelcome: "Welcome," had no name after it. Adds the signed-in member's first name; with no name it reads "Welcome".
function bbsWelcome() {
	try {
		const t = $w('#text4');
		if (!/^Welcome,?\s*$/.test(String(t.text || '').trim())) return;
		currentMember.getMember({ fieldsets: ['FULL'] }).then((mem) => {
			const name = String((mem && mem.contactDetails && mem.contactDetails.firstName) || (mem && mem.profile && mem.profile.nickname) || '').trim();
			t.text = name ? 'Welcome, ' + name : 'Welcome';
		}).catch(() => { t.text = 'Welcome'; });
	} catch (e) { console.log('bbsWelcome', String(e)); }
}

// bbs-mehsignedout (Nov 25 2026, Kevin's order): a visitor who is not signed in gets no tiles on this page, only an empty stretch.
// Send that visitor to the Birdie Board Solutions home page, where Sign Up and Log In are. Signed-in members see no change.
function bbsSignedOutHome() {
	try {
		if (wixWindowFrontend.rendering.env !== 'browser') return; // decide in the visitor's browser only
		if (!authentication.loggedIn()) wixLocation.to('/');
	} catch (e) { console.log('bbsSignedOutHome', String(e)); }
}

$w.onReady(function () {
	bbsWelcome();
	bbsSignedOutHome();
	$w('#dataset1').onReady(() => {
		$w('#repeater1').forEachItem(($item, itemData) => bbsTileLink($item, itemData));
	});
});
