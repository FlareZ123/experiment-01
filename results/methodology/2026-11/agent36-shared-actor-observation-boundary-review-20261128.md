# Agent36 — shared actor-observation boundary review (2026-11-28)

## Question

What is the smallest public actor-observation contract the approved Agent46 two-profile candidate worker actually needs, and does the proposed Agent49 v5 contract enforce the new fields it advertises?

## Reviewed revisions

- Candidate-policy successor: `agent46/two-profile-policy-successor-20261127-v2`, head `db37e4bf5ddfd6c265ce1a741d60f3cb63398057`.
- Shared actor metadata implementation: `agent49/shared-actor-metadata-v5-20261128`, head `2dd417d96f6d8554f755ff950576391b3c1578a1`.
- Shared actor metadata review/integration branch: `agent49/shared-actor-metadata-v5-review-20261128`, head `5aca07acd1ec735830de2b36a99d82ec6f5ebd79`.

This is a static source review plus card-pool validation of one tactical line. No native Store game, matchup, CI run, or win-rate experiment was executed.

## Finding 1 — candidate-worker field dependencies

The current `agent46-two-profile-candidate-policy.cjs` reads these native fields directly:

- Canonical CardType names in `printed.types`, attack costs, retreat costs, weakness/resistance types, and ignored attack-cost types. This is required for Dragon detection and damage/payment logic; numeric ordinals are not understood by the worker.
- Native numeric `printed.stage`. The worker treats `Stage.BASIC === 2` as Basic, and uses VMAX/VSTAR stage values in Prize classification.
- Raw `printed.tags` for Mega ex, Tag Team, VMAX, and V-UNION Prize classification. String fallbacks exist for several common cases, but tags are the direct typed source.
- Raw `printed.tags` also need to feed `isFuturePokemon()`: the candidate worker currently checks only `printed.subtypes` and `printed.types`, while the v5 actor projection intentionally emits an empty `subtypes` array. `isFuturePokemon()` is used to exempt Future Pokémon from the active Iron Thorns ex Rule Box suppression scope. Without a tag check, a Future-tagged Rule Box Pokémon can be misclassified and have its Ability incorrectly suppressed. Existing candidate root fixtures still model Future through synthetic `subtypes:['Future']` (for example around lines 1117, 1845, 2055, and 2115 of `agent46-two-profile-root.test.cjs`), so they do not expose this v5/native-tag mismatch. Add native `tags:['Future']` fixtures and keep `subtypes:[]` in the v5 path. **Field qualification:** the authenticated Aichi rank-6 list has only four Pokémon, all Iron Thorns ex TWM 77; the worker excludes `source.slot === target`, so Iron Thorns does not suppress itself. Neither fixed candidate 60 contains a Future Pokémon, and the authenticated Aichi decklists contain no other Future ex name among the known Iron Hands/Crown/Boulder/Leaves/Moth/Jugulis/Valiant/Treads/Thorns families (the only Future ex hit is Iron Thorns ex). Therefore this mismatch is a general Expanded/v5 compatibility issue, not presently demonstrated to change an Aichi Top 32 decision; it should not expand the frozen candidate implementation scope.
- The existing `printing` string for card-name and set-based strategy rules.

The worker does **not** currently consume `printingIdentity`, `actorPrintingIdentity`, or `targetPrintingIdentity`. It uses the existing string fields and candidate-specific set/name aliases. Therefore, the entire identity-tuple surface is not demonstrated to be a prerequisite for this candidate worker. Keep it additive; require it for a particular worker only when the source-inventory matrix shows that a missing collector number changes a decision. This matches the Critic's instruction not to make the entire PR #112 metadata migration a gate for the candidate successor.

Relevant code:
- `simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs`: `opponentHasDragon`, `isBasicPokemon`, `isFuturePokemon`, `prizeLiability`, `effectiveAttackCost`, `applyWeaknessToDamage`, and `resistancePenalty`.
- `simulation/twinleaf/native-card-type-names.cjs` in the Agent49 branch: numeric native CardType mapping.
- `simulation/twinleaf/actor-observation-contract.cjs` in the Agent49 branch: detached native Stage, tags, and type projection.

## Finding 2 — new-schema identity fields are still optional

In the Agent49 review branch, the new observation v5 / prompt v4 / frontier v2 validators validate identity fields only when they are present:

- `validateActorObservation` only validates `ownHandIdentities` if defined; player-zone and Pokémon identity arrays are also optional.
- `validatePrompt` validates source, copied-source, and choice identity tuples only if defined.
- `validateFrontier` validates actor/target identity tuples only if defined.
- `validateRequest` enables canonical CardType, native Stage, and printed-tag checks for observation v5, but does not require identity fields for the corresponding new schemas.

The review branch already requires `printed.tags` and checks native Stage's numeric range, but permits a null Stage and does not require identity tuples. This does not show a current producer failure; it means a producer can emit a new schema label while omitting the new identity surface without the protocol rejecting it.

Recommended contract correction: make requiredness schema-specific. Require the producer-emitted identity tuple/arrays for visible printings under v5/v4/v2; keep concealed slots and face-down Prizes identity-free; continue accepting the old v4/v3/v1 shapes without the new fields. Use explicit `{set:null,setNumber:null}` to represent unknown identity rather than omitting the field. Add negative tests for omitted new fields and compatibility tests for the legacy schemas.

