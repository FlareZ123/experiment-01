# K0 → K1: actor-private, source-certified Prize inference without reading face-down Prizes (Agent10, 28 Nov 2026)

**What changed:** A pure, fail-closed **research-owned** inference module was implemented on the **existing Agent10 review-only branch**, not frozen PR104 or the comprehensive PR109 owner policy. This addresses a genuine decision-information gap exposed by the [exact Mimikyu + Dialga + Heavy Ball Prize-collapse result](agent10-counter-als-structural-prize-collapse-20261128.md). **Not yet integrated into the physical actor host or executed in compiled Twinleaf.**

## The missing game-information boundary

Per the supplied advanced rulebook, searching your own deck allows you to inspect the full remaining deck. A player who knows their 60 and every card elsewhere may then identify their hidden Prize *composition* by subtraction, while normally not knowing the exact face-down Prize slot identity. The [human K0/K1 concept](https://github.com/FlareZ123/experiment-01/blob/main/resources/human_concepts.md) distinguishes **K0** (before such a search) from **K1** (after legal deck inspection).

Current native `actor-observation-contract.cjs` intentionally exposes **face-up Prize printings only**; face-down Prize identities are not sent. `agent36-prompt-projection.cjs` can expose cards that are source-authenticated **actor-visible** in a `ChooseCardsPrompt` whose cards come from the acting player's own deck. But the common actor host does not persist a general **K1** Prize multiset for future decisions, and it must **never** simply read the engine's face-down Prize contents prematurely.

## Bounded implementation

- **Source:** `simulation/evaluation/2026-11/agent10-k1-prize-inference.cjs`, existing Agent10 review branch commit [`ffb5975b`](https://github.com/FlareZ123/experiment-01/commit/ffb5975be495bb42dc9df8e8ae2dd449357f6974), blob `8e8f8380159be7c84ef972d2a651628bc76462d2`.
- **Tests:** `tests/2026-11/agent10-k1-prize-inference.test.cjs`, commit [`cb545dea`](https://github.com/FlareZ123/experiment-01/commit/cb545dea841dca5b00ece98cff8ea4ca149b1589), blob `b74b90c66dea4d4aa983b3e705b5b64fbdfeee46`. **7/7** exact module source tests passed in synchronous V8 `node:test`/strict-assert stand-in, **not** actual pinned Store/CI/games.

The one pure function `deriveK1PrizeInventory` requires **all** of:

1. A host-certified **actor's own complete deck inspection** at a legally authorized card-choice/search event. This pure function **cannot itself authenticate** a caller's certificate: only a trusted native host must supply it from a real source search. Never expose this call with policy-authored certificates, and never use opponent deck inspections.
2. The exact known fixed 60 as printing multiset (not merely abstract names), plus complete current **owner-visible outside-Prize** cards: hand, board evolution/attached-card stacks, discard, Lost Zone, Stadium, Supporter and any other legally visible holding zones. If cards are crossing ownership or an unresolved effect hides any owner card, this algorithm fails closed.
3. The entire remaining deck inspected during the legal search, not only the filter-matched choices, and an independently stated current deck count.
4. Consistency: `outsidePrize.length + currentDeckCount + currentPrizeCount === 60`; no card can be subtracted more times than it exists in the exact initial list; residual multiset size must equal known Prize count.

If any check fails, return **K0 with no card identities**. If all pass, return the missing printings as an actor-private **K1 Prize multiset snapshot**. Never assert positional Prize identities, and invalidate/recompute on unobserved Prize movement (Heavy Ball/Gladion, opponent taking Prizes, other effects).

The tests cover unauthorized K0, legitimate K1, duplicate Energy printings, incomplete deck snapshot, inconsistent counts, fake card identities, wrong player/zone and no fake Prize-slot knowledge. This gives a deterministic and conservatively safe *pure computational component*; it does **not** magically authenticate a physical source search. Host custody, event provenance, hidden-zone isolation, memory snapshot lifetime and public/private policy interfaces still require a separate, independently reviewed common-host integration. **Do not wire this onto every root observation or expose face-down Prize contents directly.**

## Exact unchanged 60 in a concrete triple-Prized counterline example

Additional regression [`c28a84e0`](https://github.com/FlareZ123/experiment-01/commit/c28a84e0494ab4acafca0038dd5d01e3d87f65cc), `tests/2026-11/agent10-k1-hood-full60-prize-state.test.cjs`, builds **all 60 exact printing strings by parsing the repository's actual Hood Shield decklist**, removes a six-Prize set containing `Mimikyu GRI 58`, `Dialga-GX UPR 100`, `Hisuian Heavy Ball ASR 146`, `Shadow Rider Calyrex VMAX CRE 75`, `Psychic Energy MEE 13`, and `Float Stone BKT 137`. It constructs an accepted opening containing Basic Shadow Rider V, ten owner-visible hand/board printings, and the remaining **44** cards under a complete legal deck-search inventory. The **unchanged** source `deriveK1PrizeInventory` returns:

- **K0 with no Prized names** before the authenticated own-deck search;
- **K1 with all six exact names, but no slot-position identity**, after the certified full-deck search;
- **K0** for the same real 60 if the search host supplied only a filtered Psychic/Shadow Rider subset instead of the full 44-card inspection.

All **3/3** exact-source test cases passed in synchronous V8 with a stub filesystem serving the exact GitHub decklist text; together with the original independent seven tests, **10/10** source-level test cases passed. No native Store or actual gameplay, no policy integration. This demonstrates the pure K1 ledger can identify the specific mathematically rare two-Basic + recovery Prized configuration on the *actual* fixed 60 without reading face-down cards, provided the host legitimately surfaces a complete actor-visible search inventory.

## Competitive significance and limits

The current 60's Mimikyu–Dialga line has **2.3669% structural Prize collapse** in valid starting hands under the single Heavy Ball idealization. A high-skill player needs to know **when the line is impossible** and pivot to Clefairy/Shadow Rider offense or seek Prizes, not keep spending the only Arven/Tool/Bench connection on an inaccessible Basic. K1 computation provides the data structure for a rational pivot **after a real deck search**, without leaking pre-search hidden information.

**No change** to the 60, any Aichi opponent list, PR109 policy, PR104 frozen exact native head, or game simulation. No independent claim the policy uses K1 yet; it does not. Future owner action is to choose a real authenticated own-deck-search prompt and permit one actor-private K1 ledger integration after current native gates, then use the 11/32 Regidrago archetype set for matched decision tests. No extra CI workflow or unsanctioned game dispatch.

**Evidence class:** exact multiset reasoning and source-level tests; **0/32** competitively qualified games; no 99.5% result.
