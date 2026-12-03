'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {stage}=require('../simulation/twinleaf/agent5-attack-special-arbitration-native.cjs');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installSolarRevelationCorrection}=require('../simulation/twinleaf/2026-11/agent31-solar-revelation.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {AttackEffect}=native('game/store/effects/game-effects');
const {PutCountersEffect,PutDamageEffect,AfterWeaknessAndResistanceEffect}=native('game/store/effects/attack-effects');
for(const seat of [0,1])test('Solar direction and energized ally-only effect prevention seat '+seat,()=>{
 const x=stage(seat),mgr=initializeCards();let id=900000;
 const card=n=>{const c=mgr.getCardByName(n);assert.ok(c,n);c.id=id++;return c;};
 const set=(slot,n,energy)=>{slot.cards.length=0;slot.energies.cards.length=0;slot.damage=0;slot.cards.push(card(n));if(energy){const e=card('Psychic Energy SVE');slot.cards.push(e);slot.energies.cards.push(e);}return slot;};
 set(x.owner.bench[0],'Espeon VMAX EVS',true);
 const ally=set(x.owner.bench[1],'Shadow Rider Calyrex V CRE',true);
 const naked=set(x.owner.bench[2],'Shadow Rider Calyrex V CRE',false);
 const opp=set(x.opponent.active,'Regidrago VSTAR SIT',true);
 set(x.owner.active,'Mimikyu PAL',true);
 const ownAttack=new AttackEffect(x.owner,x.opponent,x.owner.active.getPokemonCard().attacks[0]);
 const oppAttack=new AttackEffect(x.opponent,x.owner,opp.getPokemonCard().attacks[0]);
 const hit=(base,target,Type)=>{const a=new Type(base,60);a.target=target;x.store.reduceEffect(x.state,a);return a;};
 const fix=installSolarRevelationCorrection();try{
   assert.equal(hit(oppAttack,ally,PutCountersEffect).preventDefault,true,'opposing counters on energized ally');
   assert.equal(hit(oppAttack,naked,PutCountersEffect).preventDefault,false,'unenergized ally receives counters');
   assert.equal(hit(ownAttack,opp,PutCountersEffect).preventDefault,false,'own attack must not protect energized enemy');
   assert.equal(hit(oppAttack,ally,PutDamageEffect).preventDefault,false,'ordinary damage not effect');
   assert.equal(hit(oppAttack,ally,AfterWeaknessAndResistanceEffect).preventDefault,false,'damage pipeline not blocked');
   assert.ok(fix.audit.some(a=>a.target==='Shadow Rider Calyrex V CRE'&&a.effect==='PutCountersEffect'));
 }finally{fix.restore();}
});
