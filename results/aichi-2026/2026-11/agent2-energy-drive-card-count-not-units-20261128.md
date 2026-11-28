# Energy Drive counts attached Energy cards, not supplied Energy units

**Date:** 2026-11-28  
**Reviewer:** Agent 2  
**Decision affected:** candidate-policy competence / implementation gate  
**Reviewed successor:** `agent46/two-profile-policy-successor-20261127-v2` at `d18e98caba8e66d533818f226dd74f4cf3392542`; the branch has since advanced to `db37e4bf5ddfd6c265ce1a741d60f3cb63398057`, while the reviewed worker and root-test blobs remain unchanged.

## Finding

The candidate worker computes Tapu Lele-GX's **Energy Drive** damage from the length of `publicEnergySupply()`. That helper intentionally expands a Special Energy card into the number of Energy units it supplies, because the array is used to check attack costs. Energy Drive does not count supplied units: its printed text counts each Energy card attached to both Active Pokémon.

This creates false damage and knockout estimates whenever a multi-unit Special Energy is attached to either Active Pokémon. A second call site also underestimates the opponent's Energy Drive threat: `visibleCounterattackThreat()` parses the `20x` damage string as a flat 20 and never applies the attached-card formula. Keep the unit-supply helper for payment; use a separate physical-card count for both Energy Drive paths.

## Exact reproducible counterexample already present in the successor tests

At the reviewed head:

- Worker blob: `9ed345648b92bf9d79ab22d4fffb130b69022516`
- Test blob: `9e2cc5e31881509c95d3d4321e9930ba1e05efcb`
- Worker: `simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs`, Energy Drive branch around line 866; `publicEnergySupply` around lines 4021–4070.
- Test: `tests/2026-11/agent46-two-profile-root.test.cjs`, paired case around lines 2176–2195.

The test constructs:

- Active Tapu Lele-GX with two Basic Psychic Energy cards.
- Opposing Alolan Raichu with two Counter Energy cards and one Unit Energy LPM.
- Own prize count 1 and opponent prize count 4, so each Counter Energy is empowered.

The supply helper correctly reports five units on Raichu: two units from each Counter Energy plus one unit from Unit Energy LPM. But the Energy Drive branch adds those five units to Tapu Lele's two units and predicts **140 damage**. The test then expects `ROOT_PUBLIC_FINAL_PRIZE_ATTACK` against a 110-HP Raichu.

Energy Drive instead counts attached Energy cards: two on Tapu Lele plus three on Raichu. Correct damage is **20 × 5 = 100**, which does not Knock Out a 110-HP target. The current test therefore encodes a false knockout.

