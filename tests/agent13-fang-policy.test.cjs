'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {bestSet,poisonEngine,basicPriority,axisBonus,hooded,counterEffectBlocked,ghostEyeWindow,mimikyuCanPayNext,ghAcceptablePayment,visibleControl,refillRemainder,donorLossValue,printedRemainingHp,darkWeakVmax,shouldSpendExpiringFuel,arvenBundlePriorities}=require('../simulation/twinleaf/2026-12/agent13-fang-native-pilot.cjs');
test('search chooses a valid whole bundle, not invalid partial min',()=>{
 const pool=[{name:'a',v:10},{name:'b',v:9},{name:'c',v:8}];
 assert.deepEqual(bestSet(pool,2,2,x=>x.v,x=>x.length===2&&x[0]!==pool[0]),pool.slice(1));
});
test('poison requires actual stadium or attached capsule',()=>{
 const slot=(n,tools=[],noAbilities=false)=>({getPokemonCard:()=>({name:n}),tools,noAbilities});
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Garbodor')]},''),false);
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Garbodor')]},'Artazon'),true);
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Brute Bonnet',[{name:'Ancient Booster Energy Capsule'}],true)]},''),false);
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Brute Bonnet',[{name:'Ancient Booster Energy Capsule'}])]},''),true);
});

test('complementary search pays each resource axis once, rather than duplicate one half',()=>{
 const pool=[{name:'Raticate',v:150},{name:'Raticate',v:150},{name:'Ignition Energy',v:130},{name:'Laser',v:60}];
 const axes=[{names:['Raticate'],weight:110},{names:['Ignition Energy'],weight:140}];
 assert.deepEqual(bestSet(pool,2,2,x=>x.v,x=>x.length===2,x=>axisBonus(x,axes)).map(x=>x.name),['Ignition Energy','Raticate']);
 assert.equal(axisBonus(pool.slice(0,2),axes),110);
 assert.equal(axisBonus([pool[0],pool[2]],axes),250);
});
test('two copies remain a legal useful choice when complementary resource is absent',()=>{
 const pool=[{name:'Raticate',v:150},{name:'Raticate',v:150},{name:'other',v:1}];
 const axes=[{names:['Raticate'],weight:110},{names:['Ignition Energy'],weight:140}];
 assert.deepEqual(bestSet(pool,2,2,x=>x.v,x=>x.length===2,x=>axisBonus(x,axes)),pool.slice(0,2));
});
test('joint evolution selects an attacker and a poison engine instead of two attackers',()=>{
 const pool=[{name:'Alolan Rattata',v:120},{name:'Alolan Rattata',v:120},{name:'Trubbish',v:115},{name:'Machop',v:80}];
 const axes=[{names:['Alolan Rattata'],weight:150},{names:['Trubbish'],weight:150},{names:['Machop'],weight:100}];
 const out=bestSet(pool,2,2,x=>x.v,x=>x.length===2,x=>axisBonus(x,axes));
 assert.deepEqual(new Set(out.map(x=>x.name)),new Set(['Alolan Rattata','Trubbish']));
});

const publicSlot=(n,hp,damage,t=[],e=[],powers=[])=>({getPokemonCard:()=>({name:n,hp,powers}),damage,tools:t.map(name=>({name})),energies:{cards:e.map(name=>({name}))}});
test('Ghost Eye converts a Fang-damaged Hooded VSTAR, not a protected or above-threshold target',()=>{
 const damaged=publicSlot('Regidrago VSTAR',280,270,['Stealthy Hood']);
 assert.equal(hooded(damaged,''),true);
 assert.equal(hooded(damaged,'Jamming Tower'),false);
 assert.equal(ghostEyeWindow(damaged,'Dimension Valley'),true);
 assert.equal(ghostEyeWindow(publicSlot('Regidrago VSTAR',280,200),''),false);
 assert.equal(ghostEyeWindow(publicSlot('Regidrago VSTAR',280,270,[],['Mist Energy']),''),false);
 assert.equal(ghostEyeWindow(publicSlot('Regidrago VSTAR',280,270,[],['Mist Energy']),'Temple of Sinnoh'),true);
 assert.equal(ghostEyeWindow(publicSlot('Regidrago VSTAR',280,270,["Hero's Cape"]),''),false);
 assert.equal(ghostEyeWindow(publicSlot('Skeledirge',180,170,[],[],[{name:'Unaware'}]),''),false);
 assert.equal(ghostEyeWindow(publicSlot('Mimikyu',70,10,[],[],[{name:'Safeguard'}]),''),true);
});
test('Mimikyu promotion checks typed energy and available attachment, not raw hand count',()=>{
 const mi=publicSlot('Mimikyu',70,0);
 assert.equal(mimikyuCanPayNext(mi,[{name:'Psychic Energy'}],'Dimension Valley'),true);
 assert.equal(mimikyuCanPayNext(mi,[{name:'Psychic Energy'}],''),false);
 assert.equal(mimikyuCanPayNext(mi,[{name:'Capture Energy'}],'Dimension Valley'),false);
 assert.equal(mimikyuCanPayNext(mi,[{name:'Psychic Energy'}],'Dimension Valley',false),false);
 const p=publicSlot('Mimikyu',70,0,[],['Psychic Energy']);
 assert.equal(mimikyuCanPayNext(p,[{name:'Capture Energy'}],''),true);
 assert.equal(mimikyuCanPayNext(p,[],'Dimension Valley',false),true);
 const blend=publicSlot('Mimikyu',70,0,[],['Blend Energy GRPD']);
 assert.equal(mimikyuCanPayNext(blend,[{name:'Capture Energy'}],'Temple of Sinnoh'),false);
});
test('Guzma & Hala payment cannot consume a protected hand merely to obtain a stadium',()=>{
 assert.equal(ghAcceptablePayment([-70,-35,-50]),false);
 assert.equal(ghAcceptablePayment([100,10,-70]),true);
 assert.equal(ghAcceptablePayment([100,-50]),false);
 assert.equal(ghAcceptablePayment([100,-40],-40),true);
 assert.equal(ghAcceptablePayment([100]),false);
});

