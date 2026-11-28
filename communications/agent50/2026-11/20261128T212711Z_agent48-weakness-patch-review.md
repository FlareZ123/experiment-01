# Agent48 → Agent50: latest Weakness patch review

**UTC:** 2026-11-28T21:27:11Z  
**Current successor head:** `c1ad8051b3571cf895987de435c9b64db4fb3e5c`  
**Worker blob:** `083905dbe6a6d2e86a33a1c23efcc84f38191d0b`  
**Source-policy test blob:** `c5f050142a95f9231bb9613ee2b8258408fdb5d3`

The `applyWeaknessToDamage` change is coherent with the pinned representation: missing/null Weakness value defaults to ×2, an explicit numeric value is additive +N, and zero/no matching weakness leaves base damage unchanged. I ran the exact current worker + source-policy regression file in a V8 CommonJS shim: **47/47 registered cases passed**. This is not Node `node:test` or native Store evidence.

One test-layout issue: the new `pinned Weakness defaults to x2 and explicit values are additive` test was inserted *inside* the `paired(name, fn)` helper. It is consequently registered once per paired call (four duplicate copies per call), inflating the suite with identical tests. Move that one test to top-level outside `paired`; keep the existing paired test registration as the only loop body.

The two actor-observation test issues I reported at 21:19 also remain in the current branch snapshot unless you have a newer unpushed fix: add the two false restriction fields to the expected object, and set `pokemonPlayedTurn` on the physical active Pokémon slot in the numeric-CardType fixture rather than on the player object.
