'use strict';

const assert = require('node:assert/strict');
const protocol = require('./agent49-policy-protocol.cjs');
const { createStoreStateSnapshotter } = require('./agent49-native-fixture-game.cjs');

const MAX_ACTION_FRONTIER_ITEMS = 256;

function enumName(enumeration, value) {
  if (!enumeration) return null;
  return Object.keys(enumeration).find(key =>
    !/^\d+$/.test(key) && enumeration[key] === value
  ) ?? null;
}

function cardPrinting(card) {
  return typeof card?.fullName === 'string' && card.fullName.length > 0
    ? card.fullName : null;
}

function slotPokemon(slot) {
  return slot?.getPokemonCard?.() ?? null;
}

function stadiumEffectIsLive(state) {
  if (!Array.isArray(state?.players) || state.players.length !== 2) return false;
  return state.players.every(player =>
    Number.isSafeInteger(player?.stadiumAndToolHaveNoEffectTurnsRemaining) &&
    player.stadiumAndToolHaveNoEffectTurnsRemaining === 0
  );
}

function targetProjection(target, state, actorSeat, native) {
  if (!target || typeof target !== 'object') return null;
  const playerType = enumName(native.PlayerType, target.player);
  const slotType = enumName(native.SlotType, target.slot);
  let targetSeat = null;
  if (playerType === 'BOTTOM_PLAYER') targetSeat = actorSeat;
  else if (playerType === 'TOP_PLAYER') targetSeat = 1 - actorSeat;
  if (targetSeat === null || !slotType) return null;

  const targetPlayer = state.players[targetSeat];
  if (!targetPlayer) return null;
  const zoneBySlot = {
    ACTIVE: 'active',
    BENCH: 'bench',
    HAND: 'hand',
    DECK: 'deck',
    DISCARD: 'discard',
    STADIUM: 'stadium',
    PRIZES: 'prizes',
    BOARD: 'board',
    LOST_ZONE: 'lostZone',
    SUPPORTER: 'resolvingSupporter'
  };
  const zone = zoneBySlot[slotType];
  if (!zone) return null;

  const index = Number.isSafeInteger(target.index) && target.index >= 0
    ? target.index : null;
  let visible = false;
  let printing = null;
  let ownerSeat = targetSeat === actorSeat ? 'actor' : 'opponent';

  if (zone === 'active') {
    visible = ownerSeat === 'actor' || !(state.phase === 0 || state.phase === 1);
    if (visible) printing = cardPrinting(slotPokemon(targetPlayer.active));
  } else if (zone === 'bench' && index !== null) {
    const slot = targetPlayer.bench[index];
    visible = Boolean(slot) && (ownerSeat === 'actor' || !(state.phase === 0 || state.phase === 1));
    if (visible) printing = cardPrinting(slotPokemon(slot));
  } else if (zone === 'hand') {
    visible = ownerSeat === 'actor' || targetPlayer.hand?.isPublic === true;
    if (visible && index !== null) printing = cardPrinting(targetPlayer.hand.cards[index]);
  } else if (zone === 'discard') {
    visible = true;
    if (index !== null) printing = cardPrinting(targetPlayer.discard.cards[index]);
  } else if (zone === 'stadium') {
    visible = true;
    if (index !== null) printing = cardPrinting(targetPlayer.stadium.cards[index]);
  } else if (zone === 'lostZone') {
    visible = true;
    if (index !== null) printing = cardPrinting(targetPlayer.lostzone.cards[index]);
  } else if (zone === 'resolvingSupporter') {
    visible = true;
    if (index !== null) printing = cardPrinting(targetPlayer.supporter.cards[index]);
  } else if (zone === 'prizes' && index !== null) {
    const prize = targetPlayer.prizes[index];
    visible = prize?.faceUpPrize === true;
    if (visible && prize.cards.length === 1) printing = cardPrinting(prize.cards[0]);
  }

  const result = {
    targetSeat: ownerSeat,
    targetZone: zone,
    ownerVisible: visible
  };
  if (index !== null && (zone === 'active' || zone === 'bench' ||
      zone === 'discard' || zone === 'stadium' || zone === 'lostZone' ||
      zone === 'resolvingSupporter' || (zone === 'hand' && visible) ||
      (zone === 'prizes' && visible))) {
    result.targetIndex = index;
  }
  if (printing) result.targetPrinting = printing;
  return result;
}

