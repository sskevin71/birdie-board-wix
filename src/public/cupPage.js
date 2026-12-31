// A new Sterling MGA Ryder Cup made on the board (Kevin, Dec 31 2026: "we create a new tournament and it ends up being another Ryder Cup"):
// /ryder-cup?cup=mga&event=<event id>. The page app was built for one MGA cup; this hands it the new cup's own data, so its teams, matches,
// points and money are the event's and never mix with the 2027 cup's. Pure, so the local tests run it.
const DOC = 'sterling-mga-ryder-cup-2027', KEY = 'rc:sterling';
/** Swaps the 2027 cup's names with the chosen event's, both ways, in a call's arguments or its answer. No event = no change. */
export function cupSwap(eventId) {
  const id = String(eventId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 76); if (!id) return { id: '', swap: (x) => x };
  const own = 'cup-' + id, key = KEY + '@' + id;
  const flip = (s, a, b) => s.split(b).map((t) => t.split(a).join(b)).join(a); // b first, because a new cup's pay key starts with the old one
  return { id, doc: 'bbsEvents/' + own, swap: (x) => { if (x === undefined || x === null) return x; return JSON.parse(flip(flip(JSON.stringify(x), DOC, own), KEY, key)); } };
}
/** The app with the event's own name where the 2027 cup's was. */
export function cupNamed(html, title, course) {
  const t = JSON.stringify(String(title || '').trim() || 'MGA Ryder Cup').replace(/</g, '\\u003c');
  if (course) html = html.replace(/(short:"MGA Ryder Cup",org:"Sterling MGA",[^{}]*?course:)"[^"]*"/, (x, a) => a + JSON.stringify(String(course)).replace(/</g, '\\u003c'));
  return html.split('name:"Sterling MGA Ryder Cup"').join('name:' + t).split('short:"MGA Ryder Cup"').join('short:' + t);
}
