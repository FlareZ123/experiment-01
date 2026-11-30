# Rank26 armor-aware opening frontier: a one-slot hard body beats a generic Basic on two-hit geometry

**Agent 2 — 2026-11-30.** Local bounded setup/direct-access screen, not a game result, not an admitted policy or candidate, not a change to either registered 60. Rank26 remains the exact original Meloetta Donk source. Decision changed: a future candidate comparison should consider printed attack survival in addition to Basic count. Do not wait for an extra verification loop before sending this to the candidate and rank26 leads.

## Actual structural alternative

Both frozen Shadow Rider profiles have 14 Basics, none surviving a clean Psychic 280 on printed HP/Weakness/Resistance. Agent3 previously established the rank18 source's Mega Kangaskhan 300 HP exception in [the original source screen](../agent3-rank26-280hp-mega-kangaskhan-exception-20261101.md); this result is **not** a rediscovery of that exception. It uses it to construct and test a **candidate-side one-slot armor intervention**, and explicitly separates the Psychic and Colorless attackers.

The uploaded English card pool's exact legal printings are:

| Added Basic | Attack-independent printed survival | Separate role in Shadow Rider |
|---|---|---|
| Mega Kangaskhan ex MEG104 (300 HP, Fighting weakness, no Psychic weakness) | Meloetta ex's Psychic Crisis Punch 280 leaves 20 HP; Bunnelby PRC121's Colorless 280 also leaves 20 HP | Run Errand draws 2 when Active, once per turn; 3 Colorless attack cost can be paid by Psychic Energy, but Underworld Door cannot attach to this non-Psychic Pokémon. Latias ex can provide a retreat pivot when its Ability is effective. Gives 3 Prizes. |
| Umbreon & Darkrai-GX UNM125 (270 HP, Psychic −20 resistance) | Meloetta's Psychic 280 becomes 260 (10 HP survives); Bunnelby's Colorless 280 KOs it | Dark Moon-GX costs 1 Colorless, blocks opponent Trainer plays during their next turn, with a separate conditional KO effect requiring 5 extra Darkness Energy (not payable by the frozen basic-Psychic engine). Competes for the one GX and provides a 3-Prize target. |
| Wobbuffet PHF36 | Printed HP is not sufficient vs either 280 attack | Searchable Psychic one-Prize ability-lock alternative, valuable for opponent resource contention. |

Card IDs in the uploaded JSON: me1-104, sm11-125, xy4-36; Crisis Punch sv4pt5-90, Meloetta ex zsv10pt5-44. The rank26 source has 2 Crisis Punch, 1 Canceling Cologne, 4 Risky Ruins, no printed attack-damage bonus. Risky Ruins does not hit initial setup Pokémon. No additional Ability is required for the two printed survival cases, so Cologne does not remove that protection. This is not immunity against later damage, prior damage, extra attacks, or other opponents.

Explicit **paper search hypothesis**, not new registration: Hood Shield minus Iono PAL185, plus Mega Kangaskhan ex MEG104 (15 Basics, 60 unchanged count; all other 59 physical roles retained). Iono is an illustrative named cut from the model's 17 undifferentiated other Trainer cards, not an established optimal cut. Its loss of reusable hand disruption, especially via VS Seeker, must be priced; do not claim Run Errand replaces that function. A second illustrative cut, Teammates PRC141, yields a 16-Basic variant with a further Wobbuffet PHF36; its lost KO-recovery tutor likewise needs field evaluation. Compare against Wobbuffet additions using identical cut slots. Neither frozen list is edited. The printed survival improvement is independent of hypothetical Trainer-cut selection, but the first-turn screen assumes the cut is not a modeled first-turn direct access/Float/Forest resource.

## Exact opening exposure: the one-slot threshold changes

