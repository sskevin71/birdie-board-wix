// Dated test-mode switch (Kevin, Dec 15 2026: Sterling test mode off on the morning of Dec 16): scripts/data-sync.mjs orgSet.
import { planFile } from '../../scripts/data-sync.mjs';
import fs from 'fs';
const f=new URL("../../data/sterling/test-mode-off.json", import.meta.url).pathname; const j=JSON.parse(fs.readFileSync(f));
const live={ settings:{ testMode:true, testEmail:'x' } };
const get=async()=>live; let bad=0; const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t); if(!c)bad++;};
let p=await planFile(f,j,get,new Date('2026-12-16T11:00:00Z'),true); ok(!Object.keys(p[0].set).length,'before 6 AM: nothing');
p=await planFile(f,j,get,new Date('2026-12-16T12:03:00Z'),true); ok(p[0].set['settings.testMode']===false && Object.keys(p[0].set).length===1,'6:03 AM: only settings.testMode=false');
p=await planFile(f,j,async()=>({settings:{testMode:false}}),new Date('2026-12-16T13:03:00Z'),true); ok(!Object.keys(p[0].set).length,'already off: nothing');
p=await planFile(f,j,get,new Date('2026-12-17T13:00:00Z'),true); ok(!Object.keys(p[0].set).length,'after a day: left alone');
p=await planFile(f,{...j,orgSet:{emailFrom:false}},get,new Date('2026-12-16T13:00:00Z'),true); ok(!Object.keys(p[0].set).length,'other settings refused');
console.log(bad?'FAILED':'ALL OK');
