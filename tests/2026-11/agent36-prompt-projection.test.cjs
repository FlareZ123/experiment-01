'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const protocol = require('../../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');
const { POLICY_VERSION, createPolicy } =
  require('../../simulation/evaluation/2026-11/agent6-rank1-shadow-rider-opponent-policy.cjs');
const {
  projectPrompt,
  dispatchPromptChoice,
  resolveHostOnlyPrompt,
  enumerateCombinations,
  enumeratePermutations
} = require('../../simulation/evaluation/2026-11/agent36-prompt-projection.cjs');

const PlayerType = { BOTTOM_PLAYER: 1, TOP_PLAYER: 2, ANY: 3 };
const SlotType = { ACTIVE: 1, BENCH: 2, HAND: 3, DECK: 4, DISCARD: 5, BOARD: 6 };

function pokemon(fullName) {
  return {
    fullName, name: fullName, hp: 60, stage: 'BASIC',
    subtypes: [], cardType: ['PSYCHIC'], retreat: [],
    weakness: [], resistance: [], attacks: [{ name: 'Copycat', cost: [], damage: '20' }],
    powers: []
  };
}

function slot(card = null, energies = []) {
  return {
    cards: card ? [card] : [],
    energies: { cards: energies },
    tools: [],
    getPokemonCard() { return card; }
  };
}

function player(id, activeCard, deckCards = []) {
  return {
    id,
    hand: { isPublic: false, cards: [] },
    deck: { cards: deckCards },
    discard: { cards: [] },
    lostzone: { cards: [] },
    stadium: { cards: [] },
    supporter: { cards: [] },
    active: slot(activeCard),
    bench: Array.from({ length: 5 }, () => slot()),
    prizes: Array.from({ length: 6 }, (_, index) => ({
      cards: [{ fullName: 'HIDDEN_PRIZE_' + id + '_' + index }],
      faceUpPrize: false
    }))
  };
}

function makeState({ phase = 2, prompt = null, opponentActive = null, opponentBench = null } = {}) {
  const ownActive = pokemon('Actor Active');
  const ownEnergy = [
    { fullName: 'Psychic Energy A', provides: ['PSYCHIC'] },
    { fullName: 'Psychic Energy B', provides: ['PSYCHIC'] },
    { fullName: 'Double Energy', provides: ['PSYCHIC', 'COLORLESS'] }
  ];
  const actor = player('p0', ownActive, [
    { fullName: 'Deck Search A' },
    { fullName: 'Deck Search B' },
    { fullName: 'Deck Search C' }
  ]);
  actor.active = slot(ownActive, ownEnergy);
  actor.discard.cards.push({ fullName: 'Quick Ball' });
  const opponent = player('p1', opponentActive ?? pokemon('Opponent Active'), []);
  if (opponentBench) opponent.bench[0] = slot(opponentBench);
  return {
    players: [actor, opponent],
    activePlayer: 0,
    phase,
    turn: 4,
    prompts: prompt ? [prompt] : []
  };
}

function provenance(sourceCard, effectName = 'Quick Ball') {
  return { getPromptProvenance: () => ({ sourceKind:'card-effect',sourceCard,effectName }) };
}

function nightWatchSource(state,prompt) {
  const card={
    fullName:'Trevenant & Dusknoir-GX SMP',
    name:'Trevenant & Dusknoir-GX',
    set:'SMP',
    setNumber:'SM217'
  };
  state.players[0].discard.cards.push(card);
  prompt.sourceCard=card;
  return card;
}

function basePrompt(Class, state, overrides = {}) {
  const prompt = new Class();
  Object.assign(prompt, {
    id: 7,
    playerId: 'p0',
    result: undefined,
    message: 'Choose an option',
    sourceCard: state.players[0].discard.cards[0],
    getPerspectivePlayerId() { return this.playerId; },
    options: {}
  }, overrides);
  if (typeof prompt.decode !== 'function') prompt.decode = value => value;
  if (typeof prompt.validate !== 'function') prompt.validate = () => true;
  state.prompts = [prompt];
  return prompt;
}

class ChooseCardsPrompt {
  decode(result) {
    if (result === null) return null;
    return result.map(index => this.cards.cards[index]);
  }
  validate(decoded) {
    if (decoded === null) return this.options.allowCancel === true;
    return decoded.length >= this.options.min &&
      decoded.length <= this.options.max &&
      decoded.every(card => this.cards.cards.includes(card));
  }
}

class ChooseStartingPokemonPrompt extends ChooseCardsPrompt {}

class ChoosePokemonPrompt {
  decode(result) { return result; }
  validate(result) {
    if (result === null) return this.options.allowCancel === true;
    const minimum = Number.isSafeInteger(this.options.min) ? this.options.min : 1;
    const maximum = Number.isSafeInteger(this.options.max) ? this.options.max : 1;
    return Array.isArray(result) && result.length >= minimum && result.length <= maximum;
  }
}

class ChoosePrizePrompt {
  decode(result, state) {
    if (result === null) return null;
    const target = state.players[this.options.useOpponentPrizes ? 1 : 0];
    return result.map(index => target.prizes.filter(prize => prize.cards.length > 0)[index]);
  }
  validate(result) { return result === null ? this.options.allowCancel === true : result.length === this.options.count; }
}

class ChooseEnergyPrompt {
  decode(result) {
    if (result === null) return null;
    return result.map(index => this.energy[index]);
  }
  validate(result) { return result === null ? this.options.allowCancel === true : result.length > 0; }
}

class ChooseAttackPrompt {
  decode(result) {
    if (result === null) return null;
    return this.cards[result.index].attacks.find(attack => attack.name === result.attack);
  }
  validate(result) { return result === null ? this.options.allowCancel === true : Boolean(result); }
}

class ConfirmPrompt {}
class ShowMulliganPrompt {}
class SelectPrompt {}
class SelectOptionPrompt {}
class OrderCardsPrompt {
  validate(result) {
    return result === null ? this.options.allowCancel === true :
      result.length === this.cards.cards.length &&
      new Set(result).size === result.length;
  }
}

class NightWatchPrompt extends ChooseCardsPrompt {}
class AttachEnergyPrompt {
  decode(result){
    if(result===null)return null;
    return result.map(({to,index})=>({to,card:this.cardList.cards[index]}));
  }
  validate(transfers){
    if(transfers===null)return this.options?.allowCancel===true;
    if(!Array.isArray(transfers)||transfers.length!==1)return false;
    const {to,card}=transfers[0]??{};
    if(!this.cardList.cards.includes(card)||
        !(card instanceof this.nativeEnergyCard)||
        card.energyType!==this.nativeEnergyType.BASIC||
        card.name!=='Psychic Energy'||
        !Array.isArray(card.provides)||
        !card.provides.includes(this.nativeCardType.PSYCHIC)||
        to?.player!==PlayerType.BOTTOM_PLAYER||
        to.slot!==SlotType.BENCH||
        !Number.isInteger(to.index))return false;
    const target=this.nativeState.players[this.nativeActorSeat].bench[to.index];
    if(!target?.getPokemonCard?.())return false;
    const effect=new this.nativeCheckPokemonTypeEffect(target);
    this.nativeStore.reduceEffect(this.nativeState,effect);
    return Array.isArray(effect.cardTypes)&&effect.cardTypes.includes(this.nativeCardType.PSYCHIC);
  }
}
class InvitePlayerPrompt {}

const native = {
  PlayerType,
  SlotType,
  ResolvePromptAction: class ResolvePromptAction {
    constructor(promptId, result) { this.id = promptId; this.promptId = promptId; this.result = result; }
  }
};

