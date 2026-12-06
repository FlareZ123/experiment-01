'use strict';const {test}=require('node:test'),assert=require('node:assert/strict');
const {dewReason,chooseRod,chooseArven}=require('../../simulation/twinleaf/2026-12/agent17-life-dew.cjs');
const b={remaining:6,prizeValue:2,toolFree:true,toolLive:true,committed:true,threat:true};
for(const [name,x,want] of [
 ['6→4 versus 6→5',{},'extend-two-prize-clock'],['5→3 versus 5→4',{remaining:5},null],['three prize exact',{remaining:3,prizeValue:3},'deny-exact-closure'],['two prize exact',{remaining:2},'deny-exact-closure'],['two prize overkill',{remaining:1},null],['three prize overkill',{remaining:2,prizeValue:3},null],['one prize wall',{remaining:2,prizeValue:1,wall:true},'zero-prize-wall'],['one prize nonwall',{remaining:2,prizeValue:1},null],['one prize exact',{remaining:1,prizeValue:1},'deny-exact-closure'],['zero prize',{remaining:1,prizeValue:0},null],['blocked tools',{toolLive:false},null],['occupied tool',{toolFree:false},null],['immediate win',{ownImmediateFinish:true},null],['no threat',{threat:false},null],['not committed',{committed:false},null],['terminal despite threat unknown',{remaining:2,threat:false},'deny-exact-closure'],['already over',{remaining:0},null],['bad count',{remaining:NaN},null],
])test(name,()=>assert.equal(dewReason({...b,...x}),want));
const d={name:'Life Dew'},v={name:'Shadow Rider Calyrex V',attacks:[]},m={name:'Mimikyu',attacks:[]},f={name:'Fog Crystal'},c={name:'Counter Catcher'},h={name:'Stealthy Hood'};
test('rod prefers V over wall',()=>assert.deepEqual(chooseRod([m,v,d],a=>a.length===2),[d,v]));
test('rod only legal pair',()=>assert.deepEqual(chooseRod([m,v,d],a=>a.includes(m)),[d,m]));
test('rod missing ace',()=>assert.equal(chooseRod([m,v],()=>true),null));
test('arven behind gust',()=>assert.deepEqual(chooseArven([f,c,d],a=>a.length===2,true),[d,c]));
test('arven ahead fog',()=>assert.deepEqual(chooseArven([f,c,d],a=>a.length===2,false),[d,f]));
test('arven prized ace fallback',()=>assert.deepEqual(chooseArven([f,h],a=>a.length===2,true),[h,f]));
