'use strict';

/*
 * Agent46 two-profile candidate-only policy v1.
 *
 * This module is deliberately a pure worker bundle: it has no imports, engine
 * objects, native actions, Store access, filesystem/network access,
 * hidden deck/Prize identities, physical seed, or policy RNG. Every executable
 * choice is an opaque token copied from the current host-projected frontier.
 * Unknown prompt provenance or actor-visible state fails closed.
 */

const POLICY_VERSION = 'agent21-hood-shield-opening-fuel-v2';
const PROFILE_SCHEMA = 'agent46-candidate-profile-v1';
const PROFILE_DECKS = Object.freeze({
  'hood-shield-shadow-rider-v1': '1cc3d2080b40c7a9e0c61297439ba5d1ae34f9211ba9b24fcffffb2786a3e924',
  'lockbridge-shadow-rider-v1': '011cb8481b473c8566935d6835fc9a2a5762e4f09349f23c8284ec19b0cac642'
});

function isCandidateProfile(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) return false;
  const keys = Object.keys(config);
  const allowed=['deckSha256','profileId','schema','quickBallRoot','setupGuard'];
  return keys.every(k=>allowed.includes(k)) &&
    config.schema === PROFILE_SCHEMA &&
    PROFILE_DECKS[config.profileId] === config.deckSha256 &&
    (!Object.prototype.hasOwnProperty.call(config, 'quickBallRoot') || config.quickBallRoot === true) &&
    (!Object.prototype.hasOwnProperty.call(config, 'setupGuard') ||
      (config.profileId==='hood-shield-shadow-rider-v1'&&['non-trigger','all-backups'].includes(config.setupGuard)));
}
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

function setPolicyAuditRule(audit, selectionRuleCode, tieBreakCode = 'NONE') {
  if (!audit) return;
  audit.selectionRuleCode = selectionRuleCode;
  audit.tieBreakCode = tieBreakCode;
}