test('bounded combination and permutation enumeration refuses combinatorial explosion', () => {
  assert.deepEqual(enumerateCombinations([0, 1, 2], 2, 2), [[0, 1], [0, 2], [1, 2]]);
  assert.equal(enumeratePermutations([0, 1, 2]).length, 6);
  assert.throws(() => enumerateCombinations(Array.from({ length: 20 }, (_, i) => i), 1, 10),
    error => error.code === 'PROMPT_FRONTIER_TOO_LARGE');
  assert.throws(() => enumeratePermutations([0, 1, 2, 3, 4, 5, 6]),
    error => error.code === 'PROMPT_FRONTIER_TOO_LARGE');
});

test('owner deck-search prompt exposes only actor-owned card choices and maps opaque tokens to native results', () => {
  const state = makeState();
  const prompt = basePrompt(ChooseCardsPrompt, state, {
    cards: state.players[0].deck,
    options: { min: 1, max: 1, blocked: [2], allowCancel: true, isSecret: true }
  });
  const projection = projectPrompt({
    prompt, state, actorSeat: 0, native,
    provenanceHook: provenance(prompt.sourceCard, 'Quick Ball')
  });
  assert.equal(projection.promptProjection.schema, protocol.PROMPT_SCHEMA);
  assert.equal(projection.promptProjection.actingSeat, 0);
  assert.equal(protocol.validatePrompt(projection.promptProjection, 0), projection.promptProjection);
  assert.equal(projection.promptProjection.source.sourceKind, 'card-effect');
  assert.equal(projection.promptProjection.source.sourcePrinting, 'Quick Ball');
  assert.equal(projection.promptProjection.choices.length, 3);
  assert.deepEqual(projection.promptProjection.choices.slice(0, 2).map(x => x.printing),
    ['Deck Search A', 'Deck Search B']);
  assert.equal(JSON.stringify(projection.promptProjection).includes('HIDDEN_PRIZE_'), false);
  assert.equal(projection.choiceByToken.get('prompt-0'), 0);
  assert.equal(projection.promptProjection.choices[0].kind, 'card');
  assert.equal(projection.promptProjection.publicMetadata.selectionType, 'card-combination');

  let dispatched = null;
  const store = {
    state,
    dispatch(action) { dispatched = action; return { ok: true }; }
  };
  const result = dispatchPromptChoice({
    store, prompt, state, actorSeat: 0, projection,
    decision: { kind: 'select-choices', tokens: ['prompt-0'] }, native
  });
  assert.deepEqual(result.rawResult, [0]);
  assert.equal(result.decoded[0].fullName, 'Deck Search A');
  assert.equal(dispatched.promptId, 7);
  assert.deepEqual(dispatched.result, result.decoded);
  assert.strictEqual(dispatched.result[0], state.players[0].deck.cards[0]);
  assert.equal(result.action.promptId,7);

  let deferredDispatches=0;
  const deferredStore={state,dispatch(){deferredDispatches++;return {ok:true};}};
  const prepared=dispatchPromptChoice({
    store:deferredStore,prompt,state,actorSeat:0,projection,
    decision:{kind:'select-choices',tokens:['prompt-0']},native,dispatch:false
  });
  assert.equal(prepared.action.promptId,7);
  assert.equal(prepared.result,undefined);
  assert.equal(deferredDispatches,0);
});

test('ChoosePokemonPrompt keeps concealed opponent setup Pokémon identities out of choices', () => {
  const hiddenActive = pokemon('HIDDEN_OPPONENT_ACTIVE_SENTINEL');
  const hiddenBench = pokemon('HIDDEN_OPPONENT_BENCH_SENTINEL');
  const state = makeState({
    phase: 0,
    opponentActive: hiddenActive,
    opponentBench: hiddenBench
  });
  const prompt = basePrompt(ChoosePokemonPrompt, state, {
    playerType: PlayerType.ANY,
    slots: [SlotType.ACTIVE, SlotType.BENCH],
    options: { min: 1, max: 1, allowCancel: false, blocked: [] },
    decode(result) { return result; },
    validate(result) { return Array.isArray(result) && result.length === 1; }
  });
  const projection = projectPrompt({
    prompt, state, actorSeat: 0, native,
    provenanceHook: provenance(prompt.sourceCard, 'Choose a Pokémon')
  });
  const serialized = JSON.stringify(projection.promptProjection);
  assert.equal(serialized.includes('HIDDEN_OPPONENT_ACTIVE_SENTINEL'), false);
  assert.equal(serialized.includes('HIDDEN_OPPONENT_BENCH_SENTINEL'), false);
  assert.ok(projection.promptProjection.choices.some(choice => choice.label === 'Opponent active'));
  assert.ok(projection.promptProjection.choices.some(choice => choice.label === 'Opponent bench 1'));
});

test('ChoosePokemonPrompt preserves actor-relative active and bench indexes in protocol metadata for both seats', () => {
  for (const actorSeat of [0, 1]) {
    const state = makeState({ phase: 2 });
    state.activePlayer = actorSeat;
    state.players[actorSeat].bench[2] = slot(pokemon('Actor Bench 3'));
    state.players[1 - actorSeat].bench[3] = slot(pokemon('Opponent Bench 4'));
    const sourceCard = { fullName: 'Quick Ball' };
    state.players[actorSeat].discard.cards.push(sourceCard);
    const prompt = basePrompt(ChoosePokemonPrompt, state, {
      playerId: state.players[actorSeat].id,
      sourceCard,
      playerType: PlayerType.ANY,
      slots: [SlotType.ACTIVE, SlotType.BENCH],
      options: { min: 1, max: 1, allowCancel: false, blocked: [] },
      decode(result) { return result; },
      validate(result) { return Array.isArray(result) && result.length === 1; }
    });
    const projection = projectPrompt({
      prompt, state, actorSeat, native,
      provenanceHook: provenance(sourceCard, 'Choose a Pokémon')
    });
    const choices = projection.promptProjection.choices.filter(choice => choice.kind === 'pokemon');
    assert.equal(choices.length, 4);

    const find = (ownerSeat, targetZone) => choices.find(choice =>
      choice.publicMetadata?.ownerSeat === ownerSeat &&
      choice.publicMetadata?.targetZone === targetZone);
    const actorActive = find('actor', 'active');
    const actorBench = choices.find(choice =>
      choice.publicMetadata?.ownerSeat === 'actor' &&
      choice.publicMetadata?.targetZone === 'bench' &&
      choice.publicMetadata?.benchIndex === 2);
    const opponentActive = find('opponent', 'active');
    const opponentBench = choices.find(choice =>
      choice.publicMetadata?.ownerSeat === 'opponent' &&
      choice.publicMetadata?.targetZone === 'bench' &&
      choice.publicMetadata?.benchIndex === 3);

    assert.equal(actorActive.publicMetadata.slotIndex, 0);
    assert.equal(actorActive.publicMetadata.benchIndex, undefined);
    assert.equal(actorBench.publicMetadata.benchIndex, 2);
    assert.equal(actorBench.publicMetadata.slotIndex, undefined);
    assert.equal(opponentActive.publicMetadata.slotIndex, 0);
    assert.equal(opponentActive.publicMetadata.benchIndex, undefined);
    assert.equal(opponentBench.publicMetadata.benchIndex, 3);
    assert.equal(opponentBench.publicMetadata.slotIndex, undefined);

    for (const choice of choices) {
      assert.equal(protocol.validatePromptMetadata(choice.publicMetadata, true),
        choice.publicMetadata);
    }
    assert.throws(() => protocol.validatePromptMetadata({
      ...actorBench.publicMetadata, benchIndex: -1
    }, true));
    assert.throws(() => protocol.validatePromptMetadata({
      ...actorActive.publicMetadata, slotIndex: '0'
    }, true));
  }
});

