'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {eligible}=require('../simulation/twinleaf/2026-11/agent31-terminal-gust.cjs');
const base={prizes:2,active:'Shadow Rider Calyrex VMAX CRE',psychic:3,total:7,targetName:'Dedenne GX',hp:160,damage:0,tools:0,activeTools:0,stadium:'Silent Lab'};
test('immediate two-prize conversion',()=>assert.equal(eligible(base),true));
test('refuse insufficient, tool, wrong attacker, stadium or prize state',()=>{for(const bad of [{total:5},{prizes:3},{psychic:2},{tools:1},{activeTools:1},{targetName:'Mimikyu'},{stadium:'Wondrous Labyrinth Prism Star'}])assert.equal(eligible({...base,...bad}),false);});