function recordPolicyAuditScore(audit, token, score, reasonCode = 'NO_SCORING_BRANCH', components = null) {
  if (!audit) return;
  const row = audit.byToken.get(token);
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

function recordPolicyAuditUnscored(audit, token, reasonCode) {
  if (!audit) return;
  const row = audit.byToken.get(token);
  if (!row || row.status === 'scored') return;
  row.status = 'not-evaluated';
  row.score = null;
  row.reasonCode = reasonCode;
}

function recordPolicyAuditRule(audit, token, reasonCode = 'RULE_SELECTED') {
  if (!audit) return;
  const row = audit.byToken.get(token);
  if (!row || row.status === 'scored') return;
  row.status = 'rule-selected';
  row.score = null;
  row.reasonCode = reasonCode;
}

function finishPolicyAudit(audit, decision) {
  const selectedTokens = decision.kind === 'select-action' || decision.kind === 'select-choice'
    ? [decision.token]
    : decision.kind === 'select-choices' ? decision.tokens.slice() : [];
  if (decision.kind === 'abstain') {
    audit.selectionRuleCode = 'ABSTAIN_POLICY_DECISION';
    audit.tieBreakCode = 'NONE';
  } else if (audit.selectionRuleCode === 'POLICY_BRANCH_NOT_SET') {
    audit.selectionRuleCode = 'POLICY_SELECTED_BY_BRANCH';
  }
  for (const token of selectedTokens) {
    const row = audit.byToken.get(token);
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
    policyVersion: audit.policyVersion,
    decisionKind: audit.decisionKind,
    decisionType: decision.kind,
    selectionRuleCode: audit.selectionRuleCode,
    tieBreakCode: audit.tieBreakCode,
    selectedTokens,
    evaluations: audit.evaluations.map(row => ({
      token: row.token,
      status: row.status,
      score: row.score,
      reasonCode: row.reasonCode,
      ...(row.componentScores ? { componentScores: row.componentScores } : {})
    }))
  };
}

const P = Object.freeze({
  SHADOW_RIDER_V: 'Shadow Rider Calyrex V CRE',
  SHADOW_RIDER_VMAX: 'Shadow Rider Calyrex VMAX CRE',
  MIMIKYU: 'Mimikyu GRI',
  CLEFAIRY: "Lillie's Clefairy ex JTG",
  LATIAS: 'Latias ex SSP',
  DIALGA: 'Dialga-GX UPR',
  RADIANT_ETERNATUS: 'Radiant Eternatus CRZ',
  TREVENANT_DUSKNOIR: 'Trevenant & Dusknoir-GX SMP 217'
});

const CORE_PRINTINGS = Object.freeze([
  P.SHADOW_RIDER_V, P.SHADOW_RIDER_VMAX, P.MIMIKYU, P.CLEFAIRY,
  P.LATIAS, P.DIALGA, P.RADIANT_ETERNATUS, P.TREVENANT_DUSKNOIR
]);

const TOOL_NAMES = Object.freeze([
  'Stealthy Hood', 'Float Stone', 'Forest Seal Stone', 'Choice Belt',
  'Muscle Band', 'Big Charm', 'Air Balloon', 'Tool Jammer'
]);

const ITEM_NAMES = Object.freeze([
  'Fog Crystal', 'Mysterious Treasure', 'Quick Ball', 'Ultra Ball',
  'Battle Compressor', 'Hisuian Heavy Ball', 'VS Seeker', 'Field Blower',
  'Unfair Stamp', 'Computer Search', 'Battle VIP Pass', 'Night Stretcher'
]);

function abstain(reasonCode) {
  return { kind: 'abstain', reasonCode };
}

function isText(value) {
  return typeof value === 'string' && value.length > 0;
}

function hasName(value, name) {
  return isText(value) && value.includes(name);
}

function hasAnyName(value, names) {
  return names.some(name => hasName(value, name));
}

function ownBoard(view) {
  return [view.ownPublic.active, ...view.ownPublic.bench].filter(Boolean);
}

function opponentBoard(view) {
  return [view.opponentPublic.active, ...view.opponentPublic.bench].filter(Boolean);
}

function allBoard(view) {
  return [...ownBoard(view), ...opponentBoard(view)];
}

function boardHas(view, name) {
  return ownBoard(view).some(slot => hasName(slot.printing, name));
}

function handHas(view, name) {
  return view.ownHand.some(printing => hasName(printing, name));
}

function discardHas(view, name) {
  return view.ownPublic.discard.some(printing => hasName(printing, name));
}

function opponentHasRegidrago(view) {
  return opponentBoard(view).some(slot => hasName(slot.printing, 'Regidrago'));
}

function opponentHasDragon(view) {
  return opponentBoard(view).some(slot =>
    Array.isArray(slot.printed?.types) && slot.printed.types.includes('Dragon'));
}

function isDragon(slot) {
  return Boolean(slot && (
    slot.printed?.types?.includes('Dragon') ||
    hasName(slot.printing, 'Regidrago')
  ));
}

function abilityStatus(slot, abilityName) {
  if (!slot || !Array.isArray(slot.abilities) ||
      !slot.abilities.includes(abilityName)) return false;
  if (!Array.isArray(slot.abilitySuppressions)) return null;
  const row = slot.abilitySuppressions.find(item => item.abilityName === abilityName);
  if (!row || row.suppressed === null) return null;
  return row.suppressed === false;
}

function boardAbilityStatus(view, abilityName) {
  const holders = ownBoard(view).filter(slot =>
    Array.isArray(slot.abilities) && slot.abilities.includes(abilityName));
  if (holders.length === 0) return false;
  if (holders.some(slot => abilityStatus(slot, abilityName) === true)) return true;
  if (holders.some(slot => abilityStatus(slot, abilityName) === null)) return null;
  return false;
}

function fairyZoneStatus(view) {
  return boardAbilityStatus(view, 'Fairy Zone');
}

function skylinerStatus(view) {
  return boardAbilityStatus(view, 'Skyliner');
}

function psychicEnergyCount(view) {
  return ownBoard(view).reduce((sum, slot) =>
    sum + (slot.energies ?? []).filter(printing =>
      hasName(printing, 'Psychic Energy')).length, 0);
}

function countBench(player) {
  return player.bench.filter(Boolean).length;
}

function slotEnergyCount(slot) {
  return Array.isArray(slot?.energies) ? slot.energies.length : 0;
}

function slotByPrinting(player, printing) {
  if (!printing) return null;
  if (player.active?.printing === printing) return player.active;
  return player.bench.find(slot => slot?.printing === printing) ?? null;
}

function prizeLiability(slot) {
  if (!slot) return 1;
  const subtypes = slot.printed?.subtypes ?? [];
  const printing = slot.printing ?? '';
  if (subtypes.some(value => ['VMAX', 'V-UNION', 'TAG TEAM'].includes(value)) ||
      hasName(printing, 'VMAX') || hasName(printing, 'V-UNION') ||
      hasName(printing, ' & ') && hasName(printing, '-GX')) return 3;
  if (/ VSTAR(?: |$)/.test(printing)) return 2;
  if (/^Mega .* ex(?: |$)/.test(printing)) return 3;
  if (subtypes.some(value => ['ex', 'GX', 'V'].includes(value)) ||
      hasName(printing, '-GX') || / ex(?: |$)/.test(printing) ||
      / V(?: |$)/.test(printing)) return 2;
  return 1;
}

function parseDamage(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const match = /^\s*(\d+)/.exec(value);
  return match ? Number(match[1]) : null;
}

function isUltraBeast(slot) {
  return Boolean(slot?.printed?.subtypes?.includes('Ultra Beast') ||
    hasName(slot?.printing, 'Ultra Beast'));
}

function dimensionValleyStatus(view) {
  const stadiums = [...view.ownPublic.stadium, ...view.opponentPublic.stadium];
  if (!stadiums.some(printing => hasName(printing, 'Dimension Valley'))) return false;
  const ownSuppression =
    view.ownPublic.publicTurnRestrictions.stadiumAndToolHaveNoEffectTurnsRemaining;
  const opponentSuppression =
    view.opponentPublic.publicTurnRestrictions.stadiumAndToolHaveNoEffectTurnsRemaining;
  if (ownSuppression === null || opponentSuppression === null) return null;
  if (ownSuppression > 0 || opponentSuppression > 0) return false;

  const newMoonHolders = allBoard(view).filter(slot =>
    hasName(slot.printing, 'Lunatone') || hasName(slot.printing, 'Solrock'));
  for (const slot of newMoonHolders) {
    const newMoon = abilityStatus(slot, 'New Moon');
    if (newMoon === true) return false;
    if (newMoon === null && slot.abilities?.includes('New Moon')) return null;
  }
  if (stadiums.some(printing => hasName(printing, 'Wondrous Labyrinth'))) return null;
  return true;
}

function effectiveAttackCost(slot, attack, view) {
  const cost = Array.isArray(attack?.cost) ? attack.cost : [];
  let required = cost.length;
  if (required > 0 && cost.includes('Colorless') &&
      slot?.printed?.types?.includes('Psychic') &&
      dimensionValleyStatus(view) === true) {
    required -= 1;
  }
  return required;
}

function canPayAttack(slot, attack, view) {
  const costs=attack?.cost??[];
  // Both frozen profiles run only Basic Psychic. Do not treat Psychic
  // attached to an off-type attacker as meeting its printed colored cost.
  if((slot.energies??[]).every(isHeldBasicPsychic)&&
    costs.some(type=>!['Psychic','Colorless'].includes(type)))return false;
  return slotEnergyCount(slot) >= effectiveAttackCost(slot, attack, view);
}

function weaknessMultiplier(attacker, target, view) {
  if (isDragon(target) && fairyZoneStatus(view) === true) {
    return attacker?.printed?.types?.includes('Psychic') ? 2 : 1;
  }
  const types = attacker?.printed?.types ?? [];
  const weakness = (target?.printed?.weakness ?? []).find(row =>
    types.includes(row.type));
  if (!weakness || weakness.value === null) return 1;
  const value = String(weakness.value);
  if (value.includes('2')) return 2;
  const numeric = Number.parseFloat(value);
  return Number.isFinite(numeric) && numeric > 1 ? numeric : 1;
}

function resistancePenalty(attacker, target) {
  const types = attacker?.printed?.types ?? [];
  const resistance = (target?.printed?.resistance ?? []).find(row =>
    types.includes(row.type));
  if (!resistance || resistance.value === null) return 0;
  const value = Number.parseInt(String(resistance.value), 10);
  return Number.isFinite(value) ? Math.abs(value) : 0;
}

function attackBaseDamage(attacker, attack, view, target) {
  if (!attack) return null;
  if (attack.name === 'Max Geist') {
    return 10 + 30 * psychicEnergyCount(view);
  }
  if (attack.name === 'Full Moon Rondo') {
    return 20 + 20 * (
      countBench(view.ownPublic) + countBench(view.opponentPublic)
    );
  }
  if (attack.name === 'Timeless-GX') return 150;
  if (attack.name === 'Red Knuckles') {
    return 10 + (isUltraBeast(target) ? 60 : 0);
  }
  if (attack.name === 'Power Beam') return 200;
  if (attack.name === 'Night Watch') return 150;
  if (attack.name === 'Shadow Mist') return 10;
  if (attack.name === 'Filch' || attack.name === 'Copycat' ||
      attack.name === 'Apex Dragon' || attack.name === 'Astral Barrage') return 0;
  return parseDamage(attack.damage);
}

// Safeguard is a defender-local damage effect, not a global board lock.
// VMAX/VSTAR/V-UNION are Pokémon V. Pokémon-GX are not Pokémon V/ex.
// Unknown suppression cannot support a guaranteed damage or KO estimate.
function safeguardBlocksDamage(attacker, attack, target) {
  if (!target?.abilities?.includes('Safeguard') ||
      abilityStatus(target, 'Safeguard') === false) return false;
  const subtypes = attacker?.printed?.subtypes ?? [];
  const printing = attacker?.printing ?? '';
  const protectedFrom = subtypes.some(t => ['V','VMAX','VSTAR','V-UNION','ex','EX'].includes(t)) ||
    /(?: V(?:MAX|STAR|-UNION)?| ex)(?:\s|$)/.test(printing);
  if (!protectedFrom) return false;
  return !/damage isn['’]t affected by any effects on your opponent['’]s Active Pok[eé]mon/i.test(attack?.text ?? '');
}

// Copycat eligibility concerns the previous opponent attack, not the current
// Active target. Consume only a turn-stamped actor-visible receipt.
function eligibleCopycatAttack(view, receipt, attackName, sourcePattern) {
  if (receipt?.actorSeat !== view.actorSeat || receipt.turn !== view.globalTurn ||
      !Number.isSafeInteger(receipt.opponentLastTurnTurn) ||
      receipt.opponentLastTurnTurn >= view.globalTurn ||
      !Array.isArray(receipt.opponentCopycatChoices)) return false;
  return receipt.opponentCopycatChoices.some(row =>
    row.turn === receipt.opponentLastTurnTurn &&
    row.gxAttack === false && typeof row.copycatAttack === 'boolean' &&
    row.attackName === attackName && sourcePattern.test(row.sourcePrinting ?? ''));
}

function copycatApexEligible(view, receipt) {
  return view.ownPublic.discard.some(p => /^Dialga-GX UPR(?:\s|$)/.test(p)) &&
    !view.ownPublic.publicTurnRestrictions.gxUsed &&
    !view.ownPublic.publicTurnRestrictions.cannotUseGXAttacks &&
    eligibleCopycatAttack(view, receipt, 'Apex Dragon', /^Regidrago VSTAR(?:\s|$)/);
}

// Ghost Eye puts counters, not attack damage. Restrict this first policy
// branch to the known Safeguard holder (not a general effect-immunity model).
function copycatGhostEyeScore(view, receipt, target) {
  if (!target || target.name !== 'Mimikyu' ||
      !target.abilities?.includes('Safeguard') ||
      !eligibleCopycatAttack(view, receipt, 'Ghost Eye', /^Mimikyu(?:\s|$)/)) return -Infinity;
  const remaining = Math.max(0, target.hp - target.damage);
  return 700 + (remaining > 0 && remaining <= 70 ? 10000 + prizeLiability(target) * 500 : 0);
}

function estimatedDamage(attacker, attack, view, target) {
  if (safeguardBlocksDamage(attacker, attack, target)) return 0;
  const base = attackBaseDamage(attacker, attack, view, target);
  if (base === null) return null;
  const multiplier = weaknessMultiplier(attacker, target, view);
  const damage = Math.max(0, base * multiplier -
    resistancePenalty(attacker, target));
  return Number.isFinite(damage) ? damage : null;
}

function attackScore(attacker, attack, view, target, options = {}) {
  if (!attacker || !attack || !target) return -Infinity;
  if (attack.gxAttack && view.ownPublic.publicTurnRestrictions.gxUsed) return -Infinity;
  if (options.requirePayable === true && !canPayAttack(attacker, attack, view)) {
    return -Infinity;
  }

  if (attack.name === 'Copycat') {
    const receipt = options.publicEventReceipt ?? null;
    return Math.max(copycatApexEligible(view, receipt) ? 50000 : -Infinity,
      copycatGhostEyeScore(view, receipt, target));
  }

  const damage = estimatedDamage(attacker, attack, view, target);
  if (damage === null) return -Infinity;
  const remaining = Math.max(0, target.hp - target.damage);
  let score = damage * 10;
  if (damage >= remaining) {
    score += 10000 + prizeLiability(target) * 500;
  }

  if (attack.name === 'Timeless-GX' && !view.ownPublic.publicTurnRestrictions.gxUsed) {
    score += 750;
  }
  if (attack.name === 'Filch' && view.ownPublic.deckCount > 2 &&
      view.ownPublic.handCount <= 3) {
    score = Math.max(score, 100);
  }
  if (attack.name === 'Shadow Mist' &&
      (view.opponentPublic.stadium.length > 0 ||
       view.opponentPublic.active?.energies?.some(name =>
         !hasName(name, 'Basic Energy')))) {
    score += 100;
  }
  return score;
}

function bestAttackForSlot(slot, view, target, options = {}) {
  if (!slot || !Array.isArray(slot.attacks)) return null;
  let best = null;
  for (const attack of slot.attacks) {
    const score = attackScore(slot, attack, view, target, {
      ...options, requirePayable: true
    });
    if (score > (best?.score ?? -Infinity)) {
      best = { attack, score, damage: estimatedDamage(slot, attack, view, target) };
    }
  }
  return best && Number.isFinite(best.score) ? best : null;
}

function choiceBenchIndex(choice) {
  const label = choice?.label ?? '';
  const match = /^(?:Your|Opponent) bench ([1-9][0-9]*)(?::|$)/i.exec(label);
  return match ? Number(match[1]) - 1 : null;
}

function slotForPokemonChoice(view, choice) {
  const metadata = choice?.publicMetadata;
  if (!metadata || metadata.isOwnerVisible !== true ||
      !['actor', 'opponent'].includes(metadata.ownerSeat) ||
      metadata.targetZone !== 'bench') return null;
  const index = choiceBenchIndex(choice);
  if (!Number.isSafeInteger(index)) return null;
  const player = metadata.ownerSeat === 'actor'
    ? view.ownPublic : view.opponentPublic;
  const slot = player.bench[index] ?? null;
  if (!slot || (choice.printing && slot.printing !== choice.printing)) return null;
  return { slot, index, ownerSeat: metadata.ownerSeat };
}


function isBasicShadowRiderVPrinting(printing) {
  return hasName(printing,'Shadow Rider Calyrex V') && !hasName(printing,'Shadow Rider Calyrex VMAX');
}
// Actor-visible geometry only; unknown stadium suppression/order fails closed.
function entryBenchOpen(view) {
  const own=view.ownPublic, opp=view.opponentPublic;
  const stadiums=[...own.stadium,...opp.stadium];
  let capacity=5;
  const sky=stadiums.some(p=>hasName(p,'Sky Field'));
  const parallel=stadiums.some(p=>hasName(p,'Parallel City'));
  if(sky||parallel){
    const a=own.publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining;
    const b=opp.publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining;
    if(!Number.isInteger(a)||!Number.isInteger(b))return null;
    if(a===0&&b===0){
      if(sky&&parallel)return null;
      if(sky)capacity=8;
      if(parallel){
        const ownP=own.stadium.some(p=>hasName(p,'Parallel City'));
        const oppP=opp.stadium.some(p=>hasName(p,'Parallel City'));
        if(ownP===oppP)return null;
        const direction=(ownP?own:opp).stadiumDirection;
        if(!['up','down'].includes(direction))return null;
        if((ownP&&direction==='down')||(oppP&&direction==='up'))capacity=3;
      }
    }
  }
  return Math.max(0,capacity-countBench(own));
}
function maySuppress(slot,printing,ability) {
  return hasName(slot?.printing,printing)&&
    (!Array.isArray(slot.abilities)||abilityStatus(slot,ability)!==false);
}
function entryAbilityBlocked(view,radiant) {
  const own=view.ownPublic,opp=view.opponentPublic;
  if(view.ownTurnResources?.abilityPokemonPlayLocked===true||
     view.ownTurnResources?.pokemonPlayLocked===true||
     own.publicTurnRestrictions?.abilityPokemonPlayLocked===true||
     own.publicTurnRestrictions?.pokemonPlayLocked===true)return true;
  const stadiums=[...own.stadium,...opp.stadium];
  const a=own.publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining;
  const b=opp.publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining;
  if(stadiums.some(p=>hasAnyName(p,['Path to the Peak','Silent Lab']))&&!(a>0||b>0))return true;
  if(maySuppress(opp.active,'Iron Thorns ex','Initialization')||
     maySuppress(opp.active,'Galarian Weezing','Neutralizing Gas'))return true;
  for(const active of [own.active,opp.active]){
    if(maySuppress(active,'Klefki','Mischievous Lock'))return true;
    if(radiant&&maySuppress(active,'Wobbuffet','Bide Barricade'))return true;
  }
  return allBoard(view).some(slot=>maySuppress(slot,'Alolan Muk','Power of Alchemy')||
    (maySuppress(slot,'Garbodor','Garbotoxin')&&(!Array.isArray(slot.tools)||slot.tools.length>0)));
}
function entrySupporterAvailable(view) {
  return view.globalTurn>1&&view.ownTurnResources?.supporterPlayedTurn===0&&
    view.ownTurnResources?.supporterPlayLocked!==true&&view.ownPublic.publicTurnRestrictions?.supporterPlayLocked!==true;
}
// Rank only supported root paths, not unimplemented Supporter continuations.
// A developed board without held Psychic is not a completed setup.
// Convert unused search Supporters into the next Underworld Door draw.
// Preserve a first usable Underworld Door resource instead of maximizing empty VMAX count.
function openingFuelLine(view) {
  return view.globalTurn<=2 && view.ownPublic.deckCount>2 &&
    ownBoard(view).some(slot=>isBasicShadowRiderVPrinting(slot.printing)||hasName(slot.printing,'Shadow Rider Calyrex VMAX')) &&
    (handHas(view,'Radiant Eternatus')||boardHas(view,'Radiant Eternatus')||
      handHas(view,'Shadow Rider Calyrex VMAX')||ownBoard(view).some(s=>isBasicShadowRiderVPrinting(s.printing)));
}
function needsOpeningFuel(view) {
  return openingFuelLine(view)&&!view.ownHand.some(isHeldBasicPsychic);
}
function needsEngineFuel(view) {
  return view.ownPublic.deckCount>2 &&
    !view.ownHand.some(isHeldBasicPsychic) &&
    ownBoard(view).some(slot=>hasName(slot.printing,'Shadow Rider Calyrex VMAX')&&
      abilityStatus(slot,'Underworld Door')!==false) &&
    view.ownPublic.bench.some(slot=>slot?.printed?.types?.includes('Psychic'));
}
function hasRecoverablePsychic(view) {
  return view.ownPublic.discard.some(isHeldBasicPsychic);
}
function entrySupporterNeed(view,printing) {
  if(hasName(printing,'Guzma'))return canGuzmaForAttack(view)?105:-5;
  if(hasName(printing,'Arven')){
    if(needsEngineFuel(view)||!boardHas(view,'Shadow Rider Calyrex V')||
       (hasAbilityLockThreat(view)&&!ownBoard(view).some(s=>s.tools.some(t=>hasName(t,'Stealthy Hood')))))return 100;
    return -5;
  }
  if(hasName(printing,"Lillie's Determination"))return view.ownPublic.deckCount>0&&
    (view.ownPublic.handCount<=3||view.ownPublic.deckCount<=10||needsEngineFuel(view))?90:-5;
  return -5;
}
function knownShadowRiderVmaxCount(view) {
  const revealedPrizePrintings = Array.isArray(view.ownPublic.prizeSlots)
    ? view.ownPublic.prizeSlots.filter(slot => isText(slot?.printing))
      .map(slot => slot.printing)
    : [];
  const visiblePrintings = [
    ...ownBoard(view).map(slot => slot.printing),
    ...view.ownHand,
    ...view.ownPublic.discard,
    ...(Array.isArray(view.ownPublic.lostZone) ? view.ownPublic.lostZone : []),
    ...revealedPrizePrintings
  ];
  return visiblePrintings.filter(printing =>
    hasName(printing, 'Shadow Rider Calyrex VMAX')).length;
}

// A terminal Gate line must offer at least 0.75 expected VMAX targets.
const MIN_EXPECTED_CLIMACTIC_GATE_TARGETS = 0.75;

function binomialCoefficient(n, k) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(k) ||
      n < 0 || k < 0 || k > n) return 0;
  const count = Math.min(k, n - k);
  let result = 1;
  for (let index = 1; index <= count; index += 1) {
    result = result * (n - count + index) / index;
  }
  return result;
}

// Expected number of VMAX cards Climactic Gate can place, capped at two.
// The four-copy population is partitioned only across the actor's known zones,
// deck and prizes; malformed/incomplete counts fail closed.
function expectedClimacticGateTargets(view, maxTargets = 2) {
  if (!Number.isSafeInteger(maxTargets) || maxTargets < 0 || maxTargets > 2) {
    return null;
  }
  if (maxTargets === 0) return 0;
  const deck = view.ownPublic.deckCount;
  const prizeCount = view.ownPublic.prizeCount;
  const revealedPrizeSlots = Array.isArray(view.ownPublic.prizeSlots)
    ? view.ownPublic.prizeSlots.filter(slot => isText(slot?.printing))
    : [];
  const prizes = prizeCount - revealedPrizeSlots.length;
  if (!Number.isSafeInteger(deck) || !Number.isSafeInteger(prizeCount) ||
      deck < 0 || prizeCount < 0 || prizes < 0) return null;
  const remaining = 4 - knownShadowRiderVmaxCount(view);
  const hidden = deck + prizes;
  if (remaining < 0 || remaining > hidden || hidden === 0) return null;
  if (remaining === 0 || deck === 0) return 0;
  const denominator = binomialCoefficient(hidden, remaining);
  if (denominator <= 0) return null;
  const probabilityZero = binomialCoefficient(prizes, remaining) / denominator;
  if (maxTargets === 1) {
    const expected = 1 - probabilityZero;
    return Number.isFinite(expected) ? Math.max(0, Math.min(1, expected)) : null;
  }
  const probabilityOne = deck *
    binomialCoefficient(prizes, remaining - 1) / denominator;
  const expected = 2 - 2 * probabilityZero - probabilityOne;
  return Number.isFinite(expected) ? Math.max(0, Math.min(2, expected)) : null;
}

