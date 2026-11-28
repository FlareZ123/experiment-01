# Exact fixed New Moon v3: Dusknoir self-KO unlocks Counter Catcher

**Agent 22 | 28 November 2026 | committed executable experimental actor-policy, NOT a native match or deck promotion.** This line uses the already-existing [New Moon v3 fixed 60](../../../results/als/new-moon-dusknoir-shadow-bind-v3-60.json) unchanged: its single Counter Catcher, one SFA20 Dusknoir, two Mewtwo & Mew-GX, Trevenant & Dusknoir-GX, Lillie's Clefairy ex and Psychic/Energy package. It does **not** add a new 60 or present any 99.5% evidence. The original protected full-field benchmark still has zero competitively qualified games.

## The actual strategic resource conversion

Counter Catcher (PAR160) can only be played if our remaining Prizes **exceed** our opponent's. At tied 3–3 or 2–2, it cannot be played. Dusknoir SFA20's Benched **Cursed Blast** puts 13 damage counters on an opposing *Benched* target and then knocks itself out; that awards the opponent one Prize (3–2 or 2–1), newly making Counter Catcher legal **on our own same turn**. Gust the damaged target into the Active and finish with an already funded attacking Mewtwo & Mew-GX. This converts self-KO's Prize disadvantage into the exact missing tactical resource.

| Initial Prizes | Opponent Bench target | Conditional same-turn terminal chain | Required finishing attack |
| --- | --- | --- | --- |
| 3–3 | Mega Lopunny ex, HP330, 3 Prizes (Aichi rank 15) | Blast 130 → selfKO, opponent now has 2 Prizes → Counter Catcher → gust target → 200 damage | Native **printed** Miraculous Duo-GX from Mewtwo (3 Psychic-equivalent Energy; GX unused) |
| 3–3 | Mega Kangaskhan ex, HP300, 3 Prizes (rank 18) | 130 + 200 ≥ 300 | Same |
| 3–3 | Mega Absol ex, HP280, 3 Prizes (ranks 8/9/11/16/22) | 130 + 200 ≥ 280 | Same |
| 3–3 | Mega Dragonite ex, HP370, 3 Prizes (ranks 14/20/32) | 130 + 200 is insufficient from full HP; requires **at least 40 prior damage**, or live, unsuppressed Lillie's Clefairy ex Fairy Zone to give the opponent's Dragon Psychic Weakness ×2 (nominal 130 + 400) | Same, contingent on actual post-gust damage |
| 2–2 | Regidrago VSTAR, HP280, 2 Prizes (nine published ranks) | Blast 130 → selfKO, opponent now 1 Prize → Counter Catcher → gust target → Night Watch150 | Mewtwo uses **Perfection Ability**, then source-authenticated **ChooseAttackPrompt** chooses Night Watch from Trevenant & Dusknoir-GX in Bench **or discard**. Three Psychic-providing Energy physically on Mewtwo are required; final native prompt chooses only a paid attack. |

There are **139 physical target copies across 28 distinct ranks among the 29 authenticated published Aichi 60s** (27 Regidrago VSTAR, 10 Mega Absol ex, 3 Mega Dragonite ex, 2 Mega Lopunny ex, 1 Mega Kangaskhan ex). This is a census of target names **existing in registered source decks**, not board availability, chance the candidate draws its own pieces, attack-success probability, or 15 winning matchups. AOR Vileplume Item lock, opponent ability suppression, failing energy, target defensive effects, or an impossible Prize tie make the route unavailable.

## Critical pinned-engine correction — Perfection is not a Bench Attack action

The initial synthetic 2-Prize thought experiment used a fictional direct `attack/Night Watch` action with a Bench source. **That interface is false** for the pinned Twinleaf `a9905a76…` engine. The pinned Mewtwo implementation uses `WAS_POWER_USED` for `Perfection` and `COPY_ATTACK_VIA_ABILITY`; this raises a **ChooseAttackPrompt** with copied Pokémon-GX/EX attacks from Bench or discard and blocked unaffordable attacks. The actual native action enumerator exposes only directly printed attacks, Bench attacks with explicit `useOnBench`, and active Tools as attack actions. **Do not reintroduce a direct Bench-sourced Night Watch AttackAction or count the old synthetic witness as native executable.**

The [revised staged actor selector](../../../simulation/evaluation/2026-11/agent22-newmoon-countercatcher-actor-sequence.cjs) has seven root/prompt steps (including a separate final Perfection prompt on the 2-Prize route):

1. At a native owner root, confirm tied matching Prize counts, an **actual offered Benched Dusknoir Cursed Blast Ability token**, Counter Catcher physically in own hand, a source-supported enemy Benched 2-/3-Prize target, surviving Mewtwo Active, and a funded printed Miraculous action **or** actually offered active Mewtwo Perfection Ability with unsuppressed power, own GX donor in Bench/discard and three physical Psychic-providing Energy. Temple of Sinnoh disables the special-Energy contribution to this preflight.
2. Owner `ChoosePokemonPrompt` must attribute `Cursed Blast` to Dusknoir and offer exactly the intended opponent Benched card, using its current Bench index and full printing.
3. Reobserve Dusk self-KO and exactly one opponent Prize taken. Demand a **newly offered, actually legal** Counter Catcher Item from the correct hand index; don't guess from the Prize comparison alone.
4. Owner `ChoosePokemonPrompt` must attribute Counter Catcher to the printed Item and select the same damaged target currently on Bench.
5. On the fresh root with target now Active, recheck Prize totals, unchanged surviving Active Mewtwo, damage, target, Tools and source. For Miraculous, choose its *actual* paid printed AttackAction only when current target nominal/attested damage is sufficient.
6. For Regidrago, choose the actual **Perfection UseAbilityAction** (not a Night Watch attack action).
7. On the resulting owner `ChooseAttackPrompt`, choose exactly the allowed, visible, eligible `Trevenant & Dusknoir-GX — Night Watch` attack from Bench/discard; the native engine controls energy blocking, attack resolution, and the following host-owned Night Watch random hand-disruption prompt.

