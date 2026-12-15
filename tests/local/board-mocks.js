var N=function(n,f){var a=[];for(var i=0;i<n;i++)a.push(f(i));return a};
var NAMES=['Adams','Baker','Clark','Davis','Evans','Foster','Green','Hill','Irwin','Jones','King','Lewis','Moore','Nash','Owens','Price','Quinn','Reed','Scott','Turner','Upton','Vance','Wells','Young','Zane','Allen','Brooks','Cole','Dunn','Ellis','Ford','Gray','Hart','Ives','James','Kent','Long','Mills','Neal','Page'];
var EV=N(12,function(i){return {_id:'ev'+i,title:'Sample Event '+(i+1),startDate:new Date(2027,i,10).toISOString(),status:i<2?'open':'draft',format:'Stroke play',courseId:'c1'}});
var MOCK={
 boardInit:{events:EV,org:{title:'Sample MGA',handicapLock:'tuesday',handicapLockTime:'12:00'},pointsTables:[],courses:[{_id:'c1',title:'Sample Course'}],me:{name:'Sample Admin',title:'President',areas:['all']}},
 boardSignupStats:{loaded:true,families:[{family:'Sample Classic',years:3,bbs:0}],seasons:[{season:2026,players:900,events:12}],recent:[]},
 boardSaveTee:{},boardUnread:0,boardChatUnread:0,ownerStatus:{owner:false},
 boardQuickActions:{pro:{},event:EV[0],entered:40,waitlist:2,scored:0,delivery:{email:true},sent:N(12,function(i){return {subject:'Sample message '+i,sentAt:new Date().toISOString(),audience:'entered',status:'sent',sentCount:40}}),audiences:{all:{people:90},notSignedUp:{people:50},played:{people:38}},minutesPending:0},
 boardSyncOverview:{ghinConnected:true,requiredToday:false,locks:N(12,function(i){return {title:EV[i].title,startDate:EV[i].startDate,lockDate:EV[i].startDate,locked:false}}),runs:N(20,function(i){return {startedAt:new Date().toISOString(),kind:'daily',pulled:90,planned:90,indexChanges:i,newScores:i,entriesUpdated:i,errors:[]}}),playerErrors:[]},
 boardCourseTees:N(14,function(i){return {_id:'t'+i,courseId:'c1',courseName:'Sample Course',title:'Tee '+i,rating:70.1,slope:125,par:72}}),
};

