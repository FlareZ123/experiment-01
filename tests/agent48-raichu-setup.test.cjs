'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {role,need,chooseCore,chooseCost,nativeOptions}=require('../simulation/twinleaf/2026-11/agent48-raichu-setup.cjs');
const c=(name,fullName=name)=>({name,fullName});
test('both Pikachu printings and Ditto native identity',()=>{
 assert.equal(role(c('Pikachu','Pikachu XY')),'pika');
 assert.equal(role(c('Pikachu','Pikachu LOR')),'pika');
 assert.equal(role(c('Ditto ♢','Ditto Prism Star LOT')),'ditto');
});
test('search for missing lines, not duplicates or already held bases',()=>{
 assert.deepEqual(need([c('Pikachu')],[c('Voltorb')]),['rai']);
 assert.deepEqual(need([c('Alolan Raichu'),c('Electrode-GX')],[]),[]);
});
test('VIP target selection uses distinct actual cards and validation',()=>{
 const pika=c('Pikachu'),volt=c('Voltorb'),ditto=c('Ditto ♢','Ditto Prism Star LOT');
 assert.deepEqual(chooseCore([pika,volt,ditto],['pika','volt'],2,()=>true),[pika,volt]);
 assert.deepEqual(chooseCore([ditto],['pika','volt'],2,()=>true),[ditto]);
 assert.equal(chooseCore([ditto],['pika','volt'],2,()=>false),null);
});
test('protect single core pieces and reserve one Energy unless funded',()=>{
 const ball=c('Ultra Ball'),pika=c('Pikachu'),rai=c('Alolan Raichu'),unit=c('Unit Energy LPM'),rev=c('Reversal Energy'),other=c('Unown');
 const chosen=chooseCost([ball,pika,rai,unit,rev,other],2,[],false,ball);
 assert.equal(chosen.length,2);
 assert.ok(chosen.includes(other));
 assert.ok(!chosen.includes(pika)&&!chosen.includes(rai)&&!chosen.includes(ball));
 assert.ok(!(chosen.includes(unit)&&chosen.includes(rev)));
 assert.equal(chooseCost([ball,pika,rai,unit,rev],2,[],false,ball),null);
 assert.deepEqual(chooseCost([ball,unit,rev],2,[],true,ball),[unit,rev]);
});
test('two copies cannot both be discarded if neither is on board',()=>{
 const ball=c('Ultra Ball'),a=c('Alolan Raichu'),b=c('Alolan Raichu');
 assert.equal(chooseCost([ball,a,b],2,[],false,ball),null);
});
test('seat-specific native tactical options and rules controls',()=>{
 assert.deepEqual(nativeOptions('rules',0),nativeOptions('rules',1));
 for(const mode of ['tactical','setup'])for(const seat of [0,1]){
 const o=nativeOptions(mode,seat);
 assert.equal(o.rank4RaichuCompressorSeat,seat);
 assert.equal(o.rank4RaichuRopePivotSeat,seat);
 assert.equal(o.rank4RaichuBombRecipientSeat,seat);
 }
 assert.throws(()=>nativeOptions('invalid',0));
});