function entryGateUseful(view) {
  const open=entryBenchOpen(view);
  if(!Number.isSafeInteger(open)||open<2||entryAbilityBlocked(view,true))return false;
  const expected=expectedClimacticGateTargets(view,Math.min(2,open-1));
  if(expected===null||expected<MIN_EXPECTED_CLIMACTIC_GATE_TARGETS)return false;
  // Gate ends the turn; preserve a visible KO and don't replace an available
  // attack after opening. The opening preference is provisional, not game evidence.
  const target=view.opponentPublic.active;
  const attacks=target?ownBoard(view).map(slot=>bestAttackForSlot(slot,view,target)).filter(Boolean):[];
  if(attacks.some(a=>a.damage>=Math.max(1,target.hp-target.damage)))return false;
  return view.globalTurn<=2||!attacks.some(a=>a.score>0);
}
function scoreClimacticGatePlay(item,view) {
  const m=item.publicMetadata??{};
  return m.targetSeat==='actor'&&m.targetZone==='bench'&&m.isOwnerVisible===true&&
    hasName(item.actorPrinting,'Radiant Eternatus')&&!boardHas(view,'Radiant Eternatus')&&entryGateUseful(view)
    ?(entryBenchOpen(view)>=3?1800:850):-Infinity;
}
function scoreWonderTagPlay(item,view) {
  const m=item.publicMetadata??{};
  if(m.targetSeat!=='actor'||m.targetZone!=='bench'||m.isOwnerVisible!==true||
     !hasName(item.actorPrinting,'Tapu Lele-GX')||boardHas(view,'Tapu Lele-GX')||
     entryAbilityBlocked(view,false)||!(entryBenchOpen(view)>0)||!entrySupporterAvailable(view)||
     !(view.ownPublic.deckCount>0))return -Infinity;
  // Evaluate after the Bench placement; don't consume another slot if a useful
  // Supporter is already held or if it crowds out a held Radiant Gate.
  const post={...view,ownPublic:{...view.ownPublic,handCount:Math.max(0,view.ownPublic.handCount-1)}};
  if(view.ownHand.some(p=>entrySupporterNeed(post,p)>0))return -Infinity;
  if(handHas(view,'Radiant Eternatus')&&entryGateUseful(view)&&entryBenchOpen(view)<=3)return -Infinity;
  const available=["Lillie's Determination","Arven","Guzma"].some(p=>
    entrySupporterNeed(post,p)>0&&!handHas(view,p)&&!discardHas(view,p));
  return available?720:-Infinity;
}


/* Two independent Shadow Rider lines give repeatable draw/acceleration and
 * resilience to an attacker KO. Count actual Basics separately from VMAX;
 * never let an already evolved Pokemon masquerade as an evolution target.
 * This is a conservative two-line development target, not a proven optimum. */
function shadowRiderDevelopment(view) {
  const board = ownBoard(view);
  const basics = board.filter(slot => isBasicShadowRiderVPrinting(slot.printing)).length;
  const vmax = board.filter(slot => hasName(slot.printing, 'Shadow Rider Calyrex VMAX')).length;
  const heldBasics = view.ownHand.filter(isBasicShadowRiderVPrinting).length;
  const heldVmax = view.ownHand.filter(p => hasName(p, 'Shadow Rider Calyrex VMAX')).length;
  const open = entryBenchOpen(view);
  const reserveGate = handHas(view,'Radiant Eternatus') &&
    !boardHas(view,'Radiant Eternatus') && entryGateUseful(view) && open <= 3;
  const canBench = Number.isSafeInteger(open) && open > 0 && !reserveGate;
  return { basics, vmax, heldBasics, heldVmax, canBench,
    needBasic: canBench && basics + vmax + heldBasics < 2,
    needVmax: basics > heldVmax && vmax + heldVmax < 2,
    playBasic: canBench && basics + vmax < 2 };
}

function searchNeedScore(view, printing, effectName = '') {
  if (!isText(printing)) return -Infinity;
  if(effectName==='Climactic Gate')return hasName(printing,'Shadow Rider Calyrex VMAX')?100:-5;
  if(effectName==='Wonder Tag')return Math.max(1,entrySupporterNeed(view,printing))+(view.ownHand.includes(printing)?0:0.1);
  if(hasName(printing,'Radiant Eternatus')&&!handHas(view,'Radiant Eternatus')&&
     !boardHas(view,'Radiant Eternatus')&&entryGateUseful(view))return 120;
  const regidrago = opponentHasRegidrago(view);
  const dragon = opponentHasDragon(view);
  const board = ownBoard(view);
  const development = shadowRiderDevelopment(view);
  const hasMimikyu = board.some(slot => hasName(slot.printing, 'Mimikyu'));
  const hasClefairy = board.some(slot => hasName(slot.printing, "Lillie's Clefairy ex"));
  const hasLatias = board.some(slot => hasName(slot.printing, 'Latias ex'));

  if (hasName(printing, 'Dialga-GX')) {
    if (regidrago && !discardHas(view, 'Dialga-GX') &&
        !handHas(view, 'Dialga-GX') && !boardHas(view, 'Dialga-GX')) return 98;
    return -10;
  }
  if (hasName(printing, 'Mimikyu')) {
    if (regidrago && !hasMimikyu && !handHas(view, 'Mimikyu')) return 96;
    return -5;
  }
  if (hasName(printing, 'Shadow Rider Calyrex VMAX')) {
    if (development.needVmax) return development.vmax === 0 ? 94 : 93;
    return -5;
  }
  if (hasName(printing, 'Shadow Rider Calyrex V')) {
    if (development.needBasic) return development.basics + development.vmax === 0 ? 100 : 91;
    return -5;
  }
  if (hasName(printing, "Lillie's Clefairy ex")) {
    if (dragon && !hasClefairy && !handHas(view, "Lillie's Clefairy ex")) return 92;
    return -5;
  }
  if (hasName(printing, 'Latias ex')) {
    if (!hasLatias && !handHas(view, 'Latias ex')) return 65;
    return -5;
  }
  if (hasName(printing, 'Psychic Energy')) {
    return needsEngineFuel(view)||needsOpeningFuel(view)?115:psychicEnergyCount(view) < 5 ? 45 : 5;
  }
  if (hasName(printing, 'Fog Crystal')) {
    return needsEngineFuel(view)||needsOpeningFuel(view)?125:development.needBasic || psychicEnergyCount(view) < 3 ? 60 : 10;
  }
  if (hasName(printing, 'Stealthy Hood')) {
    const lock = allBoard(view).some(slot =>
      hasName(slot.printing, 'Iron Thorns ex') ||
      hasName(slot.printing, 'Garbodor') ||
      hasName(slot.printing, 'Snorlax PGO'));
    const protectedTarget = board.some(slot =>
      hasName(slot.printing, 'Shadow Rider Calyrex V') ||
      hasName(slot.printing, 'Shadow Rider Calyrex VMAX'));
    return lock && protectedTarget ? 70 : 0;
  }
  if (hasName(printing, 'Field Blower')) {
    return view.opponentPublic.stadium.some(name =>
      hasName(name, 'Path to the Peak') || hasName(name, 'Jamming Tower')) ? 72 : 0;
  }
  if (hasName(printing, 'VS Seeker')) {
    return view.ownPublic.discard.some(name =>
      hasAnyName(name, ['Guzma', 'Raihan', 'Acerola', 'Lillie'])) ? 30 : 0;
  }
  if (hasName(printing, 'Hisuian Heavy Ball')) {
    return 25;
  }
  if (hasName(printing, 'Night Stretcher')) {
    return needsEngineFuel(view)&&hasRecoverablePsychic(view)?115:board.length < 3 ? 20 : 0;
  }
  if (hasName(printing, 'Unfair Stamp')) {
    return view.publicEventReceipt?.priorOpponentTurnKO?.any === true ? 80 : 0;
  }
  if (effectName === 'Arven' && hasAnyName(printing, TOOL_NAMES)) {
    if(hasName(printing,'Forest Seal Stone')&&!view.ownPublic.publicTurnRestrictions.vstarUsed&&
      board.some(slot=>/ V(?:MAX|STAR|-UNION)?(?: |$)/.test(slot.printing)&&slot.tools.length===0))return 90;
    if(hasName(printing,'Float Stone')&&view.ownPublic.active?.tools.length===0&&
      view.ownPublic.active?.printed?.retreatCost?.length>0)return 80;
    return 40;
  }
  return 0;
}

function discardValue(view, printing) {
  if (!isText(printing)) return 1000;
  const duplicates = view.ownHand.filter(item => item === printing).length;
  if (hasName(printing,'Tapu Lele-GX') && !boardHas(view,'Tapu Lele-GX') &&
      !entryAbilityBlocked(view,false)) return 700;
  if (hasName(printing, 'Battle VIP Pass') && view.globalTurn > 1) return 1;
  if (hasName(printing, 'Psychic Energy')) {
    return openingFuelLine(view)&&view.ownHand.filter(isHeldBasicPsychic).length===1?950:psychicEnergyCount(view) >= 5 ? 2 : 80;
  }
  if (hasName(printing, 'Dialga-GX')) {
    return opponentHasRegidrago(view) && !discardHas(view, 'Dialga-GX') ? 1000 : 35;
  }
  if (hasName(printing, 'Mimikyu')) {
    return opponentHasRegidrago(view) && !boardHas(view, 'Mimikyu') ? 1000 : 30;
  }
  if (hasName(printing, 'Shadow Rider Calyrex VMAX') &&
      ownBoard(view).filter(slot => hasName(slot.printing, 'Shadow Rider Calyrex VMAX')).length < 2) return 900;
  if (hasName(printing, "Lillie's Clefairy ex") && opponentHasDragon(view) &&
      !boardHas(view, "Lillie's Clefairy ex")) return 900;
  if (hasName(printing, 'Unfair Stamp') || hasName(printing, 'Forest Seal Stone') ||
      hasName(printing, 'Computer Search')) return 1000;
  if (hasAnyName(printing, ['Guzma', 'Raihan', 'Acerola', 'Teammates', 'Lillie'])) return 850;
  if (hasAnyName(printing, ['Fog Crystal', 'Quick Ball', 'Mysterious Treasure']) &&
      duplicates > 1) return 10;
  if (duplicates > 1 && !hasAnyName(printing, CORE_PRINTINGS)) return 15;
  if (hasAnyName(printing, CORE_PRINTINGS)) return 700;
  return 50;
}

function isTool(printing) {
  return hasAnyName(printing, TOOL_NAMES);
}

function isItem(printing) {
  return hasAnyName(printing, ITEM_NAMES);
}

function searchCandidates(view, prompt, choices, audit) {
  const effectName = prompt.source?.effectName ?? '';
  const sourceZone = prompt.publicMetadata?.sourceZone;
  const sourcePrinting = prompt.source?.sourcePrinting ?? '';
  const scoringEffectName = sourceZone==='deck'&&hasName(sourcePrinting,'Tapu Lele-GX')?'Wonder Tag':
    sourceZone==='deck'&&hasName(sourcePrinting,'Radiant Eternatus')?'Climactic Gate':effectName;
  let rows;
  if (sourceZone === 'deck' && effectName === 'Battle Compressor') {
    rows = choices.map(choice => ({
      choice,
      score: hasName(choice.printing, 'Dialga-GX') &&
        opponentHasRegidrago(view) && !discardHas(view, 'Dialga-GX') ? 1000 :
        -discardValue(view, choice.printing)
    }));
  } else if (sourceZone === 'hand') {
    rows = choices.map(choice => ({
      choice, score: -discardValue(view, choice.printing)
    }));
  } else {
    rows = choices.map(choice => ({
      choice, score: searchNeedScore(view, choice.printing, scoringEffectName)
    }));
  }
  for (const row of rows) {
    recordPolicyAuditScore(audit, row.choice.token, row.score, 'NO_SEARCH_CANDIDATE_SCORE');
  }
  return rows;
}

