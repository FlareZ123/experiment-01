'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {initializeCards}=require('../../simulation/twinleaf/headless.cjs');
const {installLiveCopycatDevelopmentAdapter}=require('../../simulation/twinleaf/agent17-live-copycat-development.cjs');
const projection=require('../../simulation/evaluation/2026-11/agent36-prompt-projection.cjs');
const output=path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output');
const engine=name=>require(path.join(output,name));
const {Store}=engine('game/store/store');
const {Player}=engine('game/store/state/player');
const {CardList}=engine('game/store/state/card-list');
const {GamePhase}=engine('game/store/state/state');
const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
for(const seat of [0,1]){
  test('native Trainers Mail projects exactly its own legal top-four choices, seat '+seat,()=>{
    const manager=initializeCards();
    const card=name=>{const c=manager.getCardByName(name);assert.ok(c,name);return c;};
    const adapter=installLiveCopycatDevelopmentAdapter();
    let hook;
    try{
      const store=new Store({onStateChange(){}});
      hook=adapter.onStoreCreated(store);
      const state=store.state,owner=new Player(),opponent=new Player();
      owner.id=101+seat;opponent.id=202-seat;
      owner.active.cards.push(card('Bunnelby PRC'));
      opponent.active.cards.push(card('Shadow Rider Calyrex V CRE'));
      state.players=seat===0?[owner,opponent]:[opponent,owner];
      for(const player of state.players){
        player.prizes=Array.from({length:6},()=>CardList.fromList(['Psychic Energy SVE']));
        player.deck=CardList.fromList(Array(12).fill('Psychic Energy SVE'));
      }
      owner.hand.cards.push(card("Trainers' Mail ROS"));
      owner.deck=CardList.fromList(['Damage Pump LOR','Squawkabilly ex PAL','Battle VIP Pass FST',"Trainers' Mail ROS",'Quick Ball FST','Psychic Energy SVE']);
      // Staged stores bypass the normal game setup's unique physical IDs.
      // ChooseCardsPrompt expands blocked indices by ID, so assign them here.
      let id=1;
      for(const player of state.players){
        for(const list of [player.active,player.hand,player.deck,...player.prizes]){
          for(const physical of list.cards)physical.id=id++;
        }
      }
      const top=owner.deck.cards.slice(0,4);
      state.activePlayer=seat;state.phase=GamePhase.PLAYER_TURN;state.turn=1;
      store.dispatch(new PlayCardAction(owner.id,0,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}));
      const prompt=state.prompts.find(p=>p.constructor.name==='ChooseCardsPrompt'&&p.result===undefined);
      assert.ok(prompt,'real card reducer must open a choice prompt');
      assert.deepEqual(prompt.cards.cards,top);
      assert.equal(owner.deck.cards.length,2);
      const provenance=hook.getPromptProvenance(prompt);
      assert.equal(provenance.sourceCard.fullName,"Trainers' Mail ROS");
      assert.ok(provenance.detachedTopDeck);
      assert.equal(provenance.detachedTopDeck.ownerId,owner.id);
      for(let i=0;i<top.length;i++)assert.equal(provenance.detachedTopDeck.cards[i],top[i]);
      const args={prompt,state,actorSeat:seat,native:{Store,ResolvePromptAction},store};
      const fail=prov=>assert.throws(()=>projection.projectPrompt({...args,provenanceHook:{getPromptProvenance:()=>prov}}),
        e=>e.code==='PROMPT_CHOICE_NOT_ACTOR_VISIBLE');
      const {detachedTopDeck,...withoutReceipt}=provenance;
      fail(withoutReceipt);
      fail({...provenance,detachedTopDeck:{...detachedTopDeck,ownerId:opponent.id}});
      fail({...provenance,detachedTopDeck:{...detachedTopDeck,cards:top.slice().reverse()}});
      assert.deepEqual(prompt.options.blocked,[1,3]);
      const blocked=prompt.options.blocked;
      try{prompt.options.blocked=[];fail(provenance);}finally{prompt.options.blocked=blocked;}
      const projected=projection.projectPrompt({...args,provenanceHook:hook});
      const choices=projected.promptProjection.choices;
      assert.deepEqual(choices.filter(x=>x.kind==='card').map(x=>x.printing),['Damage Pump LOR','Battle VIP Pass FST']);
      assert.ok(choices.some(x=>x.kind==='empty-selection'));
      assert.ok(!JSON.stringify(projected.promptProjection).includes('Quick Ball FST'));
      assert.ok(!JSON.stringify(projected.promptProjection).includes('Squawkabilly ex PAL'));
      assert.equal(projected.promptProjection.publicMetadata.sourceZone,'deck');
      assert.equal(projected.promptProjection.publicMetadata.ownerSeat,'actor');
      const selected=choices.find(x=>x.printing==='Battle VIP Pass FST');
      projection.dispatchPromptChoice({store,prompt,state,actorSeat:seat,projection:projected,
        decision:{kind:'select-choices',tokens:[selected.token]},native:{Store,ResolvePromptAction}});
      assert.ok(owner.hand.cards.includes(top[2]),'the actual selected physical Trainer reached hand');
    }finally{
      hook?.restore();adapter.restore();
    }
  });
}

