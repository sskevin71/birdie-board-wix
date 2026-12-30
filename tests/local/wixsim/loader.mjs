// Node module hooks: run src/backend/*.js outside Wix. 'backend/x' -> src/backend/x.js; 'wix-*' and 'xlsx' -> stubs that
// call globalThis.__WIX (set up by store.mjs). Used by tests that run real backend code against an in-memory store.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const SRC = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../src');
const NAMES = ['auth', 'collections', 'items', 'emailTransmissions', 'Permissions', 'webMethod', 'authentication', 'currentMember', 'contacts', 'triggeredEmails', 'elevate', 'fetch', 'getSecret', 'mediaManager', 'notifications', 'ok', 'badRequest', 'forbidden', 'notFound', 'serverError', 'local', 'session'];
export async function resolve(spec, ctx, next) {
  if (spec.startsWith('backend/')) return { url: pathToFileURL(path.join(SRC, spec + '.js')).href, shortCircuit: true };
  if (spec.startsWith('public/')) return { url: pathToFileURL(path.join(SRC, spec + '.js')).href, shortCircuit: true };
  if (/^wix-/.test(spec) || /^@wix\//.test(spec) || spec === 'xlsx') return { url: 'wixstub:' + spec, shortCircuit: true };
  return next(spec, ctx);
}
export async function load(url, ctx, next) {
  if (url.startsWith('wixstub:')) {
    const name = url.slice(8);
    const src = 'const W = () => globalThis.__WIX;\nexport default new Proxy({}, { get: (t, k) => W().mod(' + JSON.stringify(name) + ')[k] });\n'
      + NAMES.map(n => 'export const ' + n + ' = W().named(' + JSON.stringify(name) + ', ' + JSON.stringify(n) + ');').join('\n');
    return { format: 'module', source: src, shortCircuit: true };
  }
  return next(url, ctx);
}
