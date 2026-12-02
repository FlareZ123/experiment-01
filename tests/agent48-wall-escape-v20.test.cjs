'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {escapeOrder,mobilitySearchOrder}=require('../simulation/twinleaf/2026-11/agent48-wall-escape-v20.cjs');
test('do not pay a Supporter or burn a connector when retreat already legal',()=>assert.deepEqual(escapeOrder({retreatLegal:true,opponentBench:true,supporterAvailable:true}),['retreat']));
test('spent attached Tool requires Field Blower plus Float Stone, then Prime or Supporter',()=>assert.deepEqual(escapeOrder({hasTool:true,floatHeld:true,blowerHeld:true,opponentBench:true,basic:false,supporterAvailable:true}),['Field Blower','Prime Catcher','Cassius','Tate & Liza','Guzma']));
test('Penny cannot pick up VMAX, and no opponent Bench means no Guzma/Prime',()=>assert.deepEqual(escapeOrder({hasTool:true,basic:false,supporterAvailable:true,opponentBench:false}),['Cassius','Tate & Liza']));
test('search for missing member of Field Blower + Float Stone pair before consuming another Supporter',()=>assert.equal(mobilitySearchOrder({hasTool:true,floatHeld:true,blowerHeld:false,opponentBench:true,supporterAvailable:true})[0],'Field Blower'));
