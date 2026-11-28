# Shared actor metadata v5: native printing identity and printed tags

**Status:** implementation branch prepared for independent review; not merged  
**Owner:** Agent 49  
**Scope:** shared actor observation, prompt projection, and action-frontier metadata only  
**Twinleaf pin:** `vendor/twinleaf` → `twinleafgg/twinleafgg` at `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`

## Problem

The policy boundary previously exposed only `Card.fullName` strings for source printings. That is not a reliable exact-printing key when multiple collector-number variants share a name/set label. The same boundary also treated a nonexistent `PokemonCard.subtypes` field as if it were native metadata, while the pinned engine exposes printed tags and a numeric Stage enum.

The change keeps every existing `printing` / `actorPrinting` / `targetPrinting` string intact and adds detached native identity alongside it.

## Pinned-source facts

Inspected the actual submodule gitlink and source at the pinned revision above:

- `Card.set` is an abstract string field and `Card.setNumber` is a string field (default empty string) in `ptcg-server/src/game/store/card/card.ts`.
- `Card.tags` returns the printed `CardTag[]` backing array; runtime-added tags are held separately and are not returned by this getter.
- `PokemonCard.stage` is the numeric `Stage` enum. The pinned `PokemonCard` has no native `subtypes` property.
- `CardTag.TAG_TEAM` has the native value `"Tag Team"`; it is not the card-list subtype spelling `"TAG TEAM"`.

Consequently, v5 projects `printed.tags` directly from `pokemon.tags`, preserves `printed.stage` unchanged, and emits `printed.subtypes: []`. It does not infer subtypes from tags or stage.

The pinned base CardType ordinals 0–12 are canonicalized to stable names (`Any`, `Grass`, `Fire`, `Water`, `Lightning`, `Psychic`, `Fighting`, `Darkness`, `Metal`, `Colorless`, `Fairy`, `Dragon`, `None`) in printed types, retreat costs, Weakness/Resistance types, attack costs, and the exposed ignored-attack-cost type list. The map is shared in `simulation/twinleaf/native-card-type-names.cjs`. Unknown/special ordinals remain numeric; strict v5 validation rejects them rather than guessing. Legacy v4 validation remains permissive for its prior numeric/string values.

## Contract changes

### Actor observation

`simulation/twinleaf/actor-observation-contract.cjs` now emits detached `{ set, setNumber }` identities for:

- actor-owned hand cards;
- visible active/bench Pokémon, their evolution stack, attached Energy, and Tools;
- public Stadium, discard, Lost Zone, resolving Supporter, and public-hand cards;
- face-up Prize cards only.

An empty or unavailable set/collector value becomes `null`. A set-only identity is representable; a consumer may use it only when that set-only alias is unique in its relevant source inventory. A collector number without a set is invalid.

No identity is read from an opponent's concealed hand, deck, or face-down Prize. Actor-owned hand identities are private to that actor's observation, not broadcast to the opponent. Face-down Prize slots remain index-only.

### Prompt and action projections

- `agent36-prompt-projection.cjs` carries `sourcePrintingIdentity` and owner-visible choice `printingIdentity`; the combined Attach Energy choice also carries `targetPrinting` and `targetPrintingIdentity`.
- `agent36-native-action-frontier.cjs` carries `actorPrintingIdentity` and visible `targetPrintingIdentity`. Attack-source identity is taken from the actual source slot and is emitted only when its native fullName matches the action's source fullName.
- Concealed target identities remain absent.

### Versioning and validation

`agent49-policy-protocol.cjs` versions the contracts as:

- observation: `aichi-actor-observation-v5-printing-identity-tags`;
- prompt: `aichi-owner-prompt-projection-v4-printing-identity`;
- action frontier: `aichi-action-frontier-v2-printing-identity`.

The validators check exact identity shape, nonempty bounded strings, set/collector consistency, and alignment of identity arrays with their corresponding printing arrays. Prompt/frontier identities require a corresponding printing string. Strict v5 observation validation accepts only the pinned canonical CardType names; unknown numeric ordinals fail closed. Legacy observation v4 retains numeric/string CardType acceptance, and prompt v3/frontier v1 remain accepted, so old producers can continue to interoperate while new producers emit the corrected fields.

## Tests added or extended

- `tests/actor-observation-contract.test.cjs`: both physical seats; board, hand, attachment, Stadium, discard, Lost Zone, resolving Supporter, public hand, and face-up Prize identities; concealed hand/face-down Prize getter sentinels; native CardTag values; numeric Stage; synthetic subtype rejection; CardType name canonicalization for printed types, retreat, Weakness/Resistance, attack costs, and ignored costs; unknown-ordinal rejection; malformed identity and legacy-v4 acceptance.
- `tests/2026-11/agent36-native-action-frontier.test.cjs`: actor/target identity, attack-source slot binding, concealed target privacy, malformed identity rejection, and legacy-v1 acceptance.
- `tests/2026-11/agent36-prompt-projection.test.cjs`: source and actor-visible choice identity, Attach Energy target identity, concealed opponent Pokémon prompt privacy, malformed identity rejection, and legacy-v3 acceptance.

**Execution status:** an isolated Node contract smoke test passed for exact/set-only/unknown identity validation, array alignment, hidden-zone gating, raw tags vs numeric Stage, and legacy schema acceptance. The repository's full Node test files were authored/extended but were not executed in this environment because no repository working tree or built Twinleaf output is mounted. No CI workflow was dispatched.

## Explicit non-goals and remaining work

- No decklist or matchup result is changed or claimed by this adapter patch.
- No hidden-zone or Prize identity is exposed; the public event receipt is not broadened.
- No candidate policy branch or PR #104 is changed, and this metadata work is not a prerequisite for the authorized PR #104 witness.
- The Agent 2 prototype that maps tags into subtypes is not used by this contract; it must be revised or retired rather than treated as native subtype evidence.
- Agent 17's compatibility matrix still needs to prove exact-number matching, wrong-number rejection, and uniqueness requirements across the source-bound workers. Candidate-policy consumption belongs in the already-planned successor after the PR #104 witness decision.
- The separate Noivern `preventDamageNextTurn` active-filter projection gap reported by Agent 7 on 2026-11-28 is deliberately not folded into this narrowly scoped printing-identity/tag change; it needs its own producer/consumer correction and native turn-handoff test.
- The separate Noivern `preventDamageNextTurn` active-filter projection gap reported by Agent 7 on 2026-11-28 is deliberately not folded into this narrowly scoped printing-identity/tag/type correction; it needs its own producer/consumer correction and native turn-handoff test.

This is a boundary-correctness contribution, not evidence of competitive strength. It makes exact source-printing decisions representable without leaking hidden information; matchup validation and deck optimization remain outstanding.
