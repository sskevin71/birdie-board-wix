// Golfer names in name format (Kevin, Jan 1 2027). usage: node tests/local/golfer-name.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/public/golferName.js'), 'utf8');
const { nameCase, nameFix, phoneText } = await import('data:text/javascript,' + encodeURIComponent(src));
let bad = 0; const is = (got, want, t) => { const c = got === want; console.log((c ? 'ok   ' : 'FAIL ') + (t || want) + (c ? '' : ' got ' + got)); if (!c) bad++; };
for (const [a, b] of [['sample golfer', 'Sample Golfer'], ['Sample golfer', 'Sample Golfer'], ['sam mcdonald', 'Sam McDonald'], ['Sam Mcdonald', 'Sam Mcdonald'], ['Sam McDonald', 'Sam McDonald'], ["pat o'brien", "Pat O'Brien"], ['pat o’brien', 'Pat O’Brien'], ["tony d'angelo", "Tony D'Angelo"],
  ['maria de la cruz', 'Maria de la Cruz'], ['Maria De La Cruz', 'Maria De La Cruz'], ['juan del rio', 'Juan del Rio'], ['jan van der berg', 'Jan van der Berg'], ['dick van dyke', 'Dick Van Dyke'], ['otto von sample', 'Otto von Sample'], ['de sample', 'De Sample'],
  ['sam sample jr', 'Sam Sample Jr'], ['Sam Sample JR', 'Sam Sample JR'], ['sam sample jr.', 'Sam Sample Jr.'], ['sam sample iii', 'Sam Sample III'], ['sam sample iv', 'Sam Sample IV'], ['d-dub', 'D-Dub'], ['D-Dub', 'D-Dub'], ['ann smith-jones', 'Ann Smith-Jones'],
  ['tj sample', 'TJ Sample'], ['aj sample', 'AJ Sample'], ['j.r. sample', 'J.R. Sample'], ['al sample', 'Al Sample'], ['ty sample', 'Ty Sample'], ['bo sample', 'Bo Sample'], ['kim ng', 'Kim Ng'], ['SAM SAMPLE', 'Sam Sample'], ['TJ SAMPLE', 'TJ Sample'], ['SAM SAMPLE III', 'Sam Sample III'], ['SAM McDONALD', 'SAM McDONALD'],
  ['JD', 'JD'], ['william (bill) sample', 'William (Bill) Sample'], ['"bubba" sample', '"Bubba" Sample'], ['josé álvarez', 'José Álvarez'], ['élan sample', 'Élan Sample'], ['sam leblanc', 'Sam LeBlanc'], ['sam mack', 'Sam Mack'], ['mcsample', 'McSample'], ['LeRoy sample', 'LeRoy Sample'], ['', ''], ['sample 12', 'Sample 12']]) is(nameCase(a), b, JSON.stringify(a) + ' -> ' + b);
is(nameCase('sam ', { open: true }), 'Sam ', 'still typing: the finished word gets its capital');
is(nameCase('maria de ', { open: true }), 'Maria de ', 'still typing: de waits for the next word');
is(nameCase('Bell hooks', { keep: { hooks: 1 } }), 'Bell hooks', 'a word he put back to lowercase stays');
is(nameCase('de la cruz', { box: 'last' }), 'de la Cruz', 'last name box: de la Cruz'); is(nameCase('van der berg', { box: 'last' }), 'van der Berg', 'last name box: van der Berg'); is(nameCase('van dyke', { box: 'last' }), 'Van Dyke', 'last name box: Van Dyke'); is(nameCase('sample iii', { box: 'last' }), 'Sample III'); is(nameCase('tj', { box: 'first' }), 'TJ', 'first name box: TJ'); is(nameCase('sam', { box: 'first' }), 'Sam', 'first name box');
is(nameCase('mcsample, pat', { box: 'last' }), 'McSample, Pat', 'last name first: McSample, Pat'); is(nameCase('de la cruz, maria', { box: 'last' }), 'de la Cruz, Maria', 'last name first: de la Cruz, Maria');
is(nameFix('  sam   sample '), 'Sam Sample', 'server: no capital at all, put right');
is(nameFix('Jan van Dyke'), 'Jan van Dyke', 'server: a name with a capital is left alone'); is(nameFix(null), '', 'server: nothing typed');
is(phoneText('+1 (555) 010-0100'), '555-010-0100'); is(phoneText('5550100100'), '555-010-0100'); is(phoneText('+44 20 7946 0958'), '+44 20 7946 0958');
for (const [a] of [['sam sample'], ["pat o'brien-mcdonald iii"], ['maria de la cruz']]) is(nameCase(nameCase(a)), nameCase(a), 'doing it twice changes nothing: ' + a);
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