function isExactDdeEnergyCard(card) {
  return card?.fullName === 'Double Dragon Energy ROS' &&
    card?.set === 'ROS' && String(card?.setNumber) === '97';
}

function isDdeNonDragonTargetInProbeStore(action, state, actorSeat, native) {
  if (action?.type !== 'PLAY_CARD_ACTION') return false;
  const sourceCard = state.players[actorSeat]?.hand?.cards?.[action.handIndex];
  if (!isExactDdeEnergyCard(sourceCard)) return false;

  // Type reducers can mutate CheckPokemonTypeEffect.cardTypes through an alias
  // to PokemonCard.cardType. Probe on a throwaway clone, never the clone later
  // used to dispatch/validate this candidate action.
  const probeSimulator = createIsolatedValidationSimulator(state, native);
  const probeState = probeSimulator.store.state;
  const probeCard = probeState.players[actorSeat]?.hand?.cards?.[action.handIndex];
  assert.ok(isExactDdeEnergyCard(probeCard),
    'DDE probe clone must preserve the exact ROS #97 Energy printing');

  assert.ok(typeof native.CheckPokemonTypeEffect === 'function',
    'pinned CheckPokemonTypeEffect is required for DDE target preflight');
  assert.ok(native.CardType && native.CardType.DRAGON !== undefined,
    'pinned Dragon CardType is required for DDE target preflight');
  assert.ok(typeof probeSimulator.store.reduceEffect === 'function',
    'pinned Store.reduceEffect is required for DDE target preflight');

  const projection = targetProjection(action.target, probeState, actorSeat, native);
  assert.ok(projection,
    'exact DDE action target must resolve to an occupied Active or Bench Pokémon');
  assert.equal(projection.targetSeat, 'actor',
    'exact DDE action target must belong to the acting player');
  const targetPlayer = probeState.players[actorSeat];
  const targetList = projection.targetZone === 'active' ? targetPlayer?.active :
    projection.targetZone === 'bench' && Number.isSafeInteger(projection.targetIndex) ?
      targetPlayer?.bench?.[projection.targetIndex] : null;
  assert.ok(targetList instanceof native.PokemonCardList && slotPokemon(targetList),
    'exact DDE action target must resolve to an occupied native PokemonCardList');

  // Use the same pinned dynamic type reducer as Double Dragon Energy itself.
  // Its returned values must be valid numeric CardType enum members.
  const typeCheck = new native.CheckPokemonTypeEffect(targetList);
  probeSimulator.store.reduceEffect(probeState, typeCheck);
  assert.ok(Array.isArray(typeCheck.cardTypes),
    'pinned CheckPokemonTypeEffect must produce a cardTypes array');
  assert.ok(typeCheck.cardTypes.length > 0,
    'pinned CheckPokemonTypeEffect must produce at least one Pokémon type');
  const validCardTypes = new Set(Object.values(native.CardType)
    .filter(value => typeof value === 'number'));
  assert.ok(validCardTypes.size > 0,
    'pinned CardType enum must expose numeric values');
  assert.ok(typeCheck.cardTypes.every(cardType => validCardTypes.has(cardType)),
    'pinned CheckPokemonTypeEffect must produce only valid numeric CardType enum values');
  return !typeCheck.cardTypes.includes(native.CardType.DRAGON);
}

function cardType(card, native) {
  if (native.PokemonCard && card instanceof native.PokemonCard) return 'pokemon';
  if (native.EnergyCard && card instanceof native.EnergyCard) return 'energy';
  if (native.TrainerCard && card instanceof native.TrainerCard) return 'trainer';
  return 'unknown';
}

function actionSignature(action) {
  const target = action.target ?? null;
  return [
    action.type ?? '',
    action.handIndex ?? '',
    action.name ?? '',
    action.benchIndex ?? '',
    target?.player ?? '',
    target?.slot ?? '',
    target?.index ?? ''
  ].join('|');
}

