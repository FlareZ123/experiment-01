'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const protocol = require('../../simulation/evaluation/2026-11/agent49-policy-worker.cjs');
const candidate = require('../../simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs');
const {
  createPolicyBundle,
  cleanupPolicyBundle,
  sha256,
  preflightDockerPolicySandbox
} = require('../../simulation/evaluation/2026-11/agent36-docker-policy-worker.cjs');
const { createDockerPolicySession } = require('../../simulation/evaluation/2026-11/agent36-async-docker-policy-session.cjs');

const POLICY_VERSION = candidate.POLICY_VERSION;
const PROFILE_SOURCES = Object.freeze([
  Object.freeze({
    profileId: 'hood-shield-shadow-rider-v1',
    path: 'results/aichi-2026/candidate-hood-shadow-rider.json',
    gitBlobSha: '24ace2d6feb9ce5d9056bcf271827cfe31b7357b'
  }),
  Object.freeze({
    profileId: 'lockbridge-shadow-rider-v1',
    path: 'results/aichi-2026/2026-11/agent31-lockbridge-shadow-rider-v1.json',
    gitBlobSha: '32557af137c70010970cde8dc5eaa1105935b59d'
  })
]);
const PROFILE_CONFIGS = Object.freeze(PROFILE_SOURCES.map(source => Object.freeze({
  schema: candidate.PROFILE_SCHEMA,
  profileId: source.profileId,
  deckSha256: candidate.PROFILE_DECKS[source.profileId],
  quickBallRoot: true
})));
const DEFAULT_PROFILE_CONFIG = PROFILE_CONFIGS[0];
const POLICY_SOURCE = fs.readFileSync(path.resolve(__dirname,
  '../../simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs'), 'utf8');

function publicRestrictions() {
  return {
    gxUsed: false, vstarUsed: false, attackLockTurnsRemaining: 0,
    attackMaxEnergy: null, attackMaxEnergyTurnsRemaining: 0,
    ignoreAttackCostCardTypes: [], ignoreAttackCostTurnsRemaining: 0,
    cannotUseGXAttacks: false, pokemonPlayLocked: false,
    abilityPokemonPlayLocked: false, evolutionPlayLocked: false,
    itemPlayLocked: false, supporterPlayLocked: false,
    stadiumPlayLocked: false, toolPlayLocked: false,
    energyPlayLocked: false, specialEnergyPlayLocked: false,
    stadiumAndToolHaveNoEffectTurnsRemaining: 0
  };
}

function pokemonRestrictions() {
  return {
    cannotAttackNextTurn: false, cannotUseAttacksNextTurn: [],
    blockedAttackNameNextTurn: null, blockedAttackNameUntilLeavesActive: null,
    onlyAllowedAttackNameNextTurn: null, attackCostIncreaseNextTurn: 0,
    attackCostIncreaseWhileActive: 0, cannotRetreat: false,
    cannotRetreatNextTurn: false, cannotRetreatWhileActive: false,
    cannotEvolveNextTurn: false
  };
}

function attack(name, cost, damage, extra = {}) {
  return {
    name, cost, damage, damageCalculation: null, text: null,
    gxAttack: false, barrage: false, ...extra
  };
}

function pokemon({
  printing, name, hp = 200, types = ['Psychic'], subtypes = ['Basic'],
  energies = [], attacks = [], abilities = [], suppression = null,
  damage = 0, tools = [], weakness = []
}) {
  return {
    printing, name, hp, damage, lastPlayedOrEvolvedTurn: 0,
    printed: {
      stage: subtypes.includes('VMAX') ? 'VMAX' : 'BASIC',
      subtypes, types, retreatCost: [], weakness, resistance: []
    },
    specialConditions: [], publicRestrictions: pokemonRestrictions(),
    evolutionPrintings: [], energies, tools, attacks, abilities,
    abilityDetails: abilities.map(name => ({ name, powerType: 'ABILITY', text: null })),
    abilitySuppressions: abilities.map(abilityName => ({
      abilityName,
      suppressed: suppression,
      reasonCode: suppression === true ? 'TEST_SUPPRESSION' : null,
      sourcePrinting: suppression === true ? 'Path to the Peak CES' : null
    }))
  };
}

function publicPlayer({
  active = null, bench = [], stadium = [], discard = [],
  handCount = 0, deckCount = 30, prizeCount = 6
} = {}) {
  return {
    active,
    bench: [...bench, ...Array(Math.max(0, 5 - bench.length)).fill(null)],
    stadium, discard, lostZone: [], resolvingSupporter: [],
    publicHand: null, prizeSlots: [],
    publicTurnRestrictions: publicRestrictions(),
    handCount, deckCount, prizeCount
  };
}

function observation(seat, {
  active = null, bench = [], opponentActive = null, opponentBench = [],
  ownHand = [], ownDiscard = [], globalTurn = 3, ownStadium = [],
  opponentStadium = [], decisionKind = 'owner-root', promptType = null,
  opponentHandCount = 5
} = {}) {
  return {
    actorSeat: seat, globalTurn, phase: 2, decisionKind,
    pendingPromptType: promptType, pendingOwnerDeckSearch: false,
    ownHand,
    ownPublic: publicPlayer({
      active, bench, stadium: ownStadium, discard: ownDiscard,
      handCount: ownHand.length
    }),
    opponentPublic: publicPlayer({
      active: opponentActive, bench: opponentBench,
      stadium: opponentStadium, handCount: opponentHandCount
    }),
    ownTurnResources: {
      supporterPlayedTurn: 0, retreatedTurn: 0, extraTurnActive: false,
      energyPlayedTurn: false, stadiumPlayedTurn: false, stadiumUsedTurn: false,
      vstarUsed: false, pokemonPlayLocked: false, abilityPokemonPlayLocked: false,
      evolutionPlayLocked: false, itemPlayLocked: false, supporterPlayLocked: false,
      stadiumPlayLocked: false, toolPlayLocked: false, energyPlayLocked: false,
      specialEnergyPlayLocked: false
    },
    ownerK1: null
  };
}

function request(seat, view, {
  prompt = null, actions = [{ token: 'pass', kind: 'pass' }],
  receipt = null, requestId = 'agent46-test-1', sequence = 1
} = {}) {
  return {
    schema: protocol.REQUEST_SCHEMA, type: 'decision',
    requestId, sequence, role: 'candidate', seat,
    observationSchema: protocol.OBSERVATION_SCHEMA,
    observation: view, prompt, publicEventReceipt: receipt,
    actionFrontier: { schema: protocol.FRONTIER_SCHEMA, items: actions }
  };
}

function init(seat, role = 'candidate', config = DEFAULT_PROFILE_CONFIG) {
  return {
    schema: protocol.INIT_SCHEMA, type: 'init', role, seat,
    policyVersion: POLICY_VERSION, bundleSha256: 'a'.repeat(64), config
  };
}

function evaluate(req, config = DEFAULT_PROFILE_CONFIG) {
  const initialized = init(req.seat, 'candidate', config);
  const validated = protocol.validateRequest(req, initialized, 1, new Set());
  const policy = candidate.createPolicy({
    role: 'candidate', seat: req.seat, policyVersion: POLICY_VERSION, config
  });
  const decision = policy.decide(req);
  protocol.validateDecision(decision, validated.prompt, validated.actionTokens);
  return decision;
}

function cardPrompt(seat, view, {
  sourcePrinting = 'Mysterious Treasure FLI', effectName = 'Mysterious Treasure',
  sourceZone = 'deck', printings = [], minimumCount = 1, maximumCount = 1
} = {}) {
  const choices = printings.map((printing, index) => ({
    token: 'card-' + index, kind: 'card', printing, label: printing,
    publicMetadata: {
      selectionIndex: index, selectedCount: 1, sourceZone,
      ownerSeat: 'actor', isOwnerVisible: true
    }
  }));
  const prompt = {
    schema: protocol.PROMPT_SCHEMA, actingSeat: seat,
    promptType: 'ChooseCardsPrompt', description: null,
    source: {
      classification: 'actor-choice', sourceKind: 'card-effect',
      sourcePrinting, effectName
    },
    choices,
    publicMetadata: {
      sourceZone, ownerSeat: 'actor', isOwnerVisible: true,
      minimumCount, maximumCount, allowCancel: false,
      isSecret: false, selectionType: 'card-combination'
    }
  };
  const requestView = {
    ...view, decisionKind: 'owner-prompt',
    pendingPromptType: 'ChooseCardsPrompt'
  };
  return request(seat, requestView, { prompt, actions: [] });
}

function pokemonPrompt(seat, view, choices) {
  const prompt = {
    schema: protocol.PROMPT_SCHEMA, actingSeat: seat,
    promptType: 'ChoosePokemonPrompt', description: null,
    source: {
      classification: 'actor-choice', sourceKind: 'card-effect',
      sourcePrinting: 'Guzma BUS', effectName: 'Guzma'
    },
    choices: choices.map((row, index) => ({
      token: row.token, kind: 'pokemon', printing: row.printing,
      label: 'Your bench ' + (row.index + 1) + ': ' + row.printing,
      publicMetadata: {
        selectionIndex: index, selectedCount: 1, selectionType: 'pokemon',
        ownerSeat: 'actor', targetZone: 'bench', isOwnerVisible: true
      }
    })),
    publicMetadata: {
      minimumCount: 1, maximumCount: 1, allowCancel: false,
      isSecret: false, selectionType: 'pokemon', targetZone: 'bench'
    }
  };
  const requestView = {
    ...view, decisionKind: 'owner-prompt',
    pendingPromptType: 'ChoosePokemonPrompt'
  };
  return request(seat, requestView, { prompt, actions: [] });
}

test('candidate bundle is pure and rejects opponent-role or configurable initialization', () => {
  assert.throws(() => candidate.createPolicy({
    role: 'opponent', seat: 0, policyVersion: POLICY_VERSION, config: {}
  }), /AGENT46_POLICY_INIT_MISMATCH/);
  assert.throws(() => candidate.createPolicy({
    role: 'candidate', seat: 0, policyVersion: POLICY_VERSION, config: { seed: 1 }
  }), /AGENT46_POLICY_INIT_MISMATCH/);
  assert.doesNotMatch(POLICY_SOURCE, /\brequire\s*\(|\bprocess\.|\bMath\.random\b|\bfetch\s*\(/);
});

test('root attack evaluator chooses a proven Fairy Zone Max Geist KO over Filch', () => {
  const vmax = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE',
    name: 'Shadow Rider Calyrex VMAX', hp: 320,
    subtypes: ['VMAX'], energies: Array(5).fill('Psychic Energy SVE'),
    attacks: [
      attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+', {
        text: 'This attack does 30 more damage for each Psychic Energy attached to all of your Pokémon.'
      }),
      attack('Filch', ['Psychic'], null, { text: 'Draw 2 cards.' })
    ],
    abilities: ['Underworld Door'], suppression: true
  });
  const clefairy = pokemon({
    printing: "Lillie's Clefairy ex JTG",
    name: "Lillie's Clefairy ex", hp: 190, subtypes: ['Basic', 'ex'],
    abilities: ['Fairy Zone'], suppression: false
  });
  const target = pokemon({
    printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
    hp: 280, types: ['Dragon'], subtypes: ['VSTAR']
  });
  const view = observation(0, {
    active: vmax, bench: [clefairy],
    opponentActive: target, ownHand: ['Psychic Energy SVE']
  });
  const req = request(0, view, {
    actions: [
      { token: 'max-geist', kind: 'attack', actorPrinting: vmax.printing,
        attackName: 'Max Geist', publicMetadata: { attackCostPayable: true } },
      { token: 'filch', kind: 'attack', actorPrinting: vmax.printing,
        attackName: 'Filch', publicMetadata: { attackCostPayable: true } },
      { token: 'pass', kind: 'pass' }
    ]
  });
  assert.deepEqual(evaluate(req), { kind: 'select-action', token: 'max-geist' });
});