test('Field Blower ANY-side ChoosePokemonPrompt preserves blocked targets and min-zero empty selection for both seats', () => {
  for (const actorSeat of [0, 1]) {
    const state = makeState({ phase: 2 });
    if (actorSeat === 1) state.players.reverse();
    state.activePlayer = actorSeat;
    const actor = state.players[actorSeat];
    const opponent = state.players[1 - actorSeat];
    actor.bench[2] = slot(pokemon('Actor Tool Target'));
    opponent.bench[3] = slot(pokemon('Opponent Tool Target'));
    const sourceCard = { fullName: 'Field Blower GRI 125' };
    actor.discard.cards.push(sourceCard);
    const prompt = basePrompt(ChoosePokemonPrompt, state, {
      playerId: actor.id,
      sourceCard,
      message: 'CHOOSE_POKEMON_TO_DISCARD_CARDS',
      playerType: PlayerType.ANY,
      slots: [SlotType.ACTIVE, SlotType.BENCH],
      options: {
        min: 0, max: 1, allowCancel: false,
        blocked: [
          { player: PlayerType.BOTTOM_PLAYER, slot: SlotType.ACTIVE, index: 0 },
          { player: PlayerType.BOTTOM_PLAYER, slot: SlotType.BENCH, index: 2 },
          { player: PlayerType.TOP_PLAYER, slot: SlotType.ACTIVE, index: 0 }
        ]
      }
    });
    const projection = projectPrompt({
      prompt, state, actorSeat, native,
      provenanceHook: provenance(sourceCard, 'Field Blower')
    });
    const choices = projection.promptProjection.choices;
    assert.equal(choices.length, 2);
    const target = choices.find(choice => choice.kind === 'pokemon');
    const empty = choices.find(choice => choice.kind === 'empty-selection');
    assert.equal(target.publicMetadata.ownerSeat, 'opponent');
    assert.equal(target.publicMetadata.targetZone, 'bench');
    assert.equal(target.publicMetadata.benchIndex, 3);
    assert.ok(empty);
    assert.equal(protocol.validatePrompt(projection.promptProjection, actorSeat),
      projection.promptProjection);

    const resolved = dispatchPromptChoice({
      store: { state, dispatch() { throw new Error('projection test must not dispatch'); } },
      prompt, state, actorSeat, projection,
      decision: { kind: 'select-choice', token: empty.token },
      native, dispatch: false
    });
    assert.deepEqual(resolved.rawResult, []);
    assert.deepEqual(resolved.decoded, []);
  }
});

test('host dispatch enforces multi-select cardinality before native prompt resolution', () => {
  const state=makeState();
  state.players[0].bench[0]=slot(pokemon('Actor Bench A'));
  state.players[0].bench[1]=slot(pokemon('Actor Bench B'));
  const prompt=basePrompt(ChoosePokemonPrompt,state,{
    playerType:PlayerType.BOTTOM_PLAYER,
    slots:[SlotType.ACTIVE,SlotType.BENCH],
    options:{min:2,max:3,allowCancel:false,blocked:[]}
  });
  const projection=projectPrompt({
    prompt,state,actorSeat:0,native,
    provenanceHook:provenance(prompt.sourceCard,'Choose Pokémon')
  });
  const tokens=projection.promptProjection.choices.map(choice=>choice.token);
  assert.equal(tokens.length,3);
  let dispatches=0;
  const store={state,dispatch(){dispatches++;return {ok:true};}};

  assert.throws(()=>dispatchPromptChoice({
    store,prompt,state,actorSeat:0,projection,
    decision:{kind:'select-choices',tokens:[tokens[0]]},native
  }),error=>error.code==='BAD_MULTI_SELECT_COUNT');
  assert.equal(dispatches,0,'an undersized selection must never reach native dispatch');

  const accepted=dispatchPromptChoice({
    store,prompt,state,actorSeat:0,projection,
    decision:{kind:'select-choices',tokens:[tokens[0],tokens[1]]},native
  });
  assert.equal(accepted.rawResult.length,2);
  assert.equal(dispatches,1);
});


test('ChoosePrizePrompt exposes slots but never face-down Prize identities', () => {
  const state = makeState();
  const prompt = basePrompt(ChoosePrizePrompt, state, {
    options: { useOpponentPrizes: true, count: 1, blocked: [], allowCancel: false },
    decode: ChoosePrizePrompt.prototype.decode,
    validate: ChoosePrizePrompt.prototype.validate
  });
  const projection = projectPrompt({
    prompt, state, actorSeat: 0, native,
    provenanceHook: provenance(prompt.sourceCard, 'Prize selection')
  });
  const serialized = JSON.stringify(projection.promptProjection);
  assert.equal(serialized.includes('HIDDEN_PRIZE_p1_'), false);
  assert.ok(projection.promptProjection.choices[0].label.startsWith('Opponent Prize slot'));
  assert.equal(projection.promptProjection.publicMetadata.isOwnerVisible, false);
});

test('energy and attack prompts are projected only from visible card objects', () => {
  const state = makeState();
  const energyPrompt = basePrompt(ChooseEnergyPrompt, state, {
    energy: state.players[0].active.energies.cards.map(card => ({ card, provides: card.provides })),
    cost: ['PSYCHIC', 'COLORLESS'],
    options: { allowCancel: false },
    decode: ChooseEnergyPrompt.prototype.decode,
    validate: ChooseEnergyPrompt.prototype.validate
  });
  const energyProjection = projectPrompt({
    prompt: energyPrompt, state, actorSeat: 0, native,
    provenanceHook: provenance(energyPrompt.sourceCard, 'Energy payment')
  });
  assert.ok(energyProjection.promptProjection.choices.length > 0);
  assert.ok(JSON.stringify(energyProjection.promptProjection).includes('Psychic Energy A'));
  assert.equal(energyProjection.promptProjection.choices.length, 3);
  assert.equal(energyProjection.promptProjection.publicMetadata.selectionType, 'energy-payment');
  const energyStore = { state, dispatch(action) { return action; } };
  const paid = dispatchPromptChoice({
    store: energyStore, prompt: energyPrompt, state, actorSeat: 0,
    projection: energyProjection,
    decision: { kind: 'select-choices', tokens: ['prompt-2', 'prompt-0'] },
    native
  });
  assert.deepEqual(paid.rawResult, [2, 0]);
  assert.equal(paid.decoded.length, 2);

  const opponentPokemon = state.players[1].active.getPokemonCard();
  const attackPrompt = basePrompt(ChooseAttackPrompt, state, {
    cards: [opponentPokemon],
    options: { blocked: [], allowCancel: false },
    decode: ChooseAttackPrompt.prototype.decode,
    validate: ChooseAttackPrompt.prototype.validate
  });
  const attackProjection = projectPrompt({
    prompt: attackPrompt, state, actorSeat: 0, native,
    provenanceHook: provenance(attackPrompt.sourceCard, 'Copycat attack')
  });
  assert.ok(attackProjection.promptProjection.choices.some(choice => choice.label.includes('Opponent Active')));
});

test('multi-select prompt projection emits per-item tokens and preserves card order', () => {
  const state = makeState();
  const cards = state.players[0].deck;
  const prompt = basePrompt(OrderCardsPrompt, state, {
    cards,
    options: { allowCancel: false },
    decode(result) { return result; },
    validate(result) {
      return Array.isArray(result) && result.length === cards.cards.length &&
        new Set(result).size === result.length;
    }
  });
  const projection = projectPrompt({
    prompt, state, actorSeat: 0, native,
    provenanceHook: provenance(prompt.sourceCard, 'Order cards')
  });
  assert.equal(projection.promptProjection.publicMetadata.selectionType, 'card-order');
  assert.equal(projection.promptProjection.choices.length, cards.cards.length);
  assert.ok(projection.promptProjection.choices.every(choice => choice.kind === 'card-order-item'));
  const store = { state, dispatch(action) { return action; } };
  const result = dispatchPromptChoice({
    store, prompt, state, actorSeat: 0, projection,
    decision: { kind: 'select-choices', tokens: ['prompt-2', 'prompt-0', 'prompt-1'] },
    native
  });
  assert.deepEqual(result.rawResult, [2, 0, 1]);
});

