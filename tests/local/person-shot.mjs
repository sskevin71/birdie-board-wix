// TEMPORARY, never merged: one board member's My Event Center before and after.
import { open } from './harness.mjs'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), base = fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8');
const H = "HOME.me={name:'Jason Travis'};HOME.boardOnly=true;HOME.myOrgs=[];HOME.myTrips=[];HOME.ryder=null;HOME.willett=null;HOME.barnett=null;HOME.cox=null;HOME.barnettTrips=[];HOME.capture=[];HOME.groupAdmins={};HOME.mga={title:'Sterling Country Club MGA'};HOME.sterling={title:'Sterling Country Club MGA',roster:239,withEmail:227,openSignups:0,next:[]};";
const G = { before: "[{id:'bill-henry-ryder-cup',title:'Bill Henry',sub:'',kind:'ryder',role:'player',next:null},{id:'willett-2man',title:'Willett 2-Man Challenge',sub:'',kind:'willett',role:'player',next:null}]", now: '[]', build: '[]' };
for (const w of [390, 1280]) for (const k of Object.keys(G)) {
  fs.writeFileSync('/tmp/ps.js', base + '\n' + H + 'MOCK.myGroups=' + G[k] + ';'); const { browser, page } = await open(process.argv[2], '/tmp/ps.js', w);
  if (k !== 'build') await page.addStyleTag({ content: '#bbsGJ,#bbsGJb{display:none!important}' });
  await page.waitForTimeout(2000); await page.screenshot({ path: path.join(process.env.SHOTS, 'jason-' + k + '-' + w + '.jpg'), type: 'jpeg', quality: 80 }); await browser.close();
}
