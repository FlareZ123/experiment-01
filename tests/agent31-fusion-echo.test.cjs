'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {funding,costOK,damageAfter,forecast}=require('../simulation/twinleaf/2026-11/agent31-fusion-echo-pilot.cjs');
const {ARMS,BLOCKS,options}=require('../simulation/twinleaf/2026-11/agent31-fusion-echo-panel.cjs');
const F='Fusion Strike Energy',D='Double Colorless Energy',V='Dimension Valley',T='Temple of Sinnoh';
const f=(extra={})=>forecast({name:'Meloetta',energies:[F],stadium:V,boardFusionEnergy:2,bench:[],benchCount:3,targetHP:280,targetPrizes:2,weakness:2,...extra});
test('Valley makes single FSE sufficient; Temple removes colored provision and double colorless acceleration',()=>{
 assert.equal(costOK(funding([F],V),1,1,V),true);
 assert.equal(costOK(funding([F],''),1,1,''),false);
 assert.equal(costOK(funding([F,D],T),1,1,T),false);
 assert.deepEqual(funding([F,D],T),{units:2,psychic:0,fusion:1});
});
test('Echo hits 280 with Fairy Zone; one FSE does not magically reach two-energy damage',()=>{
 assert.equal(f()[0].damage,280);assert.equal(f()[0].prizes,2);
 assert.equal(f({boardFusionEnergy:1})[0].ko,false);
 assert.equal(f({weakness:1})[0].damage,140);
 assert.equal(f({stadium:''}).length,0);
});
test('Safeguard distinguishes one-prize Meloetta from Mew and Max Miracle',()=>{
 assert.equal(f({safeguard:true})[0].ko,true);
 const args={name:'Mew VMAX',energies:[D],stadium:'',boardFusionEnergy:2,bench:['Genesect V','Meloetta'],benchCount:3,targetHP:70,targetPrizes:1,safeguard:true};
 assert.equal(f(args).length,0);
 assert.equal(f({...args,energies:[F,F]})[0].attack,'Max Miracle');
});
test('Tablet precedes weakness and reduction; Max Miracle does not ignore resistance',()=>{
 assert.equal(damageAfter({base:140,tablets:1,fusionAttacker:true,weakness:2,reduction:80}),260);
 assert.equal(damageAfter({base:130,prevent:true,ignoreEffects:true,resistance:30,reduction:80}),100);
});
test('registered panel has ten blocks, both seats, same policies on opposing side',()=>{
 assert.equal(Object.values(BLOCKS).flat().length,10);
 assert.equal(ARMS.length,3);
 for(const [rank,seeds] of Object.entries(BLOCKS))for(const seed of seeds)for(const seat of [0,1]){
  const o=ARMS.map(a=>options(+rank,seed,seat,a,'x'));
  for(const k of ['regidragoPilot','thornsPilot','championPilot','stallOpponent'])assert.equal(new Set(o.map(a=>a[k])).size,1);
 }
});
