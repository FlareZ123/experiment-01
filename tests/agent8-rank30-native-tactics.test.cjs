'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {sourceCost,ready,damage,plans,prizeValue}=require('../simulation/twinleaf/2026-12/agent8-rank30-native-tactics.cjs');
const clef="Lillie's Clefairy ex",lele='Tapu Lele-GX';
const own=(name=clef,key='a',energy=['Psychic Energy','Psychic Energy'])=>({name,key,energy,psychic:true,type:'P',prizes:2});
const opp=(hp=180,key='a',over={})=>({key,hp,prizes:2,energyFloor:1,weakness:{},resistance:{},...over});
const ctx=(over={})=>({own:[own()],opp:[opp()],ownBench:4,oppBench:3,prizes:4,stadium:'Sky Field',fairyLive:true,manual:false,handEnergy:[],gust:false,fillers:[],pivot:false,...over});
test('Rondo counts both benches, no effect on a protected modern ex/V wall',()=>{
 assert.equal(damage(own(),opp(),ctx()).damage,160);
 assert.equal(damage(own(),opp(70,'a',{wallLive:true}),ctx()).damage,0);
});
test('Lele bypasses Safeguard and ignores weakness and resistance',()=>{
 const t=opp(70,'a',{wallLive:true,energyFloor:2,weakness:{P:2},resistance:{P:30}});
 assert.equal(damage(own(lele),t,ctx()).damage,80);
});
test('Fairy Zone doubles Dragon damage only when live and not Hooded',()=>{
 const t=opp(300,'a',{dragon:true});
 assert.equal(damage(own(),t,ctx()).damage,320);
 assert.equal(damage(own(),{...t,hood:true},ctx()).damage,160);
 assert.equal(damage(own(),t,ctx({fairyLive:false})).damage,160);
});
test('Rondo uses one Basic Psychic with Valley, but not a Temple-disabled Telepathic',()=>{
 assert.equal(ready(own(clef,'a',['Psychic Energy']),'Dimension Valley'),true);
 assert.equal(ready(own(clef,'a',['Telepathic Psychic Energy','Telepathic Psychic Energy']),'Temple of Sinnoh'),false);
 assert.equal(ready(own(clef,'a',['Telepathic Psychic Energy']),'Dimension Valley'),true);
 assert.equal(ready(own(lele,'a',[]),'Dimension Valley'),false);
});
test('bench fill is exact threshold, with one-prizers preferred',()=>{
 const c=ctx({fillers:[{name:'Unown',prizes:1},{name:'Minior',prizes:1},{name:'Latias ex',prizes:2}]});
 assert.deepEqual(plans(c)[0].fills,['Unown']);
 assert.equal(plans({...c,opp:[opp(220)],prizes:4}).length,1); // board-out permits two-prize filler
 assert.equal(plans({...c,opp:[opp(220),opp(200,'b0')],prizes:4}).length,0);
});
test('Guzma requires funded bench attacker when own bench exists',()=>{
 const c=ctx({own:[own()],opp:[opp(300),opp(140,'b0')],gust:true});
 assert.equal(plans(c).length,0);
 const b={...c,own:[own(),own(clef,'b0')]};
 assert.equal(plans(b)[0].attacker,'b0');
 assert.equal(plans(b)[0].target,'b0');
 assert.equal(plans({...c,ownBench:0,oppBench:7})[0].attacker,'a');
});
test('manual stage and pivot route',()=>{
 const c=ctx({own:[own('Unown','a',[]),own(clef,'b1',['Psychic Energy'])],opp:[opp(150)],manual:true,handEnergy:['Psychic Energy'],pivot:true});
 assert.deepEqual(plans(c)[0].added,['Psychic Energy']);
 assert.equal(plans(c)[0].attacker,'b1');
 assert.equal(plans({...c,pivot:false}).length,0);
});
test('terminal first, prize denial, and conservative unknown effects',()=>{
 const c=ctx({opp:[opp(150,'a',{prizeReduction:true})],prizes:2});
 assert.equal(plans(c)[0].terminal,true); // board-out
 assert.equal(plans(c)[0].prize,1);
 assert.equal(plans({...c,opp:[opp(150,'a',{uncertainProtection:true})]}).length,0);
 assert.equal(prizeValue('Shadow Rider Calyrex VMAX'),3);
 assert.equal(prizeValue('Trevenant & Dusknoir-GX'),3);
});