function projectNativeAction(action, state, actorSeat, native, token) {
  const player = state.players[actorSeat];
  const type = action?.type;
  const item = { token, kind: 'unsupported' };
  const metadata = {};
  let actorCard = null;
  let target = null;

  switch (type) {
    case 'PLAY_CARD_ACTION': {
      const card = player.hand.cards[action.handIndex];
      if (!card) return null;
      item.kind = 'play-card';
      item.label = 'Play ' + (card.name || card.fullName);
      const printing = cardPrinting(card);
      if (printing) item.actorPrinting = printing;
      metadata.cardType = cardType(card, native);
      metadata.handIndex = action.handIndex;
      target = targetProjection(action.target, state, actorSeat, native);
      break;
    }
    case 'ATTACK_ACTION': {
      const source = action.__agent3AttackSource;
      const expectedSlot = {
        'active-pokemon': 'ACTIVE',
        'bench-pokemon': 'BENCH',
        'active-tool': 'ACTIVE_TOOL'
      }[source?.sourceKind];
      if (!source || !expectedSlot || source.sourceSlot !== expectedSlot ||
          !Number.isSafeInteger(source.sourceIndex) || source.sourceIndex < 0 ||
          typeof source.sourceCardName !== 'string' || source.sourceCardName.length === 0 ||
          typeof source.sourceCardFullName !== 'string' || source.sourceCardFullName.length === 0 ||
          typeof source.attackName !== 'string' || source.attackName.length === 0 ||
          action.name !== source.attackName) return null;
      item.kind = 'attack';
      item.label = 'Attack ' + source.attackName;
      item.actorPrinting = source.sourceCardFullName;
      item.attackName = source.attackName;
      metadata.attackCostPayable = true;
      metadata.attackSource = {
        sourceKind: source.sourceKind,
        sourceSlot: source.sourceSlot,
        sourceIndex: source.sourceIndex,
        sourceCardName: source.sourceCardName,
        sourceCardFullName: source.sourceCardFullName,
        attackName: source.attackName
      };
      break;
    }
    case 'RETREAT_ACTION': {
      actorCard = slotPokemon(player.active);
      const bench = player.bench[action.benchIndex];
      if (!actorCard || !bench) return null;
      item.kind = 'retreat';
      item.label = 'Retreat to bench ' + (action.benchIndex + 1);
      const actorName = cardPrinting(actorCard);
      const targetName = cardPrinting(slotPokemon(bench));
      if (actorName) item.actorPrinting = actorName;
      if (targetName) item.targetPrinting = targetName;
      metadata.benchIndex = action.benchIndex;
      metadata.targetSeat = 'actor';
      metadata.targetZone = 'bench';
      metadata.targetIndex = action.benchIndex;
      metadata.isOwnerVisible = true;
      break;
    }
    case 'USE_ABILITY_ACTION':
    case 'USE_TRAINER_ABILITY_ACTION':
    case 'USE_ENERGY_ABILITY_ACTION': {
      const sourceProjection = targetProjection(action.target, state, actorSeat, native);
      if (!sourceProjection || typeof action.name !== 'string') return null;
      item.kind = 'use-ability';
      item.label = 'Use ability ' + action.name;
      if (sourceProjection.targetPrinting) item.actorPrinting = sourceProjection.targetPrinting;
      metadata.abilityName = action.name;
      metadata.sourceZone = sourceProjection.targetZone;
      metadata.sourceSeat = sourceProjection.targetSeat;
      if (sourceProjection.targetIndex !== undefined) metadata.sourceIndex = sourceProjection.targetIndex;
      break;
    }
    case 'USE_STADIUM_ACTION': {
      if (!stadiumEffectIsLive(state)) return null;
      const stadium = native.StateUtils?.getStadiumCard?.(state) ??
        player.stadium.cards[0] ?? state.players[1 - actorSeat]?.stadium?.cards?.[0];
      if (!stadium) return null;
      item.kind = 'use-stadium';
      item.label = 'Use stadium effect';
      item.actorPrinting = cardPrinting(stadium);
      metadata.stadiumEffectLive = true;
      break;
    }
    case 'PASS_TURN': {
      item.kind = 'pass';
      item.label = 'Pass turn';
      break;
    }
    default:
      return null;
  }

  if (target) {
    if (target.targetSeat !== undefined) metadata.targetSeat = target.targetSeat;
    if (target.targetZone !== undefined) metadata.targetZone = target.targetZone;
    if (target.targetIndex !== undefined) metadata.targetIndex = target.targetIndex;
    if (target.ownerVisible !== undefined) metadata.isOwnerVisible = target.ownerVisible;
    if (target.targetPrinting) item.targetPrinting = target.targetPrinting;
  }
  if (Object.keys(metadata).length) item.publicMetadata = metadata;
  return item;
}

