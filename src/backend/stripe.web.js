// Birdie Board Solutions — Stripe (Wix backend web module: backend/stripe.web.js)
// Golfer subscriptions: start Checkout, open the billing portal, read my subscription.
// The Stripe key lives only in Wix Secrets Manager (STRIPE_SECRET_KEY); it never reaches the page.
import { Permissions, webMethod } from 'wix-web-module';
import { stripeApi } from 'backend/stripeApi';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';

const OPTS = { suppressAuth: true };
const SITE = 'https://www.birdieboardsolutions.com';
// Prices are found by lookup key, so no Stripe IDs live in code.
const GOLFER_LOOKUP = { month: 'bbs_golfer_monthly', year: 'bbs_golfer_annual' };
// Stripe Tax: switch on only after the Texas registration is active in Stripe Tax.
const AUTOMATIC_TAX = false;

// ---------- helpers ----------
async function me() {
  const m = await currentMember.getMember({ fieldsets: ['FULL'] });
  if (!m) return null;
  const email = String(m.loginEmail || (m.contactDetails && m.contactDetails.emails && m.contactDetails.emails[0]) || '').toLowerCase();
  return { id: m._id, email };
}

async function subRecordFor(memberId) {
  const r = await wixData.query('BBSubscriptions').eq('memberId', memberId).descending('_updatedDate').limit(1).find(OPTS);
  return r.items[0] || null;
}

async function priceId(lookupKey) {
  const list = await stripeApi('GET', 'prices', { lookup_keys: [lookupKey], active: true, limit: 1 });
  if (!list.data || !list.data.length) throw new Error(`No active Stripe price with lookup key ${lookupKey}`);
  return list.data[0].id;
}

function randomLetters(n) {
  let s = '';
  for (let i = 0; i < n; i++) s += String.fromCharCode(97 + Math.floor(Math.random() * 26));
  return s;
}

// ---------- web methods ----------

/** Start a golfer subscription. interval: 'month' | 'year'. Returns { ok, url } to send the browser to. */
export const startGolferCheckout = webMethod(Permissions.SiteMember, async (interval) => {
  const who = await me();
  if (!who) return { ok: false, error: 'Please sign in to Birdie Board Solutions first.' };
  const lookup = GOLFER_LOOKUP[interval === 'year' ? 'year' : 'month'];
  try {
    const existing = await subRecordFor(who.id);
    if (existing && ['active', 'trialing', 'past_due'].includes(existing.status)) {
      return { ok: false, error: 'You already have a Birdie Board Solutions subscription. Use Manage subscription to change it.' };
    }
    const params = {
      mode: 'subscription',
      line_items: [{ price: await priceId(lookup), quantity: 1 }],
      client_reference_id: who.id,
      subscription_data: { metadata: { wixMemberId: who.id } },
      success_url: `${SITE}/my-subscription?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE}/my-subscription?checkout=cancelled`,
      allow_promotion_codes: true,
      integration_identifier: `bbs-golfer-sub-${randomLetters(8)}`,
    };
    if (existing && existing.stripeCustomerId) params.customer = existing.stripeCustomerId;
    else params.customer_email = who.email;
    if (AUTOMATIC_TAX) {
      params.automatic_tax = { enabled: true };
      if (params.customer) params.customer_update = { address: 'auto' };
    }
    const session = await stripeApi('POST', 'checkout/sessions', params);
    return { ok: true, url: session.url };
  } catch (e) {
    return { ok: false, error: 'Checkout could not start. Please try again or contact events@birdieboardsolutions.com.' };
  }
});

/** Open Stripe's billing portal (change plan, card, cancel). Returns { ok, url }. */
export const openBillingPortal = webMethod(Permissions.SiteMember, async () => {
  const who = await me();
  if (!who) return { ok: false, error: 'Please sign in to Birdie Board Solutions first.' };
  const rec = await subRecordFor(who.id);
  if (!rec || !rec.stripeCustomerId) return { ok: false, error: 'No subscription found for your account yet.' };
  try {
    const s = await stripeApi('POST', 'billing_portal/sessions', { customer: rec.stripeCustomerId, return_url: `${SITE}/my-subscription` });
    return { ok: true, url: s.url };
  } catch (e) {
    return { ok: false, error: 'The billing page could not open. Please try again.' };
  }
});

/** What the signed-in golfer's subscription looks like right now (from our records, kept current by the webhook). */
export const mySubscription = webMethod(Permissions.SiteMember, async () => {
  const who = await me();
  if (!who) return { ok: false, error: 'Please sign in.' };
  const rec = await subRecordFor(who.id);
  if (!rec) return { ok: true, subscribed: false };
  return {
    ok: true,
    subscribed: ['active', 'trialing', 'past_due'].includes(rec.status),
    status: rec.status,
    interval: rec.interval,
    currentPeriodEnd: rec.currentPeriodEnd || null,
    cancelAtPeriodEnd: !!rec.cancelAtPeriodEnd,
  };
});

/**
 * One-time sandbox setup (site admins only): makes the Golfer product and its monthly/annual prices
 * if they don't exist yet. Amounts are TEST PLACEHOLDERS for the sandbox — real prices are set by Kevin later.
 */
export const setupGolferProducts = webMethod(Permissions.Admin, async () => {
  const found = await stripeApi('GET', 'prices', { lookup_keys: [GOLFER_LOOKUP.month, GOLFER_LOOKUP.year], limit: 10 });
  const have = new Set((found.data || []).map((p) => p.lookup_key));
  if (have.size === 2) return { ok: true, note: 'Golfer prices already exist', prices: found.data.map((p) => p.id) };
  const product = await stripeApi('POST', 'products', {
    name: 'Birdie Board Solutions Golfer',
    description: 'Individual golfer subscription',
    tax_code: 'txcd_10103000', // SaaS, personal use — confirm in Stripe's tax code list / with the CPA before going live
    metadata: { bbsPlan: 'golfer' },
  }, 'bbs-setup-golfer-product');
  const made = [];
  if (!have.has(GOLFER_LOOKUP.month)) {
    made.push(await stripeApi('POST', 'prices', {
      product: product.id, currency: 'usd', unit_amount: 100, recurring: { interval: 'month' },
      lookup_key: GOLFER_LOOKUP.month, nickname: 'TEST PLACEHOLDER monthly', tax_behavior: 'exclusive',
    }, 'bbs-setup-golfer-monthly'));
  }
  if (!have.has(GOLFER_LOOKUP.year)) {
    made.push(await stripeApi('POST', 'prices', {
      product: product.id, currency: 'usd', unit_amount: 1000, recurring: { interval: 'year' },
      lookup_key: GOLFER_LOOKUP.year, nickname: 'TEST PLACEHOLDER annual', tax_behavior: 'exclusive',
    }, 'bbs-setup-golfer-annual'));
  }
  return { ok: true, product: product.id, prices: made.map((p) => p.id) };
});
