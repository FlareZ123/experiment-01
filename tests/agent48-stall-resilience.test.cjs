'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {controlSeen,projectedDeck,refillChoice,suppressDraw,allowDoor}=require('../simulation/twinleaf/2026-11/agent48-stall-resilience.cjs');

test('refill arithmetic pays the Supporter before shuffle and draw',()=>{
  assert.equal(projectedDeck({deck:4,hand:13,prizes:6,kind:"Lillie's Determination"}),8);
  assert.equal(projectedDeck({deck:4,hand:13,prizes:2,kind:"Iono"}),14);
  assert.equal(projectedDeck({deck:1,hand:2,prizes:6,kind:"Lillie's Determination"}),0);
});
test('recover a materially stronger refill only if VS is usable',()=>{
 const x={deck:4,hand:13,prizes:2,held:["Lillie's Determination"],discard:["Iono"]};
 assert.equal(refillChoice({...x,canRecover:true}).source,'VS Seeker');
 assert.equal(refillChoice({...x,canRecover:false}).name,"Lillie's Determination");
 assert.equal(refillChoice({...x,deck:9,canRecover:true}),null);
});
test('do not mistake thin-deck refresh for refill',()=>{
 assert.equal(refillChoice({deck:1,hand:2,prizes:6,held:["Lillie's Determination","Iono"],discard:[],canRecover:false}),null);
 assert.equal(suppressDraw({deck:4,hand:4,prizes:6,kind:"Lillie's Determination"}),true);
 assert.equal(suppressDraw({deck:4,hand:13,prizes:2,kind:"Iono"}),false);
});
test('only visible control changes Door floor; discard recognition is public',()=>{
 const player={id:1};
 const o={id:2,active:{getPokemonCard:()=>({fullName:'Regidrago VSTAR SIT'})},bench:[],discard:{cards:[]}};
 assert.equal(controlSeen({players:[player,o]},player),false);
 o.discard.cards.push({fullName:'Snorlax PGO'});
 assert.equal(controlSeen({players:[player,o]},player),true);
 assert.equal(allowDoor({deck:5,control:true}),false);
 assert.equal(allowDoor({deck:6,control:true}),true);
 assert.equal(allowDoor({deck:1,control:false}),true);
});
