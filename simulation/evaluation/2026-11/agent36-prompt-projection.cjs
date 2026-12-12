'use strict';

const assert = require('node:assert/strict');
const protocol = require('./agent49-policy-protocol.cjs');
const { enumName, cloneNativeValidationGraph } = require('./agent36-native-action-frontier.cjs');

const MAX_PROMPT_CHOICES = 512;

// Twinleaf a9905a76's ShuffleDeckPrompt.validate() calls Array.sort() without
// a comparator. JavaScript therefore sorts numeric indices lexicographically,
// rejecting valid permutations for decks of 11+ cards. Correct only this
// known pinned validator defect in the research adapter; leave vendor untouched.
const PINNED_SHUFFLE_DECK_VALIDATION_HOOK = Object.freeze({
  engineCommit: 'a9905a76a6c4103ba4b6cb9a49e86bad795c5c05',
  id: 'agent12-twinleaf-shuffle-deck-numeric-permutation-validation-v1'
});

function isNumericPermutation(result, expectedLength) {
  if (!Array.isArray(result) || !Number.isSafeInteger(expectedLength) ||
      expectedLength < 0 || result.length !== expectedLength) return false;
  const seen = new Uint8Array(expectedLength);
  for (const value of result) {
    if (!Number.isSafeInteger(value) || value < 0 ||
        value >= expectedLength || seen[value] !== 0) return false;
    seen[value] = 1;
  }
  return true;
}

function printing(card) {
  return typeof card?.fullName === 'string' && card.fullName.length > 0
    ? card.fullName : null;
}

function printingIdentity(card) {
  if (!card || typeof card !== 'object') return null;
  return {
    set: typeof card.set === 'string' && card.set.length > 0 ? card.set : null,
    setNumber: typeof card.setNumber === 'string' && card.setNumber.length > 0
      ? card.setNumber : null
  };
}

function cardListCards(list) {
  return Array.isArray(list?.cards) ? list.cards : [];
}

function locateCard(state, actorSeat, card) {
  if (!card) return null;
  for (let seat = 0; seat < state.players.length; seat += 1) {
    const player = state.players[seat];
    const zones = [
      ['hand', player.hand, seat === actorSeat || player.hand?.isPublic === true],
      ['deck', player.deck, seat === actorSeat],
      ['discard', player.discard, true],
      ['lostZone', player.lostzone, true],
      ['stadium', player.stadium, true],
      ['supporter', player.supporter, true]
    ];
    for (const [zone, list, visible] of zones) {
      if (cardListCards(list).includes(card)) {
        return { zone, ownerSeat: seat === actorSeat ? 'actor' : 'opponent', visible };
      }
    }
    const slots = [{ zone: 'active', slot: player.active }, ...player.bench.map((slot, index) => ({
      zone: 'bench', slot, index
    }))];
    for (const entry of slots) {
      const slot = entry.slot;
      const lists = [
        ['board', slot?.cards],
        ['energy', slot?.energies?.cards],
        ['tool', slot?.tools]
      ];
      for (const [zone, cards] of lists) {
        if (Array.isArray(cards) && cards.includes(card)) {
          const visible = seat === actorSeat || !(state.phase === 0 || state.phase === 1);
          return {
            zone,
            ownerSeat: seat === actorSeat ? 'actor' : 'opponent',
            visible,
            boardZone: entry.zone,
            slotIndex: entry.index ?? 0
          };
        }
      }
    }
    for (let index = 0; index < (player.prizes ?? []).length; index += 1) {
      const prize = player.prizes[index];
      if (cardListCards(prize).includes(card)) {
        return {
          zone: 'prizes',
          ownerSeat: seat === actorSeat ? 'actor' : 'opponent',
          visible: prize.faceUpPrize === true,
          slotIndex: index
        };
      }
    }
  }
  return null;
}

function cardCollectionVisibility(state, actorSeat, cards) {
  const locations = cards.map(card => locateCard(state, actorSeat, card));
  if (locations.some(location => !location || !location.visible)) {
    throw Object.assign(new Error('Prompt contains a card not visible to the acting player'), {
      code: 'PROMPT_CHOICE_NOT_ACTOR_VISIBLE'
    });
  }
  const zones = [...new Set(locations.map(location => location.zone))];
  const owners = [...new Set(locations.map(location => location.ownerSeat))];
  return {
    sourceZone: zones.length === 1 ? zones[0] : 'mixed',
    ownerSeat: owners.length === 1 ? owners[0] : 'mixed',
    isOwnerVisible: true
  };
}

function combinationCount(n, min, max, cap) {
  const choose = (n, k) => {
    if (k < 0 || k > n) return 0;
    k = Math.min(k, n - k);
    let result = 1;
    for (let i = 1; i <= k; i += 1) {
      result = result * (n - k + i) / i;
      if (result > cap) return cap + 1;
    }
    return Math.round(result);
  };
  let total = 0;
  for (let size = min; size <= max; size += 1) {
    total += choose(n, size);
    if (total > cap) return cap + 1;
  }
  return total;
}

function enumerateCombinations(values, min, max, cap = MAX_PROMPT_CHOICES) {
  assert.ok(Number.isSafeInteger(min) && Number.isSafeInteger(max));
  assert.ok(min >= 0 && max >= min && max <= values.length);
  if (combinationCount(values.length, min, max, cap) > cap) {
    throw Object.assign(new Error('Prompt combination frontier exceeds the bounded choice limit'), {
      code: 'PROMPT_FRONTIER_TOO_LARGE'
    });
  }
  const output = [];
  for (let size = min; size <= max; size += 1) {
    const current = [];
    function visit(start) {
      if (current.length === size) {
        output.push(current.slice());
        return;
      }
      const needed = size - current.length;
      for (let i = start; i <= values.length - needed; i += 1) {
        current.push(values[i]);
        visit(i + 1);
        current.pop();
      }
    }
    visit(0);
  }
  return output;
}

function enumeratePermutations(values, cap = MAX_PROMPT_CHOICES) {
  let count = 1;
  for (let i = 2; i <= values.length; i += 1) {
    count *= i;
    if (count > cap) {
      throw Object.assign(new Error('Prompt ordering frontier exceeds the bounded choice limit'), {
        code: 'PROMPT_FRONTIER_TOO_LARGE'
      });
    }
  }
  const output = [];
  const current = [];
  const used = new Set();
  function visit() {
    if (current.length === values.length) {
      output.push(current.slice());
      return;
    }
    for (const value of values) {
      if (used.has(value)) continue;
      used.add(value);
      current.push(value);
      visit();
      current.pop();
      used.delete(value);
    }
  }
  visit();
  return output;
}

function validateRawPromptResult(prompt, rawResult, state, { enginePin } = {}) {
  try {
    const decoded = typeof prompt.decode === 'function'
      ? prompt.decode(rawResult, state) : rawResult;
    const nativeValidatorResult = typeof prompt.validate === 'function'
      ? prompt.validate(decoded, state) : true;

    if (prompt.constructor?.name === 'ShuffleDeckPrompt' &&
        enginePin === PINNED_SHUFFLE_DECK_VALIDATION_HOOK.engineCommit) {
      const ownerId = prompt.getPerspectivePlayerId?.() ?? prompt.playerId;
      const owner = state.players.find(player => player.id === ownerId);
      const expectedLength = owner?.deck?.cards?.length;
      return {
        valid: owner !== undefined && isNumericPermutation(decoded, expectedLength),
        decoded,
        validatorResult: nativeValidatorResult,
        validationHookId: PINNED_SHUFFLE_DECK_VALIDATION_HOOK.id
      };
    }

    return { valid: nativeValidatorResult !== false, decoded, validatorResult: nativeValidatorResult };
  } catch {
    return { valid: false, decoded: null };
  }
}

function targetPlayerSeat(target, perspectiveSeat, native) {
  const playerType = enumName(native.PlayerType, target.player);
  if (playerType === 'BOTTOM_PLAYER') return perspectiveSeat;
  if (playerType === 'TOP_PLAYER') return 1 - perspectiveSeat;
  return null;
}

