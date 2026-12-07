'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {missingAxes,boxCanClose,protectCosts,targetBlocked}=require('../simulation/twinleaf/2026-12/agent13-fast-fang.cjs');
const S='Salvatore',L='Hypnotoxic Laser',F='Ignition Energy';
test('immediate line needs all axes and actual pivot',()=>{
 assert.deepEqual(missingAxes({activeRat:true,hand:[S,L,F]}),[]);
 assert.deepEqual(missingAxes({activeRat:true,hand:[S,F]}),['poison']);
 assert.deepEqual(missingAxes({benchRat:true,hand:[S,L,F]}),['pivot']);
 assert.deepEqual(missingAxes({benchRat:true,hand:[S,L,F,'Switch']}),[]);
 assert.equal(boxCanClose(['poison','supporter','pivot']),true);assert.equal(boxCanClose(['fuel']),false);
});
test('secret box cost protects distinct physical axes',()=>{
 const h=[S,L,F,'Secret Box','Machoke','Mightyena','Alolan Raticate'].map(name=>({name}));
 const a=protectCosts(h,h[3],{activeRat:true},3);assert.equal(a.length,3);assert.ok(a.every(c=>![S,L,F].includes(c.name)));
 assert.equal(protectCosts(h.slice(0,6),h[3],{activeRat:true},3),null);
});
test('attack-effect and poison barriers veto acceleration',()=>{
 assert.ok(targetBlocked({energy:['Mist Energy']}));assert.ok(targetBlocked({tools:['Big Parasol']}));assert.equal(targetBlocked({tools:['Big Parasol'],stadium:'Jamming Tower'}),false);assert.ok(targetBlocked({espeon:true,energy:[F]}));assert.equal(targetBlocked({}),false);
});
