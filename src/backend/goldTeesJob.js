// Kevin, Dec 18 2026, 5:57 PM Central ("yes, turn the birthday box on"; held item SA-7): once a day, email each active Sterling
// MGA member who turns 65 in the next 20 days about the gold tees, in the board's wording (goldOfferDraft). Sent through
// messageCenter.sendEmail, so the site's test mode still routes it to the test address. Marks goldOffer.emailedFor / emailedAt
// so he gets it once; the board's "Offer gold tees" line on /board Today stays until the board records his answer.
// Logs counts only (no names, emails or birthdays).
import wixData from 'wix-data';
import { sendEmail } from 'backend/messageCenter';
import { goldEmailDue, goldOfferDraft, centralToday, BOARD_MAILBOX } from 'backend/goldTees';

const SA = { suppressAuth: true };
const ORG = 'sterling-mga';

export async function jobGoldTeesEmail() {
  const today = centralToday();
  const org = await wixData.get('Organizations', ORG, SA).catch(() => null);
  let res = await wixData.query('Members').eq('organizationId', ORG).isNotEmpty('birthdate').limit(1000).find(SA);
  let members = res.items; while (res.hasNext()) { res = await res.next(); members = members.concat(res.items); }
  let sent = 0, failed = 0;
  for (const m of members) {
    const due = goldEmailDue(m, today); if (!due) continue;
    const d = goldOfferDraft(m, due.turns65, org && org.title, BOARD_MAILBOX);
    const r = await sendEmail({ email: String(m.email).trim(), firstName: m.firstName, lastName: m.lastName, organizationId: ORG }, d.subject, d.text)
      .catch(e => ({ ok: false, reason: String((e && e.message) || e) }));
    if (!r || !r.ok) { failed++; continue; }
    const fresh = await wixData.get('Members', m._id, SA).catch(() => null); if (!fresh) continue;
    fresh.goldOffer = Object.assign({}, fresh.goldOffer || {}, { emailedFor: due.turns65, emailedAt: new Date().toISOString(), emailedTest: !!r.test });
    await wixData.update('Members', fresh, SA);
    sent++;
  }
  console.log('gold tees email: ' + sent + ' sent, ' + failed + ' not sent');
  return { sent, failed };
}
