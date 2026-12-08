// Dec 1 list B112 — always-on public demo event (run 2036, Dec 6 2026).
// Served by get_demo in http-functions.js at /_functions/demo (the one public path the repo can serve without the editor).
// Everything is made up and nothing is stored: the leaderboard is worked out from the clock (a 30-minute loop, a new
// round each loop), the same code runs on the server (so the page paints at once and can be indexed) and in the browser
// (so the board moves). "Try scoring" keeps what a visitor types in the page only.
// Pure module (no wix-* imports) so tests/local/demo-page.mjs can render it in Node.

export const DEMO_PATH = '/_functions/demo';

// ---- the simulation (also sent to the browser as text: keep it self-contained, ES5) ----
function demoSim(nowMs) {
  var LOOP = 30 * 60 * 1000, PLAY = 24 * 60 * 1000; // 24 minutes of play, then 6 minutes showing final results
  var PAR = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 3, 4, 5, 4, 4, 3, 5, 4];
  var TEAMS = [
    ['Pelican Point', 'Fairway Foxes', 'Cypress Creek Crew', 'Bayou Birdies', 'Live Oak Links', 'Sandtrap Sallies'],
    ['Mulligan Mavericks', 'Pin Seekers', 'Dogleg Dandies', 'Bluebonnet Bunch', 'Tee Time Titans', 'Greenside Gang'],
    ['Back Nine Bandits', 'Chip & Run Club', 'Lake Hazard Heroes', 'Double Bogey Dads', 'Four Putt Pals', 'Cart Path Crew']];
  var cyc = Math.floor(nowMs / LOOP), t = nowMs % LOOP, phase = Math.min(1, t / PLAY);
  var seed = (cyc * 2654435761) >>> 0;
  function rnd() { seed = (seed + 0x6D2B79F5) >>> 0; var x = seed; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }
  var flights = TEAMS.map(function (names, f) {
    var teams = names.map(function (name, i) {
      var skill = rnd(), hcp = Math.round(4 + f * 3 + rnd() * 4), start = (f * 6 + i) % 18; // shotgun start hole
      var lag = rnd() * 0.08, holes = Math.max(0, Math.min(18, Math.floor((phase - lag) / (1 - 0.08) * 18 + (phase >= 1 ? 18 : 0))));
      var scores = [], g = 0, parThru = 0;
      for (var k = 0; k < 18; k++) {
        var h = (start + k) % 18, r = rnd(), d = r < 0.04 + skill * 0.05 ? -2 : r < 0.42 + skill * 0.15 ? -1 : r < 0.9 ? 0 : 1;
        if (PAR[h] === 3 && d === -2) d = -1;
        scores[h] = PAR[h] + d;
        if (k < holes) { g += scores[h]; parThru += PAR[h]; }
      }
      var played = [];
      for (var k2 = 0; k2 < holes; k2++) played.push((start + k2) % 18);
      var gross = g - parThru, net = holes ? gross - Math.round(hcp * holes / 18) : 0;
      return { name: name, hcp: hcp, start: start + 1, thru: holes, gross: gross, net: net, strokes: g, scores: scores, played: played };
    });
    return { name: 'Flight ' + 'ABC'.charAt(f), teams: teams };
  });
  return { cycle: cyc, phase: phase, final: t >= PLAY, nextMs: LOOP - t, par: PAR, flights: flights };
}

