'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const baseline=require('../../simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs');
const variant=require('../../simulation/evaluation/2026-12/agent21-hood-shield-opening-fuel-policy.cjs');
const slot=(printing,extra={})=>({printing,hp:210,damage:0,energies:[],tools:[],attacks:[],abilities:[],abilitySuppressions:[],printed:{stage:2,types:[5],retreatCost:[9,9],subtypes:[]},...extra});
const player=(active,bench)=>({active,bench,stadium:[],discard:[],lostZone:[],deckCount:43,handCount:5,prizeCount:6,prizeSlots:[],publicTurnRestrictions:{stadiumAndToolHaveNoEffectTurnsRemaining:0}});
const hand=["Float Stone BKT","Iono PAL","Mysterious Treasure FLI","Hisuian Heavy Ball ASR","Mysterious Treasure FLI"];
const fixture=(seat,bench,ownHand=hand)=>({actorSeat:seat,turnSeat:seat,globalTurn:2,phase:2,decisionKind:'owner-prompt',ownPublic:player(slot("Lillie's Clefairy ex JTG"),bench),opponentPublic:player(slot('Bunnelby PRC'),[null,null,null,null,null]),ownHand,ownTurnResources:{}});
const policy=(m,seat)=>m.createPolicy({role:'candidate',seat,policyVersion:m.POLICY_VERSION,config:{schema:m.PROFILE_SCHEMA,profileId:'hood-shield-shadow-rider-v1',deckSha256:m.PROFILE_DECKS['hood-shield-shadow-rider-v1']}});
const prompt=seat=>({actingSeat:seat,promptType:'ChooseCardsPrompt',source:{classification:'actor-choice',sourceKind:'card-effect',sourcePrinting:'Fog Crystal CRE',effectName:'Fog Crystal'},publicMetadata:{selectionType:'card-combination',ownerSeat:'actor',sourceZone:'deck',isOwnerVisible:true,minimumCount:1,maximumCount:1},choices:[['v','Shadow Rider Calyrex V CRE'],['p','Psychic Energy SVE']].map(([token,printing])=>({token,printing,kind:'card',publicMetadata:{ownerSeat:'actor',isOwnerVisible:true,sourceZone:'deck'}}))});
for(const seat of [0,1]){
  test('second Fog Crystal chooses first held engine fuel rather than second empty Basic, seat '+seat,()=>{
    const observation=fixture(seat,[slot('Shadow Rider Calyrex V CRE'),null,null,null,null]);
    const req={role:'candidate',seat,observation,prompt:prompt(seat)};
    assert.deepEqual(policy(baseline,seat).decide(req),{kind:'select-choices',tokens:['v']});
    assert.deepEqual(policy(variant,seat).decide(req),{kind:'select-choices',tokens:['p']});
  });
  test('first Fog Crystal still gets engine Basic, seat '+seat,()=>{
    const req={role:'candidate',seat,observation:fixture(seat,Array(5).fill(null)),prompt:prompt(seat)};
    assert.deepEqual(policy(variant,seat).decide(req),{kind:'select-choices',tokens:['v']});
  });
  test('when fuel is already held, second independent Basic is useful, seat '+seat,()=>{
    const req={role:'candidate',seat,observation:fixture(seat,[slot('Shadow Rider Calyrex V CRE'),null,null,null,null],[...hand,'Psychic Energy SVE']),prompt:prompt(seat)};
    assert.deepEqual(policy(variant,seat).decide(req),{kind:'select-choices',tokens:['v']});
  });
}