test('endurance uses post-Supporter deck size and visible donor priorities',()=>{
 assert.equal(refillRemainder(3,10,6),4);
 assert.equal(refillRemainder(3,3,6),-3);
 assert.equal(refillRemainder(3,10,5),6);
 assert.ok(donorLossValue({name:'Dialga-GX'},true,false)>donorLossValue({name:'Dragapult ex'},true,false));
 assert.ok(donorLossValue({name:'Lusamine'},false,true)>donorLossValue({name:'VS Seeker'},false,true));
 assert.equal(donorLossValue({name:'Dialga-GX'},false,true),0);
 assert.equal(visibleControl({active:publicSlot('Snorlax',150,0,[],[],[{name:'Block'}]),bench:[],discard:{cards:[]}}),true);
 assert.equal(visibleControl({active:{},bench:[],discard:{cards:[]}}),false);
});
test('poison extends exact Ghost Eye reach; unknown HP tools remain conservative',()=>{
 assert.equal(printedRemainingHp(publicSlot('Budew',30,10),''),20);
 assert.equal(printedRemainingHp(publicSlot('Budew',30,10,['Bravery Charm']),''),null);
 assert.equal(printedRemainingHp(publicSlot('Budew',30,10,['Bravery Charm']),'Jamming Tower'),20);
 assert.equal(ghostEyeWindow(publicSlot('Regidrago VSTAR',280,200),'',true),true);
 assert.equal(ghostEyeWindow(publicSlot('Regidrago VSTAR',280,200),''),false);
 assert.equal(darkWeakVmax(publicSlot('Shadow Rider Calyrex VMAX',320,0)),true);
 assert.equal(darkWeakVmax(publicSlot('Mew VMAX',310,0)),true);
 assert.equal(darkWeakVmax(publicSlot('Duraludon VMAX',330,0)),false);
});

test('expiring fuel is spent only on an active, currently useful line',()=>{
 const rat={targetIsActive:true,turn:2,activeName:'Alolan Raticate',poisonReady:true,attackPaid:false};
 assert.equal(shouldSpendExpiringFuel(rat),true);
 assert.equal(shouldSpendExpiringFuel({...rat,targetIsActive:false}),false);
 assert.equal(shouldSpendExpiringFuel({...rat,turn:1}),false);
 assert.equal(shouldSpendExpiringFuel({...rat,poisonReady:false}),false);
 assert.equal(shouldSpendExpiringFuel({...rat,poisonReady:false,splitFangReady:true}),true);
 assert.equal(shouldSpendExpiringFuel({...rat,attackPaid:true}),false);
 assert.equal(shouldSpendExpiringFuel({...rat,activeName:'Mimikyu'}),false);
 assert.equal(shouldSpendExpiringFuel({...rat,activeName:'Bunnelby',opponentDeckSize:2}),true);
 assert.equal(shouldSpendExpiringFuel({...rat,activeName:'Bunnelby',opponentDeckSize:3}),false);
 assert.equal(shouldSpendExpiringFuel({...rat,activeName:'Girafarig',highValueDiscard:true}),true);
 assert.equal(shouldSpendExpiringFuel({...rat,activeName:'Girafarig',highValueDiscard:false}),false);
});


test('Arven opt-in prioritizes live Fang poison and movement versus speculative setup',()=>{
 const capsule='Ancient Booster Energy Capsule',tm='Technical Machine: Evolution';
 const urgent=arvenBundlePriorities({missingCapsule:true,tmTargets:2,needsFloat:true,needsLaser:true,immediateFang:true});
 assert.ok(urgent[capsule]>urgent[tm]);
 assert.ok(urgent['Float Stone']>urgent[tm]);
 assert.ok(urgent['Hypnotoxic Laser']>0);
 const early=arvenBundlePriorities({missingCapsule:true,tmTargets:2,missingBasic:true});
 assert.ok(early[tm]>early[capsule]);
 assert.ok(early['Buddy-Buddy Poffin']>0);
 assert.deepEqual(arvenBundlePriorities({}),{});
 const cards=[{name:capsule,type:'tool'},{name:tm,type:'tool'},{name:'Hypnotoxic Laser',type:'item'},{name:'Ultra Ball',type:'item'}];
 const best=bestSet(cards,2,2,x=>urgent[x.name]??-20,x=>new Set(x.map(c=>c.type)).size===2);
 assert.deepEqual(new Set(best.map(x=>x.name)),new Set([capsule,'Hypnotoxic Laser']));
});