// ---- QR code (same generator as the /scorecards app's bbs-grp block) ----
function bbsQR(text){
var V=[0,[26,10,[[1,16]]],[44,16,[[1,28]]],[70,26,[[1,44]]],[100,18,[[2,32]]],[134,24,[[2,43]]],[172,16,[[4,27]]],[196,18,[[4,31]]],[242,22,[[2,38],[2,39]]],[292,22,[[3,36],[2,37]]],[346,26,[[4,43],[1,44]]]];
var AL=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
var bytes=[],i,j,k,s=unescape(encodeURIComponent(String(text)));for(i=0;i<s.length;i++)bytes.push(s.charCodeAt(i));
var ver=0,cap=0;for(i=1;i<=10;i++){cap=V[i][0]-V[i][1]*V[i][2].reduce(function(a,b){return a+b[0]},0);if(bytes.length+(i<10?2:3)<=cap){ver=i;break}}
if(!ver)return null;
var bits=[];function put(v,n){for(var b=n-1;b>=0;b--)bits.push((v>>b)&1)}
put(4,4);put(bytes.length,ver<10?8:16);for(i=0;i<bytes.length;i++)put(bytes[i],8);
for(i=0;i<4&&bits.length<cap*8;i++)bits.push(0);while(bits.length%8)bits.push(0);
var data=[];for(i=0;i<bits.length;i+=8){var v=0;for(j=0;j<8;j++)v=(v<<1)|bits[i+j];data.push(v)}
for(i=0;data.length<cap;i++)data.push(i%2?17:236);
var EXP=[],LOG=[],x=1;for(i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285}
function mul(a,b){return a&&b?EXP[(LOG[a]+LOG[b])%255]:0}
var ecn=V[ver][1],gen=[1];for(i=0;i<ecn;i++){var ng=[];for(j=0;j<=gen.length;j++)ng[j]=(j<gen.length?mul(gen[j],EXP[i]):0)^(j>0?gen[j-1]:0);gen=ng}
function rs(d){var r=[];for(var a=0;a<ecn;a++)r.push(0);for(var a=0;a<d.length;a++){var f=d[a]^r[0];r.shift();r.push(0);for(var b=0;b<ecn;b++)r[b]^=mul(gen[ecn-1-b],f)}return r}
var blocks=[],ecs=[],p=0;V[ver][2].forEach(function(g){for(var a=0;a<g[0];a++){var d=data.slice(p,p+g[1]);p+=g[1];blocks.push(d);ecs.push(rs(d))}});
var out=[],mx=0;blocks.forEach(function(b){if(b.length>mx)mx=b.length});
for(i=0;i<mx;i++)for(j=0;j<blocks.length;j++)if(i<blocks[j].length)out.push(blocks[j][i]);
for(i=0;i<ecn;i++)for(j=0;j<ecs.length;j++)out.push(ecs[j][i]);
var n=17+4*ver,M=[],F=[];for(i=0;i<n;i++){M.push([]);F.push([]);for(j=0;j<n;j++){M[i].push(0);F[i].push(0)}}
function set(r,c,v){if(r<0||c<0||r>=n||c>=n)return;M[r][c]=v?1:0;F[r][c]=1}
function finder(r,c){for(var a=-1;a<=7;a++)for(var b=-1;b<=7;b++){var on=a>=0&&a<=6&&b>=0&&b<=6&&(a===0||a===6||b===0||b===6||(a>=2&&a<=4&&b>=2&&b<=4));set(r+a,c+b,on)}}
finder(0,0);finder(0,n-7);finder(n-7,0);
var al=AL[ver];for(i=0;i<al.length;i++)for(j=0;j<al.length;j++){var r=al[i],c=al[j];if(F[r][c])continue;for(var a=-2;a<=2;a++)for(var b=-2;b<=2;b++)set(r+a,c+b,Math.max(Math.abs(a),Math.abs(b))!==1)}
for(i=8;i<n-8;i++){if(!F[6][i])set(6,i,i%2===0);if(!F[i][6])set(i,6,i%2===0)}
set(n-8,8,1);
for(i=0;i<9;i++){if(!F[8][i])F[8][i]=2;if(!F[i][8])F[i][8]=2}
for(i=0;i<8;i++){if(!F[8][n-1-i])F[8][n-1-i]=2;if(!F[n-1-i][8])F[n-1-i][8]=2}
if(ver>=7){var vb=ver<<12;for(i=17;i>=12;i--)if((vb>>i)&1)vb^=0x1F25<<(i-12);vb|=ver<<12;for(i=0;i<18;i++){var bit=(vb>>i)&1;set(Math.floor(i/3),n-11+i%3,bit);set(n-11+i%3,Math.floor(i/3),bit)}}
var ob=[];for(i=0;i<out.length;i++)for(j=7;j>=0;j--)ob.push((out[i]>>j)&1);
var idx=0,up=true;for(var col=n-1;col>0;col-=2){if(col===6)col--;for(var t=0;t<n;t++){var row=up?n-1-t:t;for(k=0;k<2;k++){var cc=col-k;if(F[row][cc])continue;var bitv=idx<ob.length?ob[idx]:0;idx++;if((row+cc)%2===0)bitv^=1;M[row][cc]=bitv;}}up=!up}
var fb=(0<<3)|0,rem=fb;for(i=0;i<10;i++)rem=(rem<<1)^((rem>>9)*0x537);fb=((fb<<10)|rem)^0x5412;
for(i=0;i<15;i++){var b2=(fb>>i)&1;
 if(i<6)M[i][8]=b2;else if(i<8)M[i+1][8]=b2;else M[n-15+i][8]=b2;
 if(i<8)M[8][n-1-i]=b2;else if(i<9)M[8][15-i]=b2;else M[8][14-i]=b2;}
return M}
function qrSvg(text){var M=bbsQR(text),n=M.length,q=4,d='',r,c;for(r=0;r<n;r++)for(c=0;c<n;c++)if(M[r][c])d+='M'+(c+q)+' '+(r+q)+'h1v1h-1z';var w=n+2*q;return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+w+'" shape-rendering="crispEdges" role="img" aria-label="QR code for this demo"><rect width="'+w+'" height="'+w+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}

