'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const m=require('../../simulation/evaluation/2026-12/agent21-hood-shield-opening-fuel-policy.cjs');
const config={schema:m.PROFILE_SCHEMA,profileId:'hood-shield-shadow-rider-v1',deckSha256:m.PROFILE_DECKS['hood-shield-shadow-rider-v1']};
function choose(seat,turnSeat,guard,held,active=null){
  const worker=m.createPolicy({role:'candidate',seat,policyVersion:m.POLICY_VERSION,config:guard?{...config,setupGuard:guard}:config});
  const hand=[...held,...Array(Math.max(0,7-held.length)).fill('Psychic Energy SVE')];
  const choices=held.map((printing,i)=>({kind:'card',token:'t'+i,printing,label:printing,publicMetadata:{selectionIndex:i,sourceZone:'hand',ownerSeat:'actor',isOwnerVisible:true,selectedCount:1}}));
  if(active)choices.push({kind:'empty-selection',token:'empty',label:'Choose no items'});
  const blank={active:null,bench:Array(5).fill(null),stadium:[],discard:[],lostZone:[],deckCount:53,handCount:7,prizeCount:6};
  const req={role:'candidate',seat,observation:{actorSeat:seat,turnSeat,phase:1,decisionKind:'owner-prompt',globalTurn:0,ownHand:hand,ownPublic:{...blank,active:active?{printing:active}:null},opponentPublic:blank,ownTurnResources:{}},prompt:{actingSeat:seat,promptType:'ChooseCardsPrompt',description:'CHOOSE_STARTING_POKEMONS',source:{classification:'actor-choice',sourceKind:'engine',sourcePrinting:null,effectName:'CHOOSE_STARTING_POKEMONS'},publicMetadata:{selectionType:'card-combination',sourceZone:'hand',ownerSeat:'actor',isOwnerVisible:true,isSecret:false,allowCancel:false,minimumCount:active?0:1,maximumCount:active?5:6},choices}};
  const d=worker.decide(req);
  if(d.kind==='select-choice'&&d.token==='empty')return [];
  assert.equal(d.kind,'select-choices',JSON.stringify(d));
  return d.tokens.map(t=>held[Number(t.slice(1))]);
}
for(const seat of [0,1]){
 const c="Lillie's Clefairy ex JTG",d='Dialga-GX UPR',l='Tapu Lele-GX GRI',r='Radiant Eternatus CRZ',g='Girafarig LOT',v='Shadow Rider Calyrex V CRE';
 test('seat '+seat+' backup without lost entry trigger',()=>{
   assert.deepEqual(choose(seat,1-seat,null,[c,d]),[c]);
   assert.deepEqual(choose(seat,1-seat,'non-trigger',[c,d]),[c,d]);
   assert.deepEqual(choose(seat,1-seat,'all-backups',[c,d]),[c,d]);
   assert.deepEqual(choose(seat,seat,'all-backups',[c,d]),[c]);
 });
 test('seat '+seat+' optional trigger sacrifice, only if no safe backup',()=>{
   assert.deepEqual(choose(seat,1-seat,'non-trigger',[c,r]),[c]);
   assert.deepEqual(choose(seat,1-seat,'all-backups',[c,r]),[c,r]);
   assert.deepEqual(choose(seat,1-seat,'all-backups',[c,l,r]),[c,l]);
   assert.deepEqual(choose(seat,1-seat,'all-backups',[g,l,d]),[g,d]);
   assert.deepEqual(choose(seat,1-seat,'all-backups',[v,c,r]),[v,c]);
 });
 test('seat '+seat+' post-bonus setup uses new legal Basic before play',()=>{
   assert.deepEqual(choose(seat,1-seat,'non-trigger',[d],c),[d]);
   assert.deepEqual(choose(seat,seat,'non-trigger',[d],c),[]);
   assert.deepEqual(choose(seat,null,'all-backups',[r],c),[r]);
 });
}
