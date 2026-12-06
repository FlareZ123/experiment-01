'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {convergentMovementPlan:p}=require('../simulation/twinleaf/2026-11/agent10-rank31-convergent-movement.cjs');
test('Hood donor cannot move its damage off itself',()=>{
 const t=[{key:0,hp:110,damage:100,prizes:2,protected:true},{key:1,hp:70,damage:0,prizes:1}];
 a.equal(p(t,{limit:1}),null);
 a.equal(p(t.map(x=>({...x,protected:false})),{limit:1}).to,1);
});
test('Hood recipient cannot receive moved damage',()=>{
 a.equal(p([{key:0,hp:110,damage:100,prizes:2},{key:1,hp:70,damage:0,prizes:1,protected:true}],{limit:1}),null);
});
test('protected bodies do not block an unrelated legal route',()=>{
 const t=[{key:0,hp:110,damage:100,prizes:2,protected:true},{key:1,hp:70,damage:0,prizes:1},{key:2,hp:100,damage:90,prizes:2}];
 const x=p(t,{limit:1});a.equal(x.from,2);a.equal(x.to,1);
});
