'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {actorObservation}=require('../simulation/twinleaf/actor-observation-contract.cjs');
const protocol=require('../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');

/** @param {string} fullName */
function card(fullName){
  const name=fullName.replace(/ (?:BKP|LTR|GRI|TEU|UNM|SIT|CRE|MEE|SVE|PHF|BKT|FCO)$/,'');
  return {fullName,name,set:null,setNumber:null,tags:[],hp:210,
    attacks:[{name:'Printed Attack',cost:[5,9]}],
    powers:[{name:'Printed Ability'}]};
}
/** @param {string} fullName */
function pokemon(fullName){
  const c=card(fullName);
  return {getPokemonCard:()=>c,cards:[c],damage:20,pokemonPlayedTurn:0,
    energies:{cards:[card('Psychic Energy SVE')]},
    tools:[card('Float Stone BKT')]};
}
/** @param {string} activeName */
function player(activeName){
  return {
    active:pokemon(activeName),bench:[null,null,null,null,null].map(()=>({
      getPokemonCard:()=>null,cards:[],damage:0,
      energies:{cards:[]},tools:[]})),
    hand:{cards:[card('Battle Compressor PHF')]},
    deck:{cards:[card('Mewtwo & Mew-GX UNM')]},
    prizes:[{cards:[card('Gengar & Mimikyu-GX TEU')]}],
    discard:{cards:[card('Fog Crystal CRE')]},
    lostzone:{cards:[]},stadium:{cards:[card('Sky Field ROS')],stadiumDirection:'up'},
    supporter:{cards:[]},supporterTurn:0,energyPlayedTurn:0,
    stadiumPlayedTurn:0,retreatedTurn:0,stadiumUsedTurn:0,
    usedVSTAR:false,cannotPlayItemCards:false,
    cannotPlaySupporterCards:false,cannotPlayStadiumCards:false,
    cannotPlaySpecialEnergyCards:false
  };
}
function fixture(){
  return {activePlayer:0,turn:3,phase:5,prompts:[],
    players:[player('Mewtwo & Mew-GX UNM'),player('Garbodor BKP')]};
}

test('genuine owner/public printing identities, amounts and detached shape',()=>{
  const state=fixture();
  const v=actorObservation(state,0);
  assert.equal(v.globalTurn,3);
  assert.equal(v.decisionKind,'owner-root');
  assert.equal(v.ownPublic.publicTurnRestrictions
    .stadiumAndToolHaveNoEffectTurnsRemaining,null,
    'an absent native countdown remains explicitly unknown');
  assert.deepEqual(v.ownHand,['Battle Compressor PHF']);
  assert.equal(v.ownPublic.active.printing,'Mewtwo & Mew-GX UNM');
  assert.equal(v.opponentPublic.active.printing,'Garbodor BKP');
  assert.deepEqual(v.opponentPublic.active.tools,['Float Stone BKT']);
  assert.deepEqual(v.opponentPublic.active.attacks[0].cost,
    ['Psychic','Colorless']);
  assert.deepEqual(v.opponentPublic.handCount,1);
  assert.equal(v.opponentPublic.prizeCount,1);
  assert.equal(v.opponentPublic.publicHand,null);
  assert.deepEqual(v.opponentPublic.prizeSlots,[{index:0}]);
  assert.ok(Object.isFrozen(v));
  assert.ok(Object.isFrozen(v.opponentPublic.active.energies));
  assert.ok(Object.isFrozen(v.ownHand));
  assert.notStrictEqual(v.ownHand,state.players[0].hand.cards);
});

test('Parallel City orientation comes from the owning Stadium CardList and is actor-relative',()=>{
  const state=fixture();
  const parallelCity=card('Parallel City BKT');
  // The card object has its own default field; native Parallel City writes the
  // orientation to the owning Stadium CardList instead.
  parallelCity.stadiumDirection='up';
  state.players[0].stadium.cards=[parallelCity];
  state.players[0].stadium.stadiumDirection='down';
  state.players[1].stadium.cards=[];
  const ownerView=actorObservation(state,0);
  state.activePlayer=1;
  const opponentView=actorObservation(state,1);
  assert.equal(ownerView.ownPublic.stadiumDirection,'down');
  assert.equal(ownerView.opponentPublic.stadiumDirection,null);
  assert.equal(opponentView.ownPublic.stadiumDirection,null);
  assert.equal(opponentView.opponentPublic.stadiumDirection,'down');
  // A contradictory card-level value must not override CardList state.
  parallelCity.stadiumDirection='down';
  state.players[0].stadium.stadiumDirection='up';
  state.activePlayer=0;
  assert.equal(actorObservation(state,0).ownPublic.stadiumDirection,'up');
  state.players[0].stadium.stadiumDirection='UNKNOWN';
  assert.equal(actorObservation(state,0).ownPublic.stadiumDirection,null,
    'unrecognized or absent CardList orientation must remain explicitly unknown');
});

test('Timeless extra-turn state is exposed as an active-seat public marker',()=>{
  const state=fixture();
  assert.equal(actorObservation(state,0).ownTurnResources.extraTurnActive,false);
  state.players[0].usedTurnSkip=true;
  const view=actorObservation(state,0);
  assert.equal(view.ownTurnResources.extraTurnActive,true);
  assert.equal(Object.hasOwn(view.ownTurnResources,'usedTurnSkip'),false);
  state.players[0].usedTurnSkip=false;
  state.players[1].usedTurnSkip=true;
  state.activePlayer=1;
  assert.equal(actorObservation(state,1).ownTurnResources.extraTurnActive,true);
});

test('public hand identities and face-up Prize identities enter the actor observation',()=>{
  const x=fixture(),y=fixture();
  x.players[1].hand.isPublic=true;
  x.players[1].prizes[0].faceUpPrize=true;
  y.players[1].hand.isPublic=true;
  y.players[1].prizes[0].faceUpPrize=true;
  x.players[1].hand.cards=[card('Psychic Energy SVE')];
  y.players[1].hand.cards=[card('Secret Box TWM')];
  x.players[1].prizes[0].cards=[card('Dark Patch ASR')];
  y.players[1].prizes[0].cards=[card('Mysterious Treasure FLI')];
  const xv=actorObservation(x,0),yv=actorObservation(y,0);
  assert.deepEqual(xv.opponentPublic.publicHand,['Psychic Energy SVE']);
  assert.deepEqual(xv.opponentPublic.prizeSlots,
    [{index:0,printing:'Dark Patch ASR'}]);
  assert.notDeepEqual(xv,yv,
    'Publicly revealed hand and Prize identities must alter the information key');
});

