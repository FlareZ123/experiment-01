'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const worker = require('../../simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs');
const protocol = require('../../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');
const actorObservation = require('../../simulation/twinleaf/actor-observation-contract.cjs');

const PSYCHIC = 'Psychic Energy SVE';
const PROFILES = [
  { schema: 'agent46-candidate-profile-v1', profileId: 'hood-shield-shadow-rider-v1', deckSha256: '1cc3d2080b40c7a9e0c61297439ba5d1ae34f9211ba9b24fcffffb2786a3e924' },
  { schema: 'agent46-candidate-profile-v1', profileId: 'lockbridge-shadow-rider-v1', deckSha256: '011cb8481b473c8566935d6835fc9a2a5762e4f09349f23c8284ec19b0cac642' }
];

function publicRestrictions() {
  return {
    gxUsed: false, vstarUsed: false, attackLockTurnsRemaining: 0, attackMaxEnergy: null,
    attackMaxEnergyTurnsRemaining: 0, ignoreAttackCostCardTypes: [], ignoreAttackCostTurnsRemaining: 0,
    cannotUseGXAttacks: false, pokemonPlayLocked: false, abilityPokemonPlayLocked: false,
    evolutionPlayLocked: false, itemPlayLocked: false, supporterPlayLocked: false,
    stadiumPlayLocked: false, toolPlayLocked: false, energyPlayLocked: false,
    specialEnergyPlayLocked: false, stadiumAndToolHaveNoEffectTurnsRemaining: 0
  };
}

function pokemonRestrictions() {
  return {
    cannotAttackNextTurn: false, cannotUseAttacksNextTurn: [], blockedAttackNameNextTurn: null,
    blockedAttackNameUntilLeavesActive: null, onlyAllowedAttackNameNextTurn: null,
    attackCostIncreaseNextTurn: 0, attackCostIncreaseWhileActive: 0, cannotRetreat: false,
    cannotRetreatNextTurn: false, cannotRetreatWhileActive: false, cannotEvolveNextTurn: false
  };
}

function attack(name, cost, damage) {
  return { name, cost, damage, damageCalculation: null, text: null, gxAttack: false, barrage: false };
}

function pokemon({
  printing, name = printing, hp = 200, damage = 0, stage = 'BASIC', subtypes = [], tags = [],
  types = ['Psychic'], retreatCost = [], energies = [], attacks = [], abilities = [],
  suppression = null, tools = []
} = {}) {
  return {
    printing, name, hp, damage, lastPlayedOrEvolvedTurn: 0,
    printed: { stage, subtypes, tags, types, retreatCost, weakness: [], resistance: [] },
    specialConditions: [], publicRestrictions: pokemonRestrictions(),
    evolutionPrintings: [], energies, tools, attacks, abilities,
    abilityDetails: abilities.map(name => ({ name, powerType: 'ABILITY', text: null })),
    abilitySuppressions: abilities.map(abilityName => ({
      abilityName, suppressed: suppression,
      reasonCode: suppression === true ? 'TEST_SUPPRESSION' : null,
      sourcePrinting: suppression === true ? 'Path to the Peak CRE' : null
    }))
  };
}

function publicPlayer({ active = null, bench = [], stadium = [], prizeCount = 6 } = {}) {
  return {
    active, bench: [...bench, ...Array(Math.max(0, 5 - bench.length)).fill(null)],
    stadium, discard: [], lostZone: [], resolvingSupporter: [], publicHand: null, prizeSlots: [],
    publicTurnRestrictions: publicRestrictions(), handCount: 0, deckCount: 30, prizeCount
  };
}

