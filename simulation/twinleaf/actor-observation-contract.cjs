'use strict';

const assert=require('node:assert/strict');
const {canonicalCardType}=require('./native-card-type-names.cjs');

/** @param {object} card @returns {string} */
const printing=card=>{
  assert.ok(typeof card?.fullName==='string'&&card.fullName.length>0);
  return card.fullName;
};

/**
 * Detached, printed identity fields from the pinned native Card base class.
 * The legacy fullName string remains the policy-facing display contract.
 * Empty/missing collector numbers are unknown, never guessed.
 * @param {object} card
 * @returns {{set:string|null,setNumber:string|null}}
 */
const printingIdentity=card=>({
  set:typeof card?.set==='string'&&card.set.length>0?card.set:null,
  setNumber:typeof card?.setNumber==='string'&&card.setNumber.length>0?
    card.setNumber:null
});

/** @param {object[]} cards */
const printingIdentities=cards=>cards.map(printingIdentity);

/**
 * A complete detached, exact-printing description of a face-up Pokémon.
 * Every field here is visible to both players in a paper match.
 * @param {object} slot Pinned engine Pokémon card list.
 * @returns {object|null}
 */
function visiblePokemon(slot,cologneActive=false){
  const pokemon=slot.getPokemonCard();
  if(!pokemon)return null;
  const printedTags=pokemon.tags??[];
  assert.ok(Array.isArray(printedTags)&&printedTags.every(tag=>typeof tag==='string'),
    'pinned Card.tags must be a string array');
  const powers=pokemon.powers;
  // Public, source-attributed positive suppression only. Do not infer false
  // from missing markers or expose other native markers/hidden identities.
  const cologneAbility={'Mimikyu PAL':'Safeguard','Iron Thorns ex TWM':'Initialization','Wobbuffet PHF':'Bide Barricade'}[pokemon.fullName];
  const abilitySuppressions=powers.every(power=>
    typeof power?.name==='string'&&power.name.length>0)?
      powers.map(power=>({
        abilityName:power.name,suppressed:cologneActive&&power.name===cologneAbility?true:null,
        reasonCode:cologneActive&&power.name===cologneAbility?'CANCELING_COLOGNE':null,
        sourcePrinting:cologneActive&&power.name===cologneAbility?'Canceling Cologne ASR':null
      })):null;
  return {
    printing:printing(pokemon),printingIdentity:printingIdentity(pokemon),
    name:pokemon.name,
    hp:pokemon.hp,damage:slot.damage,
    lastPlayedOrEvolvedTurn:slot.pokemonPlayedTurn,
    // Zero is the native "no established Active locker" sentinel.
    abilityLockActivationOrder:Number.isSafeInteger(slot.abilityLockActivationOrder)&&
      slot.abilityLockActivationOrder>0?slot.abilityLockActivationOrder:null,
    // Fully face-up printed information needed to compare attack options,
    // vulnerabilities, and retreat. Printed values are not a final damage
    // or retreat-cost calculation; effects may modify them in the Store.
    printed:{
      stage:pokemon.stage??null,
      // The pinned PokemonCard has no native subtypes field. Keep the
      // compatibility slot empty; never infer it from tags or Stage.
      subtypes:[],
      // Card.tags is the pinned printed CardTag[] getter, detached as strings.
      tags:[...printedTags],
      types:(pokemon.cardType??[]).map(canonicalCardType),
      retreatCost:(pokemon.retreat??[]).map(canonicalCardType),
      weakness:(pokemon.weakness??[]).map(weakness=>({
        type:canonicalCardType(weakness.type),value:weakness.value??null
      })),
      resistance:(pokemon.resistance??[]).map(resistance=>({
        type:canonicalCardType(resistance.type),value:resistance.value
      }))
    },
    // Public temporary restrictions must be visible to an attack/retreat
    // planner. These represent effects, not a claim that a particular
    // action is legal: the genuine Store remains the final rules authority.
    specialConditions:[...(slot.specialConditions??[])],
    publicRestrictions:{
      cannotAttackNextTurn:slot.cannotAttackNextTurn===true,
      cannotUseAttacksNextTurn:[...(slot.cannotUseAttacksNextTurn??[])],
      blockedAttackNameNextTurn:slot.blockedAttackNameNextTurn??null,
      blockedAttackNameUntilLeavesActive:
        slot.blockedAttackNameUntilLeavesActive??null,
      onlyAllowedAttackNameNextTurn:slot.onlyAllowedAttackNameNextTurn??null,
      attackCostIncreaseNextTurn:slot.attackCostIncreaseNextTurn??0,
      attackCostIncreaseWhileActive:slot.attackCostIncreaseWhileActive??0,
      cannotRetreat:slot.cannotRetreat===true,
      cannotRetreatNextTurn:slot.cannotRetreatNextTurn===true,
      cannotRetreatWhileActive:slot.cannotRetreatWhileActive===true,
      cannotEvolveNextTurn:slot.cannotEvolveNextTurn===true
    },
    evolutionPrintings:slot.cards.map(printing),
    evolutionPrintingIdentities:printingIdentities(slot.cards),
    energies:slot.energies.cards.map(printing),
    energyIdentities:printingIdentities(slot.energies.cards),
    tools:slot.tools.map(printing),
    toolIdentities:printingIdentities(slot.tools),
    attacks:pokemon.attacks.map(attack=>({
      name:attack.name,cost:attack.cost.map(canonicalCardType),
      damage:attack.damage??null,
      damageCalculation:attack.damageCalculation??null,
      text:attack.text??null,
      gxAttack:attack.gxAttack===true,
      // Public printing-specific attack permission, used only under explicit
      // first-player opening-turn exception tests; native Store is final.
      ...(attack.canUseOnFirstTurn===true?{canUseOnFirstTurn:true}:{}),
      barrage:attack.barrage===true
    })),
    abilities:powers.map(power=>power.name),
    abilityDetails:powers.map(power=>({
      name:power.name,powerType:power.powerType??null,
      text:power.text??null
    })),
    // Explicit unknown is safer than inferring a live Ability from the absence
    // of a recognized suppressor; the host/Store adapter may replace null with
    // a source-attributed true/false fact when it can prove one.
    abilitySuppressions
  };
}

