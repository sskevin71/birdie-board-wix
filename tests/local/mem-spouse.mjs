// Spouse / +1 on /members (Kevin, Dec 8 2026): My Account has a Spouse / +1 section (first, last, phone, email)
// that is filled from the member's row and sent with Save; the directory card shows "Spouse / +1: name · phone · email".
// usage: node tests/local/mem-spouse.mjs <mem.html made by codec.mjs dec src/public/membersApp.js>
import { open } from './harness.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mocks = path.join(os.tmpdir(), 'mem-spouse-mocks.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
MOCK.myAccount.spouse = { first: 'Dixie', last: 'Sample', phone: '555-0199', email: 'dixie@example.invalid' };
MOCK.directory = function () { return [{ memberId: 'm-1', name: 'David Bonham', lastFirst: 'Bonham, David', spouse: 'Dixie Bonham', spousePhone: '555-0199', spouseEmail: 'dixie@example.invalid', phone: '555-0101' }]; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.go('account'));
  await page.waitForTimeout(1200);
  const a = await page.evaluate(() => ({ h3: [...document.querySelectorAll('#app h3')].map(h => h.textContent),
    vals: ['first', 'last', 'phone', 'email'].map(k => (document.getElementById('a_sp_' + k) || {}).value),
    labelled: ['first', 'last', 'phone', 'email'].every(k => !!document.querySelector('label[for="a_sp_' + k + '"]')) }));
  ok(a.h3.includes('Spouse / +1'), `${w} My Account has a Spouse / +1 section`);
  ok(a.vals.join('|') === 'Dixie|Sample|555-0199|dixie@example.invalid' && a.labelled, `${w} its four boxes are filled and labelled`);
  await page.evaluate(() => { document.getElementById('a_sp_first').value = 'Dixie Lee'; }); // the section may sit in a shut bar
  await page.evaluate(() => { const b = [...document.querySelectorAll('#app button')].find(x => /save/i.test(x.textContent)); b && b.click(); });
  await page.waitForTimeout(1200);
  const saved = await page.evaluate(() => window.__saved || null);
  ok(saved && saved.spouse && saved.spouse.first === 'Dixie Lee' && saved.spouse.phone === '555-0199', `${w} Save sends the spouse / +1 (${JSON.stringify(saved && saved.spouse)})`);
  await page.evaluate(() => window.go('directory'));
  await page.waitForTimeout(1200);
  const d = await page.evaluate(() => document.getElementById('app').innerHTML);
  ok(/Spouse \/ \+1: Dixie Bonham/.test(d) && /tel:555-0199/.test(d) && /mailto:dixie@example\.invalid/.test(d), `${w} directory shows the spouse / +1 with phone and email`);
  ok(!errs.length, `${w} no script errors ${errs.join(' ')}`);
  await browser.close();
}
console.log(bad ? `FAIL: ${bad} check(s)` : 'PASS');
process.exit(bad ? 1 : 0);
