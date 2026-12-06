'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {psychicReady,claydolTool,claydolTradeAllowed}=require('../simulation/twinleaf/2026-12/agent47-claydol-policy.cjs');
const trade=(mode,over={})=>claydolTradeAllowed({protection:{mode},ownBench:1,ownPrizes:4,oppPrizes:3,targetName:'Regidrago VSTAR',...over});
test('one Psychic, basic under Temple, Reversal only when behind',()=>{
 assert(psychicReady(['Psychic Energy'],[],'Temple of Sinnoh',false));
 assert(!psychicReady(['Blend Energy GRPD'],[],'Temple of Sinnoh',true));
 assert(psychicReady([],['Reversal Energy'],'Artazon',true));
 assert(!psychicReady([],['Reversal Energy'],'Artazon',false));
 assert(!psychicReady([],['Triple Acceleration Energy'],'Artazon',true));
});
test('Charm survival includes poison, burn, damage and Tool suppression',()=>{
 assert.equal(claydolTool({held:['Big Charm'],damage:0}).mode,'survive');
 assert.equal(claydolTool({attached:['Big Charm'],damage:20,poisoned:true}).mode,'sacrifice');
 assert.equal(claydolTool({held:['Big Charm','Life Dew'],damage:20,poisoned:true}).mode,'zero-prize');
 assert.equal(claydolTool({attached:['Life Dew'],suppressed:true}).mode,'sacrifice');
 assert.equal(claydolTool({attached:['Float Stone'],held:['Life Dew']}).mode,'sacrifice');
 assert.equal(claydolTool({attached:['Big Charm'],burned:true,poisoned:true}).mode,'sacrifice');
});
test('sacrifice must not lose before poisoned target checks up',()=>{
 assert(trade('sacrifice'));
 assert(!trade('sacrifice',{oppPrizes:1}));
 assert(!trade('sacrifice',{ownBench:0}));
 assert(!trade('zero-prize',{ownBench:0}));
 assert(trade('zero-prize',{oppPrizes:1}));
 assert(trade('survive',{ownBench:0,oppPrizes:1}));
 assert(!trade('sacrifice',{targetName:'Radiant Alakazam'}));
 assert(trade('sacrifice',{targetName:'Radiant Alakazam',ownPrizes:1}));
});