for(const seat of [0,1]){
  test('native Heavy Ball inspects only own face-down Prizes and chooses Meloetta, seat '+seat,()=>{
    const manager=initializeCards();
    const card=name=>{const c=manager.getCardByName(name);assert.ok(c,name);return c;};
    const adapter=installLiveCopycatDevelopmentAdapter();
    let hook;
    try{
      const store=new Store({onStateChange(){}});
      hook=adapter.onStoreCreated(store);
      const state=store.state,owner=new Player(),opponent=new Player();
      owner.id=101+seat;opponent.id=202-seat;
      owner.active.cards.push(card('Bunnelby PRC'));
      opponent.active.cards.push(card('Shadow Rider Calyrex V CRE'));
      state.players=seat===0?[owner,opponent]:[opponent,owner];
      for(const player of state.players){
        player.prizes=Array.from({length:6},()=>CardList.fromList(['Psychic Energy SVE']));
        player.deck=CardList.fromList(Array(12).fill('Psychic Energy SVE'));
        for(const prize of player.prizes){prize.isSecret=true;prize.faceUpPrize=false;}
      }
      owner.prizes[1].cards=[card('Meloetta ex SV11B')];
      owner.prizes[4].cards=[card('Tapu Koko Prism Star TEU')];
      opponent.prizes[0].cards=[card('Squawkabilly ex PAL')];
      owner.hand.cards.push(card('Hisuian Heavy Ball ASR'));
      let id=1;
      for(const player of state.players)for(const list of [player.active,player.hand,player.deck,...player.prizes])
        for(const physical of list.cards)physical.id=id++;
      const ball=owner.hand.cards[0],meloetta=owner.prizes[1].cards[0];
      state.activePlayer=seat;state.phase=GamePhase.PLAYER_TURN;state.turn=1;
      store.dispatch(new PlayCardAction(owner.id,0,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}));
      const prompt=state.prompts.find(p=>p.constructor.name==='ChooseCardsPrompt'&&p.result===undefined);
      assert.ok(prompt);
      const provenance=hook.getPromptProvenance(prompt);
      assert.ok(provenance.heavyBallPrizes);
      const args={prompt,state,actorSeat:seat,native:{Store,ResolvePromptAction},store};
      const fail=prov=>assert.throws(()=>projection.projectPrompt({...args,provenanceHook:{getPromptProvenance:()=>prov}}),
        e=>e.code==='PROMPT_CHOICE_NOT_ACTOR_VISIBLE');
      const {heavyBallPrizes,...withoutReceipt}=provenance;
      fail(withoutReceipt);
      fail({...provenance,heavyBallPrizes:{...heavyBallPrizes,ownerId:opponent.id}});
      const projected=projection.projectPrompt({...args,provenanceHook:hook});
      const choices=projected.promptProjection.choices;
      assert.deepEqual(choices.filter(x=>x.kind==='card').map(x=>x.printing),['Meloetta ex SV11B','Tapu Koko Prism Star TEU']);
      assert.ok(choices.some(x=>x.kind==='empty-selection'));
      assert.ok(!JSON.stringify(projected.promptProjection).includes('Squawkabilly ex PAL'));
      const selected=choices.find(x=>x.printing==='Meloetta ex SV11B');
      projection.dispatchPromptChoice({store,prompt,state,actorSeat:seat,projection:projected,
        decision:{kind:'select-choices',tokens:[selected.token]},native:{Store,ResolvePromptAction}});
      assert.ok(owner.hand.cards.includes(meloetta));
      assert.ok(owner.prizes.some(p=>p.cards.includes(ball)));
      assert.ok(owner.prizes.every(p=>p.isSecret===true));
    }finally{hook?.restore();adapter.restore();}
  });
}