// ---- drawing (shared with the browser) ----
function demoToPar(n) { return n === 0 ? 'E' : n > 0 ? '+' + n : String(n); }
function demoEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function demoBoard(S, mode, big, W) {
  W = W || {};
  var key = mode === 'net' ? 'net' : 'gross', kw = key === 'net' ? (W.net || 'Net') : (W.gross || 'Gross');
  return S.flights.map(function (fl, fi) {
    var rows = fl.teams.slice().sort(function (a, b) { return (a.thru ? 0 : 1) - (b.thru ? 0 : 1) || a[key] - b[key] || b.thru - a.thru || (a.name < b.name ? -1 : 1); });
    var pos = 0, last = null;
    return '<section class="fl" data-f="' + fi + '"><h3>' + demoEsc(W.flight ? W.flight + ' ' + 'ABC'.charAt(fi) : fl.name) + ' <span>' + kw + '</span></h3><table><thead><tr><th scope="col">#</th><th scope="col">' + (W.team || 'Team') + '</th><th scope="col" class="n">' + (W.thru || 'Thru') + '</th><th scope="col" class="n">' + kw + '</th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        if (!r.thru) return '<tr><td></td><td>' + demoEsc(r.name) + '</td><td class="n">–</td><td class="n">–</td></tr>';
        if (last === null || r[key] !== last) pos = i + 1; last = r[key];
        var tie = rows.filter(function (o) { return o.thru && o[key] === r[key]; }).length > 1;
        return '<tr><td>' + (tie ? 'T' : '') + pos + '</td><td>' + demoEsc(r.name) + '</td><td class="n">' + (r.thru === 18 ? 'F' : r.thru) + '</td><td class="n sc' + (r[key] < 0 ? ' u' : r[key] > 0 ? ' o' : '') + '">' + demoToPar(r[key]) + '</td></tr>';
      }).join('') + '</tbody></table></section>';
  }).join('');
}
function demoStatus(S, W) {
  W = W || {};
  if (S.final) return (W.final || 'Final results · a new round starts in {n} min').replace('{n}', Math.max(1, Math.ceil(S.nextMs / 60000)));
  var on = 0, all = 0; S.flights.forEach(function (f) { f.teams.forEach(function (t) { all++; if (t.thru) on++; }); });
  return (W.play || '● In play · {on} of {all} teams have posted scores · updates every 10 seconds').replace('{on}', on).replace('{all}', all);
}

