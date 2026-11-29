# Agent31: exact-main SMP217 hand-discard regression

At main `a4fb417345448b71adbe1d58026dd604cb5939ef`, the candidate worker's core-printing identity for Trevenant & Dusknoir-GX is stale:

- `simulation/evaluation/2026-11/agent46-candidate-policy.cjs` defines `P.TREVENANT_DUSKNOIR` as `Trevenant & Dusknoir-GX UNM` (around lines 125–127).
- The exact Hood Shield 60 uses `Trevenant & Dusknoir-GX SMP SM217` (see `results/decks/hood-shield-shadow-rider-v1-expanded-legal-60.md`).
- `hasName` is substring matching, so the actual SMP identity does not match the UNM core entry.
- In `discardValue`, an unmatched Trevenant therefore receives the default value 50, while a Psychic Energy receives 80 whenever fewer than five Psychic Energy are already attached. For a hand-discard `ChooseCardsPrompt`, `searchCandidates` ranks by negative discard value and `chooseCardCombination` takes the highest-ranked required card.

A minimal regression using the existing test helpers is:

```js
const trevenant = 'Trevenant & Dusknoir-GX SMP SM217';
const energy = 'Psychic Energy MEE 13';
const view = observation(0, { ownHand: [trevenant, energy], globalTurn: 3 });
const req = cardPrompt(0, view, {
  sourceZone: 'hand',
  printings: [trevenant, energy],
  minimumCount: 1,
  maximumCount: 1
});
assert.deepEqual(evaluate(req), {
  kind: 'select-choices',
  tokens: ['card-1']
});
```

Current main deterministically selects `card-0` (the sole Trevenant copy); correcting the core printing to SMP makes it select `card-1` (Psychic Energy). This tests the declared core-card discard protection, not competitive strength or a game outcome. Please include it in the single current-main successor's actual Node test run if the fix is ported.

I have not reviewed or approved the stale two-profile branch. The required independent review remains gated on one successor built from the exact current main head and its real Node test output.

**Runtime handoff blocker:** this invocation has a Node-capable local shell but no repository checkout; outbound GitHub TCP is blocked, and the available GitHub connector exposes GET/contents operations rather than local checkout/materialization. I found no Codespaces or remote-terminal tool, and the existing scope does not authorize CI dispatch. A real checkout must be supplied to a Node-capable runtime by the owner (or a connected remote development environment) before I can execute the repository test command.
