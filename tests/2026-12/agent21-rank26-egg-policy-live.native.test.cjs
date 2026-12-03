'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const sim=path.join(root,'simulation');
const runner=require(path.join(sim,'evaluation/2026-11/agent36-v3-runner.cjs'));
const {buildNativeActionFrontier,dispatchSelectedNativeAction}=require(path.join(sim,'evaluation/2026-11/agent36-native-action-frontier.cjs'));
const {createKnownCapFreeActionEnumerator}=require(path.join(sim,'evaluation/2026-11/agent3-known-cap-free-action-enumerator.cjs'));
const {projectPrompt,dispatchPromptChoice}=require(path.join(sim,'evaluation/2026-11/agent36-prompt-projection.cjs'));
const protocol=require(path.join(sim,'evaluation/2026-11/agent49-policy-protocol.cjs'));
const policy=require(path.join(sim,'evaluation/2026-12/agent21-rank26-native-development-policy.cjs'));
const {stage}=require(path.join(sim,'twinleaf/agent47-rank26-zero-unown-one-lightning-native.cjs'));
const {physical,prepareCard}=require(path.join(sim,'twinleaf/rank26-unown-full-crisis-native.cjs'));
const {installDamagePumpSingleSourceHook}=require(path.join(sim,'twinleaf/damage-pump-single-source-hook.cjs'));
const {installLiveCopycatDevelopmentAdapter}=require(path.join(sim,'twinleaf/agent17-live-copycat-development.cjs'));

const enginePin=execFileSync('git',['-C',path.join(root,'vendor/twinleaf'),'rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(enginePin,runner.V3_FIXTURE.engineCommit);
process.env.AGENT36_TWINLEAF_COMMIT_SHA=enginePin;
// Initialize before stage(): headless fixture uses the same singleton.
const native=runner.loadNativeRoleDependencies({enginePin});
const {PlayerType,SlotType,ResolvePromptAction,GamePhase}=native;
const {PlayCardAction}=native.cardActions;
const {UseAbilityAction}=native.gameActions;
const bench=index=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index});
const ids=p=>physical(p).map(c=>c.id).sort((a,b)=>a-b);
const resolved=runner.resolvePrintedDeck(JSON.parse(fs.readFileSync(path.join(root,runner.V3_FIXTURE.candidatePath),'utf8')),native.CardManager.getInstance().getAllCards(),{label:'Hood Shield'});
const validationRandom=fn=>{
  const saved=Math.random;let state=0x9e3779b9;
  Math.random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
  try{return fn();}finally{Math.random=saved;}
};

