'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {removalWins}=require('../simulation/twinleaf/2026-11/agent45-ranger-break.cjs');
test('Covert Flight denies otherwise lethal Rondo, Ranger restores it',()=>assert.equal(removalWins({rawDamage:200,remainingHP:80,preventBasic:true}),true));
test('Rolling Iron damage reduction crossing KO threshold',()=>{assert.equal(removalWins({rawDamage:280,remainingHP:250,reduction:80}),true);assert.equal(removalWins({rawDamage:360,remainingHP:250,reduction:80}),false)});
test('never spend Supporter for nonlethal attack',()=>assert.equal(removalWins({rawDamage:60,remainingHP:80,preventBasic:true}),false));
test('requires actual funding and live weakness',()=>{assert.equal(removalWins({rawDamage:200,remainingHP:80,preventBasic:true,funded:false}),false);assert.equal(removalWins({rawDamage:200,remainingHP:80,preventBasic:true,weaknessLive:false}),false)});
test('no effect, no Ranger',()=>assert.equal(removalWins({rawDamage:200,remainingHP:80}),false));
