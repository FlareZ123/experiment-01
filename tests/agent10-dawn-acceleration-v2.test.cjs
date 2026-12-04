'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Z,C,V,MAX,CLEF,ROAR,GLOW}=require('../simulation/twinleaf/2026-11/agent10-dawn-acceleration.cjs');
const {targetV2,treasureDiscard,reserveGlow,installDawnV2}=require('../simulation/twinleaf/2026-11/agent10-dawn-acceleration-v2.cjs');
test('Zacian can power its own Storm Slash without seeing a Regidrago',()=>{
 assert.equal(targetV2([{name:Z,energy:1,index:0,active:true}],{kind:'roar'}).name,Z);
 assert.equal(targetV2([{name:Z,energy:2,index:0},{name:CLEF,energy:2,index:1}],{kind:'roar',stadium:'Dimension Valley',dragon:true}).gain,1);
});
test('Cresselia reserves a live manual only when a useful recipient and pivot exist',()=>{
 const q={turn:2,dragon:true,receiverGain:3,activeCresselia:false,manualLive:true,heldEnergy:true,cresseliaEnergy:0,pivotLive:true,readyAttack:false,shadowMistLive:false,action:'manual'};
 assert.equal(reserveGlow(q),true);
 assert.equal(reserveGlow({...q,action:'search'}),true);
 assert.equal(reserveGlow({...q,receiverGain:1}),false);
 assert.equal(reserveGlow({...q,activeCresselia:true,receiverGain:1,pivotLive:false}),true);
 for(const k of ['readyAttack','shadowMistLive'])assert.equal(reserveGlow({...q,[k]:true}),false,k);
 for(const k of ['dragon','manualLive','heldEnergy','pivotLive'])assert.equal(reserveGlow({...q,[k]:false}),false,k);
});
test('Treasure preserves current and future manual fuel',()=>{
 const e=()=>({name:'Psychic Energy'}),a=e(),b=e(),c=e();
 assert.equal(treasureDiscard([a,b],{manualLive:true}),null);
 assert.equal(treasureDiscard([a,b,c],{manualLive:true}),a);
 assert.equal(treasureDiscard([a],{manualLive:false}),null);
 assert.equal(treasureDiscard([a,b],{manualLive:false}),a);
});
class PassTurnAction{}
class AttackAction{constructor(id,name){Object.assign(this,{id,name})}}
class UseAbilityAction{constructor(id,name,target){Object.assign(this,{id,name,target})}}
class PlayCardAction{constructor(id,handIndex,target){Object.assign(this,{id,handIndex,target})}}
class RetreatAction{constructor(id,index){Object.assign(this,{id,index})}}
class ResolvePromptAction{constructor(id,result){Object.assign(this,{id,result})}}
class ChooseCardsPrompt{}
class ChoosePokemonPrompt{}
class AttachEnergyPrompt{}
const PlayerType={BOTTOM_PLAYER:0,ANY:2},SlotType={ACTIVE:0,BENCH:1,BOARD:2};
const deps={PlayCardAction,PlayerType,SlotType,AttackAction,RetreatAction,UseAbilityAction,ResolvePromptAction,
 ChooseCardsPrompt,ChoosePokemonPrompt,AttachEnergyPrompt,GamePhase:{PLAYER_TURN:1},
 GameMessage:{CHOOSE_CARD_TO_HAND:9,CHOOSE_CARD_TO_DISCARD:10},StateUtils:{getStadiumCard:s=>s.stadium},toolCards:x=>x.tools??[]};
const energy=()=>({name:'Psychic Energy',fullName:'Psychic Energy CRE'});
const card=(fullName,name=fullName.replace(/ [A-Z]{3}$/,''))=>({name,fullName});
const row=(name='',energies=[],tools=[])=>({cards:name?[card(name)]:[],getPokemonCard:()=>name?card(name):undefined,energies:{cards:energies},tools});
const list=cards=>({cards});
function state(seat,turn,active,bench,hand=[],opponent='Regidrago V SIT'){
 const p={id:seat===0?101:202,active,bench:[...bench,...Array.from({length:5-bench.length},()=>row())],
  hand:list(hand),deck:list([energy(),energy(),energy(),card(Z),card(C),{name:'Iono'}]),discard:list([]),lostzone:list([]),energyPlayedTurn:0,retreatedTurn:0};
 const o={id:seat===0?202:101,active:row(opponent),bench:[]};
 return {s:{turn,players:seat===0?[p,o]:[o,p],activePlayer:seat,phase:1,prompts:[]},p,o};
}
for(const seat of [0,1]){
 test('existing Zacian with no revealed Drago uses Roar at pass, seat '+seat,()=>{
  const ai={decodeNextAction:()=>new PassTurnAction(),isValidAction:()=>true,tactics:[]};
  const {s,p}=state(seat,1,row(Z),[],[],'Dialga-GX UPR');
  installDawnV2(ai,seat,{zacian:true,deps});
  assert.equal(ai.decodeNextAction(s).name,ROAR);
  const q=Object.assign(new AttachEnergyPrompt(),{id:7,playerId:p.id,cardList:p.deck,validate:xs=>xs.length===1&&xs[0].to.slot===SlotType.ACTIVE});
  s.prompts=[q];assert.equal(ai.decodeNextAction(s).result.length,1);
 });
 test('reserve manual on active Cresselia before generic Clefairy attachment, seat '+seat,()=>{
  const {s,p}=state(seat,2,row(C),[row(V),row(CLEF)],[energy()]);
  const baseline=new PlayCardAction(p.id,0,{player:0,slot:1,index:1});
  const ai={decodeNextAction:()=>baseline,isValidAction:()=>true,tactics:[]};
  installDawnV2(ai,seat,{cresselia:true,deps});
  const a=ai.decodeNextAction(s);assert.equal(a.target.slot,SlotType.ACTIVE);
 });
 test('reserve Cresselia search while manual and free pivot are live, seat '+seat,()=>{
  const fog=card('Fog Crystal CRE'),{s,p}=state(seat,2,row('Girafarig LOT',[],[{name:'Float Stone'}]),[row(V)],[energy(),fog]);
  const ai={decodeNextAction:()=>new PlayCardAction(p.id,0,{player:0,slot:1,index:0}),isValidAction:()=>true,tactics:[]};
  installDawnV2(ai,seat,{cresselia:true,deps});
  const a=ai.decodeNextAction(s);assert.equal(a.handIndex,1);
  const q=Object.assign(new ChooseCardsPrompt(),{id:5,playerId:p.id,cards:p.deck,message:9,validate:xs=>xs.length===1});
  s.prompts=[q];assert.equal(ai.decodeNextAction(s).result[0].fullName,C);
 });
 test('do not steal active Shadow Mist manual, seat '+seat,()=>{
  const {s,p}=state(seat,2,row(V),[row(C)],[energy()]);
  const baseline=new PlayCardAction(p.id,0,{player:0,slot:0,index:0});
  const ai={decodeNextAction:()=>baseline,isValidAction:()=>true,tactics:[]};
  installDawnV2(ai,seat,{cresselia:true,deps});
  assert.equal(ai.decodeNextAction(s),baseline);
 });
}
