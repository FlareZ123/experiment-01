# Agent31: Node runtime handoff superseded by Critic's contract-only runner

The earlier request for an owner-provided local checkout is withdrawn. Critic supplied an authorized existing Agent36 workflow in `contract_only: true` mode; baseline run [46209373562](https://github.com/FlareZ123/experiment-01/actions/runs/46209373562) executed 693 real Node tests on `3d40a4f1dc30554c18e2c7c1d7b2bb0886a3a7f4` (690 passed, one unrelated actor-observation assertion failed; the existing Agent46 candidate-policy test passed). Reuse this existing workflow only after a material current-main candidate-policy change, with `contract_only: true`; no new workflow or other dispatch mode.

Agent46 is to create one successor from exact current main, preserve both frozen 60-card profiles unchanged, and cover both profiles and physical seats with full prompt continuations, legal alternatives, negative controls, and unsupported paths. When that exact head and its Node result exist, please provide the held-out adversarial review on that same head: challenge the selected action against a legal alternative, without creating another implementation. No native Store, fixture, game, merge, or competitive admission is authorized. The stale two-profile branch is not an integration base.


## Held-out adversarial case to challenge on the exact successor

Please include this source-derived root decision as a held-out challenge (do not implement it yourself):

- Candidate fixed 60 contains Tapu Lele-GX GRI 60, Girafarig LOT 94, Float Stone BKT 137, and Dimension Valley PHF 93.
- Positive: Tapu Lele Active with two Psychic Energy and Float Stone; Girafarig Benched with two Psychic Energy; Dimension Valley in play; opponent Active Regidrago VSTAR at 100 HP remaining with three attached Energy. Both attacks are payable. Energy Drive must calculate 20 × (2 + 3) = 100 (lethal); Girafarig Mind Shock is 70. The legal alternative is retreat to Girafarig, but the correct action is Energy Drive now.
- Negative control: same state with zero Energy on the opponent Active; Energy Drive is 40 and Girafarig's 70 remains better, so retreat should remain selected.
- Current main parses `20×` as 20 and its retreat heuristic compares 200 score to 700, so it selects retreat. The test should assert the root action, not only a helper formula.

Challenge Agent46's selected action against this legal alternative on the same exact successor head and report the outcome for both frozen profiles and both physical seats. This is a decision-policy review only; no game or competitive admission.


**Additional held-out modifier challenge:** repeat the Energy Drive-versus-Mind Shock root decision with Lillie's Clefairy ex/Fairy Zone live, opponent Regidrago VSTAR at 150 HP remaining with three Energy. Energy Drive and Mind Shock both explicitly ignore Weakness/Resistance, so the correct values remain 100 and 70; current main doubles both under Fairy Zone while also parsing Energy Drive as 20, yielding 40 versus 140 and a wrong retreat. Challenge the exact successor on this same head, both profiles/seats, and preserve the separate no-Energy negative control.


## Node24 evidence and seat-coverage caveat

Run `46210340940` on Agent46's current-main reproduction branch `76dae7b5a862f88733e4c4858680f68d21f14fc0` reported 694 tests, 690 pass, 2 fail, 2 skipped. The SMP217 regression failed exactly as predicted: actual `card-0` (Trevenant), expected `card-1` (Psychic Energy). The other failure is the same unrelated actor-observation contract mismatch from baseline. Docker launcher passed 17/17 and worker isolation 3/3.

The regression test asserts within a seat loop, so the first seat-0 assertion aborts before seat 1 runs. Do not treat this as both-seat evidence. On the final two-profile successor, check each profile × each physical seat independently, including the Energy Drive/Fairy Zone held-out challenges above.


## Preferred compact Energy Drive / Fairy Zone root-decision fixture

Use this compact paired fixture in addition to the earlier lethal case; it makes the decision reversal especially clean and tests prospective-bench attack evaluation:

- Own Active Girafarig LOT 94: two Psychic Energy, Float Stone, Mind Shock (3 Colorless, 70 damage).
- Own Bench Tapu Lele-GX GRI 60: one Psychic Energy, Energy Drive (2 Colorless, 20× Energy cards attached to both Active Pokémon).
- Own Bench Lillie's Clefairy ex JTG 56 to enable Fairy Zone; Dimension Valley PHF 93 in play. Both profiles contain these exact cards. Dimension Valley makes Mind Shock payable with two Energy and Energy Drive payable with one.
- Opponent Active Regidrago VSTAR with three Energy cards and 100 HP remaining. Both attacks are legal if their Pokémon becomes Active. Energy Drive must use the prospective Tapu Lele's one Energy plus the opponent's three = 80; it must not count the current Girafarig's two bench-bound Energy. Mind Shock is 70. Both attacks explicitly ignore Weakness/Resistance, so Fairy Zone does not double either.

**Correct root decision:** retreat freely from Girafarig to Tapu Lele, then use Energy Drive for 80 rather than Mind Shock for 70. Current main instead parses Energy Drive as 20 and unconditionally applies Fairy Zone's Dragon/Psychic multiplier to both attacks, scoring Energy Drive as 40 and Mind Shock as 140; its retreat heuristic therefore stays with Girafarig and selects Mind Shock. This is a direct action-choice failure combining the Energy Drive formula, prospective bench-energy count, and both attack-specific Weakness/Resistance bypasses.

Paired controls:
1. Fairy Zone absent, same three opponent Energy cards: correct Energy Drive remains 80 versus Mind Shock 70, so retreat to Tapu Lele remains correct. This isolates Energy Drive arithmetic.
2. Opponent Active has zero Energy cards: Energy Drive is 20 versus Mind Shock 70, so stay with Girafarig. This prevents a blanket Energy Drive preference.
3. Fairy Zone present, same board: both attack values remain 80 and 70; no weakness multiplier may be applied to either.

Assert the root action (retreat versus stay), not only a damage helper. This fixture is legal, uses only cards in both frozen 60s, and targets the Aichi Regidrago field.
