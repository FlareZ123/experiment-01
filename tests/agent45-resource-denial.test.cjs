'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {chooseDenial,dragoDeficit,thornsUnits}=require('../simulation/twinleaf/2026-11/agent45-resource-denial.cjs');
const own={vmax:1,psychicHand:2,rondoReady:true,fairyLive:true,rawRondo:180,activePsychic:2,activeRondoKO:false};
const dragon=(extra={})=>({index:0,active:true,name:'Regidrago VSTAR',hp:280,energies:['Double Dragon Energy','Grass Energy'],tools:[],...extra});
const view=(targets,extra={})=>({targets,own,stadium:'',...extra});
test('DDE removal imposes two additional missing colors on funded active Drago',()=>{
  assert.equal(dragoDeficit(['Double Dragon Energy','Grass Energy'],false),0);
  assert.equal(dragoDeficit(['Grass Energy'],false),2);
  assert.deepEqual(chooseDenial(view([dragon()])),{kind:'energy',index:0,card:'Double Dragon Energy',score:125,reason:'dragon-funding'});
});
test('single Faba prefers otherwise unsupported active attacker; Megaton removes multiple',()=>{
  const targets=[dragon({active:false,index:1}),dragon({active:true,index:0})];
  assert.equal(chooseDenial(view(targets)).index,0);
  assert.equal(chooseDenial(view(targets,{mega:true})).kind,'mega');
});
test('Hood removal has priority if it restores a funded Rondo knockout',()=>{
  const result=chooseDenial(view([dragon({tools:['Stealthy Hood']})]));
  assert.equal(result.kind,'tool');assert.equal(result.reason,'restore-dragon-weakness');
  assert.equal(chooseDenial(view([dragon({tools:['Stealthy Hood'],preventBasic:true})])).kind,'energy');
});
test('Faba restores Underworld Door only with single tool-bearing Garbotoxin',()=>{
  const garb={index:1,active:false,name:'Garbodor',hp:100,energies:[],tools:['Float Stone'],garbotoxin:true};
  assert.equal(chooseDenial(view([garb])).reason,'restore-engine');
  assert.equal(chooseDenial(view([garb,{...garb,index:2}])),null);
  assert.equal(chooseDenial(view([garb,{...garb,index:2}],{mega:true})).reason,'restore-engine');
  assert.equal(chooseDenial(view([garb],{own:{...own,psychicHand:0}})),null);
});
test('preserve Dimension Valley that pays for imminent Rondo',()=>{
  assert.equal(chooseDenial(view([dragon()],{stadium:'Dimension Valley',mega:true,own:{...own,activePsychic:1}})),null);
  assert.equal(chooseDenial(view([dragon()],{stadium:'Dimension Valley',own:{...own,activePsychic:1}})).kind,'energy');
});
test('no waste under Temple for one suppressed DDE; two physical copies justify removal',()=>{
  assert.equal(chooseDenial(view([dragon()],{stadium:'Temple of Sinnoh'})),null);
  assert.equal(chooseDenial(view([dragon()],{stadium:'Temple of Sinnoh',mega:true})),null);
  assert.equal(chooseDenial(view([dragon(),dragon({index:1,active:false})],{stadium:'Temple of Sinnoh',mega:true})).reason,'permanent-multiple-dde');
});
test('Thorns double colorless threshold and basic energy non-targeting',()=>{
  assert.equal(thornsUnits(['Double Colorless Energy','Lightning Energy'],false),3);
  assert.equal(thornsUnits(['Double Colorless Energy','Lightning Energy'],true),2);
  const t={index:0,active:true,name:'Iron Thorns ex',hp:230,energies:['Double Colorless Energy','Lightning Energy'],tools:[]};
  assert.equal(chooseDenial(view([t])).card,'Double Colorless Energy');
  assert.equal(chooseDenial(view([{...t,energies:['Lightning Energy']}])) ,null);
});
test('own card advantage and no-effect Megaton are not invented',()=>{
  assert.equal(chooseDenial(view([],{mega:true})),null);
  assert.equal(chooseDenial(view([],{stadium:'Silent Lab',mega:true})),null);
  assert.equal(chooseDenial(view([],{stadium:'Path to the Peak'})).reason,'restore-engine');
});