function chooseCardCombination(view, prompt, audit) {
  setPolicyAuditRule(audit, 'CARD_COMBINATION_SEARCH_SCORE', 'SCORE_DESC_PRINTING_ASC');
  const metadata = prompt.publicMetadata;
  if (!metadata || metadata.selectionType !== 'card-combination' ||
      metadata.ownerSeat !== 'actor' || metadata.isOwnerVisible !== true ||
      !['deck', 'hand', 'discard', 'prizes'].includes(metadata.sourceZone)) {
    return abstain('UNTRUSTED_CARD_SELECTION');
  }
  const choices = prompt.choices.filter(choice =>
    choice.kind === 'card' && isText(choice.printing) &&
    choice.publicMetadata?.ownerSeat === 'actor' &&
    choice.publicMetadata?.isOwnerVisible === true);
  const minimum = metadata.minimumCount;
  const maximum = metadata.maximumCount;
  if (!Number.isSafeInteger(minimum) || !Number.isSafeInteger(maximum) ||
      minimum < 0 || maximum < minimum) return abstain('BAD_CARD_SELECTION_BOUNDS');

  if (metadata.sourceZone === 'prizes' && choices.length === 0) {
    return abstain('HIDDEN_PRIZE_IDENTITY');
  }

  const ranked = searchCandidates(view, prompt, choices, audit)
    .sort((a, b) => b.score - a.score ||
      String(a.choice.printing).localeCompare(String(b.choice.printing)));

  let selected = [];
  if (metadata.sourceZone === 'deck' && prompt.source?.effectName === 'Arven') {
    // The native prompt permits one Item AND one Tool, not two cards from one category.
    const item = ranked.find(row => isItem(row.choice.printing));
    const tool = ranked.find(row => isTool(row.choice.printing));
    selected = [item, tool].filter(Boolean).sort((a,b) => b.score-a.score)
      .slice(0, maximum).map(row => row.choice);
  } else if (metadata.sourceZone === 'hand' ||
      (metadata.sourceZone === 'deck' && prompt.source?.effectName === 'Battle Compressor')) {
    selected = ranked.slice(0, minimum).filter(row => Number.isFinite(row.score))
      .map(row => row.choice);
  } else {
    selected = ranked.filter(row => row.score > 0)
      .slice(0, maximum).map(row => row.choice);
    if (selected.length < minimum) {
      selected = ranked.slice(0, minimum).map(row => row.choice);
    }
  }

  if (selected.length === 0 && minimum === 0) {
    const empty = prompt.choices.find(choice => choice.kind === 'empty-selection');
    return empty ? { kind: 'select-choice', token: empty.token } :
      abstain('NO_USEFUL_CARD_CHOICE');
  }
  if (selected.length < minimum || selected.length > maximum) {
    return abstain('NO_LEGAL_CARD_SET');
  }

  return { kind: 'select-choices', tokens: selected.map(choice => choice.token) };
}

function choosePokemonRecipient(view, prompt, audit) {
  setPolicyAuditRule(audit, 'POKEMON_TARGET_SCORE', 'SCORE_DESC_NATIVE_TARGET_INDEX');
  const metadata = prompt.publicMetadata;
  if (!metadata || metadata.selectionType !== 'pokemon') {
    return abstain('UNSUPPORTED_POKEMON_PROMPT');
  }
  const minimum = metadata.minimumCount;
  const maximum = metadata.maximumCount;
  if (!Number.isSafeInteger(minimum) || !Number.isSafeInteger(maximum) ||
      minimum < 0 || maximum < minimum) return abstain('BAD_POKEMON_SELECTION_BOUNDS');

  const visible = prompt.choices.map(choice => ({
    choice, target: slotForPokemonChoice(view, choice)
  })).filter(row => row.target !== null);

  if (visible.length === 0) {
    const empty = prompt.choices.find(choice => choice.kind === 'empty-selection');
    if (minimum === 0 && empty) return { kind: 'select-choice', token: empty.token };
    return abstain('NO_VISIBLE_POKEMON_TARGET');
  }

  const effectName = prompt.source?.effectName ?? '';
  const actorChoices = visible.filter(row => row.target.ownerSeat === 'actor');
  const opponentChoices = visible.filter(row => row.target.ownerSeat === 'opponent');

  let ranked;
  if (effectName === 'Guzma' && actorChoices.length > 0) {
    // The gust has already resolved. Own switch is mandatory even if none
    // of the eligible Pokemon can attack. Never abstain just for no damage.
    const target = view.opponentPublic.active;
    ranked = actorChoices.map(row => ({
      ...row, score: guzmaPair(view,row.target.index,target,null).score
    }));
  } else if (effectName === 'Guzma' && opponentChoices.length > 0) {
    // Gust and own switch form one coupled decision. Score the best legal
    // incoming own attacker for every prospective opponent target.
    ranked = opponentChoices.map(row => ({
      ...row, score: guzmaTargetPlan(view,row.target.slot,row.target.index).score
    }));
  } else {
    ranked = actorChoices.map(row => {
      const slot = row.target.slot;
      let score = 100 - slotEnergyCount(slot) * 5;
      if (opponentHasRegidrago(view) && hasName(slot.printing, 'Mimikyu') &&
          slotEnergyCount(slot) < 2) score += 1000;
      if (hasName(slot.printing, 'Shadow Rider Calyrex VMAX') &&
          psychicEnergyCount(view) < 5) score += 700;
      if (opponentHasDragon(view) && hasName(slot.printing, "Lillie's Clefairy ex") &&
          slotEnergyCount(slot) < 2) score += 600;
      if (hasName(slot.printing, 'Shadow Rider Calyrex V')) score += 100;
      return { ...row, score };
    });
  }

  for (const row of ranked) recordPolicyAuditScore(audit, row.choice.token, row.score, 'NO_POKEMON_TARGET_SCORE');
  ranked.sort((a, b) => b.score - a.score ||
    a.target.index - b.target.index);
  const selected = ranked.filter(row => Number.isFinite(row.score))
    .slice(0, Math.max(minimum, Math.min(maximum, 1)));
  if (selected.length < minimum) return abstain('NO_SUPPORTED_POKEMON_CHOICE');
  if (minimum === 0 && selected.length === 0) {
    const empty = prompt.choices.find(choice => choice.kind === 'empty-selection');
    return empty ? { kind: 'select-choice', token: empty.token } :
      abstain('NO_POKEMON_SELECTION');
  }
  if (maximum === 1 && selected.length === 1) {
    return { kind: 'select-choices', tokens: [selected[0].choice.token] };
  }
  return { kind: 'select-choices', tokens: selected.map(row => row.choice.token) };
}

function chooseEnergyPayment(view, prompt, audit) {
  setPolicyAuditRule(audit, 'ENERGY_DISCARD_VALUE_ASC', 'SCORE_ASC_PRINTING_ASC');
  const metadata = prompt.publicMetadata;
  if (!metadata || metadata.selectionType !== 'energy-payment') {
    return abstain('UNTRUSTED_ENERGY_SELECTION');
  }
  const minimum = 1;
  const maximum = Math.min(
    metadata.energyCount ?? metadata.count ?? 1,
    prompt.choices.filter(choice => choice.kind === 'energy').length
  );
  const choices = prompt.choices.filter(choice =>
    choice.kind === 'energy' && choice.publicMetadata?.ownerSeat === 'actor' &&
    choice.publicMetadata?.isOwnerVisible === true && isText(choice.printing));
  const ranked = choices.map(choice => ({
    choice,
    score: discardValue(view, choice.printing)
  }));
  for (const row of ranked) recordPolicyAuditScore(audit, row.choice.token, row.score, 'NO_DISCARD_VALUE_SCORE');
  ranked.sort((a, b) => a.score - b.score ||
    String(a.choice.printing).localeCompare(String(b.choice.printing)));
  const selected = ranked.slice(0, Math.min(1, maximum));
  if (selected.length < minimum) return abstain('NO_VISIBLE_ENERGY_CHOICE');
  return { kind: 'select-choices', tokens: selected.map(row => row.choice.token) };
}

function chooseAttackPrompt(view, prompt, receipt, audit) {
  setPolicyAuditRule(audit, 'ATTACK_CHOICE_SCORE_DESC', 'SCORE_DESC_TOKEN_ASC');
  const choices = prompt.choices.filter(choice =>
    choice.kind === 'attack' && isText(choice.publicMetadata?.sourceAttack));
  if (choices.length === 0) return abstain('NO_VISIBLE_ATTACK_CHOICE');

  const effectName = prompt.source?.effectName ?? '';
  const hasDialga = discardHas(view, 'Dialga-GX');
  const gxUnused = !view.ownPublic.publicTurnRestrictions.gxUsed;
  const target = view.opponentPublic.active;
  const dragonTarget = isDragon(target);
  let ranked = choices.map(choice => {
    const attackName = choice.publicMetadata.sourceAttack;
    let score = 0;
    if ((effectName === 'Apex Dragon' || effectName === 'Copycat') &&
        attackName === 'Timeless-GX' && copycatApexEligible(view, receipt)) score = 50000;
    else if (effectName === 'Apex Dragon' && attackName === 'Timeless-GX' &&
        hasDialga && gxUnused && dragonTarget &&
        fairyZoneStatus(view) === true) score = 50000;
    else if (effectName === 'Copycat' && attackName === 'Apex Dragon' &&
        copycatApexEligible(view, receipt)) score = 50000;
    else if (effectName === 'Copycat' && attackName === 'Ghost Eye')
      score = copycatGhostEyeScore(view, receipt, target);
    else if (attackName === 'Power Beam') score = 200;
    else if (attackName === 'Timeless-GX' && hasDialga && gxUnused) score = 150;
    else if (attackName === 'Max Geist') score = 10 + 30 * psychicEnergyCount(view);
    else if (attackName === 'Full Moon Rondo') {
      score = 20 + 20 * (countBench(view.ownPublic) + countBench(view.opponentPublic));
    } else if (attackName === 'Night Watch') score = 150;
    else score = parseDamage(attackName);
    return { choice, score };
  });
  for (const row of ranked) recordPolicyAuditScore(audit, row.choice.token, row.score, 'NO_ATTACK_CHOICE_SCORE');
  ranked.sort((a, b) => b.score - a.score ||
    a.choice.token.localeCompare(b.choice.token));
  if (!Number.isFinite(ranked[0]?.score) || ranked[0].score <= 0) {
    return abstain('NO_SUPPORTED_ATTACK_CHOICE');
  }
  return { kind: 'select-choice', token: ranked[0].choice.token };
}

function choosePrizeSlots(prompt, audit) {
  setPolicyAuditRule(audit, 'PRIZE_SELECTION_INDEX_ASC', 'SELECTION_INDEX_ASC');
  const metadata = prompt.publicMetadata;
  if (!metadata || metadata.selectionType !== 'prize-slots' ||
      !Number.isSafeInteger(metadata.requiredCount)) {
    return abstain('UNSUPPORTED_PRIZE_SELECTION');
  }
  const required = metadata.requiredCount;
  const choices = prompt.choices.filter(choice =>
    choice.kind === 'prize' && Number.isSafeInteger(choice.publicMetadata?.selectionIndex));
  const selected = choices.sort((a, b) =>
    a.publicMetadata.selectionIndex - b.publicMetadata.selectionIndex).slice(0, required);
  if (selected.length !== required || required < 0) {
    return abstain('NO_LEGAL_PRIZE_SELECTION');
  }
  if (required === 0) {
    const empty = prompt.choices.find(choice => choice.kind === 'empty-selection');
    return empty ? { kind: 'select-choice', token: empty.token } : abstain('NO_EMPTY_PRIZE_CHOICE');
  }
  return { kind: 'select-choices', tokens: selected.map(choice => choice.token) };
}

function chooseCardOrder(view, prompt, audit) {
  setPolicyAuditRule(audit, 'CARD_ORDER_SEARCH_NEED_SCORE_DESC', 'SCORE_DESC_PRINTING_ASC');
  const metadata = prompt.publicMetadata;
  if (!metadata || metadata.selectionType !== 'card-order') {
    return abstain('UNSUPPORTED_CARD_ORDER');
  }
  const choices = prompt.choices.filter(choice =>
    choice.kind === 'card-order-item' && isText(choice.printing) &&
    choice.publicMetadata?.ownerSeat === 'actor' &&
    choice.publicMetadata?.isOwnerVisible === true);
  const ranked = choices.map(choice => ({
    choice, score: searchNeedScore(view, choice.printing, prompt.source?.effectName ?? '')
  }));
  for (const row of ranked) recordPolicyAuditScore(audit, row.choice.token, row.score, 'NO_CARD_ORDER_SCORE');
  ranked.sort((a, b) => b.score - a.score ||
    String(a.choice.printing).localeCompare(String(b.choice.printing)));
  const required = metadata.count;
  if (!Number.isSafeInteger(required) || ranked.length !== required) {
    return abstain('CARD_ORDER_COUNT_MISMATCH');
  }
  return { kind: 'select-choices', tokens: ranked.map(row => row.choice.token) };
}

