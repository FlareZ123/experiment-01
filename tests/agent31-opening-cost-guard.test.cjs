'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {proactiveTemple,alternateCost,backupSearch}=require('../simulation/twinleaf/2026-11/agent31-opening-cost-guard.cjs');
test('live Stadium before exact search payment',()=>{
 const s={turn:1,dragon:true,templeHeld:true,stadium:'',stadiumPlayable:true,treasureHeld:true,fullApex:false};a.equal(proactiveTemple(s),true);
 for(const x of [{turn:4},{dragon:false},{templeHeld:false},{stadium:'Temple of Sinnoh'},{stadiumPlayable:false},{treasureHeld:false},{fullApex:true}])a.equal(proactiveTemple({...s,...x}),false);
});
test('alternate cost does not burn singleton energy, draw or mobility',()=>{
 const c=name=>({name}),h=c('Stealthy Hood'),p=c('Psychic Energy'),t=c('Temple of Sinnoh'),g=c('Prime Catcher');
 a.equal(alternateCost([h,p,t],t,{turn:1,dragon:true}),h);
 a.equal(alternateCost([h,p,t],t,{turn:1,dragon:true,lock:true}),null);
 a.equal(alternateCost([h,p,g],g,{turn:1,mirror:true}),h);
 a.equal(alternateCost([p,t],t,{turn:1,dragon:true}),null);
 a.equal(alternateCost([p,p,p,t],t,{turn:1,dragon:true}),p);
});
test('one engine and held evolution can prefer backup before bench tech',()=>{
 const s={turn:1,dragon:true,mirror:false,active:'Shadow Rider Calyrex V CRE',engineCount:1,heldVmax:true,heldV:false,benchSlots:4,selected:"Lillie's Clefairy ex JTG"};
 a.equal(backupSearch(s),true);
 for(const x of [{turn:3},{dragon:false},{engineCount:2},{heldVmax:false},{heldV:true},{benchSlots:1},{selected:'Psychic Energy CRE'}])a.equal(backupSearch({...s,...x}),false);
});
