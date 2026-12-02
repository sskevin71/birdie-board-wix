var N=function(n,f){var a=[];for(var i=0;i<n;i++)a.push(f(i));return a};
var NAMES=['Adams','Baker','Clark','Davis','Evans','Foster','Green','Hill','Irwin','Jones','King','Lewis','Moore','Nash','Owens','Price','Quinn','Reed','Scott','Turner','Upton','Vance','Wells','Young','Zane','Allen','Brooks','Cole','Dunn','Ellis','Ford','Gray','Hart','Ives','James','Kent','Long','Mills','Neal','Page'];
var EV=N(12,function(i){return {_id:'ev'+i,title:'Sample Event '+(i+1),startDate:new Date(2027,i,10).toISOString(),status:i<2?'open':'draft',format:'Stroke play',courseId:'c1'}});
var MOCK={
 boardInit:{events:EV,org:{title:'Sample MGA',handicapLock:'tuesday',handicapLockTime:'12:00'},pointsTables:[],courses:[{_id:'c1',title:'Sample Course'}],me:{name:'Sample Admin'}},
 boardSaveTee:{},boardUnread:0,boardChatUnread:0,ownerStatus:{owner:false},
 boardQuickActions:{pro:{},event:EV[0],entered:40,waitlist:2,scored:0,delivery:{email:true},sent:N(12,function(i){return {subject:'Sample message '+i,sentAt:new Date().toISOString(),audience:'entered',status:'sent',sentCount:40}}),audiences:{all:{people:90},notSignedUp:{people:50}},minutesPending:0},
 boardSyncOverview:{ghinConnected:true,requiredToday:false,locks:N(12,function(i){return {title:EV[i].title,startDate:EV[i].startDate,lockDate:EV[i].startDate,locked:false}}),runs:N(20,function(i){return {startedAt:new Date().toISOString(),kind:'daily',pulled:90,planned:90,indexChanges:i,newScores:i,entriesUpdated:i,errors:[]}}),playerErrors:[]},
 boardCourseTees:N(14,function(i){return {_id:'t'+i,courseName:'Sample Course',title:'Tee '+i,rating:70.1,slope:125,par:72}}),
};
