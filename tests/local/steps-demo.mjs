// The board's step list running by itself in a browser, on the site's own rules (backend/eventSteps.js) and screen
// (steps-block.html), with nothing behind it: no server, no saved data, no email. Used by board-steps.mjs and for a private
// page to try the buttons on.
// usage: import { demoScript, SAMPLE } from './steps-demo.mjs'   data: { board, events: [{ event, rulesText, words, questions, emailsOff, lockDate }] }
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const iso = d => new Date(d).toISOString(), day = n => iso(Date.now() + n * 864e5);
const P = (id, firstName, boardTitle) => ({ _id: id, firstName, lastName: 'Sample', boardTitle, active: true, email: id + '@example.invalid' });
const W = (kind, subject, sendAt, perPlayer) => ({ kind, subject, text: `Dear MGA Members,\n\n${subject}.\n\nSterling Country Club MGA`, sendAt, status: 'suggested', perPlayer: !!perPlayer });
export const SAMPLE = {
  board: [P('kurt', 'Kurt', 'President'), P('jason', 'Jason', 'Vice President'), P('james', 'James', 'Handicap Chairman'), P('zip', 'Zip', 'Food & Beverage Chairman'), P('pete', 'Pete', 'Website Chairman'), P('jon', 'Jon', 'Incoming Treasurer'), P('kevin', 'Kevin', 'Tournament Chairman')],
  events: [{ event: { _id: 'e1', title: 'Sample Event 1', startDate: day(30), signupOpens: day(-2), deadline: day(26), status: 'open' }, lockDate: day(25), emailsOff: '',
    rulesText: 'Sample Event 1\n\nDate:\n  Saturday\n\nFormat:\n  Individual stroke play\n\nEntry Fee:\n  $50\n\nRules:\n  Play it as it lies.',
    questions: [{ q: '116 or 124 players?', why: 'The 2026 event held 116. The site is set to 124.', options: ['116', '124'] }, 'Which tees?'],
    words: { announce: W('announce', 'Sign-up is open', day(-2)), reminder: W('reminder', 'Still time to sign up', day(25)), lastCall: W('lastCall', 'Last call', day(26)), handicap: W('handicap', 'Your handicap: {playsTo}', day(25), true) } }]
};
/** window.StepsDemo: { events, load(eventId, as), press(eventId, p, as), reset(eventId), outbox } */
export function demoScript(data) {
  const read = f => fs.readFileSync(path.join(here, '../../src/backend', f), 'utf8').replace(/^import .*$/gm, '').replace(/^export (const|function)/gm, '$1');
  const src = `const { waitsForRelease, signupHeld } = (() => {${read('signupHold.js')}; return { waitsForRelease, signupHeld }; })();\n` + read('eventSteps.js');
  return `window.StepsDemo=(function(){${src}
var DATA=${JSON.stringify(data).replace(/</g, '\\u003c')},ROWS={},OUT=[],owner=officer(DATA.board,'tournament');
function item(id){return DATA.events.filter(function(e){return e.event._id===id})[0]||DATA.events[0]}
function facts(id,as){var x=item(id),rows=Object.values(ROWS[x.event._id]||{}),l=rows.filter(function(r){return r.step==='lock'&&r.status==='done'})[0];
 return {trial:true,event:x.event,board:DATA.board,rows:rows,messages:[],lockDate:(l&&l.when)||x.lockDate,emailsOff:x.emailsOff||'',rulesText:x.rulesText,me:as?officer(DATA.board,as)||owner:owner,owner:!as,now:new Date(),x:x}}
function load(id,as){var f=facts(id,as),v=buildSteps(f),w=JSON.parse(JSON.stringify(f.x.words||{}));f.rows.forEach(function(r){(r.words||[]).forEach(function(k){if(w[k.kind]){w[k.kind].subject=k.subject;w[k.kind].text=k.text}})});
 return JSON.parse(JSON.stringify(Object.assign(v,{mode:'trial',as:as||'',me:{id:f.me._id,name:f.me.firstName},rulesText:f.rulesText,questions:f.x.questions||[],lockDate:f.lockDate,lockText:whenWords(f.lockDate),words:w})))}
function doIt(id,p,as){var f=facts(id,as),e=f.x.event._id;p.questions=f.x.questions||[];(p.words||[]).forEach(function(w){if(!String(w.subject).trim()||!String(w.text).trim())throw new Error('The email needs a subject and a message.')});
 var r=press(f,p);if(r.error)throw new Error(r.error);if(p.words&&p.what==='done')r.row.words=p.words;r.row.told=r.tell==='board'&&r.row.status==='done';(ROWS[e]=ROWS[e]||{})[p.step]=r.row;var mail=null;
 if(r.tell!=='none'){var m=stepEmail(r,buildSteps(facts(id,as)),'(link to this list)'),to=r.tell==='fixer'?[officer(DATA.board,'tournament')]:r.tell==='approver'?[officer(DATA.board,'president')]:listeners(DATA.board);mail={subject:m.subject,text:m.text,to:to.map(function(t){return t.firstName}),sent:0,trial:true};OUT.unshift(mail)}
 return JSON.parse(JSON.stringify({mail:mail,view:load(id,as)}))}
return {events:DATA.events.map(function(x){return {id:x.event._id,title:x.event.title,start:x.event.startDate}}),load:load,press:doIt,reset:function(id){delete ROWS[item(id).event._id];OUT.length=0;return {removed:1}},outbox:OUT}})();`;
}