function openingActiveScore(printing, {lockbridge, radiantAvailable, pivotAvailable}) {
  if (isBasicShadowRiderVPrinting(printing)) return 100;
  if (hasName(printing, 'Wobbuffet')) {
    if (!lockbridge) return -1000;
    return radiantAvailable && !pivotAvailable ? 65 : 115;
  }
  if (hasName(printing, 'Latias ex')) return 75;
  if (hasName(printing, 'Girafarig')) return 70;
  if (hasName(printing, 'Mimikyu')) return 68;
  if (hasName(printing, "Lillie's Clefairy ex")) return 55;
  if (hasName(printing, 'Trevenant & Dusknoir-GX')) return 35;
  if (hasName(printing, 'Marshadow')) return 30;
  if (hasName(printing, 'Tapu Lele-GX')) return 15;
  if (hasName(printing, 'Radiant Eternatus')) return 5;
  if (hasName(printing, 'Dialga-GX')) return -20; // no Metal in either profile
  return -1000;
}
function isSetupTrigger(printing) {
  return hasAnyName(printing, ['Radiant Eternatus', 'Tapu Lele-GX']);
}
function chooseStartingPokemonSetup(view, prompt, profile, audit) {
  setPolicyAuditRule(audit, 'STRATEGIC_STARTING_BASICS', 'SCORE_DESC_NATIVE_INDEX_ASC');
  const metadata = prompt.publicMetadata;
  if (!metadata || metadata.selectionType !== 'card-combination' ||
      metadata.sourceZone !== 'hand' || metadata.ownerSeat !== 'actor' ||
      metadata.isOwnerVisible !== true || metadata.isSecret !== false ||
      metadata.allowCancel !== false ||
      !Number.isSafeInteger(metadata.minimumCount) ||
      !Number.isSafeInteger(metadata.maximumCount) ||
      (metadata.minimumCount !== 0 && metadata.minimumCount !== 1) ||
      metadata.maximumCount < metadata.minimumCount ||
      (metadata.minimumCount === 1 && metadata.maximumCount > 6) ||
      !Array.isArray(prompt.choices)) {
    return abstain('BAD_STARTING_POKEMON_SETUP_PROMPT');
  }

  const cardChoices = [];
  const emptyChoices = [];
  for (const choice of prompt.choices) {
    if (choice.kind === 'empty-selection') {
      emptyChoices.push(choice);
      continue;
    }
    if (choice.kind !== 'card') {
      return abstain('UNEXPECTED_STARTING_POKEMON_CHOICE');
    }
    const item = choice.publicMetadata;
    if (!isText(choice.token) || !isText(choice.printing) ||
        choice.label !== choice.printing || !item ||
        !Number.isSafeInteger(item.selectionIndex) ||
        item.selectionIndex < 0 ||
        item.sourceZone !== 'hand' || item.ownerSeat !== 'actor' ||
        item.isOwnerVisible !== true || item.selectedCount !== 1) {
      return abstain('UNTRUSTED_STARTING_POKEMON_CHOICE');
    }
    cardChoices.push(choice);
  }

  if (emptyChoices.length !== (metadata.minimumCount === 0 ? 1 : 0) ||
      emptyChoices.some(choice => !isText(choice.token) ||
        choice.label !== 'Choose no items')) {
    return abstain('BAD_STARTING_POKEMON_EMPTY_CHOICE');
  }

  let previousIndex = -1;
  for (const choice of cardChoices) {
    const index = choice.publicMetadata.selectionIndex;
    if (index <= previousIndex) {
      return abstain('UNORDERED_STARTING_POKEMON_CHOICES');
    }
    previousIndex = index;
  }

  if (!Array.isArray(view.ownPublic?.bench) || !Array.isArray(view.ownHand)) {
    return abstain('MISSING_PUBLIC_BENCH_FOR_SETUP');
  }
  const initial = metadata.minimumCount === 1;
  if (!initial && !view.ownPublic.active) {
    return abstain('MISSING_ACTIVE_FOR_EXTRA_BENCH');
  }
  const visible = [...view.ownHand, ...cardChoices.map(choice => choice.printing)];
  const bench = view.ownPublic.bench.filter(Boolean);
  const lockbridge = profile.profileId === 'lockbridge-shadow-rider-v1';
  const hand=view.ownHand.length?view.ownHand:cardChoices.map(c=>c.printing);
  const hasV=visible.some(isBasicShadowRiderVPrinting);
  const payment=hand.some(p=>!hasAnyName(p,['Radiant Eternatus','Latias ex','Float Stone','Mysterious Treasure','Quick Ball','Forest Seal Stone','Wobbuffet'])&&!isBasicShadowRiderVPrinting(p));
  const radiantAvailable = visible.some(p => hasName(p, 'Radiant Eternatus')) ||
    (payment&&hand.some(p=>hasAnyName(p,['Mysterious Treasure','Quick Ball']))) ||
    (hasV&&hand.some(p=>hasAnyName(p,['Forest Seal Stone','Arven','Tapu Lele-GX'])));
  const pivotAvailable = visible.some(p => hasAnyName(p, ['Latias ex', 'Float Stone'])) ||
    bench.some(slot => hasName(slot.printing, 'Latias ex'));
const directRadiant = visible.some(p=>hasName(p,'Radiant Eternatus')) ||
  (payment&&hand.some(p=>hasAnyName(p,['Mysterious Treasure','Quick Ball']))) ||
  (hasV&&hand.some(p=>hasAnyName(p,['Forest Seal Stone','Arven'])));
const leleOnlyGate = hasV && visible.some(p=>hasName(p,'Tapu Lele-GX')) && !directRadiant &&
  !hand.some(p=>hasName(p,'Sky Field'));
const heldFloat = hand.some(p=>hasName(p,'Float Stone'));
  const context = {lockbridge,radiantAvailable,pivotAvailable:pivotAvailable&&!(leleOnlyGate&&!heldFloat&&hasV)};
  const nativeIndex = row => row.choice.publicMetadata.selectionIndex;
  const ranked = cardChoices.map(choice => ({
    choice, score: openingActiveScore(choice.printing, context)
  })).sort((a,b) => b.score-a.score || nativeIndex(a)-nativeIndex(b));
  if (ranked.some(row => row.score === -1000)) {
    return abstain('UNTRUSTED_STARTING_POKEMON_CHOICE');
  }
  const selected = [];
  if (initial) {
    if (!ranked.length) return abstain('INSUFFICIENT_STARTING_POKEMON_CHOICES');
    for (const row of ranked) recordPolicyAuditScore(audit, row.choice.token, row.score, 'STARTER_SCORE');
    selected.push(ranked.shift().choice);
  }
  const activePrinting = initial ? selected[0].printing : view.ownPublic.active.printing;
  // Keep three empty Bench slots for Radiant + two VMAX unless its trigger is already spent.
  const radiantSpent = [activePrinting, ...bench.map(slot => slot.printing)]
    .some(p => hasName(p, 'Radiant Eternatus'));
  const benchLimit = radiantSpent ? 4 : leleOnlyGate ? 1 : 2;
  const room = Math.max(0, Math.min(5-bench.length, benchLimit-bench.length,
    metadata.maximumCount-selected.length));
  const benchScore = printing => {
    if (isBasicShadowRiderVPrinting(printing)) return 100;
    if (hasName(printing, 'Latias ex') &&
        !hasName(activePrinting,'Latias ex') &&
        !bench.some(slot => hasName(slot.printing,'Latias ex'))) {
      return hasName(activePrinting,'Wobbuffet') ? 120 : 80;
    }
    // Bench a one-Prize alternative to prevent an exposed lone starter, but never
    // populate surplus slots with low-value targets merely because they are legal.
    if (hasAnyName(printing,['Girafarig','Mimikyu','Marshadow','Wobbuffet'])) return 30;
    if (hasName(printing,"Lillie's Clefairy ex")) return 20;
    if (hasName(printing,'Trevenant & Dusknoir-GX')) return 10;
    if (isSetupTrigger(printing)) return -100;
    return -200;
  };
  const candidates = ranked.map(row=>({choice:row.choice,score:benchScore(row.choice.printing)}))
    .sort((a,b)=>b.score-a.score||nativeIndex(a)-nativeIndex(b));
  let placed=0;
  for (const row of candidates) {
    if (!initial) recordPolicyAuditScore(audit, row.choice.token,row.score,'OPTIONAL_BENCH_SCORE');
    if (placed>=room || row.score<=0) continue;
    if (row.score<80 && bench.length+placed>0) continue;
    selected.push(row.choice);
    placed++;
  }
  // Optional setup insurance; hidden opposition is never inspected.
  // Non-trigger backups preserve Wonder Tag and Climactic Gate. The
  // all-backups challenger also sacrifices entry triggers if needed.
  // Keep the baseline setup decision unchanged when going first.
  if(profile.setupGuard&&room>0&&bench.length+placed===0&&view.turnSeat!==view.actorSeat){
    const backup=candidates.find(row=>!isSetupTrigger(row.choice.printing))??
      (profile.setupGuard==='all-backups'?
        candidates.find(row=>hasName(row.choice.printing,'Tapu Lele-GX'))??
        candidates.find(row=>hasName(row.choice.printing,'Radiant Eternatus')):null);
    if(backup){selected.push(backup.choice);placed++;}
  }
  // If the sole starter is a fragile single-Prize body and there is literally no
  // other safe Bench candidate, give up Wonder Tag rather than risk a lone-board
  // loss. Radiant is retained instead; its setup payoff is the shared engine.
  // On the first player's setup, no opposing turn intervenes before they can
  // play an entry-trigger Basic from hand. Preserve Wonder Tag in that case;
  // keep lone-board insurance when going second or turn orientation is unknown.
  if (room>0 && bench.length+placed===0 &&
      view.turnSeat!==view.actorSeat &&
      hasAnyName(activePrinting,['Girafarig','Mimikyu','Marshadow'])) {
    const lele=candidates.find(row=>hasName(row.choice.printing,'Tapu Lele-GX'));
    if (lele) selected.push(lele.choice);
  }
  // Rank-26 donk exposure makes an otherwise lone Shadow Rider V too costly
  // when a legal backup Basic is already in the setup hand. This fallback is
  // deliberately below every positive-score Bench choice: only sacrifice an
  // entry trigger when the alternative is entering play with exactly one body.
  if(room>0&&bench.length+placed===0&&isBasicShadowRiderVPrinting(activePrinting)){
    const backup=['Dialga-GX','Tapu Lele-GX','Radiant Eternatus']
      .map(name=>candidates.find(row=>hasName(row.choice.printing,name)))
      .find(Boolean);
    if(backup && (view.turnSeat!==view.actorSeat ||
        !isSetupTrigger(backup.choice.printing))) selected.push(backup.choice);
  }
  setPolicyAuditRule(audit, initial ? 'STRATEGIC_INITIAL_ACTIVE_AND_BENCH' :
    'POST_BONUS_RETAIN_TRIGGERS_AND_RESERVE_BENCH', 'SCORE_DESC_NATIVE_INDEX_ASC');
  if (selected.length < metadata.minimumCount) return abstain('INSUFFICIENT_STARTING_POKEMON_CHOICES');
  if (selected.length===0) return {kind:'select-choice',token:emptyChoices[0].token};
  return {kind:'select-choices',tokens:selected.map(choice=>choice.token)};
}

function chooseGoFirstSetup(prompt, audit) {
  setPolicyAuditRule(audit, 'PREDEAL_SECOND_DEFAULT', 'UNIQUE_NO_CHOICE');
  if (prompt.publicMetadata?.selectionType !== 'confirm' ||
      !Array.isArray(prompt.choices) || prompt.choices.length !== 2) {
    return abstain('BAD_GO_FIRST_SETUP_PROMPT');
  }
  const yes = prompt.choices.filter(choice =>
    choice.kind === 'confirm' && choice.label === 'Yes');
  const no = prompt.choices.filter(choice =>
    choice.kind === 'confirm' && choice.label === 'No');
  if (yes.length !== 1 || no.length !== 1 ||
      !isText(yes[0].token) || !isText(no[0].token) ||
      yes[0].token === no[0].token) {
    return abstain('BAD_GO_FIRST_CONFIRM_CHOICES');
  }
  // Reviewed pre-deal provisional second preference: immediate Supporter access.
  return { kind: 'select-choice', token: no[0].token };
}

function chooseMulliganDrawSetup(prompt, audit) {
  setPolicyAuditRule(audit, 'MULLIGAN_MAX_DRAW_COUNT', 'DRAW_COUNT_DESC_CHOICE_INDEX_ASC');
  const metadata = prompt.publicMetadata;
  if (!metadata || metadata.selectionType !== 'option' ||
      metadata.allowCancel !== false ||
      !Number.isSafeInteger(metadata.count) || metadata.count < 1 ||
      !Array.isArray(prompt.choices) || prompt.choices.length === 0) {
    return abstain('BAD_MULLIGAN_DRAW_SETUP_PROMPT');
  }

  const seenIndices = new Set();
  let best = null;
  for (const choice of prompt.choices) {
    if (choice.kind !== 'option' || !isText(choice.token)) {
      return abstain('UNEXPECTED_MULLIGAN_DRAW_CHOICE');
    }
    const index = choice.publicMetadata?.choiceIndex;
    if (!Number.isSafeInteger(index) || index < 0 ||
        index >= metadata.count || seenIndices.has(index)) {
      return abstain('BAD_MULLIGAN_DRAW_CHOICE_INDEX');
    }
    seenIndices.add(index);
    const drawCount = metadata.count - 1 - index;
    recordPolicyAuditScore(audit, choice.token, drawCount, 'MULLIGAN_DRAW_COUNT');
    if (choice.label !== `Draw ${drawCount} card(s)`) {
      return abstain('MULLIGAN_DRAW_LABEL_INDEX_MISMATCH');
    }
    if (!best || drawCount > best.drawCount) {
      best = { choice, drawCount };
    }
  }

  return best
    ? { kind: 'select-choice', token: best.choice.token }
    : abstain('NO_MULLIGAN_DRAW_OPTION');
}

