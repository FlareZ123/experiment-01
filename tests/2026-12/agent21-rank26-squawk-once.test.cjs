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

test('native immediate Squawk root is committed once without a prompt',()=>{
 const make=()=>p.createPolicy({role:'opponent',seat:0,policyVersion:p.POLICY_VERSION,config:{}});
 const obs={actorSeat:0,globalTurn:1,ownHand:[],ownPublic:{deckCount:45,active:{printing:'Squawkabilly ex PAL',hp:160,damage:0,energies:[],tools:[]},bench:[],discard:[],prizeCount:6},opponentPublic:{active:null,bench:[],prizeCount:6}};
 const root={role:'opponent',seat:0,observation:obs,actionFrontier:{items:[{kind:'use-ability',actorPrinting:'Squawkabilly ex PAL',publicMetadata:{abilityName:'Squawk and Seize',sourceSeat:'actor',sourceZone:'active',sourceIndex:0},token:'squawk'},{kind:'pass',token:'pass'}]}};
 const w=make();
 assert.equal(w.decide(root).token,'squawk');
 assert.equal(w.decide(root).token,'pass');
 assert.equal(make().decide(root).token,'squawk');
});
test('late Battle Compressor cannot propose a redundant Egg discard if both are accessible',()=>{
 const obs={actorSeat:0,globalTurn:3,ownHand:['Battle Compressor PHF','Exeggcute PLF'],ownPublic:{deckCount:40,active:{printing:'Meloetta ex SV11B',hp:200,damage:0,energies:['Lightning Energy MEE'],tools:[]},bench:[],discard:['Exeggcute PLF'],lostZone:['Tapu Koko Prism Star TEU'],prizeCount:6},opponentPublic:{active:null,bench:[],prizeCount:6}};
 const w=p.createPolicy({role:'opponent',seat:0,policyVersion:p.POLICY_VERSION,config:{}});
 const root={role:'opponent',seat:0,observation:obs,actionFrontier:{items:[{kind:'play-card',actorPrinting:'Battle Compressor PHF',publicMetadata:{cardType:'trainer',handIndex:0},token:'bc'},{kind:'pass',token:'pass'}]}};
 assert.equal(w.decide(root).token,'pass');
});