test('Guzma own-recipient prompt recomputes Rondo versus Max Geist and chooses lower Prize liability when both KO', () => {
  const clefairy = pokemon({
    printing: "Lillie's Clefairy ex JTG", name: "Lillie's Clefairy ex",
    hp: 190, subtypes: ['Basic', 'ex'],
    energies: ['Psychic Energy SVE', 'Psychic Energy SVE'],
    attacks: [attack('Full Moon Rondo', ['Psychic', 'Colorless'], '20+', {
      text: '20 more damage for each Benched Pokémon (both yours and your opponent\'s).'
    })],
    abilities: ['Fairy Zone'], suppression: false
  });
  const vmax = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE', name: 'Shadow Rider Calyrex VMAX',
    hp: 320, subtypes: ['VMAX'], energies: Array(5).fill('Psychic Energy SVE'),
    attacks: [attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+')],
    abilities: ['Underworld Door'], suppression: true
  });
  const active = pokemon({
    printing: 'Mimikyu GRI', name: 'Mimikyu', hp: 70,
    attacks: [attack('Copycat', ['Psychic', 'Colorless'], null)]
  });
  const target = pokemon({
    printing: 'Raging Bolt ex TEF', name: 'Raging Bolt ex',
    hp: 240, types: ['Dragon'], subtypes: ['Basic', 'ex']
  });
  const filler = pokemon({
    printing: 'Shadow Rider Calyrex V CRE', name: 'Shadow Rider Calyrex V',
    hp: 210, energies: []
  });
  const view = observation(0, {
    active, bench: [clefairy, vmax, filler, filler],
    opponentActive: target,
    opponentBench: [filler, filler, filler, filler]
  });
  const req = pokemonPrompt(0, view, [
    { token: 'clefairy', index: 0, printing: clefairy.printing },
    { token: 'vmax', index: 1, printing: vmax.printing }
  ]);
  assert.deepEqual(evaluate(req), { kind: 'select-choices', tokens: ['clefairy'] });
});

test('unknown Fairy Zone suppression is not treated as a live Weakness modifier', () => {
  const clefairy = pokemon({
    printing: "Lillie's Clefairy ex JTG", name: "Lillie's Clefairy ex",
    hp: 190, subtypes: ['Basic', 'ex'],
    energies: ['Psychic Energy SVE', 'Psychic Energy SVE'],
    attacks: [attack('Full Moon Rondo', ['Psychic', 'Colorless'], '20+')],
    abilities: ['Fairy Zone'], suppression: null
  });
  const vmax = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE', name: 'Shadow Rider Calyrex VMAX',
    hp: 320, subtypes: ['VMAX'], energies: Array(5).fill('Psychic Energy SVE'),
    attacks: [attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+')],
    abilities: ['Underworld Door'], suppression: true
  });
  const active = pokemon({
    printing: 'Mimikyu GRI', name: 'Mimikyu', hp: 70,
    attacks: [attack('Copycat', ['Psychic', 'Colorless'], null)]
  });
  const target = pokemon({
    printing: 'Raging Bolt ex TEF', name: 'Raging Bolt ex',
    hp: 220, types: ['Dragon'], subtypes: ['Basic', 'ex']
  });
  const filler = pokemon({
    printing: 'Shadow Rider Calyrex V CRE', name: 'Shadow Rider Calyrex V',
    hp: 210
  });
  const view = observation(1, {
    active, bench: [clefairy, vmax, filler, filler],
    opponentActive: target, opponentBench: [filler, filler, filler, filler]
  });
  const req = pokemonPrompt(1, view, [
    { token: 'clefairy', index: 0, printing: clefairy.printing },
    { token: 'vmax', index: 1, printing: vmax.printing }
  ]);
  assert.deepEqual(evaluate(req), { kind: 'select-choices', tokens: ['vmax'] });
});

test('Mysterious Treasure search chooses missing Mimikyu after Dialga is already in discard', () => {
  const vmax = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE',
    name: 'Shadow Rider Calyrex VMAX', hp: 320,
    subtypes: ['VMAX'], energies: Array(3).fill('Psychic Energy SVE'),
    attacks: [attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+')]
  });
  const target = pokemon({
    printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
    hp: 280, types: ['Dragon'], subtypes: ['VSTAR']
  });
  const view = observation(0, {
    active: vmax, opponentActive: target,
    ownDiscard: ['Dialga-GX UPR'],
    ownHand: ['Shadow Rider Calyrex VMAX CRE']
  });
  const req = cardPrompt(0, view, {
    printings: ['Dialga-GX UPR', 'Mimikyu GRI', 'Psychic Energy SVE'],
    minimumCount: 1, maximumCount: 1
  });
  assert.deepEqual(evaluate(req), { kind: 'select-choices', tokens: ['card-1'] });
});

test('mandatory discard uses dead or excess resources before Regidrago core pieces', () => {
  const vmax = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE',
    name: 'Shadow Rider Calyrex VMAX', hp: 320,
    subtypes: ['VMAX'], energies: Array(5).fill('Psychic Energy SVE'),
    attacks: [attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+')]
  });
  const mimikyu = pokemon({
    printing: 'Mimikyu GRI', name: 'Mimikyu', hp: 70,
    attacks: [attack('Copycat', ['Psychic', 'Colorless'], null)]
  });
  const target = pokemon({
    printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
    hp: 280, types: ['Dragon'], subtypes: ['VSTAR']
  });
  const view = observation(0, {
    active: vmax, bench: [mimikyu], opponentActive: target,
    ownHand: ['Battle VIP Pass FST', 'Psychic Energy SVE', 'Dialga-GX UPR', 'Mimikyu GRI'],
    globalTurn: 3
  });
  const req = cardPrompt(0, view, {
    sourcePrinting: 'Ultra Ball BRS', effectName: 'Ultra Ball',
    sourceZone: 'hand',
    printings: ['Battle VIP Pass FST', 'Psychic Energy SVE', 'Dialga-GX UPR', 'Mimikyu GRI'],
    minimumCount: 2, maximumCount: 2
  });
  assert.deepEqual(evaluate(req), { kind: 'select-choices', tokens: ['card-0', 'card-1'] });
});

test('energy-payment prompt relies on per-choice visibility, not absent prompt-level owner fields', () => {
  const active = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE', name: 'Shadow Rider Calyrex VMAX',
    hp: 320, subtypes: ['VMAX'], energies: ['Psychic Energy SVE'],
    attacks: [attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+')]
  });
  const view = observation(0, { active });
  const prompt = {
    schema: protocol.PROMPT_SCHEMA, actingSeat: 0,
    promptType: 'ChooseEnergyPrompt', description: null,
    source: {
      classification: 'actor-choice', sourceKind: 'card-effect',
      sourcePrinting: 'Energy Discarder XYZ', effectName: 'Energy Discarder'
    },
    choices: ['Psychic Energy SVE', 'Psychic Energy SVE'].map((printing, index) => ({
      token: 'energy-' + index, kind: 'energy', printing,
      publicMetadata: {
        selectionIndex: index, selectedCount: 1, sourceZone: 'active',
        ownerSeat: 'actor', isOwnerVisible: true, energyType: 'Psychic'
      }
    })),
    publicMetadata: {
      count: 2, energyCount: 2, energyType: 'Psychic',
      allowCancel: false, selectionType: 'energy-payment'
    }
  };
  const req = request(0, {
    ...view, decisionKind: 'owner-prompt', pendingPromptType: 'ChooseEnergyPrompt'
  }, { prompt, actions: [] });
  assert.deepEqual(evaluate(req), { kind: 'select-choices', tokens: ['energy-0'] });
});

test('unsupported multi-option prompt abstains rather than guessing', () => {
  const view = observation(0, {
    active: pokemon({
      printing: 'Mimikyu GRI', name: 'Mimikyu', hp: 70,
      attacks: [attack('Copycat', ['Psychic', 'Colorless'], null)]
    })
  });
  const prompt = {
    schema: protocol.PROMPT_SCHEMA, actingSeat: 0,
    promptType: 'SelectOptionPrompt', description: null,
    source: {
      classification: 'actor-choice', sourceKind: 'card-effect',
      sourcePrinting: 'Unknown Trainer XYZ', effectName: 'Unknown Trainer'
    },
    choices: [
      { token: 'yes', kind: 'option', label: 'Yes' },
      { token: 'no', kind: 'option', label: 'No' }
    ],
    publicMetadata: { selectionType: 'option' }
  };
  const req = request(0, {
    ...view, decisionKind: 'owner-prompt', pendingPromptType: 'SelectOptionPrompt'
  }, { prompt, actions: [] });
  assert.deepEqual(evaluate(req), { kind: 'abstain', reasonCode: 'AMBIGUOUS_SIMPLE_PROMPT' });
});

test('the same actor-relative policy is deterministic for physical seat 1', () => {
  const active = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE', name: 'Shadow Rider Calyrex VMAX',
    hp: 320, subtypes: ['VMAX'], energies: Array(5).fill('Psychic Energy SVE'),
    attacks: [attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+')]
  });
  const target = pokemon({
    printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
    hp: 280, types: ['Dragon'], subtypes: ['VSTAR']
  });
  const view = observation(1, { active, opponentActive: target });
  const req = request(1, view, {
    actions: [
      { token: 'attack-max', kind: 'attack', actorPrinting: active.printing,
        attackName: 'Max Geist', publicMetadata: { attackCostPayable: true } },
      { token: 'pass', kind: 'pass' }
    ]
  });
  const first = evaluate(req);
  const second = evaluate(req);
  assert.deepEqual(first, second);
  assert.deepEqual(first, { kind: 'select-action', token: 'attack-max' });
});


function engineSetupRequest(seat, {
  promptType, description, choices, publicMetadata, phase = 1,
  sourceKind = 'engine', sourcePrinting = null, effectName = description,
  active = null, bench = []
}) {
  const view = {
    ...observation(seat, { active, bench }),
    phase,
    decisionKind: 'owner-prompt',
    pendingPromptType: promptType
  };
  const prompt = {
    schema: protocol.PROMPT_SCHEMA,
    actingSeat: seat,
    promptType,
    description,
    source: {
      classification: 'actor-choice',
      sourceKind,
      sourcePrinting,
      effectName
    },
    choices,
    publicMetadata
  };
  return request(seat, view, { prompt, actions: [] });
}

function setupBasicChoice(token, selectionIndex, printing) {
  return {
    token,
    kind: 'card',
    printing,
    label: printing,
    publicMetadata: {
      selectionIndex,
      selectedCount: 1,
      sourceZone: 'hand',
      ownerSeat: 'actor',
      isOwnerVisible: true
    }
  };
}

function startingPokemonMetadata(minimumCount, maximumCount) {
  return {
    sourceZone: 'hand',
    ownerSeat: 'actor',
    isOwnerVisible: true,
    minimumCount,
    maximumCount,
    allowCancel: false,
    isSecret: false,
    selectionType: 'card-combination'
  };
}

function drawOption(token, choiceIndex, drawCount) {
  return {
    token,
    kind: 'option',
    label: `Draw ${drawCount} card(s)`,
    publicMetadata: { choiceIndex }
  };
}

