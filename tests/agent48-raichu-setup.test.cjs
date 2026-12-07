'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {role,need,chooseCore,chooseCost,chooseSecretBox,chooseOwnerPayment,nativeOptions}=require('../simulation/twinleaf/2026-11/agent48-raichu-setup.cjs');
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

test('native temporary payment list retains physical owner objects; protect held Raichu',()=>{
 const pika=c('Pikachu'),rai=c('Alolan Raichu'),rev=c('Reversal Energy'),unit=c('Unit Energy LPM'),ball=c('Quick Ball');
 const hand=[rai,rev,unit],prompt={cards:{cards:[...hand]},options:{min:1}};
 const cost=chooseCost([...hand,ball],1,[pika],false,ball,{turn:2,v2:true});
 assert.deepEqual(cost,[rev]);
 assert.deepEqual(chooseOwnerPayment(prompt,hand,{cost},[pika],false,2,true),[rev]);
 assert.equal(chooseOwnerPayment({cards:{cards:[c('Reversal Energy')]},options:{min:1}},hand,{cost},[pika],false,2,true),null);
});
test('urgent solo opening permits recovery and Rope payment but not the last viable Energy',()=>{
 const box=c('Secret Box'),rope=c('Escape Rope'),stretcher=c('Rescue Stretcher'),carrier=c('Rescue Carrier'),rev=c('Reversal Energy'),counter=c('Counter Energy');
 const cost=chooseCost([box,rope,stretcher,carrier,rev,counter],3,[c('Pikachu')],false,box,{turn:2,v2:true});
 assert.equal(cost.length,3);assert.ok(cost.includes(rev));assert.ok(!cost.includes(counter));
});
test('Secret Box first turn yields actual missing-base Item, mobility Tool, draw and Stadium',()=>{
 const pool=['Battle VIP Pass','Quick Ball','U-Turn Board','Carmine','PokéStop'].map(n=>c(n));
 assert.deepEqual(chooseSecretBox(pool,['pika','volt'],1,'Pikachu',[],[],()=>true).map(x=>x.name),['Battle VIP Pass','U-Turn Board','Carmine','PokéStop']);
 assert.equal(chooseSecretBox(pool,['pika'],1,'Pikachu',[],[],()=>false),null);
});

test('non-core pending intents cannot enter core deck targeting',()=>{
 const pika=c('Pikachu');
 assert.equal(chooseCore([pika],undefined,undefined,()=>true),null);
 assert.equal(chooseCore([pika],['pika'],undefined,()=>true),null);
 assert.equal(chooseCore([pika],['pika'],0,()=>true),null);
});