function stateGuard(state) {
  return {
    activePlayer: state.activePlayer,
    phase: state.phase,
    turn: state.turn,
    playerIds: state.players.map(player => player.id),
    promptIds: (state.prompts ?? []).map(prompt => prompt.id ?? prompt.constructor?.name ?? 'prompt')
  };
}

function playCardRejectionFamily(action,state,actorSeat,native){
  if(action?.type!=='PLAY_CARD_ACTION')return null;
  const card=state.players[actorSeat]?.hand?.cards?.[action.handIndex];
  if(native.PokemonCard&&card instanceof native.PokemonCard)return 'POKEMON';
  if(native.EnergyCard&&card instanceof native.EnergyCard)return 'ENERGY';
  if(native.TrainerCard&&card instanceof native.TrainerCard){
    const trainerTypes=native.TrainerType??{};
    for(const family of ['SUPPORTER','STADIUM','ITEM','TOOL']){
      if(trainerTypes[family]!==undefined&&card.trainerType===trainerTypes[family])return family;
    }
  }
  return null;
}

const ITEM_CAN_PLAY_PREFLIGHT_PRINTS=Object.freeze({
  'Battle VIP Pass':Object.freeze({number:'225',setAliases:Object.freeze(['fst','swsh8','fusion strike'])}),
  'VS Seeker':Object.freeze({number:'109',setAliases:Object.freeze(['phf','xy4','phantom forces'])}),
  'Unfair Stamp':Object.freeze({number:'165',setAliases:Object.freeze(['twm','sv6','twilight masquerade'])}),
  'Field Blower':Object.freeze({number:'125',setAliases:Object.freeze(['gri','sm2','guardians rising'])}),
  'Night Stretcher':Object.freeze({number:'61',setAliases:Object.freeze(['sfa','sv6a','shrouded fable'])})
});

function isScopedItemCanPlayPreflightPrinting(card){
  const specifications=card?.name==='Night Stretcher'?[ITEM_CAN_PLAY_PREFLIGHT_PRINTS[card.name],{number:'196',setAliases:['asc','ascended heroes']}]:[ITEM_CAN_PLAY_PREFLIGHT_PRINTS[card?.name]];
  const specification=specifications.find(spec=>spec&&[card.number,card.setNumber].some(n=>String(n)===spec.number));
  if(!specification)return false;
  const numbers=[card.number,card.setNumber].filter(value=>value!==undefined&&value!==null)
    .map(value=>String(value));
  if(!numbers.includes(specification.number))return false;
  const setValues=[];
  if(typeof card.set==='string')setValues.push(card.set);
  else if(card.set&&typeof card.set==='object')
    setValues.push(card.set.code,card.set.id,card.set.name);
  setValues.push(card.fullName);
  const normalized=setValues.filter(value=>typeof value==='string'&&value.trim().length>0)
    .map(value=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim());
  return specification.setAliases.some(alias=>normalized.some(value=>
    value===alias||value.split(' ').includes(alias)||value.includes(alias)));
}

function itemCanPlayInValidationStore(action,simulator,actorSeat,native){
  if(action?.type!=='PLAY_CARD_ACTION')return true;
  const validationState=simulator.store.state;
  const validationPlayer=validationState.players[actorSeat];
  const card=validationPlayer?.hand?.cards?.[action.handIndex];
  if(!(native.TrainerCard&&card instanceof native.TrainerCard)||
      card.trainerType!==native.TrainerType.ITEM||
      typeof card.canPlay!=='function'||
      !isScopedItemCanPlayPreflightPrinting(card))return true;
  const canPlay=card.canPlay(simulator.store,validationState,validationPlayer);
  // Twinleaf's predicate is tri-state: only explicit false proves that the
  // Item is unplayable. true and undefined must both reach cloned-Store native
  // dispatch, which remains the authoritative legality check.
  return canPlay!==false;
}

