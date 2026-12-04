'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {RAPID,JET,energyUnits,projection,ready,shouldDeploy}=require('../simulation/twinleaf/2026-11/agent31-two-psychic.cjs');
test('DDE units, Temple, and ordinary energy',()=>{
 assert.equal(energyUnits(['Double Dragon Energy','Grass Energy']),3);
 assert.equal(energyUnits(['Double Dragon Energy','Grass Energy'],true),2);
 assert.equal(energyUnits(['Grass Energy','Fire Energy']),2);
});
test('Rapidash and Jet Assault require distinct conditions',()=>{
 const r={remaining:280,fairy:true};
 assert.equal(projection({...r,name:RAPID,units:3}).damage,300);
 assert.equal(projection({...r,name:RAPID,units:2}).lethal,false);
 assert.equal(projection({...r,name:JET,moved:true}).damage,280);
 assert.equal(projection({...r,name:JET,moved:false}).damage,120);
 assert.equal(projection({...r,name:JET,moved:true,reduction:10}).lethal,false);
 assert.equal(projection({...r,name:JET,moved:true,prevented:true}),null);
 assert.equal(projection({...r,name:RAPID,units:3,fairy:false}),null);
});
test('two actual Psychic and legal movement, not nominal access',()=>{
 const q={energy:1,manual:true,energyHeld:true,canPivot:true,active:false,labyrinth:false};
 assert.equal(ready(q),true);
 assert.equal(ready({...q,energy:0}),false);
 assert.equal(ready({...q,canPivot:false}),false);
 assert.equal(ready({...q,manual:false}),false);
 assert.equal(ready({...q,labyrinth:true}),false);
 assert.equal(ready({...q,energy:2,manual:false}),true);
});
test('new Basic only with a real acceleration route',()=>{
 const q={turn:2,dragon:true,fairy:true,freeBench:true,heldEnergy:true,elixir:true,itemLock:false,manual:true,hasTech:false,alreadyLethal:false,labyrinth:false};
 assert.equal(shouldDeploy(q),true);
 for(const k of ['dragon','fairy','freeBench','heldEnergy','elixir','manual'])assert.equal(shouldDeploy({...q,[k]:false}),false,k);
 for(const k of ['itemLock','hasTech','alreadyLethal','labyrinth'])assert.equal(shouldDeploy({...q,[k]:true}),false,k);
 assert.equal(shouldDeploy({...q,turn:5}),false);
});