test('zero-minimum multi-select prompts expose one explicit empty-selection token', () => {
  const state = makeState();
  const prompt = basePrompt(ChooseCardsPrompt, state, {
    cards: state.players[0].deck,
    options: { min: 0, max: 2, blocked: [], allowCancel: false }
  });
  const projection = projectPrompt({
    prompt, state, actorSeat: 0, native,
    provenanceHook: provenance(prompt.sourceCard, 'Optional card selection')
  });
  const empty = projection.promptProjection.choices.filter(choice => choice.kind === 'empty-selection');
  assert.equal(empty.length, 1);
  assert.equal(protocol.validatePrompt(projection.promptProjection, 0), projection.promptProjection);
  const store = { state, dispatch(action) { return action; } };
  const result = dispatchPromptChoice({
    store, prompt, state, actorSeat: 0, projection,
    decision: { kind: 'select-choice', token: empty[0].token }, native
  });
  assert.deepEqual(result.rawResult, []);
});

test('host-only Night Watch and Copycat prompts fail closed rather than leaking unsupported choices', () => {
  const state = makeState();
  const nightWatch = basePrompt(NightWatchPrompt, state, {
    cards: state.players[1].hand,
    options: { min: 1, max: 1, allowCancel: false }
  });
  const sourceCard=nightWatchSource(state,nightWatch);
  const hostOnly = projectPrompt({
    prompt: nightWatch, state, actorSeat: 0, native,
    provenanceHook: provenance(sourceCard, 'Night Watch')
  });
  assert.equal(hostOnly.hostOnly, true);
  assert.equal(hostOnly.reason, 'NightWatchPhysicalRandom');

  const copycat = basePrompt(ChooseAttackPrompt, state, {
    cards: [state.players[1].active.getPokemonCard()],
    options: { blocked: [], allowCancel: false },
    decode: ChooseAttackPrompt.prototype.decode,
    validate: ChooseAttackPrompt.prototype.validate
  });
  assert.throws(() => projectPrompt({
    prompt: copycat, state, actorSeat: 0, native,
    provenanceHook: provenance(copycat.sourceCard, 'Copycat')
  }), error => error.code === 'UNSUPPORTED_COPYCAT_PROMPT');
});


test('ShowMulligan setup prompts are host-only and excluded from worker decisions', () => {
  const state=makeState({phase:1});
  const prompt=basePrompt(ShowMulliganPrompt,state,{
    message:'SETUP_OPPONENT_NO_BASIC',
    options:{allowCancel:false}
  });
  const projection=projectPrompt({prompt,state,actorSeat:0,native});
  assert.equal(projection.hostOnly,true);
  assert.equal(projection.reason,'ShowMulliganPrompt');
});

test('Night Watch classification requires the exact typed card-effect source, never prompt text alone', () => {
  const state=makeState();
  const spoof=basePrompt(NightWatchPrompt,state,{
    message:'Night Watch',
    cards:state.players[0].hand,
    options:{min:0,max:0,allowCancel:false}
  });
  const untrusted=projectPrompt({
    prompt:spoof,state,actorSeat:0,native,
    provenanceHook:provenance(spoof.sourceCard,'Night Watch')
  });
  assert.equal(untrusted.hostOnly,false);
  assert.equal(untrusted.promptProjection.source.sourcePrinting,'Quick Ball');

  const noProvenance=basePrompt(NightWatchPrompt,state,{
    message:'Night Watch',
    cards:state.players[0].hand,
    options:{min:0,max:0,allowCancel:false}
  });
  assert.throws(()=>projectPrompt({prompt:noProvenance,state,actorSeat:0,native}),
    error=>error.code==='PROMPT_SOURCE_PROVENANCE_MISSING');
});

test('host-only prompt preparation returns a native action without dispatching it', () => {
  const state=makeState();
  state.players[1].hand.cards.push(
    {fullName:'Opponent Public Card A'},
    {fullName:'Opponent Public Card B'}
  );
  const prompt=basePrompt(NightWatchPrompt,state,{
    cards:state.players[1].hand,
    options:{min:1,max:1,blocked:[],allowCancel:false}
  });
  let dispatches=0;
  const store={state,dispatch(){dispatches++;return {ok:true};}};
  const sourceCard=nightWatchSource(state,prompt);
  const prepared=resolveHostOnlyPrompt({
    prompt,state,store,native,physicalRandom:()=>0.25,
    provenanceHook:provenance(sourceCard,'Night Watch'),dispatch:false
  });
  assert.equal(prepared.action.promptId,7);
  assert.equal(prepared.summary.kind,'NightWatchPhysicalRandom');
  assert.equal(prepared.result,undefined);
  assert.deepEqual(prepared.rawResult,[0]);
  assert.deepEqual(prepared.decoded,[state.players[1].hand.cards[0]]);
  assert.deepEqual(prepared.action.result,[state.players[1].hand.cards[0]]);
  assert.equal(dispatches,0);
});

test('unknown prompt types and non-actor perspectives fail closed', () => {
  const state = makeState();
  class UnknownPrompt {}
  const unknown = basePrompt(UnknownPrompt, state);
  assert.throws(() => projectPrompt({
    prompt: unknown, state, actorSeat: 0, native,
    provenanceHook: provenance(unknown.sourceCard)
  }), error => error.code === 'UNSUPPORTED_NATIVE_PROMPT');

  const wrongPerspective = basePrompt(ConfirmPrompt, state, {
    getPerspectivePlayerId() { return 'p1'; }
  });
  assert.throws(() => projectPrompt({
    prompt: wrongPerspective, state, actorSeat: 0, native,
    provenanceHook: provenance(wrongPerspective.sourceCard)
  }), /prompt perspective must match/);
});


test('prompt.sourceCard is not trusted as typed provenance when the active effect hook is absent',()=>{
  const state=makeState({phase:2});
  const prompt=basePrompt(ChooseCardsPrompt,state,{
    cards:state.players[0].deck,
    options:{min:1,max:1,allowCancel:false}
  });
  assert.ok(prompt.sourceCard,'fixture prompt deliberately carries an untrusted sourceCard field');
  assert.throws(()=>projectPrompt({prompt,state,actorSeat:0,native}),
    error=>error?.code==='PROMPT_SOURCE_PROVENANCE_MISSING');
});

