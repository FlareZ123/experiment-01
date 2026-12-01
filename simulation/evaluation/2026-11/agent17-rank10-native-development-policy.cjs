'use strict';

/*
 * Aichi diagnostic rank-10 Regidrago opponent-role policy prototype.
 * Actor-view-only and deterministic. Native Twinleaf remains the legality
 * authority. This is a starting policy, not a competitive-strength claim.
 */

const POLICY_VERSION = 'agent17-rank10-native-development-v1';
const apexPolicy=(()=>{
'use strict';

/*
 * Actor-view-only attack-choice evaluator for Regidrago VSTAR's Apex Dragon.
 * This is a reusable helper, not a complete opponent policy. It ranks only
 * attack choices already offered by the native prompt; native Twinleaf remains
 * the legality authority.
 */

function list(value) {
  return Array.isArray(value) ? value : [];
}

function printingValue(value) {
  if (typeof value === 'string') return value;
  if (typeof value?.printing === 'string') return value.printing;
  if (typeof value?.fullName === 'string') return value.fullName;
  return '';
}

function remainingHp(pokemon) {
  if (!pokemon || !Number.isFinite(pokemon.hp) || !Number.isFinite(pokemon.damage)) {
    return -1;
  }
  return pokemon.hp - pokemon.damage;
}

function occupiedBench(player) {
  return list(player?.bench).filter(Boolean);
}

function prizeValue(pokemon) {
  const subtypes = list(pokemon?.printed?.subtypes).map(String);
  const printing = printingValue(pokemon?.printing ?? pokemon);
  if (subtypes.includes('VMAX') || subtypes.includes('TAG TEAM') || subtypes.includes('V-UNION') ||
      /VMAX|TAG\s*TEAM|V-UNION/i.test(printing)) return 3;
  if (subtypes.some(value => ['V', 'VSTAR', 'GX', 'ex'].includes(value)) ||
      /(?:-GX|\bVSTAR\b|\bex\b)/i.test(printing)) return 2;
  return 1;
}

function winNow(prizeValueTaken, ownPublic) {
  const remaining = Number(ownPublic?.prizeCount);
  return Number.isSafeInteger(remaining) && remaining > 0 && prizeValueTaken >= remaining;
}

function weaknessMultiplier(target, attackerType = 'Dragon') {
  const rows = list(target?.printed?.weakness);
  const row = rows.find(value => value?.type === attackerType);
  if (!row) return 1;
  const value = String(row.value ?? '×2').toLowerCase().replace(/\s/g, '');
  if (value === '×2' || value === 'x2' || value === '2' || value === '2x') return 2;
  const parsed = Number.parseFloat(value.replace('×', '').replace('x', ''));
  return Number.isFinite(parsed) && parsed > 1 ? parsed : 2;
}

function resistanceAmount(target, attackerType = 'Dragon') {
  const rows = list(target?.printed?.resistance);
  const row = rows.find(value => value?.type === attackerType);
  if (!row) return 0;
  const parsed = Number.parseInt(String(row.value ?? '-30').replace(/[^0-9-]/g, ''), 10);
  return Number.isFinite(parsed) ? Math.abs(parsed) : 30;
}

function muscleBandBonus(attacker) {
  return list(attacker?.tools).some(tool => /Muscle Band/i.test(printingValue(tool))) ? 20 : 0;
}

function activeDamage(base, observation) {
  const attacker = observation?.ownPublic?.active;
  const target = observation?.opponentPublic?.active;
  const beforeWeakness = Math.max(0, base + muscleBandBonus(attacker));
  const multiplied = beforeWeakness * weaknessMultiplier(target, 'Dragon');
  return Math.max(0, multiplied - resistanceAmount(target, 'Dragon'));
}

function maxBenchPrizeValueWithCounters(bench, counters) {
  const targets = occupiedBench({ bench }).map(pokemon => ({
    counters: Math.ceil(Math.max(0, remainingHp(pokemon)) / 10),
    prizes: prizeValue(pokemon)
  })).filter(target => target.counters > 0 && target.counters <= counters);
  const dp = Array.from({ length: counters + 1 }, () => ({ prizes: 0, kos: 0, spent: 0 }));
  for (const target of targets) {
    for (let budget = counters; budget >= target.counters; budget -= 1) {
      const previous = dp[budget - target.counters];
      const candidate = {
        prizes: previous.prizes + target.prizes,
        kos: previous.kos + 1,
        spent: previous.spent + target.counters
      };
      const current = dp[budget];
      if (candidate.prizes > current.prizes ||
          (candidate.prizes === current.prizes && candidate.kos > current.kos)) {
        dp[budget] = candidate;
      }
    }
  }
  return dp.reduce((best, candidate) =>
    candidate.prizes > best.prizes ||
    (candidate.prizes === best.prizes && candidate.kos > best.kos) ? candidate : best,
  { prizes: 0, kos: 0, spent: 0 });
}

function maxPrizeValueForThreeTargets(observation, activeDamageAmount, benchDamageAmount) {
  const opponent = observation?.opponentPublic ?? {};
  const rows = [];
  const active = opponent.active;
  if (active) {
    const hp = remainingHp(active);
    if (hp > 0 && hp <= activeDamageAmount) {
      rows.push({ prizes: prizeValue(active), hp, zone: 'active' });
    }
  }
  for (const pokemon of occupiedBench(opponent)) {
    const hp = remainingHp(pokemon);
    if (hp > 0 && hp <= benchDamageAmount) {
      rows.push({ prizes: prizeValue(pokemon), hp, zone: 'bench' });
    }
  }
  rows.sort((a, b) => b.prizes - a.prizes || a.hp - b.hp);
  const selected = rows.slice(0, 3);
  return {
    prizes: selected.reduce((sum, row) => sum + row.prizes, 0),
    kos: selected.length
  };
}

function attackName(choice) {
  return choice?.publicMetadata?.sourceAttack ?? choice?.attackName ?? choice?.label ?? '';
}

function evaluateApexAttackChoice(choice, observation) {
  const name = attackName(choice);
  const own = observation?.ownPublic ?? {};
  const opponent = observation?.opponentPublic ?? {};
  const attacker = own.active;
  const target = opponent.active;
  const targetHp = remainingHp(target);
  const ownHp = remainingHp(attacker);
  const gxUsed = own.publicTurnRestrictions?.gxUsed;
  const payable = choice?.publicMetadata?.attackCostPayable;
  if (payable === false) return { attackName: name, score: -1, reason: 'ATTACK_COST_NOT_PAYABLE' };

  if (name === 'Timeless-GX') {
    if (gxUsed !== false) return { attackName: name, score: -1, reason: 'GX_STATUS_NOT_KNOWN_UNUSED' };
    const damage = activeDamage(150, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const immediateWin = knockout && winNow(prizeValue(target), own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (knockout ? 255 : 230),
      damage,
      activeKnockout: knockout,
      immediateWin,
      reason: 'EXTRA_TURN_GX'
    };
  }

  if (name === 'Kaiser Tackle') {
    const damage = activeDamage(280, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const selfKnockout = ownHp > 0 && ownHp <= 60;
    const immediateWin = knockout && winNow(prizeValue(target), own);
    return {
      attackName: name,
      score: immediateWin ? 300 : ((knockout ? 210 : 115) - (selfKnockout ? 100 : 0)),
      damage,
      activeKnockout: knockout,
      selfKnockout,
      immediateWin,
      reason: 'HIGH_DAMAGE_WITH_SELF_DAMAGE'
    };
  }

  if (name === 'Phantom Dive') {
    const damage = activeDamage(200, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const bench = maxBenchPrizeValueWithCounters(opponent.bench, 6);
    const prizesTaken = bench.prizes + (knockout ? prizeValue(target) : 0);
    const immediateWin = winNow(prizesTaken, own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (135 + (knockout ? 35 : 0) + bench.prizes * 38 + bench.kos * 8),
      damage,
      activeKnockout: knockout,
      benchPrizeValue: bench.prizes,
      benchKnockouts: bench.kos,
      immediateWin,
      reason: 'ACTIVE_DAMAGE_PLUS_SIX_BENCH_COUNTERS'
    };
  }

  if (name === 'Trifrost') {
    const damage = activeDamage(110, observation);
    const targets = maxPrizeValueForThreeTargets(observation, damage, 110);
    const hasEnergyInHand = list(observation?.ownHand).some(card => /Energy/i.test(printingValue(card)));
    const immediateWin = winNow(targets.prizes, own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (92 + targets.prizes * 48 + targets.kos * 12 - (hasEnergyInHand ? 0 : 18)),
      damage,
      targetPrizeValue: targets.prizes,
      targetKnockouts: targets.kos,
      immediateWin,
      reason: 'THREE_TARGET_SPREAD_DISCARDS_ALL_ENERGY'
    };
  }

  if (name === 'Rolling Iron') {
    const damage = activeDamage(200, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const defensiveBonus = ownHp > 0 && ownHp <= 280 ? 20 : 0;
    const immediateWin = knockout && winNow(prizeValue(target), own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (142 + (knockout ? 38 : 0) + defensiveBonus),
      damage,
      activeKnockout: knockout,
      immediateWin,
      reason: 'DAMAGE_PLUS_EIGHTY_REDUCTION'
    };
  }

  if (name === 'Dragon Laser') {
    const damage = activeDamage(130, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const benchKo = occupiedBench(opponent).some(pokemon => remainingHp(pokemon) > 0 && remainingHp(pokemon) <= 30);
    const prizesTaken = (knockout ? prizeValue(target) : 0) + (benchKo ? 1 : 0);
    const immediateWin = winNow(prizesTaken, own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (88 + (knockout ? 38 : 0) + (benchKo ? 14 : 0)),
      damage,
      activeKnockout: knockout,
      benchKnockoutPotential: benchKo,
      immediateWin,
      reason: 'ACTIVE_130_PLUS_BENCH_30'
    };
  }

  if (name === 'Frost Spear') {
    const damage = activeDamage(100, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const benchKo = occupiedBench(opponent).some(pokemon => remainingHp(pokemon) > 0 && remainingHp(pokemon) <= 20);
    const prizesTaken = (knockout ? prizeValue(target) : 0) + (benchKo ? 1 : 0);
    const immediateWin = winNow(prizesTaken, own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (82 + (knockout ? 38 : 0) + (benchKo ? 12 : 0)),
      damage,
      activeKnockout: knockout,
      benchKnockoutPotential: benchKo,
      immediateWin,
      reason: 'ACTIVE_100_PLUS_BENCH_20'
    };
  }

  if (name === 'Outrage' || name === 'Retribution Strike') {
    const damageCounters = Math.max(0, Math.floor(Number(attacker?.damage ?? 0) / 10));
    const damage = activeDamage(20 + damageCounters * 10, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const immediateWin = knockout && winNow(prizeValue(target), own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (78 + Math.min(70, damage * 0.35) + (knockout ? 35 : 0)),
      damage,
      activeKnockout: knockout,
      immediateWin,
      reason: 'DAMAGE_SCALES_WITH_ATTACKER_DAMAGE_COUNTERS'
    };
  }

  if (name === 'Shred') {
    const damage = activeDamage(80, observation);
    const knockout = targetHp > 0 && damage >= targetHp;
    const immediateWin = knockout && winNow(prizeValue(target), own);
    return {
      attackName: name,
      score: immediateWin ? 300 : (76 + (knockout ? 38 : 0)),
      damage,
      activeKnockout: knockout,
      immediateWin,
      reason: 'EFFECT_PIERCING_ATTACK'
    };
  }

  if (name === 'Overclock') {
    const handSize = list(observation?.ownHand).length;
    return {
      attackName: name,
      score: handSize < 6 ? 72 + (6 - handSize) * 9 : 15,
      reason: 'DRAW_TO_SIX'
    };
  }

  if (name === 'Celestial Roar') {
    const energyCount = list(attacker?.energies).length;
    const deckCount = Number(own.deckCount ?? 0);
    return {
      attackName: name,
      score: deckCount >= 3 && energyCount < 3 ? 68 : 12,
      reason: 'TOP_THREE_ENERGY_ACCELERATION'
    };
  }

  return { attackName: name, score: -1, reason: 'UNSUPPORTED_ATTACK' };
}

function rankApexChoices(choices, observation) {
  return list(choices).map((choice, index) => ({
    choice,
    index,
    evaluation: evaluateApexAttackChoice(choice, observation)
  })).filter(row => typeof row.choice?.token === 'string' && row.choice.token.length > 0)
    .sort((a, b) => b.evaluation.score - a.evaluation.score || a.index - b.index);
}

function chooseApexAttack(choices, observation) {
  const best = rankApexChoices(choices, observation).find(row => row.evaluation.score > 0);
  return best ? { kind: 'select-choice', token: best.choice.token } :
    { kind: 'abstain', reasonCode: 'NO_SUPPORTED_APEX_ATTACK' };
}

return {
  chooseApexAttack,
  evaluateApexAttackChoice,
  maxBenchPrizeValueWithCounters,
  maxPrizeValueForThreeTargets,
  rankApexChoices,
  remainingHp
};

})();
const {chooseApexAttack,rankApexChoices}=apexPolicy;
const phantomPolicy=(()=>{
'use strict';

/*
 * Rank-10 Phantom Dive allocation helpers.
 *
 * Host-side projection: enumerate complete legal target allocations from the
 * native PutDamagePrompt's permitted target geometry, then map one opaque
 * select-choice token back to the exact native placement array.
 * Worker-side policy: score only the flat public label and actor-visible board.
 * No Twinleaf, Store, runner, filesystem, RNG, or hidden-state imports.
 */

const ALLOCATION_LABEL_PREFIX = 'PD1|';
const MAX_PHANTOM_DIVE_CHOICES = 512;
const PHANTOM_DIVE_DAMAGE = 60;
const DAMAGE_MULTIPLE = 10;

function list(value) {
  return Array.isArray(value) ? value : [];
}

function printingValue(value) {
  if (typeof value === 'string') return value;
  if (typeof value?.printing === 'string') return value.printing;
  if (typeof value?.fullName === 'string') return value.fullName;
  return '';
}

function remainingHp(pokemon) {
  if (!pokemon || !Number.isFinite(pokemon.hp) || !Number.isFinite(pokemon.damage)) return -1;
  return pokemon.hp - pokemon.damage;
}

function prizeValue(pokemon) {
  const subtypes = list(pokemon?.printed?.subtypes).map(String);
  const printing = printingValue(pokemon);
  if (subtypes.includes('VMAX') || subtypes.includes('TAG TEAM') || subtypes.includes('V-UNION') ||
      /VMAX|TAG\s*TEAM|V-UNION/i.test(printing)) return 3;
  if (subtypes.some(value => ['V', 'VSTAR', 'GX', 'ex'].includes(value)) ||
      /(?:-GX|\bVSTAR\b|\bex\b)/i.test(printing)) return 2;
  return 1;
}

function targetPriority(pokemon, observation) {
  const printing = printingValue(pokemon);
  const opponentDiscard = list(observation?.opponentPublic?.discard)
    .map(printingValue)
    .join(' ');
  if (/^Mimikyu GRI 58\b/i.test(printing)) {
    return /Dialga-GX UPR 100/i.test(opponentDiscard) ? 240 : 200;
  }
  if (/^Lillie's Clefairy ex JTG 56\b/i.test(printing)) return 190;
  if (/^Shadow Rider Calyrex VMAX CRE 75\b/i.test(printing)) return 150;
  if (/^Latias ex SSP 76\b/i.test(printing)) return 120;
  return 50 + Math.max(0, 200 - remainingHp(pokemon)) / 10;
}

function enumerateWeakCompositions(total, parts) {
  if (!Number.isSafeInteger(total) || total < 0 ||
      !Number.isSafeInteger(parts) || parts < 1) return [];
  const result = [];
  const current = Array(parts).fill(0);
  function visit(index, remaining) {
    if (index === parts - 1) {
      current[index] = remaining;
      result.push(current.slice());
      return;
    }
    for (let value = 0; value <= remaining; value += 1) {
      current[index] = value;
      visit(index + 1, remaining - value);
    }
  }
  visit(0, total);
  return result;
}

function allocationLabel(targets, units, multiple = DAMAGE_MULTIPLE) {
  const entries = [];
  for (let i = 0; i < targets.length; i += 1) {
    if (units[i] === 0) continue;
    entries.push('b' + targets[i].index + '=' + (units[i] * multiple));
  }
  return ALLOCATION_LABEL_PREFIX + entries.join(',');
}

function parsePhantomDiveAllocationLabel(label) {
  if (typeof label !== 'string' || !label.startsWith(ALLOCATION_LABEL_PREFIX)) return null;
  const body = label.slice(ALLOCATION_LABEL_PREFIX.length);
  if (!body) return null;
  const rows = [];
  const seen = new Set();
  let previousIndex = -1;
  for (const part of body.split(',')) {
    const match = /^b(0|[1-9]\d*)=(10|[1-9]\d*0)$/.exec(part);
    if (!match) return null;
    const index = Number(match[1]);
    const damage = Number(match[2]);
    if (!Number.isSafeInteger(index) || !Number.isSafeInteger(damage) ||
        damage <= 0 || damage % DAMAGE_MULTIPLE !== 0 || seen.has(index) ||
        index <= previousIndex) return null;
    seen.add(index);
    previousIndex = index;
    rows.push({ ownerSeat: 'opponent', zone: 'bench', index, damage });
  }
  if (rows.reduce((sum, row) => sum + row.damage, 0) !== PHANTOM_DIVE_DAMAGE) return null;
  return rows;
}

/**
 * Build worker-safe complete-allocation choices and the host-only token map.
 * targets must be derived from genuine PutDamagePrompt.maxAllowedDamage rows
 * after the host has mapped PlayerType/SlotType to actor-relative geometry.
 * Positive maxAllowedDamage values are not treated as caps: the existing
 * paper guard establishes only zero-cap exclusion; positive values may be UI
 * or HP hints. The native target is retained only in choiceByToken, never exposed.
 * The validateResult callback should combine validateRawPromptResult with
 * paperPutDamageRejectReason so every exposed token is natively and paper-guard valid.
 */
function enumeratePhantomDiveAllocationChoices({
  damage,
  damageMultiple,
  allowPlacePartialDamage,
  targets,
  maxChoices = MAX_PHANTOM_DIVE_CHOICES,
  validateResult = null
} = {}) {
  if (damage !== PHANTOM_DIVE_DAMAGE || damageMultiple !== DAMAGE_MULTIPLE ||
      allowPlacePartialDamage === true) {
    return { ok: false, reasonCode: 'UNSUPPORTED_PUT_DAMAGE_CONTRACT', choices: [], choiceByToken: new Map() };
  }
  if (!Number.isSafeInteger(maxChoices) || maxChoices < 1 || maxChoices > MAX_PHANTOM_DIVE_CHOICES ||
      !Array.isArray(targets) || targets.length < 1 || targets.length > 6) {
    return { ok: false, reasonCode: 'UNSUPPORTED_PHANTOM_DIVE_TARGET_COUNT', choices: [], choiceByToken: new Map() };
  }
  const seen = new Set();
  const eligible = [];
  for (const row of targets) {
    if (!row || row.ownerSeat !== 'opponent' || row.zone !== 'bench' ||
        !Number.isSafeInteger(row.index) || row.index < 0 ||
        !row.target || typeof row.target !== 'object' ||
        !Number.isSafeInteger(row.target.player) ||
        !Number.isSafeInteger(row.target.slot) ||
        row.target.index !== row.index ||
        !Number.isSafeInteger(row.maxAllowedDamage) || row.maxAllowedDamage < 0) {
      return { ok: false, reasonCode: 'INVALID_PHANTOM_DIVE_TARGET_DESCRIPTOR', choices: [], choiceByToken: new Map() };
    }
    const key = 'opponent:bench:' + row.index;
    if (seen.has(key)) {
      return { ok: false, reasonCode: 'DUPLICATE_PHANTOM_DIVE_TARGET', choices: [], choiceByToken: new Map() };
    }
    seen.add(key);
    if (row.maxAllowedDamage === 0) continue;
    eligible.push(row);
  }
  eligible.sort((a, b) => a.index - b.index);
  if (eligible.length < 1 || eligible.length > 6) {
    return { ok: false, reasonCode: 'NO_LEGAL_PHANTOM_DIVE_TARGETS', choices: [], choiceByToken: new Map() };
  }
  const allocations = enumerateWeakCompositions(PHANTOM_DIVE_DAMAGE / DAMAGE_MULTIPLE, eligible.length);
  if (allocations.length > maxChoices) {
    return { ok: false, reasonCode: 'PHANTOM_DIVE_CHOICE_LIMIT_EXCEEDED', choices: [], choiceByToken: new Map() };
  }
  const choices = [];
  const choiceByToken = new Map();
  let nativeValidationCount = 0;
  for (const units of allocations) {
    const label = allocationLabel(eligible, units);
    const token = 'pd1:' + label.slice(ALLOCATION_LABEL_PREFIX.length);
    const placements = eligible.flatMap((target, index) => units[index] > 0
      ? [{ target: target.target, damage: units[index] * DAMAGE_MULTIPLE }]
      : []);
    if (parsePhantomDiveAllocationLabel(label) === null || choiceByToken.has(token)) {
      return { ok: false, reasonCode: 'PHANTOM_DIVE_ALLOCATION_ENCODING_FAILURE', choices: [], choiceByToken: new Map() };
    }
    if (validateResult !== null) {
      if (typeof validateResult !== 'function') {
        return { ok: false, reasonCode: 'INVALID_NATIVE_VALIDATOR_CALLBACK', choices: [], choiceByToken: new Map() };
      }
      let validation;
      try { validation = validateResult(placements); }
      catch { validation = false; }
      nativeValidationCount += 1;
      if (validation !== true && validation?.valid !== true) continue;
    }
    choices.push({ token, kind: 'allocation', label });
    choiceByToken.set(token, placements);
  }
  if (choices.length === 0) {
    return { ok: false, reasonCode: validateResult ? 'NO_NATIVE_VALID_ALLOCATION' : 'NO_LEGAL_PHANTOM_DIVE_TARGETS',
      choices: [], choiceByToken: new Map(), nativeValidationCount };
  }
  return { ok: true, reasonCode: null, choices, choiceByToken,
    nativeValidated: typeof validateResult === 'function', nativeValidationCount };
}

function evaluatePhantomDiveAllocationChoice(choice, observation) {
  const rows = parsePhantomDiveAllocationLabel(choice?.label);
  if (!rows) return null;
  const bench = list(observation?.opponentPublic?.bench);
  let prizes = 0;
  let kos = 0;
  let progress = 0;
  let wasted = 0;
  for (const row of rows) {
    const pokemon = bench[row.index];
    const hp = remainingHp(pokemon);
    if (!pokemon || hp <= 0) return null;
    const effective = Math.min(row.damage, hp);
    const knockedOut = row.damage >= hp;
    if (knockedOut) {
      prizes += prizeValue(pokemon);
      kos += 1;
      wasted += Math.max(0, row.damage - hp) / DAMAGE_MULTIPLE;
    } else {
      const counters = effective / DAMAGE_MULTIPLE;
      const nearKoBonus = hp - row.damage <= 30 ? 30 : 0;
      progress += counters * (targetPriority(pokemon, observation) + prizeValue(pokemon) * 10) + nearKoBonus;
    }
  }
  const ownPrizeCount = observation?.ownPublic?.prizeCount;
  const active = observation?.opponentPublic?.active;
  const activeHp = remainingHp(active);
  const activePrizes = activeHp >= 0 && activeHp <= 0 ? prizeValue(active) : 0;
  const immediateWin = Number.isSafeInteger(ownPrizeCount) && ownPrizeCount > 0 &&
    prizes + activePrizes >= ownPrizeCount;
  const score = (immediateWin ? 1e12 : 0) + prizes * 1e9 + kos * 1e7 + progress * 100 - wasted * 10;
  return { score, prizes, kos, progress, wasted, immediateWin, allocations: rows };
}

function choosePhantomDiveAllocation(choices, observation) {
  const ranked = list(choices).map((choice, index) => ({
    choice,
    index,
    evaluation: evaluatePhantomDiveAllocationChoice(choice, observation)
  })).filter(row => row.evaluation && row.choice?.kind === 'allocation' &&
    typeof row.choice?.token === 'string' && row.choice.token.length > 0)
    .sort((a, b) => b.evaluation.score - a.evaluation.score || a.index - b.index);
  return ranked.length > 0
    ? { kind: 'select-choice', token: ranked[0].choice.token }
    : { kind: 'abstain', reasonCode: 'NO_LEGAL_PHANTOM_DIVE_ALLOCATION' };
}

return {
  ALLOCATION_LABEL_PREFIX,
  DAMAGE_MULTIPLE,
  MAX_PHANTOM_DIVE_CHOICES,
  PHANTOM_DIVE_DAMAGE,
  choosePhantomDiveAllocation,
  enumeratePhantomDiveAllocationChoices,
  enumerateWeakCompositions,
  evaluatePhantomDiveAllocationChoice,
  parsePhantomDiveAllocationLabel
};

})();
const {choosePhantomDiveAllocation,evaluatePhantomDiveAllocationChoice}=phantomPolicy;

let activePolicyAudit = null;
function createPolicyAuditContext(request) {
  const source = request?.prompt ? request.prompt.choices : request?.actionFrontier?.items;
  const evaluations = Array.isArray(source) ? source.map(item => ({
    token: item.token,
    status: 'not-evaluated',
    score: null,
    reasonCode: 'NOT_EVALUATED_BY_SELECTED_BRANCH'
  })) : [];
  return {
    policyVersion: POLICY_VERSION,
    decisionKind: request?.observation?.decisionKind ?? 'unknown',
    selectionRuleCode: 'POLICY_BRANCH_NOT_SET',
    tieBreakCode: 'NONE',
    evaluations,
    byToken: new Map(evaluations.map(row => [row.token, row]))
  };
}

function setPolicyAuditRule(selectionRuleCode, tieBreakCode = 'NONE') {
  if (!activePolicyAudit) return;
  activePolicyAudit.selectionRuleCode = selectionRuleCode;
  activePolicyAudit.tieBreakCode = tieBreakCode;
}

function recordPolicyAuditScore(token, score, reasonCode = 'NO_SCORING_BRANCH', components = null) {
  if (!activePolicyAudit) return;
  const row = activePolicyAudit.byToken.get(token);
  if (!row) return;
  if (Number.isFinite(score)) {
    row.status = 'scored';
    row.score = score;
    row.reasonCode = null;
  } else {
    row.status = 'not-evaluated';
    row.score = null;
    row.reasonCode = reasonCode;
  }
  if (Array.isArray(components)) {
    row.componentScores = components.map(component => ({
      name: component.name,
      score: Number.isFinite(component.score) ? component.score : null,
      reasonCode: Number.isFinite(component.score) ? null : 'NO_MATCHING_SCORE_BRANCH'
    }));
  }
}

function recordPolicyAuditRule(token, reasonCode = 'RULE_SELECTED') {
  if (!activePolicyAudit) return;
  const row = activePolicyAudit.byToken.get(token);
  if (!row || row.status === 'scored') return;
  row.status = 'rule-selected';
  row.score = null;
  row.reasonCode = reasonCode;
}

function finishPolicyAudit(decision) {
  const selectedTokens = decision.kind === 'select-action' || decision.kind === 'select-choice'
    ? [decision.token]
    : decision.kind === 'select-choices' ? decision.tokens.slice() : [];
  if (decision.kind === 'abstain') {
    activePolicyAudit.selectionRuleCode = 'ABSTAIN_POLICY_DECISION';
    activePolicyAudit.tieBreakCode = 'NONE';
  } else if (activePolicyAudit.selectionRuleCode === 'POLICY_BRANCH_NOT_SET') {
    activePolicyAudit.selectionRuleCode = 'POLICY_SELECTED_BY_BRANCH';
  }
  for (const token of selectedTokens) {
    const row = activePolicyAudit.byToken.get(token);
    if (row && row.status === 'not-evaluated') {
      row.status = 'rule-selected';
      row.score = null;
      if (row.reasonCode === 'NOT_EVALUATED_BY_SELECTED_BRANCH') {
        row.reasonCode = 'SELECTED_BY_POLICY_RULE';
      }
    }
  }
  return {
    schema: 'agent6-policy-audit-v1',
    policyVersion: activePolicyAudit.policyVersion,
    decisionKind: activePolicyAudit.decisionKind,
    decisionType: decision.kind,
    selectionRuleCode: activePolicyAudit.selectionRuleCode,
    tieBreakCode: activePolicyAudit.tieBreakCode,
    selectedTokens,
    evaluations: activePolicyAudit.evaluations.map(row => ({
      token: row.token,
      status: row.status,
      score: row.score,
      reasonCode: row.reasonCode,
      ...(row.componentScores ? { componentScores: row.componentScores } : {})
    }))
  };
}

function developmentSetupDecision(request) {
 const p=request.prompt,o=request.observation,m=p.publicMetadata??{},c=p.choices??[];
 if(o.phase!==1||p.source?.sourceKind!=='engine'||p.source.sourcePrinting!==null)return null;
 if(p.promptType==='ConfirmPrompt'&&p.description==='GO_FIRST'&&m.selectionType==='confirm'){
   setPolicyAuditRule('ENGINE_GO_FIRST_SECOND','EXPLICIT_CHOICE');
   const choice=c.find(x=>x.kind==='confirm'&&/^no$/i.test(x.label??''));
   return choice?{kind:'select-choice',token:choice.token}:{kind:'abstain',reasonCode:'UNRECOGNIZED_GO_FIRST_CHOICES'};
 }
 if(p.promptType==='SelectPrompt'&&p.description==='WANT_TO_DRAW_CARDS'&&m.selectionType==='option'){
   setPolicyAuditRule('ENGINE_MAX_MULLIGAN_DRAW','DRAW_COUNT_DESC_CHOICE_INDEX_ASC');
   const options=c.filter(x=>x.kind==='option').map(choice=>({choice,score:Number(String(choice.label??'').match(/^Draw (\d+) card\(s\)$/i)?.[1])})).filter(row=>Number.isSafeInteger(row.score));
   for(const row of options)recordPolicyAuditScore(row.choice.token,row.score);
   options.sort((a,b)=>b.score-a.score);
   return options.length===c.length&&options.length?{kind:'select-choice',token:options[0].choice.token}:{kind:'abstain',reasonCode:'INVALID_MULLIGAN_DRAW_OPTIONS'};
 }
 if(p.promptType==='ChooseCardsPrompt'&&p.description==='CHOOSE_STARTING_POKEMONS'&&m.selectionType==='card-combination'&&m.ownerSeat==='actor'&&m.sourceZone==='hand'&&m.isOwnerVisible===true){
   setPolicyAuditRule('ENGINE_STARTING_BASICS_ORDER','SCORE_DESC_NATIVE_ORDER');
   const min=m.minimumCount,max=m.maximumCount;
   if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||min<0||max<min)return {kind:'abstain',reasonCode:'INVALID_STARTING_POKEMON_PROMPT'};
   const score=choice=>matches(choice,PRINT.budew)?200:matches(choice,PRINT.regidragoV)?180:matches(choice,PRINT.latias)?100:40;
   const ranked=c.filter(x=>x.kind==='card'&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.sourceZone==='hand'&&x.publicMetadata?.isOwnerVisible===true).map(choice=>({choice,score:score(choice)}));
   for(const row of ranked)recordPolicyAuditScore(row.choice.token,row.score);
   ranked.sort((a,b)=>b.score-a.score);
   const capacity=list(o.ownPublic.bench).filter(slot=>slot===null).length+(o.ownPublic.active===null?1:0);
   const chosen=[];
   if(min===1&&o.ownPublic.active===null&&ranked.length)chosen.push(ranked.shift().choice);
   if(min===1&&!chosen.length)return {kind:'abstain',reasonCode:'NO_VISIBLE_STARTING_POKEMON'};
   // Do not bench draw/search-on-play Basics during setup; keep liabilities low.
   for(const row of ranked){if(chosen.length>=Math.min(max,capacity))break;
      if(matches(row.choice,PRINT.regidragoV)||matches(row.choice,PRINT.latias))chosen.push(row.choice);
   }
   if(chosen.length<min||chosen.length>max)return {kind:'abstain',reasonCode:'NO_VISIBLE_STARTING_POKEMON'};
   if(chosen.length)return {kind:'select-choices',tokens:chosen.map(x=>x.token)};
   const empty=c.find(x=>x.kind==='empty-selection');
   return empty?{kind:'select-choice',token:empty.token}:{kind:'abstain',reasonCode:'NO_EMPTY_BENCH_SELECTION'};
 }
 return null;
}
function developmentNormalizePrompt(prompt,decision){
  if(decision.kind==='select-choices'&&decision.tokens.length===0){
    const empty=prompt.choices.find(x=>x.kind==='empty-selection'||x.kind==='cancel');
    if(empty)return {kind:'select-choice',token:empty.token};
  }
  if(decision.kind!=='select-choice')return decision;
  const chosen=prompt.choices.find(x=>x.token===decision.token);
  return chosen&&chosen.kind!=='empty-selection'&&chosen.kind!=='cancel'&&
    ['card-combination','pokemon','energy-payment','prize-slots','card-order'].includes(prompt.publicMetadata?.selectionType)?
    {kind:'select-choices',tokens:[decision.token]}:decision;
}
const PRINT = Object.freeze({
  regidragoV: /^Regidrago V SIT(?: 135)?$/i,
  regidragoVstar: /^Regidrago VSTAR SIT(?: 136)?$/i,
  budew: /^Budew ASC(?: 16)?$/i,
  dragapult: /^Dragapult ex TWM(?: 130)?$/i,
  dialga: /^Dialga-GX UPR(?: 100)?$/i,
  koraidon: /^Koraidon ex TEF(?: 120)?$/i,
  kyurem: /^Kyurem SFA(?: 47)?$/i,
  goodra: /^Hisuian Goodra VSTAR LOR(?: 136)?$/i,
  dedenne: /^Dedenne-GX UNB(?: 57)?$/i,
  squawk: /^Squawkabilly ex PAL(?: 169)?$/i,
  tapuLele: /^Tapu Lele-GX GRI(?: 60)?$/i,
  latias: /^Latias ex SSP(?: 76)?$/i,
  marshadow: /^Marshadow UNB(?: 81)?$/i,
  wobbuffet: /^Wobbuffet PHF(?: 36)?$/i,
  battleVip: /^Battle VIP Pass FST(?: 225)?$/i,
  quickBall: /^Quick Ball SSH(?: 179)?$/i,
  treasure: /^Mysterious Treasure FLI(?: 113)?$/i,
  compressor: /^Battle Compressor PHF(?: 92)?$/i,
  heavyBall: /^Hisuian Heavy Ball ASR(?: 146)?$/i,
  primeCatcher: /^Prime Catcher TEF(?: 157)?$/i,
  muscleBand: /^Muscle Band XY(?: 121)?$/i,
  parallelCity: /^Parallel City BKT(?: 145)?$/i,
  doubleDragon: /^Double Dragon Energy ROS(?: 97)?$/i,
  grassEnergy: /^Grass Energy MEE\b/i,
  fireEnergy: /^Fire Energy MEE\b/i,
  research: /^Professor's Research /i,
  guzma: /^Guzma BUS(?: 115)?$/i,
  raihan: /^Raihan EVS(?: 152)?$/i,
  crispin: /^Crispin SCR(?: 133)?$/i,
  faba: /^Faba LOT(?: 208)?$/i,
  iono: /^Iono PAL(?: 185)?$/i,
  carmine: /^Carmine TWM(?: 145)?$/i,
  lillie: /^Lillie's Determination /i,
  marnie: /^Marnie CPA(?: 56)?$/i,
  superRod: /^Super Rod PAL(?: 188)?$/i,
  vsSeeker: /^VS Seeker PHF(?: 109)?$/i,
});

const EXECUTABLE = new Set(['play-card', 'attack', 'retreat', 'use-ability', 'use-stadium', 'pass']);

function list(value) { return Array.isArray(value) ? value : []; }
function printingValue(value) {
  if (typeof value === 'string') return value;
  if (typeof value?.printing === 'string') return value.printing;
  if (typeof value?.fullName === 'string') return value.fullName;
  if (typeof value?.publicMetadata?.cardPrinting === 'string') return value.publicMetadata.cardPrinting;
  if (typeof value?.publicMetadata?.targetPrinting === 'string') return value.publicMetadata.targetPrinting;
  if (typeof value?.publicMetadata?.printing === 'string') return value.publicMetadata.printing;
  if (typeof value?.publicMetadata?.sourcePrinting === 'string') return value.publicMetadata.sourcePrinting;
  return '';
}
function matches(value, pattern) { return pattern.test(printingValue(value)); }
function boardSlots(player) { return [player?.active, ...list(player?.bench)].filter(Boolean); }
function boardHas(player, pattern) { return boardSlots(player).some(pokemon => matches(pokemon, pattern)); }
function boardCount(player, pattern) { return boardSlots(player).filter(pokemon => matches(pokemon, pattern)).length; }
function hasBenchSpace(player) { const bench = list(player?.bench); return bench.length < 5 || bench.some(slot => !slot); }
function discardHas(player, pattern) { return list(player?.discard).some(card => matches(card, pattern)); }
function handHas(hand, pattern) { return list(hand).some(card => matches(card, pattern)); }
function handSize(observation) { return list(observation?.ownHand).length; }
function remainingHp(pokemon) {
  if (!pokemon || !Number.isFinite(pokemon.hp) || !Number.isFinite(pokemon.damage)) return -1;
  return pokemon.hp - pokemon.damage;
}
function metadata(item) { return item?.publicMetadata ?? {}; }
function actionPrinting(item) { return item?.actorPrinting ?? item?.targetPrinting ?? metadata(item).sourcePrinting ?? item?.label ?? ''; }
function sourceText(prompt) {
  return [prompt?.source?.effectName, prompt?.source?.sourceEffect, prompt?.source?.sourceAttack,
    prompt?.source?.printing, prompt?.source?.sourcePrinting, prompt?.source?.cardPrinting,
    prompt?.source?.label, prompt?.publicMetadata?.sourceEffect, prompt?.publicMetadata?.effectName,
    prompt?.publicMetadata?.cardPrinting].filter(Boolean).join(' ').toLowerCase();
}
function opponentThreats(observation) {
  const opponent = observation?.opponentPublic ?? {};
  return {
    mimikyu: boardHas(opponent, /^Mimikyu GRI(?: 58)?$/i),
    clefairy: boardHas(opponent, /^Lillie's Clefairy ex JTG(?: 56)?$/i)
  };
}
function payloadCount(own) {
  return [PRINT.dragapult, PRINT.dialga, PRINT.koraidon, PRINT.kyurem, PRINT.goodra]
    .filter(pattern => discardHas(own, pattern)).length;
}
function stadiumName(observation) {
  return [...list(observation?.ownPublic?.stadium), ...list(observation?.opponentPublic?.stadium)]
    .map(printingValue).join(' ');
}
function hasSupporterInHand(observation) {
  return list(observation?.ownHand).some(card => /Supporter/i.test(printingValue(card)) ||
    /Professor's Research|Guzma|Iono|Carmine|Raihan|Crispin|Faba|Marnie|Lillie's Determination/i.test(printingValue(card)));
}
function ownEnergyCount(observation) {
  return boardSlots(observation?.ownPublic).reduce((sum, pokemon) => sum + list(pokemon.energies).length, 0);
}
function hasRegidragoReady(observation) {
  const own = observation?.ownPublic ?? {};
  return boardHas(own, PRINT.regidragoVstar) || boardHas(own, PRINT.regidragoV);
}
function candidateTargetPriority(pokemon, observation) {
  if (matches(pokemon, /^Mimikyu GRI(?: 58)?$/i)) {
    return discardHas(observation.opponentPublic, PRINT.dialga) ? 240 : 200;
  }
  if (matches(pokemon, /^Lillie's Clefairy ex JTG(?: 56)?$/i)) return 190;
  if (matches(pokemon, /^Shadow Rider Calyrex VMAX CRE(?: 75)?$/i)) return 150;
  if (matches(pokemon, /^Latias ex SSP(?: 76)?$/i)) return 120;
  return 50 + Math.max(0, 200 - remainingHp(pokemon)) / 10;
}
function rankChoices(choices, score, limit) {
  return list(choices).map((choice, index) => ({ choice, index, score: score(choice) }))
    .map(row=>{recordPolicyAuditScore(row.choice.token,row.score);return row;})
    .filter(row => row.score > 0 && typeof row.choice?.token === 'string')
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Number.isSafeInteger(limit) ? limit : list(choices).length);
}
function selectOne(choices, score, reasonCode) {
  const best = rankChoices(choices, score, 1)[0];
  return best ? { kind: 'select-choice', token: best.choice.token } : { kind: 'abstain', reasonCode };
}
function selectMany(choices, score, minimum, maximum, reasonCode) {
  const selected = rankChoices(choices, score, maximum).map(row => row.choice.token);
  if (selected.length < minimum) return { kind: 'abstain', reasonCode };
  return { kind: 'select-choices', tokens: selected };
}

function supporterPriority(choice, observation) {
  const value = printingValue(choice);
  const threats = opponentThreats(observation);
  if (PRINT.guzma.test(value)) return threats.mimikyu || threats.clefairy ? 240 : 90;
  if (PRINT.primeCatcher.test(value)) return threats.mimikyu || threats.clefairy ? 250 : 120;
  if (PRINT.research.test(value) || PRINT.iono.test(value) || PRINT.carmine.test(value) ||
      PRINT.lillie.test(value) || PRINT.marnie.test(value)) return handSize(observation) <= 3 ? 190 : 80;
  if (PRINT.crispin.test(value)) return ownEnergyCount(observation) < 3 ? 180 : 75;
  if (PRINT.raihan.test(value)) return 155;
  if (PRINT.faba.test(value)) return 140;
  return 30;
}

function discardCostPriority(choice, observation) {
  const value = printingValue(choice);
  const own = observation?.ownPublic ?? {};
  if (PRINT.dragapult.test(value) || PRINT.dialga.test(value) || PRINT.koraidon.test(value) ||
      PRINT.kyurem.test(value) || PRINT.goodra.test(value)) {
    const pattern = [PRINT.dragapult, PRINT.dialga, PRINT.koraidon, PRINT.kyurem, PRINT.goodra]
      .find(candidate => candidate.test(value));
    return discardHas(own, pattern) ? 180 : 0;
  }
  if (/Grass Energy|Fire Energy/i.test(value)) return ownEnergyCount(observation) >= 4 ? 150 : 70;
  if (/Double Dragon Energy/i.test(value)) return ownEnergyCount(observation) >= 5 ? 130 : 0;
  if (/Professor's Research|Marnie|Iono|Carmine|Lillie's Determination/i.test(value)) {
    return list(observation?.ownHand).filter(card => /Professor's Research|Marnie|Iono|Carmine|Lillie's Determination/i.test(printingValue(card))).length > 1 ? 120 : 35;
  }
  if (/Budew ASC 16/i.test(value) && boardHas(own, PRINT.budew)) return 95;
  return 20;
}

function scoreAttack(item, observation) {
  const name = item?.attackName ?? metadata(item).sourceAttack ?? item?.label ?? '';
  const own = observation?.ownPublic ?? {};
  if (name === 'Apex Dragon') return payloadCount(own) > 0 ? 210 : 75;
  if (name === 'Itchy Pollen') return 205;
  if (name === 'Dragon Laser') return 105;
  if (name === 'Celestial Roar') return ownEnergyCount(observation) < 4 ? 125 : 35;
  return 0;
}

function scoreAction(item, request) {
  const observation = request.observation;
  const own = observation.ownPublic;
  const opponent = observation.opponentPublic;
  const threats = opponentThreats(observation);
  const printing = actionPrinting(item);
  const hand = handSize(observation);
  const turn = Number(observation.globalTurn ?? 0);
  const active = own.active;
  const activeIsBudew = matches(active, PRINT.budew);
  const vstarUsed = own.publicTurnRestrictions?.vstarUsed;

  if (item.kind === 'attack') return scoreAttack(item, observation);
  if (item.kind === 'pass') return 0;

  if (item.kind === 'retreat') {
    if (activeIsBudew && hasRegidragoReady(observation) && boardHas(own, PRINT.latias)) return 145;
    if ((matches(active, PRINT.dedenne) || matches(active, PRINT.squawk) || matches(active, PRINT.tapuLele)) &&
        hasRegidragoReady(observation)) return 110;
    return 0;
  }

  if (item.kind === 'use-ability') {
    const effect = metadata(item).sourceEffect ?? metadata(item).abilityName ?? item.label ?? '';
    if (/Legacy Star/i.test(effect) && vstarUsed === false) return 220;
    if (/Dedechange/i.test(effect) && hand <= 3) return 160;
    // Squawk and Seize expires after its owner's opening turn, which is
    // global turn 1 going first or global turn 2 going second.
    if (/Squawk and Seize/i.test(effect) && turn <= 2 && hand <= 3) return 160;
    if (/Resetting Hole/i.test(effect) && /Sky Field|Parallel City/i.test(stadiumName(observation))) return 125;
    return 0;
  }

  if (item.kind === 'use-stadium') {
    return matches(printing, PRINT.parallelCity) && list(opponent.bench).filter(Boolean).length >= 3 ? 95 : 0;
  }

  if (item.kind !== 'play-card') return 0;
  if(matches(printing,PRINT.grassEnergy)||matches(printing,PRINT.fireEnergy)||matches(printing,PRINT.doubleDragon)){
    if(!matches(item.targetPrinting,PRINT.regidragoV)&&!matches(item.targetPrinting,PRINT.regidragoVstar))return 0;
    const target=boardSlots(own).find(p=>p.printing===item.targetPrinting);
    const attached=list(target?.energies);
    if(attached.length>=3)return 15;
    return (matches(printing,PRINT.doubleDragon)?215:185)+Math.max(0,3-attached.length)*5;
  }

  if (matches(printing, PRINT.battleVip)) {
    // Active Regidrago V alone does not fill the Bench: VIP can still get
    // Budew plus a second attacker. The card works on either player's first
    // turn, corresponding to global turn 1 or 2.
    const regidragoCount=boardSlots(own).filter(pokemon=>
      matches(pokemon,PRINT.regidragoV)||matches(pokemon,PRINT.regidragoVstar)).length;
    return turn <= 2 && hasBenchSpace(own) &&
      (regidragoCount < 2 || !boardHas(own, PRINT.budew)) ? 210 : 0;
  }
  if (matches(printing, PRINT.regidragoV)) return !boardHas(own, PRINT.regidragoV) && hasBenchSpace(own) ? 185 : 0;
  if (matches(printing, PRINT.regidragoVstar)) return boardHas(own, PRINT.regidragoV) && !boardHas(own, PRINT.regidragoVstar) ? 205 : 0;
  if (matches(printing, PRINT.budew)) return !boardHas(own, PRINT.budew) && hasBenchSpace(own) ? 190 : 0;
  if (matches(printing, PRINT.latias)) return !boardHas(own, PRINT.latias) && hasBenchSpace(own) ? 140 : 0;
  if (matches(printing, PRINT.compressor)) return payloadCount(own) < 3 ? 170 : 65;
  if (matches(printing, PRINT.treasure)) return !boardHas(own, PRINT.regidragoVstar) ? 150 : 90;
  if (matches(printing, PRINT.quickBall)) return !boardHas(own, PRINT.regidragoV) || !boardHas(own, PRINT.budew) ? 140 : 55;
  if (matches(printing, PRINT.dedenne)) return hand <= 3 ? 155 : 35;
  if (matches(printing, PRINT.squawk)) return turn <= 2 ? (hand <= 3 ? 155 : 35) : 0;
  if (matches(printing, PRINT.tapuLele)) return !hasSupporterInHand(observation) ? 135 : 40;
  const gustPriority = threats.mimikyu ? (discardHas(opponent, PRINT.dialga) ? 250 : 230) :
    (threats.clefairy ? 225 : 95);
  if (matches(printing, PRINT.guzma)) return gustPriority - 10;
  if (matches(printing, PRINT.primeCatcher)) return gustPriority;
  if (matches(printing, PRINT.muscleBand)) return matches(active, PRINT.regidragoVstar) && !list(active.tools).some(tool => matches(tool, PRINT.muscleBand)) ? 120 : 35;
  if (matches(printing, PRINT.parallelCity)) return list(opponent.bench).filter(Boolean).length >= 3 ? 105 : 35;
  if (matches(printing, PRINT.faba)) return boardSlots(opponent).some(pokemon =>
    list(pokemon.tools).some(tool => /Stealthy Hood|Float Stone/i.test(printingValue(tool)))) ? 130 : 35;
  if (matches(printing, PRINT.marshadow)) return /Sky Field/i.test(stadiumName(observation)) ? 130 : 35;
  if (matches(printing, PRINT.crispin)) return ownEnergyCount(observation) < 3 ? 135 : 55;
  if (matches(printing, PRINT.raihan)) return request.publicEventReceipt?.priorOpponentTurnKO?.any === true ? 155 : 40;
  if (matches(printing, PRINT.research) || matches(printing, PRINT.iono) || matches(printing, PRINT.carmine) ||
      matches(printing, PRINT.lillie) || matches(printing, PRINT.marnie)) return hand <= 4 ? 130 : 35;
  if (matches(printing, PRINT.vsSeeker)) return list(own.discard).some(card => /Guzma|Professor's Research|Raihan|Crispin/i.test(printingValue(card))) ? 110 : 35;
  if (matches(printing, PRINT.superRod)) return list(own.discard).some(card => /Energy|Regidrago|Dragapult|Dialga|Koraidon|Kyurem|Goodra/i.test(printingValue(card))) ? 95 : 25;
  if (matches(printing, PRINT.heavyBall)) return 100;
  if (matches(printing, PRINT.wobbuffet)) return 45;
  return 0;
}

function ownSwitchPriority(choice, observation) {
  const pokemon = targetPokemonFromChoice(choice, observation);
  if (matches(pokemon, PRINT.regidragoVstar)) return 220;
  if (matches(pokemon, PRINT.regidragoV) && list(pokemon.energies).length > 0) return 190;
  if (matches(pokemon, PRINT.latias)) return 130;
  if (matches(pokemon, PRINT.budew)) return 70;
  return 30 + Math.max(0, 200 - remainingHp(pokemon)) / 20;
}

function gustChoicePriority(choice, observation) {
  if (choice?.publicMetadata?.ownerSeat === 'actor') {
    return ownSwitchPriority(choice, observation);
  }
  return candidateTargetPriority(choice, observation);
}

function targetPokemonFromChoice(choice, observation) {
  const meta = choice?.publicMetadata ?? {};
  const owner = meta.ownerSeat;
  const zone = meta.targetZone ?? meta.zone;
  const index = Number.isSafeInteger(meta.benchIndex) ? meta.benchIndex : meta.slotIndex;
  const player = owner === 'actor' ? observation?.ownPublic :
    (owner === 'opponent' ? observation?.opponentPublic : null);
  if (player && zone === 'active') return player.active ?? null;
  if (player && zone === 'bench' && Number.isSafeInteger(index)) return list(player.bench)[index] ?? null;
  return {
    printing: choice?.printing ?? choice?.label ?? '',
    hp: choice?.hp,
    damage: choice?.damage,
    printed: choice?.printed
  };
}

function promptDecision(request, options = {}) {
  const prompt = request.prompt;
  const choices = list(prompt?.choices);
  const metadata = prompt?.publicMetadata ?? {};
  const context = sourceText(prompt)+' '+String(prompt.description??'').toLowerCase();
  const own = request.observation.ownPublic;
  const min = Number.isSafeInteger(metadata.minimumCount) ? metadata.minimumCount : 1;
  const max = Number.isSafeInteger(metadata.maximumCount) ? metadata.maximumCount :
    (Number.isSafeInteger(metadata.count) ? metadata.count : min);

  if(prompt.source?.sourceKind==='engine'&&prompt.promptType==='ChoosePokemonPrompt'&&own.active===null){
    return selectMany(choices,choice=>ownSwitchPriority(choice,request.observation),min,max,'NO_VISIBLE_PROMOTION');
  }
  if(prompt.promptType==='ChoosePrizePrompt'&&metadata.selectionType==='prize-slots'){
    const required=metadata.requiredCount??metadata.minimumCount??1;
    const picked=choices.filter(choice=>choice.kind==='prize-slot').slice(0,required);
    if(picked.length===required)return {kind:'select-choices',tokens:picked.map(choice=>choice.token)};
  }
  if (prompt.promptType === 'PutDamagePrompt') {
    const isPhantomDive = /phantom dive|dragapult ex twm 130/i.test(context);
    if (!isPhantomDive) return { kind: 'abstain', reasonCode: 'UNSUPPORTED_PUT_DAMAGE_PROMPT' };
    if (options.allowPhantomDiveAllocation !== true) {
      return { kind: 'abstain', reasonCode: 'PHANTOM_DIVE_ALLOCATION_DISABLED' };
    }
    for(const choice of choices){const row=evaluatePhantomDiveAllocationChoice(choice,request.observation);if(row)recordPolicyAuditScore(choice.token,row.score);}
    return choosePhantomDiveAllocation(choices, request.observation);
  }

  if (prompt.promptType === 'ChooseAttackPrompt' && /apex dragon/i.test(context)) {
    const supportedChoices = options.allowPhantomDiveAllocation === true ? choices :
      choices.filter(choice => !/phantom dive/i.test([
        choice?.attackName, choice?.publicMetadata?.sourceAttack, choice?.label
      ].filter(Boolean).join(' ')));
    for(const row of rankApexChoices(supportedChoices,request.observation))recordPolicyAuditScore(row.choice.token,row.evaluation.score);
    return chooseApexAttack(supportedChoices, request.observation);
  }

  if (metadata.selectionType === 'card-combination' || metadata.selectionType === 'pokemon' ||
      metadata.selectionType === 'card-order' || metadata.selectionType === 'energy-payment') {
    if (/wonder tag|tapu lele-gx|vs seeker/i.test(context)) {
      return selectMany(choices, choice => supporterPriority(choice, request.observation), min, max,
        'NO_SUPPORTER_TARGET');
    }
    if (/super rod/i.test(context)) {
      return selectMany(choices, choice => {
        const value = printingValue(choice);
        if (PRINT.grassEnergy.test(value) || PRINT.fireEnergy.test(value)) return 180;
        if (PRINT.regidragoVstar.test(value) || PRINT.regidragoV.test(value)) return 170;
        if (PRINT.dragapult.test(value) || PRINT.dialga.test(value) || PRINT.koraidon.test(value) ||
            PRINT.goodra.test(value) || PRINT.kyurem.test(value)) return 150;
        return 20;
      }, min, max, 'NO_SUPER_ROD_RECOVERY');
    }
    if (/raihan/i.test(context)) {
      return selectMany(choices, choice => {
        const value = printingValue(choice);
        if (PRINT.primeCatcher.test(value) && (opponentThreats(request.observation).mimikyu || opponentThreats(request.observation).clefairy)) return 240;
        if (PRINT.regidragoVstar.test(value) && !boardHas(own, PRINT.regidragoVstar)) return 220;
        if (PRINT.compressor.test(value)) return 180;
        if (PRINT.doubleDragon.test(value)) return 160;
        return 30;
      }, min, max, 'NO_RAIHAN_SEARCH_TARGET');
    }
    if (/battle compressor/i.test(context)) {
      const priorities = [
        [PRINT.dialga, 220], [PRINT.dragapult, 205], [PRINT.koraidon, 195],
        [PRINT.goodra, 180], [PRINT.kyurem, 160], [PRINT.regidragoV, 120]
      ];
      return selectMany(choices, choice => {
        const value = printingValue(choice);
        const row = priorities.find(([pattern]) => pattern.test(value));
        return row && !discardHas(own, row[0]) ? row[1] : 0;
      }, min, max, 'NO_UNDISCARDED_DRAGON_PAYLOAD');
    }
    if (/legacy star/i.test(context)) {
      return selectMany(choices, choice => {
        const value = printingValue(choice);
        if (/Prime Catcher|Double Dragon Energy/i.test(value)) return 220;
        if (/Regidrago VSTAR|Guzma|Battle Compressor/i.test(value)) return 185;
        if (/Dragapult|Dialga|Koraidon|Goodra|Kyurem/i.test(value)) return 150;
        return 30;
      }, min, max, 'NO_LEGACY_STAR_RECOVERY');
    }
    if (/guzma|prime catcher/i.test(context) && metadata.selectionType === 'pokemon') {
      return selectMany(choices, choice => gustChoicePriority(choice, request.observation), min, max, 'NO_GUST_TARGET');
    }
    if (/phantom dive/i.test(context) && metadata.selectionType === 'pokemon') {
      return { kind: 'abstain', reasonCode: 'PHANTOM_DIVE_COUNTER_ALLOCATION_UNSUPPORTED' };
    }
    if (/trifrost/i.test(context) && metadata.selectionType === 'pokemon') {
      return selectMany(choices, choice => {
        const pokemon = targetPokemonFromChoice(choice, request.observation);
        const hp = remainingHp(pokemon);
        return hp > 0 && hp <= 110 ? 220 - hp + candidateTargetPriority(pokemon, request.observation) / 10 : 20;
      }, min, max, 'NO_TRIFROST_TARGET');
    }
    if (/dragon laser|frost spear/i.test(context) && metadata.selectionType === 'pokemon') {
      const threshold = /dragon laser/i.test(context) ? 30 : 20;
      return selectMany(choices, choice => {
        const pokemon = targetPokemonFromChoice(choice, request.observation);
        const hp = remainingHp(pokemon);
        return hp > 0 ? (hp <= threshold ? 220 : 80) + candidateTargetPriority(pokemon, request.observation) / 10 - hp / 20 : 0;
      }, min, max, 'NO_BENCH_DAMAGE_TARGET');
    }
    if (/parallel city/i.test(context)) {
      return selectMany(choices, choice => /opponent.*bench|bench.*3|three/i.test(choice.label ?? '') ? 200 : 40,
        min, max, 'NO_PARALLEL_CITY_MODE');
    }
    if (/faba/i.test(context)) {
      return selectMany(choices, choice => /Stealthy Hood|Float Stone|Special Energy|Double Dragon Energy/i.test(printingValue(choice)) ? 200 : 30,
        min, max, 'NO_FABA_TARGET');
    }
    if (/hisuian heavy ball/i.test(context)) {
      return selectMany(choices, choice => /Regidrago VSTAR|Regidrago V|Dialga-GX|Dragapult ex/i.test(printingValue(choice)) ? 180 : 40,
        min, max, 'NO_HEAVY_BALL_TARGET');
    }
    if (/quick ball|mysterious treasure/i.test(context) && (/discard/i.test(context)||metadata.sourceZone==='hand')) {
      return selectMany(choices, choice => discardCostPriority(choice, request.observation), min, max, 'NO_SAFE_DISCARD');
    }
    if (/quick ball|mysterious treasure|battle vip pass|wonder tag|search/i.test(context)) {
      return selectMany(choices, choice => {
        const value = printingValue(choice);
        if (PRINT.regidragoVstar.test(value) && boardHas(own, PRINT.regidragoV) && !boardHas(own, PRINT.regidragoVstar)) return 220;
        if (PRINT.regidragoV.test(value) && !boardHas(own, PRINT.regidragoV)) return 210;
        if (PRINT.budew.test(value) && !boardHas(own, PRINT.budew)) return 190;
        if (PRINT.latias.test(value) && !boardHas(own, PRINT.latias)) return 160;
        if (PRINT.squawk.test(value) && handSize(request.observation) <= 3) return 120;
        if (PRINT.dedenne.test(value) && handSize(request.observation) <= 3) return 115;
        if (PRINT.dragapult.test(value) || PRINT.dialga.test(value) || PRINT.koraidon.test(value) ||
            PRINT.goodra.test(value) || PRINT.kyurem.test(value)) return 80;
        return 10;
      }, min, max, 'NO_SEARCH_TARGET');
    }
    if (metadata.selectionType === 'energy-payment') {
      return selectMany(choices, choice => matches(choice, PRINT.doubleDragon) ? 160 :
        (matches(choice, PRINT.grassEnergy) || matches(choice, PRINT.fireEnergy) ? 100 : 40),
      min, max, 'NO_ENERGY_PAYMENT');
    }
    return { kind: 'abstain', reasonCode: 'UNSUPPORTED_MULTI_SELECT_SOURCE' };
  }

  if (prompt.promptType === 'ConfirmPrompt' || prompt.promptType === 'SelectPrompt' ||
      prompt.promptType === 'SelectOptionPrompt') {
    if (/parallel city/i.test(context)) {
      return selectOne(choices, choice => /opponent.*bench|bench.*3|three/i.test(choice.label ?? '') ? 200 : 40,
        'NO_PARALLEL_CITY_MODE');
    }
    const yes = choices.find(choice => /^(yes|true|confirm)$/i.test(choice.label ?? ''));
    const no = choices.find(choice => /^(no|false|decline|cancel)$/i.test(choice.label ?? ''));
    if (/legacy star|dedechange|squawk and seize|wonder tag|tapu lele-gx/i.test(context) && yes) return { kind: 'select-choice', token: yes.token };
    if (no) return { kind: 'select-choice', token: no.token };
    return { kind: 'abstain', reasonCode: 'UNSUPPORTED_OPTIONAL_PROMPT' };
  }

  return { kind: 'abstain', reasonCode: 'UNSUPPORTED_PROMPT_TYPE' };
}

function bestAction(request) {
  const items = list(request.actionFrontier?.items).filter(item => EXECUTABLE.has(item.kind));
  if (items.length === 0) return { kind: 'abstain', reasonCode: 'NO_EXECUTABLE_ACTION' };
  const ranked = items.map((item, index) => ({ item, index, score: scoreAction(item, request) }))
    .map(row=>{recordPolicyAuditScore(row.item.token,row.score);return row;})
    .sort((a, b) => b.score - a.score || a.index - b.index);
  if (ranked[0]?.score > 0) return { kind: 'select-action', token: ranked[0].item.token };
  const pass = items.find(item => item.kind === 'pass');
  return pass ? { kind: 'select-action', token: pass.token } :
    { kind: 'abstain', reasonCode: 'NO_SUPPORTED_ACTION' };
}

function createPolicy({ role, seat, policyVersion, config }) {
  const configKeys = config && typeof config === 'object' && !Array.isArray(config)
    ? Object.keys(config) : null;
  const allocationMode = config?.phantomDiveAllocation ?? 'disabled';
  if (role !== 'opponent' || (seat !== 0 && seat !== 1) ||
      policyVersion !== POLICY_VERSION || configKeys === null ||
      configKeys.some(key => key !== 'phantomDiveAllocation') ||
      !['disabled', 'complete-choice-token-v1'].includes(allocationMode)) {
    throw new Error('AGENT43_POLICY_INIT_MISMATCH');
  }
  const allowPhantomDiveAllocation = allocationMode === 'complete-choice-token-v1';
  function evaluateRequest(request) {
    if (!request || request.role !== 'opponent' || request.seat !== seat ||
        request.observation?.actorSeat !== seat) {
      return { kind: 'abstain', reasonCode: 'ROLE_SEAT_BINDING_MISMATCH' };
    }
    if(request.prompt){
      const setup=developmentSetupDecision(request);
      if(setup)return setup;
      setPolicyAuditRule('CARD_EFFECT_POLICY_BRANCH','NATIVE_CHOICE_ORDER');
      return developmentNormalizePrompt(request.prompt,promptDecision(request,{allowPhantomDiveAllocation}));
    }
    setPolicyAuditRule('ROOT_POLICY_SCORE','SCORE_DESC_NATIVE_ORDER');
    return bestAction(request);
  }
  return Object.freeze({
    decide: evaluateRequest,
    decideWithAudit(request) {
      if(activePolicyAudit!==null)throw new Error('POLICY_AUDIT_REENTRANT');
      activePolicyAudit=createPolicyAuditContext(request);
      try {
        const decision=evaluateRequest(request);
        return {decision,policyAudit:finishPolicyAudit(decision)};
      } finally {activePolicyAudit=null;}
    }
  });
}

module.exports = { POLICY_VERSION, createPolicy, scoreAction, scoreAttack, promptDecision, bestAction };
