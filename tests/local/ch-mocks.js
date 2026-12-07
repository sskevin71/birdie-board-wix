// Sample data for the charity event app (src/public/charityApp.js, /hfd-golf-classic): charityGet / charitySave.
// All made up. window.__CHV = { public: 1 } before load gives the signed-out visitor's answer.
var CH_LV=['Title','Eagle','Birdie','Par','Hole','Cart','Beverage','Lunch','Friend','In kind'];
var CH_N=['Archer','Baker','Carter','Dalton','Ellis','Foster','Grant','Hayes','Irwin','Jensen','Keller','Lowry','Mason','Nolan','Ortiz','Parker','Quade','Reyes','Stone','Turner','Vance','Walsh','Young','Abbott'];
var CH={beneficiary:'Sample Youth Fund',goal:40000,teamFee:600,playerFee:150,fieldTeams:36,checkIn:'7:00 AM',notes:'Sample notes for the organizers.',
  tiers:CH_LV.map(function(l,i){return {level:l,price:5000-i*450,slots:i<2?1:4+i}}),
  sponsors:[0,1,2,3,4,5,6,7,8,9,10,11,12,13].map(function(i){var l=i<2?i:2+Math.floor((i-2)/3);return {id:'s'+i,level:CH_LV[l],company:'Sample Sponsor '+(i+1),contact:'Sample Contact '+(i+1),email:'sponsor'+(i+1)+'@example.invalid',phone:'555-02'+String(10+i),amount:5000-l*450,paid:i%3!==1,hole:i%2?'Hole '+(i+1):'',logoUrl:'',notes:''}}),
  teams:CH_N.slice(0,18).map(function(n,i){return {id:'t'+i,name:'Team '+n,captain:'Sam '+n,email:'sam.'+n.toLowerCase()+'@example.invalid',phone:'555-01'+String(10+i),players:['Sam '+n,'Pat '+CH_N[(i+5)%24],'Lou '+CH_N[(i+9)%24],'Ray '+CH_N[(i+13)%24]].map(function(x,j){return {name:x,hcp:6+(i*3+j*5)%20}}),paid:i%4!==2,amount:null,notes:''}}),
  extras:[{id:'x1',name:'Mulligans',price:20},{id:'x2',name:'Raffle tickets',price:10},{id:'x3',name:'String',price:10},{id:'x4',name:'Putting contest',price:5}],
  extraSales:[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){return {id:'e'+i,item:['Mulligans','Raffle tickets','String','Putting contest'][i%4],who:'Team '+CH_N[i],qty:1+i%3,amount:(1+i%3)*[20,10,10,5][i%4]}}),
  contests:[{id:'c1',type:'Closest to the pin',hole:3,sponsor:'Sample Sponsor 3'},{id:'c2',type:'Closest to the pin',hole:8,sponsor:'Sample Sponsor 4'},{id:'c3',type:'Long drive',hole:5,sponsor:''},{id:'c4',type:'Straightest drive',hole:12,sponsor:'Sample Sponsor 6'},{id:'c5',type:'Putting contest',hole:null,sponsor:''}],
  donations:[0,1,2,3,4,5,6,7,8,9].map(function(i){return {id:'d'+i,name:'Sample Donor '+(i+1),amount:50+i*25,note:i%2?'In memory of a friend':''}})};
window.__saved=[];
var MOCK={charityGet:function(id){var ev={id:id,title:'Sample Charity Classic 2027',dateText:'Sat, Apr 10, 2027',startTime:'8:30 AM',courseName:'Sample Golf Club',format:'4-man scramble',fieldLimit:144,startType:'Shotgun'};
    if(window.__CHV&&window.__CHV.public)return {ok:true,admin:false,event:ev,charity:{beneficiary:CH.beneficiary,goal:CH.goal,sponsors:CH.sponsors.map(function(s){return {company:s.company,level:s.level}}),packages:window.__CHV.pkg?[{level:'Title',price:5000,included:'Name on the banner\nFour players',left:0},{level:'Eagle',price:4550,included:'',left:1},{level:'Birdie',price:4100,included:'Hole sign',left:3},{level:'In kind',price:null,included:'',left:null}]:[],raised:window.__CHV.raised!=null?window.__CHV.raised:null}};
    return {ok:true,admin:true,event:Object.assign({},ev,{rules:window.__CHV&&window.__CHV.noRules?{drives:'',local:[]}:{drives:'Minimum 2 drives per player over 18 holes',local:['Lift, clean and place is in effect in closely mown areas through the green.','The 14-club limit rule is in effect.']}}),charity:CH}},
  charitySave:function(id,k,v){window.__saved.push([k,v]);if(k==='__many'){for(var x in v)CH[x]=v[x]}else CH[k]=v;return true},
  storeSterlingLookup:function(){return []},
  // B113 piece 4: made-up view counts (window.__CHV.noViews gives the empty answer)
  charitySponsorStats:function(){var none=window.__CHV&&window.__CHV.noViews;var sp=CH.sponsors.map(function(s,i){var v=none?0:120-i*8;return {sponsor:s.company,level:s.level,hasLogo:false,total:{views:v,viewers:Math.round(v/2),clicks:0},by:v?{web:{views:v,viewers:Math.round(v/2),clicks:0}}:{}}});
    var tv=sp.reduce(function(a,x){return a+x.total.views},0);
    return {ok:true,stats:{sponsors:sp,totals:{views:tv,viewers:none?0:60,clicks:0},placements:none?[]:['web']},names:{web:'Event web page'},
      report:sp.map(function(x){return {sponsor:x.sponsor,level:x.level,event:'Sample Charity Classic 2027',date:'Sat, Apr 10, 2027',field:72,lines:x.total.views?[{placement:'Event web page',views:x.total.views,viewers:x.total.viewers,clicks:0}]:[],total:x.total,note:x.total.views?'':'No views counted yet for this sponsor.'}})}}};