function chooseEngineSetupPrompt(view, prompt, audit, profile) {
  if (prompt.description === 'CHOOSE_STARTING_POKEMONS') setPolicyAuditRule(audit, 'STARTING_BASICS_NATIVE_ORDER', 'NATIVE_SELECTION_INDEX_ASC');
  else if (prompt.description === 'GO_FIRST') setPolicyAuditRule(audit, 'PREDEAL_SECOND_DEFAULT', 'UNIQUE_NO_CHOICE');
  else if (prompt.description === 'WANT_TO_DRAW_CARDS') setPolicyAuditRule(audit, 'MULLIGAN_MAX_DRAW_COUNT', 'DRAW_COUNT_DESC_CHOICE_INDEX_ASC');
  if (view.phase !== 1) return abstain('UNSUPPORTED_ENGINE_SETUP_PHASE');
  if (prompt.source?.sourceKind !== 'engine' ||
      prompt.source.sourcePrinting !== null ||
      prompt.source.effectName !== prompt.description) {
    return abstain('UNTRUSTED_ENGINE_SETUP_PROMPT');
  }

  if (prompt.promptType === 'ChooseCardsPrompt' &&
      prompt.description === 'CHOOSE_STARTING_POKEMONS') {
    return chooseStartingPokemonSetup(view, prompt, profile, audit);
  }
  if (prompt.promptType === 'ConfirmPrompt' &&
      prompt.description === 'GO_FIRST') {
    return chooseGoFirstSetup(prompt, audit);
  }
  if (prompt.promptType === 'SelectPrompt' &&
      prompt.description === 'WANT_TO_DRAW_CARDS') {
    return chooseMulliganDrawSetup(prompt, audit);
  }
  return abstain('UNSUPPORTED_ENGINE_SETUP_PROMPT');
}

function choosePrompt(view, prompt, receipt, audit, profile) {
  if (!prompt || prompt.actingSeat !== view.actorSeat ||
      prompt.source?.classification !== 'actor-choice') {
    return abstain('UNTRUSTED_PROMPT');
  }
  if (prompt.source.sourceKind === 'engine') {
    // A native KO prize selection occurs in ATTACK=3, not SETUP=1.
    // The host exposes only opaque own-Prize slot indices, never identities.
    if (prompt.promptType === 'ChoosePokemonPrompt' &&
        prompt.description === 'CHOOSE_NEW_ACTIVE_POKEMON') {
      const m = prompt.publicMetadata;
      if (![2,3].includes(view.phase) || view.ownPublic.active !== null ||
          prompt.source.effectName !== 'CHOOSE_NEW_ACTIVE_POKEMON' ||
          prompt.source.sourcePrinting !== null || m?.selectionType !== 'pokemon' ||
          m.minimumCount !== 1 || m.maximumCount !== 1 || m.allowCancel !== false ||
          m.targetZone !== 'bench' || !prompt.choices.every(c=>c.kind==='pokemon' &&
            c.publicMetadata?.ownerSeat==='actor' && c.publicMetadata?.targetZone==='bench' &&
            c.publicMetadata?.isOwnerVisible===true)) return abstain('UNSUPPORTED_POKEMON_PROMPT');
      setPolicyAuditRule(audit, 'POKEMON_TARGET_SCORE','SCORE_DESC_NATIVE_TARGET_INDEX');
      // Forced promotion occurs during the opponent's attack: choose a
      // funded attacker that can survive, rather than a random empty engine.
      const ranked=prompt.choices.map(choice=>{
        const target=slotForPokemonChoice(view,choice);
        if(!target)return null;
        const slot=target.slot;
        const remaining=slot.hp-slot.damage;
        const after={...view,ownPublic:{...view.ownPublic,active:slot,
          bench:view.ownPublic.bench.map((b,j)=>j===target.index?null:b)}};
        const attack=bestAttackForSlot(slot,after,view.opponentPublic.active,
          {publicEventReceipt:receipt});
        const score=Math.max(0,attack?.score??0)+remaining*3-
          prizeLiability(slot)*150+slotEnergyCount(slot)*100;
        recordPolicyAuditScore(audit, choice.token,score,'NO_POKEMON_TARGET_SCORE');
        return {choice,index:target.index,score};
      }).filter(Boolean).sort((a,b)=>b.score-a.score||a.index-b.index);
      return ranked.length?{kind:'select-choices',tokens:[ranked[0].choice.token]}:
        abstain('NO_VISIBLE_POKEMON_TARGET');
    }
    if (prompt.promptType === 'ChoosePrizePrompt') {
      const m = prompt.publicMetadata;
      const n = m?.requiredCount;
      if (view.phase !== 3 || prompt.description !== 'CHOOSE_PRIZE_CARD' ||
          prompt.source.effectName !== 'CHOOSE_PRIZE_CARD' ||
          prompt.source.sourcePrinting !== null ||
          m?.selectionType !== 'prize-slots' || m.ownerSeat !== 'actor' ||
          m.sourceZone !== 'prizes' || m.isOwnerVisible !== false ||
          m.allowCancel !== false ||
          !Number.isSafeInteger(m.count) || m.count < 1 || m.count > 6 ||
          !Number.isSafeInteger(n) || n < 1 || n > m.count ||
          prompt.choices.length < n ||
          !prompt.choices.every(c => c.kind === 'prize' &&
            c.publicMetadata?.ownerSeat === 'actor' &&
            c.publicMetadata?.sourceZone === 'prizes' &&
            c.publicMetadata?.isOwnerVisible === false &&
            Number.isSafeInteger(c.publicMetadata?.selectionIndex) &&
            c.publicMetadata.selectionIndex >= 0 &&
            c.publicMetadata.selectionIndex < m.count) ||
          new Set(prompt.choices.map(c => c.publicMetadata.selectionIndex)).size !== prompt.choices.length) {
        return abstain('UNSUPPORTED_PRIZE_SELECTION');
      }
      return choosePrizeSlots(prompt, audit);
    }
    return chooseEngineSetupPrompt(view, prompt, audit, profile);
  }
  if (prompt.source.sourceKind !== 'card-effect') {
    return abstain('UNTRUSTED_PROMPT_SOURCE');
  }
  // Wonder Tag is a free search after the bench action has already
  // resolved. The native provenance names the entering Pokemon.
  if (prompt.promptType === 'ConfirmPrompt' &&
      hasName(prompt.source?.sourcePrinting,'Tapu Lele-GX') &&
      ['Tapu Lele-GX','Wonder Tag'].includes(prompt.source?.effectName) &&
      boardHas(view,'Tapu Lele-GX') &&
      prompt.publicMetadata?.selectionType==='confirm') {
    const yes=prompt.choices.find(c=>c.kind==='confirm'&&c.label==='Yes');
    const no=prompt.choices.find(c=>c.kind==='confirm'&&c.label==='No');
    if(yes&&no&&prompt.choices.length===2){
      setPolicyAuditRule(audit, 'WONDER_TAG_NATIVE_CONFIRM','NONEMPTY_DECK');
      return {kind:'select-choice',token:view.ownPublic.deckCount>0?yes.token:no.token};
    }
  }
  if (prompt.promptType === 'ConfirmPrompt' &&
      hasName(prompt.source?.sourcePrinting,'Radiant Eternatus') &&
      ['Radiant Eternatus','Climactic Gate'].includes(prompt.source?.effectName) &&
      boardHas(view,'Radiant Eternatus') &&
      prompt.publicMetadata?.selectionType==='confirm') {
    const yes=prompt.choices.find(c=>c.kind==='confirm'&&c.label==='Yes');
    const no=prompt.choices.find(c=>c.kind==='confirm'&&c.label==='No');
    if(yes&&no&&prompt.choices.length===2){
      const open=entryBenchOpen(view);
      const expected=Number.isSafeInteger(open)&&open>0?
        expectedClimacticGateTargets(view,Math.min(2,open)):null;
      const accept=expected!==null&&expected>=MIN_EXPECTED_CLIMACTIC_GATE_TARGETS;
      setPolicyAuditRule(audit, 'CLIMACTIC_GATE_NATIVE_CONFIRM','EXPECTED_VMAX_THRESHOLD');
      return {kind:'select-choice',token:accept?yes.token:no.token};
    }
  }
  switch (prompt.promptType) {
    case 'AttachEnergyPrompt':
      return chooseUnderworldAttachment(view, prompt, audit);
    case 'ChooseCardsPrompt':
      return chooseCardCombination(view, prompt, audit);
    case 'ChoosePokemonPrompt':
      return choosePokemonRecipient(view, prompt, audit);
    case 'ChooseEnergyPrompt':
      return chooseEnergyPayment(view, prompt, audit);
    case 'ChooseAttackPrompt':
      return chooseAttackPrompt(view, prompt, receipt, audit);
    case 'ChoosePrizePrompt':
      return choosePrizeSlots(prompt, audit);
    case 'OrderCardsPrompt':
      return chooseCardOrder(view, prompt, audit);
    case 'ConfirmPrompt':
    case 'SelectPrompt':
    case 'SelectOptionPrompt': {
      setPolicyAuditRule(audit, 'SINGLE_UNAMBIGUOUS_CHOICE', 'ONLY_CHOICE');
      if (prompt.choices.length === 1) {
        return { kind: 'select-choice', token: prompt.choices[0].token };
      }
      return abstain('AMBIGUOUS_SIMPLE_PROMPT');
    }
    default:
      return abstain('UNSUPPORTED_PROMPT_TYPE');
  }
}


// Interpret the pinned Twinleaf CardType and Stage enums without changing the
// wire observation or its audit hash. String-based fixtures remain supported.
const NATIVE_CARD_TYPES = ['Any','Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Colorless','Fairy','Dragon','None'];
function normalizeNativeObservation(view) {
  const type = value => Number.isInteger(value) ? (NATIVE_CARD_TYPES[value] ?? value) : value;
  const slot = value => {
    if (!value) return value;
    const p=value.printed ?? {};
    const subtypes=[...(p.subtypes ?? [])];
    if(p.stage===2&&!subtypes.includes('Basic'))subtypes.push('Basic');
    return {...value,printed:{...p,subtypes,types:(p.types??[]).map(type),
      weakness:(p.weakness??[]).map(w=>({...w,type:type(w.type),value:w.value===null&&Number.isInteger(w.type)?2:w.value})),
      resistance:(p.resistance??[]).map(w=>({...w,type:type(w.type)})),
      retreatCost:(p.retreatCost??[]).map(type)},
      attacks:(value.attacks??[]).map(a=>({...a,cost:(a.cost??[]).map(type),
        gxAttack:a.gxAttack===true||/-GX$/i.test(a.name??'')}))};
  };
  const player=p=>({...p,active:slot(p.active),bench:p.bench.map(slot)});
  return {...view,ownPublic:player(view.ownPublic),opponentPublic:player(view.opponentPublic)};
}

function isHeldBasicPsychic(printing) {
  return typeof printing === 'string' && /^(?:Basic )?Psychic Energy(?:\s|$)/i.test(printing);
}

// Actor-visible heuristic; the native frontier supplies the actual source
// and the prompt supplies legal Energy/Bench assignments.
function chooseUnderworldRoot(view, items) {
  const held = view.ownHand.filter(isHeldBasicPsychic);
  if (!held.length || !Number.isSafeInteger(view.ownPublic.deckCount) ||
      view.ownPublic.deckCount <= 2 ||
      !view.ownPublic.bench.some(slot => slot?.printed?.types?.includes('Psychic'))) return null;
  const door = items.find(item => {
    const m = item.publicMetadata ?? {};
    if (item.kind !== 'use-ability' || m.abilityName !== 'Underworld Door' ||
        m.sourceSeat !== 'actor' ||
        !hasName(item.actorPrinting, 'Shadow Rider Calyrex VMAX')) return false;
    const source = m.sourceZone === 'active' ? view.ownPublic.active :
      m.sourceZone === 'bench' && Number.isSafeInteger(m.sourceIndex) ?
        view.ownPublic.bench[m.sourceIndex] : null;
    return source?.printing === item.actorPrinting &&
      abilityStatus(source, 'Underworld Door') !== false;
  });
  if (!door) return null;

  // Preserve the last held Psychic for an immediately available, estimated
  // Active knockout instead of spending it on a Benched target first.
  // Limit this exception to attacks payable entirely by Psychic Energy.
  const active = view.ownPublic.active;
  const target = view.opponentPublic.active;
  if (held.length === 1 && active && target &&
      (active.energies ?? []).every(isHeldBasicPsychic)) {
    const attach = items.find(item => item.kind === 'play-card' &&
      isHeldBasicPsychic(item.actorPrinting) &&
      item.publicMetadata?.targetSeat === 'actor' &&
      item.publicMetadata?.targetZone === 'active' &&
      item.publicMetadata?.isOwnerVisible === true &&
      (!item.targetPrinting || item.targetPrinting === active.printing));
    const remaining = Math.max(0, target.hp - target.damage);
    const already = bestAttackForSlot(active, view, target);
    if (attach && remaining > 0 && !(already?.damage >= remaining)) {
      const funded = { ...active, energies: [...active.energies, held[0]] };
      const after = { ...view, ownPublic: { ...view.ownPublic, active: funded } };
      const lethal = funded.attacks.some(attack => !attack.gxAttack &&
        Array.isArray(attack.cost) && attack.cost.length > 0 &&
        attack.cost.every(type => type === 'Psychic' || type === 'Colorless') &&
        !canPayAttack(active, attack, view) &&
        canPayAttack(funded, attack, after) &&
        estimatedDamage(funded, attack, after, target) >= remaining);
      if (lethal) return { item: attach, rule: 'ROOT_UNDERWORLD_RESERVE_ACTIVE_KO' };
    }
  }
  return { item: door, rule: 'ROOT_UNDERWORLD_ACCELERATE_DRAW' };
}

