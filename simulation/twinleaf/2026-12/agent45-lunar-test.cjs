'use strict';const assert=require('node:assert/strict');const {priorities,damage}=require('./agent45-lunar-pilot.cjs');
assert.equal(damage(3,{fairy:true}),240);assert.equal(damage(3,{fairy:true,glasses:true}),360);assert.equal(damage(4,{fairy:true}),300);assert.equal(damage(3,{fairy:true,reduction:80}),160);
assert.deepEqual(priorities({board:['Lunatone'],opponent:['Regidrago V'],free:4,active:'Lunatone'}),['Solrock','Solrock',"Lillie's Clefairy ex",'Solrock']);
assert.equal(priorities({board:['Solrock'],opponent:['Regidrago V'],free:2,active:'Solrock'})[0],'Lunatone');
assert.deepEqual(priorities({board:['Lunatone'],free:0}),[]);
console.log('Lunar pure tests passed');
