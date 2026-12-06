'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {resolveManifest}=require('../simulation/twinleaf/resolve-field.cjs');
const d=require('../results/aichi-2026/2026-12/agent31-lab-lean-v1.json');
function resolve(deck){return resolveManifest({source:'SM217 exact-print test',decks:[deck]},{allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true}).decks[0]}
test('LabLean resolves all 60, records exact SM217 metadata alias',()=>{const x=resolve(d);assert.equal(x.deckSize,60);assert.equal(x.playableUnderEngine,true);assert.ok(x.modifications.some(m=>m.reason==='verified-smp-sm217-prefix-metadata-alias'&&m.resolvedId==='Trevenant & Dusknoir-GX SMP'&&m.count===1));});
test('nonmatching promo number must not resolve via alias',()=>{const a=JSON.parse(JSON.stringify(d));a.cards.find(c=>c.name==='Trevenant & Dusknoir-GX').printing.number='SM216';const x=resolve(a);assert.equal(x.deckSize,59);assert.equal(x.playableUnderEngine,false);});
test('Forest Bridge inherits same exact metadata alias',()=>{const a=require('../results/aichi-2026/2026-12/agent8-forest-bridge-v1.json');const x=resolve(a);assert.equal(x.deckSize,60);assert.equal(x.playableUnderEngine,true);});