// ---- B125 piece 3 (Dec 1 list): Spanish (?lang=es) and French (?lang=fr). Made-up team, player and sponsor names stay as they are. ----
export const DEMO_LANGS = ['en', 'es', 'fr'];
const LANG_NAMES = [['en', 'English'], ['es', 'Español'], ['fr', 'Français']];
// words the board, status and Try scoring draw (also sent to the browser)
export const DEMO_WORDS = {
  es: { flight: 'Grupo', gross: 'Gross', net: 'Neto', team: 'Equipo', thru: 'Hoyos', final: 'Resultados finales · una nueva ronda empieza en {n} min', play: '● En juego · {on} de {all} equipos anotados · se actualiza cada 10 s',
    hole: 'Hoyo', par: 'Par', thruN: 'tras', none: 'Sin hoyos aún', less: 'Uno menos para', more: 'Uno más para', score: 'resultado', copied: '✓ Copiado' },
  fr: { flight: 'Série', gross: 'Brut', net: 'Net', team: 'Équipe', thru: 'Trous', final: 'Résultats finaux · une nouvelle partie commence dans {n} min', play: '● En jeu · {on} équipes sur {all} ont des scores · mise à jour toutes les 10 secondes',
    hole: 'Trou', par: 'Par', thruN: 'après', none: 'Aucun trou pour l’instant', less: 'Un de moins pour', more: 'Un de plus pour', score: 'score', copied: '✓ Copié' },
};
// the page's own lines
export const DEMO_TR = {
  es: {
    'Language': 'Idioma',
    'Made-up event · every name here is invented': 'Evento ficticio · todos los nombres son inventados',
    "Today's sponsor:": 'Patrocinador de hoy:',
    'Sample sponsor slot (made-up sponsor)': 'Espacio de patrocinador de muestra (patrocinador ficticio)',
    '‹ Back to the demo': '‹ Volver a la demostración',
    'Clubhouse TV demo | Birdie Board Solutions': 'Demostración de la TV del club | Birdie Board Solutions',
    'Full-screen clubhouse TV leaderboard from the Birdie Board Solutions demo event (made-up teams).': 'Tabla de posiciones a pantalla completa para la TV del club, del evento de demostración de Birdie Board Solutions (equipos ficticios).',
    'Live demo:': 'En vivo:',
    'Demo · made-up teams, always in play': 'Demostración · equipos ficticios, siempre en juego',
    'What golfers, organizers and the clubhouse see during an event. A new round every 30 minutes.': 'Lo que ven los golfistas, los organizadores y el club durante un evento. Una nueva ronda cada 30 minutos.',
    '↻ Show the latest scores': '↻ Ver los últimos resultados',
    'Leaderboard': 'Tabla de posiciones',
    'Clubhouse TV view': 'Vista para la TV del club',
    'Clubhouse ': 'Club · ',
    '⛳ Try scoring': '⛳ Pruebe a anotar',
    'Try scoring': 'Pruebe a anotar',
    'A sample card for four made-up players. Tap − and + to score each hole. Nothing you type is saved: it is gone when you leave this page.': 'Una tarjeta de muestra para cuatro jugadores ficticios. Toque − y + para anotar cada hoyo. Nada de lo que escriba se guarda: se borra al salir de esta página.',
    'Previous hole': 'Hoyo anterior',
    'Next hole': 'Hoyo siguiente',
    'Flight': 'Grupo',
    '📲 Three ways to follow': '📲 Cómo seguirlo',
    'QR code · link · clubhouse TV': 'QR · enlace · TV del club',
    '1. Scan': '1. Escanee',
    'the QR code on cart signs and the sign-up table: no app to install.': 'el código QR de los carteles de los carritos y de la mesa de inscripción: no hay que instalar ninguna app.',
    '2. Share': '2. Comparta',
    'the link:': 'el enlace:',
    'Link to this demo': 'Enlace a esta demostración',
    '📋 Copy link': '📋 Copiar enlace',
    '3. Clubhouse TV:': '3. TV del club:',
    'full screen, gross and net in turn, a sponsor slot.': 'pantalla completa, gross y neto por turnos, un espacio para patrocinadores.',
    '📺 Open the TV view': '📺 Abrir la vista de TV',
    'Planning an event?': '¿Planea un evento?',
    'Tell us about your scramble, outing or league.': 'Cuéntenos de su scramble, salida o liga.',
    '✉️ Contact us': '✉️ Contacto',
    'How it works': 'Cómo funciona',
    'Every team, player and sponsor name here is made up.': 'Todos los nombres de equipos, jugadores y patrocinadores son inventados.',
    'Live golf event demo: leaderboard, scoring and clubhouse TV | Birdie Board Solutions': 'Demostración de un evento de golf en vivo: tabla de posiciones, anotación y TV del club | Birdie Board Solutions',
    'See a golf scramble run on Birdie Board Solutions: a live leaderboard by flight (gross and net), clubhouse TV view, QR code to follow, and a score card to try. Made-up teams.': 'Vea un scramble de golf en Birdie Board Solutions: tabla de posiciones en vivo por grupo (gross y neto), vista para la TV del club, código QR para seguirlo y una tarjeta para probar. Equipos ficticios.',
  },
  fr: {
    'Language': 'Langue',
    'Made-up event · every name here is invented': 'Événement fictif · tous les noms sont inventés',
    "Today's sponsor:": 'Sponsor du jour :',
    'Sample sponsor slot (made-up sponsor)': 'Emplacement sponsor d’exemple (sponsor fictif)',
    '‹ Back to the demo': '‹ Retour à la démonstration',
    'Clubhouse TV demo | Birdie Board Solutions': 'Démonstration de la TV du club-house | Birdie Board Solutions',
    'Full-screen clubhouse TV leaderboard from the Birdie Board Solutions demo event (made-up teams).': 'Classement plein écran pour la TV du club-house, tiré de l’événement de démonstration de Birdie Board Solutions (équipes fictives).',
    'Live demo:': 'Démonstration en direct :',
    'Demo · made-up teams, always in play': 'Démonstration · équipes fictives, toujours en jeu',
    'What golfers, organizers and the clubhouse see during an event. A new round every 30 minutes.': 'Ce que voient les golfeurs, les organisateurs et le club-house pendant un événement. Une nouvelle partie toutes les 30 minutes.',
    '↻ Show the latest scores': '↻ Voir les derniers scores',
    'Leaderboard': 'Classement',
    'Clubhouse TV view': 'Vue TV du club-house',
    'Clubhouse ': 'Club-house · ',
    '⛳ Try scoring': '⛳ Essayez la saisie',
    'Try scoring': 'Essayez la saisie',
    'A sample card for four made-up players. Tap − and + to score each hole. Nothing you type is saved: it is gone when you leave this page.': 'Une carte d’exemple pour quatre joueurs fictifs. Touchez − et + pour noter chaque trou. Rien n’est enregistré : tout disparaît quand vous quittez cette page.',
    'Previous hole': 'Trou précédent',
    'Next hole': 'Trou suivant',
    'Flight': 'Série',
    '📲 Three ways to follow': '📲 Trois façons de suivre',
    'QR code · link · clubhouse TV': 'Code QR · lien · TV du club-house',
    '1. Scan': '1. Scannez',
    'the QR code on cart signs and the sign-up table: no app to install.': 'le code QR sur les panneaux des voiturettes et la table d’inscription : aucune application à installer.',
    '2. Share': '2. Partagez',
    'the link:': 'le lien :',
    'Link to this demo': 'Lien vers cette démonstration',
    '📋 Copy link': '📋 Copier le lien',
    '3. Clubhouse TV:': '3. TV du club-house :',
    'full screen, gross and net in turn, a sponsor slot.': 'plein écran, brut et net à tour de rôle, un emplacement sponsor.',
    '📺 Open the TV view': '📺 Ouvrir la vue TV',
    'Planning an event?': 'Vous préparez un événement ?',
    'Tell us about your scramble, outing or league.': 'Parlez-nous de votre scramble, sortie ou ligue.',
    '✉️ Contact us': '✉️ Nous contacter',
    'How it works': 'Comment ça marche',
    'Every team, player and sponsor name here is made up.': 'Tous les noms d’équipes, de joueurs et de sponsors sont inventés.',
    'Live golf event demo: leaderboard, scoring and clubhouse TV | Birdie Board Solutions': 'Démonstration d’un tournoi de golf en direct : classement, saisie des scores et TV du club-house | Birdie Board Solutions',
    'See a golf scramble run on Birdie Board Solutions: a live leaderboard by flight (gross and net), clubhouse TV view, QR code to follow, and a score card to try. Made-up teams.': 'Découvrez un scramble de golf sur Birdie Board Solutions : classement en direct par série (brut et net), vue TV du club-house, code QR pour suivre et une carte de score à essayer. Équipes fictives.',
  },
};
/** Every English line of the page (the test checks each has Spanish and French). */
export function demoStrings() { return Object.keys(DEMO_TR.es); }

