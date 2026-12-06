'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {chooseCursedBlast:p,projectedAfterBomb}=require('../simulation/twinleaf/2026-11/agent10-cursed-bridge.cjs');
const base={ownBoard:3,ownPrizes:6,oppPrizes:6,bombs:[{key:0,budget:50,psychic:0}],targets:[{key:-1,name:'Budew',active:true,hp:30,prizes:1},{key:0,name:'Regidrago V',hp:220,prizes:2}]};
test('remove active locker only if prize runway remains',()=>{a.equal(p(base).reason,'remove-locker');a.equal(p({...base,oppPrizes:2}),null);a.equal(p({...base,oppPrizes:1}),null);});
test('do not sacrifice when only one own body',()=>a.equal(p({...base,ownBoard:1}),null));
test('protected target never selected',()=>a.equal(p({...base,targets:base.targets.map(t=>({...t,protected:true}))}),null));
test('win by clearing last body even if one prize',()=>a.equal(p({...base,oppPrizes:2,targets:[base.targets[0]]}).reason,'terminal'));
test('Rondo loses bench count and Max Geist loses energy',()=>{const x={attacker:"Lillie's Clefairy ex JTG",bench:5,fieldEnergy:4,fairy:true};a.equal(projectedAfterBomb(x,{psychic:1}),200);a.equal(projectedAfterBomb({...x,attacker:'Shadow Rider Calyrex VMAX CRE'},{psychic:1}),200);});
test('do not count pre-sacrifice damage',()=>{const t={...base,targets:[{key:-1,active:true,name:'Regidrago VSTAR',hp:280,prizes:2}],attack:{ready:true,target:-1,current:260,after:{0:220}}};a.equal(p(t),null);a.equal(p({...t,attack:{...t.attack,after:{0:240}}}).reason,'combined-ko');});
test('take direct multiple prize knockout over low-value sacrifice',()=>{const t={...base,targets:[base.targets[0],{...base.targets[1],hp:40}]};a.equal(p(t).reason,'positive-prize-trade');});

test('optional tech search cannot spend sole engine connector at one-P VMAX',()=>{const {optionalSearchAllowed:p}=require('../simulation/twinleaf/2026-11/agent10-cursed-bridge.cjs');a.equal(p({maxCount:1,fieldEnergy:2,heldEnergy:1,fundedAttacker:false,openBench:3}),false);a.equal(p({maxCount:1,fieldEnergy:4,heldEnergy:1,fundedAttacker:true,openBench:2}),true);for(const x of [{heldEnergy:0},{fieldEnergy:3},{maxCount:0},{fundedAttacker:false},{openBench:1}])a.equal(p({maxCount:1,fieldEnergy:4,heldEnergy:1,fundedAttacker:true,openBench:2,...x}),false);});
