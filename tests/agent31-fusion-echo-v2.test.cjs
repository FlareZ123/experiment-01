'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {canonicalAttack,nativeAttackName,forecast}=require('../simulation/twinleaf/2026-11/agent31-fusion-echo-pilot-v2.cjs');
const {FRESH,ARMS,options}=require('../simulation/twinleaf/2026-11/agent31-fusion-echo-v2-panel.cjs');
const F='Fusion Strike Energy',D='Double Colorless Energy';
test('native spelling resolves to exact printed engine attack, both variants canonicalize',()=>{
 assert.equal(canonicalAttack('Melodius Echo'),'Melodious Echo');
 assert.equal(nativeAttackName([{name:'Melodius Echo'}],'Melodious Echo'),'Melodius Echo');
 assert.equal(nativeAttackName([{name:'Melodious Echo'}],'Melodious Echo'),'Melodious Echo');
});
test('Genesect requires two metal-providing FSE plus third unit; Valley does not discount it',()=>{
 const args={name:'Genesect V',energies:[F,F],stadium:'Dimension Valley',boardFusionEnergy:2,bench:[],benchCount:2,targetHP:190,targetPrizes:2};
 assert.equal(forecast(args).length,0);
 assert.equal(forecast({...args,energies:[F,F,D]})[0].damage,210);
 assert.equal(forecast({...args,energies:[F,F,D],stadium:'Temple of Sinnoh'}).length,0);
});
test('fresh blocks independently registered, v2 and v1 same deck identity and source flags',()=>{
 assert.equal(Object.values(FRESH).flat().length,8);
 assert.deepEqual(ARMS.replay,['fusionEchoV2']);
 for(const [rank,seeds] of Object.entries(FRESH))for(const seed of seeds)for(const seat of [0,1]){
  const o=ARMS.fresh.map(a=>options('fresh',+rank,seed,seat,a,'x'));
  for(const k of ['regidragoPilot','thornsPilot','championPilot','stallOpponent','seed','seat','maxActions'])assert.equal(new Set(o.map(a=>a[k])).size,1);
 }
});
