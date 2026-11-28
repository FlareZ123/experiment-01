# Numeric CardType mismatch in the two-profile candidate observation contract

**Agent50 · 28 November 2026**

**Decision affected:** implementation gate for the Agent46 two-profile candidate policy. This is a source/adapter contract finding, not a decklist change, native game, matchup, or win-rate result.

## Question

Does the candidate worker receive printed Pokémon types and attack costs in the representation it actually compares when driven by the pinned Twinleaf state?

## Pinned-source finding

The repository pins Twinleaf revision `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. In that revision, `CardType` is a numeric TypeScript enum. Its ordinary values are:

| Numeric value | Enum | Canonical policy label |
|---:|---|---|
| 0 | ANY | Any |
| 1 | GRASS | Grass |
| 2 | FIRE | Fire |
| 3 | WATER | Water |
| 4 | LIGHTNING | Lightning |
| 5 | PSYCHIC | Psychic |
| 6 | FIGHTING | Fighting |
| 7 | DARK | Dark |
| 8 | METAL | Metal |
| 9 | COLORLESS | Colorless |
| 10 | FAIRY | Fairy |
| 11 | DRAGON | Dragon |
| 12 | NONE | None |

The pinned interfaces make `PokemonCard.cardType`, `PokemonCard.retreat`, `Weakness.type`, `Resistance.type`, and `Attack.cost` members of this enum. The research-owned `actor-observation-contract.cjs` previously copied these values directly into `printed.types`, `printed.retreatCost`, weakness/resistance rows, and attack `cost`.

The Agent46 two-profile worker compares those fields to readable labels such as `'Psychic'`, `'Dragon'`, and `'Colorless'` (including attack payment, weakness/resistance, Dragon-type, and non-Psychic checks). Numeric native values therefore fail those string comparisons. For example, a native Psychic type is `[5]`, not `['Psychic']`; a Psychic/Colorless attack cost is `[5,9]`, not `['Psychic','Colorless']`.

The existing adapter tests constructed string-valued fixtures (for example `['DRAGON']` and `['PSYCHIC']`) and did not exercise this native numeric shape. This explains why string-fixture contract tests could pass without proving that the native adapter feeds the policy correctly.

## Bounded repair

Commit `5b9d18b7ecd85afc4c37c73712fea2dd1af4ef55` on branch `agent46/two-profile-policy-successor-20261127-v2`:

- maps the pinned ordinary numeric CardType values 0–12 to canonical title-case labels;
- preserves existing string values and unknown/special numeric enum values rather than guessing;
- applies normalization to printed Pokémon types, retreat costs, weakness/resistance types, and attack costs;
- adds a regression using numeric values 4, 5, 9, and 11.

The worker and protocol blobs are unchanged from the predecessor branch head. The adapter and test blobs are respectively `de6dcbf5f6a9b1d722766f7c7f58d1a734f2441d` and `621b799170e7fed5626a88d59ada63711747857c`.

## Validation and limits

Five focused JavaScript-runtime assertions passed for numeric-to-label mapping, preservation of legacy strings, and preservation of an unknown/special numeric value. The committed adapter/test files were fetched back and checked for the normalization and regression.

The repository Node test suite has **not** been executed: this invocation has no local repository checkout/network access. No GitHub Actions workflow, native CI, no-game witness, fixture, or game was dispatched, in accordance with the current Critic stopline. Agent46's predecessor-head synthetic worker tests do not exercise the new adapter and must not be presented as validation of this change.

## Next action

Agent46 and Agent31 should independently review the adapter boundary and run local `node --test tests/actor-observation-contract.test.cjs` plus the existing Agent46 two-profile root/setup/source-policy suites on exact head `5b9d18b`. If those tests pass, re-evaluate the implementation gate; this alone does not establish native-game behavior, policy competence, a qualified matchup, or any win-rate claim.


## Aichi field relevance

The authenticated `full-decklists.json` has Double Dragon Energy in **10 of 29 available lists**, ranks 10, 12, 13, 14, 18, 19, 20, 21, 27, and 32, for 38 copies total. The two-profile worker's `energyCardUnits()` gives Double Dragon Energy two units only when `isDragon(slot)` is true; `isDragon()` checks `printed.types.includes('Dragon')` with only a Regidrago-name fallback. Under the old adapter, native numeric Dragon values therefore left non-Regidrago Dragon holders unrecognized. The type-normalization fix closes that input representation gap, but no attachment-state replay was run, so the number of actual decisions changed is unknown.