test('opponent hand, deck, Prize identities and unseen order cannot affect view',()=>{
  const x=fixture(),y=fixture();
  x.players[1].hand.cards=[card('Psychic Energy SVE')];
  y.players[1].hand.cards=[card('Secret Box TWM')];
  x.players[1].deck.cards=[card('Boost Shake EVS'),card('Garbodor BKP')];
  y.players[1].deck.cards=[card('Garbodor BKP'),card('Boost Shake EVS')];
  x.players[1].prizes[0].cards=[card('Dark Patch ASR')];
  y.players[1].prizes[0].cards=[card('Mysterious Treasure FLI')];
  assert.deepEqual(actorObservation(x,0),actorObservation(y,0));
  y.players[1].active=pokemon('Garbodor LTR');
  assert.notDeepEqual(actorObservation(x,0),actorObservation(y,0),
    'Garbodor printing is publicly observable');
});

test('the actor cannot peek own physical deck or unseen Prizes at K0',()=>{
  const x=fixture(),y=fixture();
  x.players[0].deck.cards=[card('Gengar & Mimikyu-GX TEU')];
  y.players[0].deck.cards=[card('Forest Seal Stone SIT')];
  x.players[0].prizes[0].cards=[card('Mewtwo & Mew-GX UNM')];
  y.players[0].prizes[0].cards=[card('Psychic Energy SVE')];
  assert.deepEqual(actorObservation(x,0),actorObservation(y,0));
});

test('forbidden hidden-card identity reads fail under poison arrays',()=>{
  const state=fixture();
  const guarded=(count)=>new Proxy({length:count},{get(target,name){
    if(name==='length')return target.length;
    throw new Error('Forbidden concealed-zone identity access '+String(name));
  }});
  state.players[0].deck.cards=guarded(7);
  state.players[0].prizes[0].cards=guarded(2);
  state.players[1].hand.cards=guarded(3);
  state.players[1].deck.cards=guarded(32);
  state.players[1].prizes[0].cards=guarded(4);
  const view=actorObservation(state,0);
  assert.equal(view.ownPublic.deckCount,7);
  assert.equal(view.ownPublic.prizeCount,2);
  assert.equal(view.opponentPublic.handCount,3);
  assert.equal(view.opponentPublic.deckCount,32);
  assert.equal(view.opponentPublic.prizeCount,4);
});

test('authenticated K1 snapshot enters separately and stays detached',()=>{
  const state=fixture();
  const k1={epoch:2,exactMembershipKnown:true,
    knownPrintings:[{printing:'Gengar & Mimikyu-GX TEU',copies:1}],
    invalidationReason:null};
  const view=actorObservation(state,0,{ownerK1Snapshot:k1});
  assert.equal(view.ownerK1.knownPrintings[0].printing,
    'Gengar & Mimikyu-GX TEU');
  assert.ok(Object.isFrozen(view.ownerK1.knownPrintings));
  k1.knownPrintings[0].copies=33;
  assert.equal(view.ownerK1.knownPrintings[0].copies,1);
  assert.equal(actorObservation(state,0).ownerK1,null);
});

test('a prompted opponent can observe its own choice without active-turn ownership',()=>{
  const s=fixture();
  const prompt={constructor:{name:'ChooseCardsPrompt'},playerId:202,
    cards:s.players[1].deck,result:undefined};
  s.players[1].id=202;
  s.prompts=[prompt];
  const p=actorObservation(s,1);
  assert.equal(p.decisionKind,'owner-prompt');
  assert.equal(p.actorSeat,1);
  assert.equal(p.turnSeat,0,
    'the actual turn seat remains distinct from the prompted actor');
  assert.equal(p.pendingPromptType,'ChooseCardsPrompt');
  assert.equal(p.pendingOwnerDeckSearch,true);
  assert.throws(()=>actorObservation(s,0),/prompted actor/);
});

test('public Ability-lock activation order is exposed only as a detached safe integer',()=>{
  const s=fixture();
  const ownActiveSlot=s.players[0].active;
  const opponentActiveSlot=s.players[1].active;
  const ownCard=ownActiveSlot.getPokemonCard();
  const opponentCard=opponentActiveSlot.getPokemonCard();
  const ownBench=pokemon('Wobbuffet PHF');
  const opponentBench=pokemon('Alolan Muk BUS');
  // Twinleaf stores this order on PokemonCardList, not on PokemonCard.
  // Deliberate card-level decoys ensure the projection reads the slot.
  ownCard.abilityLockActivationOrder=117;
  opponentCard.abilityLockActivationOrder=123;
  ownBench.getPokemonCard().abilityLockActivationOrder=131;
  opponentBench.getPokemonCard().abilityLockActivationOrder=141;
  ownActiveSlot.abilityLockActivationOrder=17;
  opponentActiveSlot.abilityLockActivationOrder=23;
  ownBench.abilityLockActivationOrder=31;
  opponentBench.abilityLockActivationOrder=41;
  s.players[0].bench[0]=ownBench;
  s.players[1].bench[0]=opponentBench;
  const view=actorObservation(s,0);
  assert.equal(view.turnSeat,0);
  assert.equal(view.ownPublic.active.abilityLockActivationOrder,17);
  assert.equal(view.opponentPublic.active.abilityLockActivationOrder,23);
  assert.equal(view.ownPublic.bench[0].abilityLockActivationOrder,31,
    'the public activation order is also exposed for a visible benched source');
  assert.equal(view.opponentPublic.bench[0].abilityLockActivationOrder,41,
    'opponent-side benched lock sources retain the same public order');
  ownActiveSlot.abilityLockActivationOrder=Number.MAX_SAFE_INTEGER+1;
  ownBench.abilityLockActivationOrder=Number.MAX_SAFE_INTEGER+1;
  opponentBench.abilityLockActivationOrder=Number.MAX_SAFE_INTEGER+1;
  delete opponentActiveSlot.abilityLockActivationOrder;
  const unknown=actorObservation(s,0);
  assert.equal(unknown.ownPublic.active.abilityLockActivationOrder,null);
  assert.equal(unknown.ownPublic.bench[0].abilityLockActivationOrder,null);
  assert.equal(unknown.opponentPublic.active.abilityLockActivationOrder,null);
  assert.equal(unknown.opponentPublic.bench[0].abilityLockActivationOrder,null);

  ownActiveSlot.abilityLockActivationOrder=0;
  opponentActiveSlot.abilityLockActivationOrder=0;
  ownBench.abilityLockActivationOrder=0;
  opponentBench.abilityLockActivationOrder=0;
  const zeroSentinel=actorObservation(s,0);
  assert.equal(zeroSentinel.ownPublic.active.abilityLockActivationOrder,null);
  assert.equal(zeroSentinel.opponentPublic.active.abilityLockActivationOrder,null);
  assert.equal(zeroSentinel.ownPublic.bench[0].abilityLockActivationOrder,null);
  assert.equal(zeroSentinel.opponentPublic.bench[0].abilityLockActivationOrder,null);
});