/** @param {object} player @param {boolean} [hidePokemon] @returns {object} */
function publicPlayer(player,hidePokemon=false){
  const cologneActive=!hidePokemon&&player.marker?.markers?.some(m=>m.name==='CANCELING_COLOGNE_MARKER'&&m.source?.fullName==='Canceling Cologne ASR')===true;
  const pokemonView=slot=>hidePokemon ?
    (slot.cards.length>0?{concealed:true}:null):visiblePokemon(slot,slot===player.active&&cologneActive);
  // Missing or malformed public countdowns remain explicitly unknown.
  const stadiumToolSuppression=player.stadiumAndToolHaveNoEffectTurnsRemaining;
  return {
    active:pokemonView(player.active),
    bench:player.bench.map(pokemonView),
    stadium:player.stadium.cards.map(printing),
    stadiumIdentities:printingIdentities(player.stadium.cards),
    // Twinleaf writes Parallel City's orientation to this owning Stadium
    // CardList, not to the card object. It determines which Bench is capped;
    // preserve it for policy decisions rather than keeping only the printing.
    stadiumDirection:player.stadium.cards.length===1&&
      ['up','down'].includes(player.stadium.stadiumDirection)?
        player.stadium.stadiumDirection:null,
    discard:player.discard.cards.map(printing),
    discardIdentities:printingIdentities(player.discard.cards),
    lostZone:player.lostzone.cards.map(printing),
    lostZoneIdentities:printingIdentities(player.lostzone.cards),
    resolvingSupporter:player.supporter.cards.map(printing),
    resolvingSupporterIdentities:printingIdentities(player.supporter.cards),
    // Public hidden-zone reveals participate in the actor information key.
    // Concealed hand and face-down Prize identities remain absent.
    publicHand:player.hand.isPublic===true?
      player.hand.cards.map(printing):null,
    publicHandIdentities:player.hand.isPublic===true?
      printingIdentities(player.hand.cards):null,
    prizeSlots:player.prizes.flatMap((slot,index)=>{
      if(slot.cards.length===0)return [];
      if(slot.faceUpPrize===true) {
        assert.equal(slot.cards.length,1,
          'A face-up Prize slot must contain exactly one card');
        return [{
          index,printing:printing(slot.cards[0]),
          printingIdentity:printingIdentity(slot.cards[0])
        }];
      }
      return [{index}];
    }),
    // These are public game-use and player-wide constraints. They exclude
    // opponent concealed hand contents and the identity of any unknown cards.
    publicTurnRestrictions:{
      gxUsed:player.usedGX===true,
      vstarUsed:player.usedVSTAR===true,
      // Twinleaf CEC156 Altered Creation-GX stores two public, persistent
      // attack effects on the player. The +30 damage flag is distinct from
      // its optional extra-Water +1 Prize flag. Both players can infer these
      // from the announced GX attack and publicly attached Energy.
      alteredCreationDamage:player.alteredCreationDamage===true,
      usedAlteredCreation:player.usedAlteredCreation===true,
      attackLockTurnsRemaining:player.cannotAttackTurnsRemaining??0,
      attackMaxEnergy:player.cannotAttackMaxEnergy??null,
      attackMaxEnergyTurnsRemaining:player.cannotAttackMaxEnergyTurnsRemaining??0,
      ignoreAttackCostCardTypes:(player.ignoreAttackCostCardTypes??[]).map(canonicalCardType),
      ignoreAttackCostTurnsRemaining:player.ignoreAttackCostTurnsRemaining??0,
      cannotUseGXAttacks:player.cannotUseGXAttacks===true,
      pokemonPlayLocked:player.cannotPlayPokemonCards===true,
      abilityPokemonPlayLocked:player.cannotPlayPokemonWithAbilities===true,
      evolutionPlayLocked:player.cannotEvolvePokemonCards===true,
      itemPlayLocked:player.cannotPlayItemCards===true,
      supporterPlayLocked:player.cannotPlaySupporterCards===true,
      stadiumPlayLocked:player.cannotPlayStadiumCards===true,
      // Public per-player epoch from Shiftry's Stadium/Tool suppression effect.
      // Null means the pinned Store field was absent or malformed.
      stadiumAndToolHaveNoEffectTurnsRemaining:
        Number.isSafeInteger(stadiumToolSuppression)&&stadiumToolSuppression>=0?
          stadiumToolSuppression:null,
      toolPlayLocked:player.cannotPlayToolCards===true,
      energyPlayLocked:player.cannotPlayEnergyCards===true,
      specialEnergyPlayLocked:player.cannotPlaySpecialEnergyCards===true
    },
    handCount:player.hand.cards.length,
    deckCount:player.deck.cards.length,
    prizeCount:player.prizes.reduce((sum,slot)=>sum+slot.cards.length,0)
  };
}

