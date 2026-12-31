// Birdie Board Solutions — horse race (elimination) results (pure functions, no Wix imports, so Node can test them).
// The field plays together; on each hole the board knocks out one or more players (high score, lost a chip-off …)
// until one is left. Results: who went out on which hole, and the final order (last one standing wins).

/**
 * @param field [{id, name}]  everyone who started
 * @param log   [{hole:number, out:[{id, name?, score?, note?}], note?}]  in the order played
 * @returns {{remaining:[{id,name}], finished:boolean, winner:{id,name}|null, order:[{place, placeText, id, name, hole, score, note}], errors:string[]}}
 */
export function horseRaceStandings(field, log = [], prizes = []) {
  const byId = new Map((field || []).map(p => [p.id, p]));
  let alive = (field || []).map(p => p.id);
  const errors = [];
  const outs = []; // [{hole, ids, details}]
  for (const step of log || []) {
    const ids = [];
    for (const o of step.out || []) {
      if (!byId.has(o.id)) { errors.push(`Hole ${step.hole}: ${o.name || o.id} isn't in the field.`); continue; }
      if (!alive.includes(o.id)) { errors.push(`Hole ${step.hole}: ${byId.get(o.id).name} was already knocked out.`); continue; }
      ids.push(o.id);
    }
    if (ids.length && ids.length >= alive.length) { errors.push(`Hole ${step.hole}: that would knock out everyone left — someone has to survive.`); continue; }
    alive = alive.filter(id => !ids.includes(id));
    if (ids.length) outs.push({ hole: step.hole, ids, details: step.out || [], note: step.note || '' });
  }
  const finished = alive.length === 1 && (field || []).length > 1;
  const order = [];
  let place = 1;
  if (finished) { order.push({ place: 1, placeText: '1st', id: alive[0], name: byId.get(alive[0]).name, hole: null, score: null, note: 'Last one standing' }); place = 2; }
  else for (const id of alive) order.push({ place: null, placeText: 'Still in', id, name: byId.get(id).name, hole: null, score: null, note: '' });
  if (!finished) place = alive.length + 1;
  for (let k = outs.length - 1; k >= 0; k--) {
    const o = outs[k], tied = o.ids.length > 1;
    for (const id of o.ids) {
      const d = o.details.find(x => x.id === id) || {};
      order.push({ place, placeText: `${tied ? 'T' : ''}${ordinal(place)}`, id, name: byId.get(id).name, hole: o.hole, score: d.score ?? null, note: d.note || o.note || '' });
    }
    place += o.ids.length;
  }
  // Prize money by finish, typed on the event (Kevin, Dec 31 2026). Players out on the same hole share their places' prizes.
  if (prizes.length) for (const o of order) if (o.place) { const n = order.filter(x => x.place === o.place).length; let sum = 0; for (let i = 0; i < n; i++) sum += Number(prizes[o.place - 1 + i]) || 0; if (sum) o.prize = Math.round(sum / n * 100) / 100; }
  return { remaining: alive.map(id => byId.get(id)), finished, winner: finished ? byId.get(alive[0]) : null, order, errors };
}

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