function run(seat,starterName='Shadow Rider Calyrex V CRE'){
  const cologne=starterName==='Mimikyu PAL';
  const defender=cologne?runner.resolvePrintedDeck(JSON.parse(fs.readFileSync(path.join(root,'results/aichi-2026/2026-12/agent48-wall2-catcher-penny-v1.json'),'utf8')),native.CardManager.getInstance().getAllCards(),{label:'CatchPenny'}):resolved;
  // Conditional preparation only. No ordinary opening-deal/frequency claim.
  const {f,sourceIds}=stage(seat),own=f.own,opp=f.opponent;
  const names=defender.fullNames.slice();
  const activeIndex=names.indexOf(starterName);
  assert.ok(activeIndex>=0);
  const starter=names.splice(activeIndex,1)[0];
  let id=400000;
  const card=name=>{const c=native.CardManager.getInstance().getCardByName(name);assert.ok(c,name);c.id=id++;return c;};
  opp.active.cards.splice(0,opp.active.cards.length,card(starter));
  opp.hand.cards.splice(0,opp.hand.cards.length,...names.splice(0,7).map(card));
  opp.prizes.forEach(slot=>slot.cards.splice(0,slot.cards.length,card(names.shift())));
  opp.deck.cards.splice(0,opp.deck.cards.length,...names.map(card));
  const opponentIds=ids(opp);
  assert.equal(opponentIds.length,60);assert.equal(new Set(opponentIds).size,60);
  assert.deepEqual(physical(opp).map(c=>c.fullName).sort(),defender.fullNames.slice().sort());
  const restorePump=installDamagePumpSingleSourceHook();
  const adapter=installLiveCopycatDevelopmentAdapter();
  const receipts=[];
  try{
    const provenanceHook=adapter.onStoreCreated(f.store);
    const pending=()=>f.state.prompts.find(p=>p.result===undefined);
    const wait=()=>{while(pending()?.constructor.name==='WaitPrompt'){
      f.store.dispatch(new ResolvePromptAction(pending().id,null));
    }};
    const play=(name,target)=>{
      const i=own.hand.cards.findIndex(c=>c.name===name);assert.ok(i>=0,name);
      f.store.dispatch(new PlayCardAction(own.id,i,target));wait();assert.equal(pending(),undefined);
    };
    const squawk=own.active.cards[0],egg=own.bench[2].cards[0];
    assert.equal(squawk.name,'Squawkabilly ex');assert.equal(egg.name,'Exeggcute');
    own.active.cards[0]=egg;own.active.damage=0;
    own.bench[2].cards[0]=squawk;own.bench[2].damage=20;
    // Preserve all 60 physical cards while staging the published fourth Pump.
    while(own.hand.cards.filter(c=>c.name==='Damage Pump').length<4){
      const inDeck=own.deck.cards.find(c=>c.name==='Damage Pump');
      if(inDeck)own.deck.moveCardTo(inDeck,own.hand);
      else {
        const slot=own.prizes.find(x=>x.cards.some(c=>c.name==='Damage Pump'));assert.ok(slot);
        const j=slot.cards.findIndex(c=>c.name==='Damage Pump'),c=slot.cards[j];
        const replacement=own.deck.cards.shift();assert.ok(replacement);
        slot.cards[j]=replacement;own.hand.cards.push(c);
      }
    }
    for(const name of ['Bunnelby','Double Colorless Energy','Technical Machine: Crisis Punch'])prepareCard(own,name,own.hand);
    prepareCard(own,'Lightning Energy',own.discard);
    play('Bunnelby',bench(4));assert.equal(own.bench[4].damage,20);
    f.store.dispatch(new UseAbilityAction(own.id,'Dance of the Ancients',bench(1)));wait();
    const energy=pending();assert.equal(energy?.constructor.name,'AttachEnergyPrompt');
    const allocation=[{card:own.discard.cards.find(c=>c.name==='Lightning Energy'),to:bench(0)}];
    assert.ok(energy.validate(allocation,f.state));
    f.store.dispatch(new ResolvePromptAction(energy.id,allocation));wait();
    play('Double Colorless Energy',bench(0));play('Technical Machine: Crisis Punch',bench(0));
    // Remove spare held resources so the mobility-free branch is actually required.
    for(const c of own.hand.cards.slice())if(c.name!=='Damage Pump')own.hand.moveCardTo(c,own.deck);
    assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),opponentIds);
    assert.equal(own.hand.cards.length,4);assert.equal(opp.getPrizeLeft(),6);
    if(cologne){
      assert.equal(policy.jointPlan(native.observe(f.state,seat)),null,'no certified attack through live Safeguard');
      prepareCard(own,'Canceling Cologne',own.hand);
    }
    const starting=policy.jointPlan(native.observe(f.state,seat));
    assert.ok(starting?.power.requiresPromotion,'native observation must admit the sacrificial line');
    assert.equal(starting.donation.pumpsUsed,4);
    if(cologne)assert.equal(starting.power.actions[0].kind,'cologne');
    const worker=policy.createPolicy({role:'opponent',seat,policyVersion:policy.POLICY_VERSION,config:{}});
    for(let i=0;i<80;i++){
      const state=f.state,p=pending();
      if(!p&&state.phase===GamePhase.FINISHED)break;
      if(p?.constructor.name==='WaitPrompt'){wait();continue;}
      if(p&&p.playerId===opp.id){
        assert.equal(p.constructor.name,'ChoosePrizePrompt');
        // The defending player selects opaque legal Prize positions only.
        const picks=opp.prizes.filter(x=>x.cards.length).slice(0,p.options.count);
        assert.ok(p.validate(picks,state));f.store.dispatch(new ResolvePromptAction(p.id,picks));
        receipts.push({type:'opponent-prizes',remaining:opp.getPrizeLeft()});continue;
      }
      const observation=native.observe(state,seat);
      if(p){
        const projection=projectPrompt({prompt:p,state,actorSeat:seat,native,store:f.store,provenanceHook});
        assert.equal(projection.hostOnly,false);
        const req={role:'opponent',seat,observation,prompt:projection.promptProjection,actionFrontier:{items:[]}};
        const {decision,policyAudit}=worker.decideWithAudit(req);
        protocol.validatePolicyAudit(policyAudit,req,decision,policy.POLICY_VERSION);
        assert.notEqual(decision.kind,'abstain',JSON.stringify({prompt:projection.promptProjection,decision}));
        dispatchPromptChoice({store:f.store,prompt:p,state,actorSeat:seat,projection,decision,native,withValidationRandom:validationRandom});
        receipts.push({type:p.constructor.name,decision});
      }else{
        assert.equal(state.activePlayer,seat,'policy passed instead of finishing');
        const frontier=validationRandom(()=>buildNativeActionFrontier({state,actorSeat:seat,native,
          enumerator:createKnownCapFreeActionEnumerator({native,enginePin})}));
        const req={role:'opponent',seat,observation,actionFrontier:frontier.actionFrontier};
        const {decision,policyAudit}=worker.decideWithAudit(req);
        protocol.validatePolicyAudit(policyAudit,req,decision,policy.POLICY_VERSION);
        assert.equal(decision.kind,'select-action',JSON.stringify(decision));
        const selected=frontier.actionFrontier.items.find(x=>x.token===decision.token);
        assert.ok(selected);assert.notEqual(selected.kind,'pass');
        dispatchSelectedNativeAction({store:f.store,frontier,token:decision.token,state,actorSeat:seat,native,withValidationRandom:validationRandom});
        receipts.push({type:'root',selected});
        if(cologne&&selected.actorPrinting==='Canceling Cologne ASR'){
          const view=native.observe(f.state,seat);
          assert.deepEqual(view.opponentPublic.active.abilitySuppressions.find(x=>x.abilityName==='Safeguard'),{abilityName:'Safeguard',suppressed:true,reasonCode:'CANCELING_COLOGNE',sourcePrinting:'Canceling Cologne ASR'});
        }
      }
    }
    assert.equal(f.state.phase,GamePhase.FINISHED,JSON.stringify(receipts));
    assert.equal(f.state.winner,seat);assert.equal(f.state.turn,1);
    assert.equal(opp.getPrizeLeft(),1);
    assert.equal(own.discard.cards.filter(c=>c.name==='Damage Pump').length,4);
    assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),opponentIds);
    console.log('AGENT21_EGG_POLICY_NATIVE',JSON.stringify({seat,starterName,winner:seat,policy:policy.POLICY_VERSION,receipts,conditional:true,competitiveQualified:false}));
  }catch(error){
    console.error('AGENT21_EGG_POLICY_PARTIAL',JSON.stringify({seat,receipts,turn:f.state.turn,phase:f.state.phase,oppPrizes:opp.getPrizeLeft(),error:String(error?.message??error)}));
    throw error;
  }finally{adapter.restore();restorePump();}
}
for(const seat of [0,1])test('actor-only Egg starter policy wins on the prepared original 60, seat '+seat,()=>run(seat));

for(const seat of [0,1])test('actor-only Egg starter defeats Safeguard after native Cologne, seat '+seat,()=>run(seat,'Mimikyu PAL'));
