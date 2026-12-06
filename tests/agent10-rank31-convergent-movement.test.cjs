'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {convergentMovementPlan:plan}=require('../simulation/twinleaf/2026-11/agent10-rank31-convergent-movement.cjs');
const {movementPlan:old}=require('../simulation/twinleaf/2026-11/agent10-rank31-source-v2.cjs');
const initial=[{key:0,hp:300,damage:20,prizes:3},{key:1,hp:280,damage:40,prizes:3},{key:2,hp:80,damage:0,prizes:1},{key:3,hp:170,damage:0,prizes:2},{key:4,hp:190,damage:0,prizes:2}];
const opt={limit:1,blastBudget:130,ownPrizes:6,opponentPrizes:4};
function advance(rows,p){
 return rows.map(t=>t.key===p.to?{...t,hp:t.hp-10*p.n,damage:t.damage+10*p.n}:t.key===p.from?{...t,hp:t.hp+10*p.n,damage:t.damage-10*p.n}:t).filter(t=>t.hp>0);
}
function run(fn,rows,opts,cap=1000){
 const seen=new Set();let steps=0;
 for(;steps<cap;steps++){
  const key=JSON.stringify(rows);
  if(seen.has(key))return {cycle:true,steps,rows};
  seen.add(key);
  const p=fn(rows,opts);if(!p)return {cycle:false,steps,rows};
  rows=advance(rows,p);
 }
 return {cycle:true,steps,rows};
}
test('exact observed board counter cycling is eliminated and target made blast-ready',()=>{
 assert.equal(run(old,initial,opt).cycle,true);
 const r=run(plan,initial,opt);
 assert.equal(r.cycle,false);
 assert.equal(r.steps,4);
 assert.equal(r.rows.find(t=>t.key===3).hp,130);
});
test('existing bomb-ready target cannot be cannibalized; direct KO may still occur',()=>{
 const rows=[{key:0,hp:130,damage:40,prizes:2},{key:1,hp:180,damage:10,prizes:2},{key:2,hp:200,damage:0,prizes:3}];
 assert.equal(plan(rows,opt),null);
 const p=plan([...rows,{key:3,hp:10,damage:20,prizes:1}],opt);
 assert.equal(p.to,3);assert.notEqual(p.from,0);assert.equal(p.ko,true);
});
test('Sinister Hand can combine donors, Spoons cannot, final opposing prize blocks setup',()=>{
 const ts=[{key:0,hp:150,damage:10,prizes:2},{key:1,hp:150,damage:10,prizes:2},{key:2,hp:20,damage:0,prizes:2}];
 assert.equal(plan(ts,{limit:2}),null);
 assert.equal(plan(ts,{limit:1}).to,2);
 assert.equal(plan(initial,{...opt,opponentPrizes:1}),null);
});
test('bounded exhaustive transfer simulation: no repeated board in 3-body space',()=>{
 for(let a=0;a<=50;a+=10)for(let b=0;b<=50;b+=10)for(let c=0;c<=50;c+=10)
 for(const budget of [0,50,130])for(const hp of [70,170,190]){
  const rows=[{key:0,hp:170-a,damage:a,prizes:2},{key:1,hp:190-b,damage:b,prizes:2},{key:2,hp:hp-c,damage:c,prizes:hp===70?1:3}];
  const r=run(plan,rows,{...opt,blastBudget:budget});
  assert.equal(r.cycle,false,JSON.stringify({rows,budget}));
 }
});