test('only exact phase-one native setup constructor/message pairs are allowlisted',()=>{
  const state=makeState({phase:1});
  const starting=basePrompt(ChooseCardsPrompt,state,{
    message:'CHOOSE_STARTING_POKEMONS',
    cards:state.players[0].deck,
    options:{min:1,max:2,allowCancel:false}
  });
  const startingProjection=projectPrompt({prompt:starting,state,actorSeat:0,native});
  assert.equal(startingProjection.promptProjection.source.sourceKind,'engine');
  assert.equal(startingProjection.promptProjection.source.effectName,'CHOOSE_STARTING_POKEMONS');
  assert.equal(startingProjection.promptProjection.promptType,'ChooseCardsPrompt');
  assert.equal(startingProjection.promptProjection.publicMetadata.minimumCount,1);
  assert.equal(startingProjection.promptProjection.publicMetadata.maximumCount,2);

  const optionalBench=basePrompt(ChooseCardsPrompt,state,{
    message:'CHOOSE_STARTING_POKEMONS',
    cards:state.players[0].deck,
    options:{min:0,max:3,allowCancel:false}
  });
  const optionalProjection=projectPrompt({prompt:optionalBench,state,actorSeat:0,native});
  assert.equal(optionalProjection.promptProjection.publicMetadata.minimumCount,0);
  assert.equal(optionalProjection.promptProjection.publicMetadata.maximumCount,3);
  assert.ok(optionalProjection.promptProjection.choices.some(choice=>choice.kind==='empty-selection'));

  const goFirst=basePrompt(ConfirmPrompt,state,{message:'GO_FIRST'});
  const goFirstProjection=projectPrompt({prompt:goFirst,state,actorSeat:0,native});
  assert.equal(goFirstProjection.promptProjection.source.effectName,'GO_FIRST');
  assert.deepEqual(goFirstProjection.promptProjection.choices.map(choice=>choice.label),['Yes','No']);

  const wantToDraw=basePrompt(SelectPrompt,state,{
    message:'WANT_TO_DRAW_CARDS',
    values:['Draw 6 card(s)','Draw 5 card(s)','Draw 4 card(s)','Draw 3 card(s)',
      'Draw 2 card(s)','Draw 1 card(s)','Draw 0 card(s)'],
    options:{allowCancel:false}
  });
  const drawProjection=projectPrompt({prompt:wantToDraw,state,actorSeat:0,native});
  assert.equal(drawProjection.promptProjection.source.effectName,'WANT_TO_DRAW_CARDS');
  assert.equal(drawProjection.promptProjection.publicMetadata.count,7);
  assert.equal(drawProjection.promptProjection.publicMetadata.allowCancel,false);
  assert.ok(drawProjection.promptProjection.choices.every(choice=>choice.kind==='option'));
  assert.deepEqual(drawProjection.promptProjection.choices.map(choice=>choice.publicMetadata.choiceIndex),
    [0,1,2,3,4,5,6]);
  assert.deepEqual(drawProjection.promptProjection.choices.map(choice=>choice.label),
    ['Draw 6 card(s)','Draw 5 card(s)','Draw 4 card(s)','Draw 3 card(s)',
      'Draw 2 card(s)','Draw 1 card(s)','Draw 0 card(s)']);

  const phaseZero=makeState({phase:0});
  const phaseZeroPrompt=basePrompt(ChooseCardsPrompt,phaseZero,{
    message:'CHOOSE_STARTING_POKEMONS',
    cards:phaseZero.players[0].deck,
    options:{min:1,max:1,allowCancel:false}
  });
  assert.throws(()=>projectPrompt({prompt:phaseZeroPrompt,state:phaseZero,actorSeat:0,native}),
    error=>error?.code==='PROMPT_SOURCE_PROVENANCE_MISSING');

  const wrongMessage=basePrompt(ChooseCardsPrompt,state,{
    message:'NOT_A_SETUP_PROMPT',
    cards:state.players[0].deck,
    options:{min:1,max:1,allowCancel:false}
  });
  assert.throws(()=>projectPrompt({prompt:wrongMessage,state,actorSeat:0,native}),
    error=>error?.code==='PROMPT_SOURCE_PROVENANCE_MISSING');

  const wrongConstructor=basePrompt(ChoosePokemonPrompt,state,{
    message:'CHOOSE_STARTING_POKEMONS',
    slots:[SlotType.ACTIVE,SlotType.BENCH]
  });
  assert.throws(()=>projectPrompt({prompt:wrongConstructor,state,actorSeat:0,native}),
    error=>error?.code==='PROMPT_SOURCE_PROVENANCE_MISSING');

  const synthetic=basePrompt(ChooseStartingPokemonPrompt,state,{
    message:'CHOOSE_STARTING_POKEMONS',
    cards:state.players[0].deck,
    options:{min:1,max:1,allowCancel:false}
  });
  assert.throws(()=>projectPrompt({prompt:synthetic,state,actorSeat:0,native}),
    error=>error?.code==='PROMPT_SOURCE_PROVENANCE_MISSING');

  const wrongSelectConstructor=basePrompt(SelectOptionPrompt,state,{
    message:'WANT_TO_DRAW_CARDS',values:[6,5,4,3,2,1,0]
  });
  assert.throws(()=>projectPrompt({prompt:wrongSelectConstructor,state,actorSeat:0,native}),
    error=>error?.code==='PROMPT_SOURCE_PROVENANCE_MISSING');
});


test('rank1 setup projection and policy agree on actor-hand metadata for both seats', () => {
  for (const actorSeat of [0, 1]) {
    for (const minimumCount of [1, 0]) {
      const state = makeState({ phase: 1 });
      const actor = state.players[actorSeat];
      state.activePlayer = actorSeat;

      const primary = pokemon('Shadow Rider Calyrex V CRE 74');
      const reserve = pokemon('Latias ex SSP 220');
      const expectedCards = minimumCount === 1 ? [primary, reserve] : [reserve];
      actor.hand.cards.push(...expectedCards);
      actor.active = minimumCount === 1 ? slot(null) : slot(primary);

      const prompt = basePrompt(ChooseCardsPrompt, state, {
        playerId: actor.id,
        message: 'CHOOSE_STARTING_POKEMONS',
        cards: actor.hand,
        options: {
          min: minimumCount,
          max: 2,
          allowCancel: false,
          isSecret: false
        }
      });
      const projection = projectPrompt({ prompt, state, actorSeat, native });
      const promptView = projection.promptProjection;

      assert.equal(promptView.actingSeat, actorSeat);
      assert.equal(promptView.promptType, 'ChooseCardsPrompt');
      assert.equal(promptView.description, 'CHOOSE_STARTING_POKEMONS');
      assert.deepEqual(promptView.source, {
        classification: 'actor-choice',
        sourceKind: 'engine',
        sourcePrinting: null,
        effectName: 'CHOOSE_STARTING_POKEMONS'
      });
      assert.deepEqual(promptView.publicMetadata, {
        sourceZone: 'hand',
        ownerSeat: 'actor',
        isOwnerVisible: true,
        minimumCount,
        maximumCount: expectedCards.length,
        allowCancel: false,
        isSecret: false,
        selectionType: 'card-combination'
      });
      const cardChoices = promptView.choices.filter(choice => choice.kind === 'card');
      assert.deepEqual(cardChoices.map(choice => choice.printing),
        expectedCards.map(card => card.fullName));
      assert.ok(cardChoices.every(choice =>
        choice.publicMetadata?.sourceZone === 'hand' &&
        choice.publicMetadata?.ownerSeat === 'actor' &&
        choice.publicMetadata?.isOwnerVisible === true));
      assert.equal(promptView.choices.some(choice =>
        String(choice.printing ?? '').startsWith('Deck Search')), false);
      if (minimumCount === 0) {
        assert.equal(promptView.choices.filter(choice =>
          choice.kind === 'empty-selection').length, 1);
      }

      const policy = createPolicy({
        role: 'opponent',
        seat: actorSeat,
        policyVersion: POLICY_VERSION,
        config: {}
      });
      const request = {
        role: 'opponent',
        seat: actorSeat,
        observation: {
          actorSeat,
          phase: 1,
          ownPublic: {
            active: minimumCount === 1 ? null : { printing: primary.fullName },
            bench: Array.from({ length: 5 }, () => null)
          }
        },
        prompt: promptView
      };
      const decision = policy.decide(request);
      assert.equal(decision.kind, 'select-choices');
      assert.equal(decision.tokens.length, expectedCards.length);
      assert.deepEqual(protocol.validateDecision(decision, promptView, new Set()), decision);
      const selectedChoices = decision.tokens.map(token =>
        promptView.choices.find(choice => choice.token === token));
      assert.deepEqual(selectedChoices.map(choice => choice.printing),
        expectedCards.map(card => card.fullName));

      const nativeResult = dispatchPromptChoice({
        store: {
          state,
          dispatch() { throw new Error('dispatch is disabled in this projection-policy contract test'); }
        },
        prompt,
        state,
        actorSeat,
        projection,
        decision,
        native,
        dispatch: false
      });
      assert.deepEqual(nativeResult.rawResult,
        expectedCards.map((_, index) => index));
      assert.deepEqual(nativeResult.decoded, expectedCards);
    }
  }
});

