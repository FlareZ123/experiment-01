'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {prizes,chooseApex,plansFor,chooseDamageTargets,chooseCounters}=require('../simulation/twinleaf/2026-11/agent45-regidrago-native-tactics-v2.cjs');
const r=(key,hp,p=1,flags={})=>({key,hp,prizes:p,active:key==='a',...flags});
const c=(targets,extra={})=>({targets,prizes:6,oppPrizes:6,ownHP:280,ownDamage:0,ownPrize:2,ownBench:1,ownGX:false,ownHand:4,ownDeck:20,copycatGXLive:false,...extra});
test('Trifrost can clear Active and two Bench; cannot take four targets',()=>{
 const ctx=c([r('a',100,2),r('b',80,2),r('c',100,2),r('d',40,1)],{prizes:6});
 const p=chooseApex(['Phantom Dive','Trifrost'],ctx);
 assert.equal(p.attack,'Trifrost');assert.equal(p.outcome,'win');assert.equal(p.claim,6);assert.equal(p.ko.length,3);
 assert.equal(plansFor('Trifrost',c([r('a',100),r('b',100),r('c',100),r('d',100)])).every(x=>x.ko.length<=3),true);
});
test('Trifrost legal continuation chooses the same three, including Active',()=>{
 const ctx=c([r('a',100,2),r('b',80,2),r('c',100,2),r('d',40)],{prizes:6});
 const p=chooseDamageTargets('Trifrost',ctx,['a','b','c','d'],3,3);
 assert.deepEqual(p.keys,['a','b','c']);assert.equal(p.outcome,'win');
 const blocked=chooseDamageTargets('Trifrost',ctx,['a','b','c','d'],3,3,keys=>!keys.includes('a'));
 assert.deepEqual(blocked.keys,['b','c','d']);assert.equal(blocked.outcome,null);
});
test('boardout before flashy nonterminal payload, zero-Prize doll supported',()=>{
 const ctx=c([r('a',30,0)],{prizes:6});
 const p=chooseApex(['Dominating Echo','Shred'],ctx);
 assert.equal(p.outcome,'win');assert.equal(p.claim,0);assert.equal(prizes("Lillie's Poké Doll"),0);
});
test('PAL wall blocks damage not counters; Shred bypasses',()=>{
 const ctx=c([r('a',70,1,{wall:true}),r('b',40,1,{wall:true})],{prizes:2});
 assert.equal(plansFor('Trifrost',ctx)[0].claim,0);
 const p=chooseApex(['Phantom Dive','Shred'],ctx);
 assert.equal(p.claim,1);
 assert.equal(plansFor('Shred',ctx)[0].damage.a,80);
 assert.equal(plansFor('Phantom Dive',ctx)[0].damage.a,0);
 assert.equal(plansFor('Phantom Dive',ctx)[0].damage.b,60);
});
test('Wide Blast and Dragon Laser use correct distinct target geometry',()=>{
 const ctx=c([r('a',300,3),r('b',50),r('c',30),r('d',50),r('e',50)],{prizes:4});
 const p=chooseApex(['Wide Blast','Dragon Laser','Rolling Iron'],ctx);
 assert.equal(p.attack,'Wide Blast');assert.equal(p.claim,4);assert.equal(p.outcome,'win');
 const q=plansFor('Dragon Laser',ctx);assert.equal(q.length,4);assert.equal(q.every(x=>x.packets.length===2),true);
});
test('Phantom counter allocation prioritizes decisive funded Copycat and exact budget',()=>{
 const ctx=c([r('a',300,3),r('b',50,1,{copycat:true,ready:true}),r('c',20,1),r('d',30,1)],{copycatGXLive:true});
 const p=chooseCounters(ctx,ctx.targets.filter(r=>!r.active),60);
 assert.equal(p.ko.includes('b'),true);assert.equal(p.risk,0);
 assert.equal(p.allocation.reduce((n,x)=>n+x.amount,0),60);
 const q=chooseCounters(ctx,[{...ctx.targets[1],cap:40},ctx.targets[2],ctx.targets[3]],60);
 assert.equal(q.ko.includes('b'),false);
});
test('counter protection and Legacy Energy are distinct from attack damage',()=>{
 const ctx=c([r('a',300,3),r('b',50,2,{legacy:true}),r('c',40,1,{preventEffects:true})],{prizes:2});
 assert.equal(plansFor('Phantom Dive',ctx).some(x=>x.claim===2&&x.outcome==='win'),true);
 assert.equal(plansFor('Trifrost',ctx)[0].claim,2);
 assert.equal(plansFor('Phantom Dive',ctx).every(x=>x.damage.c===0),true);
});
test('modern Mega ex and legacy EX differ; VSTAR and TAG correct',()=>{
 assert.equal(prizes('Mega Absol ex',['Mega ex','ex']),3);
 assert.equal(prizes('M Charizard-EX',['Mega EX','EX']),2);
 assert.equal(prizes('Regidrago VSTAR',['VSTAR']),2);
 assert.equal(prizes('Trevenant & Dusknoir-GX',['Tag Team','GX']),3);
});
test('immediate win beats speculative Timeless; spent GX excluded; self-KO tie not a win',()=>{
 const ctx=c([r('a',70)],{prizes:1,ownHP:60,ownBench:0,oppPrizes:2});
 assert.equal(chooseApex(['Kaiser Tackle','Shred'],ctx).attack,'Shred');
 assert.equal(plansFor('Kaiser Tackle',ctx)[0].outcome,'tie');
 assert.equal(chooseApex(['Timeless-GX','Shred'],{...ctx,ownGX:true}).attack,'Shred');
});
test('Timeless evaluates worst promotion after Active KO, not chosen promotion',()=>{
 const ctx=c([r('a',150),r('b',80),r('c',320,3)],{prizes:2});
 const p=chooseApex(['Timeless-GX','Shred'],ctx);
 assert.equal(p.attack,'Timeless-GX');assert.ok(p.secondTurnWorst<100000);
});
test('active-only Muscle Band and resistance, no boost to Bench or counter placement',()=>{
 const ctx=c([r('a',130,2,{resistance:20}),r('b',120,2)],{muscle:20});
 const p=plansFor('Trifrost',ctx)[0];
 assert.equal(p.damage.a,110);assert.equal(p.damage.b,110);
});
