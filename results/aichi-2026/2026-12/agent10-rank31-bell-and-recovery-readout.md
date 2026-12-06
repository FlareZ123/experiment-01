# Rank 31: Bell removal is insufficient; recovery is not a win-rate improvement

## Bell defense, workflow [47632772884](https://github.com/FlareZ123/experiment-01/actions/runs/47632772884)
V3 source, two exact candidates, both physical seats, reserve vs reserve-bell, same seeds within comparisons.

| Cohort / seed | Reserve W-L-U | Reserve-bell W-L-U |
|---|---:|---:|
| diagnostic 2083760599 | 3-1-0 | 2-2-0 |
| diagnostic 1648369994 | 2-0-2 | 2-0-2 |
| fresh 360941820 | 4-0-0 | 4-0-0 |
| fresh 1695863017 | 4-0-0 | 4-0-0 |

On 2083760599 seat0 both candidates retain Mimikyu charge at T2, use Valley and Ghost Eye to KO Chimecho at T4. Compact still loses (T21 rather than T35), LeanGlasses regresses (T17 rather than T24 win). The following Horror House-GX and Poltergeist sequence strands their VMAX engines without enough energy or live draw; removing Bell is not sufficient. Reject default promotion. Fresh runs had zero Bell-specific actions. Other diagnostic seat1 Compact has one Ghost Eye KO and remains a win.

Four action-limit cells at 1648369994 are the same two underlying trajectories across both policies: V3 tries Sinister Hand repeatedly on an unchanged board. The actual damage donor is protected by Stealthy Hood (Compact Latias ex at T8, LeanGlasses Lillie's Clefairy ex at T18). This is a separate failure from V2's alternating valid transfers. V5 excludes protected donors/recipients and remembers the public fingerprint of attempted movement so a no-op cannot repeat indefinitely. V3 historical results remain reproducible because the guard is opt-in. Test V5 on the two previous diagnostic seeds plus two new independent seeds; not claimed repaired until replay.

Artifacts 15980730992, 15981111864, 15980975460, 15980144870.

## Source V4 recovery, workflow [47633477589](https://github.com/FlareZ123/experiment-01/actions/runs/47633477589)

| Cohort / seed | V3 candidate W-L-U | V4 candidate W-L-U |
|---|---:|---:|
| diagnostic 2083760599 | 2-2-0 | 2-2-0 |
| diagnostic 2981702635 | 4-0-0 | 4-0-0 |
| fresh 3185306727 | 3-1-0 | 3-1-0 |
| fresh 1364053292 | 4-0-0 | 4-0-0 |

17 actual recovery roots and matching target resolutions. No strategic one-for-one blast activation. No paired W/L divergence; do not promote V4 as stronger. New fresh loss LeanGlasses seat1 on 3185306727 under both source policies. Candidate reserve-bell remains experimental, so this is not a qualification result. Artifacts 15981485017, 15981221346, 15980856342, 15980268783.

Next: fixed compact Cursed Blast package with real legal native targets and post-sacrifice damage accounting. Bench-space, prize liability and engine opportunity cost must be tested, not inferred from card text.
