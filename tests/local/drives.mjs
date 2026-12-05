// Checks src/backend/drives.js (minimum drives per player, Dec 5 2026). usage: node tests/local/drives.mjs
import { normDrives, drivesText } from '../../src/backend/drives.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const th = f => { try { f(); return ''; } catch (e) { return e.message; } };
ok(normDrives(null) === null && normDrives('') === null && normDrives(false) === null, 'none: null');
ok(JSON.stringify(normDrives({ count: '4', per: '18' })) === '{"count":4,"per":18}', '4 over 18');
ok(JSON.stringify(normDrives({ count: 2, per: 9 })) === '{"count":2,"per":9}', '2 on each 9');
ok(/how many drives/.test(th(() => normDrives({ count: '', per: 18 }))), 'ticked with no number is refused');
ok(/At most 9/.test(th(() => normDrives({ count: 10, per: 9 }))), 'more than 9 on a nine is refused');
ok(drivesText({ count: 4, per: 18 }) === 'Minimum 4 drives per player over 18 holes', 'text over 18');
ok(drivesText({ count: 2, per: 9 }) === 'Minimum 2 drives per player on each 9 holes (front and back)', 'text per 9');
ok(drivesText({ count: 1, per: 18 }) === 'Minimum 1 drive per player over 18 holes' && drivesText(null) === '', 'singular, and none');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