// Twinleaf's native enumerator proposes Underworld Door even with no Bench
// or compatible Energy.  The CRE 75 effect can defer CANNOT_USE_POWER until
// its queued WaitPrompt is resolved; clone-dispatch alone is insufficient.
function underworldDoorCanUseInValidationStore(action,simulator,actorSeat,native){
  if(action?.type!=='USE_ABILITY_ACTION'||action.name!=='Underworld Door')return true;
  const validationState=simulator.store.state;
  const source=targetProjection(action.target,validationState,actorSeat,native);
  if(source?.targetSeat!=='actor'||
      source.targetPrinting!=='Shadow Rider Calyrex VMAX CRE')return true;
  const player=validationState.players[actorSeat];
  // CRE75 checks the marker only when a queued WaitPrompt resumes its
  // reducer. The same VMAX cannot use Underworld Door twice in one turn;
  // the initial cloned UseAbilityAction alone does not catch that failure.
  const sourceSlot=source.targetZone==='active'?player?.active:
    source.targetZone==='bench'?player?.bench?.[source.targetIndex]:null;
  const sourcePokemon=slotPokemon(sourceSlot);
  const markerName=sourcePokemon?.UNDERWORLD_DOOR_MARKER;
  if(typeof markerName==='string'&&markerName.length>0&&
      typeof player?.marker?.hasMarker==='function'&&
      player.marker.hasMarker(markerName,sourcePokemon))return false;
  if(!player?.bench?.some(slot=>slotPokemon(slot)))return false;
  return Array.isArray(player.hand?.cards)&&player.hand.cards.some(card=>
    native.EnergyCard&&card instanceof native.EnergyCard&&
    native.EnergyType&&card.energyType===native.EnergyType.BASIC&&
    native.CardType&&Array.isArray(card.provides)&&
    card.provides.includes(native.CardType.PSYCHIC));
}

const EXPECTED_REJECTIONS=Object.freeze({
  ATTACK_ACTION:new Set([
    'CANNOT_ATTACK_ON_FIRST_TURN','BLOCKED_BY_SPECIAL_CONDITION',
    'BLOCKED_BY_EFFECT','CANNOT_USE_ATTACK','LEEK_SLAP_CANNOT_BE_USED_AGAIN',
    'NOT_ENOUGH_ENERGY','LABEL_GX_USED'
  ]),
  RETREAT_ACTION:new Set([
    'BLOCKED_BY_EFFECT','BLOCKED_BY_SPECIAL_CONDITION','NOT_ENOUGH_ENERGY'
  ]),
  USE_ABILITY_ACTION:new Set(['CANNOT_USE_POWER','BLOCKED_BY_EFFECT','POWER_ALREADY_USED','LABEL_VSTAR_USED','UNKNOWN_POWER']),
  USE_TRAINER_ABILITY_ACTION:new Set(['CANNOT_USE_POWER','BLOCKED_BY_EFFECT','UNKNOWN_POWER']),
  USE_ENERGY_ABILITY_ACTION:new Set(['CANNOT_USE_POWER','BLOCKED_BY_EFFECT','UNKNOWN_POWER']),
  USE_STADIUM_ACTION:new Set(['STADIUM_ALREADY_USED','BLOCKED_BY_EFFECT','CANNOT_USE_STADIUM'])
});

const EXPECTED_PLAY_CARD_REJECTIONS=Object.freeze({
  ITEM:new Set(['BLOCKED_BY_EFFECT']),
  SUPPORTER:new Set(['CANNOT_PLAY_THIS_CARD','SUPPORTER_ALREADY_PLAYED','BLOCKED_BY_EFFECT']),
  STADIUM:new Set(['STADIUM_ALREADY_PLAYED','SAME_STADIUM_ALREADY_IN_PLAY','BLOCKED_BY_EFFECT']),
  ENERGY:new Set(['ENERGY_ALREADY_ATTACHED','BLOCKED_BY_EFFECT']),
  TOOL:new Set(['BLOCKED_BY_EFFECT','POKEMON_TOOL_ALREADY_ATTACHED']),
  POKEMON:new Set(['BLOCKED_BY_EFFECT','CANNOT_EVOLVE_ON_YOUR_FIRST_TURN','POKEMON_CANT_EVOLVE_THIS_TURN'])
});