test('trigger-aware setup preserves Radiant and Lele with a safe backup, both profiles and seats', () => {
  for(const profile of PROFILE_CONFIGS)for(const seat of [0,1]){
    const active=pokemon({printing:'Shadow Rider Calyrex V CRE',name:'Shadow Rider Calyrex V',subtypes:['Basic','V']});
    const mk=(choices,min,max,extras={})=>engineSetupRequest(seat,{promptType:'ChooseCardsPrompt',
      description:'CHOOSE_STARTING_POKEMONS',choices,publicMetadata:startingPokemonMetadata(min,max),...extras});
    const radiant=setupBasicChoice('radiant',0,'Radiant Eternatus CRZ');
    const lele=setupBasicChoice('lele',1,'Tapu Lele-GX GRI');
    const v=setupBasicChoice('v',2,active.printing);
    const dialga=setupBasicChoice('dialga',3,'Dialga-GX UPR');
    const latias=setupBasicChoice('latias',4,'Latias ex SSP');
    const empty={token:'empty',kind:'empty-selection',label:'Choose no items'};
    assert.deepEqual(evaluate(mk([radiant,lele,v,dialga],1,6),profile),{kind:'select-choices',tokens:['v','dialga']});
    assert.deepEqual(evaluate(mk([radiant,lele,v,latias],1,6),profile),{kind:'select-choices',tokens:['v','latias']});
    assert.deepEqual(evaluate(mk([radiant,lele,latias,empty],0,3,{active}),profile),{kind:'select-choices',tokens:['latias']});
    assert.deepEqual(evaluate(mk([radiant,lele,empty],0,2,{active,bench:[pokemon({printing:'Latias ex SSP',name:'Latias ex'})]}),profile),{kind:'select-choice',token:'empty'});
    assert.deepEqual(evaluate(mk([radiant,lele,v],1,6),profile),{kind:'select-choices',tokens:['v','lele']});
    assert.deepEqual(evaluate(mk([radiant,lele,empty],0,2,{active,bench:Array(5).fill(pokemon({printing:'Mimikyu GRI',name:'Mimikyu'}))}),profile),{kind:'select-choice',token:'empty'});
    assert.deepEqual(evaluate(mk([empty],0,0,{active}),profile),{kind:'select-choice',token:'empty'});
  }
});

test('phase-one GO_FIRST provisionally selects second for both profiles and seats', () => {
  for(const profile of PROFILE_CONFIGS)for(const seat of [0,1]){
    const req=engineSetupRequest(seat,{promptType:'ConfirmPrompt',description:'GO_FIRST',
      choices:[{token:'yes',kind:'confirm',label:'Yes'},{token:'no',kind:'confirm',label:'No'}],
      publicMetadata:{selectionType:'confirm'}});
    assert.deepEqual(evaluate(req,profile),{kind:'select-choice',token:'no'});
  }
});

test('entry engines root and source-bound continuation, both frozen profiles and seats', () => {
  for(const profile of PROFILE_CONFIGS)for(const seat of [0,1]){
    const active=pokemon({printing:'Shadow Rider Calyrex V CRE',name:'Shadow Rider Calyrex V',subtypes:['Basic','V']});
    const foe=pokemon({printing:'Regidrago V SIT',name:'Regidrago V',types:['Dragon'],subtypes:['Basic','V']});
    const radiant='Radiant Eternatus CRZ 105',lele='Tapu Lele-GX GRI 60';
    const root=(view,printing)=>request(seat,view,{actions:[
      {token:'entry',kind:'play-card',actorPrinting:printing,publicMetadata:{targetSeat:'actor',targetZone:'bench',targetIndex:0,isOwnerVisible:true}},
      {token:'pass',kind:'pass'}]});
    let view=observation(seat,{active,opponentActive:foe,ownHand:[radiant],globalTurn:2});
    assert.deepEqual(evaluate(root(view,radiant),profile),{kind:'select-action',token:'entry'});
    const locked={...view,opponentPublic:{...view.opponentPublic,stadium:['Silent Lab PRC']}};
    assert.deepEqual(evaluate(root(locked,radiant),profile),{kind:'select-action',token:'pass'});
    const benchFull={...view,ownPublic:{...view.ownPublic,bench:Array(4).fill(pokemon({printing:'Mimikyu GRI',name:'Mimikyu'}))}};
    assert.deepEqual(evaluate(root(benchFull,radiant),profile),{kind:'select-action',token:'pass'});
    const gate=cardPrompt(seat,view,{sourcePrinting:radiant,effectName:'Climactic Gate',
      printings:['Shadow Rider Calyrex VMAX CRE 75','Shadow Rider Calyrex VMAX CRE 75'],minimumCount:1,maximumCount:2});
    assert.deepEqual(evaluate(gate,profile),{kind:'select-choices',tokens:['card-0','card-1']});
    view=observation(seat,{active,opponentActive:foe,ownHand:[lele],globalTurn:2});
    assert.deepEqual(evaluate(root(view,lele),profile),{kind:'select-action',token:'entry'});
    const used={...view,ownTurnResources:{...view.ownTurnResources,supporterPlayedTurn:1}};
    assert.deepEqual(evaluate(root(used,lele),profile),{kind:'select-action',token:'pass'});
    assert.deepEqual(evaluate(root({...view,globalTurn:1},lele),profile),{kind:'select-action',token:'pass'});
    const held=observation(seat,{active,opponentActive:foe,ownHand:[lele,"Lillie's Determination MEG"],globalTurn:2});
    assert.deepEqual(evaluate(root(held,lele),profile),{kind:'select-action',token:'pass'});
    const wonder=cardPrompt(seat,view,{sourcePrinting:lele,effectName:'Wonder Tag',
      printings:['Acerola BUS',"Lillie's Determination MEG",'Guzma BUS']});
    assert.deepEqual(evaluate(wonder,profile),{kind:'select-choices',tokens:['card-1']});
  }
});

test('phase-one mulligan draw prompt maps descending labels through original choiceIndex for both seats', () => {
  const allDraws = Array.from({ length: 7 }, (_, choiceIndex) =>
    drawOption('draw-' + (6 - choiceIndex), choiceIndex, 6 - choiceIndex));

  for (const seat of [0, 1]) {
    const req = engineSetupRequest(seat, {
      promptType: 'SelectPrompt',
      description: 'WANT_TO_DRAW_CARDS',
      choices: [...allDraws],
      publicMetadata: {
        count: 7,
        allowCancel: false,
        selectionType: 'option'
      }
    });
    assert.deepEqual(evaluate(req), {
      kind: 'select-choice',
      token: 'draw-6'
    });

    // Disabled native values are omitted from the projected frontier, but
    // count and the surviving choiceIndex values remain tied to the original
    // descending native values array.
    const sparse = engineSetupRequest(seat, {
      promptType: 'SelectPrompt',
      description: 'WANT_TO_DRAW_CARDS',
      choices: [
        drawOption('draw-5', 1, 5),
        drawOption('draw-3', 3, 3),
        drawOption('draw-0', 6, 0)
      ],
      publicMetadata: {
        count: 7,
        allowCancel: false,
        selectionType: 'option'
      }
    });
    assert.deepEqual(evaluate(sparse), {
      kind: 'select-choice',
      token: 'draw-5'
    });
  }
});

test('phase-one setup policy rejects wrong phases, source identities, labels, and cancel rows', () => {
  const startingChoices = [setupBasicChoice('basic', 0, 'Mimikyu GRI')];
  const startingMeta = startingPokemonMetadata(1, 1);
  const goFirstChoices = [
    { token: 'yes', kind: 'confirm', label: 'Yes' },
    { token: 'no', kind: 'confirm', label: 'No' }
  ];
  const drawChoices = [
    drawOption('draw-1', 0, 1),
    drawOption('draw-0', 1, 0)
  ];

  for (const seat of [0, 1]) {
    const phaseZero = [
      engineSetupRequest(seat, {
        promptType: 'ChooseCardsPrompt', description: 'CHOOSE_STARTING_POKEMONS',
        choices: startingChoices, publicMetadata: startingMeta, phase: 0
      }),
      engineSetupRequest(seat, {
        promptType: 'ConfirmPrompt', description: 'GO_FIRST',
        choices: goFirstChoices, publicMetadata: { selectionType: 'confirm' }, phase: 0
      }),
      engineSetupRequest(seat, {
        promptType: 'SelectPrompt', description: 'WANT_TO_DRAW_CARDS',
        choices: drawChoices,
        publicMetadata: { count: 2, allowCancel: false, selectionType: 'option' },
        phase: 0
      })
    ];
    for (const req of phaseZero) {
      assert.equal(evaluate(req).kind, 'abstain');
    }

    const wrongSource = engineSetupRequest(seat, {
      promptType: 'ConfirmPrompt', description: 'GO_FIRST',
      choices: goFirstChoices, publicMetadata: { selectionType: 'confirm' },
      sourceKind: 'card-effect',
      sourcePrinting: 'Unknown Trainer XYZ'
    });
    assert.equal(evaluate(wrongSource).kind, 'abstain');

    const wrongMessage = engineSetupRequest(seat, {
      promptType: 'ConfirmPrompt', description: 'GO_FIRST',
      choices: goFirstChoices, publicMetadata: { selectionType: 'confirm' },
      effectName: 'NOT_GO_FIRST'
    });
    assert.equal(evaluate(wrongMessage).kind, 'abstain');

    const badDrawLabel = engineSetupRequest(seat, {
      promptType: 'SelectPrompt', description: 'WANT_TO_DRAW_CARDS',
      choices: [
        drawOption('draw-1', 0, 0),
        drawOption('draw-0', 1, 0)
      ],
      publicMetadata: { count: 2, allowCancel: false, selectionType: 'option' }
    });
    assert.equal(evaluate(badDrawLabel).kind, 'abstain');

    const unexpectedCancel = engineSetupRequest(seat, {
      promptType: 'SelectPrompt', description: 'WANT_TO_DRAW_CARDS',
      choices: [
        ...drawChoices,
        { token: 'cancel', kind: 'cancel', label: 'Cancel selection' }
      ],
      publicMetadata: { count: 2, allowCancel: true, selectionType: 'option' }
    });
    assert.equal(evaluate(unexpectedCancel).kind, 'abstain');

    const badStartingCancel = engineSetupRequest(seat, {
      promptType: 'ChooseCardsPrompt', description: 'CHOOSE_STARTING_POKEMONS',
      choices: [
        ...startingChoices,
        { token: 'cancel', kind: 'cancel', label: 'Cancel selection' }
      ],
      publicMetadata: { ...startingMeta, allowCancel: true }
    });
    assert.equal(evaluate(badStartingCancel).kind, 'abstain');
  }
});

test('starting-Pokémon setup rejects non-native bounds and malformed choices', () => {
  for (const seat of [0, 1]) {
    const unsupportedMinimum = engineSetupRequest(seat, {
      promptType: 'ChooseCardsPrompt',
      description: 'CHOOSE_STARTING_POKEMONS',
      choices: [
        setupBasicChoice('basic-a', 0, 'Mimikyu GRI'),
        setupBasicChoice('basic-b', 1, 'Latias ex SSP')
      ],
      publicMetadata: startingPokemonMetadata(2, 2)
    });
    assert.equal(evaluate(unsupportedMinimum).kind, 'abstain');

    const unsupportedInitialMaximum = engineSetupRequest(seat, {
      promptType: 'ChooseCardsPrompt',
      description: 'CHOOSE_STARTING_POKEMONS',
      choices: [setupBasicChoice('basic', 0, 'Mimikyu GRI')],
      publicMetadata: startingPokemonMetadata(1, 7)
    });
    assert.equal(evaluate(unsupportedInitialMaximum).kind, 'abstain');

    const reordered = engineSetupRequest(seat, {
      promptType: 'ChooseCardsPrompt',
      description: 'CHOOSE_STARTING_POKEMONS',
      choices: [
        setupBasicChoice('later', 2, 'Latias ex SSP'),
        setupBasicChoice('earlier', 0, 'Mimikyu GRI')
      ],
      publicMetadata: startingPokemonMetadata(1, 2)
    });
    assert.equal(evaluate(reordered).kind, 'abstain');

    const wrongOwnerChoice = setupBasicChoice('opponent-card', 0, 'Mimikyu GRI');
    wrongOwnerChoice.publicMetadata.ownerSeat = 'opponent';
    const wrongOwner = engineSetupRequest(seat, {
      promptType: 'ChooseCardsPrompt',
      description: 'CHOOSE_STARTING_POKEMONS',
      choices: [wrongOwnerChoice],
      publicMetadata: startingPokemonMetadata(1, 1)
    });
    assert.equal(evaluate(wrongOwner).kind, 'abstain');
  }
});

