'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {refillOptions,chooseDiscardCards,recoveryOrder}=require('../simulation/twinleaf/2026-11/agent48-wall-recursion-v18.cjs');
const base={deck:10,hand:6,prizes:6,oppHand:5,oppPrizes:3,discardEnergy:4,discardPokemon:3,held:[],discard:[],closed:true};
test('Brock recycles at most six, preferentially over low hand shuffle',()=>{assert.equal(refillOptions({...base,held:["Brock's Grit","Lillie's Determination"]}).gain,6);assert.equal(refillOptions({...base,deck:21,held:["Brock's Grit"]}),null)});
test('Tate and Liza gives strictly better hand refill than eight-card Lillie when 6 prizes remain',()=>{assert.deepEqual(refillOptions({...base,hand:12,held:["Tate & Liza","Lillie's Determination"]}),{name:"Tate & Liza",gain:6})});
test('Lusamine begins before critical mill turn and prioritizes Brock',()=>{assert.equal(refillOptions({...base,held:["Lusamine"],discard:["Brock's Grit","Lusamine"]}).wanted[0],"Brock's Grit");assert.equal(refillOptions({...base,deck:2,held:["Lusamine"],discard:["Brock's Grit"]}),null)});
test('choose legal exact selection even if partial candidate lists rejected',()=>{const cs=Array.from({length:7},(_,i)=>i);assert.deepEqual(chooseDiscardCards(cs,x=>x.length===6),[0,1,2,3,4,5]);assert.deepEqual(chooseDiscardCards(cs,x=>x.length===4),[0,1,2,3])});
test('recover named card plus other Lusamine without selecting same physical object twice',()=>{const a={name:"Brock's Grit"},b={name:"Lusamine"},c={name:"Arven"};assert.deepEqual(recoveryOrder([c,b,a],["Brock's Grit","Lusamine"],x=>x.length===2&&x[0]!==x[1]),[a,b])});