function isExpectedActionRejection(action,state,actorSeat,native,error){
  if(!native?.GameError || !(error instanceof native.GameError) ||
      typeof error.message!=='string')return false;
  if(action?.type==='PLAY_CARD_ACTION'){
    const family=playCardRejectionFamily(action,state,actorSeat,native);
    // The native enumerator is deliberately overinclusive. This typed
    // rejection is a normal unplayable-card result for known card families,
    // not a failure of the cloned validation runtime.
    return Boolean(EXPECTED_PLAY_CARD_REJECTIONS[family])&&
      (error.message==='CANNOT_PLAY_THIS_CARD'||EXPECTED_PLAY_CARD_REJECTIONS[family].has(error.message));
  }
  // Crisis Punch's printed gate is exactly one opposing Prize. The pinned
  // attack enumerator offers it after Meloetta is promoted even while the
  // opponent still has four or two Prizes; the reducer throws CANNOT_USE_POWER.
  // Admit only that witnessed, publicly provable rejection. A ready Crisis
  // Punch throwing the same error still fails closed.
  if(action?.type==='ATTACK_ACTION'&&action.name==='Crisis Punch'&&
      error.message==='CANNOT_USE_POWER'&&
      state.players[actorSeat]?.active?.tools?.some(c=>c.fullName==='Technical Machine: Crisis Punch PAF')&&
      state.players[1-actorSeat]?.getPrizeLeft?.()>1)return true;
  return EXPECTED_REJECTIONS[action?.type]?.has(error.message)===true;
}

function copyNativeValidationProperties(source,target,seen,skipKeys=new Set()){
  for(const key of Reflect.ownKeys(source)){
    if(skipKeys.has(key))continue;
    const descriptor=Object.getOwnPropertyDescriptor(source,key);
    if(!descriptor)continue;
    if(Object.hasOwn(descriptor,'value'))
      descriptor.value=cloneNativeValidationGraph(descriptor.value,seen);
    Object.defineProperty(target,key,descriptor);
  }
}

/**
 * Twinleaf's deepClone uses Object.create(source), and Simulator preserves Card
 * instances by reference. That combination can leave a validation Card inheriting
 * mutable properties from the live Card. Clone the graph here with each object's
 * actual class prototype and all own string/symbol properties before Simulator's
 * Card-preserving clone. This is a research-owned adapter, not an upstream patch.
 */
function cloneNativeValidationGraph(value,seen=new Map()){
  if(value===null||typeof value!=='object')return value;
  if(seen.has(value))return seen.get(value);
  if(value instanceof WeakMap||value instanceof WeakSet)
    throw new TypeError('validation state cannot contain weak collections');
  if(typeof SharedArrayBuffer==='function'&&value instanceof SharedArrayBuffer)
    throw new TypeError('validation state cannot contain shared array buffers');
  if(value instanceof Promise)
    throw new TypeError('validation state cannot contain promises');

  if(Buffer.isBuffer(value)){
    const copy=Buffer.from(value);
    seen.set(value,copy);
    return copy;
  }
  if(value instanceof ArrayBuffer){
    const copy=value.slice(0);
    seen.set(value,copy);
    return copy;
  }
  if(ArrayBuffer.isView(value)){
    const buffer=cloneNativeValidationGraph(value.buffer,seen);
    const copy=value instanceof DataView?
      new DataView(buffer,value.byteOffset,value.byteLength):
      new value.constructor(buffer,value.byteOffset,value.length);
    seen.set(value,copy);
    const numericKeys=new Set(Reflect.ownKeys(value).filter(key=>
      typeof key==='string'&&/^(0|[1-9]\d*)$/.test(key)));
    copyNativeValidationProperties(value,copy,seen,numericKeys);
    return copy;
  }
  if(value instanceof Date){
    const copy=new Date(value.getTime());
    seen.set(value,copy);
    copyNativeValidationProperties(value,copy,seen);
    return copy;
  }
  if(value instanceof RegExp){
    const copy=new RegExp(value.source,value.flags);
    copy.lastIndex=value.lastIndex;
    seen.set(value,copy);
    copyNativeValidationProperties(value,copy,seen,new Set(['lastIndex']));
    return copy;
  }
  if(value instanceof Map){
    const copy=new Map();
    seen.set(value,copy);
    for(const [key,item] of value)
      copy.set(cloneNativeValidationGraph(key,seen),cloneNativeValidationGraph(item,seen));
    copyNativeValidationProperties(value,copy,seen);
    return copy;
  }
  if(value instanceof Set){
    const copy=new Set();
    seen.set(value,copy);
    for(const item of value)copy.add(cloneNativeValidationGraph(item,seen));
    copyNativeValidationProperties(value,copy,seen);
    return copy;
  }

  const copy=Array.isArray(value)?new Array(value.length):
    Object.create(Object.getPrototypeOf(value));
  seen.set(value,copy);
  copyNativeValidationProperties(value,copy,seen,new Set(Array.isArray(value)?['length']:[]));
  return copy;
}

