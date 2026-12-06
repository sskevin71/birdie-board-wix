// The live "BBS Tell Kevin button" snippet (Wix Settings -> Custom Code), copied from the live /members page by the site check on Dec 6 2026 (script#bbs-tk). Used by contact-us.mjs only.

(function(){
 if(window.__bbsTk)return;window.__bbsTk=1;
 var AV="https://static.wixstatic.com/media/9c35bb_0c7d5f6440744af2970179d866a1ff20~mv2.jpg/v1/crop/x_0,y_110,w_482,h_482/fill/w_144,h_144,q_85/kevin-tell-avatar.jpg";
 var tok='',btn,pan,ta,nm,em,st,micB,rec=null,listening=false;
 function skip(){return /\/board\/?$/i.test(location.pathname)}
 function base(){var h=location.hostname,p=location.pathname.split('/');if(/\.(wixsite|wixstudio)\.com$/i.test(h)&&p[1])return '/'+p[1];return ''}
 function readTok(){if(tok)return tok;try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('bbsTellTok')>=0){var v=localStorage.getItem(k)||'';try{var j=JSON.parse(v);if(typeof j==='string')v=j;else if(j&&typeof j.value==='string')v=j.value;}catch(e){}if(v&&v.indexOf('.')>0)return v;}}}catch(e){}return ''}
 window.addEventListener('message',function(e){var d=e.data;if(d&&typeof d==='object'&&Object.prototype.hasOwnProperty.call(d,'bbsTellTok')){tok=d.bbsTellTok||'';who();}});
 function pageName(){var t=(document.title||'').split('|')[0].trim();return (t||'Site')+' ('+location.pathname+')'}
 function who(){if(!pan)return;pan.querySelector('.who').style.display=readTok()?'none':'block'}
 function open(){pan.style.display='block';who();st.textContent='';setTimeout(function(){try{ta.focus()}catch(e){}},50)}
 function close(){pan.style.display='none';stopMic()}
 function stopMic(){listening=false;if(micB){micB.classList.remove('on');micB.textContent='🎙 Talk'}try{rec&&rec.stop()}catch(e){}}
 function startMic(){var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){st.textContent='Voice isn’t available in this browser. Use your keyboard’s mic key instead.';return}
  rec=new SR();rec.continuous=true;rec.interimResults=false;rec.lang='en-US';
  rec.onresult=function(ev){for(var i=ev.resultIndex;i<ev.results.length;i++){if(ev.results[i].isFinal){var s=ev.results[i][0].transcript.trim();if(s){ta.value=(ta.value?ta.value.replace(/\s+$/,'')+' ':'')+s}}}};
  rec.onend=function(){if(listening){try{rec.start()}catch(e){stopMic()}}};
  rec.onerror=function(){stopMic()};
  try{rec.start();listening=true;micB.classList.add('on');micB.textContent='■ Stop';st.textContent='Listening… talk naturally.'}catch(e){st.textContent='Couldn’t start the mic.'}}
 function send(){var text=(ta.value||'').trim();if(!text){st.textContent='Type or say something first.';return}
  stopMic();var b=pan.querySelector('.send');b.disabled=true;st.textContent='Sending…';
  fetch(base()+'/_functions/tellKevin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text,url:location.href,page:pageName(),token:readTok(),name:nm.value,email:em.value})})
  .then(function(r){return r.json().catch(function(){return {ok:r.ok}})})
  .then(function(j){b.disabled=false;if(j&&j.ok){ta.value='';st.textContent='Sent — thanks! Kevin will see it.';setTimeout(close,1800)}else{st.textContent=(j&&j.error)||'That didn’t send. Try again in a minute.'}})
  .catch(function(){b.disabled=false;st.textContent='That didn’t send. Check your connection and try again.'})}
 function build(){
  if(!document.body)return;
  if(!btn){
   btn=document.createElement('button');btn.id='bbsTk';btn.type='button';btn.setAttribute('aria-label','Tell Kevin: send a note, problem or idea');
   btn.innerHTML='<img src="'+AV+'" alt=""> Tell Kevin';
   btn.addEventListener('click',function(){pan.style.display==='block'?close():open()});
   pan=document.createElement('div');pan.id='bbsTkP';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','Tell Kevin');
   pan.innerHTML='<button type="button" class="x" aria-label="Close">×</button><h3><img src="'+AV+'" alt="">Tell Kevin</h3><p class="m">Something broken, confusing, or a good idea? Type it or tap Talk. It goes straight to Kevin’s phone with a link to this page.</p><textarea placeholder="What’s going on?"></textarea><div class="who"><input class="nm" placeholder="Your name" autocomplete="name"><input class="em" placeholder="Email or phone (optional)" autocomplete="email"></div><div class="r"><button type="button" class="mic">🎙 Talk</button><button type="button" class="send">Send to Kevin</button></div><div class="st" aria-live="polite"></div>';
   ta=pan.querySelector('textarea');nm=pan.querySelector('.nm');em=pan.querySelector('.em');st=pan.querySelector('.st');micB=pan.querySelector('.mic');
   pan.querySelector('.x').addEventListener('click',close);
   micB.addEventListener('click',function(){listening?stopMic():startMic()});
   pan.querySelector('.send').addEventListener('click',send);
   document.body.appendChild(pan);document.body.appendChild(btn);
  }
  var hide=skip();btn.style.display=hide?'none':'flex';if(hide)close();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
 setInterval(build,1000);
})();

