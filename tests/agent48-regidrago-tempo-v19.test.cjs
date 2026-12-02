'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {apexMissing,templeDenialValue,permitRondoPivot}=require('../simulation/twinleaf/2026-11/agent48-regidrago-tempo-v17.cjs');
test('Temple suppresses funded or one-attachment-away DDE Apex',()=>{
 assert.equal(apexMissing(['Double Dragon Energy','Grass Energy'],false),0);
 assert.equal(apexMissing(['Double Dragon Energy','Grass Energy'],true),2);
 assert.equal(templeDenialValue([['Double Dragon Energy']]),true);
 assert.equal(templeDenialValue([['Double Dragon Energy','Double Dragon Energy']]),true);
 assert.equal(templeDenialValue([['Grass Energy','Grass Energy','Fire Energy','Double Dragon Energy']]),false);
 assert.equal(templeDenialValue([['Grass Energy','Fire Energy']]),false);
});
test('Rondo pivot into an unfunded support target must not abandon an already usable active during DDE threat',()=>{
 const x={dragon:false,projectedKO:false,threat:true,activeFunded:true,activeProtected:false};
 assert.equal(permitRondoPivot(x),false);
 assert.equal(permitRondoPivot({...x,dragon:true}),true);
 assert.equal(permitRondoPivot({...x,projectedKO:true}),true);
 assert.equal(permitRondoPivot({...x,threat:false}),true);
 assert.equal(permitRondoPivot({...x,activeFunded:false,activeProtected:true}),false);
 assert.equal(permitRondoPivot({...x,activeFunded:false}),true);
});
