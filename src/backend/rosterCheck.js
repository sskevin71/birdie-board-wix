// Birdie Board Solutions — Sterling MGA roster check (Sterling MGA board plan P4 item 19, Dec 5 2026).
// Pure (no Wix imports): the board-only report that compares the MGA roster with the club's member list. It changes no
// rows; the board decides each name. GHIN names are not on file until the GHIN pull is connected, so this run compares
// with the club's list only. The name test (sameName) is passed in from clubList.js.

const mail = e => String(e || '').trim().toLowerCase();
const nm = (f, l) => [String(f || '').trim(), String(l || '').trim()].filter(Boolean).join(' ');

/**
 * @param roster active MGA roster rows (firstName, lastName, email, ghin, _id)
 * @param club the club list rows (firstName, lastName, clubEmail, memberType, memberStatus, active)
 * @param t { sameName(aLast, aFirst, bLast, bFirst), lastKey(l), typeEligible(type) }
 */
export function rosterCheck(roster, club, t) {
  const clubOn = (club || []).filter(c => c.active !== false);
  const byMail = new Map(); for (const c of clubOn) { const k = mail(c.clubEmail); if (k && !byMail.has(k)) byMail.set(k, c); }
  const byLast = new Map(); for (const c of clubOn) { const k = t.lastKey(c.lastName); if (!byLast.has(k)) byLast.set(k, []); byLast.get(k).push(c); }
  const out = { members: 0, clubRows: clubOn.length, notOnList: [], nameDiffers: [], cannotJoin: [], notActive: [], noGhin: [] };
  for (const m of roster || []) {
    if (m.active === false) continue;
    out.members++;
    const who = { id: m._id, name: nm(m.firstName, m.lastName), ghin: m.ghin || '' };
    if (!String(m.ghin || '').replace(/\D/g, '')) out.noGhin.push(who);
    const viaMail = byMail.get(mail(m.email)) || null;
    const viaName = (byLast.get(t.lastKey(m.lastName)) || []).find(c => t.sameName(m.lastName, m.firstName, c.lastName, c.firstName)) || null;
    const c = viaName || viaMail;
    if (!c) { out.notOnList.push(who); continue; }
    const clubName = nm(c.firstName, c.lastName);
    if (!viaName && viaMail) out.nameDiffers.push({ ...who, clubName, how: 'same email' });
    else if (String(clubName).toLowerCase().replace(/[^a-z]/g, '') !== String(who.name).toLowerCase().replace(/[^a-z]/g, '')) out.nameDiffers.push({ ...who, clubName, how: 'close name' });
    if (c.memberType && !t.typeEligible(c.memberType)) out.cannotJoin.push({ ...who, clubType: c.memberType });
    if (c.memberStatus && !/^active/i.test(String(c.memberStatus).trim())) out.notActive.push({ ...who, clubStatus: c.memberStatus });
  }
  const by = (a, b) => a.name.localeCompare(b.name);
  for (const k of ['notOnList', 'nameDiffers', 'cannotJoin', 'notActive', 'noGhin']) out[k].sort(by);
  return out;
}
