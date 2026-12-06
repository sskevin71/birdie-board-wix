// SBS-001 (Kevin, Dec 6 2026): a client's logo out front, the same treatment the Sterling MGA got (Members page brandPage):
// browser tab title and link-preview picture of the client, the header's Birdie Board Solutions logo picture hidden, and the
// brand handed to the app in the page's embed (block bbs-cbrand draws the logo at the top and "Powered by Birdie Board
// Solutions" at the foot). brandP is a promise of { title, logoUrl, primaryColor, accentColor } or null; null changes nothing.
import wixSeoFrontend from 'wix-seo-frontend';

export function clientBrandPage($w, frame, brandP) {
  const p = Promise.resolve(brandP).catch(() => null);
  const send = () => p.then((b) => { if (b && b.logoUrl) { try { frame.postMessage({ type: 'bbs-brand', brand: { title: b.title, logoUrl: b.logoUrl, primaryColor: b.primaryColor, accentColor: b.accentColor } }); } catch (e) { } } });
  p.then(async (b) => {
    if (!b || !b.logoUrl || !b.title) return;
    try { await wixSeoFrontend.setTitle(b.title); } catch (e) { }
    try { await wixSeoFrontend.setMetaTags([{ property: 'og:title', content: b.title }, { property: 'og:description', content: b.title }, { property: 'og:image', content: b.logoUrl }]); } catch (e) { }
    // The header's Birdie Board Solutions logo picture (the same file the Members page hides for Sterling). The header strip stays.
    try { $w('Image').forEach((img) => { try { if (/880f585108ee42d68fa83674e5af5e49/.test(String(img.src || ''))) img.hide(); } catch (e) { } }); } catch (e) { }
  });
  // The app asks with {type:'bbs-brandq'} once it is drawn; the page answers. Call the returned function from onMessage.
  return (m) => { if (m && m.type === 'bbs-brandq') { send(); return true; } return false; };
}
