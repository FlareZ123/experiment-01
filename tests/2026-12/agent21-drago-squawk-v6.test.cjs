'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {isSpentSquawk,installDragoOpeningRescue}=require('../../simulation/twinleaf/2026-11/agent45-drago-opening-rescue.cjs');
const native=n=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',n));
const {UseAbilityAction,PassTurnAction}=native('game/store/actions/game-actions');
const {PlayerType,SlotType}=native('game/store/actions/play-card-action');
const target={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:1};
test('real native action rejects only the spent Squawk marker',()=>{
 const a=new UseAbilityAction(202,'Squawk and Seize',target),other=new UseAbilityAction(202,'Legacy Star',target);
 assert.equal(isSpentSquawk({},a),false);assert.equal(isSpentSquawk({usedSquawkAndSeizeThisTurn:true},a),true);assert.equal(isSpentSquawk({usedSquawkAndSeizeThisTurn:true},other),false);
});
test('v6 wraps root validation and generic tactic, not first use or other ability',()=>{
 const a=new UseAbilityAction(202,'Squawk and Seize',target),other=new UseAbilityAction(202,'Legacy Star',target);
 const p={id:202,usedSquawkAndSeizeThisTurn:true},s={players:[{id:101},p],turn:1};
 const tactic={useTactic:()=>a},ai={decodeNextAction:()=>a,isValidAction:()=>true,tactics:[tactic]};
 installDragoOpeningRescue(ai,1,[],{version:'v6'});
 assert.equal(ai.isValidAction(s,a),false);assert.equal(ai.isValidAction(s,other),true);assert.equal(tactic.useTactic(s,p),undefined);
 p.usedSquawkAndSeizeThisTurn=false;assert.equal(ai.isValidAction(s,a),true);assert.equal(tactic.useTactic(s,p),a);
});
test('v5 unchanged for historical reproducibility',()=>{
 const a=new UseAbilityAction(202,'Squawk and Seize',target),p={id:202,usedSquawkAndSeizeThisTurn:true},s={players:[p]},ai={decodeNextAction:()=>a,isValidAction:()=>true,tactics:[]};
 installDragoOpeningRescue(ai,1,[],{version:'v5'});assert.equal(ai.isValidAction(s,a),true);
});