// Score future attack funding, not merely the identity of the card. The
// native projection has already evaluated dynamic types and legal recipients;
// use its exact Bench index (including Sky Field slots), not printing alone.
function underworldRecipientScore(view, slot) {
  const count = slotEnergyCount(slot);
  const name = slot.printing;
  let priority = 100;
  let attackName = '';
  let fallbackCost = 1;
  if (hasName(name, 'Shadow Rider Calyrex VMAX')) {
    priority = 500; attackName = 'Max Geist'; fallbackCost = 3;
  } else if (hasName(name, 'Mimikyu') && opponentHasRegidrago(view) &&
      discardHas(view, 'Dialga-GX') && !view.ownPublic.publicTurnRestrictions.gxUsed) {
    priority = 590; attackName = 'Copycat'; fallbackCost = 2;
  } else if (hasName(name, "Lillie's Clefairy ex") && opponentHasDragon(view)) {
    priority = 530; attackName = 'Full Moon Rondo'; fallbackCost = 2;
  } else if (hasName(name, 'Trevenant & Dusknoir-GX')) {
    priority = 430; attackName = 'Night Watch'; fallbackCost = 3;
  } else if (hasName(name, 'Latias ex')) {
    priority = 380; attackName = 'Eon Blade'; fallbackCost = 2;
  } else if (hasName(name, 'Girafarig') && opponentHasRegidrago(view)) {
    priority = 300; attackName = 'Get Lost'; fallbackCost = 1;
  } else if (hasName(name, 'Shadow Rider Calyrex V')) {
    priority = 280; attackName = 'Shadow Mist'; fallbackCost = 1;
  } else {
    return 20 - count;
  }
  const attack = (slot.attacks ?? []).find(row => row.name === attackName);
  const required = attack ? effectiveAttackCost(slot, attack, view) : fallbackCost;
  const deficit = required - count;
  return deficit > 0 ?
    priority + (deficit === 1 ? 150 : 0) - 10 * deficit :
    30 + priority / 20 - 3 * count;
}

function chooseUnderworldAttachment(view, prompt, audit) {
  const m = prompt.publicMetadata ?? {};
  if (prompt.source?.effectName !== 'Underworld Door' ||
      !hasName(prompt.source?.sourcePrinting, 'Shadow Rider Calyrex VMAX') ||
      m.selectionType !== 'energy-attachment' ||
      m.minimumCount !== 1 || m.maximumCount !== 1 ||
      m.sourceZone !== 'hand' || m.ownerSeat !== 'actor' ||
      m.isOwnerVisible !== true || m.energyType !== 'BASIC' || m.zone !== 'bench') {
    return abstain('UNSUPPORTED_PROMPT_TYPE');
  }
  setPolicyAuditRule(audit, 'UNDERWORLD_ATTACH_BENCH_SCORE', 'SCORE_DESC_NATIVE_CHOICE_ORDER');
  const rows = prompt.choices.map((choice, index) => {
    const c = choice.publicMetadata ?? {};
    const slot = Number.isSafeInteger(c.benchIndex) && c.benchIndex >= 0 ?
      view.ownPublic.bench[c.benchIndex] : null;
    const eligible = choice.kind === 'energy' && isHeldBasicPsychic(choice.printing) &&
      c.sourceZone === 'hand' && c.ownerSeat === 'actor' && c.isOwnerVisible === true &&
      c.energyType === 'BASIC' && c.zone === 'bench' && c.selectedCount === 1 && slot;
    const score = eligible ? underworldRecipientScore(view, slot) : -Infinity;
    recordPolicyAuditScore(audit, choice.token, score, 'UNDERWORLD_INELIGIBLE_PAIR');
    return { choice, index, score };
  }).filter(row => Number.isFinite(row.score))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  if (rows.length) return { kind: 'select-choice', token: rows[0].choice.token };
  const cancel = m.allowCancel === true && prompt.choices.find(choice => choice.kind === 'cancel');
  if (cancel) {
    setPolicyAuditRule(audit, 'UNDERWORLD_NO_ASSIGNMENT_CANCEL', 'FIRST_FRONTIER_MATCH');
    recordPolicyAuditRule(audit, cancel.token, 'UNDERWORLD_NO_ASSIGNMENT_CANCEL');
    return { kind: 'select-choice', token: cancel.token };
  }
  return abstain('NO_VISIBLE_ENERGY_CHOICE');
}

function scoreBasicPlay(item, view) {
  const metadata = item.publicMetadata ?? {};
  if (metadata.targetSeat !== 'actor' || metadata.targetZone !== 'bench') return -Infinity;
  const printing = item.actorPrinting ?? '';
  if(hasName(printing,'Tapu Lele-GX'))return scoreWonderTagPlay(item,view);
  if(hasName(printing,'Radiant Eternatus'))return -Infinity; // terminal root below
  if (isBasicShadowRiderVPrinting(printing)) {
    const development = shadowRiderDevelopment(view);
    if (development.playBasic) return development.basics + development.vmax === 0 ? 1000 : 940;
  }
  if (hasName(printing, 'Mimikyu') && opponentHasRegidrago(view) &&
      !boardHas(view, 'Mimikyu')) return 950;
  if (hasName(printing, "Lillie's Clefairy ex") && opponentHasDragon(view) &&
      !boardHas(view, "Lillie's Clefairy ex")) return 900;
  if (hasName(printing, 'Latias ex') && !boardHas(view, 'Latias ex')) return 650;
  if (hasName(printing, 'Girafarig') && opponentHasRegidrago(view) &&
      !boardHas(view, 'Girafarig')) return 450;
  if (hasName(printing, 'Marshadow') &&
      view.opponentPublic.stadium.length > 0 && !boardHas(view, 'Marshadow')) return 400;
  return -Infinity;
}

function scoreEvolutionPlay(item) {
  if (hasName(item.actorPrinting, 'Shadow Rider Calyrex VMAX') &&
      isBasicShadowRiderVPrinting(item.targetPrinting)) return 970;
  return -Infinity;
}

function scoreEnergyPlay(item, view) {
  const metadata = item.publicMetadata ?? {};
  if (metadata.targetSeat !== 'actor' ||
      !['active', 'bench'].includes(metadata.targetZone) ||
      !hasName(item.actorPrinting, 'Psychic Energy')) return -Infinity;
  const target = metadata.targetZone === 'active'
    ? view.ownPublic.active : view.ownPublic.bench[metadata.targetIndex];
  if (!target || (item.targetPrinting && target.printing !== item.targetPrinting)) return -Infinity;
  const count = slotEnergyCount(target);
  // Hold one Energy through a turn-ending Gate or next-turn evolution. Preserve immediate KO lines.
  if(openingFuelLine(view)&&view.ownHand.filter(isHeldBasicPsychic).length===1&&
    (handHas(view,'Radiant Eternatus')&&entryGateUseful(view)||handHas(view,'Shadow Rider Calyrex VMAX')||!ownBoard(view).some(s=>hasName(s.printing,'Shadow Rider Calyrex VMAX')))){
    const foe=view.opponentPublic.active;
    const funded={...target,energies:[...(target.energies??[]),item.actorPrinting]};
    const lethal=metadata.targetZone==='active'&&foe&&bestAttackForSlot(funded,view,foe)?.damage>=foe.hp-foe.damage;
    if(!lethal)return -Infinity;
  }
  if (opponentHasRegidrago(view) && hasName(target.printing, 'Mimikyu') && count < 2) return 920;
  if (hasName(target.printing, 'Shadow Rider Calyrex VMAX') &&
      psychicEnergyCount(view) < 5 && count < 5) return 880;
  if (opponentHasDragon(view) && hasName(target.printing, "Lillie's Clefairy ex") &&
      count < 2) return 840;
  if (hasName(target.printing, 'Shadow Rider Calyrex V') && count < 3) return 600;
  // Fund a useful Psychic/Colorless attack on other starters; never strand
  // an opening Trevenant solely because the preferred V line is unavailable.
  const payable=(target.attacks??[]).filter(a=>!a.gxAttack&&a.cost.length>0&&
    a.cost.every(t=>t==='Psychic'||t==='Colorless')&&
    effectiveAttackCost(target,a,view)>count);
  if(payable.length){
    const deficit=Math.min(...payable.map(a=>effectiveAttackCost(target,a,view)-count));
    return (metadata.targetZone==='active'?690:480)+Math.max(0,3-deficit)*20;
  }
  if(hasName(target.printing,'Shadow Rider Calyrex VMAX'))return 400-count;
  return -Infinity;
}

function hasDiscardableHand(view, required = 1) {
  const ranked = view.ownHand.map(printing => discardValue(view, printing))
    .sort((a, b) => a - b);
  return ranked.length >= required && ranked.slice(0, required).every(value => value < 800);
}

function hasAbilityLockThreat(view) {
  return allBoard(view).some(slot =>
    hasName(slot.printing, 'Iron Thorns ex') ||
    hasName(slot.printing, 'Garbodor') ||
    hasName(slot.printing, 'Snorlax PGO'));
}

function hasStadiumRemovalTarget(view) {
  return [...view.ownPublic.stadium, ...view.opponentPublic.stadium].some(name =>
    hasName(name, 'Path to the Peak') ||
    hasName(name, 'Jamming Tower') ||
    hasName(name, 'Wondrous Labyrinth'));
}

function guzmaPair(view, ownIndex, target, opponentIndex) {
  const active=view.ownPublic.active;
  const incoming=ownIndex===null?active:view.ownPublic.bench[ownIndex];
  if(!incoming||!target)return {score:-Infinity,prizes:0,attack:null};
  const own=ownIndex===null?view.ownPublic:{...view.ownPublic,active:incoming,
    bench:view.ownPublic.bench.map((slot,i)=>i===ownIndex?active:slot)};
  const opp=opponentIndex===null?view.opponentPublic:{...view.opponentPublic,active:target,
    bench:view.opponentPublic.bench.map((slot,i)=>i===opponentIndex?view.opponentPublic.active:slot)};
  const after={...view,ownPublic:own,opponentPublic:opp};
  const attack=bestAttackForSlot(incoming,after,target);
  const remaining=Math.max(0,target.hp-target.damage);
  const lethal=attack?.damage!==null && Number.isFinite(attack?.damage) &&
    attack.damage>=remaining;
  const prizes=lethal?Math.min(view.ownPublic.prizeCount,prizeLiability(target)):0;
  // Preserve the existing preference for a lower-liability attacker if
  // both can score the same KO. If forced to switch without an attack,
  // choose a durable low-liability pivot rather than abort the game.
  const score=attack ? attack.score+(lethal?100000+prizes*10000:0)-
    prizeLiability(incoming)*2000 : -5000-prizeLiability(incoming)*100+
    Math.max(0,incoming.hp-incoming.damage)+slotEnergyCount(incoming)*100;
  return {score,prizes,attack};
}

function guzmaTargetPlan(view,target,opponentIndex) {
  const incoming=view.ownPublic.bench.flatMap((slot,i)=>slot?[i]:[]);
  if(incoming.length===0)incoming.push(null);
  return incoming.map(i=>guzmaPair(view,i,target,opponentIndex))
    .sort((a,b)=>b.prizes-a.prizes||b.score-a.score)[0];
}

function canGuzmaForAttack(view) {
  const active = view.ownPublic.active;
  const currentTarget=view.opponentPublic.active;
  if (!active || !currentTarget) return false;
  const baseline=guzmaPair(view,null,currentTarget,null);
  // Only spend this scarce Supporter for a higher immediate Prize count
  // than the direct active attack. Unknown retreat-back paths are not
  // counted as legal attacks after the forced switch.
  return view.opponentPublic.bench.some((slot,i)=>slot &&
    guzmaTargetPlan(view,slot,i).prizes>baseline.prizes);
}

