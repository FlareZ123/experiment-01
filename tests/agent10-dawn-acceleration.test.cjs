'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const m=require('../simulation/twinleaf/2026-11/agent10-dawn-acceleration.cjs');
const {Z,C,V,MAX,CLEF,ROAR,GLOW,recipient,gate,chooseEnergySet,chooseAttach,installDawnAcceleration}=m;
test('energy goes to a viable early attack/engine target, not a support liability',()=>{
 const rows=[{name:Z,energy:0,index:0},{name:V,energy:0,index:1},{name:CLEF,energy:1,index:2}];
 assert.equal(recipient(rows,{kind:'glow',heldMax:true}).name,V);
 assert.equal(recipient([{name:V,energy:3,index:0},{name:CLEF,energy:1,index:1}],{kind:'roar'}).name,CLEF);
 assert.equal(recipient([{name:V,energy:2,index:0}],{kind:'roar',stadium:'Dimension Valley'}),null);
 assert.equal(recipient([{name:Z,energy:0,index:0}],{kind:'glow'}),null);
});
test('both first-turn modes are seat independent and preserve ordinary attacks',()=>{
 const q={turn:1,kind:'roar',visibleDrago:true,action:'PassTurnAction',hasReceiver:true,possibleEnergy:1,deckSize:40};
 assert.equal(gate(q),true);
 assert.equal(gate({...q,turn:2}),false);
 assert.equal(gate({...q,turn:2,kind:'glow'}),true);
 assert.equal(gate({...q,turn:2,kind:'glow',action:'AttackAction'}),false);
 assert.equal(gate({...q,turn:2,kind:'glow',action:GLOW}),true);
 for(const k of ['visibleDrago','hasReceiver'])assert.equal(gate({...q,[k]:false}),false,k);
 assert.equal(gate({...q,possibleEnergy:0}),false);
});
test('only distinct offered Psychic cards and validated same-target attachment',()=>{
 const a={name:'Psychic Energy',id:1},b={name:'Psychic Energy',id:2},c={name:'Psychic Energy',id:3},n={name:'Fire Energy'};
 assert.deepEqual(chooseEnergySet([a,a,n,b,c],3,v=>v.length<=2),[a,b]);
 const t={slot:'BENCH',index:0};
 assert.deepEqual(chooseAttach([a,b,c,n],t,3,v=>v.length<=2),[{to:t,card:a},{to:t,card:b}]);
 assert.equal(chooseAttach([n],t,3,()=>true),undefined);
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
 GameMessage:{CHOOSE_CARD_TO_HAND:9},StateUtils:{getStadiumCard:s=>s.stadium},toolCards:()=>[]};
const energy=()=>({name:'Psychic Energy',fullName:'Psychic Energy CRE'});
const row=(name='',energies=[])=>({cards:name?[{fullName:name}]:[],getPokemonCard:()=>name?{fullName:name,name:name.replace(/ [A-Z]{3}$/,'')}:undefined,energies:{cards:energies}});
const list=cards=>({cards});
function state(seat,turn,active,bench,hand=[]){
 const p={id:seat===0?101:202,active,bench:[...bench,...Array.from({length:5-bench.length},()=>row())],
  hand:list(hand),deck:list([energy(),energy(),energy(),{name:'Iono'}]),discard:list([]),lostzone:list([]),energyPlayedTurn:0,retreatedTurn:0};
 const o={id:seat===0?202:101,active:row('Regidrago V SIT'),bench:[]};
 const players=seat===0?[p,o]:[o,p];
 return {s:{turn,players,activePlayer:seat,phase:1,prompts:[]},p,o};
}
for(const seat of [0,1]){
 test('Roar is invoked only at a pass boundary and resolves actual deck attachment, seat '+seat,()=>{
  const ai={decodeNextAction:()=>new PassTurnAction(),isValidAction:()=>true,tactics:[]};
  const {s,p}=state(seat,1,row(V),[row(Z)]);
  const audit=installDawnAcceleration(ai,seat,{zacian:true,deps});
  const a=ai.decodeNextAction(s);assert.equal(a.name,ROAR);
  const q=Object.assign(new AttachEnergyPrompt(),{id:7,playerId:p.id,cardList:p.deck,validate:xs=>xs.length===1&&xs[0].to.slot===SlotType.ACTIVE});
  s.prompts=[q];const b=ai.decodeNextAction(s);assert.equal(b.id,7);assert.equal(b.result.length,1);assert.equal(b.result[0].card,p.deck.cards[0]);
  assert.equal(audit.at(-1).why,'dawn-attach-choice');
 });
 test('Cresselia funds a benched V instead of replacing Shadow Mist, seat '+seat,()=>{
  let original=new PassTurnAction();
  const ai={decodeNextAction:()=>original,isValidAction:()=>true,tactics:[]};
  const {s,p}=state(seat,2,row(C,[energy()]),[row(V)]);
  installDawnAcceleration(ai,seat,{cresselia:true,deps});
  original=new AttackAction(p.id,'Shadow Mist');assert.equal(ai.decodeNextAction(s),original);
  original=new PassTurnAction();assert.equal(ai.decodeNextAction(s).name,GLOW);
  const q=Object.assign(new AttachEnergyPrompt(),{id:8,playerId:p.id,cardList:p.deck,validate:xs=>xs.length===3&&xs.every(x=>x.to.slot===SlotType.BENCH&&x.to.index===0)});
  s.prompts=[q];const b=ai.decodeNextAction(s);assert.equal(b.result.length,3);assert.equal(new Set(b.result.map(x=>x.card)).size,3);
 });
 test('native-invalid roots and unrelated prompts are not overridden, seat '+seat,()=>{
  const pass=new PassTurnAction(),ai={decodeNextAction:()=>pass,isValidAction:()=>false,tactics:[]};
  const {s,p}=state(seat,1,row(V),[row(Z)]);
  installDawnAcceleration(ai,seat,{zacian:true,deps});
  assert.equal(ai.decodeNextAction(s),pass);
  s.prompts=[Object.assign(new ChooseCardsPrompt(),{id:1,playerId:p.id,cards:p.deck,validate:()=>true})];
  assert.equal(ai.decodeNextAction(s),pass);
 });
}