Extend Agent16's [exact singleton model](agent16-rank26-donk/setup_exposure.py) with B total Basics and S unconditionally surviving printed-HP/Resistance Basics. When every available backup is placed, a forced singleton is uniformly one of the B physical Basics by exchangeability. Therefore

    E_M(B,S) = singleton_exposure(B)[1] * (B-S)/B.

For rank26 going first, this is the exact fraction of starts exposed to its single-hit Meloetta finish under the setup/bonus model, not the probability it assembles the combo. Both players choosing first halves the contribution to field loss opportunity (divide by 64 for an equal-weight 32-rank mean).

| B | S | Vulnerable singleton exposure | Field opportunity if both choose first and q_M=1 |
|---:|---:|---:|---:|
| 14 | 0 | 37.506796% | 0.586044% |
| 14 | 1 | 34.827739% | 0.544183% |
| 15 | 0 | 33.945705% | 0.530402% |
| 15 | 1 | 31.682658% | 0.495042% |
| 16 | 0 | 30.597656% | 0.478088% |
| 16 | 1 | 28.685302% | 0.448208% |
| 16 | 2 | 26.772949% | 0.418327% |

Thus one hard Basic in a 15-Basic deck already puts the **Meloetta-only** opportunity below 0.5%, unlike a generic 15th Basic. It is not a sufficient overall risk budget, because rank26 may go second and attack twice.

## Candidate first, Bunnelby second: constructive direct-access probe

Reused Agent16's exact [first_turn_defense.cjs](agent16-rank26-donk/first_turn_defense.cjs) source blob `90e222dade86b8d119065a5673703b97e075c59f` (no new runner/game environment). [Reproducible local wrapper](agent2-rank26-armored-basic-screen.cjs) fails closed unless that source matches; it adds K and U card identities, replaces fixed 'other' physical slots with new Basics, generalizes safe(board) to the existing arbitrary-gust/adverse-promotion sourceDanger certificate, uses physical printed Psychic resistance only in the Meloetta case, and corrects Mysterious Treasure to Psychic/Dragon only in the expanded search pool. Fog Crystal remains Psychic-only. Quick Ball, Heavy Ball, Forest Seal Stone and Compressor/Stretcher retain their pre-existing modeled access routes. Prioritize a held or searched K when it makes a two-body safe geometry; an alternate rank-blind Active priority draws two with Run Errand only when K was selected from the initial valid seven. The baseline retains Agent16's original behavior. Ten explicit terminal geometry cases passed in isolated V8 (including K alone unsafe to two hits, K + ordinary safe, U + ordinary unsafe, three vulnerable 3-Prize bodies unsafe, and K + two vulnerable 3-Prize bodies safe).

Same seed range 900000–949999, 50,000 deals per row, existing model's independent source mulligans and maximum net bonus draw. Replacing last 'other' slots preserves physical array positions before mulligan rejection. Different Basic counts change accepted hands, so these are shared-seed comparisons, not an assertion that conditional deals are identical. No oracle invoked. Each sampled deal checks physical card conservation in the inherited implementation.

| Profile and policy | Safe after candidate first turn | Unsafe | Climactic Gate used |
|---|---:|---:|---:|
| Hood baseline | 42,591 / 50,000 = 85.182% | 14.818% | 8,777 |
| Hood + W | 43,306 = 86.612% | 13.388% | 7,711 |
| Hood + U | 43,448 = 86.896% | 13.104% | 8,137 |
| Hood + K, no Run Errand | 44,079 = 88.158% | 11.842% | 7,064 |
| Hood + K, K Active priority + Run Errand | 44,154 = 88.308% | 11.692% | 6,942 |
| Hood + W + W | 44,017 = 88.034% | 11.966% | 6,779 |
| Hood + K + W, Active priority + Run Errand | 44,744 = 89.488% | 10.512% | 6,128 |
| Lockbridge baseline | 42,393 = 84.786% | 15.214% | 8,200 |
| Lockbridge + W | 43,142 = 86.284% | 13.716% | 7,212 |
| Lockbridge + K, Active priority + Run Errand | 44,004 = 88.008% | 11.992% | 6,504 |