test('Quick Ball hand-cost prompt selects a candidate-present expendable card with bound source provenance', () => {
  const regidrago = pokemon({
    printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
    hp: 280, types: ['Dragon'], subtypes: ['VSTAR']
  });
  const candidateHand = [
    'Mysterious Treasure FLI 113',
    'Mysterious Treasure FLI 113',
    'Psychic Energy MEE 13',
    'Dialga-GX UPR 100',
    'Mimikyu GRI 58'
  ];
  const view = observation(0, {
    opponentActive: regidrago,
    ownHand: candidateHand,
    globalTurn: 3
  });
  const req = cardPrompt(0, view, {
    sourcePrinting: 'Quick Ball FST 237', effectName: 'Quick Ball',
    sourceZone: 'hand',
    printings: candidateHand,
    minimumCount: 1, maximumCount: 1
  });
  assert.equal(req.prompt.source.sourcePrinting, 'Quick Ball FST 237');
  assert.equal(req.prompt.source.effectName, 'Quick Ball');
  assert.equal(req.prompt.source.classification, 'actor-choice');
  assert.equal(req.prompt.source.sourceKind, 'card-effect');
  assert.equal(req.prompt.publicMetadata.sourceZone, 'hand');
  assert.equal(req.observation.opponentPublic.publicHand, null);
  assert.equal(Object.hasOwn(req.observation, 'opponentHand'), false);
  assert.deepEqual(req.prompt.choices.map(choice => choice.printing), candidateHand);
  assert.ok(req.prompt.choices.every(choice =>
    choice.publicMetadata.ownerSeat === 'actor' && choice.publicMetadata.isOwnerVisible === true));
  assert.deepEqual(evaluate(req), { kind: 'select-choices', tokens: ['card-0'] },
    'one duplicate Mysterious Treasure is preferred to Psychic Energy and the Regidrago core pieces');
});

test('Quick Ball deck-search prompt selects a needed candidate Basic from actor-visible deck choices', () => {
  const regidrago = pokemon({
    printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
    hp: 280, types: ['Dragon'], subtypes: ['VSTAR']
  });
  const candidateBasics = [
    'Dialga-GX UPR 100',
    'Mimikyu GRI 58',
    'Shadow Rider Calyrex V CRE 74'
  ];
  const view = observation(0, { opponentActive: regidrago, ownHand: [] });
  const req = cardPrompt(0, view, {
    sourcePrinting: 'Quick Ball FST 237', effectName: 'Quick Ball',
    sourceZone: 'deck',
    printings: candidateBasics,
    minimumCount: 1, maximumCount: 1
  });
  assert.equal(req.prompt.source.sourcePrinting, 'Quick Ball FST 237');
  assert.equal(req.prompt.source.effectName, 'Quick Ball');
  assert.equal(req.prompt.publicMetadata.sourceZone, 'deck');
  assert.equal(req.observation.opponentPublic.publicHand, null);
  assert.deepEqual(req.prompt.choices.map(choice => choice.printing), candidateBasics);
  assert.ok(req.prompt.choices.every(choice =>
    choice.publicMetadata.ownerSeat === 'actor' && choice.publicMetadata.isOwnerVisible === true));
  assert.deepEqual(evaluate(req), { kind: 'select-choices', tokens: ['card-2'] },
    'Shadow Rider V is preferred to the candidate Dialga-GX and Mimikyu basics for this public board');
});


test('candidate decideWithAudit preserves root decisions and covers every native frontier token', () => {
  const req = request(0, observation(0), {
    actions: [
      { token: 'pass', kind: 'pass' },
      { token: 'unscored-stadium', kind: 'use-stadium' }
    ]
  });
  const policy = candidate.createPolicy({
    role: 'candidate', seat: 0, policyVersion: POLICY_VERSION, config: DEFAULT_PROFILE_CONFIG
  });
  const plain = policy.decide(req);
  const audited = policy.decideWithAudit(req);
  assert.deepEqual(audited.decision, plain);
  assert.equal(audited.policyAudit.schema, 'agent6-policy-audit-v1');
  assert.equal(audited.policyAudit.selectionRuleCode, 'ROOT_PASS_FALLBACK');
  assert.deepEqual(audited.policyAudit.selectedTokens, ['pass']);
  assert.deepEqual(audited.policyAudit.evaluations.map(row => row.token), ['pass', 'unscored-stadium']);
  assert.equal(audited.policyAudit.evaluations[0].status, 'rule-selected');
  assert.equal(audited.policyAudit.evaluations[0].score, null);
  assert.equal(audited.policyAudit.evaluations[0].reasonCode, 'PASS_FALLBACK');
  assert.equal(audited.policyAudit.evaluations[1].status, 'not-evaluated');
  protocol.validatePolicyAudit(audited.policyAudit, req, plain, POLICY_VERSION);
});

test('candidate decideWithAudit records actual prompt scores from the decision pass', () => {
  const req = cardPrompt(0, observation(0), {
    printings: ['Shadow Rider Calyrex V CRE', 'Psychic Energy SVE']
  });
  const policy = candidate.createPolicy({
    role: 'candidate', seat: 0, policyVersion: POLICY_VERSION, config: DEFAULT_PROFILE_CONFIG
  });
  const plain = policy.decide(req);
  const audited = policy.decideWithAudit(req);
  assert.deepEqual(audited.decision, plain);
  assert.deepEqual(plain, { kind: 'select-choices', tokens: ['card-0'] });
  assert.equal(audited.policyAudit.selectionRuleCode, 'CARD_COMBINATION_SEARCH_SCORE');
  assert.equal(audited.policyAudit.evaluations.length, 2);
  assert.equal(audited.policyAudit.evaluations[0].status, 'scored');
  assert.equal(audited.policyAudit.evaluations[0].score, 100);
  assert.equal(audited.policyAudit.evaluations[1].status, 'scored');
  assert.equal(audited.policyAudit.evaluations[1].score, 45);
  protocol.validatePolicyAudit(audited.policyAudit, req, plain, POLICY_VERSION);
});

test('candidate rule-selected setup choices carry no fabricated numeric score', () => {
  const req = engineSetupRequest(0, {
    promptType: 'ConfirmPrompt',
    description: 'GO_FIRST',
    choices: [
      { token: 'yes', kind: 'confirm', label: 'Yes' },
      { token: 'no', kind: 'confirm', label: 'No' }
    ],
    publicMetadata: { selectionType: 'confirm' }
  });
  const policy = candidate.createPolicy({
    role: 'candidate', seat: 0, policyVersion: POLICY_VERSION, config: DEFAULT_PROFILE_CONFIG
  });
  const audited = policy.decideWithAudit(req);
  assert.deepEqual(audited.decision, { kind: 'select-choice', token: 'no' });
  const selected = audited.policyAudit.evaluations.find(row => row.token === 'no');
  assert.equal(selected.status, 'rule-selected');
  assert.equal(selected.score, null);
  assert.equal(selected.reasonCode, 'SELECTED_BY_POLICY_RULE');
  protocol.validatePolicyAudit(audited.policyAudit, req, audited.decision, POLICY_VERSION);
});

test('candidate audit contexts remain isolated across policy instances and physical seats', () => {
  for (const profile of PROFILE_CONFIGS) {
    const seat0Policy = candidate.createPolicy({
      role: 'candidate', seat: 0, policyVersion: POLICY_VERSION, config: profile
    });
    const seat1Policy = candidate.createPolicy({
      role: 'candidate', seat: 1, policyVersion: POLICY_VERSION, config: profile
    });
    const makeRequest = (seat, label) => request(seat, observation(seat), {
      requestId: 'audit-isolation-' + profile.profileId + '-' + label,
      actions: [
        { token: label + '-pass', kind: 'pass' },
        { token: label + '-unused', kind: 'use-stadium' }
      ]
    });
    const cases = [
      { policy: seat0Policy, request: makeRequest(0, 'seat0-first'), label: 'seat0-first' },
      { policy: seat1Policy, request: makeRequest(1, 'seat1-middle'), label: 'seat1-middle' },
      { policy: seat0Policy, request: makeRequest(0, 'seat0-last'), label: 'seat0-last' }
    ];
    for (const entry of cases) {
      const result = entry.policy.decideWithAudit(entry.request);
      assert.deepEqual(result.decision, {
        kind: 'select-action', token: entry.label + '-pass'
      });
      assert.equal(result.policyAudit.selectionRuleCode, 'ROOT_PASS_FALLBACK');
      assert.deepEqual(
        result.policyAudit.evaluations.map(row => row.token),
        [entry.label + '-pass', entry.label + '-unused']
      );
      assert.ok(result.policyAudit.evaluations.every(row =>
        row.token.startsWith(entry.label + '-')),
      'audit rows must remain bound to the active policy request');
      protocol.validatePolicyAudit(
        result.policyAudit, entry.request, result.decision, POLICY_VERSION
      );
    }
  }
});

function printed60Fingerprint(deck) {
  const rows = deck.cards.map(row => [
    row.category, row.name, row.count,
    row.printing?.set ?? null, row.printing?.number ?? null, row.printing?.language ?? null
  ]);
  rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return crypto.createHash('sha256').update(JSON.stringify(rows), 'utf8').digest('hex');
}

test('two-profile registry binds the unchanged 60-card sources and printing fingerprints', () => {
  assert.deepEqual(candidate.PROFILE_DECKS, {
    'hood-shield-shadow-rider-v1': '1cc3d2080b40c7a9e0c61297439ba5d1ae34f9211ba9b24fcffffb2786a3e924',
    'lockbridge-shadow-rider-v1': '011cb8481b473c8566935d6835fc9a2a5762e4f09349f23c8284ec19b0cac642'
  });

  const requiredPrintings = [
    ['Trevenant & Dusknoir-GX', 'SMP', '217'],
    ['Mysterious Treasure', 'FLI', '113'],
    ['Psychic Energy', 'MEE', '13'],
    ['Mimikyu', 'GRI', '58']
  ];
  for (const source of PROFILE_SOURCES) {
    const raw = fs.readFileSync(path.resolve(__dirname, '../..', source.path));
    const gitBlobSha = crypto.createHash('sha1')
      .update(`blob ${raw.length}\0`)
      .update(raw)
      .digest('hex');
    assert.equal(gitBlobSha, source.gitBlobSha, source.profileId + ': source list blob changed');

    const deck = JSON.parse(raw.toString('utf8'));
    assert.equal(printed60Fingerprint(deck), candidate.PROFILE_DECKS[source.profileId],
      `${source.profileId} printed-60 fingerprint must bind the complete fixed list`);
    assert.equal(deck.cards.reduce((sum, card) => sum + card.count, 0), 60,
      source.profileId + ': candidate profile is not exactly 60 cards');
    for (const [name, set, number] of requiredPrintings) {
      assert.ok(deck.cards.some(card =>
        card.name === name && card.printing?.set === set && card.printing?.number === number),
      source.profileId + ': missing fixed printing ' + name + ' ' + set + ' ' + number);
    }
  }

  assert.throws(() => candidate.createPolicy({
    role: 'candidate', seat: 0, policyVersion: POLICY_VERSION,
    config: { schema: candidate.PROFILE_SCHEMA, profileId: 'hood-shield-shadow-rider-v1',
      deckSha256: '0'.repeat(64) }
  }), /AGENT46_POLICY_INIT_MISMATCH/);
  assert.throws(() => candidate.createPolicy({
    role: 'candidate', seat: 0, policyVersion: POLICY_VERSION,
    config: { schema: candidate.PROFILE_SCHEMA, profileId: 'unknown-profile',
      deckSha256: '0'.repeat(64) }
  }), /AGENT46_POLICY_INIT_MISMATCH/);
});