test('native Twinleaf SpecialCondition enum values pass strict worker-protocol validation',()=>{
  for(const seat of [0,1]){
    const s=fixture();
    s.activePlayer=seat;
    s.players[0].active.specialConditions=[0,1,2,3,4];
    s.players[1].active.specialConditions=[2,0];
    s.players[0].active.pokemonPlayedTurn=1;
    s.players[1].active.pokemonPlayedTurn=1;
    for(const player of s.players){
      player.retreatedTurn=0;
      player.stadiumUsedTurn=0;
    }
    const view=actorObservation(s,seat);
    assert.deepEqual(view.ownPublic.active.specialConditions,
      seat===0?[0,1,2,3,4]:[2,0]);
    assert.deepEqual(view.opponentPublic.active.specialConditions,
      seat===0?[2,0]:[0,1,2,3,4]);

    const init={
      schema:protocol.INIT_SCHEMA,type:'init',role:'candidate',seat,
      policyVersion:'special-condition-boundary-v1',
      bundleSha256:'a'.repeat(64),config:{}
    };
    const request={
      schema:protocol.REQUEST_SCHEMA,type:'decision',
      requestId:'special-condition-seat-'+seat,sequence:1,
      role:'candidate',seat,
      observationSchema:protocol.OBSERVATION_SCHEMA,
      observation:view,prompt:null,publicEventReceipt:null,
      actionFrontier:{
        schema:protocol.FRONTIER_SCHEMA,
        items:[{token:'pass-'+seat,kind:'pass'}]
      }
    };
    protocol.validateInit(init);
    protocol.validateRequest(request,init,1,new Set());
  }
});

test('worker protocol rejects SpecialCondition values outside the pinned enum',()=>{
  const s=fixture();
  s.players[0].active.specialConditions=[5];
  s.players[0].active.pokemonPlayedTurn=1;
  const view=actorObservation(s,0);
  const init={
    schema:protocol.INIT_SCHEMA,type:'init',role:'candidate',seat:0,
    policyVersion:'special-condition-boundary-v1',
    bundleSha256:'a'.repeat(64),config:{}
  };
  const request={
    schema:protocol.REQUEST_SCHEMA,type:'decision',
    requestId:'special-condition-invalid',sequence:1,
    role:'candidate',seat:0,
    observationSchema:protocol.OBSERVATION_SCHEMA,
    observation:view,prompt:null,publicEventReceipt:null,
    actionFrontier:{
      schema:protocol.FRONTIER_SCHEMA,
      items:[{token:'pass',kind:'pass'}]
    }
  };
  protocol.validateInit(init);
  assert.throws(()=>protocol.validateRequest(request,init,1,new Set()),
    /BAD_SPECIAL_CONDITION/);
});

test('a deck alias is not a deck search without a native choice prompt',()=>{
  const state=fixture();
  state.players[0].id=101;
  const hidden=new Proxy({length:4},{get(target,key){
    if(key==='length')return target.length;
    throw new Error('Illegal K0 physical deck read '+String(key));
  }});
  state.players[0].deck.cards=hidden;
  state.prompts=[{constructor:{name:'SelectPrompt'},playerId:101,
    cards:state.players[0].deck,result:undefined}];
  const alias=actorObservation(state,0);
  assert.equal(alias.decisionKind,'owner-prompt');
  assert.equal(alias.pendingPromptType,'SelectPrompt');
  assert.equal(alias.pendingOwnerDeckSearch,false);
  assert.equal(alias.ownPublic.deckCount,4);
  state.prompts[0].constructor={name:'ChooseCardsPrompt'};
  const native=actorObservation(state,0);
  assert.equal(native.pendingOwnerDeckSearch,true);
  assert.equal(native.ownPublic.deckCount,4);
});

test('all pinned public player-level card-play locks reach actor-only decisions',()=>{
  const s=fixture(),owner=s.players[0];
  const locked=[
    ['cannotPlayPokemonCards','pokemonPlayLocked'],
    ['cannotPlayPokemonWithAbilities','abilityPokemonPlayLocked'],
    ['cannotEvolvePokemonCards','evolutionPlayLocked'],
    ['cannotPlayItemCards','itemPlayLocked'],
    ['cannotPlaySupporterCards','supporterPlayLocked'],
    ['cannotPlayStadiumCards','stadiumPlayLocked'],
    ['cannotPlayToolCards','toolPlayLocked'],
    ['cannotPlayEnergyCards','energyPlayLocked'],
    ['cannotPlaySpecialEnergyCards','specialEnergyPlayLocked']
  ];
  const base=actorObservation(s,0);
  for(const [,field] of locked)assert.equal(base.ownTurnResources[field],false);
  for(const [native,field] of locked){
    owner[native]=true;
    const current=actorObservation(s,0);
    assert.equal(current.ownTurnResources[field],true);
    for(const [,other] of locked) {
      if(other!==field)assert.equal(current.ownTurnResources[other],false);
    }
    owner[native]=false;
  }
  // With the second seat active, the first player's lock flags must never
  // become owner resource flags or disclose any concealed player state.
  s.activePlayer=1;
  s.players[0].cannotPlayPokemonWithAbilities=true;
  s.players[0].cannotPlayEnergyCards=true;
  const other=actorObservation(s,1);
  for(const [,field] of locked)assert.equal(other.ownTurnResources[field],false);
});

test('actor root authentication and invalid seat are enforced',()=>{
  const s=fixture();
  assert.throws(()=>actorObservation(s,1),/Actor-only/);
  assert.throws(()=>actorObservation(s,2));
  assert.throws(()=>actorObservation(s,0,{ownerK1Snapshot:{epoch:-1,
    exactMembershipKnown:true}}));
});

