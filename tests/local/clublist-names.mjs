// Checks the name matching and the membership-type rule in src/backend/clubList.js (no site data needed).
// usage: node tests/local/clublist-names.mjs
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, '../../src/backend/clubList.js'), 'utf8').replace("import wixData from 'wix-data';", 'const wixData = null;');
const tmp = path.join(os.tmpdir(), 'clubList-test.mjs'); fs.writeFileSync(tmp, src);
const m = await import(pathToFileURL(tmp).href);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(m.sameName('Foster', 'Jeffrey', 'Foster', 'Jeff'), 'Jeffrey / Jeff is the same man');
ok(m.sameName('Moore', 'Geno', 'Moore', 'Gene'), 'Geno / Gene');
ok(m.sameName('Cross', 'LC', 'Cross', 'Larry'), 'initials LC / Larry');
ok(m.sameName('Roseberry, III', 'Don', 'Roseberry', 'Don') && m.sameName('OCallaghan', 'Sean', "O'Callaghan", 'Sean') && m.sameName('Squyres (Dues Only)', 'Kevin', 'Squyres', 'Kevin'), 'suffixes, apostrophes and notes in brackets are ignored');
ok(m.sameName('Choi', 'Jordan', 'Choi', 'Yoonsuk  (Jordan)') === false, 'a nickname only in brackets is not a name match (email catches it)');
ok(!m.sameName('Williams', 'David', 'Williams', 'Doug') && !m.sameName('Davis', 'David', 'Davis', 'Dalton') && !m.sameName('Wright', 'Jeff', 'Wright', 'Jason') && !m.sameName('Hogg', 'Tony', 'Hogg', 'Bruce'), 'different men with one last name stay apart');
ok(!m.typeEligible('Junior') && !m.typeEligible('par prepaid golf ') && m.typeEligible('Golf Waitlist'), 'Junior and Par Prepaid Golf cannot join; Golf Waitlist can (MGA vote, Kevin Dec 16 2026)');
ok(['Family', 'Founder', 'Senior', 'Single', 'Weekday', 'Lifetime Membership', ''].every(m.typeEligible), 'the other membership types can');
ok(m.usesClubList('sterling-mga') && m.usesClubList('sterling-lga') && !m.usesClubList('cox-classic') && !m.usesClubList('sterling-club') && !m.usesClubList(''), 'only Sterling groups use the club list');
console.log(bad ? 'FAIL: ' + bad : 'PASS: club list names');
process.exit(bad ? 1 : 0);