const CSS = `:root{--navy:#0B1F33;--gold:#C9A86A;--ivory:#F8F6EF;--ink:#13202c;--mut:#4a5763;--green:#1d6b3a;--red:#9b2c2c}
*{box-sizing:border-box}body{margin:0;background:var(--ivory);color:var(--ink);font:17px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:var(--navy)}header.top{background:var(--navy);color:var(--ivory);padding:14px 16px 16px;border-bottom:3px solid var(--gold)}
.wrap{max-width:1100px;margin:0 auto}.brand{display:inline-flex;align-items:center;min-height:44px;font-size:16px;letter-spacing:.12em;color:var(--gold);font-weight:700;text-decoration:none}
h1{font:700 30px/1.2 Georgia,serif;margin:6px 0 4px}.tag{display:inline-block;background:var(--gold);color:var(--navy);font-weight:800;font-size:16px;border-radius:999px;padding:2px 10px;margin-bottom:6px}
.sub{margin:0;color:#e9e4d6;font-size:16px}main{padding:14px 16px 30px}.status{font-weight:700;color:var(--green);margin:4px 0 10px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:10px 16px;border-radius:12px;border:1.5px solid var(--gold);background:var(--navy);color:var(--ivory);font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
.btn.alt{background:var(--ivory);color:var(--navy);border:2px solid var(--navy)}.row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.seg{display:inline-flex;border:2px solid var(--navy);border-radius:12px;overflow:hidden}.seg button,.seg a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:84px;border:0;background:var(--ivory);color:var(--navy);font:inherit;font-weight:700;cursor:pointer;text-decoration:none}.seg [aria-pressed=true]{background:var(--navy);color:var(--ivory)}
html:not(.js) .needjs{display:none}html.js .nojs{display:none}.nojs{margin:-6px 0 8px}.nojs a{display:inline-flex;align-items:center;min-height:44px}
.board{display:grid;gap:12px;grid-template-columns:1fr}@media(min-width:800px){.board{grid-template-columns:repeat(3,1fr)}#fp{display:none}}@media(max-width:799px){body:not(.tv) .fl{display:none}body:not(.tv):not([data-fp]) .fl[data-f="0"],body[data-fp="0"] .fl[data-f="0"],body[data-fp="1"] .fl[data-f="1"],body[data-fp="2"] .fl[data-f="2"]{display:block}.follow>.ways:last-child{grid-column:1/-1}}#fp{margin:0 0 8px}
.fl{background:#fff;border:1px solid #d9d3c2;border-radius:14px;padding:8px 10px}.fl h3{margin:2px 0 6px;font:700 20px Georgia,serif;color:var(--navy)}.fl h3 span{font:600 16px sans-serif;color:var(--mut)}
table{width:100%;border-collapse:collapse}th{font-size:16px;color:var(--mut);text-align:left;padding:2px 4px;border-bottom:1px solid #e2dccb}td{padding:6px 4px;border-bottom:1px solid #eee9db;vertical-align:top}
td small{display:block;color:var(--mut);font-size:16px}.n{text-align:right;white-space:nowrap}.sc{font-weight:800}.sc.u{color:#0b3d91}.sc.o{color:var(--red)}
.card{background:#fff;border:1px solid #d9d3c2;border-radius:14px;padding:12px 14px;margin:14px 0}.card h2{margin:0 0 6px;font:700 22px Georgia,serif;color:var(--navy)}details.card summary{cursor:pointer;list-style:none;min-height:44px}details.card summary::-webkit-details-marker{display:none}details.card summary h2{display:inline;margin-right:8px}details.card summary::after{content:' ▾';color:var(--gold);font-weight:800}details.card[open] summary{margin-bottom:8px}
.follow{display:grid;gap:10px;grid-template-columns:132px 1fr}.qr svg{width:124px;height:124px;display:block;border:1px solid #ddd}.follow p{margin:0 0 6px}.ways{display:grid;gap:8px}@media(min-width:800px){.follow{grid-template-columns:150px 1fr 1fr}.qr svg{width:140px;height:140px}}
.muted{color:var(--mut);font-size:16px}input.link{width:100%;min-height:44px;font:inherit;font-size:16px;padding:8px;border:1px solid #c9c2ae;border-radius:10px}
#ts{display:none}#ts.on{display:block}.hole{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.hole b{font-size:22px}
.pl{display:grid;grid-template-columns:1fr auto auto auto;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #eee9db}.pl .nm{font-weight:700}.pl .tot{font-size:16px;color:var(--mut);display:block;font-weight:400}
.big{min-width:56px;min-height:56px;font-size:28px;border-radius:14px;border:2px solid var(--navy);background:var(--ivory);color:var(--navy);font-weight:800;cursor:pointer}.big.plus{background:var(--navy);color:var(--ivory);border-color:var(--gold)}
.sv{min-width:52px;height:52px;display:inline-flex;align-items:center;justify-content:center;font-size:24px;font-weight:800}
.sv.b{border:2px solid #2e8b57;border-radius:50%;background:#d9f2df}.sv.e{border:3px double #b5a300;border-radius:50%;background:#f4ff6b}.sv.bo{border:2px solid #b55;background:#f6dede}.sv.db{border:3px double #8b2323;background:#eec}
footer{padding:16px;color:var(--mut);font-size:16px;text-align:center}@media(max-width:599px){header.top{padding:10px 16px 12px}h1{font-size:24px}.sub{display:none}.tag{font-size:16px}.row{gap:6px}.seg button,.seg a{min-width:62px}.row .btn{padding:10px 12px}.btn .lg{display:none}footer{padding:10px 16px}}
body.tv{background:#06121f;color:#fff}body.tv header.top{display:flex;align-items:center;justify-content:space-between;gap:16px}body.tv h1{font-size:40px}
body.tv .fl{background:#0d2740;border-color:#21476b}body.tv .fl h3{color:var(--gold);font-size:30px}body.tv .fl h3 span{color:#cfd8e3;font-size:20px}body.tv th{color:#cfd8e3;font-size:20px;border-color:#21476b}
body.tv td{font-size:26px;border-color:#17344f;padding:8px 6px}body.tv .sc.u{color:#8fd3ff}body.tv .sc.o{color:#ff9d9d}body.tv .status{color:#7ee2a8;font-size:22px}
.hd1{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.lang{display:flex;gap:6px}.lang a,.lang .on{display:inline-flex;align-items:center;min-height:44px;padding:0 12px;border-radius:10px;font-weight:700;color:var(--ivory);text-decoration:none;border:1.5px solid var(--gold)}.lang .on{background:var(--gold);color:var(--navy)}.lang .lc{display:none}@media(max-width:519px){.lang .ln{display:none}.lang .lc{display:inline}.lang a,.lang .on{min-width:44px;justify-content:center;padding:0 8px}}body.tv .lang{display:none}
.spons{border:2px dashed var(--gold);border-radius:14px;padding:10px 14px;text-align:center;color:var(--gold);font-weight:800;font-size:22px}.spons small{display:block;font-size:16px;color:#cfd8e3;font-weight:400}`;

