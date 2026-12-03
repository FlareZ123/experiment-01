'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const p=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
const B='Bunnelby PRC',M='Meloetta ex BLK',DCE='Double Colorless Energy SUM',L='Lightning Energy MEE',TM='Technical Machine: Crisis Punch PAF';
const poke=(printing,energies=[],tools=[],retreat=['Colorless','Colorless'])=>({printing,energies,tools,hp:printing===B?60:180,damage:0,printed:{retreatCost:retreat}});
function obs({turn=5,prizes=4,deck=12,benched=true,benEnergy=[],activeEnergy=[],stadium=[],hand=[B,L,DCE,TM],enemyActiveEnergy=['Psychic Energy CRE','Psychic Energy CRE']}={}){
 return {globalTurn:turn,actorSeat:1,ownHand:hand,ownPublic:{active:poke(M,activeEnergy),bench:benched?[poke(B,benEnergy)]:[],discard:[],lostZone:[],deckCount:20,prizeCount:6,stadium:[]},
 opponentPublic:{active:poke('Shadow Rider Calyrex VMAX CRE',enemyActiveEnergy),bench:[poke('Shadow Rider Calyrex V CRE')],deckCount:deck,prizeCount:prizes,stadium}};
}
const play=(printing,index=0,zone='bench')=>({kind:'play-card',actorPrinting:printing,publicMetadata:{handIndex:0,targetSeat:'actor',targetZone:zone,targetIndex:index,isOwnerVisible:true}});
test('turn-one actions unchanged by late branch',()=>assert.equal(p.lateScore(play(B),obs({turn:1,benched:false})),null));
test('Bunnelby is benched and receives Lightning even with Meloetta in play',()=>{
 assert.ok(p.lateScore(play(B),obs({benched:false}))>0);
 const o=obs();
 assert.ok(p.lateScore(play(L),o)>p.lateScore(play(DCE),o));
 assert.equal(p.lateScore(play(DCE,0,'active'),o),0);
 assert.equal(p.lateScore(play(L),obs({benEnergy:[L]})),0);
 assert.ok(p.lateScore(play(DCE),obs({prizes:2,benEnergy:[L]}))>0);
});
test('do not sacrifice Bunnelby into powered opponent with thick deck',()=>{
 const o=obs({benEnergy:[L],deck:24});
 assert.equal(p.lateBReady(o,{zone:'bench',index:0,p:o.ownPublic.bench[0]}),false);
 const n=obs({benEnergy:[L],deck:7});
 assert.equal(p.lateBReady(n,{zone:'bench',index:0,p:n.ownPublic.bench[0]}),true);
});
test('Crisis Punch pivot requires effective three energy including Temple effect',()=>{
 const o=obs({prizes:1,benEnergy:[L,DCE]});
 assert.equal(p.lateBReady(o,{zone:'bench',index:0,p:o.ownPublic.bench[0]}),true);
 const n=obs({prizes:1,benEnergy:[L,DCE],stadium:['Temple of Sinnoh ASR']});
 assert.equal(p.effectiveEnergy(n,n.ownPublic.bench[0]),2);
 assert.equal(p.lateBReady(n,{zone:'bench',index:0,p:n.ownPublic.bench[0]}),false);
});
test('mill gust only targets energyless high-retreat bench when behind',()=>{
 const o=obs({deck:10});
 o.ownPublic.active=poke(B,[L]);o.ownPublic.bench=[];
 assert.equal(p.lateGustTarget(o).index,0);
 o.opponentPublic.bench.push(poke('Latias ex SSP'));
 assert.equal(p.lateGustTarget(o),null);
});
