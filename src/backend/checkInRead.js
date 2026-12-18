// Kevin, Dec 18 2026 (held item SA-8): reading the ticks off a photo of the printed check-in sheet (board.web.js boardReadCheckIn).
// Pure helpers, so tests can run them without Wix: the prompt (rows numbered A-Z as printed) and the reply parser (suggested ticks only).
export function ciReadPrompt(players) {
  return [
    'These are photos of a printed golf tournament check-in sheet. Each row is one player (A to Z) with columns: Player, Back pay, HIO, Skins, Total, then three tick boxes: Paid HIO, Paid skins, Played. A board member marked the boxes by hand (a tick, X, check, slash, fill or circle).',
    'Here are the players on the sheet, numbered A to Z (the printed sheet may be older, so go by the name you see on each row):',
    players.map((p, i) => (i + 1) + '. ' + p.name).join('\n'),
    'For each row, say which of the three boxes are marked. A box that is blank, or a mark that is crossed out or scribbled over, is not marked. Handwriting beside a name (like "paid back pay", "WD", "no show", a dollar amount) goes in note.',
    'If you cannot read a row (cut off, glare, too blurry), leave it out rather than guess.',
    'Reply with JSON only: {"rows":[{"row":<number from the list>,"name":"<the name as printed on that row>","hio":true|false,"skins":true|false,"played":true|false,"note":"<text or empty>"}]}'
  ].join('\n');
}
const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export function ciReadParse(text, players) {
  const mm = String(text || '').match(/\{[\s\S]*\}/);
  let out = null; try { out = mm ? JSON.parse(mm[0]) : null; } catch (e) { out = null; }
  if (!out || !Array.isArray(out.rows)) return null;
  const seen = new Set(), rows = [];
  for (const x of out.rows) {
    // The printed name decides the row; the row number is used only when no name came back, or when the name read
    // is close (same last name) to the player on that row. Anything else is left for the board to tick by hand.
    const atRow = players[Number(x.row) - 1], last = v => norm(v).split(' ')[0];
    const byName = x.name ? players.filter(q => norm(q.name) === norm(x.name)) : [];
    const p = byName.length === 1 ? byName[0] : !x.name ? atRow : atRow && last(atRow.name) === last(x.name) ? atRow : null;
    if (!p || seen.has(p.entryId)) continue; seen.add(p.entryId);
    rows.push({ entryId: p.entryId, name: p.name, hio: x.hio === true, skins: x.skins === true, played: x.played === true, note: String(x.note || '').slice(0, 120) });
  }
  return { rows, unread: players.filter(p => !seen.has(p.entryId)).map(p => p.name) };
}
