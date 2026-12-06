'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {BUN,ODD,GLOOM,AOR,BUS,TM,JET,GH,POFF,possible,desiredPoffin,chooseWanted,chooseGhCost,busWindow,nativeOptions}=require('../simulation/twinleaf/2026-12/agent31-rank15-source.cjs');
const c=fullName=>({fullName,name:fullName.replace(/ [A-Z]+$/,'')});
test('Poffin prioritizes two Oddish with Bunnelby already deployed',()=>{
 assert.deepEqual(desiredPoffin({board:[BUN],hand:[],free:4,oddishPossible:2,bunnelbyPossible:1,turn:2}),[ODD,ODD]);
});
test('Poffin bridges Bunnelby with a free extra slot, not at expense of last Oddish slot',()=>{
 assert.deepEqual(desiredPoffin({board:[GLOOM],hand:[],free:2,oddishPossible:1,bunnelbyPossible:1,turn:2}),[BUN,ODD]);
 assert.deepEqual(desiredPoffin({board:[GLOOM],hand:[],free:1,oddishPossible:1,bunnelbyPossible:1,turn:2}),[ODD]);
});
test('held Oddish is not redundant searched',()=>{
 assert.deepEqual(desiredPoffin({board:[BUN],hand:[ODD],free:4,oddishPossible:1,bunnelbyPossible:1,turn:2}),[ODD]);
});
test('physical copy selection and minimum prompt size',()=>{
 const a=c(ODD),b=c(ODD);assert.deepEqual(chooseWanted([a,b],[ODD,ODD],2,x=>x.length===2),[a,b]);
 assert.equal(chooseWanted([a],[ODD,ODD],2,x=>x.length===2),null);
});
test('visible cards only, no hidden deck/Prize read; duplicate references not double counted',()=>{
 const a=c(ODD),slot={cards:[a],tools:[],energies:{cards:[]},getPokemonCard:()=>a};
 const p={hand:{cards:[a]},discard:{cards:[]},active:slot,bench:[],get deck(){throw Error('hidden deck read')},get prizes(){throw Error('hidden prizes read')}};
 assert.equal(possible([ODD,ODD],p,ODD),1);
});
test('Guzma Hala payment keeps last route pieces and refuses unsafe payment',()=>{
 const gh=c(GH),odd=c(ODD),jet=c(JET),tm=c(TM),poff=c(POFF),x=c('Xtransceiver NVI'),k=c('Karen XYP');
 assert.deepEqual(chooseGhCost([gh,odd,jet,tm,poff,x,k],gh,[BUN],true,true),[x,k]);
 assert.equal(chooseGhCost([gh,odd,jet,tm,poff,x],gh,[BUN],true,true),null);
});
test('BUS window is complementary and actor-visible',()=>{
 assert.equal(busWindow({own:[AOR,BUS],opponent:['Basic'],opponentAllBasic:true,sourceActive:BUN}),true);
 assert.equal(busWindow({own:[AOR,BUS],opponent:['Evolution'],opponentAllBasic:false,sourceActive:BUN}),false);
 assert.equal(busWindow({own:[BUS],opponent:['Basic'],opponentAllBasic:true,sourceActive:BUN}),false);
});
test('baseline unchanged and legacy mode matches native options',()=>{
 assert.deepEqual(nativeOptions('baseline'),{});assert.deepEqual(nativeOptions('bunnelby'),nativeOptions('dual-lock'));
 assert.throws(()=>nativeOptions('invalid'));
});