test('both actors see temporary attack/retreat bans and Special Conditions',()=>{
  const s=fixture(),opponent=s.players[1];
  opponent.active.specialConditions=['ASLEEP','POISONED'];
  opponent.active.cannotAttackNextTurn=true;
  opponent.active.cannotUseAttacksNextTurn=['Printed Attack'];
  opponent.active.blockedAttackNameNextTurn='Blocked Attack';
  opponent.active.blockedAttackNameUntilLeavesActive='Persisting Block';
  opponent.active.onlyAllowedAttackNameNextTurn='Only This';
  opponent.active.attackCostIncreaseNextTurn=1;
  opponent.active.attackCostIncreaseWhileActive=2;
  opponent.active.cannotRetreat=true;
  opponent.active.cannotRetreatNextTurn=true;
  opponent.active.cannotRetreatWhileActive=true;
  opponent.active.cannotEvolveNextTurn=true;
  const first=actorObservation(s,0);
  const active=first.opponentPublic.active;
  assert.deepEqual(active.specialConditions,['ASLEEP','POISONED']);
  assert.deepEqual(active.publicRestrictions,{
    cannotAttackNextTurn:true,
    cannotUseAttacksNextTurn:['Printed Attack'],
    blockedAttackNameNextTurn:'Blocked Attack',
    blockedAttackNameUntilLeavesActive:'Persisting Block',
    onlyAllowedAttackNameNextTurn:'Only This',
    attackCostIncreaseNextTurn:1,
    attackCostIncreaseWhileActive:2,
    cannotRetreat:true,
    cannotRetreatNextTurn:true,
    cannotRetreatWhileActive:true,
    cannotEvolveNextTurn:true
  });
  assert.ok(Object.isFrozen(active.specialConditions));
  assert.ok(Object.isFrozen(active.publicRestrictions.cannotUseAttacksNextTurn));
  opponent.active.specialConditions.push('BURNED');
  opponent.active.cannotUseAttacksNextTurn.push('Later Attack');
  assert.deepEqual(active.specialConditions,['ASLEEP','POISONED']);
  assert.deepEqual(active.publicRestrictions.cannotUseAttacksNextTurn,
    ['Printed Attack']);
  s.activePlayer=1;
  const second=actorObservation(s,1);
  assert.equal(second.ownPublic.active.publicRestrictions.cannotRetreatNextTurn,
    true);
  assert.deepEqual(second.ownPublic.active.specialConditions,
    ['ASLEEP','POISONED','BURNED']);
});

test('public player-wide restrictions are visible without concealed cards',()=>{
  const s=fixture(),opponent=s.players[1];
  opponent.usedGX=true;
  opponent.usedVSTAR=true;
  opponent.cannotAttackTurnsRemaining=2;
  opponent.cannotAttackMaxEnergy=3;
  opponent.cannotAttackMaxEnergyTurnsRemaining=1;
  opponent.ignoreAttackCostCardTypes=[5];
  opponent.ignoreAttackCostTurnsRemaining=2;
  opponent.stadiumAndToolHaveNoEffectTurnsRemaining=2;
  opponent.cannotUseGXAttacks=true;
  opponent.cannotPlayPokemonCards=true;
  opponent.cannotPlayPokemonWithAbilities=true;
  opponent.cannotEvolvePokemonCards=true;
  opponent.cannotPlayItemCards=true;
  opponent.cannotPlaySupporterCards=true;
  opponent.cannotPlayStadiumCards=true;
  opponent.cannotPlayToolCards=true;
  opponent.cannotPlayEnergyCards=true;
  opponent.cannotPlaySpecialEnergyCards=true;
  const view=actorObservation(s,0);
  assert.deepEqual(view.opponentPublic.publicTurnRestrictions,{
    gxUsed:true,vstarUsed:true,
    alteredCreationDamage:false,usedAlteredCreation:false,
    attackLockTurnsRemaining:2,attackMaxEnergy:3,
    attackMaxEnergyTurnsRemaining:1,
    ignoreAttackCostCardTypes:[5],ignoreAttackCostTurnsRemaining:2,
    stadiumAndToolHaveNoEffectTurnsRemaining:2,
    cannotUseGXAttacks:true,pokemonPlayLocked:true,
    abilityPokemonPlayLocked:true,evolutionPlayLocked:true,
    itemPlayLocked:true,supporterPlayLocked:true,
    stadiumPlayLocked:true,toolPlayLocked:true,
    energyPlayLocked:true,specialEnergyPlayLocked:true
  });
  assert.ok(Object.isFrozen(view.opponentPublic.publicTurnRestrictions));
  assert.ok(Object.isFrozen(view.opponentPublic.publicTurnRestrictions.ignoreAttackCostCardTypes));
  assert.equal(view.ownPublic.publicTurnRestrictions.attackLockTurnsRemaining,0);
  assert.equal(view.ownPublic.publicTurnRestrictions.attackMaxEnergy,null);
  const other=fixture();
  const cards=other.players[1];
  Object.assign(cards,{
    usedGX:true,usedVSTAR:true,cannotAttackTurnsRemaining:2,
    cannotAttackMaxEnergy:3,cannotAttackMaxEnergyTurnsRemaining:1,
    ignoreAttackCostCardTypes:[5],ignoreAttackCostTurnsRemaining:2,
    stadiumAndToolHaveNoEffectTurnsRemaining:2,
    cannotUseGXAttacks:true,
    cannotPlayPokemonCards:true,cannotPlayPokemonWithAbilities:true,
    cannotEvolvePokemonCards:true,cannotPlayItemCards:true,
    cannotPlaySupporterCards:true,cannotPlayStadiumCards:true,
    cannotPlayToolCards:true,cannotPlayEnergyCards:true,
    cannotPlaySpecialEnergyCards:true
  });
  cards.hand.cards=[card('Secret Box TWM')];
  cards.deck.cards=[card('Ultra Ball SVI')];
  cards.prizes[0].cards=[card('Iono PAL')];
  assert.deepEqual(actorObservation(s,0),actorObservation(other,0));
});

test('Stadium and Tool suppression epoch is public for each physical player',()=>{
  const s=fixture();
  s.players[0].stadiumAndToolHaveNoEffectTurnsRemaining=1;
  s.players[1].stadiumAndToolHaveNoEffectTurnsRemaining=2;
  const first=actorObservation(s,0);
  assert.equal(first.ownPublic.publicTurnRestrictions
    .stadiumAndToolHaveNoEffectTurnsRemaining,1);
  assert.equal(first.opponentPublic.publicTurnRestrictions
    .stadiumAndToolHaveNoEffectTurnsRemaining,2);
  s.activePlayer=1;
  const second=actorObservation(s,1);
  assert.equal(second.ownPublic.publicTurnRestrictions
    .stadiumAndToolHaveNoEffectTurnsRemaining,2);
  assert.equal(second.opponentPublic.publicTurnRestrictions
    .stadiumAndToolHaveNoEffectTurnsRemaining,1);
  s.players[1].stadiumAndToolHaveNoEffectTurnsRemaining=-1;
  assert.equal(actorObservation(s,1).ownPublic.publicTurnRestrictions
    .stadiumAndToolHaveNoEffectTurnsRemaining,null,
    'malformed epochs remain unknown rather than being treated as inactive');
});

