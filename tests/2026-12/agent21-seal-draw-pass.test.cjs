'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {eligibleDrawNames,sealDrawGoal,canSpendSupporter}=require('../../simulation/twinleaf/2026-12/agent21-seal-draw-pass.cjs');
const names=["Lillie's Determination",'Iono'],copies={[names[0]]:2,[names[1]]:1};
test('exclude publicly exhausted draw supporters and weak late Iono',()=>{assert.deepEqual(eligibleDrawNames({copies,publicNames:[names[0]],ownPrizes:4}),names);assert.deepEqual(eligibleDrawNames({copies,publicNames:[names[0],names[0]],ownPrizes:4}),[names[1]]);assert.deepEqual(eligibleDrawNames({copies,publicNames:[names[0],names[0]],ownPrizes:2}),[]);});
const yes={action:'PassTurnAction',turn:11,handCount:0,deckCount:36,canSupport:true,heldDraw:false,hasSeal:true,usedVstar:false,toolSuppressed:false,activeAttackLegal:false,visibleDrago:true,ownPrizes:4,oppPrizes:3,names};
test('actual empty-hand idle pass with attached unused seal may search draw',()=>assert.equal(sealDrawGoal(yes),true));
test('never spend seal when viable attack, held draw, used supporter, lock or unavailable copy',()=>{for(const k of ['heldDraw','usedVstar','toolSuppressed','activeAttackLegal'])assert.equal(sealDrawGoal({...yes,[k]:true}),false,k);for(const k of ['canSupport','hasSeal','visibleDrago'])assert.equal(sealDrawGoal({...yes,[k]:false}),false,k);assert.equal(sealDrawGoal({...yes,names:[]}),false);});
test('guard deckout, high hand, no prizes and non-idle action',()=>{for(const change of [{handCount:3},{deckCount:11},{ownPrizes:0},{oppPrizes:0},{turn:1},{action:'AttackAction'}])assert.equal(sealDrawGoal({...yes,...change}),false);});

test('native supporter counter is not a global turn stamp',()=>{assert.equal(canSpendSupporter({turn:9},{supporterTurn:1}),false);assert.equal(canSpendSupporter({turn:11},{supporterTurn:0}),true);assert.equal(canSpendSupporter({turn:1},{supporterTurn:0}),false);assert.equal(canSpendSupporter({turn:9},{supporterTurn:0,cannotPlaySupporterCards:true}),false);});
