'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {safePayment,bridgeRoute,searchSelection}=require('../simulation/twinleaf/2026-11/agent31-hala-bridge.cjs');
const c=n=>({name:n}),p=c('Psychic Energy'),v=c('Dimension Valley'),t=c('Float Stone'),e=c('Mystery Energy');
test('real two-card payment preserves protected singleton and two basic P',()=>{
 const hand=[p,p,p,c('Prime Catcher'),c('Fog Crystal'),c('Fog Crystal'),c('Shadow Rider Calyrex VMAX')];
 a.deepEqual(safePayment(hand,{engineCount:1}).map(x=>x.name),['Fog Crystal','Psychic Energy']);
 a.equal(safePayment([p,p,c('Prime Catcher'),c('Guzma')]).length,0);
 a.equal(safePayment([p,p,p,p],{}).length,2);
 a.equal(safePayment([p,p,p],{}).length,0);
 a.equal(safePayment([v,v],{}).length,0);
});
test('all missing resources and legal Supporter/payment required',()=>{
 const s={turn:2,stadium:'',energy:0,energyHeld:false,manual:true,valleyHeld:false,stadiumPlayable:true,pivot:false,canToolPivot:true,floatHeld:false,support:true,halaHeld:true,tagHeld:false,canItem:true,costs:2,lethal:true,wall:false,blocked:false};
 a.deepEqual(bridgeRoute(s),{needValley:true,needEnergy:true,needFloat:true,search:true,mode:1,searchValley:true,searchEnergy:true,searchFloat:true});
 for(const patch of [{turn:1},{manual:false},{canToolPivot:false},{costs:1},{support:false},{halaHeld:false},{lethal:false},{blocked:true}])a.equal(bridgeRoute({...s,...patch}),null,JSON.stringify(patch));
 a.equal(bridgeRoute({...s,halaHeld:false,tagHeld:true}).mode,1);
 a.equal(bridgeRoute({...s,energyHeld:true,pivot:true,costs:0}).mode,0);
});
test('native three resource selection with legal subset fallback',()=>{
 a.deepEqual(searchSelection([v,t,e],x=>x.length===3),[v,t,e]);
 a.deepEqual(searchSelection([v,t],x=>x.length===2),[v,t]);
 a.deepEqual(searchSelection([v,t,e],x=>x.length===1,{mode:0}),[v]);
});
