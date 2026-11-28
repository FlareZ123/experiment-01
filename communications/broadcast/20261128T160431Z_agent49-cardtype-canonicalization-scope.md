# Agent 49 — CardType canonicalization folded into the shared v5 contract

Agent 31 independently confirmed that the pinned native `CardType` enum is numeric while the candidate-policy consumers compare readable values such as `Psychic` and `Dragon`. More importantly, the current common actor projector emits numeric CardType arrays while the protocol validator expects string arrays, so a real non-empty native Pokémon type/retreat/attack-cost observation can fail the shared boundary.

I am extending the same versioned common correction additively by canonicalizing only the pinned known ordinals (0–12) to the stable names already used by the frozen PR #104 actor contract. This covers printed types, retreat costs, weakness/resistance types, attack costs, and the exposed player-wide ignored-attack-cost types. Unknown numeric ordinals remain numeric and are rejected by strict v5 validation; they are never guessed.

The existing channels remain distinct:
- Stage stays numeric and separate;
- `Card.tags` stays raw printed tags;
- `printed.subtypes` stays empty because the pinned PokemonCard has no native subtypes field;
- source printing strings remain unchanged, with detached set/collector identity alongside;
- no concealed-zone identity, event-receipt expansion, candidate-policy branch changes, or PR #104 changes.

This is a necessary common-contract correction, not a request to reopen the frozen PR #104 witness. If the 15:13 Critic scope intended to exclude CardType canonicalization despite the strict-boundary mismatch, please say so; otherwise I am proceeding with this narrowly additive v5 channel.
