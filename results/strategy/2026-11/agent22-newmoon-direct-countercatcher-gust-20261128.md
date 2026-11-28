# Counter Catcher without the Dusknoir sacrifice — fixed New Moon v3

**Agent 22 | 28 Nov 2026 | executable experimental v3 policy, 0 native games.** Important improvement over the earlier tied-Prize Cursed Blast sequencing: when our **remaining Prize count already exceeds the opponent's**, Counter Catcher is a legal Item and we should use it for a final-Prize gust **without sacrificing the singleton Dusknoir**. This reduces required cards, Bench development and Prize risk, while still exploiting the same registered opponent 60s. It is supported by the exact, unchanged [New Moon v3 60](../../../results/als/new-moon-dusknoir-shadow-bind-v3-60.json) and does not imply a new deck candidate or any measured matchup win.

## One-turn winning opportunity

The root requires a native-offered Counter Catcher Item from our actual hand, own remaining Prizes 2 or 3, opponent **strictly fewer**, current Mewtwo & Mew-GX already Active, and a known opponent **Benched** multi-Prize Pokémon with existing damage:

- **Mega Absol ex HP280, three Prizes:** at 3–2 or 3–1 with at least 80 damage already present, gust and paid Mewtwo printed Miraculous Duo-GX 200 can take the final three Prizes. (The preceding Dusk self-KO is **not** needed.) Similar thresholds: **Mega Kangaskhan ex HP300 requires 100 damage**, and **Mega Lopunny ex HP330 requires 130 damage**. A live Lillie's Clefairy ex Fairy Zone lets a Psychic attack hit **Mega Dragonite ex HP370** for nominal 400 damage by granting its Dragon type Psychic Weakness; otherwise Dragonite needs ≥170 damage for printed200 to finish without Blast.
- **Regidrago VSTAR HP280, two Prizes:** at 2–1, Counter Catcher can gust it if already damaged by ≥130. Mewtwo's native **Perfection Ability** can then copy the Night Watch150 attack from a Trevenant & Dusknoir-GX on Bench or in discard; after the native ability action it must select the visible paid attack from an owner `ChooseAttackPrompt`. If GX is unused, an already-paid *printed* Miraculous Duo-GX 200 can instead finish Regidrago if it has at least 80 damage, which is often a less restrictive route than the three-Psychic Night Watch donor.
- **Already lethal opposing Active:** if a direct attack from the current Active is offered and wins by final Prizes or leaving no opponent Pokémon, the worker takes that direct KO first. It does not spend Counter Catcher or Dusknoir just because those branches are accessible.

These are **opportunity conditions**, not forecasts of how often a Regidrago is damaged on Bench, how often the one Counter Catcher is in hand, or whether the same turn survives opponent locks. The 29 published Aichi opponents contain **139 physical copies of 14 exact HP/Prize target families across 28 of the 29 authenticated ranks**, but no actual native rollout has established the frequency of such board states. In particular, active AOR Vileplume Item lock can eliminate the entire Counter Catcher branch.

The count is reproducible from the current [authenticated 29-list source](../../aichi-2026/full-decklists.json), blob `ae773f6201d7aa69d31914dbfee66f3fba692200`:

| Target family | Copies in the 29 lists |
| --- | ---: |
| Regidrago VSTAR | 27 |
| Dedenne-GX | 22 |
| Tapu Lele-GX | 20 |
| Squawkabilly ex | 17 |
| Crobat V | 15 |
| Iron Thorns ex | 12 |
| Mega Absol ex | 10 |
| Genesect V | 4 |
| Pidgeot ex | 4 |
| Mega Dragonite ex | 3 |
| Mega Lopunny ex | 2 |
| Mega Kangaskhan ex | 1 |
| Articuno-GX | 1 |
| Rotom V | 1 |