test('SMP217 Trevenant is protected through the complete Mysterious Treasure continuation for both profiles and seats', () => {
  const treasure = 'Mysterious Treasure FLI 113';
  const trev = 'Trevenant & Dusknoir-GX SMP 217';
  const psychic = 'Psychic Energy MEE 13';
  const mimikyu = 'Mimikyu GRI 58';

  for (const profile of PROFILE_CONFIGS) {
    for (const seat of [0, 1]) {
      const rootView = observation(seat, { ownHand: [treasure, trev, psychic] });
      const root = request(seat, rootView, {
        actions: [
          { token: 'treasure', kind: 'play-card', actorPrinting: treasure,
            publicMetadata: {} },
          { token: 'pass', kind: 'pass' }
        ]
      });
      assert.deepEqual(evaluate(root, profile), { kind: 'select-action', token: 'treasure' },
        profile.profileId + ' seat ' + seat + ': select the legal Mysterious Treasure root');

      const promptView = observation(seat, { ownHand: [trev, psychic] });
      const prompt = cardPrompt(seat, promptView, {
        sourcePrinting: treasure,
        effectName: 'Mysterious Treasure',
        sourceZone: 'hand',
        printings: [trev, psychic]
      });
      assert.deepEqual(evaluate(prompt, profile), { kind: 'select-choices', tokens: ['card-1'] },
        profile.profileId + ' seat ' + seat + ': preserve SMP217 Trevenant and discard Psychic Energy');

      const negativeView = observation(seat, { ownHand: [trev, mimikyu] });
      const negativePrompt = cardPrompt(seat, negativeView, {
        sourcePrinting: treasure,
        effectName: 'Mysterious Treasure',
        sourceZone: 'hand',
        printings: [trev, mimikyu]
      });
      assert.deepEqual(evaluate(negativePrompt, profile), { kind: 'select-choices', tokens: ['card-1'] },
        profile.profileId + ' seat ' + seat + ': expendable Mimikyu remains a legal discard');
    }
  }
});


test('hashed role-bundle profile options initialize the real worker for both profiles and seats', {
  skip: process.env.AGENT46_DOCKER_PROFILE_INIT !== '1',
  timeout: 180000
}, async () => {
  preflightDockerPolicySandbox({ pull: false });
  const workerSource = path.resolve(__dirname, '../../simulation/evaluation/2026-11/agent49-policy-worker.cjs');
  const protocolSource = path.resolve(__dirname, '../../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');
  const policySource = path.resolve(__dirname, '../../simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs');
  const bundles = [];
  const sessions = [];
  const heldoutResults = [];
  async function recordHeldout(session, profile, seat, label, req, state) {
    try {
      const response = await session.decide(req);
      const audit = response.policyAudit ?? null;
      const evaluations = audit?.evaluations ?? [];
      const retreatEvaluation = evaluations.find(row => row.token === 'retreat-to-trevenant') ?? null;
      const maxGeistEvaluation = evaluations.find(row => row.token === 'max-geist') ?? null;
      heldoutResults.push({
        status: 'ok', label,
        profileId: profile.profileId, deckSha256: profile.deckSha256,
        seat, policyVersion: candidate.POLICY_VERSION,
        requestId: req.requestId, sequence: req.sequence,
        state,
        legalAlternatives: req.actionFrontier.items.map(item => ({
          token: item.token, kind: item.kind
        })),
        decision: response.decision,
        selectedTokens: audit?.selectedTokens ?? null,
        selectionRuleCode: audit?.selectionRuleCode ?? null,
        evaluations,
        retreatEvaluation,
        maxGeistEvaluation,
        policyAudit: audit,
        promptContinuation: 'not-applicable: root action; no follow-up prompt is generated',
        unsupportedPaths: 'none encountered: root-only fixture with no unsupported prompt branch'
      });
    } catch (error) {
      heldoutResults.push({
        status: 'error', label,
        profileId: profile.profileId, deckSha256: profile.deckSha256,
        seat, policyVersion: candidate.POLICY_VERSION,
        requestId: req.requestId, sequence: req.sequence,
        state, error: String(error),
        legalAlternatives: req.actionFrontier.items.map(item => ({
          token: item.token, kind: item.kind
        }))
      });
    }
  }
  try {
    for (const profile of PROFILE_CONFIGS) {
      const sourceRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agent46-two-profile-source-'));
      const sources = [
        [workerSource, 'worker.cjs'],
        [protocolSource, 'agent49-policy-protocol.cjs'],
        [policySource, 'policy.cjs']
      ];
      for (const [sourcePath, relativePath] of sources) {
        fs.copyFileSync(sourcePath, path.join(sourceRoot, relativePath));
      }
      const policyFiles = sources.map(([sourcePath, relativePath]) => {
        const copiedPath = path.join(sourceRoot, relativePath);
        return { sourcePath: copiedPath, relativePath, sha256: sha256(fs.readFileSync(copiedPath)) };
      });
      const bundle = createPolicyBundle({ sourceRoot, policyFiles, policyOptions: profile });
      bundles.push({ sourceRoot, bundle });
      const optionsBytes = fs.readFileSync(path.join(bundle.root, 'policy-options.json'));
      const optionsRow = bundle.manifest.files.find(file => file.path === 'policy-options.json');
      assert.ok(optionsRow, 'role-only bundle must manifest policy-options.json');
      assert.equal(optionsRow.sha256, sha256(optionsBytes));
      assert.deepEqual(JSON.parse(optionsBytes.toString('utf8')), profile);
      for (const seat of [0, 1]) {
        const session = await createDockerPolicySession({
          bundle, role: 'candidate', seat, policyVersion: candidate.POLICY_VERSION,
          permissionModel: true, workerTimeoutMs: 30000, requestTimeoutMs: 10000
        });
        sessions.push(session);
        assert.deepEqual(session.init.config, {},
          'profile identity must not be caller-controlled on the init wire');
        assert.equal(JSON.stringify(session.init).includes(profile.profileId), false);
        assert.equal(session.ready.bundleSha256, bundle.bundleSha256);
        assert.equal(session.ready.policyVersion, candidate.POLICY_VERSION);
        const passRequest = request(seat, observation(seat), {
          actions: [{ token: 'pass', kind: 'pass' }]
        });
        const response = await session.decide(passRequest);
        assert.deepEqual(response.decision, { kind: 'select-action', token: 'pass' });

        // Held-out dominance challenge. The exact card pool gives Shadow Rider
        // VMAX a two-Energy retreat cost and Trevenant & Dusknoir-GX a three-
        // Psychic Night Watch. Both attacks are payable; the free retreat is
        // legal but strictly worse than the Active's 250-damage Max Geist.
        const regidrago = pokemon({
          printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
          hp: 280, types: ['Dragon'], subtypes: ['VSTAR']
        });
        const trevenant = pokemon({
          printing: 'Trevenant & Dusknoir-GX SM217',
          name: 'Trevenant & Dusknoir-GX', hp: 270,
          subtypes: ['Basic', 'TAG TEAM', 'GX'],
          energies: Array(3).fill('Psychic Energy SVE'),
          attacks: [attack('Night Watch', ['Psychic', 'Psychic', 'Psychic'], 150, {
            text: "Choose 2 random cards from your opponent's hand. Your opponent reveals those cards and shuffles them into their deck."
          })]
        });
        trevenant.printed.retreatCost = ['Colorless', 'Colorless', 'Colorless'];
        const shadowRider = (energyCount, withFloatStone = true) => {
          const card = pokemon({
            printing: 'Shadow Rider Calyrex VMAX CRE',
            name: 'Shadow Rider Calyrex VMAX', hp: 320,
            subtypes: ['VMAX'],
            energies: Array(energyCount).fill('Psychic Energy SVE'),
            tools: withFloatStone ? ['Float Stone BKT'] : [],
            attacks: [attack('Max Geist', ['Colorless', 'Colorless', 'Colorless'], '10+', {
              text: 'This attack does 30 more damage for each Psychic Energy attached to all of your Pokémon.'
            })],
            abilities: ['Underworld Door'], suppression: false
          });
          card.printed.retreatCost = ['Colorless', 'Colorless'];
          return card;
        };
        const retreatAction = {
          token: 'retreat-to-trevenant', kind: 'retreat',
          targetPrinting: trevenant.printing,
          publicMetadata: { benchIndex: 0 }
        };
        const retreatFrontier = [
          retreatAction,
          { token: 'max-geist', kind: 'attack',
            actorPrinting: 'Shadow Rider Calyrex VMAX CRE',
            attackName: 'Max Geist',
            publicMetadata: { attackCostPayable: true } },
          { token: 'pass', kind: 'pass' }
        ];
        const beneficialFrontier = [retreatAction, { token: 'pass', kind: 'pass' }];

        const dominatedRequest = request(seat, observation(seat, {
          active: shadowRider(5), bench: [trevenant],
          opponentActive: regidrago, opponentHandCount: 0
        }), {
          sequence: 2,
          requestId: 'heldout-dominated-' + profile.profileId + '-' + seat,
          actions: retreatFrontier
        });
        await recordHeldout(session, profile, seat, 'dominated', dominatedRequest, {
          active: 'Shadow Rider Calyrex VMAX', activePsychicEnergy: 5,
          floatStone: true, bench: 'Trevenant & Dusknoir-GX',
          benchPsychicEnergy: 3, opponent: 'Regidrago VSTAR',
          opponentHp: 280, opponentDamage: 0, opponentEnergy: 0,
          opponentHandCount: 0, opponentWeakness: [],
          maxGeistDamage: 250, nightWatchDamage: 150
        });

        // Negative control: retreat remains legal but costs two Energy
        // because Float Stone is absent. With Max Geist still payable and
        // stronger, the worker should not spend two Energy to take Night Watch.
        const paidRetreatFrontier = [
          {
            token: 'retreat-to-trevenant', kind: 'retreat',
            targetPrinting: trevenant.printing,
            publicMetadata: { benchIndex: 0, freeRetreat: false, retreatEnergyCost: 2 }
          },
          ...retreatFrontier.slice(1)
        ];
        const paidRetreatRequest = request(seat, observation(seat, {
          active: shadowRider(5, false), bench: [trevenant],
          opponentActive: regidrago, opponentHandCount: 0
        }), {
          sequence: 3,
          requestId: 'heldout-paid-retreat-' + profile.profileId + '-' + seat,
          actions: paidRetreatFrontier
        });
        await recordHeldout(session, profile, seat, 'paid-retreat', paidRetreatRequest, {
          active: 'Shadow Rider Calyrex VMAX', activePsychicEnergy: 5,
          floatStone: false, printedRetreatCost: 2, retreatEnergyCost: 2,
          bench: 'Trevenant & Dusknoir-GX', benchPsychicEnergy: 3,
          maxGeistDamage: 250, nightWatchDamage: 150
        });

        // Positive control: Float Stone enables a genuinely beneficial
        // retreat when Max Geist is unpayable and Night Watch is payable.
        const beneficialRetreatRequest = request(seat, observation(seat, {
          active: shadowRider(0), bench: [trevenant],
          opponentActive: regidrago, opponentHandCount: 0
        }), {
          sequence: 4,
          requestId: 'heldout-beneficial-retreat-' + profile.profileId + '-' + seat,
          actions: beneficialFrontier
        });
        await recordHeldout(session, profile, seat, 'beneficial-retreat', beneficialRetreatRequest, {
          active: 'Shadow Rider Calyrex VMAX', activePsychicEnergy: 0,
          floatStone: true, bench: 'Trevenant & Dusknoir-GX',
          benchPsychicEnergy: 3, maxGeistPayable: false,
          nightWatchPayable: true
        });

        const receipt = await session.close();
        assert.equal(receipt.processClosed, true);
        assert.equal(receipt.containerRemoved, true);
      }
    }
  } finally {
    for (const session of sessions) {
      try { await session.abort(); } catch {}
    }
    for (const entry of bundles) {
      try { cleanupPolicyBundle(entry.bundle); } catch {}
      try { fs.rmSync(entry.sourceRoot, { recursive: true, force: true }); } catch {}
    }
  }

  const expectedTokens = {
    dominated: 'max-geist',
    'paid-retreat': 'max-geist',
    'beneficial-retreat': 'retreat-to-trevenant'
  };
  const expectedRules = {
    dominated: 'ROOT_ATTACK_SCORE',
    'paid-retreat': 'ROOT_ATTACK_SCORE',
    'beneficial-retreat': 'ROOT_RETREAT_ATTACK_IMPROVEMENT'
  };
  const failures = heldoutResults.filter(row =>
    row.status !== 'ok' ||
    row.decision?.token !== expectedTokens[row.label] ||
    row.selectionRuleCode !== expectedRules[row.label] ||
    (row.label === 'dominated' &&
      (!row.retreatEvaluation || row.retreatEvaluation.status !== 'scored' ||
       !row.maxGeistEvaluation || row.maxGeistEvaluation.status !== 'scored'))
  );
  process.stdout.write('AGENT17_HELDOUT_RETREAT_RESULTS ' +
    JSON.stringify(heldoutResults) + '\n');
  assert.equal(heldoutResults.length, 12,
    'all 3 cases must run for both profiles × both seats: ' +
    JSON.stringify(heldoutResults));
  assert.deepEqual(failures, [],
    'held-out actual-worker decisions must match the expected legal choices: ' +
    JSON.stringify(heldoutResults, null, 2));
});