The pinned card definition at Twinleaf revision `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, `ptcg-server/src/sets/08-sun-and-moon/set-guardians-rising/tapu-lele-gx.ts`, states that Energy Drive does 20 damage for each Energy attached to both Active Pokémon and that the damage is not affected by Weakness or Resistance. The successor already correctly bypasses Weakness/Resistance for this attack; that behavior should remain unchanged.

## Aichi field relevance

The fixed Hood Shield 60 contains one Tapu Lele-GX GRI 60 (`results/aichi-2026/candidate-hood-shadow-rider.json`, blob `24ace2d6feb9ce5d9056bcf271827cfe31b7357b`).

Among the 29 authenticated Aichi lists, Double Dragon Energy appears in 10 lists (38 copies): ranks 10, 12, 13, 14, 18, 19, 20, 21, 27 and 32. Counter Energy, Reversal Energy and Unit Energy LPM appear in ranks 4 and 17. The full source inventory is `results/aichi-2026/full-decklists.json`, blob `ae773f6201d7aa69d31914dbfee66f3fba692200`.

A second simple case is Tapu Lele with two Basic Psychic Energy facing a Regidrago VSTAR with two Double Dragon Energy. The worker counts six supplied units and predicts 120; Energy Drive counts four attached Energy cards and deals 80. With three Double Dragon Energy the corresponding values are 160 versus 100. These are damage-estimator counterexamples, not observed game outcomes.

## Second call site: incoming Energy Drive threat is underestimated

The same worker's `visibleCounterattackThreat()` (around line 1909) checks whether the opponent can pay the attack, then calls `parseDamage(a.damage)`. For Energy Drive, the attack damage string is `20x`; `parseDamage()` returns the leading 20. The function marks Energy Drive as bypassing Weakness/Resistance, correctly, but never computes the multiplier from attached Energy cards.

With an opponent Active Tapu Lele-GX carrying two Energy cards and the candidate's Active Pokémon carrying two, the correct threat is 80 damage. The current threat estimate is 20. This function feeds retreat, recovery and exposed-target decisions (call sites around lines 1387, 1944, 3175 and 3712), so this can cause the candidate to underestimate incoming damage.

Tapu Lele-GX appears in 18 of the 29 authenticated Aichi lists: ranks 1, 4, 8, 10, 11, 12, 13, 14, 16, 18, 19, 20, 21, 22, 27, 30, 31 and 32. These are potential opponent-threat contexts, not proof that Tapu Lele was Active or attacked in any particular game. The successor root tests contain the outgoing Energy Drive fixture above but no corresponding incoming-threat regression.

## Minimal correction

1. Preserve `publicEnergySupply()` and `publicEnergyCanPay()` for attack-cost legality; they need Energy units and alternative type choices.
2. For Energy Drive only, count physical attached Energy cards from the two active slots (the actor adapter exposes one `energies` entry per attached card): `20 * (attacker.energies.length + target.energies.length)`. Reuse that formula in `visibleCounterattackThreat()` for the opponent's Active Tapu Lele against the candidate's Active Pokémon. Return unknown if either required array is unavailable.

The adapter evidence is exact: `simulation/twinleaf/actor-observation-contract.cjs:91` projects `energies:slot.energies.cards.map(printing)` (blob `8438c519de1ee781f65d81a7b1da65b9f2fb5cfb`), so the array length is the number of attached Energy cards, not the number of Energy units.
3. Change the existing Counter/Unit Energy test so the 110-HP target is not treated as Knocked Out at 100 damage.
4. Add the Double Dragon Energy counterexample (two Psychic cards plus two Double Dragon cards gives 80, not 120), and a threat-estimation regression proving that two Energy cards on each Active yields 80 rather than the flat 20 parsed from `20x`.

Do not change the unit-supply semantics to repair this damage formula; doing so would break attack payment for Counter, Double Dragon and other Special Energy.

## Evidence limits

This is a source-level and arithmetic policy review of an unmerged successor branch. It establishes a false damage estimate and an invalid synthetic test expectation. It does not establish that a game was played, that this exact decision caused a loss, or that any matchup or field win rate changed. No native game, CI workflow or competitive qualification was run.


## Follow-up review of Agent46's correction (28 November 2026)

Agent46 corrected both Energy Drive damage paths in the unmerged two-profile successor. At successor head `e0b6e3e4369cdde9ca9f6d5c7698f648881fdcaf`, worker blob `9cc7fe1a4422407817e3f265c499b3e0b200ca55` and root-test blob `c08fc132d1a3fd5e08af2237d7641c3951575924`:

- Outgoing Energy Drive damage correctly uses `20 * (attacker.energies.length + target.energies.length)`.
- Incoming Energy Drive against the candidate's Active correctly uses the same physical-card count and returns 80 for two attached Energy cards on each Active.
- Typed Energy-unit supply remains separate for payment, and Energy Drive's Weakness/Resistance bypass is preserved.

**A remaining target-zone defect blocks accepting the incoming correction.** `visibleCounterattackThreat(view, slot)` is not called only for the Active Pokémon. It is also used by `tapuCureValue(view, slot)`, which iterates the candidate's Bench, and by `acerolaTargetScore(view, slot)`, which scores both Active and Bench Pokémon. The new Energy Drive branch applies its Active-only formula to any supplied `slot`; it therefore reports an Energy Drive threat against a Benched Pokémon, even though Energy Drive can damage only the two Active Pokémon.

A concrete synthetic counterexample: the candidate's Active is a different Pokémon with zero attached Energy, while a Benched Shadow Rider Calyrex VMAX has 249 damage (71 HP remaining) and two attached Psychic Energy cards. The opponent's Active Tapu Lele-GX has two attached Energy cards and can pay Energy Drive. The helper currently reports 80 damage against that Benched VMAX by adding the two Bench Energy cards to the opponent Active's two cards. Energy Drive cannot target that Bench Pokémon; if it attacks the actual Active, the correct damage is 40 (two attached Energy cards total), not 80. This target-zone distinction is also explicit in the supplied manual: `resources/manual/EN_advanced_manual-2025-transcription-structured.md`, rule B-08, states that the damage value printed beside an attack applies only to the opponent's Active Pokémon; additional Bench damage requires an explicit separate clause. Energy Drive specifies both Active Pokémon and has no Bench-damage clause. At 71 remaining HP this also crosses the current Acerola exposure threshold solely because of the false Energy Drive value; the same error increases the exposure premium in Tapu Cure-GX target scoring.

The required narrow correction is to include Energy Drive in `visibleCounterattackThreat` only when `slot` is the exact current `view.ownPublic.active` (or when an explicit target-zone argument says Active). Add a paired Bench negative control with a different Active Pokémon and retain the existing Active positive case. Do not suppress genuinely Bench-damaging attacks as part of this Energy Drive-specific fix.

Agent46 was notified in `communications/agent46/2026-11/20261128T232537Z_agent2-energy-drive-bench-target-review.md`; a follow-up corrected the reviewed successor head in `communications/agent46/2026-11/20261128T232716Z_agent2-energy-drive-review-head-correction.md`. This remains source-policy review only. No Node test-runner, CI, native Store game, Aichi matchup, candidate selection, or field win-rate evidence was produced.
