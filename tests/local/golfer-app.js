/* Adding a golfer (Kevin, Jan 1 2027): "I typed in Pete Erickson, and the Erickson was lowercase, so it should be like a name format ... if it's a contact
   in my phone, then you should pull it up. And that should be the case for anyone."
   1. Every box for a golfer's name: a word typed in lowercase gets its capital as he goes. A capital he typed stays, and a word he puts back to lowercase stays.
   2. Where a phone and email go with the name (his own games, guests of an event, people on a trip): golfers from lists he already runs come up while he types
      (My Event Center only; the server decides who he may see), and a button fills in one golfer from the phone's own contacts:
      Android opens the phone's contact list in its own tab (the phone allows that only outside a frame), iPhone and Mac use Safari's AutoFill.
   The site never gets the contact list. Only what he then saves is kept, the same as if he had typed it. Made into block bbs-golfer by golfer-build.mjs. */
(function () {
if (window.__bbsGolfer) return; window.__bbsGolfer = 1;
/*NAMECASE*/
window.bbsNameCase = nameCase; // MGA Admin, Field, Add guest asks for the name in a box of its own
var FULL = '#kgName,#ggN,#hhAN,input[data-pn],input[data-op-name],input[data-adm-name],input[data-lf^=p],input[data-cf^=p],#bbsTD [name=name],#bbsTD [name=n1],#bbsTD [name=n2]',
  FIRST = '#sbt-add-first,#bsw-first,#ig-first,#ig-sub-first,#ig-sl-first,#rc-add-first,#gt-add-first,#rk-fi,.ps-fn,input.eF,input[name=firstName],#jaF,#mj_f',
  LAST = '#sbt-add-last,#bsw-last,#ig-last,#ig-sub-last,#ig-sl-last,#rc-add-last,#gt-add-last,#rk-la,.ps-ln,input.eL,input[name=lastName],#jaL,#mj_l',
  FORMS = [['#kgName', '#kgPhone', '#kgMail'], ['#ggN', '#ggP', '#ggE'], ['#bbsTD [name=name]', '#bbsTD [name=phone]', '#bbsTD [name=email]']];
var seen = new WeakMap(), mine = false, $ = function (q) { return document.querySelector(q); }, E = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var boxOf = function (t) { return !t || !t.matches ? '' : t.matches(FULL) ? 'full' : t.matches(FIRST) ? 'first' : t.matches(LAST) ? 'last' : ''; };
var words = function (s) { return String(s).split(/\s+/).filter(Boolean); };
function state(t) { var s = seen.get(t); if (!s) { s = { keep: {}, done: {}, dirty: false }; seen.set(t, s); } return s; }
/* writes a box so that whatever draws the screen hears about it too */
function put(t, v) { if (!t || t.value === v) return; var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); mine = true; try { d.set.call(t, v); t.dispatchEvent(new Event('input', { bubbles: true })); } finally { mine = false; } }
function tidy(t, open) {
  var b = boxOf(t), s = state(t); if (!b || !s.dirty) return;
  var had = t.value; words(had).forEach(function (w) { var l = w.toLowerCase(); if (w === l && s.done[l]) s.keep[l] = 1; });
  var now = nameCase(had, { open: open, keep: s.keep, box: b === 'full' ? '' : b }); if (now === had) return;
  var a = words(had), z = words(now); a.forEach(function (w, i) { if (z[i] !== w) s.done[w.toLowerCase()] = 1; });
  var at = t.selectionStart, live = document.activeElement === t; put(t, now); if (live && at != null) try { t.setSelectionRange(at, at); } catch (e) { }
}
function all() { [].forEach.call(document.querySelectorAll(FULL + ',' + FIRST + ',' + LAST), function (t) { tidy(t); }); }
document.addEventListener('focusin', function (e) { var t = e.target; if (!boxOf(t)) return; t.setAttribute('autocapitalize', 'words'); t.setAttribute('autocorrect', 'off'); var s = state(t); if (!s.dirty) words(t.value).forEach(function (w) { if (/^(van|von|der|den|de|del|da|di|du|la|le|los|las|ter|y)$/.test(w)) s.keep[w] = 1; }); }, true);
document.addEventListener('input', function (e) { var t = e.target; if (mine || !boxOf(t)) return; var s = state(t); s.dirty = true; if (t.value.length < 2) { s.keep = {}; s.done = {}; } if (/\s$/.test(t.value) && t.selectionStart === t.value.length && !/^delete/.test(e.inputType || '')) tidy(t, true); if (t.matches(FORMS.map(function (f) { return f[0]; }).join())) typed(t); }, true);
document.addEventListener('focusout', function (e) { if (boxOf(e.target)) tidy(e.target); }, true);
document.addEventListener('change', function (e) { if (boxOf(e.target)) tidy(e.target); }, true);
document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button,[role=button],input[type=submit]')) all(); }, true); // an iPhone leaves the box open when a button is tapped
document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && boxOf(e.target)) tidy(e.target); }, true);

