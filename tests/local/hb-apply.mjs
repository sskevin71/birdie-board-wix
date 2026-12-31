// The Hole map button on every event or game at a course with a map (Kevin, Dec 31 2026: "Yes, build it"). Puts holelib-block.html into the apps
// below and an empty place for the button next to the course on each of their screens (bbsHoleSlot in a string, bbsHoleSpot for an element).
//   node tests/local/hb-apply.mjs      after editing holelib-block.html, or after a merge took the other side's app file (run cl-apply.mjs too: the client trip pages)
// Sterling MGA screens get none: the apps of the MGA's own pages are not in this list, and a sterling-… group's event is left out by the condition in the hook.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..');
const notMga = "/^sterling-/i.test(String((x.org||{}).id||''))?'':";
const HOOKS = {
  eventCenterApp: [
    // an event's screen (player and organizer)
    ["E(x.playingTo.tee)+' tees':'')+'</div>':'')+(ev.location?'<div>Where</div>", "E(x.playingTo.tee)+' tees':'')+(" + notMga + "bbsHoleSlot(ev.course,d(ev.startDate),x.playingTo&&x.playingTo.tee,ev.title))+'</div>':'')+(ev.location?'<div>Where</div>"],
    // a charity event's screen
    ["R('Course',E(c.courseName||ev.course||''))+", "R('Course',E(c.courseName||ev.course||'')+(" + notMga + "bbsHoleSlot(c.courseName||ev.course,chDay(ev.startDate),'',ev.title)))+"],
    // a trip's golf days on My trips
    ["r.teeTime||r.time].filter(Boolean).join(' · '))+'</div>'}).join('')", "r.teeTime||r.time].filter(Boolean).join(' · '))+bbsHoleSlot(r.course||r.name,r.day||r.date,r.tees,t.title)+'</div>'}).join('')"],
    // a player's own calendar: the Where line of an event's card
    ["([E(e.course),cl].filter(Boolean).join(', ')||tbc())+'</div>", "([E(e.course),cl].filter(Boolean).join(', ')||tbc())+bbsHoleSlot(e.course,span(e),'',e.title)+'</div>"],
    // a golfer's own games
    ["if(g.note)h+='<div class=\"kw\">'+E(g.note)+'</div>';", "h+=bbsHoleSlot(g.course,x.l,'','');\n if(g.note)h+='<div class=\"kw\">'+E(g.note)+'</div>';"],
  ],
  captureApp: [
    ["<h2>Score hole by hole</h2><p class=\"muted\">'+E(D.event.title)+(D.event.format?' · '+E(D.event.format):'')+'</p>", "<h2>Score hole by hole</h2><p class=\"muted\">'+E(D.event.title)+(D.event.format?' · '+E(D.event.format):'')+'</p>'+bbsHoleSlot((D.rounds||[])[o.day-1]||D.event.course,(D.dates||[])[o.day-1]||dayLabel(o.day),'',D.event.title)+'"],
    ["<div class=\"center muted\">'+E(D.event.title)+(D.days>1?' · '+E(dayLabel(o.day)):'')+'</div><div class=\"hhbar\">", "<div class=\"center muted\">'+E(D.event.title)+(D.days>1?' · '+E(dayLabel(o.day)):'')+bbsHoleSlot((D.rounds||[])[o.day-1]||D.event.course,(D.dates||[])[o.day-1]||dayLabel(o.day),'',D.event.title)+'</div><div class=\"hhbar\">"],
  ],
  tripApp: [
    ["[\"Golfers\",String(o.rows.length)]]),a.sampleCard?", "[\"Golfers\",String(o.rows.length)]]),window.bbsHoleSpot(a.name,`Round ${n.n}`,\"\",\"\"),a.sampleCard?"],
  ],
  groupsApp: [
    ["${n.course?` \\xB7 ${n.course}`:\"\"}`),b(\"p\",{},b(\"span\",{class:`ig-pill ${s.key}`},s.text))", "${n.course?` \\xB7 ${n.course}`:\"\"}`),window.bbsHoleSpot(n.course,o.date?st(o.date,!0):\"\",\"\",i.name),b(\"p\",{},b(\"span\",{class:`ig-pill ${s.key}`},s.text))"],
  ],
  charityApp: [
    ["${r([e.dateText,e.startTime,e.courseName].filter(Boolean).join(\" \\xB7 \"))}</p>", "${r([e.dateText,e.startTime,e.courseName].filter(Boolean).join(\" \\xB7 \"))}</p>${window.bbsHoleSlot(e.courseName,e.dateText,\"\",e.title)}"],
  ],
};
const lib = fs.readFileSync(path.join(here, 'holelib-block.html'), 'utf8').trim(), A = '<!--bbs-blk:holelib-->', B = '<!--/bbs-blk:holelib-->';
let bad = 0;
for (const [app, hooks] of Object.entries(HOOKS)) {
  const file = path.join(root, 'src/public', app + '.js'), src = fs.readFileSync(file, 'utf8'), m = src.match(/^([\s\S]*?export const \w+ = )("(?:[^"\\]|\\.)*")(;[\s\S]*)$/); if (!m) throw new Error('shape ' + app);
  let h = JSON.parse(m[2]);
  for (const [was, now] of hooks) { const n = h.split(now).length - 1; if (n === 1) continue; const k = h.split(was).length - 1; if (k !== 1) { bad++; console.log('NOT FOUND ONCE (' + k + ') in ' + app + ': ' + was.slice(0, 80)); continue; } h = h.replace(was, () => now); }
  const i = h.indexOf(A), j = h.indexOf(B), t = A + '\n' + lib + '\n' + B; // first in the page, so it is there before any screen is drawn
  if (i >= 0 && j > i) h = h.slice(0, i) + t + h.slice(j + B.length); else { const k = h.search(/<\/head>/i); if (k < 0) throw new Error('no head in ' + app); h = h.slice(0, k) + t + '\n' + h.slice(k); }
  fs.writeFileSync(file, m[1] + JSON.stringify(h) + m[3]); console.log('applied holelib to', app, hooks.length + ' places', h.length);
}
process.exit(bad ? 1 : 0);