function scoreTrainerPlay(item, view, receipt) {
  const name = item.actorPrinting ?? '';
  const supporterUsed = view.ownTurnResources.supporterPlayedTurn > 0;
  const development = shadowRiderDevelopment(view);
  if (hasName(name, 'Unfair Stamp') && receipt?.priorOpponentTurnKO?.any === true) return 980;
  if (hasName(name, 'Field Blower') && hasStadiumRemovalTarget(view)) return 950;
  if (hasName(name, 'Battle Compressor') && opponentHasRegidrago(view) &&
      !discardHas(view, 'Dialga-GX') && !handHas(view, 'Dialga-GX') &&
      !boardHas(view, 'Dialga-GX') && (boardHas(view, 'Mimikyu') || handHas(view, 'Mimikyu'))) return 860;
  if (hasName(name, 'Fog Crystal') &&
      (development.needBasic || psychicEnergyCount(view) < 3 || needsEngineFuel(view))) return 820;
  if(hasName(name,'Night Stretcher')&&needsEngineFuel(view)&&hasRecoverablePsychic(view))return 815;
  if (hasName(name, 'Mysterious Treasure') && hasDiscardableHand(view, 1) &&
      (opponentHasRegidrago(view) || development.needBasic || development.needVmax ||
        (!handHas(view,'Radiant Eternatus') && !boardHas(view,'Radiant Eternatus') && entryGateUseful(view)))) return 800;
  if (hasName(name, 'Quick Ball') && hasDiscardableHand(view, 1) &&
      (development.needBasic ||
       (opponentHasRegidrago(view) && !boardHas(view, 'Mimikyu')) ||
        (!handHas(view,'Radiant Eternatus') && !boardHas(view,'Radiant Eternatus') && entryGateUseful(view)))) return 790;
  if (hasName(name, 'Ultra Ball') && hasDiscardableHand(view, 2) &&
      (development.needVmax || development.needBasic)) return 780;
  if (hasName(name, 'Arven') && !supporterUsed &&
      (needsEngineFuel(view) || development.needBasic || development.needVmax ||
       (hasAbilityLockThreat(view) && !ownBoard(view).some(slot =>
         slot.tools.some(tool => hasName(tool, 'Stealthy Hood')))))) return 760;
  if(hasName(name,'Forest Seal Stone')&&!view.ownPublic.publicTurnRestrictions.vstarUsed){
    const m=item.publicMetadata??{};
    const target=m.targetZone==='active'?view.ownPublic.active:view.ownPublic.bench[m.targetIndex];
    if(m.targetSeat==='actor'&&target&&/ V(?:MAX|STAR|-UNION)?(?: |$)/.test(target.printing)&&target.tools.length===0)return 610;
  }
  if(hasName(name,'Float Stone')){
    const m=item.publicMetadata??{};
    if(m.targetSeat==='actor'&&m.targetZone==='active'&&view.ownPublic.active?.tools.length===0&&
      view.ownPublic.active.printed.retreatCost.length>0&&skylinerStatus(view)!==true)return 605;
  }
  if (hasName(name, 'Guzma') && !supporterUsed && canGuzmaForAttack(view)) return 750;
  if (hasName(name, "Lillie's Determination") && !supporterUsed &&
      (view.ownPublic.handCount <= 3 || view.ownPublic.deckCount <= 10 || needsEngineFuel(view)) &&
      !(openingFuelLine(view)&&view.ownHand.some(isHeldBasicPsychic)&&handHas(view,'Radiant Eternatus')&&entryGateUseful(view))) return 700;
  if(hasName(name,'Iono')&&!supporterUsed&&view.ownPublic.deckCount>2&&
    (view.ownPublic.handCount<=3||needsEngineFuel(view))&&view.ownPublic.prizeCount>=3&&
    !(openingFuelLine(view)&&view.ownHand.some(isHeldBasicPsychic)&&handHas(view,'Radiant Eternatus')&&entryGateUseful(view)))return 690;
  if (hasName(name, 'Sky Field') && !view.ownPublic.stadium.some(s => hasName(s, 'Sky Field')) &&
      countBench(view.ownPublic) + countBench(view.opponentPublic) < 6 &&
      boardHas(view, "Lillie's Clefairy ex")) return 620;
  if (hasName(name, 'Dimension Valley') &&
      dimensionValleyStatus(view) === false &&
      ownBoard(view).some(slot => slot.printed.types.includes('Psychic'))) return 600;
  if (isTool(name) && hasName(name, 'Stealthy Hood') && hasAbilityLockThreat(view) &&
      ownBoard(view).some(slot => hasName(slot.printing, 'Shadow Rider Calyrex V'))) return 580;
  return -Infinity;
}

function freeRetreatKnown(view) {
  const active = view.ownPublic.active;
  if (!active) return false;
  const hasFloatStone = active.tools.some(tool => hasName(tool, 'Float Stone'));
  if (hasFloatStone) {
    const ownSuppression =
      view.ownPublic.publicTurnRestrictions.stadiumAndToolHaveNoEffectTurnsRemaining;
    const opponentSuppression =
      view.opponentPublic.publicTurnRestrictions.stadiumAndToolHaveNoEffectTurnsRemaining;
    if (ownSuppression === 0 && opponentSuppression === 0) return true;
  }
  const isBasic = active.printed.subtypes.includes('Basic');
  return isBasic && skylinerStatus(view) === true;
}

function chooseRetreat(view, items, audit, receipt) {
  if (!view.opponentPublic.active) return null;
  const active = view.ownPublic.active;
  if (!active) return null;
  const free = freeRetreatKnown(view) || slotEnergyCount(active) === 0;
  // Do not infer free retreat from an unknown Skyliner suppression status.
  // The actual frontier proves affordability. For an unknown payment,
  // pessimistically discard every attached Basic Psychic in the estimate.
  // Only enable this path with at most one Energy (no ambiguous payment).
  const worstPayment = free ? 0 : slotEnergyCount(active);
  if (!free && (worstPayment !== 1 || !active.energies.every(isHeldBasicPsychic))) return null;
  // Current Active options come from the actual legal frontier. A hypothetical
  // promoted attacker needs an estimated payable attack with the same receipt.
  const currentScore = Math.max(0, ...items.filter(item => item.kind === 'attack').map(item =>
    attackScore(active, active?.attacks?.find(row => row.name === item.attackName),
      view, view.opponentPublic.active, { publicEventReceipt: receipt })));
  const retreats = items.filter(item => item.kind === 'retreat');
  let best = null;
  for (const item of retreats) {
    const index = item.publicMetadata?.benchIndex;
    if (!Number.isSafeInteger(index)) continue;
    const target = view.ownPublic.bench[index];
    if (!target || (item.targetPrinting && item.targetPrinting !== target.printing)) {
      recordPolicyAuditUnscored(audit, item.token, 'RETREAT_TARGET_UNAVAILABLE');
      continue;
    }
    const after = {...view, ownPublic: {...view.ownPublic, active: target,
      bench: view.ownPublic.bench.map((slot,i)=>i===index ?
        {...active, energies: free ? active.energies : []} : slot)}};
    const attack = bestAttackForSlot(target, after, view.opponentPublic.active,
      { publicEventReceipt: receipt });
    if (!attack) {
      recordPolicyAuditUnscored(audit, item.token, 'RETREAT_ATTACK_NOT_PAYABLE');
      continue;
    }
    // Require a new estimated knockout for an uncertain/paid retreat;
    // avoid losing Energy merely for small increases in nonlethal damage.
    const remaining = view.opponentPublic.active.hp - view.opponentPublic.active.damage;
    if (!free && (!(attack.damage >= remaining) || currentScore >= 10000)) continue;
    const improvement = attack.score - currentScore;
    const score = improvement - worstPayment * 300;
    recordPolicyAuditScore(audit, item.token, score, 'RETREAT_SCORE_NOT_FINITE');
    if (score > (best?.score ?? -Infinity)) best = { item, score };
  }
  return best && best.score > 0 ? best.item : null;
}

function chooseRoot(view, request, audit) {
  const items = request.actionFrontier.items.filter(item =>
    ['play-card', 'attack', 'retreat', 'use-ability', 'use-stadium', 'pass'].includes(item.kind));
  const pass = items.find(item => item.kind === 'pass');
  const underworld = chooseUnderworldRoot(view, items);
  if (underworld) {
    setPolicyAuditRule(audit, underworld.rule, 'FIRST_FRONTIER_MATCH');
    recordPolicyAuditRule(audit, underworld.item.token, underworld.rule);
    return { kind: 'select-action', token: underworld.item.token };
  }

  const plays = items.filter(item => item.kind === 'play-card');
  const scoredPlays = plays.map(item => {
    const basic = scoreBasicPlay(item, view);
    const evolution = scoreEvolutionPlay(item);
    const energy = scoreEnergyPlay(item, view);
    const trainer = scoreTrainerPlay(item, view, request.publicEventReceipt);
    const score = Math.max(basic, evolution, energy, trainer);
    recordPolicyAuditScore(audit, item.token, score, 'NO_ELIGIBLE_PLAY_COMPONENT', [
      { name: 'basic-play', score: basic },
      { name: 'evolution-play', score: evolution },
      { name: 'energy-play', score: energy },
      { name: 'trainer-play', score: trainer }
    ]);
    return { item, score };
  }).filter(row => Number.isFinite(row.score)).sort((a, b) =>
    b.score - a.score || a.item.token.localeCompare(b.item.token));
  if (scoredPlays.length > 0) {
    setPolicyAuditRule(audit, 'ROOT_PLAY_MAX_COMPONENT_SCORE', 'SCORE_DESC_TOKEN_ASC');
    return { kind: 'select-action', token: scoredPlays[0].item.token };
  }

  const seal=view.ownTurnResources.vstarUsed===false&&items.find(item=>item.kind==='use-ability'&&
    item.publicMetadata?.abilityName==='Star Alchemy'&&item.publicMetadata?.sourceSeat==='actor');
  const development=shadowRiderDevelopment(view);
  if(seal&&(needsEngineFuel(view)||needsOpeningFuel(view)||development.needBasic||development.needVmax||
    (view.ownPublic.handCount<=2&&view.ownPublic.deckCount>2))){
    setPolicyAuditRule(audit, 'ROOT_STAR_ALCHEMY_ENGINE_RECOVERY','FIRST_FRONTIER_MATCH');
    recordPolicyAuditRule(audit, seal.token,'ROOT_STAR_ALCHEMY_ENGINE_RECOVERY');
    return {kind:'select-action',token:seal.token};
  }
  const gate=plays.map(item=>({item,score:scoreClimacticGatePlay(item,view)}))
    .filter(row=>Number.isFinite(row.score)).sort((a,b)=>b.score-a.score||a.item.token.localeCompare(b.item.token))[0];
  if(gate){
    recordPolicyAuditScore(audit, gate.item.token,gate.score,'CLIMACTIC_GATE_TERMINAL_SETUP');
    setPolicyAuditRule(audit, 'ROOT_CLIMACTIC_GATE_TERMINAL_SETUP','SCORE_DESC_TOKEN_ASC');
    return {kind:'select-action',token:gate.item.token};
  }

  const retreat = chooseRetreat(view, items, audit, request.publicEventReceipt);
  if (retreat) {
    setPolicyAuditRule(audit, 'ROOT_RETREAT_ATTACK_IMPROVEMENT', 'SCORE_DESC_NATIVE_FRONTIER_ORDER');
    return { kind: 'select-action', token: retreat.token };
  }

  const active = view.ownPublic.active;
  const target = view.opponentPublic.active;
  if (active && target) {
    const attacks = items.filter(item => item.kind === 'attack' && item.attackName);
    const scoredAttacks = attacks.map(item => {
      const attack = active.attacks.find(row => row.name === item.attackName);
      const score = attackScore(active, attack, view, target, {
        publicEventReceipt: request.publicEventReceipt
      });
      recordPolicyAuditScore(audit, item.token, score, 'NO_ELIGIBLE_ATTACK_SCORE');
      return { item, score };
    }).filter(row => Number.isFinite(row.score)).sort((a, b) =>
      b.score - a.score || a.item.token.localeCompare(b.item.token));
    if (scoredAttacks.length > 0 && scoredAttacks[0].score > 0) {
      setPolicyAuditRule(audit, 'ROOT_ATTACK_SCORE', 'SCORE_DESC_TOKEN_ASC');
      return { kind: 'select-action', token: scoredAttacks[0].item.token };
    }
  }

  const abilities = items.filter(item => item.kind === 'use-ability');
  const usefulAbility = abilities.find(item =>
    item.publicMetadata?.abilityName === 'Resetting Hole' &&
    hasStadiumRemovalTarget(view));
  for (const item of abilities) {
    if (usefulAbility && item.token === usefulAbility.token) {
      recordPolicyAuditRule(audit, item.token, 'RESETTING_HOLE_STADIUM_REMOVAL');
    } else {
      recordPolicyAuditUnscored(audit, item.token, 'UNSUPPORTED_ABILITY_BRANCH');
    }
  }
  if (usefulAbility) {
    setPolicyAuditRule(audit, 'ROOT_RESETTING_HOLE_RULE', 'FIRST_FRONTIER_MATCH');
    return { kind: 'select-action', token: usefulAbility.token };
  }

  if (pass) {
    setPolicyAuditRule(audit, 'ROOT_PASS_FALLBACK', 'FIRST_FRONTIER_MATCH');
    recordPolicyAuditRule(audit, pass.token, 'PASS_FALLBACK');
    return { kind: 'select-action', token: pass.token };
  }
  return abstain('NO_SUPPORTED_ROOT_ACTION');
}

function createPolicy({ role, seat, policyVersion, config }) {
  if (role !== 'candidate' || (seat !== 0 && seat !== 1) ||
      policyVersion !== POLICY_VERSION || !isCandidateProfile(config)) {
    throw new Error('AGENT46_POLICY_INIT_MISMATCH');
  }

  let activeAuditContext = null;
  function evaluateRequest(request, audit = null) {
    if (!request || request.role !== 'candidate' || request.seat !== seat ||
        !request.observation || request.observation.actorSeat !== seat) {
      return abstain('ROLE_SEAT_OBSERVATION_MISMATCH');
    }
    const view = normalizeNativeObservation(request.observation);
    if (request.prompt === null && view.decisionKind === 'owner-root') {
      return chooseRoot(view, request, audit);
    }
    if (request.prompt && view.decisionKind === 'owner-prompt' &&
        request.prompt.actingSeat === seat) {
      return choosePrompt(view, request.prompt, request.publicEventReceipt, audit, config);
    }
    return abstain('DECISION_KIND_MISMATCH');
  }

  return {
    decide(request) {
      return evaluateRequest(request);
    },
    decideWithAudit(request) {
      if (activeAuditContext !== null) throw new Error('POLICY_AUDIT_REENTRANT');
      activeAuditContext = createPolicyAuditContext(request);
      try {
        const decision = evaluateRequest(request, activeAuditContext);
        return { decision, policyAudit: finishPolicyAudit(activeAuditContext, decision) };
      } finally {
        activeAuditContext = null;
      }
    }
  };
}

module.exports = { POLICY_VERSION, PROFILE_SCHEMA, PROFILE_DECKS, createPolicy };
