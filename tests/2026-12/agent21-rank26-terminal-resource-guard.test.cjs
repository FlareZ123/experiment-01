'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const p=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
const TM='Technical Machine: Crisis Punch PAF',DCE='Double Colorless Energy SUM',L='Lightning Energy MEE',DM='Dowsing Machine PLS',QB='Quick Ball FST',MAIL="Trainers' Mail ROS";
const pokemon=(printing,hp,energies=[],tools=[])=>({printing,hp,damage:0,energies,tools,printed:{retreatCost:['C']},abilities:printing.startsWith('Meloetta')?['Live Debut']:[],abilitySuppressions:[]});
function obs(prizes=6,energy=[DCE,L],turn=3){
 return {globalTurn:turn,actorSeat:0,ownHand:[TM],ownPublic:{active:pokemon('Meloetta ex SV11B',200,energy),bench:[],prizeCount:6,deckCount:40,discard:[]},opponentPublic:{active:pokemon('Shadow Rider Calyrex V CRE',210),bench:[],prizeCount:prizes},ownTurnResources:{energyPlayedTurn:0,retreatedTurn:0}};
}
const attach={kind:'play-card',token:'tm',actorPrinting:TM,publicMetadata:{handIndex:0,targetSeat:'actor',targetZone:'active',targetIndex:0,isOwnerVisible:true}};
test('do not expend TM before the actual one-Prize attack gate',()=>{
 assert.equal(p.scoreRoot(attach,obs()),0);
 assert.equal(p.scoreRoot(attach,obs(1,[DCE])),0);
 assert.equal(p.scoreRoot(attach,obs(1)),640);
});
test('independent incomplete power plan cannot spend the one-turn TM',()=>{
 const o=obs(6,[DCE,L],1);
 assert.ok(p.powerPlan(o));assert.equal(p.jointPlan(o),null);
 assert.equal(p.powerAction(o,[attach],null),null);
 const worker=p.createPolicy({role:'opponent',seat:0,policyVersion:p.POLICY_VERSION,config:{}});
 assert.deepEqual(worker.decide({role:'opponent',seat:0,observation:o,actionFrontier:{items:[attach,{kind:'pass',token:'pass'}]}}),{kind:'select-action',token:'pass'});
});
test('two duplicate copies cannot both be reserved as redundant Dowsing payments',()=>{
 const a={kind:'play-card',actorPrinting:DM,publicMetadata:{handIndex:0}};
 assert.equal(p.genericItemCost(a,{...obs(),ownHand:[DM,QB,QB]}),null);
 assert.deepEqual(p.genericItemCost(a,{...obs(),ownHand:[DM,QB,QB,MAIL,MAIL]}),[QB,MAIL]);
 assert.deepEqual(p.genericItemCost(a,{...obs(),ownHand:[DM,QB,QB,QB]}),[QB,QB]);
});
