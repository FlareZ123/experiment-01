'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {resolveDiscardEnergyPromptFallback}=require('../simulation/twinleaf/discard-energy-prompt-resolver.cjs');
const {validDiscardEnergyPromptResult,assertValidPromptAction}=
  require('../simulation/twinleaf/prompt-integrity.cjs');

class ResolvePromptAction{
  constructor(id,result){this.id=id;this.result=result;}
}
class DiscardEnergyPrompt{
  constructor(){
    this.id=7;this.playerId=202;this.playerType=2;this.slots=[0,1];
    this.filter={superType:3,energyType:0};
    this.options={allowCancel:false,min:0,max:5,blockedFrom:[],blockedMap:[]};
    this.result=undefined;
  }
  getPerspectivePlayerId(){return this.playerId;}
}
function list(cards){
  return {cards,filter(filter){
    return cards.filter(card=>Object.entries(filter??{}).every(([key,value])=>card[key]===value));
  }};
}
function player(id,activeCards,benchCards=[]){
  const value={id,active:list(activeCards),bench:benchCards.map(list)};
  value.forEachPokemon=(side,callback)=>{
    callback(value.active,value.active.cards[0],{player:side,slot:0,index:0});
    value.bench.forEach((source,index)=>
      callback(source,source.cards[0],{player:side,slot:1,index}));
  };
  return value;
}
function fixture(targetHp=90){
  const owner=player(202,[
    {name:'Raging Bolt ex',superType:1,hp:240},
    {name:'Lightning Energy',superType:3,energyType:0},
    {name:'Fighting Energy',superType:3,energyType:0}
  ],[[
    {name:'Machop',superType:1,hp:70},
    {name:'Fire Energy',superType:3,energyType:0},
    {name:'Water Energy',superType:3,energyType:0},
    {name:'Psychic Energy',superType:3,energyType:0}
  ]]);
  const opponent=player(101,[
    {name:'Alolan Raticate',superType:1,hp:targetHp}
  ]);
  const state={players:[opponent,owner]};
  const prompt=new DiscardEnergyPrompt();
  state.prompts=[prompt];
  return {state,prompt,owner,opponent};
}

test('Raging Bolt fallback discards the minimum Basic Energy needed for a KO from the Bench first',()=>{
  const {state,prompt}=fixture(90);
  const resolved=resolveDiscardEnergyPromptFallback(state,prompt);
  assert.equal(resolved.strategy,'raging-bolt-bellowing-thunder');
  assert.equal(resolved.selectedCount,2);
  assert.equal(resolved.targetHp,90);
  assert.deepEqual(resolved.result,[
    {from:{player:2,slot:1,index:0},index:1},
    {from:{player:2,slot:1,index:0},index:2}
  ]);
  assert.equal(validDiscardEnergyPromptResult(state,prompt,resolved.result),true);
  assert.doesNotThrow(()=>assertValidPromptAction(state,new ResolvePromptAction(7,resolved.result)));
});

test('Raging Bolt fallback spends additional Energy only when needed for the KO threshold',()=>{
  const {state,prompt}=fixture(240);
  const resolved=resolveDiscardEnergyPromptFallback(state,prompt);
  assert.equal(resolved.selectedCount,4);
  assert.equal(resolved.result.filter(x=>x.from.slot===1).length,3);
  assert.equal(resolved.result.filter(x=>x.from.slot===0).length,1);
});

test('generic optional discard fallback preserves Energy while mandatory prompts satisfy their minimum',()=>{
  const {state,prompt}=fixture(90);
  state.players[1].active.cards[0].name='Other Attacker';
  assert.deepEqual(resolveDiscardEnergyPromptFallback(state,prompt).result,[]);
  prompt.options.min=1;
  assert.equal(resolveDiscardEnergyPromptFallback(state,prompt).selectedCount,1);
});

test('discard-energy validator accepts zero for min-zero and rejects cancellation when disallowed',()=>{
  const {state,prompt}=fixture(90);
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[]),true);
  assert.equal(validDiscardEnergyPromptResult(state,prompt,null),false);
  assert.throws(()=>assertValidPromptAction(state,new ResolvePromptAction(7,null)),/invalid result/);
  assert.doesNotThrow(()=>assertValidPromptAction(state,new ResolvePromptAction(7,[])));
});

test('discard-energy validator rejects duplicate, blocked, non-energy and out-of-range selections',()=>{
  const {state,prompt,owner}=fixture(90);
  // Match native numeric superType / energyType; a special Energy is not Basic.
  owner.bench[0].cards.push({name:'Double Colorless Energy',superType:3,energyType:1});
  const target={player:2,slot:1,index:0};
  const valid={from:target,index:1};
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[valid]),true);
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[valid,valid]),false);
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[{from:target,index:0}]),false);
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[{from:target,index:4}]),false);
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[{from:target,index:99}]),false);
  prompt.options.blockedMap=[{source:target,blocked:[1]}];
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[valid]),false);
  prompt.options.blockedMap=[];
  prompt.options.blockedFrom=[target];
  assert.equal(validDiscardEnergyPromptResult(state,prompt,[valid]),false);
});
