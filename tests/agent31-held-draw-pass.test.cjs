'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {heldDrawPassGoal}=require('../simulation/twinleaf/2026-11/agent31-held-draw-pass.cjs');
const state={action:'PassTurnAction',turn:4,handCount:4,deckCount:40,ownPrizes:6,canSupport:true,heldDraw:true,engineCount:0,heldV:false,wallActive:false,activeAttackLegal:false,visibleDrago:true};
test('recover observed dead turn, never interrupt an existing legal attack',()=>{
 assert.equal(heldDrawPassGoal(state),true);
 for(const patch of [{action:'AttackAction'},{action:'PlayCardAction'},{turn:1},{turn:7},{handCount:0},{handCount:6},{deckCount:11},{ownPrizes:3},{canSupport:false},{heldDraw:false},{engineCount:1},{heldV:true},{wallActive:true},{activeAttackLegal:true},{visibleDrago:false}])
  assert.equal(heldDrawPassGoal({...state,...patch}),false,JSON.stringify(patch));
});