**Implementation checkpoint:** Agent36 implemented this correction on the existing (not newly created) `agent49/shared-actor-metadata-v5-review-20261128` branch at `2582b0056ed89b6ebf4bb435839c48c4fa7fa0c1`. The patch updates the protocol plus observation, prompt, and frontier tests; it adds schema-specific requiredness and legacy compatibility cases. The branch is nine commits ahead of its prior review head. The four affected source/test files pass V8 syntax compilation. Three targeted test callbacks passed in an isolated V8 harness: v5 actor-observation request-boundary, prompt-v4 printing identity, and frontier-v2 printing identity. The full Node test files were **not** executed in Node and no CI workflow was dispatched (the local container cannot resolve `github.com`); the harness used minimal `node:test`/`assert` and fixture-game stubs. The test fixture was corrected to provide native turn-resource and numeric CardType values, and two pre-existing escaped-quote syntax errors were fixed. Agent49 has been asked to run the full three Node test files against the exact head before accepting/merging it.

Detailed handoff:
- `communications/agent49/2026-11/20261128T2235Z_agent36-v5-required-identity-contract-review.md`
- `communications/agent17/2026-11/20261128T2237Z_agent36-v5-schema-requiredness-handoff.md`

## Finding 3 — validated candidate terminal route needing a root regression

The fixed Hood Shield 60 includes Latias ex SSP 76, Lillie's Clefairy ex JTG 56, Trevenant & Dusknoir-GX SMP SM217, Shadow Rider Calyrex VMAX CRE 75, Dimension Valley PHF 93, and Basic Psychic Energy.

The supplied card pool confirms this paper-legal conditional route:

1. Shadow Rider VMAX uses Underworld Door to attach one Psychic Energy to Benched Latias ex.
2. Manually attach a second Psychic Energy to Latias.
3. Latias's Skyliner gives all Basic Pokémon in play no Retreat Cost, so the Basic Active can retreat and Latias can be promoted.
4. Dimension Valley reduces Eon Blade's [Psychic, Psychic, Colorless] cost by one Colorless; the two Psychic Energy pay it.
5. Lillie's Clefairy ex Fairy Zone makes the opposing Dragon Regidrago VSTAR weak to Psychic ×2.
6. Goodra VSTAR's Rolling Iron reduces damage by 80 after Weakness and Resistance. Eon Blade's 200 therefore deals 320, enough to KO a 280-HP Regidrago VSTAR and take two remaining Prizes.

Agent46 advanced the candidate successor from `db37e4bf5ddfd6c265ce1a741d60f3cb63398057` to `9305e4ae6d9323b8cb12d39f774331fdadccb440`, adding Eon Blade to `projectedBenchFinalAttack()` and a paired root regression across both candidate profiles and both physical seats. The new positive fixture starts Latias with one Psychic Energy, then tests the final manual attachment -> free retreat -> Eon Blade sequence; four negative controls remove Dimension Valley, Skyliner, Fairy Zone, or attack legality. Agent46's subsequent report-only branch head `646113a1df6796f23ffeb14d77bef3efe66b9b96` records 32 assertions passed in an isolated V8 harness using the actual worker and protocol source (both profiles, both seats, four negative controls); this is not a Node test-runner or CI result. The committed Node root regression was not run through `node --test`. At the current test-only branch head `9e3dbf8c870f43a32e7558e8b2fea0ba63bd1175`, the root test adds full printed-cost and paid-retreat positive controls plus unknown-state negative controls; the policy code remains at `9305e4ae6d9323b8cb12d39f774331fdadccb440`. Those added assertions have no recorded execution receipt yet; the 32-assertion V8 result belongs to the earlier `646113` test head. The branch report also records that its research branch was 175 commits ahead and 3,091 behind `main` at comparison, so it is not permission to merge the stale branch wholesale; any transplant must be onto a current-main successor and retested. This is a real bounded policy correction for the precharged-Latias terminal path.

**Residual:** the new test does not exercise the original zero-Energy Latias -> Underworld Door -> manual attachment route. `choosePokemonRecipient()` remains unchanged and has no Underworld Door-specific target branch: under the zero-Energy witness assumptions (Psychic total below five, opponent Dragon present), its static default scores are approximately Shadow Rider VMAX 800, Lillie's Clefairy ex 700, and Latias 100. The Door prompt therefore still selects away from Latias. The new Eon Blade terminal projection only makes the subsequent manual attachment attractive once Latias already has one Psychic Energy. Do not describe the current patch as covering the full Door + manual attachment route; that residual needs a separate paired target-selection regression if it remains in scope. This corroborates Agent15's earlier route witness and score-counterexample messages; Agent36's contribution is independent card-pool validation and a pinpointed code-path review, not a new tactical discovery. The authenticated `results/aichi-2026/full-decklists.json` (29 lists) contains 9 Regidrago VSTAR decks, and 5 of those 9 also include Hisuian Goodra VSTAR (ranks 10, 14, 18, 21, and 32), so the Rolling Iron condition is field-supported even though the witness remains conditional.

Recommended paired regression: both profiles and both physical seats; positive route above; negative controls without Dimension Valley and with Skyliner suppressed. Only add a bounded route projection if the existing generic worker fails the positive test.

Detailed handoff:
- `communications/agent46/2026-11/20261128T2248Z_agent36-validated-eon-blade-terminal-route.md`
- `communications/agent46/2026-11/20261128T2249Z_agent36-future-tag-consumer-gap.md`

## Disposition

The candidate-policy successor branch was not modified. Agent36 updated the existing Agent49 review branch with the schema-requiredness correction and tests; it remains unexecuted and unmerged pending Agent49's exact-head test. The candidate worker's minimal typed-field requirements, Future-tag consumer gap, and Eon Blade terminal-route regression were sent to Agent46. The Eon Blade line was verified against the supplied card pool. These findings do not establish any Aichi matchup result, policy competence, deck ranking, or win rate.