for(const seat of [0,1]){
  test('native Damage Pump choice moves two counters from one donor to two distinct recipients, seat '+seat,()=>{
    const manager=initializeCards();
    const card=name=>{const c=manager.getCardByName(name);assert.ok(c,name);return c;};
    const adapter=installLiveCopycatDevelopmentAdapter();
    let hook;
    try{
      const store=new Store({onStateChange(){}});
      hook=adapter.onStoreCreated(store);
      const state=store.state,owner=new Player(),opponent=new Player();
      owner.id=101+seat;opponent.id=202-seat;
      owner.active.cards.push(card('Meloetta ex SV11B'));
      opponent.active.cards.push(card('Shadow Rider Calyrex V CRE'));
      owner.bench=Array.from({length:5},()=>new owner.active.constructor());
      opponent.bench=Array.from({length:5},()=>new opponent.active.constructor());
      owner.bench[0].cards.push(card('Bunnelby PRC'));
      owner.bench[1].cards.push(card('Unown AOR'));
      owner.active.damage=20;owner.bench[0].damage=50;owner.bench[1].damage=50;
      state.players=seat===0?[owner,opponent]:[opponent,owner];
      for(const player of state.players){
        player.prizes=Array.from({length:6},()=>CardList.fromList(['Psychic Energy SVE']));
        player.deck=CardList.fromList(Array(12).fill('Psychic Energy SVE'));
      }
      owner.hand.cards.push(card('Damage Pump LOR'));
      let id=1;
      for(const player of state.players)for(const list of [player.active,...player.bench,player.hand,player.deck,...player.prizes])
        for(const physical of list.cards)physical.id=id++;
      state.activePlayer=seat;state.phase=GamePhase.PLAYER_TURN;state.turn=1;
      store.dispatch(new PlayCardAction(owner.id,0,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}));
      const prompt=state.prompts.find(p=>p.constructor.name==='MoveDamagePrompt'&&p.result===undefined);
      assert.ok(prompt);
      const native={Store,ResolvePromptAction,PlayerType,SlotType};
      const projected=projection.projectPrompt({prompt,state,actorSeat:seat,native,store,provenanceHook:hook});
      const choices=projected.promptProjection.choices;
      const chosen=choices.find(c=>{const m=c.publicMetadata;return m.sourceZone==='active'&&m.amount===2&&m.targetZone==='bench'&&m.targetIndex===0&&m.secondTargetZone==='bench'&&m.secondTargetIndex===1;});
      assert.ok(chosen);
      assert.ok(choices.every(c=>c.publicMetadata.ownerSeat==='actor'));
      projection.dispatchPromptChoice({store,prompt,state,actorSeat:seat,projection:projected,
        decision:{kind:'select-choice',token:chosen.token},native});
      assert.equal(owner.active.damage,0);
      // The exact recipient damage counters or KO state are checked at the
      // native continuation boundary; native KO housekeeping may have run.
      assert.ok(owner.bench[0].cards.length===0||owner.bench[0].damage===60);
      assert.ok(owner.bench[1].cards.length===0||owner.bench[1].damage===60);
    }finally{hook?.restore();adapter.restore();}
  });
}

