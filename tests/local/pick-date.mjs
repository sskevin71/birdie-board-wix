// Picks a day in a My Event Center date box the way a person does (block bbs-datebox): tap the box, go to the month, tap the day.
// page.fill does not work on those boxes: they are read only, so that the phone's own calendar stays shut.
const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export async function pickDate(page, box, day, tap = false) {
  const hit = s => tap ? page.tap(s) : page.click(s);
  await hit(box); await page.waitForSelector('#bbsDB', { timeout: 5000 });
  const want = +day.slice(0, 4) * 12 + +day.slice(5, 7) - 1;
  for (let i = 0; i < 240; i++) { const [m, y] = (await page.textContent('#bbsDB .dbm')).split(' '), n = want - (+y * 12 + MN.indexOf(m)); if (!n) break; await hit('#bbsDB [data-n="' + (n > 0 ? 1 : -1) + '"]'); }
  await hit('#bbsDB [data-d="' + day + '"]');
}