test('face-up attack metadata and vulnerabilities stay detached',()=>{
  const s=fixture(),c=s.players[1].active.getPokemonCard();
  Object.assign(c,{
    stage:5,subtypes:['Basic','TAG TEAM','GX'],cardType:['DRAGON'],retreat:['COLORLESS'],
    weakness:[{type:'FAIRY'}],resistance:[{type:'FIGHTING',value:-30}]
  });
  Object.assign(c.attacks[0],{damage:130,damageCalculation:'+',
    text:'Printed attack description',gxAttack:true,barrage:true});
  Object.assign(c.powers[0],{powerType:2,text:'Printed power description'});
  const p=actorObservation(s,0).opponentPublic.active;
  assert.deepEqual(p.printed,{
    stage:5,subtypes:[],tags:[],types:['DRAGON'],retreatCost:['COLORLESS'],
    weakness:[{type:'FAIRY',value:null}],
    resistance:[{type:'FIGHTING',value:-30}]
  });
  assert.equal(p.attacks[0].damage,130);
  assert.equal(p.attacks[0].gxAttack,true);
  assert.equal(p.abilityDetails[0].text,'Printed power description');
  assert.deepEqual(p.abilitySuppressions,[{abilityName:'Printed Ability',
    suppressed:null,reasonCode:null,sourcePrinting:null}]);
  assert.ok(Object.isFrozen(p.abilitySuppressions[0]));
  assert.ok(Object.isFrozen(p.printed.subtypes));
  assert.ok(Object.isFrozen(p.printed.tags));
  assert.ok(Object.isFrozen(p.printed.weakness[0]));
  assert.ok(Object.isFrozen(p.abilityDetails[0]));
  c.cardType.push('PSYCHIC');
  c.attacks[0].damage=200;
  c.powers[0].text='Modified';
  assert.deepEqual(p.printed.types,['DRAGON']);
  assert.equal(p.attacks[0].damage,130);
  assert.equal(p.abilityDetails[0].text,'Printed power description');
});

test('observation-only attack veto catches Asleep and named prohibitions',()=>{
  const {certainAttackBlockers}=require(
    '../simulation/twinleaf/actor-observation-negative-action-gates.cjs');
  const s=fixture();
  s.players[0].active.specialConditions=[2];
  s.players[0].active.cannotUseAttacksNextTurn=['Printed Attack'];
  const view=actorObservation(s,0);
  assert.deepEqual(certainAttackBlockers(view,'Printed Attack'),
    ['asleep','named-attack-lock']);
  assert.deepEqual(certainAttackBlockers(view,'Copycat'),['asleep']);
  assert.deepEqual(view.ownPublic.active.specialConditions,[2]);
});

test('observation-only retreat veto catches Paralyzed and missing Bench',()=>{
  const {certainRetreatBlockers}=require(
    '../simulation/twinleaf/actor-observation-negative-action-gates.cjs');
  const s=fixture();
  s.players[0].active.specialConditions=[0];
  s.players[0].active.cannotRetreatWhileActive=true;
  const v=actorObservation(s,0);
  assert.deepEqual(certainRetreatBlockers(v),
    ['paralyzed','while-active-retreat-lock','no-benched-pokemon']);
  s.players[0].active.specialConditions=[1];
  s.players[0].active.cannotRetreatWhileActive=false;
  s.players[0].bench[0]=pokemon('Dedenne-GX UNM');
  assert.deepEqual(certainRetreatBlockers(actorObservation(s,0)),[],
    'Confusion does not categorically prohibit retreat');
});

test('observation-only negative gates handle public whole-player attack lock',()=>{
  const {certainAttackBlockers}=require(
    '../simulation/twinleaf/actor-observation-negative-action-gates.cjs');
  const s=fixture();
  s.players[0].cannotAttackTurnsRemaining=1;
  s.players[0].active.blockedAttackNameNextTurn='Announced Copy';
  s.players[0].active.blockedAttackNameUntilLeavesActive='Lasting';
  s.players[0].active.onlyAllowedAttackNameNextTurn='Printed Attack';
  const v=actorObservation(s,0);
  assert.deepEqual(certainAttackBlockers(v,'Announced Copy'),
    ['player-attack-lock','blocked-next-turn-attack',
      'only-other-attack-allowed']);
  assert.deepEqual(certainAttackBlockers(v,'Lasting'),
    ['player-attack-lock','blocked-until-leaves-active',
      'only-other-attack-allowed']);
});

test('absence of observed blockers is unknown legality, including copied attacks',()=>{
  const {certainAttackBlockers,certainRetreatBlockers}=require(
    '../simulation/twinleaf/actor-observation-negative-action-gates.cjs');
  const s=fixture();
  s.players[0].bench[0]=pokemon('Dedenne-GX UNM');
  const v=actorObservation(s,0);
  const frozen=JSON.stringify(v);
  assert.deepEqual(certainAttackBlockers(v,'Apex Dragon'),[],
    'A copied attack can be legal despite being absent from printed attacks');
  assert.deepEqual(certainRetreatBlockers(v),[],
    'Empty veto list is not permission to bypass Store');
  assert.equal(JSON.stringify(v),frozen,'Neither policy gate mutates its input');
});

test('setup masks face-down opposing Pokemon without reading physical names',()=>{
  const state=fixture();
  state.phase=1;
  state.turn=0;
  const enemy=state.players[1];
  enemy.bench[0]=pokemon('Concealed Bench MEE');
  enemy.active.getPokemonCard=()=>{
    throw new Error('Read forbidden setup Active identity');
  };
  enemy.bench[0].getPokemonCard=()=>{
    throw new Error('Read forbidden setup Bench identity');
  };
  const own=actorObservation(state,0);
  assert.equal(own.ownPublic.active.printing,'Mewtwo & Mew-GX UNM');
  assert.deepEqual(own.opponentPublic.active,{concealed:true});
  assert.deepEqual(own.opponentPublic.bench[0],{concealed:true});
  assert.equal(own.opponentPublic.bench[1],null);
  assert.equal(JSON.stringify(own).includes('Concealed Bench MEE'),false);
  assert.ok(Object.isFrozen(own.opponentPublic.active));
  state.phase=2;
  assert.throws(()=>actorObservation(state,0),
    /Read forbidden setup Active identity/);
});