for(const seat of [0,1]){
  test('native Dance of Ancients attaches two distinct public discard Lightning to chosen bench targets, seat '+seat,()=>{
    const manager=initializeCards();
    const card=name=>{const c=manager.getCardByName(name);assert.ok(c,name);return c;};
    const adapter=installLiveCopycatDevelopmentAdapter();
    let hook;
    try{
      const store=new Store({onStateChange(){}});
      hook=adapter.onStoreCreated(store);
      const state=store.state,owner=new Player(),opponent=new Player();
      owner.id=101+seat;opponent.id=202-seat;
      owner.active.cards.push(card('Bunnelby PRC'));
      opponent.active.cards.push(card('Shadow Rider Calyrex V CRE'));
      owner.bench=Array.from({length:5},()=>new owner.active.constructor());
      opponent.bench=Array.from({length:5},()=>new opponent.active.constructor());
      const koko=card('Tapu Koko Prism Star TEU'),mel=card('Meloetta ex SV11B'),egg=card('Exeggcute PLF');
      owner.bench[0].cards.push(koko);owner.bench[1].cards.push(mel);owner.bench[2].cards.push(egg);
      const l1=card('Lightning Energy SVE'),l2=card('Lightning Energy SVE'),p=card('Psychic Energy SVE');
      owner.discard.cards.push(l1,l2,p);
      state.players=seat===0?[owner,opponent]:[opponent,owner];
      for(const player of state.players){
        player.prizes=Array.from({length:6},()=>CardList.fromList(['Psychic Energy SVE']));
        player.deck=CardList.fromList(Array(12).fill('Psychic Energy SVE'));
      }
      let id=1;for(const player of state.players)for(const list of [player.active,...player.bench,player.hand,player.deck,player.discard,...player.prizes])for(const physical of list.cards)physical.id=id++;
      state.activePlayer=seat;state.phase=GamePhase.PLAYER_TURN;state.turn=1;
      const {UseAbilityAction}=engine('game/store/actions/game-actions');
      const {CardType,EnergyType,SuperType}=engine('game/store/card/card-types');
      const {EnergyCard}=engine('game/store/card/energy-card');
      store.dispatch(new UseAbilityAction(owner.id,'Dance of the Ancients',{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:0}));
      for(let i=0;i<5;i++){
        const wait=state.prompts.find(p=>p.constructor.name==='WaitPrompt'&&p.result===undefined);
        if(!wait)break;
        store.dispatch(new ResolvePromptAction(wait.id,null));
      }
      const prompt=state.prompts.find(p=>p.constructor.name==='AttachEnergyPrompt'&&p.result===undefined);
      assert.ok(prompt,JSON.stringify(state.prompts.map(p=>({type:p.constructor.name,resolved:p.result!==undefined}))));
      const native={Store,ResolvePromptAction,PlayerType,SlotType,CardType,EnergyType,SuperType,EnergyCard};
      const projected=projection.projectPrompt({prompt,state,actorSeat:seat,native,store,provenanceHook:hook});
      const choices=projected.promptProjection.choices;
      assert.ok(choices.some(c=>c.publicMetadata.selectedCount===1));
      assert.ok(choices.every(c=>c.printing==='Lightning Energy SVE'&&c.publicMetadata.ownerSeat==='actor'));
      assert.ok(choices.every(c=>c.publicMetadata.secondTargetIndex===undefined||c.publicMetadata.benchIndex!==c.publicMetadata.secondTargetIndex));
      const selected=choices.find(c=>c.publicMetadata.benchIndex===1&&c.publicMetadata.secondTargetIndex===2);
      assert.ok(selected);
      projection.dispatchPromptChoice({store,prompt,state,actorSeat:seat,projection:projected,decision:{kind:'select-choice',token:selected.token},native});
      assert.ok(owner.bench[1].cards.includes(l1)||owner.bench[1].cards.includes(l2));
      assert.ok(owner.bench[2].cards.includes(l1)||owner.bench[2].cards.includes(l2));
      assert.ok(owner.lostzone.cards.includes(koko));
      assert.ok(owner.discard.cards.includes(p));
    }finally{hook?.restore();adapter.restore();}
  });
}

