'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {deployment,threat}=require('../../simulation/twinleaf/2026-11/agent45-hand-block.cjs');
const base={enemy:['Regidrago V'],energy:[],turn:1,barb:false,bin:false,core:true,max:false,free:2,heldBin:true,heldBarb:false,heldShake:true,stadiumOwn:true,heldStadium:false,blocked:false};
test('early deployment preserves engine slot',()=>{assert.equal(deployment(base),'bench');assert.equal(deployment({...base,free:1}),null);assert.equal(deployment({...base,core:false}),null);});
test('lock is not forced into public suppression or basic-only threat',()=>{assert.equal(deployment({...base,blocked:true}),null);assert.equal(deployment({...base,enemy:['Mega Absol ex'],energy:['Darkness Energy']}),null);assert.equal(threat(['Mega Absol ex'],['Double Dragon Energy']),true);});
test('evolution and ownership gates',()=>{assert.equal(deployment({...base,bin:true,heldBarb:true}),'evolve');assert.equal(deployment({...base,bin:true}),'shake');assert.equal(deployment({...base,bin:true,stadiumOwn:false}),null);assert.equal(deployment({...base,barb:true,stadiumOwn:false,heldStadium:true}),'stadium');assert.equal(deployment({...base,barb:true}),null);});