function page(o) {
  return '<!doctype html><html lang="' + (o.lang || 'en') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + o.title + '</title><meta name="description" content="' + demoEsc(o.desc) + '"><meta name="robots" content="' + o.robots + '">' +
    '<link rel="canonical" href="' + o.canon + '">' + (o.alt ? '<link rel="alternate" hreflang="en" href="' + o.alt + '"><link rel="alternate" hreflang="es" href="' + o.alt + '?lang=es"><link rel="alternate" hreflang="fr" href="' + o.alt + '?lang=fr"><link rel="alternate" hreflang="x-default" href="' + o.alt + '">' : '') + '<meta property="og:title" content="' + demoEsc(o.title) + '"><meta property="og:description" content="' + demoEsc(o.desc) + '">' +
    (o.ext ? '<link rel="stylesheet" href="/_functions/demoCss' + (o.keep ? '?' + o.keep : '') + '">' : '<style>' + CSS + '</style>') + '</head><body' + (o.tv ? ' class="tv"' : '') + (o.fp ? ' data-fp="' + o.fp + '"' : '') + '>' + o.body +
    (o.ext ? '<script src="/_functions/demoJs' + ((o.tv || o.keep || (o.lang && o.lang !== 'en')) ? '?' + [o.tv ? 'view=tv' : '', o.lang && o.lang !== 'en' ? 'lang=' + o.lang : '', o.keep || ''].filter(Boolean).join('&amp;') : '') + '" defer></script>' : '<script>' + o.js + '</script>') + '</body></html>';
}

