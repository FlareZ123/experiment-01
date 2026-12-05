'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {firstAttackRedirect}=require('../simulation/twinleaf/2026-11/agent31-first-attack-denial.cjs');
const state={turn:2,action:'PlayCardAction',card:'Psychic Energy',active:'Shadow Rider Calyrex V CRE',target:"Lillie's Clefairy ex JTG",activeP:0,targetP:0,backupV:true,manual:true,stadium:'',valleyAccessible:false,extraAttachment:false,dragonMissing:[2],otherReady:false};
test('going second, unpayable Rondo versus payable Shadow Mist',()=>{
 assert.equal(firstAttackRedirect(state),true);
 for(const patch of [{turn:1},{turn:3},{action:'AttackAction'},{card:'Grass Energy'},{active:'Girafarig LOT'},{target:'Shadow Rider Calyrex V CRE'},{activeP:1},{targetP:1},{backupV:false},{manual:false},{stadium:'Dimension Valley'},{stadium:'Wondrous Labyrinth Prism Star'},{valleyAccessible:true},{extraAttachment:true},{dragonMissing:[]},{dragonMissing:[0,2]},{otherReady:true}])
  assert.equal(firstAttackRedirect({...state,...patch}),false,JSON.stringify(patch));
});

test('v2 rejects a one-energy deficit that Shadow Mist cannot cover',()=>{
 assert.equal(firstAttackRedirect({...state,dragonMissing:[2]},2),true);
 assert.equal(firstAttackRedirect({...state,dragonMissing:[1,3]},2),false);
 assert.equal(firstAttackRedirect({...state,dragonMissing:[1]},2),false);
 assert.equal(firstAttackRedirect({...state,dragonMissing:[2,2]},2),true);
});
