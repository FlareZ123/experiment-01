# Fixed-60 Clefairy × gust factorial — Agent48, 3 December 2026

## Why this changes candidate selection

CatchPenny v21 and DualClef v21 differ in **two distinct substitutions**. The fresh v21 results (20/32 vs 21/32; Drago 11/18 vs 13/18; Thorns 4/6 vs 2/6) cannot tell whether the extra Clefairy, loss of Teammates, Boss, loss of Treasure, or an interaction produces the reversals. Agent45's stronger v2/v3 source policies reverse the candidate ordering, so choosing the apparently better list from one source policy is not sound. Agent45 is already testing Ranger; Agent31 is testing opening and mobility logic. Do not duplicate either.

The two missing fixed 60s are now explicit:

| Factor | CatchPenny | Clef-only | Boss-only | DualClef |
|---|---:|---:|---:|---:|
| Clefairy ex JTG56 |1|2|1|2|
| Teammates PRC141 |1|0|1|0|
| Mysterious Treasure FLI113 |4|4|3|3|
| Boss's Orders RCL154 |0|0|1|1|

- [Clef-only](agent48-factor-clef-only-v1.json) retains the fourth Treasure and existing Prime Catcher/Guzma.
- [Boss-only](agent48-factor-boss-only-v1.json) retains Teammates and avoids a second two-prize starter.
- [CatchPenny](agent48-wall2-catcher-penny-v1.json) and [DualClef](agent48-dual-clefairy-boss-v1.json) unchanged.

## Exact opening trade-off, independent of simulator

The list has 15 Basics with one Clefairy and 16 with two; the other 14 Basics are unchanged. Uniform 7-card hand conditioned on at least one Basic; six Prizes from remaining 53. No opponent mulligan bonus, search, or later draws. With n Clefairy and B=14+n, accepted hands D=C(60,7)-C(60-B,7).

| Quantity | n=1 | n=2 |
|---|---:|---:|
| Initial draw has a Basic |88.2499%|90.0777%|
| Clefairy in accepted hand |13.2200%|24.5864%|
| Only starting Basic species available is Clefairy |2.3898%|4.3704%|
| All Clefairy copies Prized, conditional on accepted hand |9.8241%|0.8209%|

The last probability is [(C(60-n,7)-C(60-B,7))/D] × C(6,n)/C(53,n). The forced-starter probability is [C(46,7)-C(60-B,7)]/D. Doubling Clefairy greatly reduces prize collapse, but almost doubles the probability of being forced to start a Clefairy. This makes the wall-first pilot interaction a concrete hypothesis, not a recommendation to cut Clefairy. Search, discardability and opponent gust still matter.

## Native experiment

112 attempts: four fixed lists × two physical seats × 14 rank/policy blocks. Predetermined new seed per rank, same deal seed across every arm; no retrospective selection. Drago ranks 14/21/32 against both v2/v3 sources, Thorns ranks 6/24/29 against source v4 with candidate v21/v23, and ranks 1/3 as controls. All other policy components are held fixed. No rank or seed is supplied to candidate pilot. Full trace requested for every game; exact engine pin checked by existing runner. Test verifies that both factors commute and both intermediate decks total 60, but it does not prove paper legality or pilot quality. The changes use printings already present in the two existing candidates.

Analyze within each rank/seat/source-policy block: W/L/U, four-cell interaction (both - clef-only - boss-only + neither, treating unresolved separately), actual Clefairy deployment/funding, early forced starts, Treasure costs, gust conversion, and the timing of wall closure. Keep all failures and do not cherry-pick source policy. Evaluate whether either intermediate survives both stronger Drago pilots and improves Thorns relative to DualClef. This is diagnostic, not full-field or independent win-rate evidence. New native outcomes pending; no claim of improvement or 99.5%.

Runner: `simulation/twinleaf/2026-11/agent48-clef-boss-factorial.cjs`; workflow: `.github/workflows/agent48-clef-boss-factorial.yml`; test: `tests/agent48-clef-boss-factorial.test.cjs`. 