function targetChoice(target, state, actorSeat, native) {
  const seat = targetPlayerSeat(target, actorSeat, native);
  const slotName = enumName(native.SlotType, target.slot);
  if (seat === null || !slotName) return null;
  const player = state.players[seat];
  const ownerSeat = seat === actorSeat ? 'actor' : 'opponent';
  let slot = null;
  let zone = null;
  if (slotName === 'ACTIVE') {
    slot = player.active;
    zone = 'active';
  } else if (slotName === 'BENCH') {
    slot = player.bench[target.index];
    zone = 'bench';
  } else {
    return null;
  }
  if (!slot || !slot.cards?.length) return null;
  const visible = ownerSeat === 'actor' || !(state.phase === 0 || state.phase === 1);
  const card = visible ? slot.getPokemonCard?.() : null;
  const name = printing(card);
  const index = slotName === 'ACTIVE' ? 0 : target.index;
  return {
    target: {
      player: target.player,
      slot: target.slot,
      index
    },
    label: (ownerSeat === 'actor' ? 'Your ' : 'Opponent ') +
      (zone === 'active' ? 'active' : 'bench ' + (index + 1)) +
      (name ? ': ' + name : ''),
    printing: name,
    printingIdentity: visible && name ? printingIdentity(card) : null,
    ownerSeat,
    zone,
    index,
    visible
  };
}

function makeSource(prompt, state, actorSeat, provenance) {
  if(provenance?.sourceKind==='card-effect') {
    const sourceCard=provenance.sourceCard??null;
    const effectName=provenance.effectName;
    if(!sourceCard||typeof effectName!=='string'||!effectName) {
      throw Object.assign(new Error('Card-effect prompt lacks active typed source provenance'), {
        code:'PROMPT_SOURCE_PROVENANCE_INCOMPLETE'
      });
    }
    const location=locateCard(state,actorSeat,sourceCard);
    if(!location?.visible) {
      throw Object.assign(new Error('Prompt source card is not actor-visible'), {
        code:'PROMPT_SOURCE_NOT_ACTOR_VISIBLE'
      });
    }
    const sourcePrinting=printing(sourceCard);
    if(!sourcePrinting) {
      throw Object.assign(new Error('Card-effect prompt source has no printable identity'), {
        code:'PROMPT_SOURCE_PROVENANCE_INCOMPLETE'
      });
    }
    if(effectName==='Copycat') {
      // Only the tracked, ordinary Mimikyu -> Apex Dragon choice is enabled.
      // Other copied prompts retain the previous fail-closed behavior.
      if(sourcePrinting==='Mimikyu GRI'&&prompt?.constructor?.name==='ChooseAttackPrompt'&&
        provenance.copiedSourcePrinting==='Regidrago VSTAR SIT'&&
        provenance.copiedAttackName==='Apex Dragon') {
        return {
          classification:'actor-choice',sourceKind:'card-effect',sourcePrinting,effectName,
          copiedSourcePrinting:provenance.copiedSourcePrinting,
          copiedAttackName:provenance.copiedAttackName
        };
      }
      throw Object.assign(new Error('Copycat prompt requires copied-source and copied-attack provenance'), {
        code:'UNSUPPORTED_COPYCAT_PROMPT'
      });
    }
    return {
      classification:'actor-choice',
      sourceKind:'card-effect',
      sourcePrinting,
      sourcePrintingIdentity:printingIdentity(sourceCard),
      effectName
    };
  }
  const promptType=prompt?.constructor?.name??'';
  const message=typeof prompt?.message==='string'?prompt.message:null;
  const engineSetupPrompt=state.phase===1&&(
    (promptType==='ChooseCardsPrompt'&&message==='CHOOSE_STARTING_POKEMONS')||
    (promptType==='ConfirmPrompt'&&message==='GO_FIRST')||
    (promptType==='SelectPrompt'&&message==='WANT_TO_DRAW_CARDS')
  );
  // Prize-taking after an attack is a core native rule transition, not a
  // card-effect prompt. The source is recognized only for the engine phase,
  // exact message, physical actor, own Prize destination and bounded count.
  const owner=state.players[actorSeat];
  const enginePrizePrompt=state.phase===3&&
    promptType==='ChoosePrizePrompt'&&message==='CHOOSE_PRIZE_CARD'&&
    prompt.playerId===owner.id&&prompt.getPerspectivePlayerId?.()===owner.id&&
    prompt.options?.useOpponentPrizes===false&&
    prompt.options?.destination===owner.hand&&
    Number.isSafeInteger(prompt.options?.count)&&prompt.options.count>=1&&prompt.options.count<=6;
  // Mandatory promotion after a knockout: the physical actor has no
  // Active Pokemon, and the native prompt permits exactly one own Bench slot.
  // Pinned native enums: BOTTOM_PLAYER=2, BENCH=2.
  const enginePromotionPrompt=[2,3].includes(state.phase)&&
    promptType==='ChoosePokemonPrompt'&&message==='CHOOSE_NEW_ACTIVE_POKEMON'&&
    prompt.playerId===owner.id&&prompt.getPerspectivePlayerId?.()===owner.id&&
    prompt.playerType===2&&Array.isArray(prompt.slots)&&
    prompt.slots.length===1&&prompt.slots[0]===2&&
    owner.active?.cards?.length===0&&
    owner.bench?.some(slot=>slot.cards?.length>0)&&
    prompt.options?.min===1&&prompt.options?.max===1&&prompt.options?.allowCancel===false;
  if(engineSetupPrompt||enginePrizePrompt||enginePromotionPrompt) {
    return {
      classification:'actor-choice',
      sourceKind:'engine',
      sourcePrinting:null,
      effectName:message
    };
  }
  throw Object.assign(new Error('Prompt has no trusted card-effect or allowlisted engine source'), {
    code:'PROMPT_SOURCE_PROVENANCE_MISSING'
  });
}

function addChoice(choices, choiceByToken, rawResult, fields, prompt, state) {
  const validation = validateRawPromptResult(prompt, rawResult, state);
  if (!validation.valid) return;
  if (choices.length >= MAX_PROMPT_CHOICES) {
    throw Object.assign(new Error('Prompt choice frontier exceeds the bounded choice limit'), {
      code: 'PROMPT_FRONTIER_TOO_LARGE'
    });
  }
  const token = 'prompt-' + choices.length.toString(36);
  const choice = { token, ...fields };
  choices.push(Object.freeze(choice));
  choiceByToken.set(token, rawResult);
}

function addSelectableItem(choices, choiceByToken, rawItem, fields) {
  if (choices.length >= MAX_PROMPT_CHOICES) {
    throw Object.assign(new Error('Prompt choice frontier exceeds the bounded choice limit'), {
      code: 'PROMPT_FRONTIER_TOO_LARGE'
    });
  }
  const token = 'prompt-' + choices.length.toString(36);
  const choice = { token, ...fields };
  choices.push(Object.freeze(choice));
  choiceByToken.set(token, rawItem);
}

function addEmptySelectionChoice(choices, choiceByToken, prompt, state) {
  addChoice(choices, choiceByToken, [], {
    kind: 'empty-selection',
    label: 'Choose no items'
  }, prompt, state);
}

function addCancelChoice(choices, choiceByToken, prompt, state) {
  if (prompt.options?.allowCancel !== true) return;
  addChoice(choices, choiceByToken, null, {
    kind: 'cancel',
    label: 'Cancel selection'
  }, prompt, state);
}

