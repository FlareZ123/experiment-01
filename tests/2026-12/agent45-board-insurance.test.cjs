'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {candidates,dragoThreat}=require('../../simulation/twinleaf/2026-11/agent45-board-insurance.cjs');
const q={action:'AttackAction',ownCount:1,enemyCount:2,prizes:4,active:"Lillie's Clefairy ex JTG",remaining:80,dragoThreat:true,heldMax:true,basics:[{index:0,fullName:'Latias ex SSP',hp:210},{index:1,fullName:"Lillie's Clefairy ex JTG",hp:190},{index:2,fullName:'Mimikyu PAL',hp:70},{index:3,fullName:'Shadow Rider Calyrex V CRE',hp:210}]};
test('select engine over alternative, reject Trifrost-fragile body',()=>assert.deepEqual(candidates(q).map(x=>x.index),[3,1,0]));
test('recognize funded public Drago without assuming hidden cards',()=>{assert.equal(dragoThreat([{name:'Regidrago VSTAR',energy:['Double Dragon Energy']}],''),true);assert.equal(dragoThreat([{name:'Regidrago VSTAR',energy:['Double Dragon Energy']}],'Temple of Sinnoh'),false);assert.equal(dragoThreat([{name:'Iron Thorns ex',energy:['Double Colorless Energy']}],''),false)});
test('do not expose unnecessary liability',()=>{for(const x of [{ownCount:2},{enemyCount:1},{prizes:2},{active:'Mimikyu PAL'},{remaining:230},{dragoThreat:false},{action:'PlayCardAction'}])assert.deepEqual(candidates({...q,...x}),[])});
