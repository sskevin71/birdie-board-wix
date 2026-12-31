// Bill Henry's Weekend Rack: a price or rule changed on Setup counts from today on, and days already played keep the numbers they were played at
// (Kevin, Dec 31 2026: the set-up governs, and changes are tracked). Before this, changing the buy-in changed every past weekend's money too.
// The two parts have to add up to the buy-in, so the pots and what each man pays are one number.   Safe to run again.
// usage: node tests/local/rack-setup-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const f = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/public/rackApp.js'), m = fs.readFileSync(f, 'utf8').match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/);
let h = JSON.parse(m[2]); const was = h, miss = [];
for (const [a, b] of [
  ['xe=()=>({...J,...e.ev&&e.ev.settings||{}}),', 'rkNow=()=>({...J,...e.ev&&e.ev.settings||{}}),xe=()=>{let t=te(new Date()),s=e.day&&e.day<t&&(e.ev&&e.ev.settingsLog||[]).filter(a=>a.until>e.day).sort((a,n)=>a.until.localeCompare(n.until))[0];return s?{...J,...s.settings||{}}:rkNow()},'],
  ['function Pe(t,s){let a=', 'function Pe(t,s){s=rkNow();let a='],
  ['Q(d=>{d.settings={...J,...d.settings||{},...o}},"Setup saved.")', '((o.teamPer||0)+(o.skinsPer||0)!==o.buyIn)?(e.err=`The team games and skins have to add up to the buy-in: $${o.teamPer||0} and $${o.skinsPer||0} is $${(o.teamPer||0)+(o.skinsPer||0)}, not $${o.buyIn}.`,C()):Q(d=>{let q={...J,...d.settings||{}},z={...q,...o},y=te(new Date());if(JSON.stringify(q)!==JSON.stringify(z)&&!(d.settingsLog||[]).some(x=>x.until===y))d.settingsLog=[...d.settingsLog||[],{until:y,settings:q}];d.settings=z},"Setup saved. It counts from today on; days already played keep their numbers.")'],
  ['Mr. Bill changes these any time; they apply to every day.', 'Mr. Bill changes these any time; they count from today on. Days already played keep the numbers they were played at.'],
]) { if (h.includes(b)) continue; if (h.split(a).length !== 2) { miss.push(a.slice(0, 50)); continue; } h = h.replace(a, () => b); }
if (!miss.length && h !== was) fs.writeFileSync(f, m[1] + JSON.stringify(h) + m[3]);
console.log(miss.length ? 'NOT PATCHED: ' + miss.join('; ') : h === was ? 'already done' : 'patched'); process.exit(miss.length ? 1 : 0);