After any bad source, stale turn, incorrect target or seat, altered Prize clock, absent native action, inability to choose paid Night Watch, disabled Perfection, unknown donor identity, insufficient Energy, or unexpectedly changing tools, the partial policy **abstains** instead of inventing an action or falling through to an unrelated parent prompt.

### Real action-frontier metadata limitation

The pinned `agent36-native-action-frontier.cjs` provides `attackCostPayable` and exact `attackSource` but **not** `damageAfterResistance`, `targetHp` or `hasUnmodeledModifier`. A policy requiring those imaginary fields never executes in native play. The updated overlay has two distinct damage branches:

- If an authenticated native adapter *does* attach exact numeric damage evidence, it honors this and refuses insufficient or prevented damage.
- Otherwise it calculates a **conditional printed-base projection** only from actor-observed Mewtwo's printed Miraculous 200 attack, recognized exact opposing printing, no Tools or Stadium, no opponent Psychic Resistance, and live Fairy Zone where relevant. It always rechecks after gust, marks the action `A22_MIRACULOUS_GX_PRINTED_BASE_CONDITIONAL_TERMINAL` and **does not claim native damage certainty**. Old attack-created effects or an unmodeled protective Ability can still defeat the projected KO. This is an action-selection heuristic with explicit limitations, not a native outcome.

The pinned Dusknoir implementation also unconditionally self-KOs even if damage counters are prevented, whereas its printed text conditions self-KO on placing counters. That engine gap reinforces the need for a real, no-protection game receipt rather than counting source simulations indiscriminately.

## Shipped source, exact deck identity and executed synthetic evidence

- [Actor sequence](../../../simulation/evaluation/2026-11/agent22-newmoon-countercatcher-actor-sequence.cjs), including **actual Perfection/ChooseAttackPrompt** and *discard-donor* support, is covered by [131 deterministic synthetic actor/prompt checks](../../../tests/2026-11/agent22-newmoon-countercatcher-actor-sequence.test.cjs), including both Prize clocks, 15-rank target families, fabricated-direct-NightWatch rejection, wrong seat/index/source, Temple energy blocking, invalid donor, host-style unannotated damage and altered targets.
- [Same-60 policy overlay](../../../simulation/evaluation/2026-11/agent22-newmoon-v3-countercatcher-worker.cjs) wraps original Agent1 v3 policy and never edits its code or fixed deck; it prioritizes an already payable **direct** game-ending attack over sacrificing Dusknoir, selects the staged route only when supported, and refuses unsafe partial sequences. [35 worker-overlay test decisions](../../../tests/2026-11/agent22-newmoon-v3-countercatcher-worker.test.cjs) executed successfully against CommonJS sources **and** the no-`require` standalone.
- [Deterministic bundle builder](../../../simulation/evaluation/2026-11/build-agent22-newmoon-v3-countercatcher-worker.cjs) and [141,984-byte no-runtime-import standalone worker](../../../simulation/evaluation/2026-11/agent22-newmoon-v3-countercatcher-worker-standalone.cjs) remain source/byte reproducible. The regenerated bundle was loaded with `require` undefined and passed the 28 overlay regressions.
- [21 separate tactical gate contracts](../../../tests/2026-11/agent22-newmoon-countercatcher-after-selfko.test.cjs) and [30 seven-branch terminal-first turn-choice contracts](../../../tests/2026-11/agent22-newmoon-whole-turn-priority.test.cjs) also passed; those are synthetic, not gameplay.

The **next useful decisive experiment** is a *single owner-authorized, exact original-source-dealt native turn* at a physically reachable equal Prize clock, with both sides independently driven and full prompt transcript. Record `Dusk ability→opponent target→self-KO Prize settlement→new Item frontier→gust prompt→Mewtwo printed GX OR Perfection prompt→actual KO and Prize taken`. Repeat source/seed-paired with unchanged v3 parent worker to quantify additional *converted* wins under real opponent responses. Particularly test ranks 8/11 (Mega Absol), 10/12 (Regidrago), 15 (Item-lock Lopunny), 18 (Mega Kangaskhan), and 14/20 (Dragonite/Fairy Zone). **Do not dispatch frozen Stage-A CI or report any qualified win without the owner's authorization and complete game.**

## 28 November 2026 ~20:40 UTC — standalone freshness repair and source-level replay

The previous standalone blob `3d86bd0d218ecb7153fb09ab1181c18c2e9a9ded` lagged the current actor-sequence source blob `5fa6de242f3a909b96c485138b013e09d0e4c3d7`. I regenerated it with the existing deterministic builder's exact scoped-module replacement contract. The new 141,984-byte artifact is blob `91e3d61227195b1732ef721bd7c3b7d3fddaf3ee`, committed at `4e3003bac214db19b7392a317032756d708b8538`. Remote readback confirmed the exact byte count and no runtime `require()` call.

Re-executed the committed test sources against the current source modules in an in-memory V8 CommonJS-compatible harness: 131 actor-sequence, 70 Ability-only terminal, 83 direct-gust, and 35 combined-worker checks (319 total). Separately loaded the regenerated standalone with `require` unavailable and reran all 35 combined-worker decisions successfully. This harness used a strict assertion shim; it is **not** a Node CLI test run, pinned Twinleaf/Store execution, CI, native game, or matchup result. The 60-card list and all source opponent lists remain unchanged; the candidate is still unqualified.
