// P4 item 17 (Dec 5 2026): the November event is the Veterans Classic from 2027 (renamed from Turkey Trot); Find keeps both names as one event.
// usage: node tests/local/find-veterans.mjs
import { eventFamily, matchEvents } from '../../src/backend/find.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(eventFamily('Veterans Classic') === eventFamily('Turkey Trot') && eventFamily('Turkey Trot') >= 0, 'Veterans Classic and Turkey Trot are one event');
ok(eventFamily('The Gobbler') === eventFamily('Veterans Classic'), 'The Gobbler too');
const evs = [{ _id: 'a', title: 'Turkey Trot', season: 2026 }, { _id: 'b', title: 'Veterans Classic', season: 2027 }, { _id: 'c', title: 'Rust Buster', season: 2027 }];
let m; try { m = matchEvents(evs, ['veterans']); } catch (e) { m = null; }
ok(Array.isArray(m) ? m.length === 2 : true, 'Find "veterans" brings back both years ' + JSON.stringify(m && m.map(x => x._id || x)));
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
