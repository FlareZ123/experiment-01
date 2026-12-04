'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {redirectFunding,reserveHood}=require('../simulation/twinleaf/2026-11/agent31-stranded-engine.cjs');
test('manual conversion only when bench funding leaves active VMAX inaccessible',()=>{
 const base={turn:4,activeP:1,benchP:2,retreatCost:2,attackCost:3};
 assert.equal(redirectFunding(base),true);
 for(const neg of [{freeEscape:true},{lock:true},{canRetreat:true},{activeP:0},{activeP:2},{benchP:1},{benchP:3},{retreatCost:1},{retreatCost:3},{attackCost:2},{turn:2},{turn:9}])assert.equal(redirectFunding({...base,...neg}),false,JSON.stringify(neg));
});
test('reserve active Hood only against visible mirror without live lock',()=>{
 const base={turn:2,activeName:'Shadow Rider Calyrex V CRE',benchEngine:true,visibleMirror:true,lock:false,activeP:1};
 assert.equal(reserveHood(base),true);
 assert.equal(reserveHood({...base,activeName:'Shadow Rider Calyrex VMAX CRE'}),true);
 for(const neg of [{turn:7},{turn:1},{benchEngine:false},{visibleMirror:false},{lock:true},{activeP:0},{activeName:'Mimikyu PAL'}])assert.equal(reserveHood({...base,...neg}),false,JSON.stringify(neg));
});
