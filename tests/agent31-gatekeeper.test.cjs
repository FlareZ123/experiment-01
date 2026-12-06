'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {gateNeed,jacqGoal,chooseWanted}=require('../simulation/twinleaf/2026-12/agent31-gatekeeper.cjs');
const base={turn:2,threat:true,core:2,max:0,heldMax:0,free:1,hasWob:false,available:true};
test('prepare only for visible lock threat and live evolution engine',()=>{assert.equal(gateNeed(base),true);for(const d of [{threat:false},{max:1},{heldMax:1},{free:0},{available:false},{core:0},{hasWob:true}])assert.equal(gateNeed({...base,...d}),false)});
test('Jacq multi-axis actual evolution host, no duplicate inaccessible card',()=>{const x={matureV:2,matureF:1,heldMax:0,heldEsp:0,engine:0,fuel:true,threat:true,availableMax:2,availableEsp:1};assert.deepEqual(jacqGoal(x),['Shadow Rider Calyrex VMAX CRE','Espathra ex PAF']);assert.deepEqual(jacqGoal({...x,matureF:0,availableMax:1}),['Shadow Rider Calyrex VMAX CRE']);assert.deepEqual(jacqGoal({...x,matureV:0,matureF:0}),[]);assert.deepEqual(jacqGoal({...x,fuel:false,threat:false}),[])});
test('search uses distinct actual prompt cards and validates optional fail',()=>{const a={fullName:'X'},b={fullName:'X'};assert.deepEqual(chooseWanted([a,b],['X','X'],2,()=>true),[a,b]);assert.deepEqual(chooseWanted([a],['Y'],2,()=>true),[]);assert.equal(chooseWanted([a],['Y'],2,()=>false),null)});
