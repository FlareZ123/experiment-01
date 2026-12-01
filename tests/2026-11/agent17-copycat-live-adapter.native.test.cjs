'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {initializeCards}=require('../../simulation/twinleaf/headless.cjs');
const {actorObservation}=require('../../simulation/twinleaf/actor-observation-contract.cjs');
const {installLiveCopycatDevelopmentAdapter}=require('../../simulation/twinleaf/agent17-live-copycat-development.cjs');
const projection=require('../../simulation/evaluation/2026-11/agent36-prompt-projection.cjs');
const protocol=require('../../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');
const candidate=require('../../simulation/evaluation/2026-11/agent46-candidate-policy.cjs');
const output=path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output');
const engine=name=>require(path.join(output,name));
const {Store}=engine('game/store/store');
const {Player}=engine('game/store/state/player');
const {CardList}=engine('game/store/state/card-list');
const {GamePhase}=engine('game/store/state/state');
const {AttackAction}=engine('game/store/actions/game-actions');
const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
const {clearCopyAttackSessionsForTests}=engine('game/store/prefabs/copy-attack-delegation');
const {isGXAttack}=require('../../simulation/twinleaf/copycat-multiattack-history.cjs');

test('GX classification includes printed attacks missing native metadata',()=>{
  for(const name of ['Pale Moon-GX','Tingly Return-GX','Strafe-GX','Altered Creation-GX'])
    assert.equal(isGXAttack({name,gxAttack:false}),true);
  assert.equal(isGXAttack({name:'Apex Dragon',copycatAttack:true}),false);
  assert.equal(isGXAttack({name:'Ghost Eye'}),false);
});
for(const seat of [0,1]){
  test('actual preceding Apex -> actor receipt -> candidate Copycat -> projected Timeless-GX, seat '+seat,()=>{
    const manager=initializeCards();
    const card=name=>{const c=manager.getCardByName(name);assert.ok(c,name);return c;};
    clearCopyAttackSessionsForTests();
    const adapter=installLiveCopycatDevelopmentAdapter();
    let hook;
    try{
      const store=new Store({onStateChange(){}});
      hook=adapter.onStoreCreated(store);
      const state=store.state;
      const owner=new Player(),opponent=new Player();
      owner.id=101+seat;opponent.id=202-seat;
      const mimikyu=card('Mimikyu GRI'),regidrago=card('Regidrago VSTAR SIT');
      const dialga=card('Dialga-GX UPR'),dratini=card('Dratini OBF');
      owner.active.cards.push(mimikyu,card('Psychic Energy SVE'),card('Psychic Energy SVE'));
      owner.discard.cards.push(dialga);
      opponent.active.cards.push(regidrago,card('Grass Energy SVE'),card('Grass Energy SVE'),card('Fire Energy SVE'));
      opponent.discard.cards.push(dratini);
      state.players=seat===0?[owner,opponent]:[opponent,owner];
      for(const player of state.players){
        player.prizes=Array.from({length:6},()=>CardList.fromList(['Psychic Energy SVE']));
        player.deck=CardList.fromList(Array(12).fill('Psychic Energy SVE'));
      }
      state.activePlayer=1-seat;state.phase=GamePhase.PLAYER_TURN;state.turn=4;
      store.dispatch(new AttackAction(opponent.id,'Apex Dragon'));
      const prior=state.prompts.find(p=>p.constructor.name==='ChooseAttackPrompt'&&p.result===undefined);
      assert.ok(prior);
      store.dispatch(new ResolvePromptAction(prior.id,dratini.attacks[0]));
      for(let i=0;state.activePlayer!==seat||state.phase!==GamePhase.PLAYER_TURN;i++){
        assert.ok(i<10,'expected a real turn transition');
        const wait=state.prompts.find(p=>p.constructor.name==='WaitPrompt'&&p.result===undefined);
        assert.ok(wait);
        store.dispatch(new ResolvePromptAction(wait.id,null));
      }
      const root=actorObservation(state,seat);
      const receipt=adapter.eventReceipt(state,seat,null,null,root);
      protocol.validatePublicEventReceipt(receipt,root);
      assert.equal(receipt.opponentCopycatChoices.length,1);
      assert.equal(receipt.opponentCopycatChoices[0].attackName,'Apex Dragon');
      assert.equal(receipt.opponentCopycatChoices[0].copycatAttack,true);
      // The staged test gives the actor only the two actually legal end-turn
      // choices; the full developmental game enumerates the complete frontier.
      const policy=candidate.createPolicy({role:'candidate',seat,
        policyVersion:candidate.POLICY_VERSION,config:{}});
      const decision=policy.decide({role:'candidate',seat,observation:root,prompt:null,
        publicEventReceipt:receipt,actionFrontier:{schema:protocol.FRONTIER_SCHEMA,items:[
          {kind:'attack',token:'copy',actorPrinting:'Mimikyu GRI',attackName:'Copycat'},
          {kind:'pass',token:'pass'}]}});
      assert.equal(decision.token,'copy');
      store.dispatch(new AttackAction(owner.id,'Copycat'));
      const prompt=state.prompts.find(p=>p.constructor.name==='ChooseAttackPrompt'&&p.result===undefined);
      assert.ok(prompt,'native Copycat must open the real Apex Dragon prompt');
      const view=actorObservation(state,seat);
      const pendingReceipt=adapter.eventReceipt(state,seat,null,null,view);
      const projected=projection.projectPrompt({prompt,state,actorSeat:seat,native:{Store,ResolvePromptAction},
        store,provenanceHook:hook});
      assert.equal(projected.hostOnly,false);
      assert.equal(projected.promptProjection.source.copiedSourcePrinting,'Regidrago VSTAR SIT');
      assert.equal(projected.promptProjection.source.copiedAttackName,'Apex Dragon');
      const choice=policy.decide({role:'candidate',seat,observation:view,
        prompt:projected.promptProjection,publicEventReceipt:pendingReceipt,
        actionFrontier:{schema:protocol.FRONTIER_SCHEMA,items:[]}});
      const item=projected.promptProjection.choices.find(x=>x.token===choice.token);
      assert.equal(item?.publicMetadata?.sourceAttack,'Timeless-GX');
      projection.dispatchPromptChoice({store,prompt,state,actorSeat:seat,projection:projected,
        decision:choice,native:{Store,ResolvePromptAction}});
      assert.equal(owner.usedGX,true);
      assert.equal(owner.usedTurnSkip,true);
      assert.equal(opponent.active.damage,150);
      assert.equal(state.playerLastAttack[owner.id].attack.name,'Copycat');
      assert.equal(regidrago.attacks[0].copycatAttack,true);
    }finally{
      hook?.restore();
      adapter.restore();
      clearCopyAttackSessionsForTests();
      assert.equal(adapter.restored,true);
    }
  });
}
