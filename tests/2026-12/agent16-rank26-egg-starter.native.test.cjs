'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const path=require('node:path');
const {stage}=require('../../simulation/twinleaf/agent47-rank26-zero-unown-one-lightning-native.cjs');
const {physical,prepareCard}=require('../../simulation/twinleaf/rank26-unown-full-crisis-native.cjs');
const {installDamagePumpSingleSourceHook}=require('../../simulation/twinleaf/damage-pump-single-source-hook.cjs');
const engine=name=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',name));
const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
const {UseAbilityAction,AttackAction}=engine('game/store/actions/game-actions');
const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
const {GamePhase}=engine('game/store/state/state');
const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
const bench=index=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index});
const active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
const discard=index=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.DISCARD,index});
const ids=p=>physical(p).map(c=>c.id).sort((a,b)=>a-b);

function run(seat){
  // Conditional, prepared exact original 60s. No acquisition or frequency claim.
  const {f,sourceIds,opponentIds}=stage(seat),own=f.own,opp=f.opponent;
  const receipts=[];
  const restore=installDamagePumpSingleSourceHook();
  const pending=()=>f.state.prompts.find(p=>p.result===undefined);
  const settle=(allowPromotion=false)=>{
    for(let i=0;i<30;i++){
      const p=pending();if(!p)return;
      const type=p.constructor.name;
      if(type==='WaitPrompt'){f.store.dispatch(new ResolvePromptAction(p.id,null));continue;}
      if(type==='ChoosePrizePrompt'){
        const actor=p.playerId===own.id?own:opp;
        assert.ok(p.playerId===own.id||p.playerId===opp.id);
        const picks=actor.prizes.filter(x=>x.cards.length).slice(0,p.options.count);
        assert.equal(p.validate(picks,f.state),true);
        f.store.dispatch(new ResolvePromptAction(p.id,picks));
        receipts.push({type,owner:p.playerId,count:picks.length,oppPrizes:opp.getPrizeLeft()});
        continue;
      }
      if(type==='ChoosePokemonPrompt'&&allowPromotion){
        assert.equal(p.playerId,own.id);
        const melo=own.bench.find(x=>x.getPokemonCard()?.name==='Meloetta ex');
        assert.ok(melo);assert.equal(p.validate([melo],f.state),true);
        f.store.dispatch(new ResolvePromptAction(p.id,[melo]));
        receipts.push({type,promoted:'Meloetta ex'});continue;
      }
      throw Error('Unexpected prompt '+type+' owner '+p.playerId);
    }
    throw Error('settlement limit');
  };
  const play=(name,target)=>{
    assert.equal(pending(),undefined);
    const i=own.hand.cards.findIndex(c=>c.name===name);assert.ok(i>=0,'held '+name);
    const c=own.hand.cards[i];f.store.dispatch(new PlayCardAction(own.id,i,target));
    assert.ok(!own.hand.cards.includes(c),'physical consumption '+name);
    return c;
  };
  const pump=(from,to,prizes,allowPromotion=false)=>{
    const card=play('Damage Pump',board),p=pending();
    assert.equal(p?.constructor.name,'MoveDamagePrompt');
    assert.equal(p.options.singleSourceTarget,true);
    const transfers=to.map(x=>({from,to:x}));
    assert.equal(p.validate(transfers,f.state),true);
    f.store.dispatch(new ResolvePromptAction(p.id,transfers));
    settle(allowPromotion);
    assert.ok(own.discard.cards.includes(card));
    assert.equal(opp.getPrizeLeft(),prizes);
    receipts.push({type:'Pump',from,to,oppPrizes:prizes});
  };
  const revive=index=>{
    const i=own.discard.cards.findIndex(c=>c.name==='Exeggcute');assert.ok(i>=0);
    const card=own.discard.cards[i];
    f.store.dispatch(new UseAbilityAction(own.id,'Propagation',discard(i)));settle();
    assert.ok(own.hand.cards.includes(card));
    const j=own.hand.cards.indexOf(card);
    f.store.dispatch(new PlayCardAction(own.id,j,bench(index)));settle();
    assert.equal(own.bench[index].getPokemonCard(),card);
    assert.equal(own.bench[index].damage,20);
  };
  try{
    // Swap actual original cards: 0-counter starting Egg, 20-counter Squawk
    // bench donor, Meloetta and Koko benched, second Egg at two counters.
    const squawk=own.active.cards[0],egg=own.bench[2].cards[0];
    assert.equal(egg.name,'Exeggcute');assert.equal(squawk.name,'Squawkabilly ex');
    own.active.cards[0]=egg;own.active.damage=0;
    own.bench[2].cards[0]=squawk;own.bench[2].damage=20;
    // Stage fourth original Pump once (not a native search).
    if(own.hand.cards.filter(c=>c.name==='Damage Pump').length<4){
      const inDeck=own.deck.cards.find(c=>c.name==='Damage Pump');
      if(inDeck)own.deck.moveCardTo(inDeck,own.hand);
      else{
        const slot=own.prizes.find(x=>x.cards.some(c=>c.name==='Damage Pump'));
        assert.ok(slot);const i=slot.cards.findIndex(c=>c.name==='Damage Pump');
        const c=slot.cards[i],replacement=own.deck.cards.shift();assert.ok(replacement);
        slot.cards[i]=replacement;own.hand.cards.push(c);
      }
    }
    assert.equal(own.hand.cards.filter(c=>c.name==='Damage Pump').length,4);
    for(const name of ['Bunnelby','Canceling Cologne','Double Colorless Energy','Technical Machine: Crisis Punch'])prepareCard(own,name,own.hand);
    prepareCard(own,'Lightning Energy',own.discard);
    assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),opponentIds);
    assert.equal(opp.getPrizeLeft(),6);
    play('Bunnelby',bench(4));settle();assert.equal(own.bench[4].damage,20);
    play('Canceling Cologne',board);settle();
    f.store.dispatch(new UseAbilityAction(own.id,'Dance of the Ancients',bench(1)));
    while(pending()?.constructor.name==='WaitPrompt'){const p=pending();f.store.dispatch(new ResolvePromptAction(p.id,null));}
    const energy=pending();assert.equal(energy?.constructor.name,'AttachEnergyPrompt');
    const light=own.discard.cards.find(c=>c.name==='Lightning Energy');
    const allocation=[{card:light,to:bench(0)}];assert.equal(energy.validate(allocation,f.state),true);
    f.store.dispatch(new ResolvePromptAction(energy.id,allocation));settle();
    assert.equal(own.bench[1].getPokemonCard(),undefined);
    play('Double Colorless Energy',bench(0));settle();
    play('Technical Machine: Crisis Punch',bench(0));settle();
    assert.equal(own.active.getPokemonCard(),egg);
    // 2 to active Egg from Meloetta; then 1+1 from Squawk knocks out both Eggs.
    pump(bench(0),[active,active],6);
    assert.equal(own.active.damage,20);
    pump(bench(2),[active,bench(3)],4,true);
    assert.equal(own.active.getPokemonCard()?.name,'Meloetta ex');
    assert.equal(own.discard.cards.filter(c=>c.name==='Exeggcute').length,2);
    // Native promotion may leave different free slots; select currently empty.
    let free=own.bench.map((x,i)=>x.getPokemonCard()?null:i).filter(i=>i!==null);
    const e1=free[0],e2=free[1];revive(e1);revive(e2);
    const donor=own.bench.findIndex(x=>x.getPokemonCard()?.name==='Bunnelby');
    assert.ok(donor>=0);
    pump(bench(donor),[bench(e1),bench(e2)],2);
    revive(e1);revive(e2);
    pump(bench(e1),[bench(e2)],1);
    assert.equal(own.active.getPokemonCard()?.name,'Meloetta ex');
    assert.equal(f.state.turn,1);assert.equal(f.state.activePlayer,seat);
    f.store.dispatch(new AttackAction(own.id,'Crisis Punch'));settle();
    assert.equal(f.state.phase,GamePhase.FINISHED);assert.equal(f.state.winner,seat);
    assert.equal(opp.active.getPokemonCard(),undefined);
    assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),opponentIds);
    assert.equal(own.discard.cards.filter(c=>c.name==='Damage Pump').length,4);
    assert.equal(own.discard.cards.some(c=>c.name==='Escape Rope'||c.name==='Float Stone'),false);
    assert.equal(receipts.filter(x=>x.type==='Pump').length,4);
    return {seat,winner:f.state.winner,receipts,original60BothSeatsConserved:true,firstTurnNative:true,usedMobilityCards:false,staged:true,competitiveQualified:false};
  }finally{restore();}
}
for(const seat of [0,1])test('rank26 starting Egg four-Pump native terminal seat '+seat,()=>console.log('AGENT16_EGG_START',JSON.stringify(run(seat))));