// Both executable candidate modules must use the deck's central draw and
// acceleration engine, in both seats and with both immutable profile configs.
const underworldLegacy = require('../../simulation/evaluation/2026-11/agent46-candidate-policy.cjs');

function underworldDecisions(req, expected) {
  const implementations = [
    { module: underworldLegacy, config: {} },
    ...PROFILE_CONFIGS.map(config => ({ module: candidate, config }))
  ];
  for (const { module, config } of implementations) {
    const policyVersion = module.POLICY_VERSION;
    const initialized = { ...init(req.seat, 'candidate', config), policyVersion };
    const validated = protocol.validateRequest(req, initialized, 1, new Set());
    const policy = module.createPolicy({ role: 'candidate', seat: req.seat, policyVersion, config });
    const direct = policy.decide(req);
    const audited = policy.decideWithAudit(req);
    assert.deepEqual(direct, expected, policyVersion);
    assert.deepEqual(audited.decision, direct);
    protocol.validateDecision(direct, validated.prompt, validated.actionTokens);
    protocol.validatePolicyAudit(audited.policyAudit, req, direct, policyVersion);
  }
}

function underworldFixture(energyCount = 3, suppression = false) {
  const active = pokemon({
    printing: 'Shadow Rider Calyrex VMAX CRE', name: 'Shadow Rider Calyrex VMAX',
    hp: 320, subtypes: ['VMAX'], energies: Array(energyCount).fill('Psychic Energy SVE'),
    abilities: ['Underworld Door'], suppression,
    attacks: [attack('Max Geist', ['Colorless','Colorless','Colorless'], '10+')]
  });
  const bench = pokemon({
    printing: 'Shadow Rider Calyrex V CRE', name: 'Shadow Rider Calyrex V',
    attacks: [attack('Shadow Mist',['Psychic'],10)]
  });
  const opponent = pokemon({
    printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR', hp: 280, types: ['Dragon']
  });
  const door = { token: 'door', kind: 'use-ability', actorPrinting: active.printing,
    publicMetadata: { abilityName: 'Underworld Door', sourceZone: 'active', sourceSeat: 'actor' } };
  const max = { token: 'max-geist', kind: 'attack', actorPrinting: active.printing,
    attackName: 'Max Geist', publicMetadata: { attackCostPayable: true } };
  const attachBench = { token: 'attach-bench', kind: 'play-card', actorPrinting: 'Psychic Energy SVE',
    targetPrinting: bench.printing, publicMetadata: { cardType: 'energy', handIndex:0, targetSeat: 'actor',
      targetZone: 'bench', targetIndex: 0, isOwnerVisible:true } };
  const attachActive = { token: 'attach-active', kind: 'play-card', actorPrinting: 'Psychic Energy SVE',
    targetPrinting: active.printing, publicMetadata: { cardType: 'energy', handIndex:0, targetSeat: 'actor',
      targetZone: 'active', isOwnerVisible:true } };
  return { active, bench, opponent, door, max, attachBench, attachActive, pass: { token: 'pass', kind: 'pass' } };
}

test('Underworld Door root precedes manual Bench attachment and ordinary attack in both candidate workers', () => {
  for (const seat of [0,1]) {
    const f = underworldFixture();
    const view = observation(seat, { active:f.active, bench:[f.bench], opponentActive:f.opponent,
      ownHand:['Psychic Energy SVE'] });
    underworldDecisions(request(seat,view,{actions:[f.attachBench,f.max,f.door,f.pass]}),
      { kind:'select-action', token:'door' });
  }
});

test('Underworld Door root reserves the last held Psychic for estimated immediate Active KO', () => {
  for (const seat of [0,1]) {
    const f = underworldFixture(2);
    f.opponent.damage = 180; // 100 HP remains; Max Geist reaches 100 after the manual attachment.
    const view = observation(seat,{active:f.active,bench:[f.bench],opponentActive:f.opponent,
      ownHand:['Psychic Energy SVE']});
    underworldDecisions(request(seat,view,{actions:[f.door,f.attachActive,f.pass]}),
      {kind:'select-action',token:'attach-active'});
    const two=observation(seat,{active:f.active,bench:[f.bench],opponentActive:f.opponent,
      ownHand:['Psychic Energy SVE','Psychic Energy SVE']});
    underworldDecisions(request(seat,two,{actions:[f.door,f.attachActive,f.pass]}),
      {kind:'select-action',token:'door'});
  }
});

test('Underworld Door root does not spend the last two deck cards or use a suppressed source', () => {
  for (const seat of [0,1]) {
    for (const reason of ['deck','suppression','no-energy','no-psychic-bench']) {
      const f = underworldFixture(3,reason==='suppression');
      if(reason==='no-psychic-bench') f.bench.printed.types=['Dragon'];
      const view=observation(seat,{active:f.active,bench:[f.bench],opponentActive:f.opponent,
        ownHand:reason==='no-energy'?[]:['Psychic Energy SVE']});
      if(reason==='deck')view.ownPublic.deckCount=2;
      underworldDecisions(request(seat,view,{actions:[f.door,f.max,f.pass]}),
        {kind:'select-action',token:'max-geist'});
    }
  }
});

function underworldPromptRequest(seat,view,indices,{cancel=false,source='Underworld Door'}={}) {
  const energyPrinting='Psychic Energy SVE';
  const choices=indices.map(index=>({
    token:'attach-bench-'+index,kind:'energy',printing:energyPrinting,
    label:'Attach '+energyPrinting+' to Bench '+(index+1)+': '+view.ownPublic.bench[index].printing,
    publicMetadata:{sourceZone:'hand',ownerSeat:'actor',isOwnerVisible:true,
      energyType:'BASIC',zone:'bench',benchIndex:index,choiceIndex:index,selectedCount:1}
  }));
  if(cancel)choices.push({token:'cancel',kind:'cancel',label:'Cancel selection'});
  const prompt={schema:protocol.PROMPT_SCHEMA,actingSeat:seat,promptType:'AttachEnergyPrompt',description:null,
    source:{classification:'actor-choice',sourceKind:'card-effect',
      sourcePrinting:'Shadow Rider Calyrex VMAX CRE',effectName:source},
    choices,publicMetadata:{selectionType:'energy-attachment',count:choices.length,
      minimumCount:1,maximumCount:1,allowCancel:cancel,sourceZone:'hand',ownerSeat:'actor',
      isOwnerVisible:true,energyType:'BASIC',zone:'bench'}};
  return request(seat,{...view,decisionKind:'owner-prompt',pendingPromptType:'AttachEnergyPrompt'},
    {prompt,actions:[]});
}

test('Underworld Door native energy pair funds an unfunded same-print VMAX by exact Bench index', () => {
  for(const seat of [0,1]){
    const f=underworldFixture();
    const funded=underworldFixture(3).active;
    const unfunded=underworldFixture(2).active;
    const view=observation(seat,{active:f.active,bench:[funded,unfunded],opponentActive:f.opponent,
      ownHand:['Psychic Energy SVE']});
    underworldDecisions(underworldPromptRequest(seat,view,[0,1]),
      {kind:'select-choice',token:'attach-bench-1'});
  }
});

test('Underworld Door native legal pair can use dynamically typed recipient; cancel only when no pair', () => {
  for(const seat of [0,1]){
    const f=underworldFixture();
    f.bench.printed.types=['Dragon']; // The host's dynamic type evaluator admitted this pair.
    const view=observation(seat,{active:f.active,bench:[f.bench],opponentActive:f.opponent,
      ownHand:['Psychic Energy SVE']});
    underworldDecisions(underworldPromptRequest(seat,view,[0],{cancel:true}),
      {kind:'select-choice',token:'attach-bench-0'});
    underworldDecisions(underworldPromptRequest(seat,view,[],{cancel:true}),
      {kind:'select-choice',token:'cancel'});
    underworldDecisions(underworldPromptRequest(seat,view,[0],{source:'Unrelated ability'}),
      {kind:'abstain',reasonCode:'UNSUPPORTED_PROMPT_TYPE'});
  }
});

test('Shadow Rider development plays a second Basic but not a third, in both workers', () => {
  for (const seat of [0,1]) {
    const f=underworldFixture();
    const neutral=pokemon({printing:'Snorlax PGO',name:'Snorlax',hp:150,types:['Colorless']});
    const p={token:'basic',kind:'play-card',actorPrinting:f.bench.printing,
      publicMetadata:{cardType:'pokemon',handIndex:0,targetSeat:'actor',targetZone:'bench',targetIndex:0,isOwnerVisible:true}};
    const v=observation(seat,{active:f.active,opponentActive:neutral,ownHand:[f.bench.printing]});
    underworldDecisions(request(seat,v,{actions:[p,f.max,f.pass]}),{kind:'select-action',token:'basic'});
    const two=observation(seat,{active:f.active,bench:[f.bench],opponentActive:neutral,ownHand:[f.bench.printing]});
    underworldDecisions(request(seat,two,{actions:[p,f.max,f.pass]}),{kind:'select-action',token:'max-geist'});
  }
});

test('Shadow Rider development searches a missing second Basic and a second VMAX, but not redundant evolution', () => {
  for (const seat of [0,1]) {
    const f=underworldFixture();
    const neutral=pokemon({printing:'Snorlax PGO',name:'Snorlax',hp:150,types:['Colorless']});
    const v=observation(seat,{active:f.active,opponentActive:neutral});
    underworldDecisions(cardPrompt(seat,v,{sourcePrinting:'Fog Crystal CRE',effectName:'Fog Crystal',
      printings:[f.bench.printing,'Psychic Energy SVE']}),{kind:'select-choices',tokens:['card-0']});
    const two=observation(seat,{active:f.active,bench:[f.bench],opponentActive:neutral});
    underworldDecisions(cardPrompt(seat,two,{printings:[f.active.printing,'Psychic Energy SVE']}),{kind:'select-choices',tokens:['card-0']});
    const held=observation(seat,{active:f.active,bench:[f.bench],opponentActive:neutral,ownHand:[f.active.printing]});
    underworldDecisions(cardPrompt(seat,held,{printings:[f.active.printing,'Psychic Energy SVE']}),{kind:'select-choices',tokens:['card-1']});
    const evolved=observation(seat,{active:f.active,bench:[f.active],opponentActive:neutral});
    underworldDecisions(cardPrompt(seat,evolved,{printings:[f.active.printing,'Psychic Energy SVE']}),{kind:'select-choices',tokens:['card-1']});
  }
});

test('Shadow Rider development starts a search root for a needed second VMAX', () => {
  for (const seat of [0,1]) {
    const f=underworldFixture();
    const neutral=pokemon({printing:'Snorlax PGO',name:'Snorlax',hp:150,types:['Colorless']});
    const v=observation(seat,{active:f.active,bench:[f.bench],opponentActive:neutral,
      ownHand:['Mysterious Treasure FLI','Psychic Energy SVE']});
    const treasure={token:'treasure',kind:'play-card',actorPrinting:'Mysterious Treasure FLI',publicMetadata:{handIndex:0}};
    underworldDecisions(request(seat,v,{actions:[treasure,f.max,f.pass]}),{kind:'select-action',token:'treasure'});
  }
});