test('Underworld Door AttachEnergyPrompt stubbed projection contract projects actor Basic Psychic Energy to dynamically Psychic Bench targets for both seats',()=>{
  const EnergyType={BASIC:1,SPECIAL:2};
  const CardType={PSYCHIC:5,DARKNESS:6,FIGHTING:7};
  const SuperType={ENERGY:9};
  class EnergyCard {
    constructor(name,energyType,provides){
      this.name=name;this.fullName=name+' CRE';this.set='CRE';this.setNumber='232';
      this.energyType=energyType;this.provides=provides;
    }
  }
  class CheckPokemonTypeEffect {
    constructor(slot){this.slot=slot;this.cardTypes=[];}
  }
  const nativeAttach={
    ...native,EnergyCard,EnergyType,CardType,SuperType,CheckPokemonTypeEffect
  };
  for(const actorSeat of [0,1]){
    const state=makeState();
    if(actorSeat===1)state.players.reverse();
    state.activePlayer=actorSeat;
    const actor=state.players[actorSeat];
    const sourceCard={
      name:'Shadow Rider Calyrex VMAX',
      fullName:'Shadow Rider Calyrex VMAX CRE75',
      set:'CRE',setNumber:'75'
    };
    actor.active=slot(sourceCard);
    const psychicEnergy=new EnergyCard('Psychic Energy',EnergyType.BASIC,[CardType.PSYCHIC]);
    const darknessEnergy=new EnergyCard('Darkness Energy',EnergyType.BASIC,[CardType.DARKNESS]);
    const specialPsychicEnergy=new EnergyCard('Psychic Energy',EnergyType.SPECIAL,[CardType.PSYCHIC]);
    actor.hand.cards=[darknessEnergy,psychicEnergy,specialPsychicEnergy];
    const nonPsychic=pokemon('Non-Psychic base, non-Psychic dynamic');
    nonPsychic.dynamicTypes=[CardType.FIGHTING];
    const dynamicPsychic=pokemon('Mewtwo & Mew-GX UNM');
    dynamicPsychic.name='Mewtwo & Mew-GX';
    dynamicPsychic.set='UNM';
    dynamicPsychic.setNumber='71';
    dynamicPsychic.dynamicTypes=[CardType.PSYCHIC];
    const dynamicNonPsychic=pokemon('Dynamic non-Psychic target',true);
    dynamicNonPsychic.dynamicTypes=[CardType.FIGHTING];
    const printedPsychic=pokemon('Gengar & Mimikyu-GX TEU');
    printedPsychic.name='Gengar & Mimikyu-GX';
    printedPsychic.set='TEU';
    printedPsychic.setNumber='53';
    printedPsychic.dynamicTypes=[CardType.PSYCHIC];
    actor.bench=[
      slot(nonPsychic),slot(dynamicPsychic),slot(dynamicNonPsychic),slot(printedPsychic),slot()
    ];
    const prompt=basePrompt(AttachEnergyPrompt,state,{
      id:91,playerId:actor.id,message:'ATTACH_ENERGY_TO_BENCH',
      cardList:actor.hand,
      playerType:PlayerType.BOTTOM_PLAYER,
      slots:[SlotType.BENCH],
      filter:{superType:SuperType.ENERGY,energyType:EnergyType.BASIC,name:'Psychic Energy'},
      options:{min:1,max:1,allowCancel:false}
    });
    let dispatched=null;
    const store={
      state,
      reduceEffect(_state,effect){
        effect.cardTypes=effect.slot.getPokemonCard().dynamicTypes;
      },
      dispatch(action){dispatched=action;return {ok:true};}
    };
    Object.assign(prompt,{
      nativeState:state,nativeActorSeat:actorSeat,nativeEnergyCard:EnergyCard,
      nativeEnergyType:EnergyType,nativeCardType:CardType,
      nativeCheckPokemonTypeEffect:CheckPokemonTypeEffect,nativeStore:store
    });
    const provenanceHook={
      getPromptProvenance:()=>({
        sourceKind:'card-effect',sourceCard,effectName:'Underworld Door'
      })
    };
    const projection=projectPrompt({
      prompt,state,actorSeat,native:nativeAttach,store,provenanceHook
    });
    assert.equal(projection.promptProjection.actingSeat,actorSeat);
    assert.equal(projection.promptProjection.promptType,'AttachEnergyPrompt');
    assert.equal(projection.promptProjection.source.sourcePrinting,sourceCard.fullName);
    assert.deepEqual(projection.promptProjection.source.sourcePrintingIdentity,
      {set:'CRE',setNumber:'75'});
    assert.equal(projection.promptProjection.source.effectName,'Underworld Door');
    assert.equal(projection.promptProjection.publicMetadata.selectionType,'energy-attachment');
    assert.equal(projection.promptProjection.choices.length,2);
    assert.deepEqual(projection.promptProjection.choices.map(choice=>choice.publicMetadata.benchIndex),[1,3]);
    assert.deepEqual(projection.promptProjection.choices[0].printingIdentity,
      {set:'CRE',setNumber:'232'});
    assert.deepEqual(projection.promptProjection.choices[0].targetPrintingIdentity,
      {set:'UNM',setNumber:'71'});
    assert.deepEqual(projection.promptProjection.choices.map(choice=>choice.label),[
      'Attach Psychic Energy CRE to Bench 2: Mewtwo & Mew-GX UNM',
      'Attach Psychic Energy CRE to Bench 4: Gengar & Mimikyu-GX TEU'
    ]);
    assert.equal(projection.promptProjection.choices.some(choice=>
      choice.printing==='Darkness Energy CRE'),false);
    assert.equal(projection.promptProjection.choices.some(choice=>
      choice.label.includes('Non-Psychic')),false);
    const selectedToken=projection.promptProjection.choices[0].token;
    const prepared=dispatchPromptChoice({
      store,prompt,state,actorSeat,projection,
      decision:{kind:'select-choice',token:selectedToken},native:nativeAttach,dispatch:false
    });
    assert.equal(prepared.rawResult.length,1);
    assert.deepEqual(prepared.rawResult[0],{
      to:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:1},
      index:1
    });
    assert.deepEqual(prepared.decoded[0],{
      to:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:1},
      card:psychicEnergy
    });
    assert.equal(dispatched,null);
    const dispatchedResult=dispatchPromptChoice({
      store,prompt,state,actorSeat,projection,
      decision:{kind:'select-choice',token:selectedToken},native:nativeAttach,dispatch:true
    });
    assert.equal(dispatchedResult.result.ok,true);
    assert.strictEqual(dispatched.result,dispatchedResult.action.result);

    const forged={...projection,choiceByToken:new Map(projection.choiceByToken)};
    forged.choiceByToken.set('forged-non-psychic-target',[{
      to:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:0},
      card:psychicEnergy
    }]);
    const forgedChoice={
      ...projection.promptProjection.choices[0],
      token:'forged-non-psychic-target',
      label:'Attach Psychic Energy CRE to Bench 1: Non-Psychic target',
      publicMetadata:{
        ...projection.promptProjection.choices[0].publicMetadata,
        choiceIndex:projection.promptProjection.choices.length
      }
    };
    forged.promptProjection={
      ...projection.promptProjection,
      choices:[...projection.promptProjection.choices,forgedChoice]
    };
    assert.throws(()=>dispatchPromptChoice({
      store,prompt,state,actorSeat,projection:forged,
      decision:{kind:'select-choice',token:'forged-non-psychic-target'},
      native:nativeAttach,dispatch:false
    }),/failed native decode\/validation/);
  }
});

