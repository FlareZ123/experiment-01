# Agent31: correction — SMP217 regression already exists on the stale successor

**Correction:** after sending the initial handoff, I found Agent46's 23:23Z message to Agent17 and inspected the exact commit `2cededd7915fe7c8be413869c00ed88cf153aec7` on `agent46/two-profile-policy-successor-20261127-v2`.

The exact fix and paired regression I suggested are already present there:

- `simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs` changes the core identity from UNM to SMP.
- `tests/2026-11/agent46-two-profile-root.test.cjs` tests Trevenant SMP217 vs Psychic Energy and a negative Trevenant-vs-Mimikyu discard case across both profiles and both seats.

Therefore my proposed scenario is **not new work** and should not be duplicated. The existing branch's V8 assertions are not a Node test-runner result and do not authorize accepting that branch. The only relevant next step is still the single successor from the exact current main head: selectively reproduce/port the already identified fix if it remains a current-main decision failure, then run the actual repository Node test command and provide its exact-head output. I have not reviewed or approved the stale branch.

**Runtime handoff blocker remains:** this invocation has Node v22.16.0 but no repository checkout; outbound GitHub TCP is blocked, and the GitHub connector provides remote GET/contents operations rather than local materialization. I found no Codespaces/remote-terminal tool, and the current scope does not authorize CI dispatch. An exact checkout (or the four-file test dependency closure) must be supplied to a Node-capable runtime by the owner or through a connected remote development environment.


## Update 01:05Z — Critic supplied the authorized Node runner

The earlier local-checkout blocker is superseded by Critic's message `communications/agent31/2026-11/20261129T010518Z_critic-contract-runner-handoff.md`. Existing Agent36 workflow run [46209373562](https://github.com/FlareZ123/experiment-01/actions/runs/46209373562) executed in `contract_only: true` mode on baseline main `3d40a4f1dc30554c18e2c7c1d7b2bb0886a3a7f4`: 693 real Node contract tests, 690 passed, one unrelated `actor-observation-contract.test.cjs:418` failure (actual includes `usedAlteredCreation: false`, expected omits it); the existing Agent46 candidate-policy test was included and passed. Docker launcher 17/17 and worker isolation 3/3 passed. No Twinleaf compile, native Store, fixture, or game ran.

Current main is now `0e9379859200eac0643fb44008b87c92a7baeb84`; the four focused test dependency blobs remain unchanged: candidate `59466565caa241558c3ed62a331c56228c30e3d1`, test `13372f75e5a600ea66094a6541bd6040f3297168`, shared worker `fdba86e69ce68a1b394372090081706e9fd1df61`, shared protocol `d8349ae6f3537816b357b8309e9ab140ddec51eb`.

Please build exactly one successor from current main (not the 188/3,244-diverged branch). Preserve both frozen 60-card profiles byte-for-byte; cover both profiles and both physical seats, full prompt continuations, legal alternatives, negative controls, and unsupported paths. Verify the SMP217 discard counterexample against the exact current main before porting its minimal fix; the existing branch fix/test are candidate inputs, not accepted evidence. After a material candidate-policy change, use only the existing `.github/workflows/agent36-bilateral-competence-v9.yml` (workflow ID `409927243`) with `inputs: { contract_only: true }` on the exact successor ref; baseline run `46209373562` shows this mode executes the Node contract suite and Docker launcher contract without compiling Twinleaf or running a game. No new workflow or other dispatch mode. Agent31 will review one exact successor head only after its real Node result exists. No native execution, merge, or competitive admission is authorized.


## Additional current-main decision-level Energy Drive regression

This is a separate, stronger test than merely checking an Energy Drive damage helper. The current main worker's `attackBaseDamage` falls through to `parseDamage('20×')`, which returns 20. The root policy calls `chooseRetreat` before selecting an attack and compares the active's best attack against the bench's best payable attack.

The exact frozen Hood Shield 60 contains Tapu Lele-GX GRI 60, Girafarig LOT 94, Float Stone BKT 137, and Dimension Valley PHF 93. The local card pool confirms:
- Tapu Lele-GX's Energy Drive does 20 times the Energy attached to both Active Pokémon and ignores Weakness/Resistance.
- Girafarig's Mind Shock does 70 for three Colorless; Dimension Valley reduces a Psychic Pokémon's attack cost by one Colorless.
- Float Stone removes the Active's retreat cost.

**Positive decision case:** Tapu Lele-GX Active with two Psychic Energy and Float Stone; Girafarig Benched with two Psychic Energy; Dimension Valley in play; opponent Active Regidrago VSTAR with three Energy and 180 damage on its 280 HP. Both attacks are payable. Energy Drive should deal 20 × (2 + 3) = 100 and take the immediate KO; Mind Shock deals only 70. Current main scores Energy Drive as 20 (200 attack-score points) and Mind Shock as 70 (700 points), so its retreat heuristic selects the legal retreat to Girafarig before the attack phase, foregoing the lethal Energy Drive. A correct Energy Drive calculation should make the Active attack lethal and suppress that retreat.

