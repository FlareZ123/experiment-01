'use strict';
const test=require('node:test'),assert=require('node:assert/strict');const {missingRoots,ghCost}=require('../simulation/twinleaf/2026-12/agent31-rank2-native-lock.cjs');
test('evolved roots not duplicated',()=>assert.deepEqual(missingRoots(['Vileplume AOR','Herdier SUM'],['Bunnelby PRC'],()=>true),['Pidgey MEW']));
test('GH discard preserves single lock components',()=>{const h=['Guzma & Hala CEC','Gloom UNB','Stoutland BCR','Tag Call CEC','Cassius XY'].map(fullName=>({fullName}));assert.deepEqual(ghCost(h,h[0]),h.slice(3));});
