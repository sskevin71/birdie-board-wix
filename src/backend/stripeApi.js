// Birdie Board Solutions — Stripe REST helper (Wix backend module: backend/stripeApi.js)
// The key is read from Wix Secrets Manager (STRIPE_SECRET_KEY) and never leaves the backend.
import { getSecret } from 'wix-secrets-backend';
import { fetch } from 'wix-fetch';

function encode(obj, prefix, out) {
  out = out || [];
  Object.keys(obj).forEach((k) => {
    const v = obj[k];
    if (v === undefined || v === null) return;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) {
      v.forEach((item, i) => {
        if (item !== null && typeof item === 'object') encode(item, `${key}[${i}]`, out);
        else out.push(`${encodeURIComponent(`${key}[]`)}=${encodeURIComponent(item)}`);
      });
    } else if (typeof v === 'object') {
      encode(v, key, out);
    } else {
      out.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
    }
  });
  return out;
}

export async function stripeApi(method, path, params, idempotencyKey) {
  const key = await getSecret('STRIPE_SECRET_KEY');
  const body = params ? encode(params).join('&') : '';
  const isGet = method === 'GET';
  const url = `https://api.stripe.com/v1/${path}${isGet && body ? `?${body}` : ''}`;
  const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await fetch(url, { method, headers, body: isGet ? undefined : body });
  const json = await res.json();
  if (!res.ok) {
    const msg = (json && json.error && json.error.message) || `Stripe error ${res.status}`;
    console.error('Stripe', method, path, res.status, msg);
    throw new Error(msg);
  }
  return json;
}
