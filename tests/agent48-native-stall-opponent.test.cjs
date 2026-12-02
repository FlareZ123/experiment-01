'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {trapScore,refillGain,millChoice,bestSelection}=require('../simulation/twinleaf/2026-11/agent48-native-stall-opponent.cjs');
test('trap inert Radiant, not funded VMAX or Hood protected bench',()=>{
 const rad={name:'Radiant Eternatus',energyCount:0};
 assert.ok(trapScore(rad)>100);
 assert.ok(trapScore({name:'Shadow Rider Calyrex VMAX',energyCount:2,stadium:'Dimension Valley'})<0);
 assert.ok(trapScore({...rad,hood:true})<0);
 assert.ok(trapScore({...rad,hood:true,jammer:true})>100);
});
test('N and Lillie refinance small deck only when hand is large enough',()=>{
 assert.equal(refillGain({deck:2,hand:9,prizes:4,card:'N'}),4);
 assert.equal(refillGain({deck:2,hand:4,prizes:6,card:"Lillie's Determination"}),-5);
});
test('Bunnelby protects own deck and mills terminal',()=>{
 assert.equal(millChoice({ownDeck:2,opponentDeck:8,ownDiscard:4,active:'Bunnelby'}),'Rototiller');
 assert.equal(millChoice({ownDeck:2,opponentDeck:1,active:'Bunnelby'}),'Burrow');
 assert.equal(millChoice({ownDeck:8,opponentDeck:3,active:'Bunnelby'}),'Burrow');
});
test('selection respects physical identities, min/max and disjoint filters',()=>{
 const a={n:1,type:'item'},b={n:5,type:'tool'},c={n:10,type:'item'};
 const v=xs=>xs.length<=2&&new Set(xs.map(x=>x.type)).size===xs.length;
 assert.deepEqual(bestSelection([a,b,c,c],x=>x.n,v,{min:2,max:2}),[c,b]);
 assert.equal(bestSelection([a,c],x=>x.n,v,{min:2,max:2}),undefined);
 assert.deepEqual(bestSelection([a],()=>-1,()=>true,{min:0,max:1}),[]);
});