// A native top-deck look effect may hold its cards outside every persistent
// player zone. Admit only the exact physical collection captured before the
// pinned Trainers' Mail reducer removed it. All other detached lists retain
// the ordinary fail-closed visibility rule.
function trainersMailTopDeckVisibility(prompt,state,actorSeat,source,provenance){
  const receipt=provenance?.detachedTopDeck,actor=state.players[actorSeat];
  const cards=cardListCards(prompt.cards);
  if(!receipt || source?.sourceKind!=='card-effect' ||
     source.sourcePrinting!=="Trainers' Mail ROS" || source.effectName!=="Trainers' Mail" ||
     prompt.constructor?.name!=='ChooseCardsPrompt' || prompt.message!=='CHOOSE_CARD_TO_HAND' ||
     prompt.playerId!==actor.id || prompt.getPerspectivePlayerId?.()!==actor.id ||
     receipt.ownerId!==actor.id || !Array.isArray(receipt.cards) ||
     cards.length<1 || cards.length>4 || cards.length!==receipt.cards.length ||
     cards.length!==Math.min(4,receipt.deckCountBefore) ||
     actor.deck.cards.length!==receipt.deckCountBefore-cards.length ||
     new Set(cards).size!==cards.length ||
     !cards.every((card,i)=>card===receipt.cards[i] && locateCard(state,actorSeat,card)===null) ||
     prompt.options?.min!==0 || prompt.options?.max!==1 || prompt.options?.allowCancel!==false ||
     !Array.isArray(prompt.options?.blocked))return null;
  // SuperType.TRAINER=2 on the pinned engine; Trainers' Mail itself is excluded.
  const expectedBlocked=cards.flatMap((card,i)=>card.superType!==2||card.name==="Trainers' Mail"?[i]:[]);
  if(expectedBlocked.length===cards.length ||
     JSON.stringify(expectedBlocked)!==JSON.stringify(prompt.options.blocked))return null;
  return {sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true};
}

function heavyBallPrizeVisibility(prompt,state,actorSeat,source,provenance){
  const actor=state.players[actorSeat],receipt=provenance?.heavyBallPrizes;
  const cards=cardListCards(prompt.cards),prizes=actor.prizes.filter(p=>p.cards.length>0);
  if(!receipt||source?.sourceKind!=='card-effect'||source.sourcePrinting!=='Hisuian Heavy Ball ASR'||
    source.effectName!=='Hisuian Heavy Ball'||prompt.constructor?.name!=='ChooseCardsPrompt'||
    prompt.message!=='CHOOSE_CARD_TO_HAND'||prompt.playerId!==actor.id||prompt.getPerspectivePlayerId?.()!==actor.id||
    receipt.ownerId!==actor.id||cards.length<1||cards.length>6||cards.length!==receipt.cards.length||
    prizes.length!==cards.length||new Set(cards).size!==cards.length||
    !prizes.every((p,i)=>p.cards.length===1&&p.cards[0]===cards[i]&&cards[i]===receipt.cards[i]&&
      p.isSecret===false&&p.faceUpPrize!==true)||
    prompt.filter?.superType!==1||prompt.filter?.stage!==2||prompt.options?.min!==0||
    prompt.options?.max!==1||prompt.options?.allowCancel!==false)return null;
  return {sourceZone:'prizes',ownerSeat:'actor',isOwnerVisible:true};
}

function projectChooseCards(prompt, state, actorSeat, choices, choiceByToken, source, provenance) {
  const cards = cardListCards(prompt.cards);
  const visibility = trainersMailTopDeckVisibility(prompt,state,actorSeat,source,provenance)
    ?? heavyBallPrizeVisibility(prompt,state,actorSeat,source,provenance)
    ?? cardCollectionVisibility(state, actorSeat, cards);
  const min = Math.max(0, Number.isSafeInteger(prompt.options?.min) ? prompt.options.min : 0);
  const requestedMax = Number.isSafeInteger(prompt.options?.max) ? prompt.options.max : cards.length;
  const blocked = new Set(prompt.options?.blocked ?? []);
  // Native ChooseCardsPrompt can expose a whole collection with a typed
  // filter (e.g. Wonder Tag's Supporter-only filter). Project each legal
  // component by invoking its actual validator on a detached graph.
  // Relax ONLY the minimum cardinality to one for this membership probe;
  // the original combination remains fully validated at dispatch.
  const probe=cloneNativeValidationGraph({prompt,state});
  if(probe.prompt.options&&min>1)probe.prompt.options.min=1;
  const indices = cards.map((_, index) => index).filter(index =>
    !blocked.has(index)&&validateRawPromptResult(probe.prompt,[index],probe.state).valid);
  const max = Math.min(indices.length, requestedMax);
  for (const index of indices) {
    const name = printing(cards[index]) ?? ('Card ' + (index + 1));
    addSelectableItem(choices, choiceByToken, index, {
      kind: 'card',
      label: name,
      ...(printing(cards[index]) ? { printing: printing(cards[index]) } : {}),
      ...(visibility.isOwnerVisible && printing(cards[index]) ?
        { printingIdentity: printingIdentity(cards[index]) } : {}),
      publicMetadata: {
        selectionIndex: index,
        selectedCount: 1,
        sourceZone: visibility.sourceZone,
        ownerSeat: visibility.ownerSeat,
        isOwnerVisible: visibility.isOwnerVisible
      }
    });
  }
  if (min === 0) addEmptySelectionChoice(choices, choiceByToken, prompt, state);
  addCancelChoice(choices, choiceByToken, prompt, state);
  return {
    sourceZone: visibility.sourceZone,
    ownerSeat: visibility.ownerSeat,
    isOwnerVisible: visibility.isOwnerVisible,
    minimumCount: min,
    maximumCount: max,
    allowCancel: prompt.options?.allowCancel === true,
    isSecret: prompt.options?.isSecret === true,
    selectionType: 'card-combination'
  };
}

function projectChoosePokemon(prompt, state, actorSeat, native, choices, choiceByToken) {
  const perspectiveId = prompt.getPerspectivePlayerId();
  if (state.players[actorSeat].id !== perspectiveId) {
    throw Object.assign(new Error('Prompt board perspective differs from the acting seat'), {
      code: 'PROMPT_PERSPECTIVE_MISMATCH'
    });
  }
  const playerType = enumName(native.PlayerType, prompt.playerType);
  const seats = playerType === 'BOTTOM_PLAYER' ? [actorSeat]
    : playerType === 'TOP_PLAYER' ? [1 - actorSeat] : [actorSeat, 1 - actorSeat];
  const targets = [];
  for (const seat of seats) {
    const relativePlayer = seat === actorSeat
      ? native.PlayerType.BOTTOM_PLAYER : native.PlayerType.TOP_PLAYER;
    for (const slot of prompt.slots) {
      const slotName = enumName(native.SlotType, slot);
      if (slotName === 'ACTIVE') {
        const target = { player: relativePlayer, slot, index: 0 };
        const projected = targetChoice(target, state, actorSeat, native);
        if (projected) targets.push(projected);
      } else if (slotName === 'BENCH') {
        for (let index = 0; index < state.players[seat].bench.length; index += 1) {
          const target = { player: relativePlayer, slot, index };
          const projected = targetChoice(target, state, actorSeat, native);
          if (projected) targets.push(projected);
        }
      }
    }
  }
  const blocked = new Set((prompt.options?.blocked ?? []).map(target =>
    [target.player, target.slot, target.index].join('|')));
  const available = targets.filter(entry =>
    !blocked.has([entry.target.player, entry.target.slot, entry.target.index].join('|')));
  const min = Math.max(0, prompt.options?.min ?? 0);
  const max = Math.min(available.length, prompt.options?.max ?? available.length);
  for (let index = 0; index < available.length; index += 1) {
    const entry = available[index];
    addSelectableItem(choices, choiceByToken, entry.target, {
      kind: 'pokemon',
      label: entry.label,
      ...(entry.printing ? { printing: entry.printing } : {}),
      ...(entry.printing && entry.printingIdentity ?
        { printingIdentity: entry.printingIdentity } : {}),
      publicMetadata: {
        selectionIndex: index,
        selectedCount: 1,
        selectionType: 'pokemon',
        ownerSeat: entry.ownerSeat,
        targetZone: entry.zone,
        ...(entry.zone === 'bench' ? { benchIndex: entry.index } : { slotIndex: 0 }),
        isOwnerVisible: entry.visible
      }
    });
  }
  if (min === 0) addEmptySelectionChoice(choices, choiceByToken, prompt, state);
  addCancelChoice(choices, choiceByToken, prompt, state);
  return {
    minimumCount: min,
    maximumCount: max,
    allowCancel: prompt.options?.allowCancel === true,
    isSecret: prompt.options?.isSecret === true,
    selectionType: 'pokemon',
    targetZone: prompt.slots.map(slot => enumName(native.SlotType, slot).toLowerCase()).join(',')
  };
}

