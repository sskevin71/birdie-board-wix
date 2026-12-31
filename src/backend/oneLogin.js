// One log-in for a person who is in the MGA and also runs his own trips (Kevin, Dec 31 2026: "let's make his MGA login, and then he'll
// see his my events, and inside that he'll see the Cox Classic"). An exception for one member at a time: every other MGA log-in still
// shows MGA things only (Kevin, Dec 30 2026). Pure rules, no Wix imports, so tests can run them.
//   The setting is on his own roster row and only the repo's data sync writes it (scripts/my-events.mjs):
//     Members.myEvents = { on: true, groups: ['<group id>', ...] }
//   on      My Events shows beside MGA Home, and My Event Center opens for his MGA log-in.
//   groups  the groups he runs although their admin list has another email for him. It counts only while that group's own admin list
//           still has his name, so taking him off the list takes this away too. No email is joined or changed: the other address never
//           counts as his anywhere else, so nobody can reach another person's groups by typing a name or an email on an admin list.
const nm = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
const on = m => !!(m && m.active !== false && m.myEvents && m.myEvents.on === true);
/** True when one of this person's roster rows has My Events on. */
export function myEventsOn(rows) { return (rows || []).some(on); }
/** True when this person (his roster rows, matched on his own log-in) runs this group by the setting above. Never an MGA. */
export function runsByRecord(org, rows) {
  const id = String((org && org._id) || ''), list = ((org && org.settings) || {}).adminList || [];
  if (!id || /^sterling-/.test(id)) return false;
  return (rows || []).filter(on).some(m => {
    const names = [m.firstName, m.nickname].filter(Boolean).map(f => nm(f + ' ' + m.lastName));
    return Array.isArray(m.myEvents.groups) && m.myEvents.groups.includes(id) && !!nm(m.lastName) && list.some(a => a && names.includes(nm(a.name)));
  });
}