function createIsolatedValidationSimulator(state,native){
  const detachedState=cloneNativeValidationGraph(state);
  assert.notEqual(detachedState,state,
    'validation seed state must be detached from the live Store state');
  assert.notEqual(detachedState.players,state.players,
    'validation seed player array must be detached from the live Store state');
  const simulator=new native.Simulator(detachedState);
  assert.ok(simulator.store&&typeof simulator.store.dispatch==='function',
    'native Simulator did not expose a validation Store');
  assert.notEqual(simulator.store.state,state,
    'native Simulator must create a distinct cloned validation state');
  assert.notEqual(simulator.store.state.players,state.players,
    'native Simulator must clone the physical player array for validation');
  return simulator;
}

function buildNativeActionFrontier({
  state,
  actorSeat,
  native,
  enumerator: suppliedEnumerator = null,
  maxItems = MAX_ACTION_FRONTIER_ITEMS
} = {}) {
  assert.ok(state && Array.isArray(state.players) && state.players.length === 2);
  assert.ok(actorSeat === 0 || actorSeat === 1);
  assert.ok(native && typeof native.ActionEnumerator === 'function' &&
    typeof native.Simulator === 'function',
  'pinned ActionEnumerator and Simulator constructors are required');
  assert.ok(Number.isSafeInteger(maxItems) && maxItems > 0 &&
    maxItems <= MAX_ACTION_FRONTIER_ITEMS);
  assert.equal(state.activePlayer, actorSeat,
    'root action frontier must belong to the current active player');
  assert.equal((state.prompts ?? []).some(prompt => prompt.result === undefined), false,
    'root action frontier cannot be built while a prompt is pending');

  const before = stateGuard(state);
  const snapshotStoreState = createStoreStateSnapshotter();
  const fullStateBefore = snapshotStoreState(state);
  const player = state.players[actorSeat];
  const enumerator = suppliedEnumerator ?? new native.ActionEnumerator();
  assert.ok(enumerator && typeof enumerator.enumerate === 'function',
    'a pinned or explicitly supplied native ActionEnumerator is required');
  const candidates = enumerator.enumerate(state, player, player.id);
  assert.ok(Array.isArray(candidates), 'ActionEnumerator did not return an array');

  const items = [];
  const actionByToken = new Map();
  const seen = new Set();
  let rejectedCount = 0;
  let preflightRejectedCount = 0;
  let unsupportedCount = 0;
  let processedCount = 0;
  for (const action of candidates) {
    if (items.length >= maxItems) break;
    processedCount += 1;
    const signature = actionSignature(action);
    if (seen.has(signature)) continue;
    seen.add(signature);
    // Construct the deep-cloned Simulator outside the expected-rejection
    // catch: constructor instability is an engine failure, never an illegal move.
    const simulator = createIsolatedValidationSimulator(state,native);
    if(isDdeNonDragonTargetInProbeStore(action,state,actorSeat,native)||
        !itemCanPlayInValidationStore(action,simulator,actorSeat,native)||
        !underworldDoorCanUseInValidationStore(action,simulator,actorSeat,native)){
      rejectedCount += 1;
      preflightRejectedCount += 1;
      continue;
    }
    try {
      simulator.store.dispatch(action);
    } catch(error) {
      if(!isExpectedActionRejection(action,state,actorSeat,native,error)){
        // Preserve the exact proposed action family in the diagnostic; do
        // not retry, mask or accept an unexpected native rejection.
        error.message+=' [frontier '+action.type+' '+(action.name??'')+' '+(action.type==='PLAY_CARD_ACTION'?playCardRejectionFamily(action,state,actorSeat,native):'')+']';
        throw error;
      }
      rejectedCount += 1;
      continue;
    }
    const token = 'act-' + items.length.toString(36);
    const item = projectNativeAction(action, state, actorSeat, native, token);
    if (!item) {
      unsupportedCount += 1;
      continue;
    }
    items.push(item);
    actionByToken.set(token, action);
  }
  assert.deepEqual(stateGuard(state), before,
    'ActionEnumerator or Simulator validation mutated the live Store state');
  assert.deepEqual(snapshotStoreState(state), fullStateBefore,
    'ActionEnumerator or Simulator validation mutated the full live Store state graph');
  assert.ok(items.length > 0, 'No supported legal native actions were enumerated');
  const frontier = Object.freeze({
    schema: protocol.FRONTIER_SCHEMA,
    items: Object.freeze(items.map(item => Object.freeze({
      ...item,
      ...(item.publicMetadata ? {
        publicMetadata: Object.freeze({ ...item.publicMetadata })
      } : {})
    })))
  });
  protocol.validateFrontier(frontier);
  return {
    actionFrontier: frontier,
    actionByToken,
    diagnostics: Object.freeze({
      enumeratedCount: candidates.length,
      deduplicatedCount: seen.size,
      validatedCount: items.length,
      rejectedCount,
      preflightRejectedCount,
      unsupportedCount,
      truncated: processedCount < candidates.length,
      omittedCount: Math.max(0, candidates.length - processedCount)
    })
  };
}

