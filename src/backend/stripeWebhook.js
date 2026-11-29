// Birdie Board Solutions — Stripe webhook handling (Wix backend module: backend/stripeWebhook.js)
// Called from backend/http-functions.js (post_stripeWebhook). Verifies Stripe's signature,
// skips events already handled, and keeps BBSubscriptions current. Risk events go to BBStripeEvents.
import crypto from 'crypto';
import { getSecret } from 'wix-secrets-backend';
import wixData from 'wix-data';
import { stripeApi } from 'backend/stripeApi';

const OPTS = { suppressAuth: true };
const TOLERANCE_SECONDS = 300;

export async function verifyStripeSignature(rawBody, header) {
  const secret = await getSecret('STRIPE_WEBHOOK_SECRET');
  if (!header || !secret) return false;
  const parts = {};
  String(header).split(',').forEach((p) => {
    const i = p.indexOf('=');
    const k = p.slice(0, i);
    const v = p.slice(i + 1);
    (parts[k] = parts[k] || []).push(v);
  });
  const t = parts.t && parts.t[0];
  const sigs = parts.v1 || [];
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > TOLERANCE_SECONDS) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`, 'utf8').digest('hex');
  const exp = Buffer.from(expected, 'hex');
  return sigs.some((s) => {
    const got = Buffer.from(String(s), 'hex');
    return got.length === exp.length && crypto.timingSafeEqual(got, exp);
  });
}

function periodEnd(sub) {
  const item = sub.items && sub.items.data && sub.items.data[0];
  const secs = (item && item.current_period_end) || sub.current_period_end;
  return secs ? new Date(secs * 1000) : null;
}

/** Save the subscription as Stripe has it now. Member link: our existing row, then client_reference_id, then metadata. */
async function saveSubscription(sub, memberIdHint) {
  const found = await wixData.query('BBSubscriptions').eq('stripeSubscriptionId', sub.id).limit(1).find(OPTS);
  const row = found.items[0] || {};
  const memberId = row.memberId || memberIdHint || (sub.metadata && sub.metadata.wixMemberId) || '';
  const item = sub.items && sub.items.data && sub.items.data[0];
  const price = item && item.price;
  const next = {
    ...row,
    memberId,
    stripeCustomerId: typeof sub.customer === 'string' ? sub.customer : sub.customer && sub.customer.id,
    stripeSubscriptionId: sub.id,
    status: sub.status,
    plan: (price && price.lookup_key) || (price && price.id) || '',
    interval: (price && price.recurring && price.recurring.interval) || '',
    currentPeriodEnd: periodEnd(sub),
    cancelAtPeriodEnd: !!sub.cancel_at_period_end,
  };
  if (row._id) await wixData.update('BBSubscriptions', next, OPTS);
  else await wixData.insert('BBSubscriptions', next, OPTS);
}

async function refreshSubscription(subId, memberIdHint) {
  if (!subId) return;
  const sub = await stripeApi('GET', `subscriptions/${subId}`);
  await saveSubscription(sub, memberIdHint);
}

function subIdFromInvoice(inv) {
  if (inv.subscription) return typeof inv.subscription === 'string' ? inv.subscription : inv.subscription.id;
  const d = inv.parent && inv.parent.subscription_details;
  return d && (typeof d.subscription === 'string' ? d.subscription : d.subscription && d.subscription.id);
}

/** Returns true when the event was handled (or already handled before). */
export async function handleStripeEvent(event) {
  const seen = await wixData.query('BBStripeEvents').eq('eventId', event.id).limit(1).find(OPTS);
  if (seen.items.length) return true;

  const obj = event.data && event.data.object;
  let note = '';
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      if (obj.mode === 'subscription' && obj.subscription) {
        await refreshSubscription(typeof obj.subscription === 'string' ? obj.subscription : obj.subscription.id, obj.client_reference_id);
      }
      break;
    case 'checkout.session.async_payment_failed':
      note = `Bank payment failed for checkout ${obj.id}`;
      break;
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await saveSubscription(obj);
      break;
    case 'invoice.paid':
    case 'invoice.payment_failed':
      await refreshSubscription(subIdFromInvoice(obj));
      if (event.type === 'invoice.payment_failed') note = `Payment failed on invoice ${obj.id} (${obj.customer_email || obj.customer})`;
      break;
    case 'charge.dispute.created':
      note = `DISPUTE opened on charge ${obj.charge} for ${obj.amount / 100} ${String(obj.currency).toUpperCase()} — reason: ${obj.reason}`;
      break;
    case 'charge.refunded':
      note = `Refund completed on charge ${obj.id}`;
      break;
    case 'radar.early_fraud_warning.created':
      note = `Early fraud warning on charge ${obj.charge} — consider refunding before it becomes a dispute`;
      break;
    default:
      break;
  }

  await wixData.insert('BBStripeEvents', {
    eventId: event.id,
    type: event.type,
    livemode: !!event.livemode,
    objectId: (obj && obj.id) || '',
    note,
    needsAttention: !!note,
  }, OPTS);
  return true;
}