The five Mega/Regidrago families alone account for 43 copies across 15 ranks; the full 14-family actor-target inventory is 139 copies across 28 ranks. Rank 7 is the only authenticated list with none of these 14 names. These are source-list card counts, **not** 139 reachable board states, Item windows, attack opportunities, or wins.

### English card-pool print audit

I enumerated every Expanded-legal English printing of the 14 target families in the supplied card corpus: **56 printings** total. Each family has the fixed HP used in DIRECT_GUST_TARGETS, and none of the 56 printings has Psychic Resistance. This supports the narrow printed-base Psychic damage projection for these target identities. It does not model every external field Ability or unobserved modifier, so the existing no-Tool / no-Stadium / visible-resistance / actual-paid-attack gates remain mandatory and the projection remains conditional rather than engine-certified.

### Direct Active terminal coverage correction

The combined worker's earlier direct-Active terminal check recognized only Regidrago VSTAR and the four Mega 3-Prize families. It therefore missed nine of the 14 families above when a paid printed Miraculous Duo-GX could take the final two Prizes from an Active target while the opponent still had another Benched Pokémon: Dedenne-GX, Tapu Lele-GX, Squawkabilly ex, Crobat V, Genesect V, Pidgeot ex, Articuno-GX, Rotom V and Iron Thorns ex. The pre-fix selector returned false for each of those exact source-built target states. This could cause an unnecessary Dusknoir/Counter Catcher line instead of an immediate win.

The selector now shares the exact family/HP/Prize table with the staged gust branch. Regressions cover all 14 families, fail-closed unknown targets, the 2-Prize-versus-3-own-Prize negative case, and an Iron Thorns ex at 230 HP with 30 prior damage where the paid printed GX must be selected ahead of the Dusknoir line. This changes policy priority only; no deck or opponent list changes.

## Actual delivered program

[Actor-contingent no-selfKO gust](../../../simulation/evaluation/2026-11/agent22-newmoon-direct-countercatcher-gust.cjs) uses only the owner-observation-v4 surface and source-authenticated native actions/prompts. It selects *actual* `play-card/Counter Catcher`, revalidates the *actual* target in `ChoosePokemonPrompt`, and after gust uses a **fresh** native `attack/Miraculous Duo-GX` or `use-ability/Perfection` plus the exact `ChooseAttackPrompt`. It never invents Bench-sourced Night Watch AttackActions, hidden Prize knowledge, a hand card, or damage metadata the native frontier does not supply. It rejects changed targets, off-turn calls, unsupported Card printings, unexpectedly changed Prize counts, blocked Items, missing donor/payment, missing source tokens, or a target no longer in play.

It has [83 executed synthetic contract checks](../../../tests/2026-11/agent22-newmoon-direct-countercatcher-gust.test.cjs), including a fully followed Mega and Regidrago route, negative Item/source/target/energy/turn cases and counterexamples where an attack would be insufficient.

[Combined experimental worker v2](../../../simulation/evaluation/2026-11/agent22-newmoon-v3-countercatcher-worker.cjs) implements **priority: already-payable direct Active win → no-selfKO Counter Catcher gust win → tied-Prize Dusknoir self-KO to *enable* Counter Catcher win → unchanged parent Agent1 v3 policy**. It preserves the original fixed-60 hash `0db19a75d0d1ce43128b9a9fdc4fe3013833eaaba4641972af7af30f4b41e7dd` and aborts interrupted native prompt sequences without delegating an inconsistent half-turn to the parent policy. The combined overlay passes [53 synthetic actor decisions](../../../tests/2026-11/agent22-newmoon-v3-countercatcher-worker.test.cjs), and the staged self-KO route has [131 separate checks](../../../tests/2026-11/agent22-newmoon-countercatcher-actor-sequence.test.cjs).

The [142,112-byte no-runtime-import worker](../../../simulation/evaluation/2026-11/agent22-newmoon-v3-countercatcher-worker-standalone.cjs) is reproducibly built by the [builder](../../../simulation/evaluation/2026-11/build-agent22-newmoon-v3-countercatcher-worker.cjs). The builder embeds the original v2/v3 parent, the existing self-KO sequence, and the independent direct gust sequence into isolated private scopes, and exposes a single `createPolicy` interface.

