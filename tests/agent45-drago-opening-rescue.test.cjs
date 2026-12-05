'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {missingEngine,canDraw,needsSurvivalBody,chooseSurvivalBasic,shouldLaser}=require('../simulation/twinleaf/2026-11/agent45-drago-opening-rescue.cjs');
const dead={kind:'Squawkabilly ex',turn:2,deckRemaining:46,handSize:6,boardNames:['Budew'],handNames:['Grass Energy','Grass Energy','Regidrago VSTAR','Crispin','Koraidon ex','Squawkabilly ex'],abilityLive:true};
test('rank10 witnessed lone Budew with high hand must consider Squawk',()=>{
  assert.equal(missingEngine(dead.boardNames,dead.handNames),true);
  assert.equal(canDraw(dead),true);
  assert.equal(canDraw({...dead,handSize:0}),true);
});
test('Squawk is first own turn only and no speculative locked ability',()=>{
  for(const delta of [{turn:3},{abilityLive:false},{deckRemaining:5}])assert.equal(canDraw({...dead,...delta}),false);
  assert.equal(canDraw({...dead,turn:1}),true);
});
test('rank32 witnessed V without evolution needs Dedechange even at five cards',()=>{
  const v={...dead,kind:'Dedenne-GX',boardNames:['Regidrago V','Regidrago V'],handNames:['Fire Energy','Kyurem','Guzma','Cynthia & Caitlin','Dedenne-GX'],handSize:4};
  assert.equal(canDraw(v),true);
  assert.equal(canDraw({...v,handSize:7}),true);
  assert.equal(canDraw({...v,handNames:[...v.handNames,'Regidrago VSTAR']}),false);
  assert.equal(canDraw({...v,boardNames:['Regidrago VSTAR']}),false);
});
test('Crobat requires at least two cards of actual draw after benching',()=>{
  const v={...dead,kind:'Crobat V'};
  assert.equal(canDraw({...v,handSize:4}),true);
  assert.equal(canDraw({...v,handSize:5}),false);
  assert.equal(canDraw({...v,handSize:6}),false);
});
test('unknown ability card, useful established engine, exhausted deck rejected',()=>{
  assert.equal(canDraw({...dead,kind:'Tapu Lele-GX'}),false);
  assert.equal(canDraw({...dead,boardNames:['Regidrago VSTAR']}),false);
  assert.equal(canDraw({...dead,deckRemaining:0}),false);
});
test('protect vulnerable singleton without flooding a healthy board',()=>{
  const s={turn:2,boardCount:1,activeName:'Budew',activeHP:30,oppClefairy:false};
  assert.equal(needsSurvivalBody(s),true);
  assert.equal(needsSurvivalBody({...s,boardCount:2}),false);
  assert.equal(needsSurvivalBody({...s,turn:5}),false);
  assert.equal(needsSurvivalBody({...s,activeName:'Regidrago V',activeHP:220}),false);
  assert.equal(needsSurvivalBody({...s,activeName:'Regidrago V',activeHP:220,oppClefairy:true}),true);
  assert.equal(needsSurvivalBody({...s,activeName:'Dedenne-GX',activeHP:160}),true);
});
test('choose survival Basics without unnecessarily benching an attack donor',()=>{
  const donor={name:'Koraidon ex',hp:230},latias={name:'Latias ex',hp:210},v={name:'Regidrago V',hp:220},budew={name:'Budew',hp:30};
  assert.equal(chooseSurvivalBasic([donor,latias]),latias);
  assert.equal(chooseSurvivalBasic([donor,latias,v]),v);
  assert.equal(chooseSurvivalBasic([donor,budew]),budew);
  assert.equal(chooseSurvivalBasic([donor]),donor);
  assert.equal(chooseSurvivalBasic([]),undefined);
});
test('funded Laser must be actually legal and a meaningful damage line',()=>{
  const base={activeName:'Regidrago V',oldAction:'AttackAction',oldAttack:'Celestial Roar',legal:true,targetWall:false,benchDamageTarget:false};
  assert.equal(shouldLaser(base),true);
  assert.equal(shouldLaser({...base,oldAction:'PassTurnAction'}),true);
  assert.equal(shouldLaser({...base,legal:false}),false);
  assert.equal(shouldLaser({...base,targetWall:true}),false);
  assert.equal(shouldLaser({...base,targetWall:true,benchDamageTarget:true}),true);
  assert.equal(shouldLaser({...base,activeName:'Regidrago VSTAR'}),false);
  assert.equal(shouldLaser({...base,oldAttack:'Dragon Laser'}),false);
  assert.equal(shouldLaser({...base,oldAction:'PlayCardAction'}),false);
});
