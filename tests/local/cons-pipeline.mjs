// DESK-004 step 4 (Dec 7 2026): the desk's Pipeline on /signature-brand-strategies (block bbs-cons1 in HOME_HTML) and its rules
// (src/backend/pipeline.js). Made-up clients only.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js HOME_HTML /tmp/home.html && node tests/local/cons-pipeline.mjs /tmp/home.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { openClient } from './client-harness.mjs';
import { PIPE_STAGES, stageOf, cleanStage } from '../../src/backend/pipeline.js';
const html = process.argv[2]; if (!html) throw new Error('usage: cons-pipeline.mjs <home.html>');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
// rules
ok(PIPE_STAGES.map(s => s.k).join() === 'lead,proposal,signed,setup,open,eventday,wrap,paid', 'rules: the desk\'s 8 stages in order');
ok(stageOf({ settings: {} }).stage === '' && stageOf({ settings: { consultStage: { stage: 'bogus' } } }).stage === '' && stageOf({ settings: { consultStage: { stage: 'setup', nextStep: 'x' } } }).stage === 'setup', 'rules: no stage is not guessed; unknown stage reads as not set');
let threw = ''; try { cleanStage({ stage: 'nope' }, 'A'); } catch (e) { threw = e.message; } ok(threw === 'Pick a stage.', 'rules: bad stage refused');
const cs = cleanStage({ stage: 'open', nextStep: ' Push <b>sign-ups</b>\nnow ' + 'x'.repeat(300) }, 'Sample consultant', new Date('2026-12-08T05:00:00Z'));
ok(cs.stage === 'open' && cs.nextStep.length === 200 && !/[<>\n]/.test(cs.nextStep) && cs.by === 'Sample consultant' && cs.at === '2026-12-08T05:00:00.000Z', 'rules: next step one line, no tags, 200 characters; who and when kept');
// page
const base = fs.readFileSync(new URL('./cl-mocks.js', import.meta.url), 'utf8');
const EV = (i, t, d, org, client) => ({ id: 'e' + i, orgId: org, client, title: t, startDate: d, course: 'Sample Course', status: 'open' });
const cons = { ok: true, owner: false, name: 'Sample consultant', brand: { title: 'Sample Brand Company', logoUrl: '', primaryColor: '#0b2e1c', accentColor: '#c49a52' }, clientCount: 3, next: [], events: [], help: 0,
  clients: [{ id: 'c1', title: 'Sample charity', logoUrl: '', next: EV(1, 'Spring Charity Golf Day', '2027-04-10T15:00:00Z', 'c1', 'Sample charity'), eventCount: 1, status: 'active', admins: [], page: '', stage: 'setup', nextStep: 'Set the entry fee' },
    { id: 'c2', title: 'Second client', logoUrl: '', next: null, eventCount: 0, status: 'setup · hidden', admins: [], page: '', stage: '', nextStep: '' },
    { id: 'c3', title: 'Third client', logoUrl: '', next: null, eventCount: 0, status: 'active', admins: [], page: '', stage: 'lead', nextStep: '' }] };
