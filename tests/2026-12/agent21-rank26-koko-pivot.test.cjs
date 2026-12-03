'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const p=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
const K='Tapu Koko Prism Star TEU',B='Bunnelby PRC',U='Unown AOR',L='Lightning Energy MEE',F='Float Stone BKT',R='Escape Rope BST',DCE='Double Colorless Energy SUM';
const poke=(printing,energies=[],tools=[],retreat=['C'])=>({printing,hp:100,damage:0,energies,tools,printed:{retreatCost:retreat}});
function obs(){return {globalTurn:7,actorSeat:1,ownHand:[F,R,'Iono PAL'],ownPublic:{active:poke(K,[],[F]),bench:[poke(B),poke(U)],deckCount:20,prizeCount:6,discard:[L]},opponentPublic:{active:poke('Shadow Rider Calyrex VMAX CRE',['Psychic Energy CRE']),bench:[poke('Mimikyu PAL')],deckCount:24,prizeCount:4}};}
const a=(kind,printing,i,zone='bench')=>({kind,actorPrinting:printing,publicMetadata:{handIndex:0,targetSeat:'actor',targetZone:zone,targetIndex:i,isOwnerVisible:true}});
test('Koko pivot preserves Bunnelby on bench and prefers expendable active',()=>{
 const o=obs();assert.equal(p.kokoPivot(o).index,1);assert.equal(p.scoreRoot(a('retreat',K,1),o),1900);assert.equal(p.scoreRoot(a('retreat',K,0),o),0);
});
test('Koko pivot needs actual acceleration and cannot interfere with first turn',()=>{
 const o=obs();assert.equal(p.kokoPivot({...o,globalTurn:1}),null);
 assert.equal(p.kokoPivot({...o,ownPublic:{...o.ownPublic,discard:[]}}),null);
 assert.equal(p.kokoPivot({...o,ownPublic:{...o.ownPublic,bench:[poke(B)]}}),null);
 assert.equal(p.kokoPivot({...o,ownPublic:{...o.ownPublic,bench:[poke(B,[L]),poke(U)]}}),null);
});
test('use Float or Rope only when the temporary pivot exists',()=>{
 const o=obs();o.ownPublic.active.tools=[];
 assert.equal(p.scoreRoot(a('play-card',F,0,'active'),o),1190);
 assert.equal(p.scoreRoot(a('play-card',R,0),o),1690);
});
test('post-donk draw valuation protects physical Bunnelby and scarce fuel',()=>{
 const o=obs();assert.ok(p.lateRecoveryNeeds(o,[]).some(x=>x.keys.includes('L')&&x.weight===400));
 assert.equal(p.lateDiscardReset(o,[DCE],6),-Infinity);
 o.ownPublic.bench=[poke(U)];assert.equal(p.lateDiscardReset(o,[B],6),-Infinity);
 assert.equal(p.lateTrainerScore(o,'DP'),0);
 assert.ok(Number.isFinite(p.lateDiscardReset(o,['Damage Pump LOR','Risky Ruins MEG'],6)));
});