test('v5 raw tags preserve old and modern Mega identities separately from numeric Stage',()=>{
  const state=fixture();
  const oldMega=state.players[0].active.getPokemonCard();
  Object.assign(oldMega,{
    name:'M Kangaskhan-EX',fullName:'M Kangaskhan-EX FLF',
    set:'FLF',setNumber:'79',stage:9,
    tags:['EX','Mega EX'],subtypes:['MEGA','EX']
  });
  const modernMega=state.players[1].active.getPokemonCard();
  Object.assign(modernMega,{
    name:'Mega Kangaskhan ex',fullName:'Mega Kangaskhan ex M1S',
    set:'MEG',setNumber:'104',stage:2,
    tags:['Mega ex','ex'],subtypes:['MEGA','ex']
  });
  const trevenantSlot=pokemon('Trevenant & Dusknoir-GX SMP');
  const trevenant=trevenantSlot.getPokemonCard();
  Object.assign(trevenant,{
    name:'Trevenant & Dusknoir-GX',fullName:'Trevenant & Dusknoir-GX SMP',
    set:'SMP',setNumber:'217',stage:2,
    tags:['Tag Team','GX'],subtypes:['Basic','TAG TEAM','GX']
  });
  state.players[0].bench[0]=trevenantSlot;
  const ultraBeastSlot=pokemon('Pheromosa & Buzzwole-GX UNB');
  const ultraBeast=ultraBeastSlot.getPokemonCard();
  Object.assign(ultraBeast,{
    name:'Pheromosa & Buzzwole-GX',fullName:'Pheromosa & Buzzwole-GX UNB',
    set:'UNB',setNumber:'1',stage:2,
    tags:['GX','Tag Team','Ultra Beast'],subtypes:['Basic','TAG TEAM','GX','Ultra Beast']
  });
  state.players[1].bench[0]=ultraBeastSlot;
  const view=actorObservation(state,0);
  assert.deepEqual(view.ownPublic.active.printingIdentity,{set:'FLF',setNumber:'79'});
  assert.deepEqual(view.ownPublic.active.printed.tags,['EX','Mega EX']);
  assert.equal(view.ownPublic.active.printed.stage,9);
  assert.deepEqual(view.ownPublic.active.printed.subtypes,[]);
  assert.deepEqual(view.opponentPublic.active.printingIdentity,{set:'MEG',setNumber:'104'});
  assert.deepEqual(view.opponentPublic.active.printed.tags,['Mega ex','ex']);
  assert.equal(view.opponentPublic.active.printed.stage,2);
  assert.deepEqual(view.opponentPublic.active.printed.subtypes,[]);
  assert.deepEqual(view.ownPublic.bench[0].printed.tags,['Tag Team','GX'],
    'pinned Trevenant & Dusknoir-GX source order is preserved, not normalized');
  assert.deepEqual(view.ownPublic.bench[0].printed.subtypes,[]);
  assert.deepEqual(view.opponentPublic.bench[0].printed.tags,['GX','Tag Team','Ultra Beast']);
  assert.deepEqual(view.opponentPublic.bench[0].printed.subtypes,[]);
  assert.doesNotThrow(()=>protocol.validateActorObservation(view,0,{
    requireCanonicalCardTypes:true,requirePrintedTags:true,requireNativeStage:true
  }));
});