function observation(seat, {
  active = null, bench = [], opponentActive = null, opponentBench = [], ownStadium = [],
  ownPrizes = 6, opponentPrizes = 6, decisionKind = 'owner-prompt',
  pendingPromptType = 'ChoosePokemonPrompt', globalTurn = 15
} = {}) {
  return {
    actorSeat: seat, globalTurn, phase: 2, decisionKind, pendingPromptType,
    pendingOwnerDeckSearch: false, ownHand: [],
    ownPublic: publicPlayer({ active, bench, stadium: ownStadium, prizeCount: ownPrizes }),
    opponentPublic: publicPlayer({ active: opponentActive, bench: opponentBench, prizeCount: opponentPrizes }),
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

function pokemonPrompt(seat, view, owner, entries, {
  minimumCount = 1, maximumCount = 1, allowCancel = false
} = {}) {
  const side = owner === 'actor' ? view.ownPublic : view.opponentPublic;
  return {
    schema: protocol.PROMPT_SCHEMA, actingSeat: seat, promptType: 'ChoosePokemonPrompt',
    description: 'CHOOSE_POKEMON_TO_SWITCH',
    source: { classification: 'actor-choice', sourceKind: 'card-effect', sourcePrinting: 'Guzma BUS 115', effectName: 'Guzma' },
    choices: entries.map(({ token, index }) => {
      const slot = side.bench[index];
      return {
        token, kind: 'pokemon', printing: slot.printing, label: token,
        publicMetadata: {
          selectionIndex: index, selectedCount: 1, selectionType: 'pokemon',
          ownerSeat: owner, targetZone: 'bench', benchIndex: index, isOwnerVisible: true
        }
      };
    }),
    publicMetadata: { minimumCount, maximumCount, allowCancel, isSecret: false, selectionType: 'pokemon', targetZone: 'bench' }
  };
}

function promptRequest(seat, view, prompt) {
  const obs = { ...view, actorSeat: seat, decisionKind: 'owner-prompt', pendingPromptType: 'ChoosePokemonPrompt' };
  return {
    role: 'candidate', seat, observation: obs, prompt, publicEventReceipt: null,
    actionFrontier: { schema: protocol.FRONTIER_SCHEMA, items: [] }
  };
}

function rootRequest(seat, view, actions) {
  const obs = { ...view, actorSeat: seat, decisionKind: 'owner-root', pendingPromptType: null };
  return {
    role: 'candidate', seat, observation: obs, prompt: null, publicEventReceipt: null,
    actionFrontier: { schema: protocol.FRONTIER_SCHEMA, items: actions }
  };
}

function runPrompt(seat, profile, view, prompt) {
  const request = promptRequest(seat, view, prompt);
  const policy = worker.createPolicy({ role: 'candidate', seat, policyVersion: worker.POLICY_VERSION, config: profile });
  const result = policy.decideWithAudit(request);
  protocol.validatePrompt(prompt, seat);
  const decision = protocol.validateDecision(result.decision, prompt, new Set());
  protocol.validatePolicyAudit(result.policyAudit, request, decision, worker.POLICY_VERSION);
  return { decision, audit: result.policyAudit };
}

function runRoot(seat, profile, view, actions) {
  const request = rootRequest(seat, view, actions);
  const policy = worker.createPolicy({ role: 'candidate', seat, policyVersion: worker.POLICY_VERSION, config: profile });
  const result = policy.decideWithAudit(request);
  const decision = protocol.validateDecision(result.decision, null, new Set(actions.map(item => item.token)));
  protocol.validatePolicyAudit(result.policyAudit, request, decision, worker.POLICY_VERSION);
  return { decision, audit: result.policyAudit };
}

function paired(name, fn) {
  for (const seat of [0, 1]) {
    for (const profile of PROFILES) {
      test('pinned Weakness defaults to x2 and explicit values are additive', () => {
  const attacker = pokemon({ printing: 'Psychic attacker', types: ['Psychic'] });
  const target = pokemon({ printing: 'Grass defender', types: ['Grass'] });
  target.printed.weakness = [{ type: 'Psychic' }];
  assert.equal(worker.__test.applyWeaknessToDamage(90, attacker, target, {}, 'actor'), 180);
  target.printed.weakness = [{ type: 'Psychic', value: null }];
  assert.equal(worker.__test.applyWeaknessToDamage(90, attacker, target, {}, 'actor'), 180);
  target.printed.weakness = [{ type: 'Psychic', value: 20 }];
  assert.equal(worker.__test.applyWeaknessToDamage(90, attacker, target, {}, 'actor'), 110);
  target.printed.weakness = [{ type: 'Psychic', value: 0 }];
  assert.equal(worker.__test.applyWeaknessToDamage(90, attacker, target, {}, 'actor'), 90);
  target.printed.weakness = [];
  assert.equal(worker.__test.applyWeaknessToDamage(90, attacker, target, {}, 'actor'), 90);
  assert.equal(worker.__test.applyWeaknessToDamage(0, attacker, target, {}, 'actor'), 0);
});

test(name + ' / ' + profile.profileId + ' / seat ' + seat, () => fn(seat, profile));
    }
  }
}

const dummy = () => pokemon({ printing: 'Mimikyu GRI 58', name: 'Mimikyu', types: ['Psychic'] });
const mega = ({ hp = 280, damage = 130 } = {}) => pokemon({
  printing: 'Mega Absol ex MEG 86', name: 'Mega Absol ex', hp, damage, stage: 2,
  subtypes: [], tags: ['Mega ex', 'ex'], types: ['Darkness']
});
const vstar = () => pokemon({
  printing: 'Regidrago VSTAR SIT 136', name: 'Regidrago VSTAR', hp: 280, damage: 60,
  stage: 6, subtypes: [], tags: ['VSTAR', 'V'], types: ['Dragon']
});
const latias = ({ energy = 0, damage = 0, suppression = false, stage = 2, subtypes = [], tags = ['ex'] } = {}) => pokemon({
  printing: 'Latias ex SSP 76', name: 'Latias ex', hp: 210, damage, stage, subtypes, tags,
  types: ['Psychic'], retreatCost: ['Colorless', 'Colorless'], energies: Array(energy).fill(PSYCHIC),
  abilities: ['Skyliner'], suppression,
  attacks: [attack('Eon Blade', ['Psychic', 'Psychic', 'Colorless'], 200)]
});
const shadowV = ({ energy = 1, stage = 2, subtypes = [], tags = ['V'], tools = [] } = {}) => pokemon({
  printing: 'Shadow Rider Calyrex V CRE 74', name: 'Shadow Rider Calyrex V',
  stage, subtypes, tags, types: ['Psychic'], retreatCost: ['Colorless'],
  energies: Array(energy).fill(PSYCHIC), tools, attacks: [attack('Shadow Mist', ['Psychic'], 10)]
});

test('printed Prize classifier distinguishes modern Mega ex from old Mega EX and native Tag Team', () => {
  const cases = [
    [pokemon({ printing: 'Mega Kangaskhan ex ME1 104', stage: 2, tags: ['Mega ex', 'ex'] }), 3],
    [pokemon({ printing: 'M Kangaskhan-EX FLF 79', stage: 9, tags: ['Mega EX', 'EX'] }), 2],
    [pokemon({ printing: 'Trevenant & Dusknoir-GX SMP SM217', stage: 2, tags: ['Tag Team', 'GX'] }), 3],
    [pokemon({ printing: 'Ho-Oh-EX DRX 22', stage: 2, tags: ['EX'] }), 2],
    [pokemon({ printing: 'Regidrago VSTAR SIT 136', stage: 6, tags: ['VSTAR', 'V'] }), 2],
    [pokemon({ printing: 'Shadow Rider Calyrex VMAX CRE 75', stage: 5, tags: ['VMAX', 'V'] }), 3],
    [pokemon({ printing: 'Mewtwo V-UNION SWSH12PT5 160', stage: 7, tags: ['V-UNION'] }), 3],
    [pokemon({ printing: 'Robo Substitute PHF 102', stage: 2, tags: [] }), 0],
    [pokemon({ printing: 'Pikachu SVI 62', stage: 2, tags: [] }), 1]
  ];
  for (const [slot, expected] of cases) assert.equal(worker.__test.prizeLiability(slot), expected, slot.printing);
});

test('native tags and Stage predicates do not synthesize Basic or Ultra Beast from missing subtypes', () => {
  assert.equal(worker.__test.isBasicPokemon(pokemon({ stage: 2, subtypes: [] })), true);
  assert.equal(worker.__test.isBasicPokemon(pokemon({ stage: 'BASIC', subtypes: [] })), true);
  assert.equal(worker.__test.isBasicPokemon(pokemon({ stage: 3, subtypes: ['Basic'] })), false);
  assert.equal(worker.__test.isBasicPokemon(pokemon({ stage: 'STAGE_1', subtypes: ['Basic'] })), false);
  assert.equal(worker.__test.isBasicPokemon(pokemon({ stage: null, subtypes: ['Basic'] })), true);
  assert.equal(worker.__test.isBasicPokemon(pokemon({ stage: null, subtypes: [] })), false);
  assert.equal(worker.__test.isUltraBeast(pokemon({
    printing: 'Pheromosa & Buzzwole-GX UNB 191', stage: 2, subtypes: [], tags: ['GX', 'Tag Team', 'Ultra Beast']
  })), true);
  assert.equal(worker.__test.isUltraBeast(pokemon({
    printing: 'Pheromosa & Buzzwole-GX UNB 191', stage: 2, subtypes: [], tags: []
  })), false);
  assert.equal(worker.__test.isUltraBeast(pokemon({
    printing: 'Unknown', stage: 'BASIC', subtypes: ['Ultra Beast'], tags: []
  })), true);
  assert.equal(worker.__test.isRuleBoxPokemon(pokemon({ stage: 2, subtypes: [], tags: ['ex'] })), true);
  assert.equal(worker.__test.isRuleBoxPokemon(pokemon({ stage: 2, subtypes: [], tags: ['Mega ex'] })), true);
  assert.equal(worker.__test.isRuleBoxPokemon(pokemon({ stage: 6, subtypes: [], tags: [] })), true);
  assert.equal(worker.__test.isRuleBoxPokemon(pokemon({ stage: 2, subtypes: [], tags: [] })), false);
});

test('strict slot schema accepts native printed tags and bounded numeric Stage', () => {
  const slot = pokemon({ printing: 'Mega Kangaskhan ex ME1 104', stage: 2, subtypes: [], tags: ['Mega ex', 'ex'] });
  protocol.validatePokemonSlot(slot, false);
  assert.throws(() => protocol.validatePokemonSlot({ ...slot, printed: { ...slot.printed, stage: 12 } }, false), /BAD_PRINTED_STAGE/);
  assert.throws(() => protocol.validatePokemonSlot({ ...slot, printed: { ...slot.printed, tags: 'Ultra Beast' } }, false), /BAD_PRINTED_TAGS/);
});

test('strict protocol rejects abstention on a mandatory non-cancellable prompt', () => {
  const view = observation(0, {
    active: latias({ energy: 3, suppression: true }), bench: [latias({ energy: 0, suppression: true })],
    ownStadium: ['Path to the Peak CRE'], opponentActive: mega()
  });
  const mandatory = pokemonPrompt(0, view, 'actor', [{ token: 'switch-0', index: 0 }]);
  assert.throws(() => protocol.validateDecision({
    kind: 'abstain', reasonCode: 'NO_SUPPORTED_POKEMON_CHOICE'
  }, mandatory, new Set()), /ABSTAIN_NOT_ALLOWED_FOR_MANDATORY_PROMPT/);
  const optional = { ...mandatory, publicMetadata: { ...mandatory.publicMetadata, minimumCount: 0, allowCancel: true } };
  assert.doesNotThrow(() => protocol.validateDecision({
    kind: 'abstain', reasonCode: 'NO_SUPPORTED_POKEMON_CHOICE'
  }, optional, new Set()));
});

paired('Guzma opponent target uses the payable post-switch Bench attacker for a terminal 3-Prize KO', (seat, profile) => {
  const view = observation(seat, {
    active: shadowV({ energy: 1 }), bench: [latias({ energy: 3 })], opponentActive: dummy(),
    opponentBench: [latias({ energy: 0, damage: 200 }), mega()], ownPrizes: 3
  });
  const got = runPrompt(seat, profile, view, pokemonPrompt(seat, view, 'opponent', [
    { token: 'target-0', index: 0 }, { token: 'target-1', index: 1 }
  ]));
  assert.deepEqual(got.decision, { kind: 'select-choices', tokens: ['target-1'] });
  assert.equal(got.audit.selectionRuleCode, 'GUZMA_POST_SWITCH_TERMINAL_TARGET');
});

paired('Guzma target uses static Prize fallback only when Skyliner is suppressed and the Bench cannot pay', (seat, profile) => {
  const view = observation(seat, {
    active: latias({ energy: 3, suppression: true }), bench: [latias({ energy: 0, suppression: true })],
    ownStadium: ['Path to the Peak CRE'], opponentActive: dummy(),
    opponentBench: [mega(), vstar()], ownPrizes: 3
  });
  const got = runPrompt(seat, profile, view, pokemonPrompt(seat, view, 'opponent', [
    { token: 'target-0', index: 0 }, { token: 'target-1', index: 1 }
  ]));
  assert.deepEqual(got.decision, { kind: 'select-choices', tokens: ['target-0'] });
  assert.equal(got.audit.selectionRuleCode, 'GUZMA_STATIC_PRIZE_FALLBACK_NO_PAYABLE_POST_SWITCH_ATTACK');
  assert.deepEqual(got.audit.evaluations.map(row => [row.token, row.score]), [
    ['target-0', 4350], ['target-1', 2780]
  ]);
});

paired('Guzma recognizes the legal Skyliner free pivot back to the departing Latias ex', (seat, profile) => {
  const view = observation(seat, {
    active: latias({ energy: 3, suppression: false }), bench: [latias({ energy: 0, suppression: false })],
    opponentActive: dummy(), opponentBench: [mega(), vstar()], ownPrizes: 3
  });
  const got = runPrompt(seat, profile, view, pokemonPrompt(seat, view, 'opponent', [
    { token: 'target-0', index: 0 }, { token: 'target-1', index: 1 }
  ]));
  assert.deepEqual(got.decision, { kind: 'select-choices', tokens: ['target-0'] });
  assert.equal(got.audit.selectionRuleCode, 'GUZMA_POST_SWITCH_TERMINAL_TARGET');
});

paired('Guzma mandatory own-switch prompt emits a legal token when every Bench attacker is unpayable', (seat, profile) => {
  const view = observation(seat, {
    active: latias({ energy: 3, suppression: true }), bench: [latias({ energy: 0, suppression: true })],
    ownStadium: ['Path to the Peak CRE'], opponentActive: mega(), ownPrizes: 3
  });
  const got = runPrompt(seat, profile, view, pokemonPrompt(seat, view, 'actor', [{ token: 'switch-0', index: 0 }]));
  assert.deepEqual(got.decision, { kind: 'select-choices', tokens: ['switch-0'] });
  assert.equal(got.audit.selectionRuleCode, 'GUZMA_MANDATORY_OWN_SWITCH_FALLBACK');
  assert.ok(Number.isFinite(got.audit.evaluations[0].score));
});

paired('Guzma mandatory switch rejects typed-incompatible Dialga Shred energy payment', (seat, profile) => {
  const dialga = pokemon({
    printing: 'Dialga-GX UPR 100', name: 'Dialga-GX', stage: 2, subtypes: [], tags: ['GX'],
    types: ['Dragon'], energies: [PSYCHIC, PSYCHIC, PSYCHIC],
    attacks: [attack('Shred', ['Metal', 'Colorless', 'Colorless'], 80)],
    retreatCost: ['Colorless', 'Colorless']
  });
  const view = observation(seat, {
    active: shadowV({ energy: 1 }), bench: [dialga, shadowV({ energy: 1 })],
    opponentActive: mega(), ownPrizes: 3
  });
  const got = runPrompt(seat, profile, view, pokemonPrompt(seat, view, 'actor', [
    { token: 'switch-0', index: 0 }, { token: 'switch-1', index: 1 }
  ]));
  assert.deepEqual(got.decision, { kind: 'select-choices', tokens: ['switch-1'] });
});

function retreatCase(seat, stage, { suppression = false, tools = [], subtypes = [] } = {}) {
  const active = pokemon({
    printing: stage === 3 ? 'Alakazam CRE 59' : 'Shadow Rider Calyrex V CRE 74',
    stage, subtypes, tags: stage === 3 ? [] : ['V'], types: ['Psychic'],
    retreatCost: ['Colorless'], tools, attacks: [attack('Shadow Mist', ['Psychic'], 10)]
  });
  const bench = latias({ energy: 3, suppression });
  const view = observation(seat, {
    active, bench: [bench], opponentActive: mega(), ownPrizes: 3,
    decisionKind: 'owner-root', pendingPromptType: null
  });
  const actions = [
    { token: 'retreat', kind: 'retreat', targetPrinting: bench.printing,
      publicMetadata: { targetSeat: 'actor', targetZone: 'bench', benchIndex: 0, isOwnerVisible: true } },
    { token: 'pass', kind: 'pass' }
  ];
  return runRoot(seat, PROFILES[0], view, actions);
}

test('Skyliner retreat recognizes numeric Stage.BASIC and PR94 BASIC with empty subtypes', () => {
  for (const seat of [0, 1]) {
    assert.deepEqual(retreatCase(seat, 2).decision, { kind: 'select-action', token: 'retreat' });
    assert.deepEqual(retreatCase(seat, 'BASIC').decision, { kind: 'select-action', token: 'retreat' });
  }
});

test('Skyliner retreat fails closed on evolved/unknown Stage and unknown suppression, but Float Stone still works', () => {
  for (const seat of [0, 1]) {
    assert.deepEqual(retreatCase(seat, 3).decision, { kind: 'select-action', token: 'pass' }, 'stage 3');
    assert.deepEqual(retreatCase(seat, 'STAGE_1').decision, { kind: 'select-action', token: 'pass' }, 'unknown stage');
    assert.deepEqual(retreatCase(seat, null, { subtypes: ['Basic'] }).decision, { kind: 'select-action', token: 'retreat' }, 'legacy subtype fallback applies only when Stage is absent');
    assert.deepEqual(retreatCase(seat, null, { subtypes: [] }).decision, { kind: 'select-action', token: 'pass' }, 'unknown Stage without subtype fails closed');
    assert.deepEqual(retreatCase(seat, 2, { suppression: null }).decision, { kind: 'select-action', token: 'pass' }, 'unknown Skyliner suppression');
    assert.deepEqual(retreatCase(seat, 3, { tools: ['Float Stone BKT 137'] }).decision, { kind: 'select-action', token: 'retreat' }, 'Float Stone');
  }
});

test('native actor observation preserves raw printed tags when available', () => {
  const card = {
    fullName: "Lillie's Clefairy ex JTG 56", name: "Lillie's Clefairy ex", hp: 190,
    stage: 2, tags: ['ex'], subtypes: [], cardType: ['Psychic'], retreat: [],
    weakness: [], resistance: [], powers: [], attacks: []
  };
  const slot = {
    getPokemonCard: () => card, cards: [card], damage: 0, pokemonPlayedTurn: 0,
    abilityLockActivationOrder: 0, energies: { cards: [] }, tools: [],
    specialConditions: []
  };
  const visible = actorObservation.visiblePokemon(slot);
  assert.deepEqual(visible.printed.tags, ['ex']);
});