function projectChooseEnergy(prompt, state, actorSeat, choices, choiceByToken) {
  const energy = Array.isArray(prompt.energy) ? prompt.energy : [];
  const cards = energy.map(item => item.card);
  const visibility = cardCollectionVisibility(state, actorSeat, cards);
  for (let index = 0; index < energy.length; index += 1) {
    const item = energy[index];
    const types = Array.isArray(item.provides) ? item.provides.join('/') : '';
    const label = (printing(item.card) ?? ('Energy ' + (index + 1))) +
      (types ? ' (' + types + ')' : '');
    addSelectableItem(choices, choiceByToken, index, {
      kind: 'energy',
      label,
      ...(printing(item.card) ? { printing: printing(item.card) } : {}),
      ...(visibility.isOwnerVisible && printing(item.card) ?
        { printingIdentity: printingIdentity(item.card) } : {}),
      publicMetadata: {
        selectionIndex: index,
        selectedCount: 1,
        sourceZone: visibility.sourceZone,
        ownerSeat: visibility.ownerSeat,
        isOwnerVisible: visibility.isOwnerVisible,
        energyType: types
      }
    });
  }
  addCancelChoice(choices, choiceByToken, prompt, state);
  return {
    count: energy.length,
    energyCount: energy.length,
    energyType: (prompt.cost ?? []).join(','),
    allowCancel: prompt.options?.allowCancel === true,
    selectionType: 'energy-payment'
  };
}

function projectChooseAttack(prompt, state, actorSeat, choices, choiceByToken) {
  const visibility = cardCollectionVisibility(state, actorSeat, prompt.cards ?? []);
  const blocked = new Set((prompt.options?.blocked ?? []).map(item =>
    item.index + '|' + item.attack));
  for (let index = 0; index < (prompt.cards ?? []).length; index += 1) {
    const card = prompt.cards[index];
    for (const attack of card.attacks ?? []) {
      if (blocked.has(index + '|' + attack.name)) continue;
      addChoice(choices, choiceByToken, { index, attack: attack.name }, {
        kind: 'attack',
        label: (printing(card) ?? ('Pokémon ' + (index + 1))) + ' — ' + attack.name,
        ...(printing(card) ? { printing: printing(card) } : {}),
        ...(visibility.isOwnerVisible && printing(card) ?
          { printingIdentity: printingIdentity(card) } : {}),
        publicMetadata: {
          choiceIndex: index,
          sourceAttack: attack.name,
          sourceZone: visibility.sourceZone,
          ownerSeat: visibility.ownerSeat,
          isOwnerVisible: visibility.isOwnerVisible
        }
      }, prompt, state);
    }
  }
  addCancelChoice(choices, choiceByToken, prompt, state);
  return {
    count: choices.length,
    allowCancel: prompt.options?.allowCancel === true,
    selectionType: 'attack'
  };
}

function projectChoosePrize(prompt, state, actorSeat, choices, choiceByToken) {
  const perspectiveId = prompt.getPerspectivePlayerId();
  if (state.players[actorSeat].id !== perspectiveId) {
    throw Object.assign(new Error('Prize prompt perspective differs from acting seat'), {
      code: 'PROMPT_PERSPECTIVE_MISMATCH'
    });
  }
  const targetSeat = prompt.options?.useOpponentPrizes ? 1 - actorSeat : actorSeat;
  const player = state.players[targetSeat];
  const nonEmpty = player.prizes.map((prize, originalIndex) => ({ prize, originalIndex }))
    .filter(item => item.prize.cards.length > 0);
  const blocked = new Set(prompt.options?.blocked ?? []);
  const available = nonEmpty.map((item, filteredIndex) => ({ ...item, filteredIndex }))
    .filter(item => !blocked.has(item.filteredIndex));
  const required = Math.min(prompt.options?.count ?? 1, nonEmpty.length);
  for (const item of available) {
    addSelectableItem(choices, choiceByToken, item.filteredIndex, {
      kind: 'prize',
      label: (targetSeat === actorSeat ? 'Your' : 'Opponent') +
        ' Prize slot ' + (item.originalIndex + 1),
      publicMetadata: {
        selectionIndex: item.filteredIndex,
        selectedCount: 1,
        sourceZone: 'prizes',
        ownerSeat: targetSeat === actorSeat ? 'actor' : 'opponent',
        isOwnerVisible: false,
        requiredCount: required
      }
    });
  }
  if (required === 0) addEmptySelectionChoice(choices, choiceByToken, prompt, state);
  addCancelChoice(choices, choiceByToken, prompt, state);
  return {
    count: nonEmpty.length,
    requiredCount: required,
    allowCancel: prompt.options?.allowCancel === true,
    isSecret: prompt.options?.isSecret === true,
    sourceZone: 'prizes',
    ownerSeat: targetSeat === actorSeat ? 'actor' : 'opponent',
    isOwnerVisible: false,
    selectionType: 'prize-slots'
  };
}

function projectSimplePrompt(prompt, state, choices, choiceByToken) {
  if (prompt.constructor?.name === 'ConfirmPrompt') {
    addChoice(choices, choiceByToken, true, { kind: 'confirm', label: 'Yes' }, prompt, state);
    addChoice(choices, choiceByToken, false, { kind: 'confirm', label: 'No' }, prompt, state);
    return { selectionType: 'confirm' };
  }
  if (prompt.constructor?.name === 'SelectPrompt' ||
      prompt.constructor?.name === 'SelectOptionPrompt') {
    const values = Array.isArray(prompt.values) ? prompt.values : [];
    const disabled = prompt.options?.disabled ?? [];
    values.forEach((value, index) => {
      if (disabled[index] === true) return;
      addChoice(choices, choiceByToken, index, {
        kind: 'option',
        label: String(value),
        publicMetadata: { choiceIndex: index }
      }, prompt, state);
    });
    addCancelChoice(choices, choiceByToken, prompt, state);
    return { count: values.length, allowCancel: prompt.options?.allowCancel === true,
      selectionType: 'option' };
  }
  if (prompt.constructor?.name === 'OrderCardsPrompt') {
    const cards = cardListCards(prompt.cards);
    const visibility = cardCollectionVisibility(state, state.players.findIndex(p =>
      p.id === prompt.playerId), cards);
    for (let index = 0; index < cards.length; index += 1) {
      addSelectableItem(choices, choiceByToken, index, {
        kind: 'card-order-item',
        label: printing(cards[index]) ?? ('Card ' + (index + 1)),
        ...(printing(cards[index]) ? { printing: printing(cards[index]) } : {}),
        ...(visibility.isOwnerVisible && printing(cards[index]) ?
          { printingIdentity: printingIdentity(cards[index]) } : {}),
        publicMetadata: {
          selectionIndex: index,
          selectedCount: 1,
          sourceZone: visibility.sourceZone,
          ownerSeat: visibility.ownerSeat,
          isOwnerVisible: visibility.isOwnerVisible
        }
      });
    }
    if (cards.length === 0) addEmptySelectionChoice(choices, choiceByToken, prompt, state);
    addCancelChoice(choices, choiceByToken, prompt, state);
    return { count: cards.length, allowCancel: prompt.options?.allowCancel === true,
      selectionType: 'card-order' };
  }
  return null;
}

