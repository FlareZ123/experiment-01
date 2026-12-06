'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {decide}=require('../../simulation/twinleaf/2026-11/agent45-wall-frontier.cjs');
const q={pureThorns:true,wallActive:true,action:'AttackAction',card:null,benchBasic:false,stadium:'',exposed:2,funded:true,oppPrizes:4,ownDeck:20,handCount:6,canSupport:true,heldDraw:true,heldPickup:false,immediateKO:false};
test('closure refresh when threatened but not when safe',()=>{assert.equal(decide(q),'refresh-for-closure');for(const patch of [{exposed:0},{funded:false},{oppPrizes:6},{ownDeck:13},{canSupport:false},{heldPickup:true},{immediateKO:true},{pureThorns:false},{wallActive:false}])assert.equal(decide({...q,...patch}),null)});
test('only block nonwall basic or unnecessary Sky Field into Temple',()=>{assert.equal(decide({...q,action:'PlayCardAction',card:'Latias ex SSP',benchBasic:true}),'veto-exposure');assert.equal(decide({...q,action:'PlayCardAction',card:'Mimikyu PAL',benchBasic:true}),null);assert.equal(decide({...q,action:'PlayCardAction',card:'Sky Field',stadium:'Temple of Sinnoh',wallActive:false}),'veto-exposure')});
