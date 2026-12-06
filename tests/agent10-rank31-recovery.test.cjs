'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {recoveryGoal,chooseStrategicBlast}=require('../simulation/twinleaf/2026-11/agent10-rank31-recovery.cjs');
const g={board:['Tapu Lele-GX GRI','Dusclops PRE','Dusclops PRE'],hand:['Rescue Stretcher GRI','Rescue Stretcher GRI'],discard:['Dusknoir PRE'],enemy:['Mimikyu PAL','Shadow Rider Calyrex V CRE'],benchFree:true,canItem:true,opponentPrizes:5};
test('recover discarded Dusknoir into existing Dusclops host from actual native failure',()=>{
 assert.deepEqual(recoveryGoal(g),{item:'Rescue Stretcher GRI',target:'Dusknoir PRE'});
 for(const patch of [{board:['Tapu Lele-GX GRI']},{hand:['Dusknoir PRE','Rescue Stretcher GRI']},{canItem:false},{discard:[]},{opponentPrizes:1}])assert.equal(recoveryGoal({...g,...patch}),null);
});
test('Carrier retrieves small evolution but never Dusknoir',()=>{
 assert.equal(recoveryGoal({...g,hand:['Rescue Carrier EVS']}),null);
 assert.deepEqual(recoveryGoal({...g,board:['Duskull PRE'],hand:['Rescue Carrier EVS'],discard:['Dusclops PRE']}),{item:'Rescue Carrier EVS',target:'Dusclops PRE'});
});
const b={ownBoard:3,opponentPrizes:4,bellReady:true,engineEstablished:false,bombs:[{key:0,budget:50},{key:1,budget:130}],targets:[{key:-1,name:'Mimikyu PAL',hp:70,energy:1},{key:0,name:'Shadow Rider Calyrex V CRE',hp:210,energy:0}]};
test('one-for-one blast is justified to preserve public Bell against funded wall',()=>{
 assert.equal(chooseStrategicBlast(b).from,1);
 assert.equal(chooseStrategicBlast({...b,targets:[{...b.targets[0],hp:50},b.targets[1]]}).from,0);
 for(const patch of [{bellReady:false},{engineEstablished:true},{opponentPrizes:1},{ownBoard:1},{targets:[{...b.targets[0],energy:0},b.targets[1]]}])assert.equal(chooseStrategicBlast({...b,...patch}),null);
});
test('board out beats immediate prize efficiency, without losing final opponent prize',()=>{
 assert.equal(chooseStrategicBlast({...b,bellReady:false,engineEstablished:true,targets:[{key:-1,name:'Marshadow UNB',hp:50,energy:0}]}).reason,'board-out');
});