const f = path.join(os.tmpdir(), 'cons-pipe-mocks.js');
fs.writeFileSync(f, base + `\nCLIENT.c_p = JSON.parse(JSON.stringify(CLIENT.home)); CLIENT.c_p.cons = ${JSON.stringify(cons)};\n`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, 'c_p', w); const tag = 'consultant ' + w;
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.__sent = []; const o = window.parent.postMessage; addEventListener('message', () => {}); });
  const tl = await page.$eval('[data-cs="pipeline"]', b => b.textContent);
  ok(/Pipeline/.test(tl) && /1 stage not set/.test(tl), tag + ': Pipeline tile says 1 stage not set (' + tl.trim() + ')');
  await page.click('[data-cs="pipeline"]'); await page.waitForTimeout(200);
  const s = await page.evaluate(() => ({ bar: [...document.querySelectorAll('#bbsCons .cs-sbar button')].map(b => b.textContent), lanes: [...document.querySelectorAll('#bbsCons .cs-lane h4')].map(h => h.textContent), side: document.documentElement.scrollWidth > innerWidth + 1, minTap: Math.min(...[...document.querySelectorAll('#bbsCons .cs-sbar button')].map(b => b.getBoundingClientRect().height)) }));
  ok(s.bar.length === 10 && /^All3$/.test(s.bar[0]) && s.bar.some(b => /^Setup1$/.test(b)) && s.bar.some(b => /^Stage not set1$/.test(b)), tag + ': stage bar All + 8 stages + Stage not set with counts');
  ok(s.lanes.join('|') === 'Lead · 1|Setup · 1|Stage not set · 1', tag + ': lanes only for stages with clients (' + s.lanes.join('|') + ')');
  ok(!s.side && s.minTap >= 44, tag + ': no sideways scroll, stage buttons 44 px');
  await page.click('[data-csf="setup"]'); await page.waitForTimeout(150);
  ok((await page.$$eval('#bbsCons .cs-pc', d => d.map(x => x.getAttribute('data-csq')))).join() === 'c1', tag + ': Setup filter shows only Sample charity');
  await page.click('[data-csf="all"]'); await page.waitForTimeout(150);
  await page.click('[data-csq="c2"] > summary'); await page.waitForTimeout(150);
  // collect what the block sends to the page code
  await page.evaluate(() => { window.__out = []; const P = window.parent; const orig = P.postMessage.bind(P); P.postMessage = (m, o) => { window.__out.push(m); return orig(m, o); }; });
  await page.click('[data-csqid="c2"]'); await page.waitForTimeout(150);
  ok(/Pick a stage/.test(await page.$eval('#bbsCons', e => e.textContent)) && !(await page.evaluate(() => window.__out.some(m => m && m.type === 'bbs-cons-stage'))), tag + ': Save with no stage says Pick a stage, sends nothing');
  if (!(await page.$('[data-csqs="c2"]'))) { await page.click('[data-csq="c2"] > summary'); await page.waitForTimeout(150); }
  await page.selectOption('[data-csqs="c2"]', 'signed'); await page.fill('[data-csqn="c2"]', 'Book the course');
  await page.click('[data-csqid="c2"]'); await page.waitForTimeout(150);
  const sent = await page.evaluate(() => window.__out.filter(m => m && m.type === 'bbs-cons-stage'));
  ok(sent.length === 1 && sent[0].org === 'c2' && sent[0].stage === 'signed' && sent[0].nextStep === 'Book the course', tag + ': Save sends bbs-cons-stage for c2 (signed, next step)');
  await page.evaluate(() => window.postMessage({ type: 'bbs-cons-staged', org: 'c2', ok: true, stage: 'signed', nextStep: 'Book the course' }, '*')); await page.waitForTimeout(200);
  const a = await page.evaluate(() => ({ lanes: [...document.querySelectorAll('#bbsCons .cs-lane h4')].map(h => h.textContent), t: document.getElementById('bbsCons').textContent }));
  ok(a.lanes.join('|') === 'Lead · 1|Signed · 1|Setup · 1' && /Saved\./.test(a.t), tag + ': after the save the client moves to Signed, Saved shown');
  await page.evaluate(() => window.postMessage({ type: 'bbs-cons-staged', org: 'c3', ok: false, error: 'Consultants of this client only.' }, '*')); await page.waitForTimeout(200);
  ok(/Consultants of this client only\./.test(await page.$eval('#bbsCons', e => e.textContent)), tag + ': a refused save shows the server\'s words');
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
const pc = fs.readFileSync(new URL('../../src/pages/Signature Brand Strategies.emu26.js', import.meta.url), 'utf8');
ok(/m\.type === 'bbs-cons-stage'[\s\S]{0,400}consultantClientStage\(org/.test(pc), 'page code: bbs-cons-stage calls consultantClientStage');
const be = fs.readFileSync(new URL('../../src/backend/clients.web.js', import.meta.url), 'utf8');
ok(/export const consultantClientStage = webMethod\(Permissions\.SiteMember[\s\S]{0,200}_consClientCheck\(orgId\)/.test(be), 'backend: consultantClientStage checks _consClientCheck first (owner or a consultant of that client)');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