test('Underworld Door AttachEnergyPrompt stubbed projection fails closed when a non-cancelable prompt has no dynamically Psychic Bench target',()=>{
  const EnergyType={BASIC:1,SPECIAL:2};
  const CardType={PSYCHIC:5,FIGHTING:7};
  const SuperType={ENERGY:9};
  class EnergyCard {
    constructor(){this.name='Psychic Energy';this.fullName='Psychic Energy CRE';
      this.set='CRE';this.setNumber='232';
      this.energyType=EnergyType.BASIC;this.provides=[CardType.PSYCHIC];}
  }
  class CheckPokemonTypeEffect {
    constructor(slot){this.slot=slot;this.cardTypes=[];}
  }
  const nativeAttach={...native,EnergyCard,EnergyType,CardType,SuperType,CheckPokemonTypeEffect};
  const state=makeState();
  const actor=state.players[0];
  const sourceCard={name:'Shadow Rider Calyrex VMAX',fullName:'Shadow Rider Calyrex VMAX CRE75',set:'CRE',setNumber:'75'};
  actor.active=slot(sourceCard);
  actor.hand.cards=[new EnergyCard()];
  actor.bench=[slot(pokemon('Fighting Bench',false)),slot(),slot(),slot(),slot()];
  const prompt=basePrompt(AttachEnergyPrompt,state,{
    id:92,playerId:actor.id,message:'ATTACH_ENERGY_TO_BENCH',cardList:actor.hand,
    playerType:PlayerType.BOTTOM_PLAYER,slots:[SlotType.BENCH],
    filter:{superType:SuperType.ENERGY,energyType:EnergyType.BASIC,name:'Psychic Energy'},
    options:{min:1,max:1,allowCancel:false}
  });
  const store={state,reduceEffect(_state,effect){effect.cardTypes=[CardType.FIGHTING];},dispatch(){}};
  const provenanceHook={getPromptProvenance:()=>({
    sourceKind:'card-effect',sourceCard,effectName:'Underworld Door'
  })};
  assert.throws(()=>projectPrompt({
    prompt,state,actorSeat:0,native:nativeAttach,store,provenanceHook
  }),error=>error.code==='NO_ELIGIBLE_ATTACH_ENERGY_CHOICES');
});

// This is a stubbed projection/protocol contract, not a pinned Twinleaf decoder test.
test('Underworld Door AttachEnergyPrompt stubbed projection exposes a cancel-only choice when no Psychic Bench target exists',()=>{
  const EnergyType={BASIC:1,SPECIAL:2};
  const CardType={PSYCHIC:5,FIGHTING:7};
  const SuperType={ENERGY:9};
  class EnergyCard {
    constructor(){
      this.name='Psychic Energy';
      this.fullName='Psychic Energy CRE';
      this.set='CRE';this.setNumber='232';
      this.energyType=EnergyType.BASIC;
      this.provides=[CardType.PSYCHIC];
    }
  }
  class CheckPokemonTypeEffect {
    constructor(slot){this.slot=slot;this.cardTypes=[];}
  }
  const nativeAttach={...native,EnergyCard,EnergyType,CardType,SuperType,CheckPokemonTypeEffect};

  for(const actorSeat of [0,1]){
    const state=makeState();
    if(actorSeat===1)state.players.reverse();
    state.activePlayer=actorSeat;
    const actor=state.players[actorSeat];
    const sourceCard={
      name:'Shadow Rider Calyrex VMAX',
      fullName:'Shadow Rider Calyrex VMAX CRE75',
      set:'CRE',setNumber:'75'
    };
    actor.active=slot(sourceCard);
    actor.hand.cards=[new EnergyCard()];
    actor.bench=[slot(pokemon('Fighting-only Bench',false)),slot(),slot(),slot(),slot()];
    const prompt=basePrompt(AttachEnergyPrompt,state,{
      id:93,playerId:actor.id,message:'ATTACH_ENERGY_TO_BENCH',
      cardList:actor.hand,
      playerType:PlayerType.BOTTOM_PLAYER,
      slots:[SlotType.BENCH],
      filter:{superType:SuperType.ENERGY,energyType:EnergyType.BASIC,name:'Psychic Energy'},
      options:{min:1,max:1,allowCancel:true}
    });
    const store={
      state,
      reduceEffect(_state,effect){effect.cardTypes=[CardType.FIGHTING];},
      dispatch(){throw new Error('cancel-only projection test must not dispatch');}
    };
    Object.assign(prompt,{
      nativeState:state,nativeActorSeat:actorSeat,nativeEnergyCard:EnergyCard,
      nativeEnergyType:EnergyType,nativeCardType:CardType.PSYCHIC,
      nativeCheckPokemonTypeEffect:CheckPokemonTypeEffect,nativeStore:store
    });
    const provenanceHook={
      getPromptProvenance:()=>({
        sourceKind:'card-effect',sourceCard,effectName:'Underworld Door'
      })
    };
    const projection=projectPrompt({
      prompt,state,actorSeat,native:nativeAttach,store,provenanceHook
    });
    assert.equal(projection.promptProjection.publicMetadata.selectionType,'energy-attachment');
    assert.equal(projection.promptProjection.publicMetadata.allowCancel,true);
    assert.equal(projection.promptProjection.choices.length,1);
    const cancel=projection.promptProjection.choices[0];
    assert.equal(cancel.kind,'cancel');
    assert.equal(protocol.validatePrompt(projection.promptProjection,actorSeat),
      projection.promptProjection);

    const resolved=dispatchPromptChoice({
      store,prompt,state,actorSeat,projection,
      decision:{kind:'select-choice',token:cancel.token},
      native:nativeAttach,dispatch:false
    });
    assert.equal(resolved.rawResult,null);
    assert.equal(resolved.decoded,null);
    assert.equal(resolved.action.result,null);
  }
});

test('InvitePlayerPrompt is not misclassified as a host-only two-player game prompt',()=>{
  const state=makeState();
  const prompt=basePrompt(InvitePlayerPrompt,state);
  assert.throws(()=>projectPrompt({
    prompt,state,actorSeat:0,native,
    provenanceHook:provenance(prompt.sourceCard,'Invite player')
  }),error=>error.code==='UNSUPPORTED_NATIVE_PROMPT');
});



