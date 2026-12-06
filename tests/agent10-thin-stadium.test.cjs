'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {choice}=require('../simulation/twinleaf/2026-11/agent10-thin-stadium.cjs');
const x={turn:1,dragon:true,ownBench:0,active:'Latias ex',stadium:'',stadiumUnused:true,heldLab:true,heldLele:false,action:'sky-field'};
test('zero-benefit sky field versus visible Drago',()=>{a.equal(choice(x,'hold'),'hold');a.equal(choice(x,'lab'),'lab');a.equal(choice({...x,heldLab:false},'lab'),'hold');});
test('Lab can deny setup before pass or Shadow Mist but not productive action',()=>{a.equal(choice({...x,action:'pass'},'lab'),'lab');a.equal(choice({...x,action:'shadow-mist'},'lab'),'lab');a.equal(choice({...x,action:'other'},'lab'),null);});
test('preserve Temple, own wall, Lele, and non-thin turns',()=>{for(const y of [{stadium:'Temple of Sinnoh'},{active:'Mimikyu'},{ownBench:1},{turn:4},{dragon:false},{stadiumUnused:false}])a.equal(choice({...x,...y},'lab'),null);a.equal(choice({...x,heldLele:true,action:'pass'},'lab'),null);});