test('v5 actor view preserves detached set/collector identity and printed tags without reading concealed cards',()=>{
  const state=fixture();
  const ownActive=state.players[0].active.getPokemonCard();
  ownActive.set='UNM';
  ownActive.setNumber='71';
  ownActive.stage=2;
  Object.defineProperty(ownActive,'tags',{
    configurable:true,get(){return this._tags;}
  }); // pinned Card.tags returns _tags, not _runtimeTags
  ownActive._tags=['GX','Tag Team'];
  ownActive._runtimeTags=['Mega ex'];
  ownActive.subtypes=['Basic']; // synthetic legacy field is not native PokemonCard metadata
  ownActive.cardType=[5,9,11]; // Psychic, Colorless, Dragon in pinned CardType
  ownActive.retreat=[5,9];
  ownActive.weakness=[{type:11,value:2}];
  ownActive.resistance=[{type:9,value:-30}];
  ownActive.attacks=[{name:'Psychic Infinity',cost:[5,9],damage:'200',
    damageCalculation:null,text:null,gxAttack:false,barrage:false}];
  state.players[0].ignoreAttackCostCardTypes=[5,11];
  const ownEnergy=state.players[0].active.energies.cards[0];
  ownEnergy.fullName='Psychic Energy CRE';
  ownEnergy.set='CRE';
  ownEnergy.setNumber='232';
  const ownTool=state.players[0].active.tools[0];
  ownTool.set='BKT';
  ownTool.setNumber='137';
  const ownHand=state.players[0].hand.cards[0];
  ownHand.set='PHF';
  ownHand.setNumber='92';
  const ownDiscard=state.players[0].discard.cards[0];
  ownDiscard.set='CRE';
  ownDiscard.setNumber='140';
  const ownStadium=card('Silent Lab PRC');
  ownStadium.set='PRC';
  ownStadium.setNumber='140';
  state.players[0].stadium.cards=[ownStadium];
  const ownLost=card('Fog Crystal CRE');
  ownLost.set='CRE';
  ownLost.setNumber='140';
  state.players[0].lostzone.cards=[ownLost];
  const ownSupporter=card('N NVI');
  ownSupporter.set='NVI';
  ownSupporter.setNumber='101';
  state.players[0].supporter.cards=[ownSupporter];
  const faceUpPrize=state.players[0].prizes[0];
  faceUpPrize.faceUpPrize=true;
  faceUpPrize.cards[0].set='TEU';
  faceUpPrize.cards[0].setNumber='53';

  const hiddenOpponentHand=state.players[1].hand.cards[0];
  Object.defineProperties(hiddenOpponentHand,{
    set:{get(){throw new Error('concealed opponent hand set was read');}},
    setNumber:{get(){throw new Error('concealed opponent hand number was read');}},
    tags:{get(){throw new Error('concealed opponent hand tags were read');}}
  });
  const hiddenOpponentPrize=state.players[1].prizes[0].cards[0];
  Object.defineProperties(hiddenOpponentPrize,{
    set:{get(){throw new Error('face-down Prize set was read');}},
    setNumber:{get(){throw new Error('face-down Prize number was read');}},
    tags:{get(){throw new Error('face-down Prize tags were read');}}
  });

  const view=actorObservation(state,0);
  ownActive.tags.push('VSTAR');
  assert.deepEqual(view.ownPublic.active.printed.tags,['GX','Tag Team'],
    'printed tags are copied and detached from the native Card.tags array');
  assert.deepEqual(view.ownHandIdentities,[{set:'PHF',setNumber:'92'}]);
  assert.deepEqual(view.ownPublic.active.printingIdentity,{set:'UNM',setNumber:'71'});
  assert.equal(view.ownPublic.active.printed.stage,2,
    'native Stage enum remains separate and numeric');
  assert.deepEqual(view.ownPublic.active.printed.subtypes,[],
    'the pinned PokemonCard has no subtypes field; synthetic aliases are ignored');
  assert.deepEqual(view.ownPublic.active.printed.types,['Psychic','Colorless','Dragon']);
  assert.deepEqual(view.ownPublic.active.printed.retreatCost,['Psychic','Colorless']);
  assert.deepEqual(view.ownPublic.active.printed.weakness,[{type:'Dragon',value:2}]);
  assert.deepEqual(view.ownPublic.active.printed.resistance,[{type:'Colorless',value:-30}]);
  assert.deepEqual(view.ownPublic.active.attacks[0].cost,['Psychic','Colorless']);
  assert.deepEqual(view.ownPublic.publicTurnRestrictions.ignoreAttackCostCardTypes,
    ['Psychic','Dragon']);
  assert.deepEqual(view.ownPublic.active.printed.tags,['GX','Tag Team'],
    'native Card.tags remains a distinct printed-tag channel');
  assert.deepEqual(view.ownPublic.active.evolutionPrintingIdentities,
    [{set:'UNM',setNumber:'71'}]);
  assert.deepEqual(view.ownPublic.active.energyIdentities,
    [{set:'CRE',setNumber:'232'}]);
  assert.deepEqual(view.ownPublic.active.toolIdentities,
    [{set:'BKT',setNumber:'137'}]);
  assert.deepEqual(view.ownPublic.discardIdentities,
    [{set:'CRE',setNumber:'140'}]);
  assert.deepEqual(view.ownPublic.stadiumIdentities,
    [{set:'PRC',setNumber:'140'}]);
  assert.deepEqual(view.ownPublic.lostZoneIdentities,
    [{set:'CRE',setNumber:'140'}]);
  assert.deepEqual(view.ownPublic.resolvingSupporterIdentities,
    [{set:'NVI',setNumber:'101'}]);
  assert.deepEqual(view.ownPublic.prizeSlots[0],
    {index:0,printing:'Gengar & Mimikyu-GX TEU',
      printingIdentity:{set:'TEU',setNumber:'53'}});
  assert.equal(view.opponentPublic.publicHandIdentities,null);
  assert.deepEqual(view.opponentPublic.prizeSlots[0],{index:0},
    'face-down Prize identity remains absent');
  assert.doesNotThrow(()=>protocol.validateActorObservation(view,0,{
    requireCanonicalCardTypes:true,requirePrintedTags:true,requireNativeStage:true
  }));
  const missingPrintedTags=JSON.parse(JSON.stringify(view));
  delete missingPrintedTags.ownPublic.active.printed.tags;
  assert.throws(()=>protocol.validateActorObservation(missingPrintedTags,0,{
    requirePrintedTags:true,requireNativeStage:true
  }),error=>error.code==='MISSING_PRINTED_TAGS');
  const stringStage=JSON.parse(JSON.stringify(view));
  stringStage.ownPublic.active.printed.stage='BASIC';
  assert.throws(()=>protocol.validateActorObservation(stringStage,0,{requireNativeStage:true}),
    error=>error.code==='BAD_PRINTED_STAGE');
  const booleanStage=JSON.parse(JSON.stringify(view));
  booleanStage.ownPublic.active.printed.stage=true;
  assert.throws(()=>protocol.validateActorObservation(booleanStage,0,{requireNativeStage:true}),
    error=>error.code==='BAD_PRINTED_STAGE');
  const outOfRangeStage=JSON.parse(JSON.stringify(view));
  outOfRangeStage.ownPublic.active.printed.stage=12;
  assert.throws(()=>protocol.validateActorObservation(outOfRangeStage,0,{requireNativeStage:true}),
    error=>error.code==='BAD_PRINTED_STAGE');

  const legacyView=JSON.parse(JSON.stringify(view));
  const stripV5=(value)=>{
    if(Array.isArray(value)){for(const item of value)stripV5(item);return;}
    if(!value||typeof value!=='object')return;
    for(const key of Object.keys(value)){
      if(key==='tags'||key==='printingIdentity'||key.endsWith('Identities')||
          key==='evolutionPrintingIdentities'||key==='energyIdentities'||key==='toolIdentities'){
        delete value[key];
      }else stripV5(value[key]);
    }
  };
  stripV5(legacyView);
  legacyView.ownPublic.active.printed.types=[5,9,11];
  legacyView.ownPublic.active.printed.retreatCost=[5,9];
  legacyView.ownPublic.active.printed.weakness[0].type=11;
  legacyView.ownPublic.active.printed.resistance[0].type=9;
  legacyView.ownPublic.active.attacks[0].cost=[5,9];
  legacyView.ownPublic.publicTurnRestrictions.ignoreAttackCostCardTypes=[5,11];
  assert.doesNotThrow(()=>protocol.validateActorObservation(legacyView,0),
    'v4 observations remain valid when additive v5 metadata is absent');

  const misaligned=JSON.parse(JSON.stringify(view));
  misaligned.ownHandIdentities.push({set:'PHF',setNumber:'93'});
  assert.throws(()=>protocol.validateActorObservation(misaligned,0),
    error=>error.code==='BAD_PRINTING_IDENTITY_ALIGNMENT');
  const incomplete=JSON.parse(JSON.stringify(view));
  incomplete.ownHandIdentities[0]={set:null,setNumber:'93'};
  assert.throws(()=>protocol.validateActorObservation(incomplete,0),
    error=>error.code==='INCOMPLETE_PRINTING_IDENTITY');
  const forgedSubtype=JSON.parse(JSON.stringify(view));
  forgedSubtype.ownPublic.active.printed.tags.push(42);
  assert.throws(()=>protocol.validateActorObservation(forgedSubtype,0),
    error=>error.code==='BAD_STRING_ARRAY');
  const unknownCardType=JSON.parse(JSON.stringify(view));
  unknownCardType.ownPublic.active.printed.types.push(53);
  assert.throws(()=>protocol.validateActorObservation(unknownCardType,0,
    {requireCanonicalCardTypes:true}),error=>error.code==='UNKNOWN_CARD_TYPE');
});


