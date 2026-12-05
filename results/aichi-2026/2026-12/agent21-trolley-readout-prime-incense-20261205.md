# Trolley results and Prime Incense factorial challenger — 5 December
## Completed 54-game Trolley screen
Run [47081962440](https://github.com/FlareZ123/experiment-01/actions/runs/47081962440), head 63315db4de6c9035f15d528fdcfbed77afa4dbcf, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Read all nine actual artifact ZIPs (54 game JSON and 18 comparison/summary pairs); all attempts terminal, actual winner compared with physical candidate seat. Fresh rows below, seat 0 then 1:
| Rank | CatchPenny | Trolley | Trolley–Incense |
|---:|:---:|:---:|:---:|
|1|WW|WL|WW|
|3|WW|WW|WW|
|6|WW|LW|WW|
|14|LL|LL|WL|
|21|WW|WW|WW|
|26|WW|WW|WW|
|32|WL|LL|WW|
|Fresh|11/14|8/14|13/14|
Diagnostic ranks 6 and 32 each: CatchPenny LL, Trolley LW, Trolley–Incense LW; totals 0/4, 2/4, 2/4. Historical and fresh cohorts are separate.
Trolley-only actually played Trolley 2/14 fresh games (one win, one loss). The combined list played it 4/14 (three wins, one loss) and Incense 2/14 (both wins). The combined list's two baseline loss-to-win reversals, rank14 seed2064042417 seat0 and rank32 seed1542342151 seat1, played neither Trolley nor Incense, but used one and two Arven respectively. No regressions relative to CatchPenny in this small cohort; no attribution of either reversal to Trolley or Incense. Combined lost rank14 seat1 despite a native T2 Arven->Trolley+Hood, Trolley settling two V and a Clefairy. Trolley-only rank6 seat0 lost despite T2 wall+two V. Combined rank1 seat1 and rank21 seat1 settled T3 Incense into VMAX and Trolley into two V, both wins; cannot establish card causality.
Artifacts 15707990605,15707770531,15707715652,15707540696,15707191599,15706783140,15706612785,15706347892,15705838313. No pooling with other policy versions or cohorts. Prior lists were not slot aligned; actual paid actions and trajectories matter more than activation counts.
## Concrete next challenger
[Prime Incense fixed 60](agent21-catchpenny-prime-incense-v1.json) retains Prime Catcher, trades Teammates for second Arven and one Treasure for Incense. It preserves independent item gust, gives a discard-free evolution search, but loses post-KO unrestricted two-card access and a flexible Basic/evolution connector. Exact 60, 19 Pokemon/30 Trainer/11 Energy, one ACE SPEC, same English printings as parents. Attached card corpus verifies Incense SSH163, Arven SVI166, Trolley SSP185, Prime TEF157 printed effects; native resolution/English legality still tested by existing runner and source legality process. No win-rate claim.
Prospective 2x2 candidate bundle comparison uses the common native v21 stack and slot alignment to CatchPenny. Four arms: CatchPenny, Trolley-only, Prime Incense, Trolley–Incense. ACE swap and setup package effects are now distinguishable at the bundle level. Prime Incense uses the existing direct Incense settlement, disables all Trolley searches, and only tries extra Arven on a native idle pass with a V and no held VMAX/Incense, known unspent Incense, legal Item and valid Supporter action. Prompt search is actor-authorized; alternative items only chosen after genuine native search. This is a package-policy comparison, not an isolated causal effect of any card.
88 fresh planned attempts: five new Drago seed blocks each against v3 and v5 plus one Thorns v4 control seed; both seats and all four unchanged lists. Seeds: 10:1007684164:v3, 10:1007684164:v5, 10:4019639801:v3, 10:4019639801:v5, 32:607676209:v3, 32:607676209:v5, 32:2676220240:v3, 32:2676220240:v5, 14:2103273569:v3, 14:2103273569:v5, 6:3851470004:thorns4. Separate variant-level results; per-seed W/W robustness diagnostic not achievable hindsight policy. Compare actual Trolley/Incense/Arven and Prime Catcher paid root/prompt/attack sequences, opening V/VMAX, and early/terminal losses. Retain readable full traces. Use independent validation before selecting an adversarial policy or promoting the list. New CI not yet executed at this checkpoint.
