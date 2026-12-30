// The board's step list on MGA Admin: every screen and button at phone, tablet and computer widths, first load and after a
// refresh. The answers come from the site's own rules (steps-demo.mjs), so a button that should be refused is refused.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-steps.mjs /tmp/board.html [shots dir]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs'; import { demoScript, SAMPLE } from './steps-demo.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), html = process.argv[2] || '/tmp/board.html', shots = process.argv[3] || '';
let bad = 0; const ok = (c, t) => { if (!c) { bad++; } if (!c || process.env.V) console.log((c ? 'ok   ' : 'FAIL ') + t); };
const mocks = path.join(os.tmpdir(), `steps-mocks-${process.pid}.js`);
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + '\n' + demoScript(SAMPLE) + `
MOCK.boardSteps=function(ev,as){return window.__hide?{hidden:true,mode:'trial'}:StepsDemo.load('e1',as)};MOCK.boardStepDo=function(ev,p,as){return StepsDemo.press('e1',p,as)};MOCK.boardStepsReset=function(){return StepsDemo.reset('e1')};`);
const only = process.env.W ? [+process.env.W] : [320, 390, 768, 1280];
for (const w of only) {
  const { browser, page, errs } = await open(html, mocks, w), T = t => `${w}px: ${t}`;
  page.setDefaultTimeout(6000); const $ = s => page.locator(s), txt = async s => (await $(s).first().innerText().catch(() => '')), wait = (n = 120) => page.waitForTimeout(n);
  const as = async v => { await $('#stAs').selectOption(v); await wait(); }, list = async () => { if (await $('[data-do=list]').count()) { await $('[data-do=list]').click(); await wait(); } };
  const openStep = async id => { const d = page.locator(`details.st-p:has([data-st="${id}"])`); if (await d.count() && !(await d.first().evaluate(e => e.open))) { await d.first().locator('summary').click(); await wait(120); } await page.locator(`.st-r[data-st="${id}"]`).click(); await wait(); };
  const shot = async n => { if (shots) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, `${w}-${n}.png`), fullPage: true }); } };
  const fit = async n => { const r = await page.evaluate(() => { const o = []; if (document.documentElement.scrollWidth > innerWidth + 1) o.push('page wider than the screen ' + document.documentElement.scrollWidth);
    document.querySelectorAll('.st *,.st-tile,.st-tile *').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 16 && e.textContent.trim()) o.push('small text ' + f + ' ' + e.textContent.trim().slice(0, 30));
      if (/^(BUTTON|SELECT|INPUT|TEXTAREA|SUMMARY)$/.test(e.tagName) && e.type !== 'radio' && r.height < 44) o.push('short control ' + Math.round(r.height) + ' ' + (e.textContent || e.id).trim().slice(0, 30)); if (r.right > innerWidth + 1) o.push('off the edge ' + e.tagName + ' ' + e.textContent.trim().slice(0, 30)); });
    document.querySelectorAll('.st-top .st-h1').forEach(e => { if (getComputedStyle(e).color !== 'rgb(255, 255, 255)') o.push('title not readable'); }); if (document.querySelector('.st .bb-ic,.st .bbpro')) o.push('stray icon');
    if (/birdie board/i.test((document.querySelector('.st') || {}).innerText || '')) o.push('business name on the page'); return [...new Set(o)].slice(0, 6); }); ok(!r.length, T(n + ' fits: ' + r.join(' | '))); };
  // Today
  await page.evaluate(() => go('home')); await wait(1200);
  ok(/Board steps: 1 of 22 done|Board steps: \d+ of \d+ done/.test(await txt('#stTile')), T('Today shows the step count: ' + await txt('#stTile'))); await fit('Today'); await shot('0-today');
  await $('#stTile').click(); await wait(500); ok(await $('.st-r').count() === 27, T('the list shows all 27 steps: ' + await $('.st-r').count())); await fit('list'); await shot('1-list');
  ok(/Nobody on the board is emailed/.test(await txt('.st-try')), T('it says nobody is emailed'));
  // every step opens for every person, with no page error
  for (const who of ['', 'president', 'handicap', 'website', 'food', 'treasurer', 'vice']) { await as(who);
    const r = await page.evaluate(() => { const o = [], ids = [...document.querySelectorAll('.st-r')].map(b => b.dataset.st);
      for (const id of ids) { document.querySelector(`.st-r[data-st="${id}"]`).click(); const h = document.querySelector('.st-top .st-h1'), wide = document.documentElement.scrollWidth > innerWidth + 1, small = [...document.querySelectorAll('.st button,.st input:not([type=radio]),.st select,.st textarea')].some(e => e.offsetParent && e.getBoundingClientRect().height < 44);
        if (!h || h.textContent.length < 4 || !document.querySelector('[data-do=list]') || wide || small) o.push(id + (wide ? ' wide' : '') + (small ? ' short button' : '')); document.querySelector('[data-do=list]').click(); } return [ids.length, ...o]; });
    ok(r[0] === 27 && r.length === 1, T(`${who || 'Kevin'} opens all 27 steps: ` + r.join(' '))); }
  // Kurt
  await as('president'); ok(/Kurt, \d+ jobs? (is|are) ready for you/.test(await txt('.st-you')), T('Kurt sees what is his: ' + (await txt('.st-you')).split('\n')[0]));
  await $('.st-you [data-st=rules]').click(); await wait(); await fit('approve'); await shot('2-approve');
  await $('[data-do=done]').click(); await wait(); ok(/Answer every question/.test(await txt('.st-e')), T('Approve waits for his answers'));
  await $('.st-q input[value="116"]').check(); await $('.st-q[data-q="1"] input').fill('White'); await $('[data-do=askback]').click(); await wait();
  ok(await $('.st-q input[value="116"]').isChecked() && await $('.st-q[data-q="1"] input').inputValue() === 'White', T('opening Send back keeps his answers'));
  await $('[data-do=back]').click(); await wait(); ok(/Say what to change/.test(await txt('.st-e')), T('Send back needs a reason'));
  await $('#stN').fill('Make it 116.'); await $('[data-do=back]').click(); await wait(); ok(/This would go to Kevin/.test(await txt('.st-mail')) && /Make it 116/.test(await txt('.st-mail')), T('sent back: only Kevin would hear')); await shot('3-sent-back');
  await list(); await as(''); await openStep('rules'); await $('[data-do=resend]').click(); await wait(); ok(/This would go to Kurt/.test(await txt('.st-mail')), T('Kevin sends it again to Kurt'));
  await list(); await as('president'); await $('.st-you [data-st=rules]').click(); await wait(); await $('.st-q input[value="_"]').check(); await wait(100); await $('.st-q[data-q="0"] [data-oth]').fill('120'); await $('.st-q[data-q="1"] input').fill('White'); await $('[data-do=done]').click(); await wait();
  ok(/Kurt approved the rules/.test(await txt('.st-mail')) && /116 or 124 players\? 120/.test(await txt('.st-mail')) && await $('[data-do=undo]').count() === 1, T('approved, with his own answer in the email')); await fit('approved'); await shot('4-approved');
  await list(); await as(''); ok(/Kevin/.test(await txt('.st-you')) && await $('.st-you [data-st=release]').count() === 1, T('now Kevin can release it'));
  await openStep('release'); await $('[data-do=done]').click(); await wait(); ok(/Kevin released the event/.test(await txt('.st-mail')), T('released'));
  // Pete, James, Zip
  await list(); await as('website'); await openStep('signupEmail'); await fit('email'); await shot('5-email'); await $('[data-t]').fill('Come and play.'); await $('[data-s]').fill(''); await $('[data-do=done]').click(); await wait(); ok(/needs a subject/.test(await txt('.st-e')) && await $('[data-t]').inputValue() === 'Come and play.', T('an empty subject is refused and his words stay'));
  await $('[data-s]').fill('Sign up'); await $('[data-do=done]').click(); await wait(); ok(/Pete approved the sign-up email/.test(await txt('.st-mail')), T('Pete approves the email'));
  await list(); await openStep('reminders'); ok(await $('[data-w]').count() === 2, T('reminder and last call are both there')); await $('[data-do=done]').click(); await wait(); ok(/approved the reminders/.test(await txt('.st-mail')), T('Pete approves the reminders'));
  await list(); await as('handicap'); await openStep('lock'); await fit('lock'); await shot('6-lock'); const d0 = await $('#stD').inputValue(); await $('#stH').fill('18:00'); await $('[data-do=done]').click(); await wait(); ok(/James set the handicap lock: .*6:00 PM/.test(await txt('.st-mail')), T('James sets the lock at 6 PM Central: ' + d0 + ' ' + (await txt('.st-mail b'))));
  await list(); ok(/Locks .*6:00 PM/.test(await txt('.st-r[data-st=lock]')), T('the list shows the lock time')); await as('food'); await openStep('food'); ok(await $('[data-go=fb]').count() === 1, T('Zip has a button to the food order')); await shot('7-food'); await $('[data-do=done]').click(); await wait(); ok(/Zip has ordered the food/.test(await txt('.st-mail'))  && /Next:/.test(await txt('.st-mail')), T('Zip has ordered the food')); await shot('8-food-done');
  await $('[data-do=undo]').click(); await wait(); ok(/Not done after all/.test(await txt('.st-mail')), T('Zip can take it back'));
  await list(); await as('president'); await openStep('crew'); await $('[data-do=done]').click(); await wait(); ok(/both names/.test(await txt('.st-e')), T('the money table needs both names')); await $('#stA').fill('Zip'); await $('#stB').fill('Jason'); await $('[data-do=done]').click(); await wait(); ok(/Money table: Zip and Jason/.test(await txt('.st-mail')), T('names saved'));
  // the rest, in order, each by its owner
  const seq = [['', 'signupSent', 'pretend'], ['handicap', 'hcpFinal'], ['', 'remSent', 'pretend'], ['', 'signupClosed', 'pretend'], ['president', 'minutes'], ['handicap', 'pairings'], ['', 'pairingsOk'], ['food', 'food'], ['president', 'holes'], ['', 'cards'], ['', 'table'], ['', 'scores'], ['treasurer', 'skins'], ['', 'checked'], ['vice', 'approved'], ['', 'posted'], ['', 'list', 'skip'], ['', 'noshows'], ['treasurer', 'hio'], ['', 'ghin']];
  for (const [who, id, what] of seq) { await list(); await as(who); await openStep(id); const b = $(`[data-do=${what || 'done'}]`); if (!await b.count()) { ok(false, T(`${who || 'Kevin'} has no button on ${id}: ` + (await txt('.st')).slice(0, 200))); continue; } await b.click(); await page.waitForFunction(() => /✓|Not needed/.test((document.querySelector('.st-top') || {}).innerText || '') || document.querySelector('.st-e'), null, { timeout: 5000 }).catch(() => 0); ok(/✓|–|Not needed/.test(await txt('.st-top')), T(`${who || 'Kevin'} does ${id}`)); }
  await list(); await as(''); ok(/21 of 21 jobs done|22 of 22 jobs done/.test(await txt('.st-top')), T('everything done: ' + (await txt('.st-top')).split('\n').pop())); ok(await $('details.st-p[open]').count() === 0, T('finished parts close themselves')); await fit('all done'); await shot('9-done');
  await page.evaluate(() => go('steps')); await wait(400); ok(/of \d+ jobs done/.test(await txt('.st-top')), T('opened again: same list'));
  await $('#stReset').click(); await wait(400); ok(await $('.st-r.done').count() <= 1, T('start over clears it: ' + await $('.st-r.done').count()));
  await $('#stReset').scrollIntoViewIfNeeded(); await openStep('food'); await $('[data-go=fb]').click(); await wait(600); ok(await page.evaluate(() => S.cur) === 'fb', T('the food order opens'));
  await page.evaluate(() => { window.__hide = true; go('home'); }); await wait(1000); ok(await $('#stTile').count() === 0, T('not open to the board yet: no tile on Today'));
  await page.evaluate(() => go('steps')); await wait(400); ok(/not open to the board yet/.test(await txt('#stRoot')), T('and the screen says so'));
  const calls = await page.evaluate(() => window.__calls.filter(c => c === 'boardSteps').length); ok(calls < 260, T('no screen keeps asking the server: ' + calls));
  ok(!errs.length, T('no page errors: ' + errs.join(' | '))); await browser.close(); console.log(w + 'px checked');
}
fs.unlinkSync(mocks); console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
