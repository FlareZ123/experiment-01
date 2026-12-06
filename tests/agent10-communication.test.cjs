'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {exchangePlan}=require('../simulation/twinleaf/2026-11/agent10-communication.cjs');
const x={turn:2,freeBench:true,hostCount:0,heldV:false,itemLocked:false,heldCommunication:true,heldVMAX:true};
test('stranded evolution can become a Basic',()=>a.deepEqual(exchangePlan(x),{returnName:'Shadow Rider Calyrex VMAX',targetName:'Shadow Rider Calyrex V'}));
test('do not sacrifice live evolution or invent a search',()=>{for(const y of [{hostCount:1},{heldV:true},{itemLocked:true},{heldVMAX:false},{heldCommunication:false},{freeBench:false},{turn:6}])a.equal(exchangePlan({...x,...y}),null);});

test('already selected native Communication root is recognized',()=>{const {isExchangeRoot}=require('../simulation/twinleaf/2026-11/agent10-communication.cjs');class Play{constructor(i){this.handIndex=i;}}const cards=[{name:'Psychic Energy'},{name:'Pokémon Communication'},{name:'Pokemon Communication'},{fullName:'Pokemon Communication TEU'}];a.equal(isExchangeRoot(new Play(0),cards,Play),false);for(let i=1;i<=3;i++)a.equal(isExchangeRoot(new Play(i),cards,Play),true);a.equal(isExchangeRoot({handIndex:1},cards,Play),false);});