test('v5 request boundary requires native tags and Stage while preserving explicit legacy compatibility',()=>{
  const view=actorObservation(fixture(),0);
  const makeRequest=(observation,observationSchema=protocol.OBSERVATION_SCHEMA)=>({
    schema:protocol.REQUEST_SCHEMA,type:'decision',requestId:'v5-native-metadata-test',
    sequence:0,role:'policy',seat:0,observationSchema,observation,
    prompt:null,publicEventReceipt:null,
    actionFrontier:{schema:protocol.FRONTIER_SCHEMA,items:[]}
  });
  assert.doesNotThrow(()=>protocol.validateRequest(
    makeRequest(view),{role:'policy',seat:0},0,new Set()
  ));
  const missingTags=JSON.parse(JSON.stringify(view));
  delete missingTags.ownPublic.active.printed.tags;
  assert.throws(()=>protocol.validateRequest(
    makeRequest(missingTags),{role:'policy',seat:0},0,new Set()
  ),error=>error.code==='MISSING_PRINTED_TAGS');
  const nonNativeStage=JSON.parse(JSON.stringify(view));
  nonNativeStage.ownPublic.active.printed.stage='BASIC';
  assert.throws(()=>protocol.validateRequest(
    makeRequest(nonNativeStage),{role:'policy',seat:0},0,new Set()
  ),error=>error.code==='BAD_PRINTED_STAGE');
  assert.doesNotThrow(()=>protocol.validateRequest(
    makeRequest(missingTags,'aichi-actor-observation-v4-ability-lock-order'),
    {role:'policy',seat:0},0,new Set()
  ),'legacy v4 requests may omit the additive printed-tags field');

  const missingOwnHandIdentity=JSON.parse(JSON.stringify(view));
  delete missingOwnHandIdentity.ownHandIdentities;
  assert.throws(()=>protocol.validateRequest(
    makeRequest(missingOwnHandIdentity),{role:'policy',seat:0},0,new Set()
  ),error=>error.code==='MISSING_PRINTING_IDENTITY_ARRAY');

  const missingPokemonIdentity=JSON.parse(JSON.stringify(view));
  delete missingPokemonIdentity.ownPublic.active.printingIdentity;
  assert.throws(()=>protocol.validateRequest(
    makeRequest(missingPokemonIdentity),{role:'policy',seat:0},0,new Set()
  ),error=>error.code==='MISSING_PRINTING_IDENTITY');

  const missingPublicIdentityArray=JSON.parse(JSON.stringify(view));
  delete missingPublicIdentityArray.ownPublic.discardIdentities;
  assert.throws(()=>protocol.validateRequest(
    makeRequest(missingPublicIdentityArray),{role:'policy',seat:0},0,new Set()
  ),error=>error.code==='MISSING_PRINTING_IDENTITY_ARRAY');

  const legacyWithoutIdentities=JSON.parse(JSON.stringify(view));
  delete legacyWithoutIdentities.ownHandIdentities;
  for(const player of [legacyWithoutIdentities.ownPublic,legacyWithoutIdentities.opponentPublic]){
    for(const key of ['stadiumIdentities','discardIdentities','lostZoneIdentities',
      'resolvingSupporterIdentities','publicHandIdentities'])delete player[key];
    for(const slot of [player.active,...player.bench]){
      if(!slot||slot.concealed===true)continue;
      delete slot.printingIdentity;
      delete slot.evolutionPrintingIdentities;
      delete slot.energyIdentities;
      delete slot.toolIdentities;
    }
    for(const prize of player.prizeSlots)delete prize.printingIdentity;
  }
  assert.doesNotThrow(()=>protocol.validateRequest(
    makeRequest(legacyWithoutIdentities,'aichi-actor-observation-v4-ability-lock-order'),
    {role:'policy',seat:0},0,new Set()
  ),'legacy v4 requests may omit all additive printing identities');
});

test('v5 actor printing identities are projected relative to physical seat one as well',()=>{
  const state=fixture();
  const ownHand=state.players[1].hand.cards[0];
  ownHand.set='PHF';
  ownHand.setNumber='92';
  const ownActive=state.players[1].active.getPokemonCard();
  ownActive.set='BKP';
  ownActive.setNumber='57';
  ownActive.stage=3;
  ownActive.tags=[];
  const hiddenOpponentHand=state.players[0].hand.cards[0];
  Object.defineProperties(hiddenOpponentHand,{
    set:{get(){throw new Error('seat-one concealed opponent hand set was read');}},
    setNumber:{get(){throw new Error('seat-one concealed opponent hand number was read');}}
  });
  const view=actorObservation(state,1);
  assert.deepEqual(view.ownHandIdentities,[{set:'PHF',setNumber:'92'}]);
  assert.deepEqual(view.ownPublic.active.printingIdentity,{set:'BKP',setNumber:'57'});
  assert.equal(view.ownPublic.active.printed.stage,3);
  assert.deepEqual(view.ownPublic.active.printed.tags,[]);
  assert.equal(view.opponentPublic.publicHandIdentities,null);
  assert.doesNotThrow(()=>protocol.validateActorObservation(view,1,{requireCanonicalCardTypes:true,requirePrintedTags:true,requireNativeStage:true}));
});


test('public opponent hand exposes only its matching public printing identities',()=>{
  const state=fixture();
  const visibleCard=card("Team Rocket's Handiwork FCO");
  state.players[1].hand.cards=[visibleCard];
  visibleCard.set='FCO';
  visibleCard.setNumber='112';
  state.players[1].hand.isPublic=true;
  const view=actorObservation(state,0);
  assert.deepEqual(view.opponentPublic.publicHand,["Team Rocket's Handiwork FCO"]);
  assert.deepEqual(view.opponentPublic.publicHandIdentities,
    [{set:'FCO',setNumber:'112'}]);
  assert.doesNotThrow(()=>protocol.validateActorObservation(view,0,{requireCanonicalCardTypes:true,requirePrintedTags:true,requireNativeStage:true}));
});
