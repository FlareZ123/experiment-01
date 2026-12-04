'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {targetScore,choosePrizePlan,sealHost}=require('../simulation/twinleaf/2026-11/agent31-prize-closure.cjs');
const t=(name,hp,damage=0,totalPsychic=4,tools=[],stadium='')=>targetScore({name,hp,damage,totalPsychic,tools,stadium});
test('damaged Clefairy active is a conservative two-prize hit at four Psychic',()=>assert.deepEqual(t("Lillie's Clefairy ex JTG",190,100),{prizes:2,lower:100,energy:0,remaining:90}));
test('do not treat Safeguard, unknown effects, damage tools or unknown Stadium as ordinary',()=>{
 for(const r of [t('Mimikyu PAL',70),t('Unlisted',10),t('Girafarig LOT',90,0,10,['Bravery Charm']),t('Girafarig LOT',90,0,10,[],'Wondrous Labyrinth Prism Star')])assert.equal(r,null);
});
test('terminal direct wins before gust; otherwise choose reachable prize target',()=>{
 const small={prizes:1},large={prizes:2,index:3,energy:0};
 assert.equal(choosePrizePlan({left:1,active:small,bench:[large],activeEnergy:0}).kind,'direct-terminal');
 assert.deepEqual(choosePrizePlan({left:2,active:small,bench:[large],activeEnergy:0}),{kind:'gust-terminal',target:large});
});
test('one-to-two improvement only with four or fewer prizes and quiet active',()=>{
 const active={prizes:1},target={prizes:2,index:2,energy:0};
 assert.equal(choosePrizePlan({left:4,active,bench:[target],activeEnergy:0}).kind,'gust-increment');
 assert.equal(choosePrizePlan({left:4,active,bench:[target],activeEnergy:3}),null);
 assert.equal(choosePrizePlan({left:5,active,bench:[target],activeEnergy:0}),null);
});
test('do not spend double gust for a lower-value KO',()=>{
 const active={prizes:2},one={prizes:1,index:0};
 assert.equal(choosePrizePlan({left:6,active,bench:[one],activeEnergy:2}).kind,'preserve-gust');
 assert.equal(choosePrizePlan({left:6,active,bench:[{prizes:3,index:1}],activeEnergy:2}),null);
});
test('Forest Seal Stone host requires a V, not GX or ex',()=>{
 assert.equal(sealHost('Shadow Rider Calyrex V CRE'),true);
 assert.equal(sealHost('Shadow Rider Calyrex VMAX CRE'),true);
 assert.equal(sealHost('Tapu Lele-GX GRI'),false);
 assert.equal(sealHost('Latias ex SSP'),false);
});
