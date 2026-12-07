'use strict';

const path = require('node:path');
const output = path.resolve(__dirname, '../../vendor/twinleaf/ptcg-server/output');
const {nominalKnockoutPrizes} =
  require('./apex-spread-damage-resolver.cjs');
/** @param {string} name */
const load = name => require(path.join(output, name));

/**
 * Choose a full Electro Rain allocation by immediate projected Prize value.
 * Printed Electro Rain ignores Weakness and Resistance for all targets.
 * Each packet is 30 printed attack damage. Telescopic Sight adds a single
 * 30-damage bonus to each eligible Benched V/GX target, if not Stadium-blocked.
 *
 * This local model ignores other damage/prevention modifiers and card-specific
 * knockout-replacement effects, so outputs are tactical hypotheses.
 *
 * @param {object} state Pinned Twinleaf State
 * @param {object} player Acting source Raichu player
 * @param {object} prompt Pinned PutDamagePrompt
 * @param {{attackPhase:number,opponentSide:number,activeSlot:number,benchSlot:number}} codes
 * @returns {Array<{target:object,damage:number}>|null}
 */
function planElectroRainDamage(state, player, prompt, codes) {
  if (state.phase !== codes.attackPhase ||
      player.active.getPokemonCard()?.fullName !== 'Alolan Raichu UNM' ||
      prompt.playerId !== player.id ||
      prompt.playerType !== codes.opponentSide ||
      prompt.damage <= 0 || prompt.damage % 30 !== 0 ||
      prompt.options.damageMultiple !== 30 ||
      !prompt.slots.includes(codes.activeSlot) ||
      !prompt.slots.includes(codes.benchSlot)) return null;

  const entries = electroRainEntries(state, player, codes, prompt);
  const budget = prompt.damage / 30;
  const optimum = bestKnockouts(entries, budget, player.getPrizeLeft(), !!codes.enginePriority);
  if (!optimum) return null;
  const {mask: best} = optimum;

  const assigned = entries.map((entry, i) =>
    (best & (1 << i)) ? entry.packetsForKO : 0);
  const used = assigned.reduce((sum, n) => sum + n, 0);
  let extra = budget - used;

  // Fill a surviving valuable target first, then split any remainder
  // across other legal prompt targets when no single cap can hold it.
  const progress = entries.map((entry, i) => i).filter(i =>
    assigned[i] === 0 && entries[i].cap > 0);
  progress.sort((a, b) =>
    entries[b].prizes - entries[a].prizes ||
    entries[a].packetsForKO - entries[b].packetsForKO ||
    a - b);
  for (const i of progress) {
    const count = Math.min(extra, entries[i].cap);
    assigned[i] += count;
    extra -= count;
    if (extra === 0) break;
  }
  if (extra > 0) {
    for (let i = 0; i < assigned.length; i++) {
      if (assigned[i] === 0) continue;
      const count = Math.min(extra, entries[i].cap - assigned[i]);
      assigned[i] += count;
      extra -= count;
      if (extra === 0) break;
    }
  }
  if (extra > 0) return null;
  const result = entries.flatMap((entry, i) =>
    assigned[i] > 0 ? [{target: entry.target, damage: assigned[i] * 30}] : []);
  return prompt.validate(result, state) ? result : null;
}

