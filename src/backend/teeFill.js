// Kevin, Dec 13 2026: "for the purposes of the Sterling MGA ... the player should automatically play from the tee box
// they're assigned ... So if we know they're playing the golds, let's go ahead and mark them always as golds."
// A member's assigned tee is Members.chosenTee (the board keeps it under Handicaps > Member tees & birthdays). A sign-up
// with no tee on it takes that tee, so nobody has to pick Gold for a gold-tee member event after event.
// Pure (no Wix calls): tests/local/tee-fill.mjs.

const lc = x => String(x || '').toLowerCase().trim();

/**
 * @param {Array<object>} entries Entries rows of one event
 * @param {Map<string, object>} membersById Members rows by _id
 * @param {Array<{title:string}>} eventTees tees this event offers
 * @returns {Array<{ entry: object, tee: string }>} sign-ups to mark, with the event's own spelling of the tee
 */
export function memberTeeFill(entries, membersById, eventTees) {
  const out = [];
  for (const e of entries || []) {
    if (!e || e.status === 'cancelled' || !e.memberId || lc(e.teeChoice)) continue;
    const m = membersById && membersById.get(e.memberId);
    const want = lc(m && m.chosenTee);
    if (!want) continue;
    const tee = (eventTees || []).find(t => lc(t && t.title) === want);
    if (tee) out.push({ entry: e, tee: tee.title });
  }
  return out;
}

/** The tee a list import gives a member row that came with none: his assigned tee, else none. */
export function importTee(rowTee, member) { return String(rowTee || '').trim() || String((member && member.chosenTee) || '').trim() || null; }