function projectDamagePump({prompt,state,actorSeat,native,source,choices,choiceByToken}){
  const actor=state.players[actorSeat];
  const exact=source?.sourceKind==='card-effect'&&source.sourcePrinting==='Damage Pump LOR'&&
    source.effectName==='Damage Pump'&&prompt.message==='MOVE_DAMAGE'&&
    prompt.playerType===native.PlayerType.BOTTOM_PLAYER&&Array.isArray(prompt.slots)&&
    prompt.slots.length===2&&prompt.slots.includes(native.SlotType.ACTIVE)&&prompt.slots.includes(native.SlotType.BENCH)&&
    prompt.options?.min===1&&prompt.options?.max===2&&prompt.options?.allowCancel===false&&
    prompt.options?.damageMultiple===10&&prompt.options?.blockedFrom?.length===0&&prompt.options?.blockedTo?.length===0;
  if(!exact)throw Object.assign(new Error('Unsupported MoveDamagePrompt source or shape'),{code:'UNSUPPORTED_NATIVE_PROMPT'});
  const board=[{zone:'active',index:0,slot:actor.active},...actor.bench.map((slot,index)=>({zone:'bench',index,slot}))]
    .filter(x=>x.slot?.getPokemonCard?.());
  const target=x=>({player:native.PlayerType.BOTTOM_PLAYER,slot:x.zone==='active'?native.SlotType.ACTIVE:native.SlotType.BENCH,index:x.index});
  const add=(from,dest)=>{
    const amount=dest.length;
    const raw=dest.map(to=>({from:target(from),to:target(to)}));
    addChoice(choices,choiceByToken,raw,{kind:'damage',
      label:'Move '+amount+' counter(s) from '+from.zone+' '+from.index+' to '+dest.map(x=>x.zone+' '+x.index).join(', '),
      publicMetadata:{ownerSeat:'actor',isOwnerVisible:true,sourceZone:from.zone,sourceIndex:from.index,
        targetZone:dest[0].zone,targetIndex:dest[0].index,amount,selectedCount:amount,
        ...(amount===2?{secondTargetZone:dest[1].zone,secondTargetIndex:dest[1].index}:{}),
        choiceIndex:choices.length}
    },prompt,state);
  };
  for(const from of board){
    const count=Math.floor(from.slot.damage/10);
    if(count<1)continue;
    const others=board.filter(x=>x!==from);
    for(const to of others)add(from,[to]);
    if(count>=2)for(let i=0;i<others.length;i++)for(let j=i;j<others.length;j++)add(from,[others[i],others[j]]);
  }
  if(!choices.length)throw Object.assign(new Error('Damage Pump no legal single-source move'),{code:'NO_VALID_DAMAGE_MOVE_CHOICES'});
  return {selectionType:'damage-move',count:choices.length,minimumCount:1,maximumCount:2,
    allowCancel:false,ownerSeat:'actor',isOwnerVisible:true};
}