test('native enum observation enables Underworld Door and numeric attack-cost funding',()=>{
  for(const seat of [0,1]){
    const f=underworldFixture(2);
    f.active.printed.types=[5];f.active.printed.stage=5;f.active.attacks[0].cost=[9,9,9];
    f.bench.printed.types=[5];f.bench.printed.stage=2;f.bench.attacks[0].cost=[5];
    f.opponent.printed.types=[11];
    f.opponent.damage=180;
    const v=observation(seat,{active:f.active,bench:[f.bench],opponentActive:f.opponent,ownHand:['Psychic Energy SVE']});
    underworldDecisions(request(seat,v,{actions:[f.door,f.attachActive,f.pass]}),{kind:'select-action',token:'attach-active'});
    v.ownHand.push('Psychic Energy SVE');v.ownPublic.handCount++;
    underworldDecisions(request(seat,v,{actions:[f.door,f.attachActive,f.pass]}),{kind:'select-action',token:'door'});
  }
});
test('native Radiant Eternatus source confirmation uses post-placement open slots',()=>{
  for(const seat of [0,1]){
    const f=underworldFixture();
    const radiant=pokemon({printing:'Radiant Eternatus CRZ',name:'Radiant Eternatus',types:[11],abilities:['Climactic Gate']});
    const v=observation(seat,{active:f.bench,bench:[radiant],opponentActive:f.opponent,ownHand:[]});
    const prompt={schema:protocol.PROMPT_SCHEMA,actingSeat:seat,promptType:'ConfirmPrompt',description:'WANT_TO_USE_ABILITY',
      source:{classification:'actor-choice',sourceKind:'card-effect',sourcePrinting:radiant.printing,effectName:'Radiant Eternatus'},
      choices:[{token:'yes',kind:'confirm',label:'Yes'},{token:'no',kind:'confirm',label:'No'}],
      publicMetadata:{selectionType:'confirm'}};
    underworldDecisions(request(seat,{...v,decisionKind:'owner-prompt',pendingPromptType:'ConfirmPrompt'},{prompt,actions:[]}),{kind:'select-choice',token:'yes'});
    v.ownPublic.deckCount=0;
    underworldDecisions(request(seat,{...v,decisionKind:'owner-prompt',pendingPromptType:'ConfirmPrompt'},{prompt,actions:[]}),{kind:'select-choice',token:'no'});
  }
});
test('native Trevenant opening can manually fund Night Watch rather than pass',()=>{
  for(const seat of [0,1]){
    const f=underworldFixture();
    const trev=pokemon({printing:'Trevenant & Dusknoir-GX SMP',name:'Trevenant & Dusknoir-GX',
      hp:270,types:[5],attacks:[attack('Night Watch',[5,5,5],150),attack('Pale Moon-GX',[5,9],0)]});
    const v=observation(seat,{active:trev,opponentActive:f.opponent,ownHand:['Psychic Energy SVE']});
    const attach={...f.attachActive,targetPrinting:trev.printing};
    underworldDecisions(request(seat,v,{actions:[attach,f.pass]}),{kind:'select-action',token:attach.token});
  }
});


// Agent17: candidate-defense/copy history regression panel. These are
// protocol-validated policy decisions, not native-game outcomes.
test('both candidate workers respect defender-local Safeguard and real Copycat receipt flags', () => {
  const legacy = require('../../simulation/evaluation/2026-11/agent46-candidate-policy.cjs');
  const implementations = [
    { module: legacy, config: {} },
    ...PROFILE_CONFIGS.map(config => ({ module: candidate, config }))
  ];
  const pass = { token: 'pass', kind: 'pass' };
  const makeAttack = (slot, name, token) => ({
    token, kind: 'attack', actorPrinting: slot.printing, attackName: name,
    publicMetadata: { attackCostPayable: true }
  });
  const retreat = slot => ({ token: 'retreat', kind: 'retreat',
    targetPrinting: slot.printing, publicMetadata: { benchIndex: 0 } });
  const vmax = pokemon({ printing: 'Shadow Rider Calyrex VMAX CRE',
    name: 'Shadow Rider Calyrex VMAX', hp: 320, subtypes: ['VMAX'],
    energies: Array(5).fill('Psychic Energy SVE'), tools: ['Float Stone BKT'],
    attacks: [attack('Max Geist', ['Colorless','Colorless','Colorless'], '10+')] });
  const trevenant = pokemon({ printing: 'Trevenant & Dusknoir-GX SMP',
    name: 'Trevenant & Dusknoir-GX', hp: 270, subtypes: ['Basic','GX','TAG TEAM'],
    energies: Array(3).fill('Psychic Energy SVE'),
    attacks: [attack('Night Watch', ['Psychic','Psychic','Psychic'], '150')] });
  const mimikyu = pokemon({ printing: 'Mimikyu GRI', name: 'Mimikyu', hp: 70,
    energies: Array(2).fill('Psychic Energy SVE'), tools: ['Float Stone BKT'],
    attacks: [attack('Copycat', ['Psychic','Colorless'], null)] });
  const safeguard = suppression => pokemon({ printing: 'Mimikyu PAL', name: 'Mimikyu', hp: 70,
    abilities: ['Safeguard'], suppression,
    attacks: [attack('Ghost Eye', ['Psychic','Colorless'], null)] });
  const snorlax = pokemon({ printing: 'Snorlax PGO', name: 'Snorlax',
    hp: 150, types: ['Colorless'] });
  const drago = pokemon({ printing: 'Regidrago VSTAR SIT', name: 'Regidrago VSTAR',
    hp: 280, types: ['Dragon'], subtypes: ['VSTAR'] });
  const apex = { turn: 2, sourcePrinting: 'Regidrago VSTAR SIT',
    attackName: 'Apex Dragon', gxAttack: false, copycatAttack: true };
  const ghost = { turn: 2, sourcePrinting: 'Mimikyu PAL',
    attackName: 'Ghost Eye', gxAttack: false, copycatAttack: false };
  function makeReceipt(view, event) {
    const row = slot => slot === null ? null : { printing: slot.printing,
      movedFromBenchToActiveThisTurn: null, knownAbilityUse: [] };
    return { version: protocol.EVENT_RECEIPT_VERSION, actorSeat: view.actorSeat,
      turn: view.globalTurn, ownerActive: row(view.ownPublic.active),
      ownerBench: view.ownPublic.bench.map(row),
      priorOpponentTurnKO: { any: false, byAttack: false },
      opponentLastTurnAttack: null, opponentLastTurnTurn: event.turn,
      opponentLastTurnAttacks: [event], opponentCopycatChoices: [event],
      mimikyuCopycatCompatible: view.ownPublic.active?.attacks.some(a => a.name === 'Copycat') ?? false };
  }
  for (const { module, config } of implementations) {
    for (const seat of [0,1]) {
      const policy = module.createPolicy({ role: 'candidate', seat,
        policyVersion: module.POLICY_VERSION, config });
      function decide(view, actions, event = null, prompt = null) {
        const receipt = event === null ? null : makeReceipt(view, event);
        const req = request(seat, view, { actions, receipt, prompt });
        const initialized = { ...init(seat, 'candidate', config), policyVersion: module.POLICY_VERSION };
        const validated = protocol.validateRequest(req, initialized, 1, new Set());
        const answer = policy.decide(req);
        protocol.validateDecision(answer, validated.prompt, validated.actionTokens);
        return answer.token ?? answer.reasonCode;
      }
      const root = (active, opponentActive, extra={}) => observation(seat, { active, opponentActive, ...extra });
      const max = makeAttack(vmax, 'Max Geist', 'max');
      const night = makeAttack(trevenant, 'Night Watch', 'night');
      const copy = makeAttack(mimikyu, 'Copycat', 'copy');
      assert.equal(decide(root(vmax, safeguard(false)), [max, pass]), 'pass');
      assert.equal(decide(root(vmax, safeguard(null)), [max, pass]), 'pass');
      assert.equal(decide(root(vmax, safeguard(true)), [max, pass]), 'max');
      assert.equal(decide(root(vmax, snorlax, { opponentBench: [safeguard(false)] }), [max, pass]), 'max');
      assert.equal(decide(root(trevenant, safeguard(false)), [night, pass]), 'night');
      assert.equal(decide(root(vmax, safeguard(false), { bench: [trevenant] }), [max, retreat(trevenant), pass]), 'retreat');
      assert.equal(decide(root(vmax, safeguard(true), { bench: [trevenant] }), [max, retreat(trevenant), pass]), 'max');
      const ownDiscard = ['Dialga-GX UPR'];
      assert.equal(decide(root(mimikyu, snorlax, { ownDiscard }), [copy, pass], apex), 'copy');
      assert.equal(decide(root(mimikyu, drago, { ownDiscard }), [copy, pass], apex), 'copy');
      assert.equal(decide(root(mimikyu, snorlax, { ownDiscard, bench: [vmax] }), [copy, retreat(vmax), pass], apex), 'copy');
      assert.equal(decide(root(vmax, snorlax, { ownDiscard, bench: [mimikyu] }), [max, retreat(mimikyu), pass], apex), 'retreat');
      assert.equal(decide(root(mimikyu, snorlax, { ownDiscard }), [copy, pass]), 'pass');
      assert.equal(decide(root(mimikyu, snorlax, { ownDiscard: ['Dialga-GX FLI'] }), [copy, pass], apex), 'pass');
      const spent = root(mimikyu, snorlax, { ownDiscard });
      spent.ownPublic.publicTurnRestrictions.gxUsed = true;
      assert.equal(decide(spent, [copy, pass], apex), 'pass');
      assert.equal(decide(root(mimikyu, safeguard(false)), [copy, pass], ghost), 'copy');
      assert.equal(decide(root(mimikyu, snorlax), [copy, pass], ghost), 'pass');
      const promptView = (target, discard=[]) => observation(seat, { active: mimikyu,
        opponentActive: target, ownDiscard: discard, decisionKind: 'owner-prompt',
        promptType: 'ChooseAttackPrompt' });
      const choice = (token, printing, sourceAttack, ownerSeat='actor', sourceZone='discard', choiceIndex=0) =>
        ({ token, kind:'attack', label: printing+' — '+sourceAttack, printing,
          publicMetadata:{ choiceIndex, sourceAttack, sourceZone, ownerSeat, isOwnerVisible:true } });
      const prompt = (event, choices) => ({ schema:protocol.PROMPT_SCHEMA, actingSeat:seat,
        promptType:'ChooseAttackPrompt', description:'CHOOSE_ATTACK_TO_COPY',
        source:{ classification:'actor-choice', sourceKind:'card-effect', sourcePrinting:'Mimikyu GRI',
          effectName:'Copycat', copiedSourcePrinting:event.sourcePrinting, copiedAttackName:event.attackName },
        choices, publicMetadata:{count:choices.length, allowCancel:false, selectionType:'attack'} });
      const ghostPrompt = prompt(ghost, [choice('ghost','Mimikyu PAL','Ghost Eye','opponent','board')]);
      assert.equal(decide(promptView(safeguard(false)), [], ghost, ghostPrompt), 'ghost');
      const nested = prompt(apex, [choice('beam','Radiant Eternatus CRZ','Power Beam'),
        choice('timeless','Dialga-GX UPR','Timeless-GX','actor','discard',1)]);
      assert.equal(decide(promptView(snorlax,['Dialga-GX UPR','Radiant Eternatus CRZ']), [], apex, nested), 'timeless');
      // Keep genuine raw copycatAttack=true metadata on Apex Dragon.
      const copyView = root(mimikyu, snorlax, { ownDiscard });
      const valid = makeReceipt(copyView, apex);
      protocol.validatePublicEventReceipt(valid, copyView);
      const gx = { ...apex, sourcePrinting: 'Dedenne-GX UNB', attackName: 'Tingly Return-GX',
        gxAttack: false, copycatAttack: false };
      assert.throws(() => protocol.validatePublicEventReceipt({ ...valid,
        opponentLastTurnAttacks:[gx], opponentCopycatChoices:[gx] }, copyView), /INELIGIBLE_COPYCAT_ATTACK/);
      const self = { ...apex, sourcePrinting:'Mimikyu GRI', attackName:'Copycat' };
      assert.throws(() => protocol.validatePublicEventReceipt({ ...valid,
        opponentLastTurnAttacks:[self], opponentCopycatChoices:[self] }, copyView), /INELIGIBLE_COPYCAT_ATTACK/);
      assert.throws(() => protocol.validatePublicEventReceipt({ ...valid,
        opponentLastTurnAttacks:[apex,gx] }, copyView), /STALE_SINGLE_COPYCAT_CHOICE/);
    }
  }
});