function selectedNativeAction(frontier, token) {
  assert.ok(frontier?.actionByToken instanceof Map,
    'native action token map is required');
  assert.equal(typeof token, 'string');
  const action = frontier.actionByToken.get(token);
  assert.ok(action, 'worker selected an unknown or stale native action token');
  return action;
}

function dispatchSelectedNativeAction({
  store,frontier,token,state,actorSeat,native,withValidationRandom,dispatch=true,
  validationEvidence=null
}={}){
  assert.ok(store&&typeof store.dispatch==='function');
  assert.ok(actorSeat===0||actorSeat===1);
  assert.equal(typeof withValidationRandom,'function',
    'selected-action revalidation requires an isolated deterministic RNG scope');
  const action=selectedNativeAction(frontier,token);
  // Twinleaf's PlayCardAction stores the owning player ID as `id`; the other
  // enumerated action classes expose it as `clientId`.
  const actionOwnerId=action?.type==='PLAY_CARD_ACTION'?action.id:action?.clientId;
  assert.equal(actionOwnerId,state.players[actorSeat].id,
    'worker-selected action belongs to a different physical seat');
  assert.equal(store.state,state,
    'native Store state changed while the worker decision was pending');
  const snapshotStoreState=createStoreStateSnapshotter();
  const fullStateBefore=snapshotStoreState(state);
  // Only clone validation uses the deterministic stream. Real gameplay dispatch
  // runs after the scope restores the physical RNG.
  withValidationRandom(()=>{
    try {
      const simulator=createIsolatedValidationSimulator(state,native);
      assert.ok(simulator.store&&typeof simulator.store.dispatch==='function',
        'native Simulator did not expose a validation Store');
      assert.notEqual(simulator.store,store,
        'selected-action validation must use a distinct native Store');
      assert.notEqual(simulator.store.state,state,
        'selected-action validation must use a cloned native Store state');
      assert.notEqual(simulator.store.state.players,state.players,
        'selected-action validation must use cloned physical player state');
      assert.equal(simulator.store.state.players?.[actorSeat]?.id,state.players[actorSeat]?.id,
        'cloned validation Store must preserve the acting physical player');
      simulator.store.dispatch(action);
      if(validationEvidence&&typeof validationEvidence==='object') {
        const selectedItem=frontier.actionFrontier.items.find(item=>item.token===token);
        validationEvidence.nativeValidationStoreMode='cloned-store';
        validationEvidence.selectedActionValidated=true;
        validationEvidence.actorSeat=actorSeat;
        validationEvidence.selectedToken=token;
        validationEvidence.actionKind=selectedItem?.kind??null;
        validationEvidence.frontierItemCount=frontier.actionFrontier.items.length;
      }
    } finally {
      assert.deepEqual(snapshotStoreState(state),fullStateBefore,
        'selected-action validation mutated the full live Store state graph');
      if(validationEvidence&&typeof validationEvidence==='object')
        validationEvidence.fullOriginalStoreStateUnchanged=true;
    }
  });
  return dispatch?store.dispatch(action):action;
}

module.exports = {
  MAX_ACTION_FRONTIER_ITEMS,
  enumName,
  targetProjection,
  cardType,
  actionSignature,
  projectNativeAction,
  buildNativeActionFrontier,
  cloneNativeValidationGraph,
  createIsolatedValidationSimulator,
  selectedNativeAction,
  dispatchSelectedNativeAction
};