function projectAttachEnergyPrompt({
  prompt,state,actorSeat,native,store,source,choices,choiceByToken
}={}){
  const actor=state.players[actorSeat];
  // Dance of the Ancients: native chooses a complete assignment of one
  // or two actual Basic Lightning cards from the actor's public discard to
  // distinct occupied Bench slots. This is a single choice of a full native
  // result, not a combination of independently payable transfer tokens.
  if(source?.sourceKind==='card-effect'&&source.sourcePrinting==='Tapu Koko Prism Star TEU'&&
    source.effectName==='Dance of the Ancients'){
    const exact=prompt.message==='ATTACH_ENERGY_TO_ACTIVE'&&prompt.cardList===actor.discard&&
      prompt.playerType===native.PlayerType.BOTTOM_PLAYER&&
      Array.isArray(prompt.slots)&&prompt.slots.length===1&&prompt.slots[0]===native.SlotType.BENCH&&
      prompt.filter?.superType===native.SuperType.ENERGY&&prompt.filter?.energyType===native.EnergyType.BASIC&&
      prompt.filter?.name==='Lightning Energy'&&prompt.options?.min===1&&prompt.options?.max===2&&
      prompt.options?.allowCancel===false&&prompt.options?.differentTargets===true&&
      actor.bench.some(slot=>printing(slot.getPokemonCard?.())==='Tapu Koko Prism Star TEU');
    if(!exact)throw Object.assign(new Error('Dance of the Ancients prompt shape mismatch'),{code:'UNSUPPORTED_ATTACH_ENERGY_PROMPT_SHAPE'});
    const energies=cardListCards(actor.discard).map((card,index)=>({card,index})).filter(({card})=>
      card instanceof native.EnergyCard&&card.energyType===native.EnergyType.BASIC&&card.name==='Lightning Energy'&&
      Array.isArray(card.provides)&&card.provides.includes(native.CardType.LIGHTNING));
    const bench=actor.bench.map((slot,index)=>({pokemon:slot.getPokemonCard?.(),index})).filter(x=>x.pokemon);
    const add=(e,t,e2,t2)=>{
      const transfer=(energy,target)=>({to:{player:native.PlayerType.BOTTOM_PLAYER,slot:native.SlotType.BENCH,index:target.index},index:energy.index});
      addChoice(choices,choiceByToken,e2?[transfer(e,t),transfer(e2,t2)]:[transfer(e,t)],{
        kind:'energy',printing:printing(e.card),label:'Attach Lightning to Bench '+(t.index+1)+(t2?' and '+(t2.index+1):''),
        publicMetadata:{sourceZone:'discard',ownerSeat:'actor',isOwnerVisible:true,energyType:'BASIC',zone:'bench',
          benchIndex:t.index,...(t2?{secondTargetIndex:t2.index}:{}),choiceIndex:choices.length,selectedCount:t2?2:1}
      },prompt,state);
    };
    for(const e of energies)for(const t of bench)add(e,t);
    for(let i=0;i<energies.length;i++)for(let j=i+1;j<energies.length;j++){
      for(let x=0;x<bench.length;x++)for(let y=x+1;y<bench.length;y++){
        add(energies[i],bench[x],energies[j],bench[y]);
        add(energies[j],bench[x],energies[i],bench[y]);
      }
    }
    if(!choices.length)throw Object.assign(new Error('Dance of the Ancients has no native-valid assignment'),{code:'NO_VALID_ATTACH_ENERGY_CHOICES'});
    return {selectionType:'energy-attachment',count:choices.length,minimumCount:1,maximumCount:2,
      allowCancel:false,sourceZone:'discard',ownerSeat:'actor',isOwnerVisible:true,energyType:'BASIC',zone:'bench'};
  }
  // Powerglass attaches a Basic Energy from the owner's discard to its
  // Active holder. Unlike Underworld Door it does not require Psychic type
  // on the holder. Restrict to exact typed source, actual source collection,
  // actor-relative Active target, and native-validated one-energy choices.
  const powerglass=source?.sourceKind==='card-effect'&&
    source.sourcePrinting==='Powerglass SFA'&&
    ['Powerglass','Powerglass SFA'].includes(source.effectName);
  if(powerglass){
    const holder=actor.active?.getPokemonCard?.();
    const hasTool=actor.active?.tools?.some(c=>printing(c)==='Powerglass SFA');
    if(!holder||!hasTool||prompt.cardList!==actor.discard||
      prompt.playerType!==native.PlayerType.BOTTOM_PLAYER||
      !Array.isArray(prompt.slots)||prompt.slots.length!==1||
      prompt.slots[0]!==native.SlotType.ACTIVE||
      prompt.filter?.superType!==native.SuperType.ENERGY||
      prompt.filter?.energyType!==native.EnergyType.BASIC||
      prompt.options?.max!==1||![0,1].includes(prompt.options?.min)){
      throw Object.assign(new Error('Powerglass AttachEnergyPrompt shape mismatch'),{code:'UNSUPPORTED_POWERGLASS_PROMPT_SHAPE'});
    }
    for(const [index,card] of cardListCards(actor.discard).entries()){
      if(!(card instanceof native.EnergyCard)||card.energyType!==native.EnergyType.BASIC)continue;
      addChoice(choices,choiceByToken,[{to:{player:native.PlayerType.BOTTOM_PLAYER,slot:native.SlotType.ACTIVE,index:0},index}],{
        kind:'energy',printing:printing(card)??card.name,
        label:'Attach '+(printing(card)??card.name)+' to Active '+printing(holder),
        publicMetadata:{sourceZone:'discard',ownerSeat:'actor',isOwnerVisible:true,energyType:'BASIC',zone:'active',slotIndex:0,choiceIndex:choices.length,selectedCount:1}
      },prompt,state);
    }
    if(prompt.options?.min===0)addEmptySelectionChoice(choices,choiceByToken,prompt,state);
    if(prompt.options?.allowCancel===true)addCancelChoice(choices,choiceByToken,prompt,state);
    return {selectionType:'energy-attachment',count:choices.length,minimumCount:prompt.options.min,maximumCount:1,allowCancel:prompt.options.allowCancel===true,sourceZone:'discard',ownerSeat:'actor',isOwnerVisible:true,energyType:'BASIC',zone:'active'};
  }
  const supportedSource=source?.sourceKind==='card-effect'&&
    source.effectName==='Underworld Door'&&
    typeof source.sourcePrinting==='string'&&
    source.sourcePrinting.startsWith('Shadow Rider Calyrex VMAX CRE');
  if(!supportedSource){
    throw Object.assign(new Error('AttachEnergyPrompt is not from the pinned Underworld Door source'),{
      code:'UNSUPPORTED_ATTACH_ENERGY_PROMPT_SOURCE'
    });
  }
  assert.ok(store&&typeof store.reduceEffect==='function',
    'AttachEnergyPrompt projection requires the native Store dynamic-type evaluator');
  assert.ok(typeof native.CheckPokemonTypeEffect==='function'&&
    native.EnergyCard&&native.EnergyType&&native.CardType&&native.SuperType&&
    native.PlayerType&&native.SlotType,
    'pinned AttachEnergyPrompt projection bindings are incomplete');
  const exactPrompt=prompt.message==='ATTACH_ENERGY_TO_BENCH'&&
    prompt.cardList===actor.hand&&
    prompt.playerType===native.PlayerType.BOTTOM_PLAYER&&
    Array.isArray(prompt.slots)&&prompt.slots.length===1&&
    prompt.slots[0]===native.SlotType.BENCH&&
    prompt.filter?.superType===native.SuperType.ENERGY&&
    prompt.filter?.energyType===native.EnergyType.BASIC&&
    prompt.filter?.name==='Psychic Energy'&&
    prompt.options?.min===1&&prompt.options?.max===1;
  if(!exactPrompt){
    throw Object.assign(new Error('AttachEnergyPrompt does not match the pinned Underworld Door contract'),{
      code:'UNSUPPORTED_ATTACH_ENERGY_PROMPT_SHAPE'
    });
  }

  const energies=cardListCards(prompt.cardList).map((card,index)=>({card,index})).filter(entry=>{
    const card=entry.card;
    return card instanceof native.EnergyCard&&
      card.energyType===native.EnergyType.BASIC&&
      card.name==='Psychic Energy'&&
      Array.isArray(card.provides)&&card.provides.includes(native.CardType.PSYCHIC);
  });
  const psychicBench=[];
  for(let index=0;index<actor.bench.length;index++){
    const slot=actor.bench[index];
    const pokemon=slot?.getPokemonCard?.();
    if(!pokemon)continue;
    const effect=new native.CheckPokemonTypeEffect(slot);
    store.reduceEffect(state,effect);
    if(Array.isArray(effect.cardTypes)&&effect.cardTypes.includes(native.CardType.PSYCHIC)){
      psychicBench.push({index,pokemon});
    }
  }
  if(energies.length===0||psychicBench.length===0){
    if(prompt.options?.allowCancel===true){
      addCancelChoice(choices,choiceByToken,prompt,state);
      if(choices.length>0){
        return {
          selectionType:'energy-attachment',
          count:choices.length,
          minimumCount:1,
          maximumCount:1,
          allowCancel:true,
          sourceZone:'hand',
          ownerSeat:'actor',
          isOwnerVisible:true,
          energyType:'BASIC',
          zone:'bench'
        };
      }
      throw Object.assign(new Error('Underworld Door cancel choice failed native prompt validation'),{
        code:'NO_VALID_ATTACH_ENERGY_CHOICES'
      });
    }
    throw Object.assign(new Error('Underworld Door AttachEnergyPrompt has no eligible actor-owned Psychic Energy/Bench assignment'),{
      code:'NO_ELIGIBLE_ATTACH_ENERGY_CHOICES'
    });
  }

  for(const target of psychicBench){
    for(const energyEntry of energies){
      const energy=energyEntry.card;
      const rawResult=[{
        to:{player:native.PlayerType.BOTTOM_PLAYER,slot:native.SlotType.BENCH,index:target.index},
        index:energyEntry.index
      }];
      addChoice(choices,choiceByToken,rawResult,{
        kind:'energy',
        printing:printing(energy)??energy.name,
        ...(printing(energy)?{printingIdentity:printingIdentity(energy)}:{}),
        ...(printing(target.pokemon)?{
          targetPrinting:printing(target.pokemon),
          targetPrintingIdentity:printingIdentity(target.pokemon)
        }:{}),
        label:'Attach '+(printing(energy)??energy.name)+' to Bench '+(target.index+1)+
          ': '+(printing(target.pokemon)??target.pokemon.name??'Psychic Pokemon'),
        publicMetadata:{
          sourceZone:'hand',ownerSeat:'actor',isOwnerVisible:true,
          energyType:'BASIC',zone:'bench',benchIndex:target.index,
          choiceIndex:choices.length,selectedCount:1
        }
      },prompt,state);
    }
  }
  if(prompt.options?.allowCancel===true){
    addCancelChoice(choices,choiceByToken,prompt,state);
  }
  if(choices.length===0){
    throw Object.assign(new Error('No Underworld Door assignment passed native prompt validation'),{
      code:'NO_VALID_ATTACH_ENERGY_CHOICES'
    });
  }
  return {
    selectionType:'energy-attachment',
    count:choices.length,
    minimumCount:1,
    maximumCount:1,
    allowCancel:prompt.options?.allowCancel===true,
    sourceZone:'hand',
    ownerSeat:'actor',
    isOwnerVisible:true,
    energyType:'BASIC',
    zone:'bench'
  };
}

function hostOnlyPrompt(prompt, provenance) {
  const name = prompt?.constructor?.name ?? '';
  if (['CoinFlipPrompt', 'ShuffleDeckPrompt', 'ShuffleHandPrompt', 'WaitPrompt',
    'AlertPrompt', 'ShowCardsPrompt', 'ShowMulliganPrompt'].includes(name)) {
    return { hostOnly: true, reason: name };
  }
  // Night Watch's physical random selection is host-owned only for the exact
  // pinned Trevenant & Dusknoir-GX SMP printing and a typed card-effect source.
  // Prompt messages, prompt types, and free-form effect names are not authority.
  const sourceCard = provenance?.sourceCard;
  if (provenance?.sourceKind === 'card-effect' &&
      provenance.effectName === 'Night Watch' &&
      sourceCard?.name === 'Trevenant & Dusknoir-GX' &&
      sourceCard?.set === 'SMP' &&
      printing(sourceCard) === 'Trevenant & Dusknoir-GX SMP') {
    return { hostOnly: true, reason: 'NightWatchPhysicalRandom' };
  }
  return null;
}