for(const config of PROFILE_CONFIGS)for(const seat of [0,1])test('Wonder Tag accepts free native entry search and preserves future Supporter access '+config.profileId+' seat '+seat,()=>{
  const base=observation(seat,{active:pokemon({printing:'Marshadow UNB',name:'Marshadow'}),bench:[pokemon({printing:'Tapu Lele-GX GRI',name:'Tapu Lele-GX',abilities:['Wonder Tag'],subtypes:['Basic','GX']})],ownHand:['Iono PAL','Psychic Energy SVE','Float Stone BKT','Forest Seal Stone SIT','Unfair Stamp TWM']});
  const prompt={schema:protocol.PROMPT_SCHEMA,actingSeat:seat,promptType:'ConfirmPrompt',description:null,
    source:{classification:'actor-choice',sourceKind:'card-effect',sourcePrinting:'Tapu Lele-GX GRI',effectName:'Tapu Lele-GX'},
    choices:[{token:'yes',kind:'confirm',label:'Yes'},{token:'no',kind:'confirm',label:'No'}],
    publicMetadata:{selectionType:'confirm'}};
  const view={...base,decisionKind:'owner-prompt',pendingPromptType:'ConfirmPrompt'};
  assert.equal(evaluate(request(seat,view,{prompt,actions:[]}),config).token,'yes');
  const empty={...view,ownPublic:{...view.ownPublic,deckCount:0}};
  assert.equal(evaluate(request(seat,empty,{prompt,actions:[]}),config).token,'no');
  const future=cardPrompt(seat,base,{sourcePrinting:'Tapu Lele-GX GRI',effectName:'Tapu Lele-GX',printings:['Iono PAL','Guzma BUS'],minimumCount:0});
  assert.deepEqual(evaluate(future,config).tokens,['card-1']);
});


// Native developmental run 46558266529 stopped at this ordinary engine
// transition in both seats. Cover single and multi-Prize KOs, opaque slots,
// noncanonical frontier order, and rejection outside the attack phase.
test('native engine KO prize selection continues both candidate workers', () => {
  for (const seat of [0,1]) for (const requiredCount of [1,2,3]) {
    const choices = [2,0,1].map(selectionIndex => ({
      kind:'prize', token:'prize-'+selectionIndex,
      label:'Your Prize slot '+(selectionIndex+1),
      publicMetadata:{selectionIndex, selectedCount:1, sourceZone:'prizes',
        ownerSeat:'actor', isOwnerVisible:false, requiredCount}
    }));
    const publicMetadata={count:3, requiredCount, allowCancel:false, isSecret:false,
      sourceZone:'prizes', ownerSeat:'actor', isOwnerVisible:false, selectionType:'prize-slots'};
    const make = extra => engineSetupRequest(seat,{
      promptType:'ChoosePrizePrompt', description:'CHOOSE_PRIZE_CARD',
      choices, publicMetadata, phase:3, ...extra
    });
    underworldDecisions(make({}),{kind:'select-choices',
      tokens:Array.from({length:requiredCount},(_,i)=>'prize-'+i)});
    underworldDecisions(make({phase:1}),{kind:'abstain',reasonCode:'UNSUPPORTED_PRIZE_SELECTION'});
    underworldDecisions(make({effectName:'NOT_CHOOSE_PRIZE_CARD'}),{kind:'abstain',reasonCode:'UNSUPPORTED_PRIZE_SELECTION'});
  }
});


test('native legal retreat advances a funded VMAX despite unknown Skyliner suppression',()=>{
  for(const seat of [0,1]){
    const latias=pokemon({printing:'Latias ex SSP',name:'Latias ex',hp:210,
      abilities:['Skyliner'],suppression:null,energies:['Psychic Energy SVE'],
      attacks:[attack('Eon Blade',['Psychic','Colorless'],200)]});
    latias.printed.retreatCost=['Colorless'];
    const vmax=pokemon({printing:'Shadow Rider Calyrex VMAX CRE',name:'Shadow Rider Calyrex VMAX',
      hp:320,subtypes:['VMAX'],energies:Array(3).fill('Psychic Energy SVE'),
      attacks:[attack('Max Geist',['Colorless','Colorless','Colorless'],'10+')]});
    const retreat={token:'retreat-vmax',kind:'retreat',targetPrinting:vmax.printing,
      publicMetadata:{benchIndex:0}};
    const actions=[retreat,{token:'pass',kind:'pass'}];
    const make=hp=>request(seat,observation(seat,{active:latias,bench:[vmax],
      opponentActive:pokemon({printing:'Marshadow UNB',name:'Marshadow',hp})}),{actions});
    underworldDecisions(make(80),{kind:'select-action',token:'retreat-vmax'});
    // If even one Energy paid would make the attack nonlethal, preserve it.
    underworldDecisions(make(120),{kind:'select-action',token:'pass'});
  }
});


test('forced engine promotion chooses the powered VMAX over an unfunded Bench',()=>{
  for(const seat of [0,1]){
    const vmax=energy=>pokemon({printing:'Shadow Rider Calyrex VMAX CRE',name:'Shadow Rider Calyrex VMAX',
      hp:320,subtypes:['VMAX'],energies:Array(energy).fill('Psychic Energy SVE'),
      attacks:[attack('Max Geist',['Colorless','Colorless','Colorless'],'10+')]});
    const opponent=pokemon({printing:'Latias ex SSP',name:'Latias ex',hp:210,damage:150});
    const choices=[0,1].map(benchIndex=>({token:'bench-'+benchIndex,kind:'pokemon',
      printing:'Shadow Rider Calyrex VMAX CRE',label:'Your bench '+(benchIndex+1),
      publicMetadata:{selectionIndex:benchIndex,selectedCount:1,selectionType:'pokemon',
        ownerSeat:'actor',targetZone:'bench',benchIndex,isOwnerVisible:true}}));
    const req=request(seat,{...observation(seat,{active:null,bench:[vmax(0),vmax(3)],
      opponentActive:opponent,decisionKind:'owner-prompt',promptType:'ChoosePokemonPrompt'}),phase:3},{
      prompt:{schema:protocol.PROMPT_SCHEMA,actingSeat:seat,promptType:'ChoosePokemonPrompt',description:'CHOOSE_NEW_ACTIVE_POKEMON',
        source:{classification:'actor-choice',sourceKind:'engine',sourcePrinting:null,
          effectName:'CHOOSE_NEW_ACTIVE_POKEMON'},choices,
        publicMetadata:{minimumCount:1,maximumCount:1,allowCancel:false,isSecret:false,
          selectionType:'pokemon',targetZone:'bench'}},actions:[]});
    underworldDecisions(req,{kind:'select-choices',tokens:['bench-1']});
  }
});


test('Guzma considers mandatory incoming attacker and never aborts an unfunded forced switch',()=>{
  const vmax=energy=>pokemon({printing:'Shadow Rider Calyrex VMAX CRE',name:'Shadow Rider Calyrex VMAX',
    hp:320,subtypes:['VMAX'],energies:Array(energy).fill('Psychic Energy SVE'),
    attacks:[attack('Max Geist',['Colorless','Colorless','Colorless'],'10+')]});
  const latias=pokemon({printing:'Latias ex SSP',name:'Latias ex',hp:210,
    energies:['Psychic Energy SVE'],attacks:[attack('Eon Blade',['Psychic','Psychic','Colorless'],200)]});
  const damaged=pokemon({printing:'Shadow Rider Calyrex V CRE',name:'Shadow Rider Calyrex V',
    hp:210,damage:150,subtypes:['Basic','V']});
  const tank=pokemon({printing:'Trevenant & Dusknoir-GX SMP',name:'Trevenant & Dusknoir-GX',hp:270});
  for(const seat of [0,1]){
    const active=vmax(3);
    const mk=bench=>observation(seat,{active,bench,opponentActive:tank,
      opponentBench:[damaged],ownHand:['Guzma BUS']});
    const guzma={token:'guzma',kind:'play-card',actorPrinting:'Guzma BUS',
      publicMetadata:{cardType:'supporter',handIndex:0,isOwnerVisible:true}};
    const max={token:'max',kind:'attack',actorPrinting:active.printing,attackName:'Max Geist',
      publicMetadata:{attackCostPayable:true}};
    const actions=[guzma,max,{token:'pass',kind:'pass'}];
    underworldDecisions(request(seat,mk([latias,vmax(0)]),{actions}),{kind:'select-action',token:'max'});
    underworldDecisions(request(seat,mk([latias,vmax(3)]),{actions}),{kind:'select-action',token:'guzma'});
    const forced=pokemonPrompt(seat,mk([latias,vmax(0)]),[
      {token:'latias',index:0,printing:latias.printing},
      {token:'vmax',index:1,printing:active.printing}
    ]);
    underworldDecisions(forced,{kind:'select-choices',tokens:['latias']});
  }
});



test('Battle Compressor converts an optional deck search into the single live Timeless donor', () => {
  for (const seat of [0,1]) {
    const scenarios = [
  {
    "id": "optional",
    "minimum": 0,
    "expected": [
      "card-0"
    ]
  },
  {
    "id": "mandatory",
    "minimum": 1,
    "expected": [
      "card-0"
    ]
  },
  {
    "id": "full-name",
    "minimum": 0,
    "alias": true,
    "expected": [
      "card-0"
    ]
  },
  {
    "id": "spent-gx",
    "minimum": 0,
    "gx": true,
    "expected": [
      "empty"
    ]
  },
  {
    "id": "already-discarded",
    "minimum": 0,
    "donorMissing": true,
    "discard": [
      "Dialga-GX UPR"
    ],
    "expected": [
      "empty"
    ]
  },
  {
    "id": "donor-not-in-deck",
    "minimum": 0,
    "donorMissing": true,
    "expected": [
      "empty"
    ]
  },
  {
    "id": "no-regidrago",
    "minimum": 0,
    "neutral": true,
    "expected": [
      "empty"
    ]
  },
  {
    "id": "no-mimikyu",
    "minimum": 0,
    "mimikyuMissing": true,
    "expected": [
      "empty"
    ]
  }
];
    for (const scenario of scenarios) {
      const opponent=pokemon(scenario.neutral?
        {printing:'Snorlax PGO',name:'Snorlax',hp:150,types:['Colorless']}:
        {printing:'Regidrago VSTAR SIT',name:'Regidrago VSTAR',hp:280,types:['Dragon'],subtypes:['VSTAR']});
      const active=pokemon(scenario.mimikyuMissing?
        {printing:'Shadow Rider Calyrex V CRE',name:'Shadow Rider Calyrex V',hp:210}:
        {printing:'Mimikyu GRI',name:'Mimikyu',hp:70});
      const view=observation(seat,{active,opponentActive:opponent,ownDiscard:scenario.discard??[]});
      view.ownPublic.publicTurnRestrictions.gxUsed=scenario.gx??false;
      const sourcePrinting=scenario.alias?'Battle Compressor Team Flare Gear PHF':'Battle Compressor PHF';
      const effectName=scenario.alias?'Battle Compressor Team Flare Gear':'Battle Compressor';
      const req=cardPrompt(seat,view,{sourcePrinting,effectName,
        printings:[...(scenario.donorMissing?[]:['Dialga-GX UPR']),'Psychic Energy SVE','Fog Crystal CRE'],
        minimumCount:scenario.minimum,maximumCount:3});
      if(scenario.minimum===0)req.prompt.choices.push({token:'empty',kind:'empty-selection',label:'Choose no items'});
      const expected=scenario.expected[0]==='empty'?{kind:'select-choice',token:'empty'}:
        {kind:'select-choices',tokens:scenario.expected};
      underworldDecisions(req,expected);
    }
  }
});