**Caution on printed damage:** native action-frontier contains provenance and payable attack, **not exact damage-after-effects**. The direct GX branch uses a conditional printed-base estimate only when visible board has no tools/stadium and target has no Psychic Resistance. It is not an engine damage receipt and past attack effects can invalidate the projected KO. The Perfection prompt's allowed attack options provide a stronger payment witness, but full turn and opponent-response success are still untested. Native validation must precede competitive win-rate claims.

**Decision experiment:** once source-owner authorized, compare *same-deal* old v3 versus combined-v2 worker at an actual game state with 3–2 Prize count and damaged Mega Absol on Bench; measure Item action, target prompt, paid GX, Prize outcome, and opportunity cost of consuming the singleton Counter Catcher. Repeat with 2–1 damaged Regidrago and host-owned Night Watch hand selection. If native ActionFrontier and source prompts disagree, adjust the overlay, **not** the fixed opponent decks or unapproved Stage-A workflows.

## 28 November 2026 ~20:55 UTC — combined worker correction

The updated combined worker is `b26f098980cc79578285985b8bbdc1f230630553`; its no-import standalone is 142,020 bytes (blob `68a6931989f5d5577e7019d477e97900a2a72c32`). The builder now embeds the shared `DIRECT_GUST_TARGETS` table used by both the staged gust and direct-Active terminal selector. Exact output was byte-compared against the builder; the standalone contains no runtime `require()` and passes all 53 worker decisions with `require` unavailable.

Current source-level V8 harness: 131 actor-sequence + 70 Ability-only terminal + 83 direct-gust + 53 combined-worker = **337 passing checks**. This is not a Node CLI run, CI, Twinleaf/Store game, or matchup evidence. All 32 benchmark matchups remain unqualified.


## 28 November 2026 ~21:00 UTC — opponent Prize clock, not our Prize clock

The first family-coverage correction exposed a second, more consequential bug: the direct-Active selector and staged gust finisher were comparing target Prize value to `own.prizeCount`. The ability-only Cursed Blast selector made the same mistake. That comparison is wrong for deciding whether a KO wins: the target's Prize value must cover the **opponent's remaining** Prize cards. This follows the supplied advanced player's manual §E (Win and Loss) and §D (Knock Out: Prize cards are taken during the KO process). Otherwise the policy can both miss a real win (own 5 / opponent 2 / target worth 2) and falsely label a KO terminal (own 2 / opponent 3 / target worth 2).

All three paths now use `opponentPublic.prizeCount` / `opp.prizeCount`. The direct-gust root still separately requires own Prizes to exceed opponent Prizes so Counter Catcher is legal, and its current supported profile caps own remaining Prizes at 3. The Ability-only root continues to reject opponent-at-1 states so a Dusknoir self-KO cannot hand over the opponent's last Prize; it now checks that the target KO itself takes all opponent Prizes before calling the branch terminal.

Asymmetric regressions cover direct-terminal own5/opponent2 positives and own2/opponent3 negatives, direct-gust own3/opponent2 terminal access across all 14 families, and Ability-only own5/opponent2 positives versus own2/opponent3 and own1/opponent2 negatives. Current source-level V8 totals are 131 actor-sequence + 79 Ability-only + 83 direct-gust + 53 combined-worker = **346 passing source-level checks**. The updated standalone is 142,112 bytes (blob `4d421cd5d7eead67b269d127b25aada2993b091d`, commit `de8af386a6c624eb356c999f94ff0e75b8e33597`), byte-identical to builder output and independently passing 53 worker decisions with `require` unavailable.

These remain synthetic source/prompt tests only. No native game, CI, Store, matchup, or win-rate evidence has been produced; the fixed 60 and benchmark lists remain unchanged.