function randomPermutation(length, physicalRandom) {
  assert.ok(Number.isSafeInteger(length) && length >= 0);
  assert.equal(typeof physicalRandom, 'function');
  const values = Array.from({ length }, (_, index) => index);
  for (let i = values.length - 1; i > 0; i -= 1) {
    const sample = physicalRandom();
    assert.ok(Number.isFinite(sample) && sample >= 0 && sample < 1,
      'physical RNG must return a finite value in [0,1)');
    const j = Math.floor(sample * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function resolveHostOnlyPrompt({
  prompt, state, store, native, physicalRandom, provenanceHook, enginePin, dispatch=true
} = {}) {
  assert.ok(prompt && state && store && native);
  assert.equal(store.state, state, 'native Store state changed before host prompt resolution');
  assert.equal(state.prompts.includes(prompt), true, 'host-only prompt is stale');
  assert.equal(prompt.result, undefined, 'host-only prompt has already been resolved');
  const provenance = provenanceHook?.getPromptProvenance?.(prompt) ?? null;
  const classification = hostOnlyPrompt(prompt, provenance);
  assert.ok(classification?.hostOnly, 'prompt is not classified as host-only');
  const name = prompt.constructor?.name ?? '';
  const ownerId = prompt.getPerspectivePlayerId?.() ?? prompt.playerId;
  const ownerSeat = state.players.findIndex(player => player.id === ownerId);
  let rawResult;
  let summary;

  if (name === 'ShuffleDeckPrompt' || name === 'ShuffleHandPrompt') {
    assert.ok(ownerSeat === 0 || ownerSeat === 1,
      'physical shuffle prompt has no valid owner seat');
    assert.equal(typeof physicalRandom, 'function',
      'physical shuffle prompt requires the host-only physical RNG');
    const owner = state.players[ownerSeat];
    const length = name === 'ShuffleDeckPrompt'
      ? owner.deck.cards.length : owner.prizes.length;
    rawResult = randomPermutation(length, physicalRandom);
    summary = { kind: name, ownerSeat, itemCount: length };
  } else if (name === 'CoinFlipPrompt') {
    assert.equal(typeof physicalRandom, 'function',
      'coin flip prompt requires the host-only physical RNG');
    const sample = physicalRandom();
    assert.ok(Number.isFinite(sample) && sample >= 0 && sample < 1,
      'physical RNG must return a finite value in [0,1)');
    rawResult = sample < 0.5;
    summary = { kind: name, result: rawResult };
  } else if (name === 'WaitPrompt') {
    rawResult = null;
    summary = { kind: name, ownerSeat: ownerSeat === -1 ? null : ownerSeat };
  } else if (name === 'AlertPrompt' || name === 'ShowCardsPrompt' ||
      name === 'ShowMulliganPrompt') {
    rawResult = true;
    summary = { kind: name, acknowledged: true };
  } else if (classification.reason === 'NightWatchPhysicalRandom') {
    assert.equal(typeof physicalRandom, 'function',
      'Night Watch random selection requires the host-only physical RNG');
    const cards = cardListCards(prompt.cards);
    const min = Math.max(0, Number.isSafeInteger(prompt.options?.min) ? prompt.options.min : 1);
    const max = Math.min(cards.length,
      Number.isSafeInteger(prompt.options?.max) ? prompt.options.max : min);
    const blocked = new Set(prompt.options?.blocked ?? []);
    const indices = cards.map((_, index) => index).filter(index => !blocked.has(index));
    const combinations = enumerateCombinations(indices, min, max);
    const legal = combinations.filter(result =>
      validateRawPromptResult(prompt, result, state).valid);
    assert.ok(legal.length > 0, 'Night Watch prompt has no legal random selection');
    const sample = physicalRandom();
    assert.ok(Number.isFinite(sample) && sample >= 0 && sample < 1,
      'physical RNG must return a finite value in [0,1)');
    rawResult = legal[Math.floor(sample * legal.length)];
    summary = { kind: 'NightWatchPhysicalRandom', selectedCount: rawResult.length };
  } else {
    throw Object.assign(new Error('Unsupported host-only prompt: ' + name), {
      code: 'UNSUPPORTED_HOST_ONLY_PROMPT'
    });
  }

  const validation = validateRawPromptResult(prompt, rawResult, state, { enginePin });
  if (validation.validationHookId) {
    summary = {
      ...summary,
      validationHookId: validation.validationHookId,
      nativeValidatorResult: validation.validatorResult ?? null
    };
  }
  assert.equal(validation.valid, true, 'host-selected prompt result failed native validation');
  const action = new native.ResolvePromptAction(prompt.id, validation.decoded);
  const result = dispatch?store.dispatch(action):undefined;
  return {
    result,action,
    summary: Object.freeze(summary),
    rawResult,
    decoded: validation.decoded
  };
}

function projectPrompt({ prompt, state, actorSeat, native, store, provenanceHook } = {}) {
  assert.ok(prompt && state && native);
  assert.ok(actorSeat === 0 || actorSeat === 1);
  const actor = state.players[actorSeat];
  assert.equal(prompt.result, undefined, 'only unresolved prompts may be projected');
  assert.equal(prompt.playerId, actor.id, 'only the prompted actor may receive a prompt projection');
  assert.equal(prompt.getPerspectivePlayerId?.(), actor.id,
    'prompt perspective must match the physical actor');

  const provenance = provenanceHook?.getPromptProvenance?.(prompt) ?? null;
  const hostOnly = hostOnlyPrompt(prompt, provenance);
  if (hostOnly) return { ...hostOnly, choiceByToken: new Map() };

  const source = makeSource(prompt, state, actorSeat, provenance);
  const choices = [];
  const choiceByToken = new Map();
  let publicMetadata = null;
  const type = prompt.constructor?.name;

  switch (type) {
    case 'ChooseCardsPrompt':
    case 'NightWatchPrompt':
      publicMetadata = projectChooseCards(prompt, state, actorSeat, choices, choiceByToken, source, provenance);
      break;
    case 'ChoosePokemonPrompt':
      publicMetadata = projectChoosePokemon(prompt, state, actorSeat, native, choices, choiceByToken);
      break;
    case 'ChooseEnergyPrompt':
      publicMetadata = projectChooseEnergy(prompt, state, actorSeat, choices, choiceByToken);
      break;
    case 'ChooseAttackPrompt':
      publicMetadata = projectChooseAttack(prompt, state, actorSeat, choices, choiceByToken);
      break;
    case 'ChoosePrizePrompt':
      publicMetadata = projectChoosePrize(prompt, state, actorSeat, choices, choiceByToken);
      break;
    case 'MoveDamagePrompt':
      publicMetadata=projectDamagePump({prompt,state,actorSeat,native,source,choices,choiceByToken});
      break;
    case 'AttachEnergyPrompt':
      publicMetadata=projectAttachEnergyPrompt({
        prompt,state,actorSeat,native,store,source,choices,choiceByToken
      });
      break;
    default:
      publicMetadata = projectSimplePrompt(prompt, state, choices, choiceByToken);
      if (publicMetadata === null) {
        throw Object.assign(new Error('Unsupported native prompt type: ' + type), {
          code: 'UNSUPPORTED_NATIVE_PROMPT'
        });
      }
  }

  assert.ok(choices.length > 0, 'native prompt produced no legal choices');
  const promptProjection = {
    schema: protocol.PROMPT_SCHEMA,
    actingSeat: actorSeat,
    promptType: type,
    description: typeof prompt.message === 'string'
      ? prompt.message : String(prompt.type ?? type),
    source,
    choices: Object.freeze(choices)
  };
  if (publicMetadata && Object.keys(publicMetadata).length) {
    promptProjection.publicMetadata = Object.freeze(publicMetadata);
  }
  const frozen = Object.freeze(promptProjection);
  protocol.validatePrompt(frozen, actorSeat);
  return {
    hostOnly: false,
    promptProjection: frozen,
    choiceByToken,
    diagnostics: Object.freeze({
      promptType: type,
      sourceKind: source.sourceKind,
      sourcePrinting: source.sourcePrinting,
      choiceCount: choices.length,
      selectionType: publicMetadata?.selectionType ?? null
    })
  };
}


function createIsolatedValidationPromptStore({ store, state, prompt, native } = {}) {
  assert.ok(typeof native?.Store === 'function',
    'pinned Twinleaf Store is required for cloned prompt validation');
  assert.ok(Array.isArray(store?.promptItems),
    'live Twinleaf Store prompt continuation queue is unavailable');

  const liveGroups = store.promptItems.map(item => {
    assert.ok(Array.isArray(item?.ids) && item.ids.length > 0,
      'live Twinleaf Store contains an invalid prompt continuation group');
    const ids = item.ids.slice();
    assert.ok(ids.every(Number.isSafeInteger),
      'live Twinleaf Store prompt continuation IDs must be integers');
    assert.equal(new Set(ids).size, ids.length,
      'live Twinleaf Store prompt continuation group contains duplicate IDs');
    return ids;
  });
  const allGroupIds = liveGroups.flat();
  assert.equal(new Set(allGroupIds).size, allGroupIds.length,
    'live Twinleaf Store prompt continuation groups overlap');

  const targetGroupIndex = liveGroups.findIndex(ids => ids.includes(prompt.id));
  assert.notEqual(targetGroupIndex, -1,
    'live Twinleaf Store has no continuation registered for the pending owner prompt');
  const targetPromptIndex = liveGroups[targetGroupIndex].indexOf(prompt.id);

  const detachedState = cloneNativeValidationGraph(state);
  assert.notEqual(detachedState, state,
    'prompt validation seed state must be detached from the live Store');
  assert.notEqual(detachedState.prompts, state.prompts,
    'prompt validation queue must be detached from the live Store');

  const clonedGroups = liveGroups.map(ids => ids.map(id =>
    detachedState.prompts.find(item => item.id === id)));
  assert.ok(clonedGroups.every(group => group.every(item => item)),
    'cloned native state is missing a prompt from a registered continuation group');
  const clonedPrompt = clonedGroups[targetGroupIndex][targetPromptIndex];
  assert.ok(clonedPrompt && clonedPrompt.result === undefined,
    'cloned native Store is missing the unresolved owner prompt');

  const groupedIds = new Set(allGroupIds);
  const promptsBeforeRegistration = detachedState.prompts.length;
  detachedState.prompts = detachedState.prompts.filter(item => !groupedIds.has(item.id));
  assert.equal(promptsBeforeRegistration - detachedState.prompts.length, allGroupIds.length,
    'cloned native state did not contain each registered prompt exactly once');

  const validationStore = new native.Store({ onStateChange() {} });
  validationStore.state = detachedState;
  for (const group of clonedGroups) {
    // The original continuation closes over live game state and must never run
    // during isolated validation. Preserve the native prompt grouping with a
    // no-op continuation instead.
    validationStore.prompt(detachedState, group, () => {});
  }
  assert.equal(validationStore.state, detachedState,
    'prompt-aware validation Store did not retain the detached state');
  assert.ok(Array.isArray(validationStore.promptItems),
    'prompt-aware validation Store did not register native continuations');

  const registeredTargetGroup = validationStore.promptItems.find(item =>
    Array.isArray(item?.ids) && item.ids.includes(clonedPrompt.id));
  assert.ok(registeredTargetGroup,
    'prompt-aware validation Store did not register the target prompt continuation');
  assert.deepEqual(registeredTargetGroup.ids, clonedGroups[targetGroupIndex].map(item => item.id),
    'prompt-aware validation Store changed native prompt-group membership');

  return { store: validationStore, state: detachedState, prompt: clonedPrompt };
}

function dispatchPromptChoice({
  store, prompt, state, actorSeat, projection, decision, token, native, dispatch=true,
  withValidationRandom=null
} = {}) {
  assert.ok(store && typeof store.dispatch === 'function');
  assert.ok(projection?.choiceByToken instanceof Map);
  assert.equal(store.state, state, 'native Store state changed while the prompt decision was pending');
  assert.equal(state.prompts.includes(prompt), true, 'native prompt is stale');
  assert.equal(prompt.result, undefined, 'native prompt has already been resolved');
  assert.equal(prompt.playerId, state.players[actorSeat].id);

  const selected = protocol.validateDecision(
    decision ?? { kind: 'select-choice', token },
    projection.promptProjection,
    new Set()
  );
  assert.ok(selected && typeof selected === 'object', 'worker prompt decision must be typed');
  let rawResult;
  if (selected.kind === 'select-choice') {
    assert.equal(typeof selected.token, 'string');
    assert.ok(projection.choiceByToken.has(selected.token),
      'worker selected an unknown or stale native prompt choice token');
    rawResult = projection.choiceByToken.get(selected.token);
  } else if (selected.kind === 'select-choices') {
    assert.ok(Array.isArray(selected.tokens) && selected.tokens.length > 0,
      'multi-select decision requires a nonempty token array');
    const unique = new Set(selected.tokens);
    assert.equal(unique.size, selected.tokens.length, 'multi-select decision contains duplicate tokens');
    const selectionType = projection.promptProjection?.publicMetadata?.selectionType;
    assert.ok(['card-combination', 'pokemon', 'energy-payment', 'prize-slots', 'card-order'].includes(selectionType),
      'multi-select decision is unsupported for this prompt type');
    rawResult = selected.tokens.map(selectedToken => {
      assert.equal(typeof selectedToken, 'string');
      assert.ok(projection.choiceByToken.has(selectedToken),
        'worker selected an unknown or stale native prompt choice token');
      const value = projection.choiceByToken.get(selectedToken);
      assert.notEqual(value, null, 'multi-select cannot include cancellation');
      assert.ok(!Array.isArray(value), 'multi-select item token must map to one native item');
      return value;
    });
  } else {
    throw Object.assign(new Error('Unsupported typed worker prompt decision'), {
      code: 'UNSUPPORTED_WORKER_PROMPT_DECISION'
    });
  }

  let validationReceipt = null;
  if (typeof withValidationRandom === 'function' &&
      typeof native?.ResolvePromptAction === 'function') {
    assert.ok(typeof native?.Store === 'function',
      'pinned Twinleaf Store is required for cloned prompt validation');
    const originalStateBefore = cloneNativeValidationGraph(state);
    const originalPromptContinuationGroups = store.promptItems?.map(item =>
      Array.isArray(item?.ids) ? item.ids.slice() : null);
    validationReceipt = withValidationRandom(() => {
      const validation = createIsolatedValidationPromptStore({ store, state, prompt, native });
      const clonedState = validation.state;
      const clonedPrompt = validation.prompt;
      assert.equal(clonedPrompt.playerId, clonedState.players[actorSeat].id,
        'cloned owner prompt belongs to a different physical seat');
      const clonedValidation = validateRawPromptResult(clonedPrompt, rawResult, clonedState);
      assert.equal(clonedValidation.valid, true,
        'worker-selected prompt choice failed cloned native decode/validation');
      const clonedAction = new native.ResolvePromptAction(
        clonedPrompt.id, clonedValidation.decoded
      );
      validation.store.dispatch(clonedAction);
      const settledPrompt = validation.store.state.prompts?.find(item =>
        item.id === clonedPrompt.id);
      const clonedPromptResolved = Boolean(settledPrompt && settledPrompt.result !== undefined);
      assert.equal(clonedPromptResolved, true,
        'cloned native Store did not resolve the same pending owner prompt');
      return {
        schema: 'agent6-cloned-store-prompt-validation-v1',
        actorSeat,
        promptId: prompt.id,
        selectedTokens: selected.kind === 'select-choice' ? [selected.token] : selected.tokens.slice(),
        selectedCount: selected.kind === 'select-choice' ? 1 : selected.tokens.length,
        nativeValidationStoreMode: 'cloned-store',
        promptDecodeValidated: true,
        clonedPromptResolved
      };
    });
    assert.deepStrictEqual(state, originalStateBefore,
      'cloned prompt validation mutated the full live Store state graph');
    assert.deepStrictEqual(store.promptItems?.map(item =>
      Array.isArray(item?.ids) ? item.ids : null), originalPromptContinuationGroups,
    'cloned prompt validation mutated the live Store prompt continuation queue');
    validationReceipt.fullOriginalStoreStateUnchanged = true;
  }
  const validation = validateRawPromptResult(prompt, rawResult, state);
  assert.equal(validation.valid, true, 'worker-selected prompt choice failed native decode/validation');
  const action = new native.ResolvePromptAction(prompt.id, validation.decoded);
  const result = dispatch?store.dispatch(action):undefined;
  return { result, action, rawResult, decoded: validation.decoded, validationReceipt };
}

module.exports = {
  MAX_PROMPT_CHOICES,
  locateCard,
  cardCollectionVisibility,
  combinationCount,
  enumerateCombinations,
  enumeratePermutations,
  validateRawPromptResult,
  makeSource,
  hostOnlyPrompt,
  randomPermutation,
  isNumericPermutation,
  PINNED_SHUFFLE_DECK_VALIDATION_HOOK,
  resolveHostOnlyPrompt,
  projectPrompt,
  dispatchPromptChoice
};
