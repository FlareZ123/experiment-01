'use strict';const test=require('node:test'),assert=require('node:assert/strict');const {admissible,chooseAssignments}=require('../simulation/twinleaf/2026-11/agent48-energy-prompt-repair.cjs');
const a={name:'Lightning',provides:[4]},b={name:'Darkness',provides:[7]},t1={player:2,slot:1,index:0},t2={player:2,slot:2,index:0},x={to:t1,card:a},y={to:t1,card:b},z={to:t2,card:b},o={min:1,max:2,differentTargets:true,allowCancel:false};
test('repair same-target collision',()=>{assert.equal(admissible([x,y],o,'to'),false);assert.deepEqual(chooseAssignments([x,y,z],o,'to',()=>true,[x,y]),[x,z]);});
test('distinct physical card identities',()=>assert.equal(admissible([x,{to:t2,card:a}],o,'to'),false));
test('mandatory discard fallback never fabricates',()=>assert.equal(chooseAssignments([],{min:1,max:1,allowCancel:false},'from',()=>true),undefined));
test('mandatory discard from legal source',()=>{const x={from:t1,card:a};assert.deepEqual(chooseAssignments([x],{min:1,max:1,allowCancel:false},'from',()=>true),[x]);});