// Public-only target model. With no native prompt this is a forecast, not an action.
function electroRainEntries(state, player, codes, prompt = null) {
  const opponent = state.players.find(row => row.id !== player.id);
  if (!opponent) return [];

  // Wave Veil and Bench Barrier can prevent attack damage to all
  // opposing Benched Pokémon. Ability suppression is not modeled here,
  // so conservatively exclude Bench targets while either is visible.
  // Those Abilities do not protect the opponent's Active Pokémon.
  let possibleBenchBarrier = false;
  opponent.forEachPokemon(codes.opponentSide, (_slot, pokemon) => {
    if ((pokemon.name === 'Manaphy' &&
        pokemon.powers?.some(power => power.name === 'Wave Veil')) ||
        (pokemon.name === 'Mr. Mime' &&
        pokemon.powers?.some(power => power.name === 'Bench Barrier'))) {
      possibleBenchBarrier = true;
    }
  });
  const hasSight = player.active.tools.some(card =>
    card.fullName === 'Telescopic Sight VIV');
  const jammingTower = state.players.some(side =>
    side.stadium.cards.some(card => card.name === 'Jamming Tower'));
  // Tool Jammer on the opponent's Active disables our Active Sight. The
  // pinned vendor Tool Jammer has no effective reducer, so this is a
  // conservative paper-rule projection only, not an engine correction.
  const activeToolJammer = opponent.active.tools.some(card =>
    card.name === 'Tool Jammer');
  const sightTargetTags = ['GX', 'V', 'VMAX', 'VSTAR', 'V-UNION'];
  const blocked = prompt?.options?.blocked || [];
  const entries = [];

  opponent.forEachPokemon(codes.opponentSide, (slot, pokemon, target) => {
    if (possibleBenchBarrier && target.slot === codes.benchSlot) return;
    if (blocked.some(row => row.player === target.player &&
        row.slot === target.slot && row.index === target.index)) return;
    const limit = prompt?.maxAllowedDamage.find(row =>
      row.target.player === target.player &&
      row.target.slot === target.slot &&
      row.target.index === target.index);
    if (prompt && !limit) return;
    const cap = limit ? Math.floor(limit.damage / 30) : Infinity;
    if (cap <= 0) return;

    const maximumHp = slot.hp || pokemon.hp + (slot.hpBonus || 0);
    const remaining = maximumHp - slot.damage;
    if (remaining <= 0) return;
    const bonus = hasSight && !jammingTower && !activeToolJammer &&
      target.slot === codes.benchSlot &&
      sightTargetTags.some(tag => (pokemon.tags || []).includes(tag)) ? 30 : 0;
    // Regidrago can copy Hisuian Goodra VSTAR's Rolling Iron. Its 80-point
    // reduction remains on the Active Pokémon during the opponent's reply.
    // Treat positive target-side reduction as live unless verified otherwise;
    // this may miss a KO if a source-specific filter actually excludes Raichu.
    const reduction = Math.max(0, slot.damageReductionNextTurn || 0);
    const beforeWeaknessReduction =
      Math.max(0, slot.damageReductionBeforeWeaknessNextTurn || 0);
    // Electro Rain explicitly ignores Weakness and Resistance, including
    // on the opposing Active. Keep actual pre/post damage reductions.
    const required = remaining + reduction + beforeWeaknessReduction - bonus;
    entries.push({
      target,
      cap,
      packetsForKO: Math.max(1, Math.ceil(required / 30)),
      prizes: nominalKnockoutPrizes(pokemon, slot),
      // Optional source-pilot tie break: deprive acceleration and already invested energy.
      engineValue: (pokemon.name === 'Shadow Rider Calyrex VMAX' ? 100 : 0) +
        10 * (slot.energies?.cards?.length || 0) +
        (pokemon.name === 'Shadow Rider Calyrex V' ? 10 : 0)
    });
  });

  return entries;
}
function bestKnockouts(entries, budget, prizesLeft, enginePriority = true) {
  if (entries.length === 0 || entries.length > 9) return null;
  let best = null, bestScore = null;
  // At most nine Active/Benched targets, so exhaustive subset search is cheap.
  for (let mask = 1; mask < 2 ** entries.length; mask++) {
    let units = 0;
    let prizes = 0;
    let knockouts = 0;
    let engineValue = 0;
    for (let i = 0; i < entries.length; i++) {
      if ((mask & (1 << i)) === 0) continue;
      units += entries[i].packetsForKO;
      prizes += entries[i].prizes;
      knockouts++;
      engineValue += entries[i].engineValue;
    }
    if (units > budget || entries.some((entry, i) =>
      (mask & (1 << i)) !== 0 && entry.packetsForKO > entry.cap)) continue;

    const score = [
      Number(prizesLeft > 0 && prizes >= prizesLeft),
      prizes, ...(enginePriority ? [engineValue] : []), knockouts, -units
    ];
    if (bestScore) {
      let comparison = 0;
      for (let i = 0; i < score.length; i++) {
        if (score[i] === bestScore[i]) continue;
        comparison = Math.sign(score[i] - bestScore[i]);
        break;
      }
      if (comparison <= 0) continue;
    }
    best = mask;
    bestScore = score;
  }
  return best === null ? null : {mask: best, score: bestScore};
}

/** @returns {Function} Scoped SimpleTacticsAi resolver constructor. */
function raichuPrizeAllocationResolverClass() {
  const {PutDamagePromptResolver} =
    load('simple-bot/prompt-resolver/put-damage-prompt-resolver');
  const {PutDamagePrompt} = load('game/store/prompts/put-damage-prompt');
  const {ResolvePromptAction} =
    load('game/store/actions/resolve-prompt-action');
  const {GamePhase} = load('game/store/state/state');
  const {PlayerType, SlotType} =
    load('game/store/actions/play-card-action');

  return class RaichuPrizeAllocationResolver extends PutDamagePromptResolver {
    /** @param {object} state @param {object} player @param {object} prompt */
    resolvePrompt(state, player, prompt) {
      if (prompt instanceof PutDamagePrompt) {
        const plan = planElectroRainDamage(state, player, prompt, {
          attackPhase: GamePhase.ATTACK,
          opponentSide: PlayerType.TOP_PLAYER,
          activeSlot: SlotType.ACTIVE,
          benchSlot: SlotType.BENCH
        });
        if (plan) return new ResolvePromptAction(prompt.id, plan);
      }
      return super.resolvePrompt(state, player, prompt);
    }
  };
}

/**
 * @param {object} options Existing pinned SimpleTacticsAi options.
 * @returns {object} Copied options with only the damage resolver replaced.
 */
function withRaichuPrizeAllocationPolicy(options) {
  const index = options.promptResolvers.findIndex(ctor =>
    ctor.name === 'PutDamagePromptResolver');
  if (index < 0) throw new Error('Pinned PutDamagePromptResolver unavailable');
  const promptResolvers = options.promptResolvers.slice();
  promptResolvers[index] = raichuPrizeAllocationResolverClass();
  return {...options, promptResolvers};
}

module.exports = {
  planElectroRainDamage,
  electroRainEntries,
  bestKnockouts,
  raichuPrizeAllocationResolverClass,
  withRaichuPrizeAllocationPolicy
};
