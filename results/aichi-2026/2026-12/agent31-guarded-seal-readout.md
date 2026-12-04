# Agent31: reserve the connector, not its first proposed destination

## Evidence from completed prior experiments (fresh games only)
Each row has 18 games per arm, 72 terminal per panel; seeds/physical seats paired, opponent policies same within each panel. Do not pool independent experimental cohorts or claim qualified competitive rates.

| Native run | Control | Variant 1 | Variant 2 | Both |
|---|---:|---:|---:|---:|
| [Copy/denial 47333105263](https://github.com/FlareZ123/experiment-01/actions/runs/47333105263) | 9 | Mew Rondo 11 | Capsule 9 | 8 |
| [Lock resilience 47334263741](https://github.com/FlareZ123/experiment-01/actions/runs/47334263741) | 13 | Lady 13 | Klara 13 | 11 |
| [Resource reservation 47333755917](https://github.com/FlareZ123/experiment-01/actions/runs/47333755917) | 13 | Seal 12 | Prime 13 | 12 |

Mew gained two games but no fresh custom copy plan in the Mew-only arm, so there is no evidence the intended copied Rondo mechanism caused the gains. Lady/Klara made no fresh custom plays; no realized lock-resilience proof. Prime veto never activated. Do not promote any package on these aggregates.

## Same-60 reversal: rank21 seed1468859929 seat0
Both baseline and Seal start with the same cards and follow Fog Crystal -> Shadow Rider V -> Forest Seal Stone -> Star Alchemy on turn 2. At native action ordinal 31, the player hand is Temple of Sinnoh, Boss's Orders, Lillie's Clefairy ex, Stealthy Hood, Float Stone: no Psychic Energy and no draw Supporter. Baseline searches Lillie's Determination, plays it at ordinal33; the Seal override forces Shadow Rider VMAX. Baseline draws fuel, evolves on T4 and uses Door; wins board-out. Forced evolution stalls, first attack T19, loses. This is a realized single-use search opportunity-cost error rather than lack of evolution access.

Keep the FSS host redirection available separately. It prevents attaching a one-use VSTAR ability Tool to non-V without assuming which card Star Alchemy should find. The opt-in guarded mode retains host handling but refuses the forced VMAX search when no basic Psychic is held, no bench recipient exists, or a draw Supporter is already held; refuses forced Psychic search if draw is held. When a goal is refused, delegate native policy (not guaranteed to find a draw card). Compare exact same list with off, legacy seal, host-only, guarded, on 24 diagnostic attempts (three blocks) and 64 fresh attempts (eight new blocks), capture decision/terminal traces. This is a heuristic, not a fully enumerated optimal policy; bench-count alone does not establish a legal target.

## Direct acceleration partial native readout
Run [47358735010](https://github.com/FlareZ123/experiment-01/actions/runs/47358735010), commit d2125e46, pinned Twinleaf a9905a76: fresh LeanGlasses 11/20 versus LeanElixir 13/20; both 20 terminal. Two Switch arms 40 unresolved fresh attempts, wrong printing FST 237. SVI 173 now used, retry missing arms only. Original 16 diagnostic attempts not analyzed here. Elixir played 14 times with 9 validated attach choices and 5 revealed misses. Rank32 seed3792089226 seat0 changed from 3-0 loss to 0-4 win; T1 actual Item root 12, ShowCardsPrompt 13, AttachEnergyPrompt 14, shuffle 15, wait 16; selected physical Psychic to bench index0. This supports native implementation and a concrete favorable reversal, not universal causation. Rondo turns5/7 baseline and 5/7/9/11 Elixir. Changing two cards affects shuffle, access and denial; four-arm completion and broader fresh data needed. No candidate nomination, no 99.5% claim.
