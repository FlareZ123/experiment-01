'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {isControlBoard,wallWindow,reserveWallSlot,allowLabWallKO}=require('../../simulation/twinleaf/2026-11/agent45-safeguard-control-window.cjs');
const names=['Mimikyu PAL','Electrike PRC','Regirock XYP','Girafarig LOT'];
test('exact mixed control board is only admitted by opt-in extension',()=>{
 assert.equal(wallWindow(names[0],names.slice(1)),false);
 assert.equal(wallWindow(names[0],names.slice(1),true),true);
 assert.equal(wallWindow('Mimikyu PAL',['Electrike CES'],true),false);
 assert.equal(isControlBoard([],true),false);
});
test('opposing attacking engine or unknown printing does not qualify',()=>{
 for(const bad of ['Regidrago VSTAR SIT','Iron Thorns ex TWM','Electrike','Shadow Rider Calyrex VMAX CRE']){
  assert.equal(wallWindow(names[0],[...names.slice(1),bad],true),false);
 }
});
const base={opponentNames:names,ownNames:['Shadow Rider Calyrex VMAX CRE','Tapu Lele-GX GRI'],occupied:4,capacity:5,wallCopies:2,lostWalls:0,deckCount:27,heldWall:false,discardWall:false,canRecover:false};
test('reserve exactly one final slot when a visible wall and established engine coexist',()=>{
 assert.equal(reserveWallSlot(base),true);
 for(const patch of [{occupied:3},{occupied:5},{wallCopies:0},{lostWalls:2},{deckCount:2},{ownNames:['Tapu Lele-GX GRI']},{ownNames:[...base.ownNames,'Mimikyu PAL']},{opponentNames:['Girafarig LOT']},{opponentNames:[...names,'Iron Thorns ex TWM']}])assert.equal(reserveWallSlot({...base,...patch}),false);
 assert.equal(reserveWallSlot({...base,capacity:8,occupied:7}),true);
 assert.equal(reserveWallSlot({...base,deckCount:0,heldWall:true}),true);
 assert.equal(reserveWallSlot({...base,deckCount:0,discardWall:true,canRecover:true}),true);
});
test('do not sacrifice held Silent Lab into Chaotic Swell in extended mode',()=>{
 assert.equal(allowLabWallKO('Chaotic Swell',true),false);
 assert.equal(allowLabWallKO('Chaotic Swell',false),true);
 assert.equal(allowLabWallKO('',true),true);
 assert.equal(allowLabWallKO('Artazon',true),true);
});