/* ---------- filling in a golfer ---------- */
var ua = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), IPAD = IOS && !/iPhone|iPod/.test(ua),
  KIND = IOS ? (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|FBAN|FBAV|Instagram|Line\//.test(ua) || !/Safari/.test(ua) ? 'ios-other' : 'ios') : navigator.contacts && navigator.contacts.select ? 'pick' : /Macintosh/.test(ua) && /Version\/[\d.]+.*Safari/.test(ua) && !/Chrom|Edg/.test(ua) ? 'mac' : '';
var ask = !!document.getElementById('bbs-games'), P = {}, seq = 0, timer = 0, last = '', memo = {};
function call(fn, args) { var id = 'gf' + (++seq); return new Promise(function (ok, no) { P[id] = { ok: ok, no: no }; try { window.send({ type: 'gcall', id: id, fn: fn, args: args }); } catch (e) { delete P[id]; no(e); } }); }
window.addEventListener('message', function (e) { var m = e.data || {}, p = m.type === 'gresult' && P[m.id]; if (!p) return; delete P[m.id]; m.ok ? p.ok(m.data) : p.no(new Error(m.error || '')); });
function formOf(t) { var f = FORMS.filter(function (x) { return t.matches(x[0]); })[0]; return f ? { n: t, p: $(f[1]), e: $(f[2]), box: t.__gf } : null; }
function ensure() {
  FORMS.forEach(function (f) {
    var n = $(f[0]), p = $(f[1]), m = $(f[2]); if (!n || !p || !m || (n.__gf && n.__gf.isConnected)) return;
    [[n, 'name'], [p, 'tel'], [m, 'email']].forEach(function (x) { x[0].setAttribute('autocomplete', x[1]); if (!x[0].name) x[0].name = x[1]; }); // what AutoFill reads
    var was = document.activeElement, wrap = n.parentElement; while (!wrap.contains(p) || !wrap.contains(m)) wrap = wrap.parentElement;
    if (!wrap.closest('form')) { var fm = document.createElement('form'); fm.className = 'gf-form'; fm.addEventListener('submit', function (e) { e.preventDefault(); }); wrap.parentNode.insertBefore(fm, wrap); fm.appendChild(wrap); if (was && was !== document.activeElement && wrap.contains(was)) was.focus(); }
    var b = document.createElement('div'); b.className = 'gf'; var at = n.closest('label') || n; at.parentNode.insertBefore(b, at.nextSibling); n.__gf = b; b.__n = n;
    b.innerHTML = '<div class="gf-l" role="group" aria-label="Golfers you already have" hidden></div>' + (KIND ? '<button type="button" class="gf-b" aria-expanded="false">📇 ' + (KIND === 'pick' ? 'Pick from my phone contacts' : KIND === 'mac' ? 'Use my Mac contacts' : 'Use my ' + (IPAD ? 'iPad' : 'iPhone') + ' contacts') + '</button>' : '') + '<div class="gf-h" role="status"></div>';
    b.addEventListener('click', function (e) { var t = e.target.closest('button'); if (!t) return; e.preventDefault(); e.stopPropagation();
      if (t.classList.contains('gf-b')) { if (KIND === 'pick') pick(n); else help(n, t); }
      else if (t.hasAttribute('data-i')) fill(n, b.__l[+t.getAttribute('data-i')], 'Filled in from ' + b.__l[+t.getAttribute('data-i')].from + '.');
      else if (t.hasAttribute('data-alt')) { var k = t.getAttribute('data-alt'), o = formOf(n), x = k === 'p' ? o.p : o.e, v = t.getAttribute('data-v'); t.setAttribute('data-v', x.value); t.textContent = x.value; put(x, v); } });
    b.addEventListener('keydown', function (e) { if (!/^(ArrowDown|ArrowUp|Escape)$/.test(e.key)) return; e.preventDefault(); move(b, e.key); });
  });
}
function move(b, k) { var L = [].slice.call(b.querySelectorAll('[data-i]')), i = L.indexOf(document.activeElement); if (k === 'Escape') { list(b, []); b.__n.focus(); return; } var to = k === 'ArrowDown' ? L[i + 1] : i > 0 ? L[i - 1] : b.__n; if (to) to.focus(); }
document.addEventListener('keydown', function (e) { var b = e.target && e.target.__gf; if (!b || !b.isConnected || !/^(ArrowDown|Escape)$/.test(e.key) || !(b.__l || []).length) return; e.preventDefault(); move(b, e.key); });
new MutationObserver(ensure).observe(document.documentElement, { childList: true, subtree: true }); ensure();
function list(b, L) { var el = b.querySelector('.gf-l'); b.__l = L; el.hidden = !L.length; el.innerHTML = L.length ? '<div class="gf-t">Golfers you already have</div>' + L.map(function (g, i) { return '<button type="button" data-i="' + i + '"><b>' + E(g.name) + '</b><span>' + E([g.phone, g.email].filter(Boolean).join(' · ')) + '</span><span>' + E(g.from) + '</span></button>'; }).join('') : ''; }
function typed(t) {
  var b = t.__gf, q = t.value.trim().replace(/\s+/g, ' '); if (!b) return; note(b, ''); clearTimeout(timer); last = q; if (!ask || q.replace(/[^\p{L}\d]/gu, '').length < 2) { list(b, []); return; }
  var k = q.toLowerCase(), show = function (L) { if (last === q && b.isConnected && !(L.length === 1 && L[0].name.toLowerCase() === k && full(t, L[0]))) list(b, L); }; if (memo[k]) { show(memo[k]); return; }
  timer = setTimeout(function () { call('golferFind', [q]).then(function (L) { memo[k] = L || []; show(memo[k]); }, function () { if (last === q) list(b, []); }); }, 250);
}
function full(t, g) { var f = formOf(t); return f.p.value === g.phone && f.e.value === g.email; }
function note(b, h) { b.querySelector('.gf-h').innerHTML = h; var x = b.querySelector('.gf-b'); if (x) x.setAttribute('aria-expanded', 'false'); }
function fill(n, g, say) {
  var f = formOf(n), tels = uniq([].concat(g.phones || g.phone || []).map(phoneText)), ems = uniq([].concat(g.emails || g.email || []).map(function (x) { return String(x).trim().toLowerCase(); })); clearTimeout(timer); last = '';
  list(f.box, []); state(n).dirty = true; if (g.name) put(n, nameFix(g.name)); tidy(n); put(f.p, tels[0] || ''); put(f.e, ems[0] || '');
  var alt = function (k, L, w) { return L.length > 1 ? '<div class="gf-a"><span>' + w + '</span>' + L.slice(1, 4).map(function (v) { return '<button type="button" data-alt="' + k + '" data-v="' + E(v) + '">' + E(v) + '</button>'; }).join('') + '</div>' : ''; };
  note(f.box, '<p>✓ ' + E(say) + (tels.length || ems.length ? '' : ' There is no phone or email on that contact.') + '</p>' + alt('p', tels, 'Or use this number:') + alt('e', ems, 'Or use this email:'));
}
function uniq(L) { return L.filter(function (v, i) { return v && L.indexOf(v) === i; }); }
function help(n, t) {
  var b = n.__gf, open = t.getAttribute('aria-expanded') === 'true'; if (open) { note(b, ''); return; } list(b, []);
  note(b, KIND === 'ios-other' ? '<p>This works in Safari. Open this page in Safari on your ' + (IPAD ? 'iPad' : 'iPhone') + ', then tap this button again.</p>'
    : KIND === 'mac' ? '<ol><li>Start typing the golfer’s name in the box above.</li><li>Safari shows your contact. Click it.</li></ol><p>Not showing? In Safari, open Settings, then AutoFill, and turn on “Using information from my contacts”.</p>'
      : '<ol><li>Tap <b>AutoFill Contact</b> above the keyboard.</li><li>Tap <b>Other Contact</b>, then pick your golfer.</li></ol><p>Only the golfer you pick comes over.</p><p>Don’t see it? On your ' + (IPAD ? 'iPad' : 'iPhone') + ', open Settings, Apps, Safari, AutoFill, and turn on Use Contact Info.</p>');
  t.setAttribute('aria-expanded', 'true'); if (KIND !== 'ios-other') n.focus();
  if (KIND === 'ios') setTimeout(function () { try { (n.closest('label') || n).scrollIntoView({ block: 'start' }); } catch (e) { } }, 400); // the keyboard covers the lower half: keep the steps above it
}
/* Android: the phone opens its contact list only for a page of its own, never inside a frame, so a small page of ours opens, and closes when he has picked. */
function pick(n) {
  var w = null, b = n.__gf; list(b, []); try { w = window.open('', '_blank'); } catch (e) { } if (!w) { note(b, '<p>Your browser stopped the contacts page from opening. Allow pop-ups for this site, then tap again.</p>'); return; }
  var d = w.document; d.open(); d.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pick a golfer</title><style>body{margin:0;background:#F8F6EF;color:#0B1F33;font:18px/1.45 system-ui,sans-serif}main{max-width:520px;margin:0 auto;padding:28px 18px}h1{font:700 26px/1.2 Georgia,serif;margin:0 0 10px}p{margin:0 0 16px}button{display:block;width:100%;min-height:60px;border:2px solid #0B1F33;border-radius:12px;font:800 20px system-ui,sans-serif;margin:0 0 12px;background:#fff;color:#0B1F33}#go{background:#C9A86A}#m:not(:empty){background:#fff;border:2px solid #C9A86A;border-radius:12px;padding:12px}</style></head><body><main><h1>Pick a golfer</h1><p>Your phone opens your contacts. Only the golfer you pick is filled in. We never see the rest.</p><button type="button" id="go">📇 Open my contacts</button><button type="button" id="no">Go back</button><p id="m" role="status"></p></main></body></html>'); d.close();
  var m = d.getElementById('m'), C = w.navigator.contacts; d.getElementById('no').onclick = function () { w.close(); };
  d.getElementById('go').onclick = function () {
    if (!C || !C.select) { m.textContent = 'This browser cannot open your contacts. Go back and type the golfer in.'; return; } m.textContent = '';
    C.select(['name', 'tel', 'email'], { multiple: false }).then(function (r) { var c = r && r[0]; if (!c) { m.textContent = 'Nobody picked yet.'; return; } fill(n, { name: (c.name || [])[0] || '', phones: c.tel || [], emails: c.email || [] }, 'Filled in from your contacts.'); w.close(); })
      .catch(function () { m.textContent = 'Your phone did not open your contacts. Try again, or go back and type the golfer in.'; });
  };
}
})();