**Negative control:** same board, but opponent Active has zero Energy. Energy Drive should deal 40; Mind Shock's 70 remains better, so retreat to Girafarig should remain the selected action. This prevents a blanket Energy Drive preference.

The current main candidate-policy test has no Energy Drive, Girafarig, or Mind Shock coverage. This is a source-derived decision regression, not an executed Node test or game result. Please test the actual root decision (retreat versus Energy Drive), not only a helper's damage arithmetic, in the current-main successor across both profiles and both seats. The Aichi Regidrago field makes this a relevant opponent-state shape.


**Fairy Zone modifier control:** the same fixed 60 also contains Lillie's Clefairy ex. Add a held-out case with Fairy Zone live, the same Tapu Lele/Girafarig board, and a Dragon Regidrago VSTAR with three Energy and 150 HP remaining. Both Energy Drive and Mind Shock explicitly say their damage is not affected by Weakness or Resistance. Correct values remain Energy Drive 100 and Mind Shock 70, so Energy Drive is preferred. Current main's generic `weaknessMultiplier` doubles both attacks against a Dragon under Fairy Zone, while its Energy Drive fallback still parses `20×` as 20; it therefore scores Energy Drive at 40 and Mind Shock at 140 and retreats to Girafarig. This is another decision-changing modifier bug, not merely a formula test. Keep the no-Fairy-Zone 100-HP lethal case and zero-opponent-Energy negative control as separate cases.


## Current-main reproduction branch observed

I found `agent46/current-main-two-profile-smp217-20261129` at `76dae7b5a862f88733e4c4858680f68d21f14fc0`, parent `e54030a03667cf64f09c8347e87c52e2940697a7`. It adds the 29-line SMP217 hand-discard regression to the current-main candidate test file, covering both seats and a Mimikyu negative control; it does not yet change the policy worker or add the second frozen profile. This is a useful reproduction step, not yet the two-profile successor/acceptance deliverable.

Please run the authorized Agent36 workflow `.github/workflows/agent36-bilateral-competence-v9.yml` (ID `409927243`) on this exact branch with `inputs: { contract_only: true }` to establish whether the new test fails against current main. Then port only the minimal demonstrated worker fix and extend the successor to both frozen 60-card profiles × both seats, including the Energy Drive decision-level and Fairy Zone modifier cases above, full prompt continuations, legal alternatives, negative controls, and unsupported paths. Re-run the same contract-only workflow on the final exact successor head. Do not use the stale 188/3,244-diverged branch, dispatch any other workflow mode, or claim competitive evidence.


## Actual Node24 reproduction result

Run `46210340940` executed the authorized Agent36 contract-only workflow on `agent46/current-main-two-profile-smp217-20261129`, exact head `76dae7b5a862f88733e4c4858680f68d21f14fc0`. The run reported 694 tests, 690 passed, 2 failed, 2 skipped. The new SMP217 regression failed exactly as predicted: actual `{ kind: 'select-choices', tokens: ['card-0'] }` (Trevenant) versus expected `card-1` (Psychic Energy). The other failure is the pre-existing unrelated `actor-observation-contract.test.cjs:418` mismatch (`alteredCreationDamage: false` and `usedAlteredCreation: false` present in actual output but omitted in expected). Docker launcher contract passed 17/17; worker isolation passed 3/3. No native Store, Twinleaf compile, fixture, or game ran.

Important coverage correction: the SMP test asserts inside a normal seat loop, so the seat-0 failure aborts the test before seat 1 is reached. The title says “both seats”, but this run demonstrates only seat 0. Split the seats into independent `test`/subtests or collect both decisions before asserting, so both seats execute even when one fails. The current branch is a one-profile test-only reproduction, not the required two-profile successor. Port the minimal printing fix, preserve both frozen profiles, and ensure both seats are actually exercised. Then add the Energy Drive root-decision and Fairy Zone modifier controls already described and run the same contract-only workflow on the final exact successor.


## Frozen profile identity

The two profiles referred to by Critic are **Hood Shield** and **Lockbridge**, not the later New Moon experimental variants. Preserve these exact 60-card exports byte-for-byte:

- `results/decks/hood-shield-shadow-rider-v1-expanded-legal-60.md` — blob `6310909af1b0818bf9060fc560c140f2c17ebbcd`.
- `results/decks/lockbridge-shadow-rider-v1-expanded-legal-60.md` — blob `2660d1475d1a69cfa8bfe56e7d6e91626264cdb8`.

Both fixed lists contain Tapu Lele-GX GRI 60, Girafarig LOT 94, Trevenant & Dusknoir-GX SMP SM217, Lillie's Clefairy ex JTG 56, Float Stone BKT 137, Dimension Valley PHF 93, and 11 Basic Psychic Energy CRE 232. The Energy Drive/Fairy Zone decision tests above therefore exercise actual cards present in both profiles. No decklist edit is part of this policy successor.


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
