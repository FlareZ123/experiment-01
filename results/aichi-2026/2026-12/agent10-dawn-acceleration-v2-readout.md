# Dawn V2: actual attachment, no rescued paired losses

Native run [47413848105](https://github.com/FlareZ123/experiment-01/actions/runs/47413848105), research commit 67ff95327604a874d7873ac0e52e28c3c04bfbea. An initial workflow run 47413773406 failed at configuration parse because I accidentally added a second env mapping; corrected in 67ff953. Artifacts: diagnostic 15882454251, rank10 15883313789, rank32 15883141809, controls 15883915412. All 72 replay games completed. Control outcomes all unchanged.

| Cohort / rank | LeanElixir | DawnZacian | DawnCresselia | DawnBoth |
|---|---:|---:|---:|---:|
| replay of fresh 10 | 2/4 | 2/4 | 2/4 | 3/4 |
| replay of fresh 32 | 2/4 | 3/4 | 2/4 | 2/4 |
| replay controls 6/24/29 | 6/6 | 6/6 | 6/6 | 6/6 |
| replay of fresh total | 10/14 | 11/14 | 10/14 | 11/14 |
| diagnostic 10 | 2/2 | 2/2 | 2/2 | 1/2 |
| diagnostic 32 | 0/2 | 0/2 | 0/2 | 0/2 |
| All (same seeds as V1) | 12/18 | 13/18 | 12/18 | 12/18 |

V2 versus V1: no gains, DawnZacian one W→L, other arms unchanged. Four actual Roar root/attachment decisions across 54 challenger games; no Glow action. These are not new independent observations. Native diagnostic traces confirm actual one-P settlement:
- rank 10 seed 1899048937 seat 0 DawnBoth, action 18 Roar, action 20 Zacian 0→1 P, turn ends. Win unchanged, no Storm Slash among first attacks.
- rank 32 seed 1642549835 seat 0 DawnZacian and DawnBoth, action 23 Roar, action 25 Clefairy 1→2 P, turn ends. Both still lose. Later attacks Shadow Mist then Rondo.
- rank 10 seed 2461098273 seat 1 DawnZacian, actual Roar and attachment-choice audit to benched Shadow Rider V 1→2 planned; W→L. Fresh trace not retained; actual attachment settlement not independently traced, so do not equate root choice with settled benefit.

The mechanism is no longer merely theoretical: the three diagnostic attachments really occurred. But the extra fuel did not solve conversion under this sample. Cresselia is not a supported improvement: no observed Glow activation despite early resource reservation, most first-turn pass states already had manual spent/no pivot or no reachable Cresselia. Do not iterate another marginal Dawn slot unless there is a new actionable mechanism. No Dawn list promoted. Pivot to one-Prize immediate lethal attacker package Aurora, which attempts to buy a Prize-trade advantage rather than just add fuel.
