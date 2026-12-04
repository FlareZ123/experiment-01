'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {withPaperFusionStrikeEnergy}=require('../simulation/twinleaf/agent31-paper-fse-hook.cjs');
class Place{constructor(target){this.target=target;this.preventDefault=false;}}
class Energy{reduceEffect(s,state,e){if(e instanceof Place)e.preventDefault=true;else e.native=true;return state;}}
const deps={FusionStrikeEnergy:Energy,PlaceDamageCountersEffect:Place};
test('FSE hook bypasses only unconditional branch, does not clear unrelated blockers, restores reducer',()=>{
 const energy=new Energy(),original=Energy.prototype.reduceEffect,state={turn:3};
 const target={energies:{cards:[energy]},getPokemonCard:()=>({fullName:'Genesect V FST'})};
 const x=withPaperFusionStrikeEnergy(()=>{
  const e=new Place(target);energy.reduceEffect(null,state,e);assert.equal(e.preventDefault,false);
  const already=new Place(target);already.preventDefault=true;energy.reduceEffect(null,state,already);assert.equal(already.preventDefault,true);
  const other={};energy.reduceEffect(null,state,other);assert.equal(other.native,true);
 },deps);
 assert.equal(x.audit.bypassedOverbroadCounterEffects,2);assert.equal(Energy.prototype.reduceEffect,original);
 assert.throws(()=>withPaperFusionStrikeEnergy(()=>{throw Error('test');},deps),/test/);
 assert.equal(Energy.prototype.reduceEffect,original);
});