/* ---- Sample data for every other /board tab and the screens opened from them (all made up) ---- */
(function(){
var DAY=864e5,NOW=Date.now();
var iso=function(d){return new Date(NOW+d*DAY).toISOString()};
var ymd=function(d){return iso(d).slice(0,10)};
var PN=function(i){return NAMES[i%NAMES.length]+', '+'ABCDEFGHJKLMNPRSTW'.charAt(i%18)+'.'};
var MAIL=function(i){return NAMES[i%NAMES.length].toLowerCase()+'@example.invalid'};
var TEES=[['White','#ffffff'],['Gold','#d4af37'],['Blue','#1f4e9c'],['Red','#b3261e']];
var PAR=[4,4,3,5,4,4,3,5,4,4,3,5,4,4,5,3,4,4];
var SI=[7,3,15,1,9,11,17,5,13,8,16,2,10,6,4,18,12,14];
var YDS=function(k){return PAR.map(function(p,h){return p*100-30+((h*37)%60)-k*18})};
var HS=function(i){return PAR.map(function(p,h){return p+((i*7+h*3+(i*h)%5)%4)-1})};
var sum=function(a){return a.reduce(function(x,y){return x+Number(y||0)},0)};
/* events: details so the Field, Skins and Horse race tabs have something to draw; three past events for the Past cards */
EV.forEach(function(e,i){e.courseName='Sample Course';e.fieldLimit=48;e.startTime='9:00 AM';e.startType='shotgun';e.teamSize=1;e.countsForPOY=true;e.onlineSignup=true;e.season=2027;
  e.details={skins:'both',skinsBuyIn:10,skinsEntry:'optin',skinsAllowance:100,skinsCarryover:false,horseRace:true,teeSelection:'player',flighted:true,grossPrizes:true,netPrizes:true,moneyPlaces:2,poyPlaces:4,formatNotes:['Sample format note'],localRules:{liftClean:true},customRules:['Sample local rule']}});
[35,70,105].forEach(function(d,i){EV.push({_id:'past'+i,title:'Sample Past Event '+(i+1),startDate:iso(-d),status:'complete',format:'Stroke play',courseId:'c1',courseName:'Sample Course',resultsPublishedAt:iso(-d+1),details:{skins:'gross',skinsBuyIn:10,skinsEntry:'optin',horseRace:false}})});
var evOf=function(id){return EV.filter(function(e){return e._id===id})[0]||EV[0]};
/* the field: 12 players */
var FIELD=N(12,function(i){return {_id:'en'+i,eventId:'ev0',memberId:i===10?null:'m'+i,playerName:i===10?'':PN(i),guestName:i===10?'Guest, Sample':'',isGuest:i===10,
  index:i===9||i===10?null:Math.round((4+i*1.7)*10)/10,teeChoice:TEES[i%3][0],teeLocked:i%4===0,courseHandicapUsed:i===9||i===10?null:5+i*2,tournamentHandicap:i===9?36:i===10?18:4+i*2,
  handicapSource:i===9?'default 36':i===10?'assigned by the board':'GHIN',status:i===11?'waitlist':'entered',feeCharged:i%3===0,skins:i<9,flightNumber:i<4?1:i<8?2:3,teamId:'',partnerPending:false}});
var ROWS=FIELD.map(function(r,i){return {entryId:r._id,id:r._id,memberId:r.memberId,name:r.playerName||r.guestName,flight:r.flightNumber,handicap:r.tournamentHandicap,status:r.status,inSkins:!!r.skins,holes:i<7?HS(i):i===7?HS(i).map(function(x,h){return h<9?x:null}):N(18,function(){return null})}});
var skinsOf=function(players){var holes=N(18,function(h){var sc=players.map(function(p){return p.holes[h]}).filter(function(x){return x!=null});if(!sc.length)return {hole:h+1,played:false};
  var low=Math.min.apply(null,sc),who=players.filter(function(p){return p.holes[h]===low});
  return who.length===1?{hole:h+1,played:true,winner:{name:who[0].name},winnerId:who[0].id,score:low,low:low,tied:1,skins:1}:{hole:h+1,played:true,tied:who.length,low:low,carried:false}});
  var by={};holes.forEach(function(h){if(h.winner){(by[h.winner.name]=by[h.winner.name]||[]).push(h.hole)}});
  var total=holes.filter(function(h){return h.winner}).length,pot=players.length*10,value=total?Math.round(pot/total*100)/100:0;
  return {holes:holes,totalSkins:total,pot:pot,value:value,winners:Object.keys(by).map(function(n){return {name:n,skins:by[n].length,holes:by[n],money:Math.round(by[n].length*value*100)/100}})}};
var INSK=ROWS.filter(function(r){return r.inSkins&&r.holes[0]!=null});
var G=skinsOf(INSK);
var flightsRes=function(){return [1,2,3].map(function(f){var rs=ROWS.filter(function(r){return r.flight===f&&r.status==='entered'});
  return {flight:f,size:rs.length,balance:f===3?{balanced:false,label:'money is $20 short',moneyPaid:60,moneyExpected:80,pointsAwarded:28,pointsExpected:28}:{balanced:true,label:'',moneyPaid:80,moneyExpected:80,pointsAwarded:28,pointsExpected:28},
    rows:rs.map(function(r,k){var g=78+f*3+k*2,n=g-(r.handicap||0);return {entryId:r.entryId,memberId:r.memberId,isGuest:!r.memberId,name:r.name,gross:g,net:n,status:'played',
      placeKind:k===0?'Gross':k===1||k===2?'Net':'',place:k===0?1:k===1?1:k===2?2:null,placeText:k===0?'1st Gross':k===1?'1st Net':k===2?'2nd Net':'',decidedByPlayoff:f===2&&k===1,
      finishPoints:k===0?10:k===1?10:k===2?6:0,points:(k===0?10:k===1?10:k===2?6:0)+2,money:k===0?40:k===1?(f===3?20:40):0}})}})};
var MSG=function(evId){var e=evOf(evId);return [['announce','suggested','members not signed up',-20],['reminder','approved','members not signed up',-10],['handicap','approved','entered',-4],['lastCall','suggested','members not signed up',-3],['custom','sent','all members',-25]].map(function(k,i){
  return {_id:'msg'+i,eventId:e._id,kind:k[0],status:k[1],audience:k[2],sendAt:new Date(new Date(e.startDate).getTime()+k[3]*DAY).toISOString(),subject:'Sample: '+e.title+' — '+k[0],text:'Sample message text for '+e.title+'.\n\nThis is made-up sample wording.',
    sms:k[0]==='handicap'?'Sample text: {firstName}, you play to {playsTo}.':'',perPlayer:k[0]==='handicap',warning:i===3?'Sample warning: the forecast changed since this was written.':'',sentAt:k[1]==='sent'?iso(-2):null,sentCount:k[1]==='sent'?88:0,textCount:k[1]==='sent'?40:0}})};
var PREVIEW={count:11,withEmail:10,withCell:8,samples:N(3,function(i){return {name:PN(i),subject:'Sample: your handicap for Sample Event 1',text:'Sample text.\nTee: White\nCourse handicap: '+(5+i*2)+'\nMGA handicap: '+(4+i*2)+'\nYou play to: '+(4+i*2),sms:'Sample text: you play to '+(4+i*2)+'.'}})};
var SENT={emails:38,texts:20,people:40,problems:[]};
var MIN=N(9,function(i){var st=['needs approval','agenda','ready','sent','sent','sent','sent','sent','sent'][i];return {_id:'min'+i,meetingDate:iso(-7-i*30),month:iso(-7-i*30).slice(0,7),eventId:i%3===0?'ev0':null,eventTitle:i%3===0?'Sample Event 1':null,
  recordedBy:PN(1),approvedBy:i>=2?PN(0):'',status:st,sentAt:st==='sent'?iso(-5-i*30):null,attendees:[PN(0),PN(1),PN(2),PN(3)].join('; '),
  notes:st==='agenda'?'Sample agenda\n1. Sample item one\n2. Sample item two\n3. Sample item three':'Sample minutes '+(i+1)+'.\nSample discussion line one.\nSample discussion line two.\nAction: sample task (Baker) by Friday',
  flags:i===0?[{kind:'rule',text:'Sample rule change: sample wording of a local rule.'},{kind:'comm',text:'Sample note to tell the members.'}]:[],
  actions:i===1?[]:N(i===2?4:2,function(k){return {text:'Sample action item '+(k+1),owner:NAMES[(i+k)%8],due:k%2?'Friday':'',done:i>2||k===0}})}});
var THREADS=N(10,function(i){return {memberId:i===0?'feedback-kevin':i===1?'pro-sample':'m'+i,name:i===0?'Feedback for Kevin':i===1?'Sample Pro (pairings approval)':PN(i),unread:i<3?i+1:0,lastFromBoard:i%3===2,last:'Sample message '+(i+1)+': this is made-up sample chat text.',at:iso(-i*0.6)}});
var MEMBERS=N(30,function(i){return {_id:'m'+i,id:'m'+i,name:PN(i),active:i%9!==8}});
var AREAS=['events','field','flights','handicaps','scores','messages','money','minutes','members'];
var TITLES=['President','Vice President','Treasurer','Incoming Treasurer','Secretary','Tournament Chairman','Handicap Chairman','Food & Beverage Chairman','Membership Director','Rules Chairman','Communications','Member at Large'];
var PEOPLE=N(12,function(i){return {_id:'m'+i,name:PN(i),title:TITLES[i],email:i===7?'':MAIL(i),linked:i%2===0,areas:i<2?['all']:AREAS.filter(function(a,k){return (k+i)%3===0})}});
var PNL=[['Income','Sample membership dues',4200],['Income','Sample tournament entry income',6100],['Income','Total Income',10300,1],['Expenses','Sample prizes and awards',5200],['Expenses','Sample food and beverage',1900],['Expenses','Sample supplies',450],['Expenses','Total Expenses',7550,1],['','Net Income',2750,1],['','Checking balance',8420,0]].map(function(l){return {section:l[0],account:l[1],amount:l[2],total:!!l[3]}});
var LEDGER=N(14,function(i){var t=['skins','h1_event_fee','skins','h1_back_pay','skins','adjustment','refund'][i%7],st=['open','collected','paid_out','open','collected','void','open'][i%7],rate=t==='skins'?10:t==='refund'?-10:5,qty=t==='h1_back_pay'?3:1;
  return {_id:'cm'+i,_createdDate:iso(-i*3),memberId:'m'+(i%10),playerName:PN(i%10),type:t,eventId:i%2?'ev0':'past0',eventTitle:i%2?'Sample Event 1':'Sample Past Event 1',forEventTitle:'Sample Past Event 2',qty:qty,rate:rate,amount:rate*qty,status:st,voidReason:st==='void'?'Sample reason: entered twice':'',note:i%5===0?'Sample note':''}});
var FB_ITEMS=[['Breakfast','Sample breakfast tacos','dozen'],['Breakfast','Sample fruit tray','tray'],['Breakfast','Sample pastries','dozen'],['Lunch','Sample burger bar','person'],['Lunch','Sample sandwich tray','tray'],['Lunch','Sample chips and salsa','bowl'],['Lunch','Sample salad','bowl'],['Drinks','Sample keg','keg'],['Drinks','Sample bottled water','case'],['Drinks','Sample iced tea','gallon'],['Drinks','Sample coffee service','urn'],['Dessert','Sample cookies','dozen']].map(function(x,i){return {id:'fb'+i,category:x[0],name:x[1],unit:x[2]}});
var per=function(k){var d=new Date();d.setDate(1);d.setMonth(d.getMonth()-k);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
var MONTHS=N(13,function(i){return {period:per(i+1),balance:8420-i*210,income:900+((i*370)%1400),expenses:700+((i*290)%1100),by:PN(2),loadedAt:iso(-i*30-3),fileName:'sample-pnl-'+per(i+1)+'.pdf'}});
var HRF=N(12,function(i){return {id:'m'+i,name:PN(i),rank:String(i+1),points:140-i*9}});
var HRLOG=[{hole:1,note:'',out:[{id:'m11',name:PN(11),score:6}]},{hole:2,note:'lost the chip-off',out:[{id:'m10',name:PN(10),score:5}]},{hole:3,note:'',out:[{id:'m9',name:PN(9),score:5},{id:'m8',name:PN(8),score:5}]}];
var HRSTAND={finished:false,winner:null,remaining:HRF.slice(0,8).map(function(p){return {id:p.id,name:p.name}}),
  order:HRF.slice(0,8).map(function(p){return {placeText:'',name:p.name,hole:null,score:null,note:'still in'}}).concat([{placeText:'T9',name:PN(8),hole:3,score:5,note:''},{placeText:'T9',name:PN(9),hole:3,score:5,note:''},{placeText:'11th',name:PN(10),hole:2,score:5,note:'lost the chip-off'},{placeText:'12th',name:PN(11),hole:1,score:6,note:''}])};
var okMsg=function(t){return {ok:true,message:t}};
var ADD={
 boardMyTools:{name:'Sample Admin',title:'President',owner:false,fb:true,treasurer:true},
 boardMoneyNotice:{_id:'pnl-sample-1',label:'Sample P&L, last month',asOf:ymd(-3),uploadedAt:iso(-3),by:PN(2),summary:{period:'Sample P&L, last month',balance:8420,balanceLabel:'Checking balance',income:10300,expenses:7550,net:2750}},
 boardTellKevin:{},
 /* Events and the event editor */
 boardSheetOptions:[{key:'liftClean',label:'Lift, clean and place (sample)',choices:['Fairway only','Through the green'],def:'Fairway only'},{key:'dropZone',label:'Drop zone (sample)',detail:'Which hole',def:'Hole 7'},{key:'cartPath',label:'Cart path only (sample)'},{key:'oob',label:'Out of bounds (sample)',detail:'Where',def:'White stakes'},{key:'gimme',label:'Putts inside the leather are good (sample)'},{key:'maxScore',label:'Maximum score (sample)',choices:['Double par','Triple bogey'],def:'Double par'}],
 boardSheetPreview:function(ev){return {title:(ev&&ev.title)||'Sample Event',rows:[{label:'Course',lines:['Sample Course']},{label:'Date',lines:['Sample date']},{label:'Time',lines:['9:00 AM Shotgun Start']},{label:'Format',lines:['Stroke play','Sample format note']},{label:'Tees',lines:['White; 65 and older may play Gold']},{label:'Field Size',lines:['48 players']}],rulesHeading:'U.S.G.A. RULES WILL GOVERN PLAY (sample)',rules:['Sample local rule one','Sample local rule two'],committee:'Rules Committee: Sample Committee',closing:'Good Luck, Play Well & Have Fun'}},
 boardParseSheet:{event:{format:'Individual Stroke Play',startTime:'9:00 AM',fieldLimit:48},details:{localRules:{cartPath:true},customRules:['Sample pasted rule']},unmatched:['Sample line that did not match']},
 boardSaveEvent:function(ev){ev=ev||{};if(!ev._id)ev._id='evnew';ev.messages=4;ev.cutoff=ev.startDate;ev.unlocked=0;return ev},
 boardMessages:function(id){return {delivery:{email:true,text:true},list:MSG(id)}},
 boardSaveMessage:{},boardDeleteMessage:{},boardMessagePreview:PREVIEW,boardSendMessageNow:SENT,
 /* Field */
 boardField:function(){return FIELD},
 boardEventTees:TEES.map(function(t,i){return {_id:'t'+i,title:t[0],color:t[1],rating:70.1,slope:125,par:72}}),
 boardUpdateEntry:{},boardAssignHandicap:{},boardAddEntry:{},boardRemoveEntry:{},
 boardMemberSearch:function(q){q=String(q||'').toLowerCase();return MEMBERS.filter(function(m){return m.name.toLowerCase().indexOf(q)>=0}).slice(12,22).map(function(m){return {_id:m._id,name:m.name,active:m.active}})},
 boardFieldImportPreview:{rows:N(8,function(i){return {last:NAMES[20+i],first:'Sample',ghin:i%2?'0000'+(100+i):'',memberId:i===5||i===6?null:'m'+(20+i),memberName:PN(20+i),matchedBy:i===5?'pick':i===6?'none':i%2?'GHIN':'name',candidates:i===5?[{_id:'m25',name:PN(25)},{_id:'m26',name:PN(26)}]:[],inactive:i===3,alreadyEntered:i===0,hcp:i===7?null:8+i,source:i===7?'':'from the list',tee:TEES[i%3][0],team:''}})},
 boardFieldImport:{added:7,guests:1,updated:1,missingHandicap:1},
 boardSetTee:{tournamentHandicap:12},boardLockAllTees:{count:11},boardFieldCsv:{url:'https://example.invalid/sample-field.csv',name:'sample-field.csv',rows:12},
 boardReadSkinsList:{matches:N(6,function(i){return {entryId:'en'+i,name:PN(i),flight:i<4?1:2,written:NAMES[i],already:i<2,paid:i%2===0,highlighted:i%2===0}}),unmatched:['Sample unreadable name'],rows:[],notes:[]},
 /* Flights */
 boardFlightPlan:function(ev,size){var n=FIELD.filter(function(r){return r.status==='entered'}).length;var fl=[1,2,3].map(function(f){var ps=FIELD.filter(function(r){return r.flightNumber===f&&r.status==='entered'});return {number:f,low:ps[0].tournamentHandicap,high:ps[ps.length-1].tournamentHandicap,spreadOk:f!==3,units:ps.map(function(r,i){return {entryIds:[r._id],names:[r.playerName||r.guestName],th:r.tournamentHandicap,slot:(f*2-1+Math.floor(i/4))+'A'}})}});return {event:{_id:ev,title:'Sample Event',teamSize:1,startType:'shotgun',startTime:'9:00 AM'},field:{teamSize:1,counts:'players',players:n,teams:n,units:n,unitWord:'players',shortTeams:0,waitPlayers:0,waitTeams:0,limit:null},size:{size:size||12,count:3,low:Math.floor(n/3),high:Math.ceil(n/3)},start:{type:'shotgun',perGroup:4,groups:Math.ceil(n/4),timeText:'9:00 AM',gap:9,doubled:0,over:false},flights:fl,saved:null}},
 boardSaveStarts:function(ev,rows){return {saved:rows.length}},
 boardSuggestFlights:function(){return [1,2,3].map(function(f){var ps=FIELD.filter(function(r){return r.flightNumber===f&&r.status==='entered'});return {number:f,low:ps[0].tournamentHandicap,high:ps[ps.length-1].tournamentHandicap,spreadOk:f!==3,players:ps.map(function(r){return {entryId:r._id,name:r.playerName||r.guestName,th:r.tournamentHandicap}})}})},
 boardSaveFlights:{},
 /* Scorecards */
 boardScorecards:function(id){var e=evOf(id);return {event:{_id:e._id,title:e.title,startDate:e.startDate,courseName:'Sample Course'},orgTitle:'Sample MGA',prefs:{paper:'letter',w:4.25,h:11,fill:true,yards:true},notes:['Sample note: 1 player has no tee time yet.'],
   holes:{par:PAR,si:SI,outPar:36,inPar:36,totalPar:72},
   cards:N(3,function(c){return {label:'Group '+(c+1),start:'Hole '+(c*3+1)+'A',flights:[c+1],tees:TEES.slice(0,2).map(function(t,k){var y=YDS(k);return {title:t[0],color:t[1],yards:y,out:sum(y.slice(0,9)),in:sum(y.slice(9)),total:sum(y)}}),
     players:FIELD.slice(c*4,c*4+4).filter(function(r){return r.status==='entered'}).map(function(r){var h=r.tournamentHandicap||0;return {name:r.playerName||r.guestName,handicap:h,tee:r.teeChoice,teeColor:(TEES.filter(function(t){return t[0]===r.teeChoice})[0]||TEES[0])[1],flight:r.flightNumber,skins:!!r.skins,strokes:SI.map(function(s){return (h>=s?1:0)+(h-18>=s?1:0)})}})}})}},
 boardSaveCardPrefs:{},
 /* Scores & results, current results, posted results */
 boardScores:function(){return ROWS.map(function(r,i){var g=r.holes[17]!=null?sum(r.holes):null;return {entryId:r.entryId,flight:r.flight,names:[r.name],handicap:r.handicap,status:r.status==='waitlist'?'waitlist':i===8?'WD':'entered',gross:g,net:g==null?null:g-(r.handicap||0)}})},
 boardSaveScores:function(id,rows){window.__scSaved=rows;return {saved:(rows||[]).length}},
 boardPreviewResults:function(){return {flights:flightsRes()}},
 boardPublishResults:{},boardYtd:{covered:false,byMember:(function(){var o={};N(12,function(i){o['m'+i]=140-i*9});return o})()},
 boardPostedSheets:{handbook:{url:'https://example.invalid/sample-handbook.pdf',title:'Sample Policies and Procedures'},sheets:N(3,function(i){return {eventId:'past'+i,title:'Sample Past Event '+(i+1),startDate:iso(-35-i*35),url:'https://example.invalid/sample-results-'+i+'.pdf'}})},
 boardMatchResultFiles:function(names){return (names||[]).map(function(n,i){return i?{eventId:'',date:'that date'}:{eventId:'past0',date:ymd(-35)}})},
 boardSetResultsPdf:{},boardSetHandbook:{},boardUploadFlyer:{url:'https://example.invalid/sample-upload.pdf',image:''},
 boardEventCardPhotos:[],boardCardPhotos:[{group:'1A',by:PN(3),url:''}],
 boardWinningsSheet:function(id){var e=evOf(id);return {title:e.title,date:e.startDate,teamEvent:false,total:260,winners:N(8,function(i){return {name:PN(i),guest:false,items:i%3===0?[{what:'Flight '+(i%3+1)+' 1st Gross',amount:40},{what:'Flight '+(i%3+1)+' 2nd Net',amount:20}]:[{what:'Flight '+(i%3+1)+' 1st Net',amount:20}],total:i%3===0?60:20}}),sidePrizes:[{winnerNames:PN(2),type:'Closest to the pin',hole:3,flightNumber:null,amount:20},{winnerNames:PN(5),type:'Gross skin',hole:12,flightNumber:1,amount:30}]}},
 boardPostedEvent:function(id){var e=evOf(id);return {title:e.title,pdf:/^past/.test(id)?'https://example.invalid/sample-results.pdf':'',rows:/^past/.test(id)?N(12,function(i){return {name:PN(i),flight:i<4?1:i<8?2:3,place:i%4===0?'1st Gross':i%4===1?'1st Net':i%4===2?'2nd Net':null,gross:76+i,net:70+(i%5),points:i%4===3?2:12-(i%4)*3,prize:i%4===0?40:i%4===1?40:null}}):[],side:/^past/.test(id)?[{type:'Closest to the pin, hole 3',name:PN(4)},{type:'Gross skin, hole 12',name:PN(6)}]:[]}},
 /* Skins, the skins check, skins and hole-in-one money */
 boardSkins:function(){return {settings:{skins:'both',buyIn:10,entry:'optin',carryover:false,allowance:100},si:SI,par:PAR,publishedAt:null,rows:ROWS,
   games:[{label:'Gross skins',pot:G.pot,totalSkins:G.totalSkins,value:G.value,unclaimed:0,winners:G.winners,holes:G.holes,note:'Sample: ties do not carry over.'},
          {label:'Net skins',pot:G.pot,totalSkins:G.totalSkins,value:G.value,unclaimed:0,winners:G.winners.slice().reverse(),holes:G.holes,note:''}]}},
 boardSetSkins:{},boardSaveHoleScores:{grossSaved:true},boardPublishSkins:{posted:G.totalSkins},
 boardSkinsSheet:function(id){var e=evOf(id);return {event:{_id:e._id,title:e.title},par:PAR,sentAt:null,
   flights:[1,2,3].map(function(f){var ps=ROWS.filter(function(r){return r.flight===f&&r.inSkins}).map(function(r){return {id:r.id,name:r.name,holes:r.holes}});var g=skinsOf(ps.filter(function(p){return p.holes[0]!=null}));
     return {flight:f,pot:ps.length*10,value:g.value,totalSkins:g.totalSkins,players:ps,holes:g.holes.map(function(h){return {hole:h.hole,winnerId:h.winnerId||null,tied:h.tied||0,low:h.low}}),winners:g.winners,missing:ps.filter(function(p){return p.holes[17]==null}).map(function(p){return p.name})}}),
   photos:N(3,function(i){return {group:(i+1)+'A',names:[PN(i*4),PN(i*4+1)],flights:[i+1],url:''}})}},
 boardSendSkinResults:{posted:G.totalSkins,payouts:G.winners.length,total:G.pot,players:{},noPro:false,pro:{emailed:true,texted:false}},
 boardClubMoney:function(f){f=f||{};var rows=LEDGER.filter(function(r){return (!f.eventId||r.eventId===f.eventId)&&(!f.status||r.status===f.status)&&(!f.type||(f.type==='h1'?/^h1/.test(r.type):r.type===f.type))&&(!f.q||r.playerName.toLowerCase().indexOf(String(f.q).toLowerCase())>=0)});
   return {settings:{skinsPerDay:10,h1Fee:5,h1On:true,seasonStart:new Date(new Date().getFullYear(),0,1).toISOString()},pot:420,potCollected:380,potMembers:44,note:'Sample note: pays out on a hole-in-one in an eligible tournament.',payment:'Sample: pay the treasurer at check-in.',
     events:EV.map(function(e,i){return {_id:e._id,title:e.title,startDate:e.startDate,status:e.status,h1Eligible:i%4!==3}}),
     totals:['Sample Event 1','Sample Past Event 1','Sample Past Event 2'].map(function(t,i){return {eventTitle:t,players:9+i,skins:90+i*10,h1:45+i*5,other:i?-10:10,open:60,collected:50+i*10,paidOut:35+i*5,total:145+i*5}}),rows:rows,count:rows.length}},
 boardClubMoneySet:function(ids){return okMsg((ids||[]).length+' lines updated (sample).')},boardClubMoneyAdjust:okMsg('Line added (sample).'),boardClubMoneySettingsSave:okMsg('Prices saved (sample).'),boardSetH1Eligible:okMsg('Saved (sample).'),
 boardClubMoneyCsv:{csv:'Date,Player,Type,Event,Amount,Status\n'+LEDGER.map(function(r){return [r._createdDate.slice(0,10),'"'+r.playerName+'"',r.type,r.eventTitle,r.amount,r.status].join(',')}).join('\n'),rows:LEDGER.length},
 /* Horse race */
 boardHorseRace:function(id){var e=evOf(id);return {event:{_id:e._id,title:e.title,on:!(e.details&&e.details.horseRace===false)},season:2027,cutoff:12,field:HRF,notPlaying:[{id:'m12',name:PN(12),rank:'13',points:30}],log:HRLOG,standings:HRSTAND,releasedAt:null,releasedBy:'',publishedAt:null}},
 boardHorseRaceSave:{finished:false,winner:null,remaining:HRSTAND.remaining},boardHorseRaceRelease:{players:12,emailed:11,problems:1},boardHorseRaceReset:{},
 /* Today's push buttons */
 boardQuickDraft:function(id,kind){var e=evOf(id);return {subject:'Sample: '+e.title+' ('+kind+')',text:'Sample '+kind+' message for '+e.title+'.\n\nThis wording is made up for the test screen.\n\nSample MGA Board',sms:'Sample text: '+e.title+' '+kind+'.'}},
 boardQuickSend:SENT,boardSendHandicaps:SENT,
 boardSendToPro:{subject:'Sample: pairings for your approval',text:'Sample text for the pro.',link:'https://example.invalid/pro/sample-approval',emailed:true,texted:false},
 boardChargeList:{count:11,total:440,pro:{name:'Sample Pro',email:'pro@example.invalid'},subject:'Sample: charge list for Sample Event 1',text:FIELD.filter(function(r){return r.status==='entered'}).map(function(r){return (r.playerName||r.guestName)+'  $40'}).join('\n')},
 boardSendChargeList:{ok:true,to:'pro@example.invalid',marked:11},
 boardFind:function(q){return {query:String(q||'Sample search'),cards:[{kind:'table',title:'Sample results table',note:'Sample Event 1',columns:['Player','Flight','Gross','Net'],rows:N(10,function(i){return [PN(i),String(i%3+1),String(76+i),String(70+i%5)]}),sub:'Sample footnote',links:[{label:'Sample results sheet',url:'https://example.invalid/sample.pdf'}],actions:[{label:'Open Scores',go:'scores'}]},{kind:'text',title:'Sample text card',text:'Sample line one\nSample line two'}]}},
 /* Chat */
 boardChatThreads:THREADS,
 boardChatThread:function(id){var t=THREADS.filter(function(x){return x.memberId===id})[0]||THREADS[2];return {name:t.name,cell:/^m/.test(t.memberId)?'555-0100':'',rows:N(8,function(i){return {fromBoard:i%2===1,by:i%2?'Sample Admin':t.name,text:'Sample chat line '+(i+1)+(i===3?': a longer made-up message so the bubble wraps onto a second line on a phone.':'.'),at:iso(-(8-i)*0.2)}})}},
 boardChatReply:{texted:true},
 /* Minutes */
 boardMinutesList:MIN,boardMinutesCheck:{actions:[],flags:[]},
 boardSaveMinutes:function(m){m=m||{};return {_id:m._id||'minnew',status:'ready',month:String(m.meetingDate||iso(0)).slice(0,7)}},
 boardApproveMinutes:{},boardDeleteMinutes:{},boardToggleAction:{},
 boardSendMinutes:{sent:9,problems:[],emails:[],subject:'Sample: board minutes',text:'Sample minutes text.'},
 /* Club events */
 boardPromos:N(8,function(i){return {_id:'pr'+i,title:'Sample Club Event '+(i+1),host:['Sample LGA','Sample FGA','Sample Club'][i%3],date:iso(10+i*12),registerBy:iso(5+i*12),status:i===6?'hidden':'showing',price:'',contact:'Sample contact, 555-0101',registerUrl:'https://example.invalid/sample-signup-'+i,details:'Sample details: format, start time and what is included.',flyerUrl:i%2?'https://example.invalid/sample-flyer-'+i+'.pdf':'',flyerImage:'',
   messages:i===0?[{_id:'pm0',status:'approved',sendAt:iso(2),sentCount:0}]:i===1?[{_id:'pm1',status:'sent',sendAt:iso(-4),sentCount:88},{_id:'pm2',status:'missed',sendAt:iso(-1),sentCount:0}]:[]}}),
 boardSavePromo:{},boardDeletePromo:{},boardCancelPromoMessage:{},
 boardPromoDraft:function(id,rem){return {subject:'Sample: club event '+(rem?'reminder':'announcement'),text:'Sample message about a club event.\n\nSign up: https://example.invalid/sample-signup'}},
 boardSendPromo:{emails:88,scheduled:false,sendAt:iso(1),problems:[]},
 /* Handicaps */
 boardCourseHoles:function(id){return {course:{_id:id||'c1',title:'Sample Course',website:'https://example.invalid/sample-course',phone:'555-0102',holePars:PAR,mensHoleHandicaps:SI},tees:TEES.map(function(t,k){return {_id:'ht'+k,title:t[0],color:t[1],holeYardages:YDS(k)}})}},
 boardSaveCourseHoles:{tees:4},boardSyncNow:{pulled:90,planned:90,indexChanges:6,newScores:14,entriesUpdated:9,errors:[]},
 boardSaveCutoffDefault:function(rule,time){return {handicapLock:rule||'tuesday',handicapLockTime:time||'12:00'}},
 boardRecalcHandicaps:'{"members":90,"changed":4}',
 /* News & contacts */
 boardContacts:N(10,function(i){return {_id:'ct'+i,title:PN(i),role:TITLES[i],phone:'555-01'+String(10+i),email:MAIL(i)}}),
 boardPostNews:{},boardSaveContact:{},
 boardNewsList:function(){return (window.__newsRows||[{_id:'welcome',title:'Sample welcome headline',description:'Sample words about the new site.',updatedAt:'2026-11-10T19:01:09.990Z',featured:true,topHeadline:true}])},
 /* Board & roles, membership requests */
 boardRoles:{canEdit:true,areas:AREAS,people:PEOPLE},
 boardSaveRoles:function(p){return {saved:(p||[]).length}},
 boardMembershipRequests:{joinLink:'https://example.invalid/join/sample',requests:N(9,function(i){var st=['director','president','president','approved','approved','declined','approved','approved','approved'][i];return {_id:'rq'+i,name:PN(30+i),email:MAIL(30+i),ghin:i%2?'0000'+(200+i):'',submittedAt:iso(-2-i*3),status:st,decidedAt:i>2?iso(-1-i*3):null,directorLink:st==='director'?'https://example.invalid/join/director/sample':'',presidentLink:st==='president'?'https://example.invalid/join/president/sample'+i:''}})},
 /* Money */
 boardMoney:function(season){var ev=N(9,function(i){var p=30+i*2,fees=p*40,prizes=fees-200;return {title:'Sample Event '+(i+1),date:new Date(Number(season)||2027,i,10).toISOString(),charged:i%2?p-3:0,players:p,fees:fees,prizes:prizes,skinsPot:i%3?p*5:0,net:fees-prizes}});
   var t={players:0,fees:0,prizes:0,skinsPot:0,net:0};ev.forEach(function(e){for(var k in t)t[k]+=e[k]});
   return {season:Number(season)||new Date().getFullYear(),canEdit:true,balances:[['Operating checking',8420],['Prize fund',2150],['Savings',5000],['Pro shop account',-120]].map(function(b,i){return {account:b[0],amount:b[1],asOf:iso(-3-i),by:PN(2)}}),events:ev,totals:t,
     pnls:N(3,function(i){return {_id:'pnl'+i,label:'Sample P&L, month '+(3-i),fileName:'sample-pnl-'+(3-i)+'.pdf',asOf:iso(-3-i*30),by:PN(2),lines:PNL}})}},
 boardSaveMoney:{},boardImportPnl:function(d){return {lines:((d&&d.lines)||[]).length}},
 /* Election */
 boardElection:{election:{_id:'el1',title:'Sample Board of Directors election',seats:3,status:'open',nominationsClose:iso(-12),votingOpen:iso(-12),votingClose:iso(-2),note:'Sample note: results are announced at the sample party.'},stage:'closed',ballotsCast:61,membersCount:90,members:MEMBERS.map(function(m){return {id:m.id,name:m.name}}),
   nominees:N(9,function(i){return {id:'m'+(i+2),name:PN(i+2),nominations:i<2?0:9-i,incumbent:i<2,accepted:i<2||i<6?true:i===6?false:null,approved:i<5}}),
   results:N(5,function(i){return {name:PN(i+2),votes:44-i*7,incumbent:i<2}})},
 boardElectionSave:{},boardElectionNominee:{added:true,emailed:true},
 boardElectionAnnounce:function(kind,preview){return preview?{subject:'Sample: '+kind+' email',html:'<div style="font:16px Arial;margin:8px"><h2>Sample '+kind+' email</h2><p>This is made-up sample wording for the preview.</p></div>'}:{sent:86,skipped:4}},
 /* Food & beverage, Treasurer */
 boardFbHome:{isOwner:false,menu:{sample:false,items:FB_ITEMS,fileName:'sample-menu.xlsx',loadedBy:'Sample Admin'},recipient:{hasEmail:true,name:'Sample F&B Manager',email:'fnb@example.invalid'},
   orders:N(8,function(i){return {id:'fo'+i,by:PN(7),forDate:ymd(14-i*9),items:[{id:FB_ITEMS[i].id,qty:2+i%3,name:FB_ITEMS[i].name,unit:FB_ITEMS[i].unit},{id:FB_ITEMS[(i+4)%12].id,qty:1,name:FB_ITEMS[(i+4)%12].name,unit:FB_ITEMS[(i+4)%12].unit}],note:i%3===0?'Sample note: set up by the 10th tee.':'',at:iso(-i*9-1),sent:i!==2,status:i!==2?'Emailed to Sample F&B Manager':'Saved, not emailed',sample:false}}),
   duties:{minutesPending:1,membershipPending:2,electionStage:'Voting closed'}},
 boardFbSend:function(o){return {sent:true,status:'Emailed to Sample F&B Manager',order:{sample:false},draft:{to:'fnb@example.invalid',subject:'Sample: food and beverage order',body:'Sample order text.'}}},
 boardFbMenuSave:function(d){return {items:((d&&d.items)||[]).length}},boardFbRecipientSave:{},
 boardTreasury:{sample:false,otherUploads:2,months:MONTHS,summary:{period:MONTHS[0].period,currentBalance:MONTHS[0].balance,income:MONTHS[0].income,expenses:MONTHS[0].expenses,lastMonth:{period:MONTHS[1].period,balance:MONTHS[1].balance},lastYear:{period:MONTHS[12].period,balance:MONTHS[12].balance}}},
 boardTreasurySave:function(d){return {label:'sample month '+((d&&d.period)||'')}},
 /* Treasurer → Budget (run 1235 Dec 13): one plan and one draft budget, so the Treasurer tab measures as it shows signed in */
 boardBudget:function(){return {list:[{_id:'p1',type:'plan',year:null,period:'2026-12',title:'',opening:5662.57,lines:[{label:'Sample prizes',amount:-300,note:'',flag:''},{label:'Sample banquet',amount:-1200,note:'',flag:''}],note:'',by:'Sample',source:''},{_id:'b1',type:'budget',year:2027,period:'',title:'',opening:5000,lines:[{label:'Sample dues',amount:11400,note:'',flag:''},{label:'Sample prizes',amount:-9000,note:'',flag:''}],note:'',by:'Sample',source:'',show:false}]}},
 /* Owner-only screens (opened with go(); ownerStatus stays {owner:false}) */
 boardOwnerRoster:PEOPLE.map(function(p,i){return {id:p._id,name:p.name,title:p.title,active:i!==11}}),
 boardOwnerProfile:function(id){var p=PEOPLE.filter(function(x){return x._id===id})[0]||PEOPLE[0];return {id:p._id,name:p.name,title:p.title,firstName:'Sample',nickname:'Sam',version:1,events:N(8,function(i){return {id:i<3?'past'+i:'ev'+(i-3),title:i<3?'Sample Past Event '+(i+1):'Sample Event '+(i-2),status:i<3?'played':'entered',place:i===0?'1st Net':'',posted:i<3}})}},
 boardOwnerSaveProfile:function(id){var p=PEOPLE.filter(function(x){return x._id===id})[0]||PEOPLE[0];return {name:p.name}}
};
for(var k in ADD)if(!(k in MOCK))MOCK[k]=ADD[k];
})();

// Last year's same event beside each draft (bbs-ly1): ev2 has a full match, ev3 a match with nothing on file, ev4 no match.
MOCK.boardLastYear={ev2:{season:2026,last:{_id:'ly2',title:'Sample Event 3',season:2026,startDate:new Date(2026,2,14,12).toISOString(),endDate:new Date(2026,2,15,12).toISOString(),format:'Stroke play (2 days)',entryFee:null,fieldLimit:124,teamSize:1,entered:0,played:99}},
 ev3:{season:2026,last:{_id:'ly3',title:'Sample Event 4',season:2026,startDate:new Date(2026,3,11,12).toISOString(),endDate:new Date(2026,3,11,12).toISOString(),format:null,entryFee:40,fieldLimit:null,teamSize:1,entered:88,played:0}},
 ev4:{season:2026,last:null}};
// Sterling member list for open events (bbs-club1). A test sets window.__CL = { rows: [...], canEdit: false } to change the answer.
MOCK.boardClubList=function(){var c=window.__CL=window.__CL||{};if(!c.rows){c.rows=[];var L=['Abbott','Baker','Carter','Dalton','Ellis','Foster','Graham','Hobbs','Irwin','Jensen','Keller','Lowry'];for(var i=0;i<12;i++)c.rows.push({_id:'cl'+i,firstName:'Sam'+String.fromCharCode(65+i),lastName:L[i],index:i%3===0?null:(8+i*1.1).toFixed(1)*1,active:i!==11})}return {rows:c.rows,canEdit:c.canEdit!==false}};
MOCK.boardClubListSave=function(d){var c=window.__CL,out={added:0,already:[],bad:[],changed:0};window.__clSaved=(window.__clSaved||[]).concat([d]);
 (d.add||[]).forEach(function(a){if(c.rows.some(function(r){return (r.firstName+r.lastName).toLowerCase()===(a.firstName+a.lastName).toLowerCase()})){out.already.push(a.firstName+' '+a.lastName);return}c.rows.push({_id:'n'+c.rows.length,firstName:a.firstName,lastName:a.lastName,index:a.index===''?null:Number(a.index),active:true});out.added++});
 if(d.row){var r=c.rows.find(function(x){return x._id===d.row._id});r.firstName=d.row.firstName;r.lastName=d.row.lastName;r.index=d.row.index===''?null:Number(d.row.index);r.active=d.row.active!==false;out.changed=1}
 c.rows.sort(function(a,b){return (a.lastName+a.firstName).localeCompare(b.lastName+b.firstName)});out.rows=c.rows;return out};
// bbs-bd1 (money and roles tabs, compact): what a save sends is kept for board-money-compact.mjs to read.
(function(){var r=MOCK.boardSaveRoles,m=MOCK.boardClubMoneySet;
MOCK.boardSaveRoles=function(p){window.__rolesSaved=p;return r.apply(null,arguments)};
MOCK.boardClubMoneySet=function(ids){window.__cmSet=[].slice.call(arguments);return m.apply(null,arguments)};})();
