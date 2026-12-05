'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {damage,plan}=require('../../simulation/twinleaf/2026-11/agent45-rondo-breakpoint.cjs');
const CLEF="Lillie's Clefairy ex JTG",MAX='Shadow Rider Calyrex VMAX CRE';
const x={attacker:CLEF,ready:true,hp:280,bench:5,fieldEnergy:3,fairy:true,hood:false,glasses:false,space:1,heldBasic:1};
test('one additional bench body crosses exactly 280 HP',()=>{assert.equal(damage(x),240);assert.deepEqual(plan(x),{kind:'bench-gap',count:1,damage:280});assert.equal(plan({...x,space:0}),null);assert.equal(plan({...x,blocked:true}),null);assert.equal(plan({...x,hp:240}),null)});
test('strip Hood only if immediate attack converts',()=>{assert.equal(plan({...x,hood:true,blower:true,bench:6}).kind,'strip-hood');assert.equal(plan({...x,hood:true,blower:true,bench:4,space:0}),null)});
test('Glasses and held Clefairy correctly cross weakness threshold',()=>{assert.equal(damage({...x,glasses:true}),360);assert.equal(plan({...x,attacker:MAX,fieldEnergy:5,fairy:false,heldClef:true}).kind,'bench-clef');assert.equal(plan({...x,attacker:MAX,fieldEnergy:3,fairy:false,heldClef:true}),null)});
test('Fog only for one-body gap and no held basic',()=>{assert.equal(plan({...x,heldBasic:0,fog:true}).kind,'fog-gap');assert.equal(plan({...x,heldBasic:0,fog:true,bench:4}),null)});
