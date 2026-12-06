// Contact us (Kevin, Dec 6 2026: "change it to what they want"; Sterling MGA board minutes Dec 3, item 11).
// For a Sterling MGA member the site-wide Tell Kevin button reads "Contact us" (Wix Settings -> Custom Code,
// docs/custom-code/tell-kevin-contact-us.html). Its note goes to the MGA board's chat on /board (the same thread
// as Message the board) and Kevin still gets his usual alert. Everyone else keeps Tell Kevin exactly as before.
// Pure helper: no data calls here.

export const CONTACT_ORGS = { 'sterling-mga': 'Sterling MGA' };

/**
 * Where a "Contact us" note goes, or null for an ordinary Tell Kevin note.
 * p: the verified Tell Kevin token payload (or null when signed out); body: what the button sent.
 * A signed-in person goes by the group on his own row (never by what the page says); a signed-out visitor
 * only by the club link he came from (body.club), and only for a group listed in CONTACT_ORGS.
 */
export function contactRoute(p, body) {
  const b = body || {};
  if (!b.contact) return null;
  let orgId = null;
  if (p) orgId = p.o && CONTACT_ORGS[p.o] ? p.o : null;
  else {
    const c = String(b.club || '').trim().toLowerCase();
    orgId = CONTACT_ORGS[c] ? c : null;
  }
  if (!orgId) return null;
  const who = p ? String(p.n || '').trim() : String(b.name || '').trim().slice(0, 80);
  if (p && p.r) return { orgId, club: CONTACT_ORGS[orgId], memberId: p.r, memberName: who || 'A member', signedIn: true };
  return { orgId, club: CONTACT_ORGS[orgId], memberId: 'contact', memberName: 'Contact us', who: (who || 'A visitor') + (p ? '' : ' (not signed in)'), signedIn: !!p };
}

/** The BoardChat row for a Contact us note (the board answers it in /board chat like any member message). */
export function contactRow(route, text, extra) {
  const x = extra || {};
  const line = route.memberId === 'contact'
    ? `${route.who}${x.email ? ' <' + x.email + '>' : ''}: ${text}`
    : text;
  return { organizationId: route.orgId, memberId: route.memberId, memberName: route.memberName, eventId: null, text: line.slice(0, 4000), fromBoard: false, by: route.memberId === 'contact' ? route.who : route.memberName, at: x.at || new Date(), seenByBoard: false, seenByPlayer: true };
}
