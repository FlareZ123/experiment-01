'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const p=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
test('Squawk and Seize accepts at most once per game for each worker',()=>{
 const make=()=>p.createPolicy({role:'opponent',seat:0,policyVersion:p.POLICY_VERSION,config:{}});
 const obs={actorSeat:0,globalTurn:1,ownHand:[],ownPublic:{deckCount:45,active:null,bench:[],discard:[],prizeCount:6},opponentPublic:{active:null,bench:[],prizeCount:6}};
 const req={role:'opponent',seat:0,observation:obs,prompt:{actingSeat:0,promptType:'ConfirmPrompt',description:'WANT_TO_USE_ABILITY',source:{sourceKind:'card-effect',sourcePrinting:'Squawkabilly ex PAL',effectName:'Squawk and Seize'},choices:[{kind:'confirm',token:'yes',label:'Yes'},{kind:'confirm',token:'no',label:'No'}]}};
 const w=make();
 assert.equal(w.decide(req).token,'yes');
 assert.equal(w.decide(req).token,'no');
 assert.equal(make().decide(req).token,'yes');
 const root={role:'opponent',seat:0,observation:obs,actionFrontier:{items:[{kind:'use-ability',actorPrinting:'Squawkabilly ex PAL',publicMetadata:{abilityName:'Squawk and Seize'},token:'repeat'},{kind:'pass',token:'pass'}]}};
 assert.equal(w.decide(root).token,'pass');
});
