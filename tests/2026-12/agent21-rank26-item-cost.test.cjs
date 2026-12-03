'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const p=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
const qb='Quick Ball FST',dp='Damage Pump LOR',pad='Order Pad UPR',cc='Counter Catcher PAR',c='Crobat V DAA';
const makeObs=hand=>({actorSeat:0,globalTurn:1,ownHand:hand,ownPublic:{deckCount:40,active:{printing:'Squawkabilly ex PAL',hp:160,damage:0,energies:[],tools:[]},bench:[],discard:[],prizeCount:6},opponentPublic:{active:null,bench:[],prizeCount:6}});
const act=i=>({kind:'play-card',actorPrinting:qb,publicMetadata:{handIndex:i,cardType:'trainer'},token:'qb'});
test('source Item itself cannot make the final duplicate disposable',()=>{
 const o=makeObs([dp,pad,cc,qb,qb,c]);
 assert.equal(p.genericItemCost(act(3),o),null);assert.equal(p.scoreRoot(act(3),o),0);
});
test('a remaining actual duplicate is a legal cost, selected consistently',()=>{
 const o=makeObs([dp,pad,pad,cc,qb,c]);
 assert.deepEqual(p.genericItemCost(act(4),o),[pad]);
 const w=p.createPolicy({role:'opponent',seat:0,policyVersion:p.POLICY_VERSION,config:{}});
 assert.equal(w.decide({role:'opponent',seat:0,observation:o,actionFrontier:{items:[act(4),{kind:'pass',token:'pass'}]}}).token,'qb');
 const h=o.ownHand.filter((_,i)=>i!==4);
 const choices=h.map((printing,i)=>({kind:'card',printing,token:String(i),publicMetadata:{ownerSeat:'actor',sourceZone:'hand',isOwnerVisible:true,selectionIndex:i}}));
 const q={role:'opponent',seat:0,observation:{...o,ownHand:h},prompt:{actingSeat:0,promptType:'ChooseCardsPrompt',source:{sourceKind:'card-effect',sourcePrinting:qb,effectName:'Quick Ball'},publicMetadata:{sourceZone:'hand',selectionType:'card-combination',ownerSeat:'actor',isOwnerVisible:true,minimumCount:1,maximumCount:1},choices}};
 assert.deepEqual(w.decide(q),{kind:'select-choices',tokens:['1']});
});