for(const seat of [0,1]){
  test('native fully funded Meloetta can execute first-turn Crisis Punch with exact opponent Prize gate, seat '+seat,()=>{
    const manager=initializeCards();
    const card=name=>{const c=manager.getCardByName(name);assert.ok(c,name);return c;};
    const adapter=installLiveCopycatDevelopmentAdapter();
    let hook;
    try{
      const store=new Store({onStateChange(){}});
      hook=adapter.onStoreCreated(store);
      const state=store.state,owner=new Player(),opponent=new Player();
      owner.id=101+seat;opponent.id=202-seat;
      const mel=card('Meloetta ex SV11B'),dce=card('Double Colorless Energy SUM'),light=card('Lightning Energy MEE'),tm=card('Technical Machine: Crisis Punch PAF');
      owner.active.cards.push(mel,dce,light);
      owner.active.energies.cards.push(dce,light);
      owner.hand.cards.push(tm);
      opponent.active.cards.push(card('Shadow Rider Calyrex V CRE'));
      owner.bench=Array.from({length:5},()=>new owner.active.constructor());
      opponent.bench=Array.from({length:5},()=>new opponent.active.constructor());
      state.players=seat===0?[owner,opponent]:[opponent,owner];
      for(const player of state.players){
        player.prizes=Array.from({length:6},(_,i)=>CardList.fromList(player===owner||i===0?['Psychic Energy SVE']:[]));
        player.deck=CardList.fromList(Array(12).fill('Psychic Energy SVE'));
      }
      let id=1;for(const player of state.players)for(const list of [player.active,...player.bench,player.hand,player.deck,player.discard,...player.prizes])for(const physical of list.cards)physical.id=id++;
      state.activePlayer=seat;state.phase=GamePhase.PLAYER_TURN;state.turn=1;
      store.dispatch(new PlayCardAction(owner.id,0,{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0}));
      for(let i=0;i<5;i++){
        const wait=state.prompts.find(p=>p.constructor.name==='WaitPrompt'&&p.result===undefined);
        if(!wait)break;
        store.dispatch(new ResolvePromptAction(wait.id,null));
      }
      assert.ok(owner.active.tools.includes(tm),'native Tool attachment');
      const {AttackAction}=engine('game/store/actions/game-actions');
      // Native Store, not a synthetic projected attack: a real first-turn attack.
      store.dispatch(new AttackAction(owner.id,'Crisis Punch'));
      // The exact knockout can open engine waits and opaque owner Prize prompts.
      for(let i=0;i<20;i++){
        const pending=state.prompts.find(p=>p.result===undefined);
        if(!pending)break;
        if(pending.constructor.name==='WaitPrompt'){store.dispatch(new ResolvePromptAction(pending.id,null));continue;}
        if(pending.constructor.name==='ChoosePrizePrompt'){
          const actorSeat=state.players.findIndex(p=>p.id===pending.playerId);
          const native={Store,ResolvePromptAction,PlayerType,SlotType};
          const projected=projection.projectPrompt({prompt:pending,state,actorSeat,native,store,provenanceHook:hook});
          const n=projected.promptProjection.publicMetadata.requiredCount;
          const tokens=projected.promptProjection.choices.filter(c=>c.kind==='prize').slice(0,n).map(c=>c.token);
          assert.equal(tokens.length,n);
          projection.dispatchPromptChoice({store,prompt:pending,state,actorSeat,projection:projected,decision:{kind:'select-choices',tokens},native});
          continue;
        }
        throw Error('Unexpected terminal native prompt '+pending.constructor.name);
      }
      assert.equal(opponent.active.cards.length,0,'Crisis Punch must KO the sole 210HP opponent');
      assert.ok(owner.active.cards.includes(mel));
    }finally{hook?.restore();adapter.restore();}
  });
}