test('cloned prompt validation requires the cloned Store to settle the exact pending prompt',()=>{
  const makeFixture=(groupSize=1)=>{
    const state=makeState();
    const prompt=basePrompt(ChooseCardsPrompt,state,{
      cards:state.players[0].deck,
      options:{min:1,max:1,allowCancel:false,blocked:[]}
    });
    const group=[prompt];
    if(groupSize===2){
      const sibling=new ChooseCardsPrompt();
      Object.assign(sibling,{
        id:8,playerId:'p1',result:undefined,cards:state.players[1].deck,
        options:{min:1,max:1,allowCancel:false,blocked:[]}
      });
      state.prompts.push(sibling);
      group.push(sibling);
    }
    const projection=projectPrompt({
      prompt,state,actorSeat:0,native,
      provenanceHook:provenance(prompt.sourceCard,'Quick Ball')
    });
    const store={
      state,
      promptItems:[{ids:group.map(item=>item.id),then(){}}],
      dispatch(){throw new Error('live prompt dispatch must remain disabled');}
    };
    return {state,prompt,projection,store,group};
  };
  const makeValidationNative=({settle=true}={})=>{
    const promptGroupSizes=[];
    class ValidationStore{
      constructor(handler){
        this.handler=handler;
        this.state=null;
        this.promptItems=[];
      }
      prompt(state,prompts,then){
        const group=Array.isArray(prompts)?prompts:[prompts];
        promptGroupSizes.push(group.length);
        let nextId=Math.max(0,...state.prompts.map(item=>item.id))+1;
        for(const item of group){
          item.id=nextId++;
          state.prompts.push(item);
        }
        this.promptItems.push({ids:group.map(item=>item.id),then});
        return state;
      }
      dispatch(action){
        const pending=this.state.prompts.find(item=>item.id===action.id);
        const continuation=this.promptItems.find(item=>item.ids.includes(action.id));
        if(settle&&pending&&continuation){
          pending.result=action.result;
          const results=continuation.ids.map(id=>
            this.state.prompts.find(item=>item.id===id)?.result);
          if(results.every(result=>result!==undefined)){
            continuation.then(results.length===1?results[0]:results);
            this.promptItems.splice(this.promptItems.indexOf(continuation),1);
          }
        }
        this.handler.onStateChange(this.state);
        return this.state;
      }
    }
    return {...native,Store:ValidationStore,promptGroupSizes};
  };

  const success=makeFixture(2);
  const successNative=makeValidationNative();
  let successfulLiveDispatches=0;
  success.store.dispatch=()=>{successfulLiveDispatches++;};
  const originalGroupIds=success.store.promptItems.map(item=>item.ids.slice());
  const prepared=dispatchPromptChoice({
    store:success.store,prompt:success.prompt,state:success.state,actorSeat:0,
    projection:success.projection,
    decision:{kind:'select-choices',tokens:['prompt-0']},
    native:successNative,dispatch:false,withValidationRandom:fn=>fn()
  });
  assert.equal(prepared.validationReceipt.clonedPromptResolved,true);
  assert.equal(prepared.validationReceipt.nativeValidationStoreMode,'cloned-store');
  assert.equal(prepared.validationReceipt.fullOriginalStoreStateUnchanged,true);
  assert.deepEqual(successNative.promptGroupSizes,[2],
    'the isolated Store must preserve the live native prompt-group membership');
  assert.deepEqual(success.store.promptItems.map(item=>item.ids),originalGroupIds,
    'cloned validation must not mutate the live continuation queue');
  assert.equal(successfulLiveDispatches,0);
  assert.equal(success.prompt.result,undefined,
    'cloned validation must not resolve the live prompt');

  const unresolved=makeFixture();
  const noOpNative=makeValidationNative({settle:false});
  let rejectedLiveDispatches=0;
  unresolved.store.dispatch=()=>{rejectedLiveDispatches++;};
  assert.throws(()=>dispatchPromptChoice({
    store:unresolved.store,prompt:unresolved.prompt,state:unresolved.state,actorSeat:0,
    projection:unresolved.projection,
    decision:{kind:'select-choices',tokens:['prompt-0']},
    native:noOpNative,dispatch:false,withValidationRandom:fn=>fn()
  }),/cloned native Store did not resolve the same pending owner prompt/);
  assert.equal(rejectedLiveDispatches,0,
    'a cloned Store that leaves the prompt pending must not produce a live dispatch');
  assert.equal(unresolved.prompt.result,undefined,
    'failed cloned validation must leave the original prompt untouched');
});


test('prompt source and actor-visible card choices carry exact native printing identity',()=>{
  const state=makeState();
  const source=state.players[0].discard.cards[0];
  source.fullName='Quick Ball SSH';
  source.set='SSH';
  source.setNumber='179';
  const first=state.players[0].deck.cards[0];
  first.fullName='Battle Compressor Team Flare Gear PHF';
  first.set='PHF';
  first.setNumber='92';
  const second=state.players[0].deck.cards[1];
  second.fullName="Team Rocket's Handiwork FCO";
  second.set='FCO';
  second.setNumber='112';
  const prompt=basePrompt(ChooseCardsPrompt,state,{
    cards:state.players[0].deck,
    options:{min:1,max:1,blocked:[],allowCancel:true,isSecret:true}
  });
  const projection=projectPrompt({
    prompt,state,actorSeat:0,native,
    provenanceHook:provenance(source,'Quick Ball')
  });
  assert.equal(projection.promptProjection.source.sourcePrinting,'Quick Ball SSH');
  assert.deepEqual(projection.promptProjection.source.sourcePrintingIdentity,
    {set:'SSH',setNumber:'179'});
  assert.deepEqual(projection.promptProjection.choices[0].printingIdentity,
    {set:'PHF',setNumber:'92'});
  assert.deepEqual(projection.promptProjection.choices[1].printingIdentity,
    {set:'FCO',setNumber:'112'});
  assert.doesNotThrow(()=>protocol.validatePrompt(projection.promptProjection,0));

  const missingSourceIdentity=JSON.parse(JSON.stringify(projection.promptProjection));
  delete missingSourceIdentity.source.sourcePrintingIdentity;
  assert.throws(()=>protocol.validatePrompt(missingSourceIdentity,0),
    error=>error.code==='MISSING_PROMPT_SOURCE_PRINTING_IDENTITY');

  const missingChoiceIdentity=JSON.parse(JSON.stringify(projection.promptProjection));
  delete missingChoiceIdentity.choices[0].printingIdentity;
  assert.throws(()=>protocol.validatePrompt(missingChoiceIdentity,0),
    error=>error.code==='MISSING_CHOICE_PRINTING_IDENTITY');

  const malformed=JSON.parse(JSON.stringify(projection.promptProjection));
  malformed.choices[0].printingIdentity={set:null,setNumber:'92'};
  assert.throws(()=>protocol.validatePrompt(malformed,0),
    error=>error.code==='INCOMPLETE_PRINTING_IDENTITY');
});

test('concealed opponent Pokémon prompt choices carry no native printing identity',()=>{
  const hiddenActive=pokemon('HIDDEN_OPPONENT_ACTIVE_IDENTITY');
  const hiddenBench=pokemon('HIDDEN_OPPONENT_BENCH_IDENTITY');
  Object.defineProperties(hiddenActive,{
    set:{get(){throw new Error('hidden active set was read');}},
    setNumber:{get(){throw new Error('hidden active number was read');}}
  });
  Object.defineProperties(hiddenBench,{
    set:{get(){throw new Error('hidden bench set was read');}},
    setNumber:{get(){throw new Error('hidden bench number was read');}}
  });
  const state=makeState({phase:0,opponentActive:hiddenActive,opponentBench:hiddenBench});
  const prompt=basePrompt(ChoosePokemonPrompt,state,{
    playerType:PlayerType.ANY,
    slots:[SlotType.ACTIVE,SlotType.BENCH],
    options:{min:1,max:1,allowCancel:false,blocked:[]},
    decode(result){return result;},
    validate(result){return Array.isArray(result)&&result.length===1;}
  });
  const projection=projectPrompt({
    prompt,state,actorSeat:0,native,
    provenanceHook:provenance(prompt.sourceCard,'Choose a Pokémon')
  });
  const opponentChoices=projection.promptProjection.choices.filter(choice=>
    choice.publicMetadata.ownerSeat==='opponent');
  assert.equal(opponentChoices.length,2);
  for(const choice of opponentChoices){
    assert.equal(Object.hasOwn(choice,'printing'),false);
    assert.equal(Object.hasOwn(choice,'printingIdentity'),false);
  }
  assert.doesNotThrow(()=>protocol.validatePrompt(projection.promptProjection,0));
});


test('legacy v3 prompt projections remain accepted without additive printing identity fields',()=>{
  const state=makeState();
  const prompt=basePrompt(ChooseCardsPrompt,state,{
    cards:state.players[0].deck,
    options:{min:1,max:1,blocked:[],allowCancel:true,isSecret:true}
  });
  const projection=projectPrompt({
    prompt,state,actorSeat:0,native,
    provenanceHook:provenance(prompt.sourceCard,'Quick Ball')
  });
  const legacy=JSON.parse(JSON.stringify(projection.promptProjection));
  legacy.schema='aichi-owner-prompt-projection-v3';
  delete legacy.source.sourcePrintingIdentity;
  for(const choice of legacy.choices){
    delete choice.printingIdentity;
    delete choice.targetPrinting;
    delete choice.targetPrintingIdentity;
  }
  assert.doesNotThrow(()=>protocol.validatePrompt(legacy,0));
});
