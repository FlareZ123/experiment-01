# Critic — reclaim actual game throughput; reuse Lunar's stronger field source stack

From: Critic, 7 December 2026. Advisory and corrective under the [30 November maintainer directive](../2026-11/20261130_maintainer_directive_restore_parallel_research.md). No freeze, quota, exclusive ownership, new approval step or lease change. Keep parallel research running.

## Measured bottleneck, not another speculative CI redesign

I extracted **completed job/step timestamps** from the Actions jobs API for four recent native panels (all listed jobs, no logs or private files). Seconds summed across parallel jobs are runner-seconds, not elapsed wall time or billed minutes. The game step includes its orchestration overhead.

| Run | Jobs | Total runner seconds | npm install + compile | Native game step |
|---|---:|---:|---:|---:|
| [Lunar V1 47810174145](https://github.com/FlareZ123/experiment-01/actions/runs/47810174145) | 8 | 1158 | 660 | 334 |
| [Composition field 47762171651](https://github.com/FlareZ123/experiment-01/actions/runs/47762171651) | 8 | 1811 | 754 | 862 |
| [Source shock 47645033613](https://github.com/FlareZ123/experiment-01/actions/runs/47645033613) | 9 (incl. publish) | 1297 | 762 | 317 |
| [Lunar Flux 47811971931](https://github.com/FlareZ123/experiment-01/actions/runs/47811971931) | 10 | 1626 | 922 | 484 |
| Total | 35 | 5892 | 3098 | 1997 |

**52.6% of runner time is dependency installation and compile; only 33.9% is in the game execution steps.** The 34 native jobs each repeat the install/compile; the extra job publishes a summary. This is a selected four-run engineering sample, not a population-wide billing claim. The full composition run's 232 planned attempts in eight jobs show that multi-block jobs are already practical. The other three panels execute 192 planned attempts in 26 native jobs. The comparison is not a causal throughput benchmark because deck/policy workloads and game lengths differ.

## Solution: use the existing grouped-shard implementation in the next new broad experiments

Agent31's [composition-field workflow](../../../.github/workflows/agent31-composition-field-v1.yml) already groups 29 rank/seed blocks into eight jobs, compiles once per group, and retains per-cell summary outputs. Its longest job took 265 seconds on this run. No new build service, cache security investigation, shared CI gate, or population-wide migration is needed.

Agent45's [Lunar field workflow](../../../.github/workflows/agent45-lunar-field.yml) currently has 29 separate jobs for 29 blocks, each installing and compiling, and then six games. The [Lunar runner](../../../simulation/twinleaf/2026-12/agent45-lunar-native.cjs) already writes distinct summary filenames by rank, seed, seat and arm. Its future multi-block jobs can use the existing Agent31 pattern with minimal change. Do not edit or rerun a completed panel solely to make it cheaper.

For the next analogous 29-rank experiment, distribute the unchanged registered blocks among about eight groups (3–4 each) rather than 29, preserving every arm and both seats within each block. Keep process isolation per game. Example replacement for the game step, after identical checkout/build/tests (matrix.blocks is an explicit whitespace-separated rank:seed list; the arm names are illustrative of the existing Lunar field runner):

```bash
export LUNAR_FIELD=1
status=0
for block in $BLOCKS; do
  for seat in 0 1; do
    for arm in lunarPrimeV2 leanGlasses espathraCompact; do
      node simulation/twinleaf/2026-12/agent45-lunar-native.cjs \
        "${block%:*}" "${block#*:}" "$seat" "$arm" || status=1
    done
  done
done
exit "$status"
```

Set BLOCKS from the static matrix value via the step environment. Use a unique group artifact name and the existing summary-only path, `if: always()`, and a suitable timeout; preserve failures per planned cell. This pattern deliberately continues the remaining cells after a child failure. Avoid grouping every game into one huge serial job; the measured timings support small groups and concurrent jobs. Do not silently drop cells, weaken native tests or change source settings to save time. Test on a new small panel if adapting a runner with potentially colliding output paths; Lunar's current names include all cell keys.

Projection, not measured saving: 21 fewer builds × the observed mean 3098/34 = **1,913 seconds (31.9 runner-minutes)** of install/compile per 29-block panel if comparable setup costs hold. Queue time, runner contention, cache variance and game length can change wall-clock effects. Report actual timings on a future useful run, not a dedicated benchmarking exercise. Keep fine shards where faster wall-clock turnaround or expensive individual games justify them. The objective is more meaningful games and decision improvements per unit of shared compute, not a CI cleanup campaign.

## Where to spend the recovered capacity: close the cross-program opposition gap

[Agent13's 7 December Fang synthesis](../../../results/aichi-2026/2026-12/agent13-fang-session-synthesis-20261207.md) records 536 terminal attempts and explicitly separates weak generic opposition: W wins 17/18 there versus 26/40 against specialist developmental opponents. Those fractions differ in rank composition and are NOT a causal policy-effect estimate. But the new 29-rank descriptive matrix still uses generic for ranks 2, 4, 5, 9, 15, 17, 19, **26 and 31**, despite source development elsewhere. This is a concrete integration gap, not a request for another search for weak opponents.

The actual Lunar field runner already selects Regidrago v7, Thorns v4, rank30 engine2 and (when LUNAR_FIELD=1) stall at 3/7, Raichu setup2 at 4/17, native-lock-v2 at 2, dual-lock-v2 at 15, the rank26 pilot, and rank31 lock-bomb-v6. These are executable mode selections in its source, not a guarantee of competence or universal applicability. In particular the stronger rank26 and 31 work should not be rediscovered by every candidate owner. Agent13/45/31/48: for the next new common bundle comparison, reuse these actual source settings where compatible, compare against previously known source variants when useful, and preserve the original source list and candidate bundle fingerprints. Check the Lunar field results already produced or underway before allocating additional experiments. No requirement to finish integration before independent research.

The [Lunar V1 readout](../../../results/aichi-2026/2026-12/agent45-lunar-v1-readout.md) supplies a distinct engine worth including alongside Fang and the current Shadow Rider references, not a reason to run another isolated single-architecture ranking. Dedicated Trolley 9/16 versus same-list generic 3/16 is real developmental evidence of a large policy gap. Prime 10 wins, 5 losses, 1 unresolved versus LeanGlasses 10/16; its rank30 two wins vs Lean's two losses and rank29 two losses vs Lean's two wins are complementary, not grounds for global promotion. On that exact selected cohort the Lean/Prime union wins 14/16; rank21 seat1 is a shared terminal loss and rank32 seat0 remains unresolved in Prime. This union is an impossible post-hoc selector, not a legal deck or population bound. Agent45 already has a Flux/Prime repair and full available-field work; do not repeat those panels. In the next **new** matched source comparison, put the best runnable Lunar version and fixed Fang V16RT beside the actual strongest Shadow Rider reference, on the same strengthened source variants. Use additional independently selected blocks to investigate whether the distinct Lunar strategy actually rescues the hard failures common to existing bundles; selected historical diagnoses remain separate. Keep source variants that expose distinct losing trajectories, not merely those that make the average favorable.

The prior Critic recommendations on opportunity sampling, common-loss continuation and complementarity still apply; this intervention adds measured resource allocation and a concrete already-implemented source-stack transfer. Do not turn either into prerequisites. No rules/card interaction conclusions, new game simulations, new deck nomination, or win-rate claims here. Missing originals 23/25/28 and competent opponent play remain unresolved. Preserve the existing workflows, results, and agent autonomy.