export function demoHtml(opts) {
  opts = opts || {};
  const origin = opts.origin || 'https://www.birdieboardsolutions.com';
  const L = opts.lang === 'es' || opts.lang === 'fr' ? opts.lang : 'en';
  const TR = DEMO_TR[L] || {}, W = DEMO_WORDS[L] || {};
  const T = (x) => TR[x] || x, E = (x) => demoEsc(T(x));
  const lq = L !== 'en' ? 'lang=' + L : '';
  const base = origin + DEMO_PATH;
  const url = base + (lq ? '?' + lq : ''), tvUrl = base + '?view=tv' + (lq ? '&amp;' + lq : '');
  const wj = 'var DW=' + JSON.stringify(W).replace(/</g, '\\u003c') + ';';
  const bar = (view) => '<nav class="lang" aria-label="' + E('Language') + '">' + LANG_NAMES.map(([c, n]) => { const t = '<span class="ln">' + n + '</span><span class="lc" aria-hidden="true">' + c.toUpperCase() + '</span>';
    const qq = [view ? 'view=' + view : '', c !== 'en' ? 'lang=' + c : '', opts.keep || ''].filter(Boolean).join('&amp;');
    return c === L ? '<span class="on" lang="' + c + '" aria-label="' + n + '">' + t + '</span>' : '<a lang="' + c + '" hreflang="' + c + '" aria-label="' + n + '" href="' + DEMO_PATH + (qq ? '?' + qq : '') + '">' + t + '</a>'; }).join('') + '</nav>';
  const S = demoSim(opts.now || Date.now());
  const tv = opts.view === 'tv';
  // Without the page script (Wix sends http-function pages with a Content-Security-Policy that can block it), the
  // Gross / Net and Flight buttons are plain links the server answers (?mode=net&fp=1); with it they switch in place.
  const mode = opts.mode === 'net' ? 'net' : 'gross', fp = /^[012]$/.test(String(opts.fp)) ? String(opts.fp) : '';
  const q = (m, f) => { const a = []; if (m === 'net') a.push('mode=net'); if (f) a.push('fp=' + f); if (lq) a.push(lq); return base + (a.length ? '?' + a.join('&') : ''); };
  const shared = [demoSim, demoToPar, demoEsc, demoBoard, demoStatus].map(f => f.toString()).join('\n');
  if (tv) {
    const body = '<header class="top"><div><div class="brand">BIRDIE BOARD SOLUTIONS · CLUBHOUSE TV</div><h1>Demo Charity Scramble</h1><p class="sub">' + E('Made-up event · every name here is invented') + '</p></div>' +
      '<div class="spons" id="spons">' + E("Today's sponsor:") + ' Bluebonnet Bakery<small>' + E('Sample sponsor slot (made-up sponsor)') + '</small></div></header>' +
      '<main class="wrap"><p class="status" id="st">' + demoStatus(S, W) + '</p><div class="board" id="bd">' + demoBoard(S, 'gross', 1, W) + '</div>' +
      '<p class="row"><a class="btn alt" href="' + url + '">' + E('‹ Back to the demo') + '</a></p></main>';
    const js = '' + shared + '\n' + wj + 'var mode="gross";function tick(){var S=demoSim(Date.now());document.getElementById("st").textContent=demoStatus(S,DW);document.getElementById("bd").innerHTML=demoBoard(S,mode,1,DW)}' +
      'setInterval(tick,10000);setInterval(function(){mode=mode==="gross"?"net":"gross";tick()},20000);';
    if (opts.jsOnly) return js;
    return page({ ext: opts.ext, keep: opts.keep, lang: L, js, title: E('Clubhouse TV demo | Birdie Board Solutions'), desc: T('Full-screen clubhouse TV leaderboard from the Birdie Board Solutions demo event (made-up teams).'), robots: 'noindex,follow', canon: url, tv: 1, body });
  }
  const body = '<header class="top"><div class="wrap"><div class="hd1"><a class="brand" href="' + origin + '/">BIRDIE BOARD SOLUTIONS</a>' + bar('') + '</div><h1>' + E('Live demo:') + ' Demo Charity Scramble</h1>' +
    '<span class="tag">' + E('Demo · made-up teams, always in play') + '</span><p class="sub">' + E('What golfers, organizers and the clubhouse see during an event. A new round every 30 minutes.') + '</p></div></header>' +
    '<main class="wrap"><p class="status" id="st" aria-live="polite">' + demoStatus(S, W) + '</p><p class="nojs"><a href="' + q(mode, fp) + '">' + E('↻ Show the latest scores') + '</a></p>' +
    '<div class="row"><div class="seg" role="group" aria-label="' + E('Leaderboard') + '"><a role="button" href="' + q('gross', fp) + '" id="mG" aria-pressed="' + (mode === 'gross') + '">' + (W.gross || 'Gross') + '</a><a role="button" href="' + q('net', fp) + '" id="mN" aria-pressed="' + (mode === 'net') + '">' + (W.net || 'Net') + '</a></div>' +
    '<a class="btn" href="' + tvUrl + '" aria-label="' + E('Clubhouse TV view') + '">📺 <span class="lg">' + E('Clubhouse ') + '</span>TV</a><button type="button" class="btn alt needjs" id="tsBtn" aria-expanded="false" aria-controls="ts">' + E('⛳ Try scoring') + '</button></div>' +
    '<section class="card" id="ts" aria-label="' + E('Try scoring') + '"><h2>' + E('Try scoring') + '</h2><p class="muted">' + E('A sample card for four made-up players. Tap − and + to score each hole. Nothing you type is saved: it is gone when you leave this page.') + '</p>' +
    '<div class="hole"><button type="button" class="btn alt" id="hp" aria-label="' + E('Previous hole') + '">‹</button><b id="hn">' + (W.hole || 'Hole') + ' 1 · ' + (W.par || 'Par') + ' 4</b><button type="button" class="btn alt" id="hx" aria-label="' + E('Next hole') + '">›</button></div><div id="pls"></div></section>' +
    '<div class="seg" id="fp" role="group" aria-label="' + E('Flight') + '">' + ['A', 'B', 'C'].map(x => (W.flight || 'Flight') + ' ' + x).map((n, i) => '<a role="button" href="' + q(mode, String(i)) + '" data-fp="' + i + '" aria-pressed="' + ((fp || '0') === String(i)) + '">' + n + '</a>').join('') + '</div>' +
    '<div class="board" id="bd">' + demoBoard(S, mode, 0, W) + '</div>' +
    '<details class="card" id="fw"><summary><h2>' + E('📲 Three ways to follow') + '</h2><span class="muted">' + E('QR code · link · clubhouse TV') + '</span></summary><div class="follow"><div class="qr">' + qrSvg(url) + '</div>' +
    '<div class="ways"><p class="muted"><b>' + E('1. Scan') + '</b> ' + E('the QR code on cart signs and the sign-up table: no app to install.') + '</p>' +
    '<p class="muted"><b>' + E('2. Share') + '</b> ' + E('the link:') + '</p><input class="link" id="lk" readonly value="' + url + '" aria-label="' + E('Link to this demo') + '"><button type="button" class="btn alt needjs" id="cp">' + E('📋 Copy link') + '</button></div>' +
    '<div class="ways"><p class="muted"><b>' + E('3. Clubhouse TV:') + '</b> ' + E('full screen, gross and net in turn, a sponsor slot.') + '</p><a class="btn" href="' + tvUrl + '">' + E('📺 Open the TV view') + '</a></div></div></details>' +
    '<section class="card"><h2>' + E('Planning an event?') + '</h2><p class="muted">' + E('Tell us about your scramble, outing or league.') + '</p><a class="btn" href="' + origin + '/contact">' + E('✉️ Contact us') + '</a> <a class="btn alt" href="' + origin + '/how-it-works">' + E('How it works') + '</a></section></main>' +
    '<footer>Birdie Board Solutions · Houston, Texas<br>' + E('Every team, player and sponsor name here is made up.') + '</footer>';
  const js = 'document.documentElement.classList.add("js");' + shared + '\n' + wj + 'var mode=document.getElementById("mN").getAttribute("aria-pressed")==="true"?"net":"gross";function tick(){var S=demoSim(Date.now());document.getElementById("st").textContent=demoStatus(S,DW);document.getElementById("bd").innerHTML=demoBoard(S,mode,0,DW)}' +
    'function setMode(m){mode=m;document.getElementById("mG").setAttribute("aria-pressed",m==="gross");document.getElementById("mN").setAttribute("aria-pressed",m==="net");tick()}' +
    'if(innerWidth>=800)document.getElementById("fw").open=true;' +
    'document.getElementById("fp").onclick=function(e){var b=e.target.closest("[data-fp]");if(!b)return;e.preventDefault();var f=b.getAttribute("data-fp");document.body.setAttribute("data-fp",f);[].forEach.call(this.children,function(x){x.setAttribute("aria-pressed",x===b)})};' +
    'document.getElementById("mG").onclick=function(e){e.preventDefault();setMode("gross")};document.getElementById("mN").onclick=function(e){e.preventDefault();setMode("net")};setInterval(tick,10000);' +
    'document.getElementById("cp").onclick=function(){var i=document.getElementById("lk");i.select();try{navigator.clipboard.writeText(i.value)}catch(e){try{document.execCommand("copy")}catch(e2){}}this.textContent=DW.copied||"✓ Copied"};' +
    'var PAR=demoSim(0).par,P=["Avery Lane","Brook Tate","Casey Moss","Drew Pike"],SC=P.map(function(){return []}),H=0;' +
    'function cls(d){return d<=-2?"e":d===-1?"b":d===1?"bo":d>=2?"db":""}' +
    'function drawTs(){document.getElementById("hn").textContent=(DW.hole||"Hole")+" "+(H+1)+" · "+(DW.par||"Par")+" "+PAR[H];document.getElementById("pls").innerHTML=P.map(function(n,i){var s=SC[i][H],tot=0,thru=0,par=0;SC[i].forEach(function(v,h){if(v){tot+=v;par+=PAR[h];thru++}});' +
    'return "<div class=\\"pl\\"><span class=\\"nm\\">"+n+"<span class=\\"tot\\">"+(thru?demoToPar(tot-par)+" "+(DW.thruN||"thru")+" "+thru:(DW.none||"No holes yet"))+"</span></span><button type=\\"button\\" class=\\"big\\" data-i=\\""+i+"\\" data-d=\\"-1\\" aria-label=\\""+(DW.less||"One less for")+" "+n+"\\">−</button><span class=\\"sv "+(s?cls(s-PAR[H]):"")+"\\" aria-label=\\""+n+" "+(DW.score||"score")+"\\">"+(s||"–")+"</span><button type=\\"button\\" class=\\"big plus\\" data-i=\\""+i+"\\" data-d=\\"1\\" aria-label=\\""+(DW.more||"One more for")+" "+n+"\\">+</button></div>"}).join("")}' +
    'document.getElementById("pls").onclick=function(e){var b=e.target.closest("button[data-i]");if(!b)return;var i=+b.getAttribute("data-i"),d=+b.getAttribute("data-d"),s=SC[i][H]||PAR[H]-(d>0?1:-1);SC[i][H]=Math.max(1,Math.min(12,s+d));drawTs()};' +
    'document.getElementById("hp").onclick=function(){H=(H+17)%18;drawTs()};document.getElementById("hx").onclick=function(){H=(H+1)%18;drawTs()};' +
    'document.getElementById("tsBtn").onclick=function(){var t=document.getElementById("ts"),on=!t.classList.contains("on");t.classList.toggle("on",on);this.setAttribute("aria-expanded",on);if(on){drawTs();t.scrollIntoView({block:"start",behavior:"smooth"})}};';
  if (opts.jsOnly) return js;
  return page({ ext: opts.ext, keep: opts.keep, lang: L, js, fp, title: E('Live golf event demo: leaderboard, scoring and clubhouse TV | Birdie Board Solutions'), desc: T('See a golf scramble run on Birdie Board Solutions: a live leaderboard by flight (gross and net), clubhouse TV view, QR code to follow, and a score card to try. Made-up teams.'), robots: 'index,follow', canon: url, alt: base, body });
}

// The page's style and script as their own files (/_functions/demoCss, /_functions/demoJs): Wix serves http-function
// pages with a Content-Security-Policy (default-src 'self'; script-src 'nonce-…') that blocks inline <style> and <script>.
export function demoCss() { return CSS; }
export function demoJs(view, lang) { return demoHtml({ view, lang, jsOnly: 1 }); }
