'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {shouldThinDenial,chooseGustTarget}=require('../simulation/twinleaf/2026-11/agent31-thin-denial.cjs');
const state={turn:2,active:'Tapu Lele-GX GRI',boardCount:1,visibleDragoV:true,dragoFunded:false,handNames:['Shadow Rider Calyrex VMAX CRE','Fog Crystal','Psychic Energy','Prime Catcher'],manual:true,itemFree:true,benchTarget:true,stadium:''};
test('live four-card conversion',()=>assert.equal(shouldThinDenial(state),true));
for(const [name,patch] of Object.entries({first:{turn:1},later:{turn:4},backup:{boardCount:2},funded:{dragoFunded:true},unseen:{visibleDragoV:false},noManual:{manual:false},locked:{itemFree:false},noTarget:{benchTarget:false},labyrinth:{stadium:'Wondrous Labyrinth Prism Star'},noPrime:{handNames:state.handNames.slice(0,3)},draw:{handNames:[...state.handNames,'Iono']},fss:{handNames:[...state.handNames,'Forest Seal Stone']}}))test(name,()=>assert.equal(shouldThinDenial({...state,...patch}),false));
test('gust chooses only legal low-funding targets',()=>assert.equal(chooseGustTarget([{index:0,legal:false,energy:0,retreat:4,hp:10},{index:1,legal:true,energy:1,retreat:3,hp:40},{index:2,legal:true,energy:0,retreat:1,hp:60},{index:3,legal:true,energy:0,retreat:2,hp:80}]),3));
