/* Running a golf trip (Kevin, Dec 31 2026, for Ralph Cox and every trip client): the organizer's screens (people, payments, hotel or
   house, golf days, cost, how players pay, a note to Kevin) and the player's Pay screen. One copy, used in My Event Center and on the
   client pages; each hands over `call` (the page code's way to the server) and what to do when something changed.
   Made into src/public/tripDeskApp.js by tests/local/tripdesk-build.mjs: edit this file, not that one. Rules: backend/tripCore.js. */
(function () {
if (window.bbsTripDesk) return;
var CSS = '#bbsTD{--n:#0B1F33;--g:#C9A86A;--l:#d9cfb6;--k:#3d4652;font:17px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#14202c;margin:0 0 16px;clear:both;text-align:left}#bbsTD *{box-sizing:border-box;min-width:0}' +
'.td-on>:not(#bbsTD):not(style):not(script){display:none!important}' +
'#bbsTD h2{font:700 24px/1.2 Georgia,"Times New Roman",serif;color:var(--n);margin:0 0 4px}#bbsTD h3{font:700 20px/1.25 Georgia,"Times New Roman",serif;color:var(--n);margin:0 0 8px}#bbsTD p{margin:6px 0;font-size:17px;color:var(--k)}' +
'#bbsTD .c{background:#fff;border:1.5px solid var(--l);border-radius:14px;padding:16px;margin:0 0 12px}#bbsTD .c.hot{border:2.5px solid var(--g);background:#FFFBF1}' +
'#bbsTD button,#bbsTD a.b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:8px 16px;border-radius:12px;border:2px solid var(--n);background:#fff;color:var(--n);font-weight:700;font-size:17px;line-height:1.2;font-family:inherit;text-decoration:none;cursor:pointer;text-align:center;overflow-wrap:anywhere}' +
'#bbsTD button.p,#bbsTD a.p{background:var(--n);color:#fff}#bbsTD button.y,#bbsTD a.y{background:var(--g);border-color:var(--g);color:var(--n)}#bbsTD button.gr{background:#1f6b3a;border-color:#1f6b3a;color:#fff}#bbsTD button.rd{border-color:#a3261d;color:#a3261d}#bbsTD button.big,#bbsTD a.big{width:100%;min-height:60px;font-size:20px}#bbsTD button[disabled]{opacity:.55;cursor:default}' +
'#bbsTD .tl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 12px}#bbsTD .tl button{flex-direction:row;justify-content:flex-start;text-align:left;border:1.5px solid var(--l);border-left:5px solid var(--g);background:#fff;min-height:78px;padding:10px 12px;gap:10px;font-size:18px}#bbsTD .tl i{font-style:normal;font-size:28px;line-height:1;flex:0 0 auto}#bbsTD .tl span{display:block}#bbsTD .tl em{display:block;font-weight:400;font-size:16px;line-height:1.25;font-family:inherit;font-style:normal;color:var(--k);margin-top:2px}#bbsTD .tl .no em{color:#8a4b00;font-weight:700}#bbsTD .tl .go{background:#FFF3D6;border-color:#a76a00}#bbsTD .tl .go em{color:#7a3d00;font-weight:700}' +
'#bbsTD .tdh{display:flex;align-items:center;gap:12px;margin:0 0 12px}#bbsTD .tdh h2{flex:1;margin:0}#bbsTD .tdh button{flex:0 0 auto}' +
'#bbsTD .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px}#bbsTD .row>button,#bbsTD .row>a{flex:1 1 auto}#bbsTD .f{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px;margin:0 0 12px}#bbsTD .f .w{grid-column:1/-1}' +
'#bbsTD label.q{display:grid;gap:5px;font-weight:700;color:var(--n);font-size:17px;align-content:start}#bbsTD input:not([type=checkbox]):not([type=radio]),#bbsTD select,#bbsTD textarea{width:100%;min-height:50px;padding:10px 12px;border:1.5px solid #8b95a0;border-radius:10px;background:#fff;color:#14202c;font-weight:400;font-size:18px;line-height:1.3;font-family:inherit;margin:0;max-width:none}#bbsTD textarea{min-height:150px;resize:vertical}' +
'#bbsTD label.t{display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 12px;border:1.5px solid var(--l);border-radius:10px;background:#fff;font-size:17px;color:#14202c;cursor:pointer}#bbsTD label.t input{width:24px;height:24px;flex:0 0 auto;margin:0;accent-color:#0B1F33}#bbsTD .ck{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:8px}' +
'#bbsTD .li{display:grid;gap:8px}#bbsTD .li button.r{width:100%;justify-content:space-between;text-align:left;border:1.5px solid var(--l);font-weight:400;padding:10px 14px;min-height:58px}#bbsTD .li button.r b{display:block;font-size:18px}#bbsTD .li button.r span{color:var(--k);font-size:16px}' +
'#bbsTD .pl{flex:0 0 auto;border-radius:999px;padding:5px 12px;font-size:16px!important;font-weight:700;background:#fbe9e7;color:#8f1f17!important;white-space:nowrap}#bbsTD .pl.ok{background:#e0f2e6;color:#145a2c!important}#bbsTD .pl.wt{background:#FFF0CC;color:#7a3d00!important}#bbsTD .pl.mu{background:#eceff2;color:#3d4652!important}' +
'#bbsTD .st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 12px}#bbsTD .st div{background:#fff;border:1.5px solid var(--l);border-radius:12px;padding:10px 4px;text-align:center;font-size:16px;color:var(--k)}#bbsTD .st b{display:block;font-size:20px;color:var(--n);overflow-wrap:anywhere}' +
'#bbsTD .am{font:700 40px/1.1 Georgia,serif;color:var(--n);margin:4px 0}#bbsTD .m{border-radius:12px;padding:12px 14px;font-size:17px;font-weight:700;margin:0 0 12px;background:#e0f2e6;color:#145a2c}#bbsTD .m.bad{background:#fbe9e7;color:#8f1f17;margin:10px 0 0}#bbsTD .n{background:#FBF4E4;border-radius:12px;padding:12px 14px;color:#2b333c;font-size:17px;margin:10px 0 0}' +
'#bbsTD .sg{display:grid;gap:4px;margin-top:4px}#bbsTD .sg button{justify-content:flex-start;text-align:left;font-weight:400;border-color:var(--l)}#bbsTD .gs{display:flex;flex-wrap:wrap;gap:8px}#bbsTD .gs button{font-weight:600;border-color:var(--l);background:#F4F6F8}#bbsTD .rm{border-top:1.5px solid #ece5d2;padding:12px 0}#bbsTD .rm>.tdh{margin-bottom:8px}#bbsTD .cp{font-weight:700;font-size:24px;line-height:1.3;font-family:inherit;color:var(--n);overflow-wrap:anywhere}#bbsTD .qr{display:block;width:min(260px,100%);border-radius:12px;border:1.5px solid var(--l);margin:10px auto}' +
'#bbsTD .mic{width:100%;min-height:84px;font-size:22px}#bbsTD .mic.on{background:#a3261d;border-color:#a3261d;color:#fff}#bbsTD .sm{font-size:17px;font-weight:700;color:var(--n)}#bbsTD .stp{display:flex;gap:10px;align-items:center;margin:0 0 10px}#bbsTD .stp i{font-style:normal;flex:0 0 36px;height:36px;border-radius:50%;background:var(--n);color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center}#bbsTD .stp h3{margin:0}' +
'@media(min-width:760px){#bbsTD .tl{grid-template-columns:repeat(4,minmax(0,1fr))}#bbsTD .li.two{grid-template-columns:repeat(2,minmax(0,1fr))}#bbsTD button.big,#bbsTD a.big,#bbsTD .mic,#bbsTD .row>button,#bbsTD .row>a{max-width:520px}}body.td-open #bbsBack2{display:none!important}@media print{#bbsTD{display:none}}';
var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var usd = function (n) { n = Math.round((Number(n) || 0) * 100) / 100; return '$' + n.toLocaleString('en-US', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }); };
var key = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }, first = function (n) { return String(n || '').split(' ')[0]; }, rid = function () { return (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 24); };
var day = function (iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
var opt = function (v, t, on) { return '<option value="' + E(v) + '"' + (on ? ' selected' : '') + '>' + E(t) + '</option>'; };
var S = { get: function (k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: function (k, v) { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch (e) { } } };
var UP = { person: 'people', add: 'people', setup: 'pay', place: 'stay' }, COLORS = ['Black', 'Blue', 'White', 'Gold', 'Silver', 'Green', 'Red'], HOW = ['Zelle', 'Venmo', 'Cash', 'Check', 'Other'];

window.bbsTripDesk = function (root, o) {
if (!document.getElementById('bbsTDcss')) { var st = document.createElement('style'); st.id = 'bbsTDcss'; st.textContent = CSS.replace(/#bbsTD /g, '#bbsTD#bbsTD '); /* stronger than the page's own look for buttons and boxes */ document.head.appendChild(st); }
var K = 'bbsTD~' + o.ev, W = S.get(K) || {}, d = o.data || null, sub = W.sub || '', arg = W.arg || '', from = W.from || '', msg = '', busy = false, dirty = false, F = null, courses = null, tk = rid(), sr = null, gone = false;
var adm = function () { return d && d.role === 'admin'; }, P = function (id) { return (d.people || []).filter(function (m) { return m.id === id; })[0]; }, orgName = function () { return (d.pay && d.pay.to) || d.trip.organizer || 'the organizer'; };
var $ = function (q) { return root.querySelector(q); }, A = function (q) { return [].slice.call(root.querySelectorAll(q)); }, val = function (n) { var e = $('[name="' + n + '"]'); return e ? (e.type === 'checkbox' ? e.checked : e.value) : ''; };
function keep() { S.set(K, sub ? { sub: sub, arg: arg, from: from } : null); }
function go(s, a, m) { stopMic(); if (s === 'person' && sub !== 'person') from = sub; sub = s || ''; arg = a || ''; F = null; msg = m || ''; tk = rid(); keep(); draw(); if (o.top) o.top(root); if (!sub && dirty) { dirty = false; if (o.changed) o.changed(d); } }
function back() { if (!sub) return false; go(sub === 'person' && from ? from : UP[sub] || ''); return true; }
/* one tap to the server: the button waits, a refusal shows right under it, and what is typed stays */
function act(b, what, x, then) {
  if (busy) return; busy = true; var t = b && b.innerHTML; if (b) { b.disabled = true; b.innerHTML = 'Saving…'; } A('.m.bad').forEach(function (e) { e.remove(); });
  var end = function (t2) { busy = false; if (gone) return; if (b && b.isConnected) { b.disabled = false; b.innerHTML = t; } if (t2) bad(b, t2); };
  return o.call('tripDo', [o.org, o.ev, what, x || {}]).then(function (r) {
    if (!r || r.say || !r.ok) { end((r && r.say) || 'That did not save. Please try again.'); return; }
    busy = false; if (gone) return; d = r; dirty = dirty || what !== 'tell'; msg = r.said || 'Saved.'; tk = rid(); if (then) then(r); else { F = null; draw(); }
  }, function () { end('That did not go through. Check your signal and try again.'); });
}
function bad(b, t) { var e = document.createElement('div'); e.className = 'm bad'; e.setAttribute('role', 'alert'); e.textContent = t; var at = b && b.isConnected ? (b.closest('.row') || b) : $('.tdh'); if (at) at.insertAdjacentElement('afterend', e); else root.appendChild(e); }
var btn = function (a, t, c, x) { return '<button type="button" data-a="' + a + '" class="' + (c || '') + '"' + (x || '') + '>' + t + '</button>'; };
var q = function (n, t, inner, w) { return '<label class="q' + (w ? ' w' : '') + '">' + t + inner + '</label>'; };
var inp = function (n, t, v, x, w) { return q(n, t, '<input name="' + n + '" value="' + E(v) + '" ' + (x || 'type="text"') + '>', w); };
var sel = function (n, t, list, v, w) { return q(n, t, '<select name="' + n + '">' + list.map(function (i) { return Array.isArray(i) ? opt(i[0], i[1], String(i[0]) === String(v)) : opt(i, i, i === v); }).join('') + '</select>', w); };
var head = function (t, tell) { return '<div class="tdh">' + btn('back', '‹ Back') + '<h2>' + E(t) + '</h2></div>' + (msg ? '<div class="m" role="status">✓ ' + E(msg) + '</div>' : ''); };
var foot = function () { return '<div class="row" style="margin-top:14px">' + btn('back', '‹ Back') + (adm() && sub !== 'tell' ? btn('go', '🎤 Tell Kevin about this page', '', ' data-s="tell" data-x="' + E(TITLE[sub] || '') + '"') : '') + '</div>'; };
var TITLE = { people: 'People', person: 'One person', add: 'Add people', pay: 'Payments', setup: 'How players pay you', stay: 'Hotel or house', place: 'Hotel or house', golf: 'Golf days', cost: 'Trip cost', mypay: 'Pay', kind: 'Kind of trip' };
var pill = function (m) { var w = (d.pays || []).some(function (p) { return p.who === m.id && p.status === 'said'; }); return w ? '<span class="pl wt">Says paid</span>' : !(m.owes > 0) ? '<span class="pl mu">No cost yet</span>' : m.due > 0 ? '<span class="pl">Owes ' + usd(m.due) + '</span>' : '<span class="pl ok">✓ Paid in full</span>'; };
var bedOf = function (n) { var r = null; (d.stay || []).forEach(function (h) { h.rooms.forEach(function (x) { if (x.guests.some(function (g) { return key(g) === key(n); })) r = { h: h, r: x }; }); }); return r; };

/* ---------- the strip on the trip's own page ---------- */
function home() {
  var h = msg ? '<div class="m" role="status">✓ ' + E(msg) + '</div>' : '', me = d.me, said = (d.pays || []).filter(function (p) { return p.status === 'said'; });
  if (me && me.owes > 0 && !(adm() && key(me.name) === key(d.trip.organizer))) h += mine(me);
  if (!adm()) return h;
  var t = function (s, i, n, e, c) { return btn('go', '<i>' + i + '</i><span>' + n + '<em>' + E(e) + '</em></span>', c || '', ' data-s="' + s + '"'); }, owed = d.people.reduce(function (a, m) { return a + m.due; }, 0), ways = d.setup.on ? [d.setup.zelle || d.setup.link ? 'Zelle' : '', d.setup.venmo ? 'Venmo' : ''].filter(Boolean).join(' and ') : '';
  h += '<h3>Run your trip</h3><div class="tl" role="group" aria-label="Run this trip">' +
    t('people', '👥', 'People', d.people.length ? d.people.length + (d.people.length === 1 ? ' person' : ' people') : 'Add your people', d.people.length ? '' : 'no') +
    t('pay', '💵', 'Payments', said.length ? said.length + ' waiting for your OK' : owed ? usd(owed) + ' still owed' : d.people.some(function (m) { return m.owes > 0; }) ? 'All paid' : 'Nothing owed yet', said.length ? 'go' : '') +
    t('stay', '🏨', 'Hotel or house', d.stay.length ? d.stay.length === 1 ? d.stay[0].name : d.stay.length + ' places' : 'Not set yet', d.stay.length ? '' : 'no') +
    t('golf', '⛳', 'Golf days', d.rounds.length ? d.rounds.length + (d.rounds.length === 1 ? ' day' : ' days') : 'Not set yet', d.rounds.length ? '' : 'no') +
    t('cost', '🧾', 'Trip cost', d.trip.cost ? usd(d.trip.cost) + ' each' : 'Not set yet', d.trip.cost ? '' : 'no') +
    t('setup', '📲', 'Get paid', ways || (d.setup.saved ? 'Turned off' : 'Not set up yet'), ways || d.setup.saved ? '' : 'no') +
    t('kind', d.kind === 'couples' ? '👫' : '🏌️', d.kind === 'guys' ? 'Guys trip' : d.kind === 'couples' ? 'Couples trip' : 'Guys or couples?', d.kind ? 'Tap to change' : 'Pick one', d.kind ? '' : 'no') +
    t('tell', '🎤', 'Tell Kevin', 'Talk or type') + '</div>' +
    (d.videos ? '<div class="row"><a class="b" href="https://www.birdieboardsolutions.com/_functions/tripVideos" target="_blank" rel="noopener">▶ How-to videos</a>' + (root.closest && root.closest('#bbsGV') ? '<a class="b" href="https://www.birdieboardsolutions.com/cox-classic" target="_blank" rel="noopener">🌐 Your guys’ page</a>' : '') + '</div>' : ''); // My Event Center only: the players' page (with the Messages center) has no other way in from there
  return h;
}
function mine(me) {
  var w = d.mine.filter(function (p) { return p.status === 'said'; }), no = d.mine.filter(function (p) { return p.status === 'no'; })[0], sum = w.reduce(function (a, p) { return a + p.amount; }, 0);
  if (!(me.due > 0)) return '<div class="c"><h3>Your trip</h3><span class="pl ok">✓ Paid in full</span><p>You paid ' + usd(me.paid) + '.</p></div>';
  return '<div class="c hot"><h3>' + (me.by === 'room' ? 'Your room owes' : 'You owe') + '</h3><div class="am">' + usd(me.due) + '</div><p>' + (me.paid > 0 ? usd(me.paid) + ' of ' + usd(me.owes) + ' paid.' : 'Trip cost ' + usd(me.owes) + '.') + (d.trip.payBy ? ' Due by ' + E(new Date(d.trip.payBy + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' })) + '.' : '') + '</p>' +
    (sum ? '<div class="n"><b>You told ' + E(orgName()) + ' you sent ' + usd(sum) + '.</b> It shows as paid as soon as they tap “Yes, I got it”.</div><div class="row">' + btn('takeBack', 'I did not send it. Take it back', '', ' data-i="' + E(w[0].id) + '"') + '</div>' : '') +
    (no ? '<div class="m bad">' + E(orgName()) + ' has not seen your ' + usd(no.amount) + ' yet. Check that it left your bank, or ask them.</div>' : '') +
    (d.pay ? me.left > 0 ? '<div class="row">' + btn('go', '💵 Pay ' + (sum ? 'the rest' : 'now'), 'y big', ' data-s="mypay"') + '</div>' : '' : '<div class="n">Paying from this page is not turned on yet. Ask ' + E(orgName()) + ' how to pay.</div>') + '</div>';
}

var V = {};
/* ---------- a player pays ---------- */
V.mypay = function () {
  var me = d.me, p = d.pay; if (!me || !p || !(me.left > 0)) { sub = ''; keep(); return home(); }
  F = F || { pick: 'full', how: p.zelle || p.link ? 'Zelle' : 'Venmo' }; var dep = d.trip.deposit > 0 && me.by !== 'room' && me.paid < d.trip.deposit && d.trip.deposit < me.left ? Math.round((d.trip.deposit - me.paid) * 100) / 100 : 0, amt = F.pick === 'full' ? me.left : F.pick === 'dep' ? dep : Number(String(F.other || '').replace(/[$,\s]/g, '')) || 0, A1 = '<span data-amt>' + (amt > 0 ? usd(amt) : 'the money') + '</span>', phone = window.matchMedia && matchMedia('(pointer:coarse)').matches, z = p.zelle || p.link || p.qr, how = F.how;
  var venmo = p.venmo ? 'https://venmo.com/' + encodeURIComponent(p.venmo) + '?txn=pay' + (amt > 0 ? '&amount=' + amt.toFixed(2) : '') + '&note=' + encodeURIComponent(d.trip.title) : '';
  return head('Pay ' + p.to) + '<div class="c"><div class="stp"><i>1</i><h3>How much?</h3></div><div class="ck">' +
    [['full', 'Everything I owe: ' + usd(me.left)]].concat(dep ? [['dep', 'The deposit: ' + usd(dep)]] : []).concat([['other', 'Another amount']]).map(function (x) { return '<label class="t"><input type="radio" name="pick" value="' + x[0] + '"' + (F.pick === x[0] ? ' checked' : '') + '>' + E(x[1]) + '</label>'; }).join('') + '</div>' + (F.pick === 'other' ? '<div style="margin-top:10px">' + inp('other', 'Amount', F.other || '', 'inputmode="decimal" placeholder="$"') + '</div>' : '') + '</div>' +
    '<div class="c"><div class="stp"><i>2</i><h3>Send the money</h3></div>' + (z && venmo ? '<div class="row" style="margin:0 0 12px">' + ['Zelle', 'Venmo'].map(function (x) { return btn('how', x, how === x ? 'p' : '', ' data-i="' + x + '" aria-pressed="' + (how === x) + '"'); }).join('') + '</div>' : '') +
    (how === 'Zelle' ? (p.link && phone ? '<a class="b y big" href="' + E(p.link) + '" target="_blank" rel="noopener" data-a="open">📲 Open Zelle</a><p>Pick your bank and sign in. ' + E(p.to) + ' is already filled in. Send ' + A1 + '.</p>' : '') + (!phone && p.qr ? '<p><b>Point your phone’s camera at this code.</b> Pick your bank and sign in. ' + E(p.to) + ' is already filled in.</p><img class="qr" alt="Zelle code for ' + E(p.to) + '" src="' + E(p.qr) + '">' : '') +
      (p.zelle ? '<p>' + (p.link ? 'Or open' : 'Open') + ' your bank’s app, tap Zelle, and send ' + A1 + ' to:</p><div class="cp">' + E(p.zelle) + '</div>' + (p.zelleName ? '<p>Your bank shows the name <b>' + E(p.zelleName) + '</b>. If it shows another name, stop.</p>' : '') + '<div class="row">' + btn('copy', '📋 Copy it', '', ' data-i="' + E(p.zelle) + '"') + '</div>' : '')
      : '<a class="b y big" href="' + E(venmo) + '" target="_blank" rel="noopener" data-a="open" data-venmo>📲 Open Venmo</a><p>@' + E(p.venmo) + ' is already filled in. Send ' + A1 + '.</p>') + '</div>' +
    '<div class="c hot"><div class="stp"><i>3</i><h3>Tell ' + E(p.to) + '</h3></div>' + btn('iPaid', '<span>✓ I sent ' + A1 + '</span>', 'gr big') + '<p>Tap this after the money has left your bank. ' + E(p.to) + ' gets an email right away.</p></div>';
};
/* ---------- people ---------- */
V.people = function () {
  var L = d.people, f = (F = F || {}).show || '', owe = L.filter(function (m) { return m.due > 0; }), bed = L.filter(function (m) { return !bedOf(m.name); });
  var list = f === 'owe' ? owe : f === 'paid' ? L.filter(function (m) { return m.owes > 0 && !(m.due > 0); }) : f === 'bed' ? bed : L;
  return head('People (' + L.length + ')') + btn('go', '➕ Add people', 'y big', ' data-s="add"') + '<div class="f" style="margin-top:12px">' + sel('show', 'Show', [['', 'Everyone'], ['owe', 'Still owe (' + owe.length + ')'], ['paid', 'Paid in full'], ['bed', 'No room yet (' + bed.length + ')']], f) + (L.length > 8 ? inp('find', 'Find a name', '', 'type="search" autocomplete="off"') : '') + '</div>' +
    (list.length ? '<div class="li two">' + list.map(function (m) { var b = bedOf(m.name); return '<button type="button" class="r" data-a="go" data-s="person" data-x="' + E(m.id) + '" data-n="' + E(key(m.name)) + '"><span><b>' + E(m.name) + '</b>' + E(b ? b.r.room : 'No room yet') + '</span>' + pill(m) + '</button>'; }).join('') + '</div>' : '<div class="n">Nobody here yet.</div>') +
    (d.gone.length ? '<div class="c" style="margin-top:14px"><h3>Taken off this trip</h3>' + d.gone.map(function (g) { return '<div class="row"><span class="sm" style="flex:1">' + E(g.name) + '</span>' + btn('putBack', '↩ Put back', '', ' data-i="' + E(g.id) + '"') + '</div>'; }).join('') + '</div>' : '');
};
function form(m) {
  var n = !m; m = m || { golfer: true, days: d.rounds.map(function (r, i) { return i; }), owes: d.trip.cost || '' };
  return '<div class="f">' + inp('name', 'Name', m.name || '', 'autocomplete="off"', 1) + inp('phone', 'Cell', m.phone || '', 'type="tel" autocomplete="off"') + inp('email', 'Email (how they sign in)', m.email || '', 'type="email" autocomplete="off" autocapitalize="none"') + inp('hci', 'Handicap', m.hci == null ? '' : m.hci < 0 ? '+' + (-m.hci) : m.hci, 'inputmode="text" autocomplete="off"') + (m.by === 'room' ? '' : inp('owes', 'What they owe in all', m.owes || '', 'inputmode="decimal" placeholder="$"')) + sel('golfer', 'Plays golf', [['1', 'Yes'], ['', 'No']], m.golfer ? '1' : '') + '</div>' +
    (d.rounds.length ? '<div class="q"><h3>Golf days</h3><div class="ck">' + d.rounds.map(function (r, i) { return '<label class="t"><input type="checkbox" data-day="' + i + '"' + (m.days.indexOf(i) >= 0 ? ' checked' : '') + '>' + E((r.day || 'Day ' + (i + 1)) + ', ' + r.course) + '</label>'; }).join('') + '</div></div>' : '') + '<div style="margin-top:12px">' + inp('notes', 'Note (only organizers see it)', m.notes || '') + '</div>';
}
function readForm(id) { return { id: id || '', name: val('name'), phone: val('phone'), email: val('email'), hci: val('hci'), owes: $('[name=owes]') ? val('owes') : (P(id) || {}).owes || 0, golfer: val('golfer') === '1', notes: val('notes'), days: A('[data-day]').filter(function (e) { return e.checked; }).map(function (e) { return +e.getAttribute('data-day'); }) }; }
V.person = function () {
  var m = P(arg); if (!m) { sub = 'people'; arg = ''; keep(); return V.people(); }
  F = F || {}; var b = bedOf(m.name), hist = d.pays.filter(function (p) { return p.who === m.id; }), tel = String(m.phone).replace(/\D/g, ''), spots = [];
  d.stay.forEach(function (h) { h.rooms.forEach(function (r) { spots.push([h.id + '|' + r.room, (d.stay.length > 1 ? h.name + ', ' : '') + r.room + (r.guests.length ? ' (with ' + r.guests.filter(function (g) { return key(g) !== key(m.name); }).join(', ') + ')' : ' (empty)').replace('(with )', '')]); }); });
  return head(m.name) + (tel || m.email ? '<div class="row" style="margin:0 0 12px">' + (tel ? '<a class="b" href="tel:' + E(tel) + '">📞 Call</a><a class="b" href="sms:' + E(tel) + '">💬 Text</a>' : '') + (m.email ? '<a class="b" href="mailto:' + E(m.email) + '">✉️ Email</a>' : '') + '</div>' : '') +
    '<div class="c hot"><h3>Money</h3>' + pill(m) + (m.owes > 0 ? '<p>' + usd(m.paid) + ' of ' + usd(m.owes) + ' paid' + (m.by === 'room' ? ' for their room' : '') + '.</p>' : '<p>Put in what they owe below, then save.</p>') + hist.map(payRow).join('') +
    (m.due > 0 ? '<div class="row">' + btn('markFull', '✓ ' + E(first(m.name)) + ' paid in full', 'gr big') + '</div><div class="f" style="margin:12px 0 0">' + inp('part', 'Or a part payment', '', 'inputmode="decimal" placeholder="$"') + sel('how', 'How they paid', HOW, F.how || HOW[0]) + '</div><div class="row">' + btn('markPart', 'Add the part payment') + '</div>' : '') + '</div>' +
    (spots.length ? '<div class="c">' + sel('spot', 'Room', [['', 'No room yet']].concat(spots), b ? b.h.id + '|' + b.r.room : '') + '</div>' : '') +
    '<div class="c"><h3>Details</h3>' + form(m) + '<div class="row">' + btn('savePerson', '✓ Save details', 'p big') + '</div></div>' +
    (F.off ? '<div class="c"><h3>Take ' + E(m.name) + ' off this trip?</h3><p>They leave the rooms and groups too. You can put them back from the People page.</p><div class="row">' + btn('removePerson', 'Yes, take them off', 'rd') + btn('offNo', 'No, keep them') + '</div></div>' : '<div class="row">' + btn('off', '✕ Take off this trip', 'rd') + '</div>');
};
function payRow(p) {
  var t = '<b>' + E(p.name) + '</b> ', a = usd(p.amount) + ' by ' + E(p.method) + (p.at ? ', ' + E(day(p.at)) : '');
  if (p.status === 'said' || p.status === 'no') return '<div class="rm">' + t + 'says they sent ' + a + (p.status === 'no' ? '. You said it is not there yet.' : '.') + '<div class="row">' + btn('gotIt', '✓ Yes, I got it', 'gr', ' data-i="' + E(p.id) + '"') + (p.status === 'said' ? btn('notYet', 'Not there yet', '', ' data-i="' + E(p.id) + '"') : '') + '</div></div>';
  return '<div class="rm"><div class="tdh" style="margin:0"><span style="flex:1">' + t + a + ' received</span>' + btn('undoPay', '↩ Undo', '', ' data-i="' + E(p.id) + '"') + '</div></div>';
}
V.add = function () {
  F = F || { how: 'one' }; var H = [['one', 'One person']].concat(d.kind === 'couples' ? [['two', 'A couple']] : []).concat([['many', 'A list of names']]).concat(d.others.length ? [['old', 'People from my other trips (' + d.others.length + ')']] : []), h = head('Add people') + '<div class="c">' + sel('addhow', 'Who do you want to add?', H, F.how) + '</div><div class="c">';
  if (F.how === 'many') h += q('names', 'One name on each line. A cell or email after the name is fine.', '<textarea name="names" placeholder="John Smith 555-010-0100"></textarea>') + '<div class="row">' + btn('addMany', '➕ Add these people', 'p big') + '</div>';
  else if (F.how === 'two') h += '<div class="f">' + inp('n1', 'First person', '') + inp('n2', 'Second person', '') + '</div><p>They stay together in the groups. Each one can sign in once you add an email.</p><div class="row">' + btn('addTwo', '➕ Add this couple', 'p big') + '</div>';
  else if (F.how === 'old') h += '<div class="row" style="margin:0 0 10px">' + btn('allOld', 'Tick everyone') + '</div><div class="ck">' + d.others.map(function (m) { return '<label class="t"><input type="checkbox" data-old="' + E(m.name) + '">' + E(m.name) + '</label>'; }).join('') + '</div><div class="row">' + btn('addOld', '➕ Add the ones I ticked', 'p big') + '</div>';
  else h += form(null) + '<div class="row">' + btn('addOne', '➕ Add this person', 'p big') + '</div>';
  return h + '</div>';
};
/* ---------- payments ---------- */
V.pay = function () {
  var L = d.people, wait = d.pays.filter(function (p) { return p.status === 'said' || p.status === 'no'; }), got = d.pays.filter(function (p) { return p.status === 'ok'; }), room = {}, sum = function (k) { room = {}; return L.reduce(function (a, m) { var b = m.by === 'room' ? m.house + '|' + ((bedOf(m.name) || { r: {} }).r.room || m.room) : m.id; if (room[b]) return a; room[b] = 1; return a + m[k]; }, 0); }, f = (F = F || {}).show || 'owe', list = L.filter(function (m) { return f === 'all' || (f === 'owe' ? m.due > 0 : m.owes > 0 && !(m.due > 0)); });
  return head('Payments') + '<div class="st"><div><b>' + usd(sum('paid')) + '</b>paid</div><div><b>' + usd(sum('due')) + '</b>still owed</div><div><b>' + L.filter(function (m) { return m.owes > 0 && !(m.due > 0); }).length + ' of ' + L.length + '</b>paid in full</div></div>' +
    (wait.length ? '<div class="c hot"><h3>Waiting for your OK (' + wait.length + ')</h3><p>Look in your bank or Venmo first, then tap.</p>' + wait.map(payRow).join('') + '</div>' : '') +
    (d.setup.on ? '' : '<div class="c hot"><h3>Let players pay from this page</h3><p>Put in your Zelle once. Players tap Pay, and you get an email when they have sent it.</p>' + btn('go', '📲 Set up how players pay you', 'y big', ' data-s="setup"') + '</div>') +
    '<div class="c"><h3>Mark someone paid</h3><p>Tap a name.</p>' + sel('show', 'Show', [['owe', 'Still owe'], ['paid', 'Paid in full'], ['all', 'Everyone']], f) + '<div class="li two" style="margin-top:12px">' + (list.map(function (m) { return '<button type="button" class="r" data-a="go" data-s="person" data-x="' + E(m.id) + '"><b>' + E(m.name) + '</b>' + pill(m) + '</button>'; }).join('') || '<div class="n">Nobody.</div>') + '</div></div>' +
    (got.length ? '<div class="c"><h3>Payments received</h3>' + got.map(payRow).join('') + '</div>' : '') + (d.setup.on ? '<div class="row">' + btn('go', '📲 Change how players pay you', '', ' data-s="setup"') + '</div>' : '');
};
V.setup = function () {
  var s = F = F || JSON.parse(JSON.stringify(d.setup)); if (!d.setup.saved && s.on !== true && !s.seen) { s.on = true; s.seen = 1; }
  return head('How players pay you') + '<p>Only people on this trip see this, after they sign in. The money goes straight from their bank to yours.</p><div class="c"><label class="t"><input type="checkbox" name="on"' + (s.on ? ' checked' : '') + '>Players can pay from the trip page</label></div>' +
    '<div class="c"><h3>Zelle</h3><div class="f">' + inp('zelle', 'Your Zelle cell number or email', s.zelle, 'autocomplete="off" autocapitalize="none"') + inp('zelleName', 'Name your bank shows', s.zelleName, 'autocomplete="off"') + '</div>' +
    '<h3>Your Zelle code</h3><p>With your code, players tap “Open Zelle” and you are already filled in. In your bank’s app open Zelle, find your QR code, and save or screenshot it. Then add the picture here.</p>' + (s.qr ? '<img class="qr" alt="Your Zelle code" src="' + E(s.qr) + '"><div class="m">✓ ' + (s.link ? 'Your code works. Players get the Open Zelle button.' : 'Code picture added.') + '</div>' : '') +
    '<input type="file" accept="image/*" name="qrf" hidden style="display:none"><div class="row">' + btn('qrPick', s.qr ? '📷 Use another picture' : '📷 Add the picture of my code') + (s.qr ? btn('qrOff', '✕ Take it off', 'rd') : '') + '</div><div class="n">Does your bank not show a code? Skip this. Players see your number with a Copy button.</div></div>' +
    '<div class="c"><h3>Venmo, if you use it</h3>' + inp('venmo', 'Your Venmo name', s.venmo ? '@' + s.venmo.replace(/^@/, '') : '', 'autocomplete="off" autocapitalize="none" placeholder="@"') + '</div><div class="c"><h3>Where we tell you “I sent it”</h3>' + inp('ping', 'Your email', s.ping, 'type="email" autocomplete="off" autocapitalize="none"') + '</div><div class="row">' + btn('savePay', '✓ Save', 'p big') + '</div>';
};
/* ---------- hotel or house ---------- */
V.stay = function () {
  F = F || {}; var free = d.people.filter(function (m) { return !bedOf(m.name); });
  return head('Hotel or house') + (d.stay.length ? '' : '<div class="n" style="margin:0 0 12px">Add where everyone is staying. Then put people in rooms.</div>') + d.stay.map(function (h) {
    return '<div class="c"><div class="tdh"><h3 style="flex:1;margin:0">' + E(h.name) + '</h3>' + btn('go', '✎ Edit', '', ' data-s="place" data-x="' + E(h.id) + '"') + '</div><p>' + E([h.kind, h.address].filter(Boolean).join(', ')) + '</p>' + h.rooms.map(function (r) {
      var id = h.id + '|' + r.room, ed = F.room === id;
      return '<div class="rm"><div class="tdh"><span class="sm" style="flex:1">' + E(r.room) + (r.bed ? ', ' + E(r.bed.toLowerCase()) : '') + '</span>' + btn('roomEd', ed ? 'Close' : '✎ Room', '', ' data-i="' + E(id) + '"') + '</div>' + (ed ? '<div class="f">' + inp('rn', 'Room name or number', r.room) + sel('rb', 'Beds', [['', 'Not set']].concat(d.beds).concat(r.bed && d.beds.indexOf(r.bed) < 0 ? [r.bed] : []), r.bed) + '</div><div class="row" style="margin-bottom:10px">' + btn('roomSave', '✓ Save room', 'p', ' data-i="' + E(id) + '"') + btn('roomDel', '✕ Remove room', 'rd', ' data-i="' + E(id) + '"') + '</div>' : '') +
        '<div class="gs">' + r.guests.map(function (g) { return btn('take', E(g) + ' ✕', '', ' data-i="' + E(id) + '" data-g="' + E(g) + '" aria-label="Take ' + E(g) + ' out of ' + E(r.room) + '"'); }).join('') + (free.length ? '<select data-put="' + E(id) + '" aria-label="Put someone in ' + E(r.room) + '" style="flex:1 1 200px">' + opt('', r.guests.length ? 'Add another person' : 'Put someone in') + free.map(function (m) { return opt(m.id, m.name); }).join('') + '</select>' : r.guests.length ? '' : '<span>Empty</span>') + '</div></div>'; }).join('') + '<div class="row">' + btn('roomAdd', '➕ Add a room', '', ' data-i="' + E(h.id) + '"') + '</div></div>'; }).join('') + btn('go', '➕ Add a hotel or house', 'y big', ' data-s="place" data-x="new"');
};
V.place = function () {
  var h = d.stay.filter(function (x) { return x.id === arg; })[0], n = !h; h = h || { kind: 'Hotel', status: 'booked', rooms: [] }; F = F || {};
  return head(n ? 'Add a hotel or house' : h.name) + '<div class="c"><div class="f">' + sel('hk', 'What is it?', [['Hotel', 'Hotel'], ['House', 'House or cabin']], h.kind) + inp('hn', 'Name', h.name || '', 'autocomplete="off"') + inp('ha', 'Address', h.address || '', 'autocomplete="off"', 1) + inp('hu', 'Website or listing link', h.url || '', 'autocomplete="off" autocapitalize="none"') + sel('hs', 'Booked?', [['booked', 'Booked'], ['not booked', 'Not booked yet']], /not/.test(h.status) ? 'not booked' : 'booked') +
    (n ? sel('hr', 'How many rooms?', Array.from({ length: 31 }, function (x, i) { return [i, i]; }), Math.min(30, Math.ceil(d.people.length / 2)) || 4) + sel('hb', 'Beds in each', [['', 'Not set']].concat(d.beds), d.beds[0]) : '') + inp('hd', 'Good to know, like check-in time', h.details || '', 'autocomplete="off"', 1) + '</div><div class="row">' + btn('savePlace', n ? '➕ Add it' : '✓ Save', 'p big') + '</div></div>' +
    (n ? '' : F.off ? '<div class="c"><h3>Remove ' + E(h.name) + '?</h3><p>Everyone in it goes back to “no room yet”.</p><div class="row">' + btn('delPlace', 'Yes, remove it', 'rd') + btn('offNo', 'No, keep it') + '</div></div>' : '<div class="row">' + btn('off', '✕ Remove this place', 'rd') + '</div>');
};
/* ---------- golf days ---------- */
V.golf = function () {
  if (!d.days.length) return head('Golf days') + '<div class="n">Pick the first and last day of the trip first. In My Event Center open this trip and tap Edit event.</div>';
  F = F || { r: d.rounds.length ? d.rounds.map(function (r) { return Object.assign({}, r); }) : [{ date: d.days[Math.min(1, d.days.length - 1)].date, course: '', tee: '', senior: '', time: '' }], tees: {} };
  return head('Golf days') + F.r.map(function (r, i) {
    var T = (F.tees[r.courseId] || COLORS).slice(), T2 = T.slice(); if (r.tee && T.indexOf(r.tee) < 0) T.unshift(r.tee); if (r.senior && T2.indexOf(r.senior) < 0) T2.unshift(r.senior);
    return '<div class="c" data-r="' + i + '"><div class="f">' + sel('d' + i, 'Day', d.days.map(function (x) { return [x.date, x.label]; }), r.date) + inp('t' + i, 'First tee time', r.time, 'type="time"') + '<div class="w">' + inp('c' + i, 'Course (start typing)', r.course, 'autocomplete="off" data-c="' + i + '"') + '<div class="sg"></div></div>' + sel('e' + i, 'Tees', [['', 'Not set']].concat(T), r.tee) + sel('s' + i, 'Other tees for older players', [['', 'Same tees']].concat(T2), r.senior) + '</div><div class="row">' + btn('dayOff', '✕ Take this day off', 'rd', ' data-i="' + i + '"') + '</div></div>'; }).join('') +
    '<div class="row" style="margin:0 0 12px">' + btn('dayAdd', '➕ Add a golf day') + '</div>' + btn('saveDays', '✓ Save golf days', 'p big');
};
function readDays() { F.r.forEach(function (r, i) { if (!$('[name=d' + i + ']')) return; r.date = val('d' + i); r.time = val('t' + i); r.course = val('c' + i).trim(); r.tee = val('e' + i); r.senior = val('s' + i); }); }
function loadTees(id) { if (!id || F.tees[id]) return; var f = F; F.tees[id] = null; delete F.tees[id]; f.asked = f.asked || {}; if (f.asked[id]) return; f.asked[id] = 1; o.call('courseHandicapAt', [id]).then(function (x) { var L = []; ((x && x.tees) || []).forEach(function (t) { var n = String(t.tee || '').trim(); if (n && L.indexOf(n) < 0) L.push(n); }); if (F !== f || sub !== 'golf' || !L.length) return; f.tees[id] = L; readDays(); draw(); }, function () { }); }
function hunt(e) {
  var i = +e.getAttribute('data-c'), box = e.closest('.w').querySelector('.sg'), r = F.r[i], v = key(e.value); if (key(r.course) !== v) r.courseId = ''; r.course = e.value; if (v.length < 2) { box.innerHTML = ''; return; }
  var show = function () { if (key(e.value) !== v || !box.isConnected) return; var w = v.split(' '), L = courses.filter(function (c) { var n = key(c.name + ' ' + c.city); return w.every(function (x) { return n.indexOf(x) >= 0; }); }).slice(0, 6); box.innerHTML = L.map(function (c) { return btn('course', '⛳ ' + E(c.name) + (c.city ? ', ' + E(c.city + (c.state ? ' ' + c.state : '')) : ''), '', ' data-i="' + i + '" data-x="' + E(c.id) + '"'); }).join('') || '<div class="n">Not on our list. That is fine, the name you typed is kept.</div>'; };
  if (courses) return show(); o.call('groupCourseList', []).then(function (l) { courses = Array.isArray(l) ? l : []; show(); }, function () { });
}
/* ---------- cost ---------- */
V.cost = function () {
  var t = d.trip, per = d.people.filter(function (m) { return m.by !== 'room'; }), diff = per.filter(function (m) { return m.owes !== t.cost; }).length;
  return head('Trip cost') + '<div class="c"><div class="f">' + inp('cost', 'Cost for each person', t.cost || '', 'inputmode="decimal" placeholder="$"') + inp('dep', 'Deposit', t.deposit || '', 'inputmode="decimal" placeholder="$"') + inp('payBy', 'Paid in full by', t.payBy || '', 'type="date"') + inp('cov', 'What it covers', t.covers || '', 'placeholder="Room, golf, carts"', 1) + '</div>' + (per.length ? '<label class="t"><input type="checkbox" name="every"' + (diff === per.length ? ' checked' : '') + '>Set what all ' + per.length + ' people owe to this cost</label><p>What each one has paid stays as it is.</p>' : '') + '<div class="row">' + btn('saveCost', '✓ Save', 'p big') + '</div></div>';
};
V.kind = function () {
  var k = function (v, i, t, w) { return '<div class="c' + (d.kind === v ? ' hot' : '') + '"><h3>' + i + ' ' + t + '</h3><p>' + w + '</p>' + (d.kind === v ? '<span class="pl ok">✓ This trip</span>' : btn('kind', 'Make it a ' + t.toLowerCase(), 'p big', ' data-i="' + v + '"')) + '</div>'; };
  return head('Guys trip or couples trip?') + k('guys', '🏌️', 'Guys trip', 'No couples or ladies’ tees choices anywhere on the trip.') + k('couples', '👫', 'Couples trip', 'Add couples together, keep them together in the groups, and set ladies’ tees.');
};
/* ---------- a note to Kevin ---------- */
V.tell = function () {
  return head('Tell Kevin') + '<div class="c"><p>What should be better, or what is not working? Say it any way you like.</p>' + btn('mic', '🎤 Tap and talk', 'y mic') + '<div style="margin-top:12px">' + q('words', 'Or type it here', '<textarea name="words">' + E((F && F.t) || '') + '</textarea>') + '</div><div class="row">' + btn('tell', '📨 Send to Kevin', 'p big') + '</div><p>Kevin gets it on his phone and by email.</p></div>';
};
function stopMic() { if (sr) { var x = sr; sr = null; try { x.stop(); } catch (e) { } } }
function mic(b) {
  var R = window.SpeechRecognition || window.webkitSpeechRecognition, t = $('[name=words]'), no = function () { stopMic(); if (!b.isConnected) return; b.classList.remove('on'); b.innerHTML = '🎤 Tap the microphone on your keyboard and talk'; t.focus(); };
  if (sr) { stopMic(); return; } if (!R) return no();
  var base = t.value.trim(), r = new R(); r.lang = 'en-US'; r.interimResults = true; r.continuous = true; sr = r;
  r.onresult = function (e) { var s = ''; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; t.value = (base ? base + ' ' : '') + s.trim(); };
  r.onerror = function (e) { if (e.error === 'no-speech' || e.error === 'aborted') return; no(); }; r.onend = function () { if (sr === r) sr = null; if (b.isConnected && b.classList.contains('on')) { b.classList.remove('on'); b.innerHTML = '🎤 Tap to add more'; } };
  try { r.start(); b.classList.add('on'); b.innerHTML = '⏹ Listening. Tap when you are done'; } catch (e) { no(); }
}
/* ---------- the picture of his own Zelle code: made small, and the link in it read ---------- */
function readQr(file, b) {
  var u = URL.createObjectURL(file), im = new Image(), done = function (t) { URL.revokeObjectURL(u); if (t) bad(b, t); };
  im.onerror = function () { done('That picture could not be opened. Try another one.'); };
  im.onload = function () {
    var cv = document.createElement('canvas'), draw1 = function (max) { var k = Math.min(1, max / Math.max(im.width, im.height)); cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k)); var c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height); return c.getImageData(0, 0, cv.width, cv.height); };
    readSetup(); (window.jsQR ? Promise.resolve() : o.call('qrReader', []).then(function (code) { var s = document.createElement('script'); s.textContent = code; document.head.appendChild(s); s.remove(); })).then(function () {
      var hit = null; [1000, 1600, 600].some(function (m) { var g = draw1(m); hit = window.jsQR(g.data, g.width, g.height); return !!hit; }); if (gone || sub !== 'setup') return done();
      if (!hit) return done('We could not find a code in that picture. Crop it so the square code fills the picture, then try again.');
      if (!/^https:\/\/enroll\.zellepay\.com\/qr-codes\?data=/.test(hit.data)) return done('That is a code, but not a Zelle code. In your bank’s app open Zelle and use the code it shows there.');
      var p = hit.location, xs = [p.topLeftCorner.x, p.topRightCorner.x, p.bottomLeftCorner.x, p.bottomRightCorner.x], ys = [p.topLeftCorner.y, p.topRightCorner.y, p.bottomLeftCorner.y, p.bottomRightCorner.y], x0 = Math.min.apply(0, xs), y0 = Math.min.apply(0, ys), w = Math.max(Math.max.apply(0, xs) - x0, Math.max.apply(0, ys) - y0), pad = w * .12, o2 = document.createElement('canvas'), n = 480; o2.width = o2.height = n;
      var c2 = o2.getContext('2d'); c2.fillStyle = '#fff'; c2.fillRect(0, 0, n, n); c2.imageSmoothingQuality = 'high'; c2.drawImage(cv, x0 - pad, y0 - pad, w + 2 * pad, w + 2 * pad, 0, 0, n, n); /* only the code itself is kept, not the rest of a bank screenshot */
      F.qr = o2.toDataURL('image/png'); if (F.qr.length > 250000) F.qr = o2.toDataURL('image/jpeg', .85); F.link = hit.data; msg = ''; done(); draw();
    }).catch(function () { done('That picture could not be read just now. Try again.'); });
  };
  im.src = u;
}
function readSetup() { ['zelle', 'zelleName', 'venmo', 'ping'].forEach(function (k) { F[k] = val(k); }); F.on = val('on'); F.seen = 1; }

/* ---------- taps ---------- */
var DO = {
  back: back, go: function (b) { go(b.getAttribute('data-s'), b.getAttribute('data-x')); }, open: function () { },
  how: function (b) { F.how = b.getAttribute('data-i'); draw(); }, copy: function (b) { var t = b.getAttribute('data-i'), ok = function () { b.innerHTML = '✓ Copied'; }, old = function () { var x = document.createElement('textarea'); x.value = t; root.appendChild(x); x.select(); try { document.execCommand('copy'); ok(); } catch (e) { } x.remove(); }; try { navigator.clipboard.writeText(t).then(ok, old); } catch (e) { old(); } },
  iPaid: function (b) { var me = d.me, dep = Math.round((d.trip.deposit - me.paid) * 100) / 100; act(b, 'iPaid', { amount: F.pick === 'full' ? me.left : F.pick === 'dep' ? dep : F.other || '', method: F.how, key: tk }, function (r) { go('', '', r.said); }); },
  takeBack: function (b) { act(b, 'takeBack', { id: b.getAttribute('data-i') }, function () { msg = 'Taken back.'; draw(); }); },
  gotIt: function (b) { act(b, 'gotIt', { id: b.getAttribute('data-i') }); }, notYet: function (b) { act(b, 'notYet', { id: b.getAttribute('data-i') }, function () { msg = 'They see that it is not there yet.'; draw(); }); }, undoPay: function (b) { act(b, 'undoPay', { id: b.getAttribute('data-i') }); },
  markFull: function (b) { act(b, 'markPaid', { id: arg, full: true, method: val('how'), key: tk }); }, markPart: function (b) { act(b, 'markPaid', { id: arg, amount: val('part'), method: val('how'), key: tk }); },
  savePerson: function (b) { act(b, 'person', readForm(arg)); }, addOne: function (b) { act(b, 'person', readForm('')); }, addMany: function (b) { act(b, 'people', { names: val('names') }, function (r) { go('people', '', r.said); }); }, addTwo: function (b) { act(b, 'people', { names: val('n1') + '\n' + val('n2'), couple: true }); },
  allOld: function () { A('[data-old]').forEach(function (e) { e.checked = true; }); }, addOld: function (b) { act(b, 'people', { pick: A('[data-old]').filter(function (e) { return e.checked; }).map(function (e) { return e.getAttribute('data-old'); }) }, function (r) { go('people', '', r.said); }); },
  off: function () { F.off = true; draw(); }, offNo: function () { F.off = false; draw(); }, removePerson: function (b) { act(b, 'removePerson', { id: arg }, function (r) { go('people', '', r.said); }); }, putBack: function (b) { act(b, 'putBack', { id: b.getAttribute('data-i') }); },
  qrPick: function () { $('[name=qrf]').click(); }, qrOff: function () { readSetup(); F.qr = ''; F.link = ''; draw(); }, savePay: function (b) { readSetup(); act(b, 'payTo', F, function (r) { go('pay', '', r.said); }); },
  savePlace: function (b) { act(b, 'house', { id: arg === 'new' ? '' : arg, kind: val('hk'), name: val('hn'), address: val('ha'), url: val('hu'), status: val('hs'), details: val('hd'), rooms: val('hr'), bed: val('hb') }, function (r) { go('stay', '', r.said); }); }, delPlace: function (b) { act(b, 'removeHouse', { id: arg }, function (r) { go('stay', '', r.said); }); },
  roomEd: function (b) { var i = b.getAttribute('data-i'); F.room = F.room === i ? '' : i; draw(); }, roomAdd: function (b) { act(b, 'room', { house: b.getAttribute('data-i'), op: 'add' }, function () { msg = 'Room added.'; draw(); }); }, roomSave: function (b) { var x = at(b); act(b, 'room', { house: x[0], room: x[1], op: 'edit', to: val('rn'), bed: val('rb') }); }, roomDel: function (b) { var x = at(b); act(b, 'room', { house: x[0], room: x[1], op: 'remove' }, function () { msg = x[1] + ' removed.'; F = null; draw(); }); }, take: function (b) { var x = at(b), g = b.getAttribute('data-g'); act(b, 'room', { house: x[0], room: x[1], op: 'take', name: g }, function () { msg = g + ' is out of ' + x[1] + '.'; draw(); }); },
  dayAdd: function () { readDays(); var used = F.r.map(function (r) { return r.date; }), n = d.days.filter(function (x) { return used.indexOf(x.date) < 0 && x.date > (used[used.length - 1] || ''); })[0] || d.days.filter(function (x) { return used.indexOf(x.date) < 0; })[0] || d.days[0]; F.r.push({ date: n.date, course: '', courseId: '', tee: '', senior: '', time: '' }); msg = ''; draw(); }, dayOff: function (b) { readDays(); F.r.splice(+b.getAttribute('data-i'), 1); msg = ''; draw(); }, course: function (b) { readDays(); var i = +b.getAttribute('data-i'), c = courses.filter(function (x) { return x.id === b.getAttribute('data-x'); })[0]; F.r[i].course = c.name; F.r[i].courseId = c.id; F.r[i].where = [c.city, c.state].filter(Boolean).join(', '); F.r[i].tee = ''; F.r[i].senior = ''; draw(); },
  saveDays: function (b) { readDays(); act(b, 'days', { rounds: F.r }); }, saveCost: function (b) { act(b, 'cost', { cost: val('cost'), deposit: val('dep'), covers: val('cov'), payBy: val('payBy'), everyone: val('every') === true }); }, kind: function (b) { act(b, 'kind', { kind: b.getAttribute('data-i') }); },
  mic: function (b) { mic(b); }, tell: function (b) { stopMic(); act(b, 'tell', { text: val('words'), where: arg }, function (r) { go('', '', r.said); }); }
};
var at = function (b) { var s = b.getAttribute('data-i'), i = s.indexOf('|'); return [s.slice(0, i), s.slice(i + 1)]; };
root.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-a]'); if (!b || !root.contains(b) || b.disabled) return; var f = DO[b.getAttribute('data-a')]; if (b.getAttribute('data-a') !== 'open') e.preventDefault(); if (f) f(b); });
root.addEventListener('input', function (e) { var n = e.target.name; if (e.target.hasAttribute('data-c')) hunt(e.target); if (n === 'find') { var v = key(e.target.value); A('[data-n]').forEach(function (r) { r.style.display = r.getAttribute('data-n').indexOf(v) >= 0 ? '' : 'none'; }); } if (n === 'other') { F.other = e.target.value; var a = Number(F.other.replace(/[$,\s]/g, '')) || 0, v = $('[data-venmo]'); A('[data-amt]').forEach(function (e) { e.textContent = a > 0 ? usd(a) : 'the money'; }); if (v) v.href = v.href.replace(/&amount=[\d.]*/, '').replace('txn=pay', 'txn=pay' + (a > 0 ? '&amount=' + a.toFixed(2) : '')); } });
root.addEventListener('change', function (e) {
  var n = e.target.name, v = e.target.value; if (n === 'show') { F.show = v; draw(); } else if (n === 'addhow') { F = { how: v }; msg = ''; draw(); } else if (n === 'pick') { F.pick = v; draw(); if (v === 'other') $('[name=other]').focus(); }
  else if (n === 'qrf') { if (e.target.files && e.target.files[0]) readQr(e.target.files[0], $('[data-a=qrPick]')); } else if (n === 'how' && F) F.how = v;
  else if (e.target.hasAttribute('data-put') && v) { var x = e.target.getAttribute('data-put'), i = x.indexOf('|'); act(e.target.parentNode, 'room', { house: x.slice(0, i), room: x.slice(i + 1), op: 'put', person: v }); }
  else if (n === 'spot') { var m = P(arg), b = bedOf(m.name), c = e.target.closest('.c'), put = function () { if (!v) { msg = m.name + ' has no room now.'; draw(); return; } var i = v.indexOf('|'); act(null, 'room', { house: v.slice(0, i), room: v.slice(i + 1), op: 'put', person: m.id }); }; if (b) act(null, 'room', { house: b.h.id, room: b.r.room, op: 'take', name: m.name }, put); else put(); }
});
function draw() {
  if (!root.isConnected && gone) return; var on = !!(d && sub && (adm() || sub === 'mypay') && V[sub]); if (d && sub && !on) { sub = ''; keep(); }
  root.innerHTML = !d ? '' : on ? V[sub]() + (sub ? foot() : '') : home(); var p = root.parentNode; if (p) p.classList.toggle('td-on', !!sub && !!d); document.body.classList.toggle('td-open', !!sub && !!d); if (o.sub) o.sub(sub); msg = '';
  if (sub === 'golf' && F && F.r) F.r.forEach(function (r) { loadTees(r.courseId); });
}
function load() { var had = !!d; return o.call('tripDesk', [o.org, o.ev]).then(function (r) { if (gone) return; if (r && r.ok) { var late = busy; if (!late) d = r; if (!late && (!had || !sub)) draw(); if (o.loaded) o.loaded(d); } }, function () { if (!gone && !d) setTimeout(function () { if (!gone) load(); }, 4000); }); }
draw(); load(); /* shown at once from what was read last, then brought up to date */
return { back: back, open: function (s, a) { if (d) go(s, a); }, sub: function () { return sub; }, data: function () { return d; }, gone: function (left) { gone = true; stopMic(); if (left) S.set(K, null); if (dirty) { dirty = false; if (o.changed && left) o.changed(d); } var p = root.parentNode; if (p) p.classList.remove('td-on'); document.body.classList.remove('td-open'); } };
};
})();
