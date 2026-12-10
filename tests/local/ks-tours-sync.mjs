// KS-004: writes src/backend/tourLibrary.js from data/katie/tour-events.json (the repo's copy of the tour library).
// usage: node tests/local/ks-tours-sync.mjs        (write)   |   node tests/local/ks-tours-sync.mjs --check   (exit 1 if out of date)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const lib = JSON.parse(fs.readFileSync(path.join(root, 'data/katie/tour-events.json'), 'utf8'));
const out = '// KS-004 tour library for player pages. MADE FROM data/katie/tour-events.json by tests/local/ks-tours-sync.mjs: edit the JSON, then run the script.\n' +
  '// Public tour schedule pages only; anything a tour page does not say is null ("to confirm").\n' +
  'export const TOUR_LIBRARY = ' + JSON.stringify({ updated: lib.updated, tours: lib.tours, events: lib.events }, null, 1) + ';\n';
const file = path.join(root, 'src/backend/tourLibrary.js');
if (process.argv.includes('--check')) { const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === out; console.log(same ? 'ok   tourLibrary.js matches data/katie/tour-events.json' : 'FAIL tourLibrary.js is out of date: run node tests/local/ks-tours-sync.mjs'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, out); console.log('wrote', file, lib.events.length, 'events');