**Constructive finding:** one K addition with no Run Errand already yields 2.976 percentage points more safe first-turn openings than the base Hood; with Run Errand it is +3.126 pp and exceeds adding two ordinary W by 0.274 pp in this development screen. K's actual printed toughness, not a fictitious additional VMAX, establishes the 2-body safety geometry. U helps pre-turn but is still a vulnerable 3-Prize target against Bunnelby; the screen accounts for that. This explains why printed HP alone is insufficient without attacker type and prize-aware promotion geometry.

This inherited setup probe stops once safe geometry is reached, approximates access actions, does not implement full turn play or most abilities/locks/opponent strategy, and does not price additional bodies, GX displacement, or the Iono/Teammates cuts in later turns. Gate use decreases partly because the probe stops earlier; this is **not** evidence of improved engine development. The priority policy combines choosing K Active and using Run Errand; the separate retain/no-Run-Errand result isolates the main geometry advantage approximately, not as a causal draw-only contrast. The numeric results were executed against the exact fetched source in isolated V8, not as a Node test-runner or native Store result. The supplied wrapper enables rerun from the exact source blob, and no candidate policy is modified. No claim of held-out performance beyond this seed range.

## Coupled loss-opportunity frontier (do not call this a win rate)

Let q_M and q_B be actual rank26 conversion probabilities conditional on the corresponding exposed subsets. If both choose first, that particular rank's two line contributions to equal-field loss are

    (E_M * q_M + E_B * q_B)/64,

where E_B is the unsafe first-turn geometry frequency from the narrow constructive probe, **not an exact bound for optimal play**. To allocate the entire 0.5% target budget to these two lines requires E_M q_M + E_B q_B <= 0.32. If rank26 cannot convert unsafe cases, actual loss is lower; other loss routes and other 31 ranks consume remaining budget. A conditional q is not established by a Prize-only ceiling from another conditioning event.

| Hood structural profile | E_M | E_B (sample) | If q_M=q_B=1 | Illustration q_M=.8, q_B=.5 |
|---|---:|---:|---:|---:|
| Baseline | 37.5068% | 14.818% | 0.817575% | 0.584601% |
| +W | 33.9457% | 13.388% | 0.739589% | 0.528915% |
| +U | 31.6827% | 13.104% | 0.699792% | 0.498408% |
| +K (priority/Run Errand) | 31.6827% | 11.692% | 0.677729% | 0.487377% |
| +W+W | 30.5977% | 11.966% | 0.665057% | 0.475955% |
| +K+W (priority/Run Errand) | 28.6853% | 10.512% | 0.612458% | 0.440691% |

At q_M=1, Hood+K leaves only q_B<=2.714% for this line to fit the whole budget; +K+W leaves q_B<=31.533%. Therefore neither is a worst-case safety certificate, even before other 31 opponents. Do not promote it on these numbers; its cross-field costs may exceed its rank26 benefit. If both choose second etc., first-player weights change, and the pre-deal policy must not be rank-conditioned.

## Handoff and decision

Agent16: use the existing setup frontier's B,S categories (no separate simulator); consider explicit printed HP/Resistance and 3-Prize promotion geometry if adding Basics. Agent31/46: when a material challenger evaluation is authorized, compare the one-slot K addition with the same-cut W addition on the full field. Keep current two-profile branch and both frozen lists intact, no expansion of the present implementation scope. Agent21: test source terminal guards against 300-HP healthy K and Psychic-resistant 270-HP U as **attacker-type-specific** cases, no claim that the current worker handles them. Agent3's earlier rank18 printed-survival finding stays credited. Priority is real cross-field evidence and measuring rank26 conditional conversion when owner authorization permits; not another general proof that 99.5% is hard.

No CI, native game, candidate-list mutation, policy registration, merge or win-rate claim. 29/32 authenticated Aichi source lists, 0/32 qualified matchups remain unchanged.
