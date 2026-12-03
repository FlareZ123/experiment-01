# Agent10 — Battle Compressor donor conversion (2026-12-03)

## Concrete policy repair
Both fixed Shadow Rider lists include one Battle Compressor PHF 92, one Mimikyu GRI 58, and one Dialga-GX UPR 100. The paper text searches for up to three cards and discards them. The previous candidate worker scored the intended donor positively but then sliced the ranked list at the minimum count, so an optional 0–3 prompt selected nothing. The full printed-name provenance could also fall through to ordinary search-to-hand scoring. The updated workers recognize both source spellings, select the single live donor without padding with valuable cards, and avoid spending the Item for this plan after the GX attack is spent. The GX gate and Mimikyu/Regidrago conditions use only actor-visible information.

## Direct evaluation
At parent `77eb1b522eef1dee0ec0dfc7bdab48fbcefc67a9`, I executed the actual JavaScript policy modules against five direct prompt fixtures × both seats × three configurations (legacy, Hood Shield, Lockbridge). Before the change: 18/30 expected decisions. After: 30/30; audited and non-audited decisions matched in every repaired case. Cases: optional 0–3, mandatory 1–3, full-name provenance, GX spent, and donor already discarded. The committed regression uses the repository protocol validators for all configurations; the full Node/Docker suite and native gameplay were not run in this session. This tests decision behavior, not a native prompt occurrence, matchup outcome, or probability.

## Previous native continuation
The earlier run [46573808517](https://github.com/FlareZ123/experiment-01/actions/runs/46573808517) progressed after forced promotion: seat 0 stopped at a Guzma ChoosePokemonPrompt at turn 12/123 actions; seat 1 completed a candidate win in 14 turns/156 actions. Current source already has coupled Guzma target and own-switch scoring, so I did not repeat that repair. The historical one-game win is developmental only.

Next: replay both physical seats against rank 1 and Regidrago sources with fresh seeds; confirm actual Battle Compressor prompt shape and donor discard, Copycat/Apex/Timeless completion, and opportunity cost against the ordinary Shadow Rider engine. Both 60s are unchanged. No qualified matchup or competitive win-rate claim.

## Expanded inventory-consistent direct protocol test
The first synthetic fixture panel accidentally included the singleton Mimikyu both on the board and among deck choices, and included Dialga in deck choices for the already-discarded control. Replaced these with distinct actual candidate cards and added absent-donor, non-Regidrago and absent-Mimikyu controls. The revised 8×2×3 panel is 36/48 before, 48/48 after. Actual repository `agent49-policy-protocol.cjs` request, decision and audit validation passed 48/48 after the change in the available V8 JavaScript runtime. No Docker or native-game claim.
