'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../../simulation/evaluation/2026-11/agent20-rank15-lopunny-vileplume-opponent-policy.cjs');
const C=(printing,extra={})=>({printing,tools:[],energies:[],...extra});
const T='Tatsugiri TWM 131',GH='Guzma & Hala CEC 193',K='Karen XYP 177',G='Guzma BUS 115',N='N FCO 105';
function fixture(seat){
 return {role:'opponent',seat,prompt:null,observation:{actorSeat:seat,globalTurn:3,
 ownTurnResources:{supporterPlayedTurn:2},ownHand:[],
 ownPublic:{active:C(T),bench:[C('Oddish UNB 5'),C('Bunnelby PRC 121')],deckCount:25,discard:[],stadium:[],prizeCount:6},
 opponentPublic:{active:C('Pidgey FLF 75'),bench:[],stadium:[],deckCount:25,handCount:5,prizeCount:6}},
 actionFrontier:{items:[{kind:'use-ability',token:'attract',actorPrinting:T,publicMetadata:{abilityName:'Attract Customers'}},{kind:'pass',token:'pass'}]}};
}
function asPrompt(q,offered){
 q.prompt={promptType:'ChooseCardsPrompt',source:{classification:'actor-choice',sourceKind:'card-effect',sourcePrinting:T,effectName:'Attract Customers'},
 publicMetadata:{selectionType:'card-combination',sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true,minimumCount:0,maximumCount:offered.length?1:0},
 choices:[...offered.map((printing,i)=>({kind:'card',token:'top-'+i,printing,publicMetadata:{selectionIndex:i,ownerSeat:'actor',sourceZone:'deck',isOwnerVisible:true}})),{kind:'empty-selection',token:'none'}]};
 return q;
}
for(const seat of [0,1]){
 const policy=P.createPolicy({role:'opponent',seat,policyVersion:P.POLICY_VERSION,config:{allowPassFallback:true}});
 test('seat '+seat+' Active opener uses free Supporter access',()=>assert.equal(policy.decide(fixture(seat)).token,'attract'));
 test('seat '+seat+' no invented Benched Ability',()=>{const q=fixture(seat);q.observation.ownPublic.active=C('Budew ASC 16');q.observation.ownPublic.bench.push(C(T));assert.equal(policy.decide(q).token,'pass')});
 test('seat '+seat+' avoids depleting own deck',()=>{const q=fixture(seat);q.observation.ownPublic.deckCount=1;assert.equal(policy.decide(q).token,'pass')});
 test('seat '+seat+' live Silent Lab blocks',()=>{const q=fixture(seat);q.observation.opponentPublic.stadium=[C('Silent Lab PRC 140')];assert.equal(policy.decide(q).token,'pass')});
 test('seat '+seat+' Iron Thorns does not block non-Rule Box Tatsugiri',()=>{const q=fixture(seat);q.observation.opponentPublic.active=C('Iron Thorns ex TWM 77');assert.equal(policy.decide(q).token,'attract')});
 test('seat '+seat+' Galarian Weezing blocks',()=>{const q=fixture(seat);q.observation.opponentPublic.active=C('Galarian Weezing RCL 113');assert.equal(policy.decide(q).token,'pass')});
 test('seat '+seat+' Flutter Mane blocks opposing Active Ability',()=>{const q=fixture(seat);q.observation.opponentPublic.active=C('Flutter Mane TEF 78');assert.equal(policy.decide(q).token,'pass')});
 test('seat '+seat+' GH setup beats irrelevant Karen',()=>{const q=asPrompt(fixture(seat),[K,GH,N]);q.observation.ownHand=['Xtransceiver NVI 96','Tag Call CEC 206'];assert.deepEqual(policy.decide(q),{kind:'select-choices',tokens:['top-1']})});
 test('seat '+seat+' exact no-hit empty token',()=>assert.deepEqual(policy.decide(asPrompt(fixture(seat),[])),{kind:'select-choice',token:'none'}));
 test('seat '+seat+' held GH avoids duplicate if N useful',()=>{const q=asPrompt(fixture(seat),[GH,N]);q.observation.ownHand=[GH];assert.deepEqual(policy.decide(q),{kind:'select-choices',tokens:['top-1']})});
 test('seat '+seat+' foreign hidden choices rejected',()=>{const q=asPrompt(fixture(seat),[GH]);q.prompt.choices[0].publicMetadata.ownerSeat='opponent';assert.equal(policy.decide(q).reasonCode,'UNSUPPORTED_ATTRACT_CUSTOMERS_SOURCE')});
 test('seat '+seat+' foreign effect rejected',()=>{const q=asPrompt(fixture(seat),[GH]);q.prompt.source.effectName='Quick Search';assert.equal(policy.decide(q).reasonCode,'UNSUPPORTED_ATTRACT_CUSTOMERS_SOURCE')});
}
