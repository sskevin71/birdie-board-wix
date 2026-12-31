// Makes src/public/tripDeskApp.js (what the site serves) from tests/local/tripdesk-app.js. usage: node tests/local/tripdesk-build.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.resolve(here, '../../src/public/tripDeskApp.js');
export const deskJs = () => fs.readFileSync(path.join(here, 'tripdesk-app.js'), 'utf8');
export const deskFile = () => '// Running a golf trip: the organizer’s screens and the player’s Pay screen (Kevin, Dec 31 2026).\n// Made by tests/local/tripdesk-build.mjs from tests/local/tripdesk-app.js: edit that, not this file.\nexport const TRIP_DESK_JS = ' + JSON.stringify(deskJs()) + ';\n';
export const saved = () => fs.readFileSync(OUT, 'utf8');
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(OUT, deskFile()); console.log(OUT); }