/** @param {any} value @returns {any} */
function freezeView(value){
  if(value&&typeof value==='object'){
    Object.values(value).forEach(freezeView);
    Object.freeze(value);
  }
  return value;
}

/**
 * Construct the only native-State-derived input admitted to an actor-owned
 * decision module at a root or pending owner-authenticated prompt.
 * The own hand is private to its owner; public boards, explicitly public
 * hands, face-up Prizes, discard piles and counts are visible to both sides.
 * Concealed hand, deck and face-down Prize identities are never read.
 *
 * The caller may supply an authenticated owner K1 snapshot. This routine
 * refuses physical deck/Prize identities even if the owner has performed
 * a legitimate deck search: such information must enter through the
 * separately provenance-checked owner-knowledge ledger.
 *
 * This is an interface for NEW decision policies, not a repair to Twinleaf's
 * unmodified SimpleTacticsAi. Native action construction and legality checks
 * must remain separate and use the genuine Store state.
 *
 * @param {object} state Real, already-authenticated Store State.
 * @param {0|1} seat Actual acting physical seat.
 * @param {{ownerK1Snapshot?:object}} [options]
 * @returns {object} Deeply frozen, detached actor observation.
 */
function actorObservation(state,seat,options={}){
  assert.ok((seat===0||seat===1)&&state?.players?.length===2);
  const owner=state.players[seat];
  const pending=state.prompts?.find(prompt=>prompt.result===undefined)??null;
  if(pending){
    assert.equal(pending.playerId,owner.id,
      'Only the prompted actor may inspect its own decision observation');
  }else{
    assert.equal(state.activePlayer,seat,'Actor-only root observation');
  }
  const ownK1=options.ownerK1Snapshot??null;
  if(ownK1!==null){
    // New owner-K1 custody projections carry the physical owner seat.
    // Preserve older untagged fixture snapshots without trusting a tagged
    // snapshot from the opposite actor's physical seat.
    if(ownK1.ownerSeat!==undefined){
      assert.equal(ownK1.ownerSeat,seat,
        'Owner K1 snapshot belongs to a different physical seat');
    }
    assert.equal(typeof ownK1.exactMembershipKnown,'boolean');
    assert.ok(Number.isSafeInteger(ownK1.epoch)&&ownK1.epoch>=0);
  }
  const result={
    actorSeat:seat,
    turnSeat:state.activePlayer===0||state.activePlayer===1?state.activePlayer:null,
    globalTurn:state.turn,phase:state.phase,
    decisionKind:pending?'owner-prompt':'owner-root',
    pendingPromptType:pending?.constructor.name??null,
    pendingOwnerDeckSearch:Boolean(pending&&
      pending.constructor?.name==='ChooseCardsPrompt'&&
      pending.cards===owner.deck),
    ownHand:owner.hand.cards.map(printing),
    ownHandIdentities:printingIdentities(owner.hand.cards),
    ownPublic:publicPlayer(owner),
    // In SETUP/WAITING_FOR_PLAYERS the other side's chosen Pokémon are
    // physically face-down. Reveal only occupied slot geometry until start.
    opponentPublic:publicPlayer(state.players[1-seat],state.phase===0||state.phase===1),
    ownTurnResources:{
      // Unlike Energy/Stadium last-used global indices, supporterTurn is
      // Twinleaf's count of Supporters used in this owner's current turn.
      supporterPlayedTurn:owner.supporterTurn,
      retreatedTurn:owner.retreatedTurn,
      // Timeless-GX's skipped opponent turn is a public owner-root condition.
      // Expose only the derived active-seat boolean, never the Store internals.
      extraTurnActive:owner.usedTurnSkip===true&&state.activePlayer===seat,
      energyPlayedTurn:owner.energyPlayedTurn,
      stadiumPlayedTurn:owner.stadiumPlayedTurn,
      // Public once-per-turn Stadium Ability usage, distinct from placing a
      // Stadium from hand. Required for legal Beach effect preflight.
      stadiumUsedTurn:owner.stadiumUsedTurn,
      vstarUsed:owner.usedVSTAR===true,
      pokemonPlayLocked:owner.cannotPlayPokemonCards===true,
      abilityPokemonPlayLocked:owner.cannotPlayPokemonWithAbilities===true,
      evolutionPlayLocked:owner.cannotEvolvePokemonCards===true,
      itemPlayLocked:owner.cannotPlayItemCards===true,
      supporterPlayLocked:owner.cannotPlaySupporterCards===true,
      stadiumPlayLocked:owner.cannotPlayStadiumCards===true,
      toolPlayLocked:owner.cannotPlayToolCards===true,
      energyPlayLocked:owner.cannotPlayEnergyCards===true,
      specialEnergyPlayLocked:owner.cannotPlaySpecialEnergyCards===true
    },
    ownerK1:ownK1===null?null:{
      epoch:ownK1.epoch,
      exactMembershipKnown:ownK1.exactMembershipKnown,
      knownPrintings:ownK1.knownPrintings?.map(row=>({
        printing:row.printing,copies:row.copies
      }))??null,
      invalidationReason:ownK1.invalidationReason??null
    }
  };
  return freezeView(result);
}

module.exports={
  printing,printingIdentity,printingIdentities,
  visiblePokemon,publicPlayer,actorObservation
};
