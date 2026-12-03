// Sample store for Bill Henry's Weekend Rack (src/public/rackApp.js): one event doc, the organizer's numbers and one day
// (answered for every day asked). 24 golfers, 20 in, four fivesomes with full cards. All made up.
var RK_F=['Alex','Ben','Carl','Dan','Eli','Frank','Gus','Hal','Ian','Jack','Ken','Lou','Mac','Ned','Owen','Pat','Quinn','Ray','Sam','Ted','Vic','Walt','Zach','Abe'];
var RK_L=['Archer','Baker','Carter','Dalton','Ellis','Foster','Grant','Hayes','Irwin','Jensen','Keller','Lowry','Mason','Nolan','Ortiz','Parker','Quade','Reyes','Stone','Turner','Vance','Walsh','Young','Abbott'];
var RK_PAR=[4,5,3,4,3,5,4,3,5,4,4,4,3,5,3,4,5,4];
var RK_EV={id:'bill-henry-rack',name:"Bill Henry's Weekend Rack",golfers:{},settings:{}},RK_NUM={},RK_DAY={status:{},groups:[],scores:{},paid:{}};
RK_F.forEach(function(f,i){var id='g'+i;RK_EV.golfers[id]={first:f,last:RK_L[i],hcp:(i*5)%23,memberId:i%3?'m'+i:null,wixId:null};RK_NUM[id]=4+(i*7)%9;
  if(i<20){RK_DAY.status[id]='in';RK_DAY.scores[id]=RK_PAR.map(function(p,h){return p+((i+h*3)%4)-1})}else if(i<22)RK_DAY.status[id]='out'});
[0,1,2,3].forEach(function(g){RK_DAY.groups.push({tee:['10:00','10:09','10:18','10:27'][g],pids:[0,1,2,3,4].map(function(k){return 'g'+(g*5+k)}),draw:null})});
window.__sets=[];
var MOCK={storeGet:function(p){if(p==='bbsEvents/bill-henry-rack')return RK_EV;if(p==='bbsSetup/bill-henry-rack-numbers')return {nums:RK_NUM};if(p.indexOf('/days/')>0)return Object.assign({date:p.split('/').pop()},RK_DAY);return null},
  storeList:function(){return []},storeSet:function(p,d){window.__sets.push([p,d]);if(p==='bbsEvents/bill-henry-rack')RK_EV=d;else if(p.indexOf('/days/')>0)RK_DAY=d;else if(p.indexOf('numbers')>0)RK_NUM=d.nums||RK_NUM;return true},
  storeMerge:function(p,d){window.__sets.push([p,d]);return true},storeDelete:function(){return true},storeCanEdit:function(){return true},storeMe:function(){return {id:'m1',name:'Pat Sample',email:'pat@example.invalid'}},storeIsOwner:function(){return false},storeSterlingLookup:function(){return []}};
