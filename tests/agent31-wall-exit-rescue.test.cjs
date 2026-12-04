'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {closureGoal,drawRescue}=require('../simulation/twinleaf/2026-11/agent31-wall-exit-rescue.cjs');
const g={wallActive:false,wallBench:true,basicActive:true,basicBench:false,support:true,pennyHeld:false,pennyDiscard:false,pennyLost:false,vsHeld:false,vsPublicUnavailable:false,canItem:true,canRetreat:false,heldExit:false,activeTool:false,floatHeld:false,floatPublicUnavailable:false,opponentBench:true,primeHeld:false,primePublicUnavailable:false,sealAvailable:true};
test('closure before raw retreat only if actual pickup available',()=>{
 a.deepEqual(closureGoal({...g,pennyHeld:true,canRetreat:true}),{kind:'pickup'});
 a.deepEqual(closureGoal(g),{kind:'seal',wanted:'Penny'});
 a.deepEqual(closureGoal({...g,pennyDiscard:true,vsHeld:true}),{kind:'recover'});
 a.deepEqual(closureGoal({...g,pennyDiscard:true}),{kind:'seal',wanted:'VS Seeker'});
 a.deepEqual(closureGoal({...g,pennyLost:true}),{kind:'seal',wanted:'Float Stone'});
 a.deepEqual(closureGoal({...g,pennyLost:true,activeTool:true}),{kind:'seal',wanted:'Prime Catcher'});
 for(const p of [{wallBench:false},{heldExit:true},{canRetreat:true},{sealAvailable:false},{pennyLost:true,activeTool:true,canItem:false}])a.equal(closureGoal({...g,...p}),null);
 a.deepEqual(closureGoal({...g,wallActive:true,basicBench:true}),{kind:'seal',wanted:'Penny'});
 a.equal(closureGoal({...g,wallActive:true,basicBench:false}),null);
});
test('idle draw strictly follows native pass, no active attack and stranded wall',()=>{
 const x={turn:10,wallBench:true,wallActive:false,canRetreat:false,activeAttackLegal:false,heldDraw:true,support:true,deckCount:32,handCount:9,ownPrizes:6,oppPrizes:6,action:'PassTurnAction'};
 a.equal(drawRescue(x),true);
 for(const p of [{wallBench:false},{wallActive:true},{canRetreat:true},{activeAttackLegal:true},{heldDraw:false},{support:false},{deckCount:11},{action:'AttackAction'}])a.equal(drawRescue({...x,...p}),false);
});
