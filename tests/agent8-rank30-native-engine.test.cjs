'use strict';const test=require('node:test');const assert=require('node:assert/strict');const {discardScore}=require('../simulation/twinleaf/2026-12/agent8-rank30-native-engine.cjs');
const c=n=>({name:n});const context={turn:4,hasClef:true,patch:true,manual:true,wallActive:false};
test('preserve last manual Energy unless attachment already spent',()=>{const p=c('Psychic Energy');assert.ok(discardScore(p,[p],context)<0);assert.ok(discardScore(p,[p],{...context,manual:false})>0);assert.ok(discardScore(p,[p,c('Telepathic Psychic Energy')],context)>0)});
test('dead VIP is preferred, keep essential sole patch and telepath',()=>{for(const n of ['Wondrous Patch','Telepathic Psychic Energy',"Lillie's Clefairy ex",'Battle Compressor']){const p=c(n);assert.ok(discardScore(p,[p],context)<0)}assert.equal(discardScore(c('Battle VIP Pass'),[],context),100)});
test('preserve Lele when wall is active',()=>{const p=c('Tapu Lele-GX');assert.ok(discardScore(p,[p],{...context,wallActive:true})<0)});
