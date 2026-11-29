// Birdie Board Solutions — "Tell Us About Your Event" hands-free voice intake.
// Custom element <voice-intake>. Runs in the page (not an iframe) so the browser can use the microphone.
// The prospect taps Start once; after that it is hands-free: the page asks questions out loud,
// listens to the answers, fills the event card on screen as they talk, and sends the lead
// when they say "send it". The page code listens for the "lead" event and saves it to Leads.
// Speech uses the browser's own speech recognition and voice (no paid service, nothing recorded
// beyond the words on screen).

const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
const FORMATS = [
  [/(\b(two|2)[- ]?(man|person|player)\b).*best ball/i, '2-person best ball'],
  [/best ball/i, 'Best ball'],
  [/ryder cup/i, 'Ryder Cup (team match play)'],
  [/captain'?s choice/i, 'Scramble (captain\'s choice)'],
  [/(\b(four|4)[- ]?(man|person|player)\b).*scramble/i, '4-person scramble'],
  [/(\b(three|3)[- ]?(man|person|player)\b).*scramble/i, '3-person scramble'],
  [/(\b(two|2)[- ]?(man|person|player)\b).*scramble/i, '2-person scramble'],
  [/scramble/i, 'Scramble'],
  [/shamble/i, 'Shamble'],
  [/alternate shot|foursomes/i, 'Alternate shot'],
  [/match play/i, 'Match play'],
  [/stroke play|medal play/i, 'Stroke play'],
  [/stableford/i, 'Stableford'],
  [/skins/i, 'Skins']
];
const WORDNUM = { one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,sixteen:16,twenty:20,twentyfour:24,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100 };

const QUESTIONS = [
  ['eventName', 'What do you call the event?'],
  ['date', 'What date is it?'],
  ['course', 'Which course or club will you play?'],
  ['format', 'What format? For example a four-person scramble, best ball, or stroke play.'],
  ['players', 'About how many players?'],
  ['contactName', "Great. What's your name?"],
  ['contact', "And the best phone number or email to reach you?"]
];

function titleCase(s) { return s.replace(/\b\w/g, (c) => c.toUpperCase()); }

function parseInto(card, text) {
  const t = ' ' + text.toLowerCase() + ' ';
  // Event type
  if (!card.type) {
    if (/charity|fund ?rais|benefit|foundation|firefighter/.test(t)) card.type = 'Charity Events & Scrambles';
    else if (/\bmga\b|\blga\b|men'?s golf association/.test(t)) card.type = 'MGA / LGA';
    else if (/\bleague\b|\bclub championship\b/.test(t)) card.type = 'Club / League';
    else if (/\btrip\b|getaway|vegas|ruidoso/.test(t)) card.type = 'Golf Trip';
  }
  // Format
  if (!card.format) for (const [re, name] of FORMATS) if (re.test(t)) { card.format = name; break; }
  // Players
  const pm = t.match(/(\d{1,3})\s*(players|golfers|people|guys|ladies|participants|teams|foursomes)/);
  if (pm) {
    let n = Number(pm[1]);
    if (/teams|foursomes/.test(pm[2])) n = /foursomes/.test(pm[2]) ? n * 4 : n;
    card.players = String(n) + (/teams/.test(pm[2]) ? ' teams' : '');
  } else {
    const wm = t.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|sixteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\s+(players|golfers|people|guys)/);
    if (wm) card.players = String(WORDNUM[wm[1]]);
  }
  // Date: "october 17", "october 17th 2027", "17 october", "10/17"
  const dm = t.match(new RegExp('\\b(' + MONTHS.join('|') + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(20\\d\\d))?'))
    || t.match(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+of\\s+(' + MONTHS.join('|') + ')(?:,?\\s*(20\\d\\d))?'));
  if (dm) {
    const month = isNaN(dm[1]) ? dm[1] : dm[2];
    const day = isNaN(dm[1]) ? dm[2] : dm[1];
    card.date = titleCase(month) + ' ' + day + (dm[3] ? ', ' + dm[3] : '');
  } else {
    const sm = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (sm) card.date = sm[1] + '/' + sm[2] + (sm[3] ? '/' + sm[3] : '');
    else {
      const rel = t.match(/\b(next|this)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|month|spring|summer|fall|weekend)\b/);
      if (rel && !card.date) card.date = titleCase(rel[0].trim());
    }
  }
  // Course: "at <name> (golf club|country club|golf course|national|...)"
  const cm = text.match(/\bat\s+((?:the\s+)?[A-Za-z][\w'.&-]*(?:\s+[A-Za-z][\w'.&-]*){0,5}?\s+(?:golf club|country club|golf course|golf links|golf resort|national|cc|club|links|resort))\b/i)
    || (card._asked === 'course' ? text.match(/^\s*(?:it'?s\s+|we'?ll play\s+|at\s+)?(.{3,60}?)[.!?]?\s*$/i) : null);
  if (cm && !card.course) card.course = titleCase(cm[1].replace(/^the\s+/i, 'The '));
  // Event name
  const nm = text.match(/\b(?:called|named)\s+(?:the\s+)?(.{3,60}?)(?:[,.]| on | at | in |$)/i)
    || text.match(/\b((?:the\s+)?[A-Za-z0-9' ]{2,40}?\s(?:classic|invitational|open|scramble|cup|championship|tournament|challenge|shootout|outing|member[- ]guest))\b/i);
  const cleanName = (s) => s.trim()
    .replace(/^(it'?s|it is|this is|that'?s|that is|we'?re (running|having|hosting|doing|planning)|we are (running|having|hosting|doing|planning)|our|my)\s+/i, '')
    .replace(/^(a|an|the)\s+/i, '');
  if (nm && !card.eventName) card.eventName = titleCase(cleanName(nm[1]));
  else if (card._asked === 'eventName' && !card.eventName && text.trim().length > 2) card.eventName = titleCase(text.trim().replace(/[.!?]$/, ''));
  // Contact name
  const cn = text.match(/\b(?:my name is|this is|i'?m)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
  if (cn && !card.contactName && !/\b(running|planning|looking|calling|interested|from|with)\b/i.test(cn[1])) card.contactName = titleCase(cn[1]);
  else if (card._asked === 'contactName' && !card.contactName && text.trim().split(/\s+/).length <= 4) card.contactName = titleCase(text.trim().replace(/[.!?]$/, ''));
  // Email (spoken: "kevin at gmail dot com")
  const spokenEmail = t.replace(/\s+at\s+/g, '@').replace(/\s+dot\s+/g, '.').replace(/\s+/g, ' ');
  const em = spokenEmail.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
  if (em && !card.email) card.email = em[0];
  // Phone
  const digits = t.replace(/[^\d]/g, '');
  const ph = t.match(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  if (ph && !card.phone) card.phone = ph[0].trim();
  else if (card._asked === 'contact' && !card.phone && digits.length === 10) card.phone = digits.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3');
  if (card.email || card.phone) card.contact = card.email || card.phone;
  return card;
}

const FIELDS = [
  ['eventName', 'Event'], ['date', 'Date'], ['course', 'Course'], ['format', 'Format'],
  ['players', 'Players'], ['type', 'Type'], ['contactName', 'Your name'], ['contact', 'Reach you at']
];

class VoiceIntake extends HTMLElement {
  constructor() {
    super();
    this.card = {};
    this.transcript = [];
    this.listening = false;
    this.speaking = false;
    this.sent = false;
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
<style>
:host{display:block;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#0d1b2a}
*{box-sizing:border-box}
.wrap{max-width:1040px;margin:0 auto;padding:24px 16px}
h2{font-family:Georgia,serif;font-size:34px;margin:0 0 6px}
.lead{font-size:19px;opacity:.85;margin:0 0 18px}
.grid{display:grid;grid-template-columns:1.1fr 1fr;gap:20px}
@media(max-width:760px){.grid{grid-template-columns:1fr}h2{font-size:28px}}
.panel{background:#fff;border:2px solid #e6dfcc;border-radius:16px;padding:18px}
.mic{display:flex;align-items:center;gap:14px;margin-bottom:12px}
button{font:inherit;cursor:pointer;border:0;border-radius:999px}
.go{width:84px;height:84px;background:#c9a54c;color:#0d1b2a;font-weight:800;font-size:15px;box-shadow:0 8px 20px rgba(201,165,76,.45)}
.go.on{background:#b23a2e;color:#fff;animation:pulse 1.4s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(178,58,46,.5)}70%{box-shadow:0 0 0 18px rgba(178,58,46,0)}100%{box-shadow:0 0 0 0 rgba(178,58,46,0)}}
.status{font-size:18px;font-weight:700}
.hint{font-size:15px;opacity:.7}
.say{background:#0d1b2a;color:#fff;border-radius:12px;padding:12px 14px;font-size:18px;margin:10px 0;min-height:48px}
.say b{color:#c9a54c}
.log{max-height:260px;overflow:auto;font-size:16px;line-height:1.45}
.log p{margin:6px 0}
.log .you{color:#0d1b2a}
.log .bb{color:#7a6a3a;font-style:italic}
.interim{opacity:.55}
dl{display:grid;grid-template-columns:120px 1fr;gap:8px 12px;margin:0;font-size:18px}
dt{font-weight:700;opacity:.7}
dd{margin:0;min-height:24px;border-bottom:1px dashed #e6dfcc}
dd.filled{animation:pop .5s ease}
@keyframes pop{0%{background:#fff3c4}100%{background:transparent}}
.row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.btn{padding:12px 18px;font-weight:700;font-size:16px;background:#efe7cf;color:#0d1b2a}
.btn.dk{background:#0d1b2a;color:#fff}
.ok{background:#e5f4e4;border:2px solid #9fd09a;border-radius:12px;padding:14px;margin-top:12px;font-size:17px}
.err{background:#fbebeb;border:2px solid #e3a3a3;border-radius:12px;padding:12px;margin-top:12px}
.typed{display:flex;gap:8px;margin-top:12px}
.typed input{flex:1;font:inherit;font-size:16px;padding:12px;border:2px solid #e6dfcc;border-radius:10px}
/* bbs-tellicons: picture icons on the buttons (Start / Stop, Add, Send it, Start over) */
#go::before{content:"🎤";display:block;font-size:22px;line-height:1.15}
#typedGo::before{content:"➕ "}
#send::before{content:"📨 "}
#reset::before{content:"🔄 "}
</style>
<div class="wrap">
  <h2>Tell us about your event</h2>
  <p class="lead">Tap Start once, then just talk, even from the car. We'll ask a few questions out loud and build your event card as you go. Say <b>"send it"</b> when you're done.</p>
  <div class="grid">
    <div class="panel">
      <div class="mic">
        <button class="go" id="go" aria-label="Start talking">Start</button>
        <div><div class="status" id="status">Ready when you are</div><div class="hint" id="hint">Works best in Chrome or Safari. Your browser will ask to use the microphone.</div></div>
      </div>
      <div class="say" id="say"><b>Birdie Board Solutions:</b> Tell me about your event: what it's called, when, where, the format and how many players.</div>
      <div class="log" id="log" aria-live="polite"></div>
      <div class="typed"><input id="typed" placeholder="Or type here and press Enter"><button class="btn" id="typedGo">Add</button></div>
    </div>
    <div class="panel">
      <h3 style="font-family:Georgia,serif;margin:0 0 12px;font-size:22px">Your event card</h3>
      <dl id="card"></dl>
      <div class="row">
        <button class="btn dk" id="send">Send it</button>
        <button class="btn" id="reset">Start over</button>
      </div>
      <div id="result"></div>
    </div>
  </div>
</div>`;
    this.$ = (id) => root.getElementById(id);
    this.renderCard();
    this.$('go').addEventListener('click', () => (this.listening ? this.stop() : this.start()));
    this.$('send').addEventListener('click', () => this.send());
    this.$('reset').addEventListener('click', () => this.reset());
    const typed = this.$('typed');
    const addTyped = () => { const v = typed.value.trim(); if (v) { this.heard(v); typed.value = ''; } };
    this.$('typedGo').addEventListener('click', addTyped);
    typed.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTyped(); });
  }

  renderCard(changed) {
    const dl = this.$('card');
    dl.innerHTML = '';
    for (const [k, label] of FIELDS) {
      const dt = document.createElement('dt'); dt.textContent = label;
      const dd = document.createElement('dd'); dd.textContent = this.card[k] || '';
      if (changed && changed.includes(k)) dd.className = 'filled';
      dl.append(dt, dd);
    }
  }

  log(who, text) {
    const p = document.createElement('p');
    p.className = who === 'you' ? 'you' : 'bb';
    p.textContent = (who === 'you' ? 'You: ' : 'Birdie Board Solutions: ') + text;
    this.$('log').append(p);
    this.$('log').scrollTop = 1e9;
  }

  say(text, then) {
    this.$('say').innerHTML = '<b>Birdie Board Solutions:</b> ' + text.replace(/</g, '&lt;');
    this.log('bb', text);
    const synth = window.speechSynthesis;
    if (!synth) { if (then) then(); return; }
    this.speaking = true;
    try { this.rec && this.rec.abort(); } catch (e) { /* not running */ }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1; u.pitch = 1;
    u.onend = () => { this.speaking = false; if (this.listening) this.listen(); if (then) then(); };
    u.onerror = u.onend;
    synth.speak(u);
  }

  start() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      this.$('status').textContent = "This browser can't listen";
      this.$('hint').textContent = 'Use Chrome or Safari on your phone, or type your answers below.';
      return;
    }
    this.listening = true;
    this.$('go').classList.add('on');
    this.$('go').textContent = 'Stop';
    this.$('status').textContent = 'Listening…';
    this.$('hint').textContent = 'Talk naturally. Say "send it" when you\'re done, or "start over".';
    this.say("Hi! I'm listening. Tell me about your event: what it's called, when, where, the format and how many players.");
  }

  stop() {
    this.listening = false;
    try { this.rec && this.rec.abort(); } catch (e) { /* ignore */ }
    window.speechSynthesis && window.speechSynthesis.cancel();
    this.$('go').classList.remove('on');
    this.$('go').textContent = 'Start';
    this.$('status').textContent = 'Paused';
    this.$('hint').textContent = 'Tap Start to keep going.';
  }

  listen() {
    if (!this.listening || this.speaking || this.sent) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    let interimEl = null;
    rec.onresult = (e) => {
      let finalText = '';
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      if (interim) {
        if (!interimEl) { interimEl = document.createElement('p'); interimEl.className = 'interim'; this.$('log').append(interimEl); }
        interimEl.textContent = 'You: ' + interim;
        this.$('log').scrollTop = 1e9;
      }
      if (finalText) {
        if (interimEl) { interimEl.remove(); interimEl = null; }
        this.heard(finalText.trim());
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.stop();
        this.$('status').textContent = 'Microphone blocked';
        this.$('hint').textContent = 'Allow the microphone for this site in your browser settings, or type your answers below.';
      }
    };
    rec.onend = () => { if (interimEl) interimEl.remove(); if (this.listening && !this.speaking && !this.sent) setTimeout(() => this.listen(), 250); };
    this.rec = rec;
    try { rec.start(); } catch (e) { /* already started */ }
  }

  heard(text) {
    if (!text) return;
    this.log('you', text);
    this.transcript.push({ who: 'you', text, at: new Date().toISOString() });
    const low = text.toLowerCase();
    if (/\b(send it|that'?s it|that is it|i'?m done|all done|submit)\b/.test(low)) { this.send(); return; }
    if (/\b(start over|reset|scratch that)\b/.test(low)) { this.reset(); return; }
    const before = JSON.stringify(this.card);
    const prev = { ...this.card };
    parseInto(this.card, text);
    const changed = Object.keys(this.card).filter((k) => this.card[k] !== prev[k]);
    if (JSON.stringify(this.card) !== before) this.renderCard(changed);
    this.next();
  }

  next() {
    const missing = QUESTIONS.find(([k]) => !this.card[k]);
    if (!missing) {
      this.card._asked = null;
      const c = this.card;
      this.say(`Got it: ${c.eventName || 'your event'}, ${c.date}, at ${c.course}, ${c.format}, about ${c.players} players. Say "send it" to send this to us, or tell me anything to change.`);
      return;
    }
    this.card._asked = missing[0];
    if (this.listening) this.say(missing[1]);
    else this.$('say').innerHTML = '<b>Birdie Board Solutions:</b> ' + missing[1];
  }

  reset() {
    this.card = {};
    this.transcript = [];
    this.sent = false;
    this.$('log').innerHTML = '';
    this.$('result').innerHTML = '';
    this.renderCard();
    if (this.listening) this.say("Okay, starting over. Tell me about your event.");
  }

  send() {
    if (this.sent) return;
    const c = this.card;
    if (!c.contact) {
      this.card._asked = 'contact';
      const msg = "Before I send it, what's the best phone number or email to reach you?";
      if (this.listening) this.say(msg); else this.$('say').innerHTML = '<b>Birdie Board Solutions:</b> ' + msg;
      return;
    }
    this.sent = true;
    const lead = {
      name: c.contactName || '',
      organization: c.eventName || '',
      type: c.type || '',
      email: c.email || '',
      phone: c.phone || '',
      golfers: c.players ? parseInt(c.players, 10) || null : null,
      message: this.transcript.map((x) => x.text).join(' '),
      draftEvent: {
        source: 'Tell Us About Your Event (voice)',
        eventName: c.eventName || null, date: c.date || null, course: c.course || null,
        format: c.format || null, players: c.players || null, type: c.type || null,
        transcript: this.transcript, submittedAt: new Date().toISOString()
      }
    };
    this.dispatchEvent(new CustomEvent('lead', { detail: lead }));
    this.$('result').innerHTML = '<div class="ok">Sent! We\'ll be in touch within one business day. Thanks for telling us about it.</div>';
    this.say("Sent! We'll be in touch within one business day. Thanks, and enjoy your round.", () => this.stop());
  }

  // Page code calls this if saving failed.
  setAttribute(name, value) {
    super.setAttribute(name, value);
    if (name === 'save-error' && value) {
      this.sent = false;
      this.$('result').innerHTML = '<div class="err">That didn\'t go through. Please try Send it again, or use the Contact page.</div>';
    }
  }
}

customElements.define('voice-intake', VoiceIntake);

// Birdie Board Solutions: Wix draws this element with the tag name set on the page, and the editor keeps
// "wix-default-custom-element" for this file. Register the same element under that tag too, so the page draws it.
if (!customElements.get('wix-default-custom-element')) {
  customElements.define('wix-default-custom-element', class extends VoiceIntake {});
}
