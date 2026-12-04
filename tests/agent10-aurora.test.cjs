'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {A,CLEF,GLASS,VALLEY,LASER,laserDamage,chooseLaserTarget,laserNeed,canFund,entryCost,installAurora}=require('../simulation/twinleaf/2026-11/agent10-aurora.cjs');
test('Psylaser active Fairy Zone and Glasses use exact breakpoint; bench never weakness',()=>{
 const x={active:true,dragon:true,fairy:true};
 assert.equal(laserDamage(x),240);assert.equal(laserDamage({...x,glasses:true}),360);
 assert.equal(laserDamage({...x,glasses:true,reduction:80}),280);
 assert.equal(laserDamage({...x,glasses:true,prevented:true}),0);
 assert.equal(laserDamage({...x,active:false,glasses:true}),120);
 assert.equal(laserDamage({...x,glasses:true,noWeakness:true}),120);
});
test('target selection preserves Glasses and respects defenses and prize payoff',()=>{
 const base={active:true,dragon:true,remaining:220,prizes:2,index:-1,energy:2};
 assert.equal(chooseLaserTarget([base],{fairy:true,canGlass:true}).needsGlass,false);
 assert.equal(chooseLaserTarget([{...base,remaining:280}],{fairy:true,canGlass:true}).needsGlass,true);
 assert.equal(chooseLaserTarget([{...base,remaining:280,prevented:true}],{fairy:true,canGlass:true}),null);
 assert.equal(chooseLaserTarget([{...base,prizes:1}],{fairy:true}),null);
 assert.equal(chooseLaserTarget([{...base,active:false,remaining:220}],{fairy:true,canGlass:true}),null);
});
test('entry charge uses real held Energy, including manual and valley cost',()=>{
 assert.equal(laserNeed(VALLEY),2);assert.equal(laserNeed(''),3);
 assert.equal(canFund({held:2,entry:true,manual:false,need:2}),true);
 assert.equal(canFund({held:2,entry:true,manual:true,need:3}),false);
 assert.equal(canFund({held:3,entry:true,manual:true,need:3}),true);
 assert.equal(canFund({held:3,entry:false,manual:true,need:3}),false);
 assert.equal(canFund({already:2,held:1,manual:true,need:3}),true);
 assert.equal(entryCost([{name:'Psychic Energy'},{name:'Psychic Energy'}],2),null);
});
class PassTurnAction{}
class AttackAction{constructor(id,name){Object.assign(this,{id,name})}}
class PlayCardAction{constructor(id,handIndex,target){Object.assign(this,{id,handIndex,target})}}
class RetreatAction{constructor(id,index){Object.assign(this,{id,index})}}
class ResolvePromptAction{constructor(id,result){Object.assign(this,{id,result})}}
class ChooseCardsPrompt{} class ChoosePokemonPrompt{} class AttachEnergyPrompt{} class ConfirmPrompt{}
const PlayerType={BOTTOM_PLAYER:2,TOP_PLAYER:1,ANY:0},SlotType={ACTIVE:0,BENCH:2,BOARD:1};
const deps={PlayCardAction,PlayerType,SlotType,AttackAction,RetreatAction,ResolvePromptAction,ChooseCardsPrompt,ChoosePokemonPrompt,AttachEnergyPrompt,ConfirmPrompt,GamePhase:{PLAYER_TURN:3},GameMessage:{CHOOSE_CARD_TO_HAND:9,CHOOSE_CARD_TO_DISCARD:10,WANT_TO_USE_ABILITY:11},Stage:{BASIC:0},StateUtils:{getStadiumCard:s=>s.stadium},toolCards:x=>x.tools??[]};
const card=(fullName,name=fullName.replace(/ [A-Z]{3}$/,''))=>({name,fullName,stage:0,hp:120,retreat:[0]});
const penergy=()=>card('Psychic Energy CRE');
const row=(name='',energies=[],tools=[],hp=120)=>({cards:name?[card(name)]:[],getPokemonCard:()=>name?{...card(name),hp}:undefined,energies:{cards:energies},tools});
const list=cards=>({cards});
function state(seat,active,bench,hand=[],opponent='Regidrago V SIT',hp=220){
 const p={id:seat===0?101:202,active,bench:[...bench,...Array.from({length:5-bench.length},()=>row())],hand:list(hand),deck:list([card(A)]),discard:list([]),energyPlayedTurn:0,retreatedTurn:0};
 const o={id:seat===0?202:101,active:row(opponent,[],[],hp),bench:[]};
 return {s:{turn:2,players:seat===0?[p,o]:[o,p],activePlayer:seat,phase:3,prompts:[],stadium:{name:VALLEY}},p,o};
}
for(const seat of [0,1]){
 test('deploy with two real hand Energy and active KO, then resolve entry prompt, seat '+seat,()=>{
  const {s,p}=state(seat,row('Girafarig LOT',[],[{name:'Float Stone'}]),[row(CLEF)],[card(A),penergy(),penergy()]);
  const ai={decodeNextAction:()=>new PassTurnAction(),isValidAction:()=>true};
  installAurora(ai,seat,{deps});
  const a=ai.decodeNextAction(s);assert.equal(a.handIndex,0);assert.equal(a.target.slot,SlotType.BENCH);
  const newIndex=a.target.index;p.bench[newIndex]=row(A);p.hand.cards.shift();
  const q=Object.assign(new AttachEnergyPrompt(),{id:7,playerId:p.id,cardList:p.hand,validate:xs=>xs.length===2&&xs.every(x=>x.to.index===newIndex)});
  s.prompts=[q];const b=ai.decodeNextAction(s);assert.equal(b.result.length,2);
  assert.equal(new Set(b.result.map(x=>x.card)).size,2);
 });
 test('actual active Articuno with Glasses chooses validated active target, seat '+seat,()=>{
  const {s,p,o}=state(seat,row(A,[penergy(),penergy()],[{name:GLASS}]),[row(CLEF)],[],'Regidrago VSTAR SIT',280);
  const ai={decodeNextAction:()=>new PassTurnAction(),isValidAction:()=>true};
  const audit=installAurora(ai,seat,{deps});
  const a=ai.decodeNextAction(s);assert.equal(a.name,LASER);
  const q=Object.assign(new ChoosePokemonPrompt(),{id:8,playerId:p.id,playerType:PlayerType.TOP_PLAYER,slots:[SlotType.ACTIVE],validate:xs=>xs.length===1&&xs[0]===o.active});
  s.prompts=[q];assert.equal(ai.decodeNextAction(s).result[0],o.active);assert.equal(audit.at(-1).expectedDamage,360);
 });
 test('do not commit if native defense prevents the Basic attack, seat '+seat,()=>{
  const {s,p,o}=state(seat,row(A,[penergy(),penergy()],[{name:GLASS}]),[row(CLEF)],[],'Regidrago VSTAR SIT',280);
  o.active.preventDamageNextTurn={sourceStage:0};
  const pass=new PassTurnAction(),ai={decodeNextAction:()=>pass,isValidAction:()=>true};
  installAurora(ai,seat,{deps});assert.equal(ai.decodeNextAction(s),pass);
 });
}
