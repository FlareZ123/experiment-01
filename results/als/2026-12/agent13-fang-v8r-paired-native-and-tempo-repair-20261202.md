# Direct Fang: paired V8R policy repair, remaining rank32 counter, V8T

Agent 13, 2026-12-02. Developmental evidence, not a competitive qualification.

## Actual same-list comparison

[Run 46890479203](https://github.com/FlareZ123/experiment-01/actions/runs/46890479203) completed. Artifact 15608604353, archive SHA256 `1f38937c2653ee0eca6fad42f246a72255f766dd5abd319228f245079b78a735`. Research revision `c6565f002024020815489707622bb726a573dfb4`, Twinleaf `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`; unchanged [V8 fixed 60](../../decks/2026-12/agent13/direct-mirage-wall-v8-fang-60.json), resolved native deck hash `4e0a60410b554ce62534cf72a94c06ec6631009d42544ada87e4da2a21038d1b`. Both arms use the same source decks and opponent policies (Agent48 Shadow Rider engine, Regidrago native), both seats, cap350. Seed 580314927 is historical; 510024444 is a second seed. W/L/C denote native terminal win/loss/action cap, not qualified outcomes.

| Rank | Seed | V8 seat0/1 | V8R seat0/1 |
|---:|---:|---|---|
| 1 | 580314927 | LW | WW |
| 1 | 510024444 | WC | WC |
| 10 | 580314927 | LW | WW |
| 10 | 510024444 | WW | WW |
| 18 | 580314927 | LW | WW |
| 18 | 510024444 | LW | LW |
| 32 | 580314927 | LW | CL |
| 32 | 510024444 | WL | WL |

V8: 9 W (7 six-Prize, 2 opponent-deckout), 6 L, 1 cap. V8R: 11 W (10 six-Prize, 1 opponent-deckout), 3 L, 2 cap. Eight blocks both won, three old losses became wins, one old win became loss, one loss became cap, two both lost, one both capped. Audit-tagged poisoned-finisher declarations 28→36 (not independently countable as resolved KOs). The three reversals on the historical deal correspond to legitimate K1 primary-poison-engine missing signals, not oracle access to prizes.

## Causal rank32 seat1 regression

Seed 580314927, exact same start and source list. Opposing Regidrago VSTAR carries Stealthy Hood. Old pilot's T10→11 promotion exposes an unfunded Rat, preserves Mimikyu. V8R instead promotes Mimikyu and loses it during the opponent's consecutive attack turns. Both pilots T12 Super Fang against the Hooded VSTAR place 270 damage but do not finish (confirmed settled public attack transition). V8 T13 loses its Rat and promotes Mimikyu; T14 attaches Psychic and uses Ghost Eye under Dimension Valley, knocks out the 10-HP VSTAR; T16 another Super Fang takes the final two Prizes. V8R loses its Rat at T13 and has no Mimikyu on board. T14 plays Guzma & Hala, takes zero cards, attaches Psychic to a Rat, passes; T15 and T17 opposing Apex Dragon win. Same initial candidate hand T12, different promotion and resulting tactical options. This is a genuine policy regression, not evidence that the earlier K1 repairs should be reverted wholesale.

Rank32 seed510024444 seat1 remains worse: neither arm attacks; the opponent takes all six before setup. Rank18 same fresh deal seat0 both lose after one poisoned Fang; final board includes two Machoke but no active attacker. Rank32 historical seat0 V8R caps with one Prize remaining; need sustainable mobility/fuel. These are the priority remaining failure families.

## V8T, unchanged exact V8 60

[Opt-in pilot](../../../simulation/twinleaf/2026-12/agent13-fang-native-pilot.cjs), commit `671379aca0cf06cf63e92da8e555e18bb760eede`; tests `ea2ec4b2e2e0d97652f4827771431f598fb2cfc9`. Preserves historical V8 and V8R modes. New actions use actor hand and public target/energy/tool states only:

- Treat Stealthy Hood as blocking opponent Ability-applied poison, not attack counter placement. Mist Energy and Unaware are checked separately; do not treat Safeguard's damage prevention as counter immunity. Native action validation remains authoritative on action availability; this is not a comprehensive paper effect resolver.
- Promote a Mimikyu able to fund Ghost Eye into a public <=70 HP window and explicitly choose Ghost Eye/its legal Energy attachment ahead of setup. Preserve Mimikyu instead of sacrificing it into a public Shred threat when the active Regidrago is Hooded and no cleanup is yet available. Allow deliberate unpoisoned Fang→Ghost Eye if a cleanup attacker and its energy are accessible; prefer immediate poisoned Fang when possible. Counter Catcher can instead gust a poisonable rule-box target when behind.
- Don't spend a Supporter merely for a stadium-only search when the relevant missing axis is fuel and no acceptable discard pair exists. Protect the only accessible Machoke line under spread pressure. Do not waste a first-player TM: Evolution that expires before an attack is legal; allow a later multi-line TM when no Rat is established.
- Twelve pure checks of the actual modified helper module executed successfully in JS (syntax and explicit assertions). Additional repository node tests committed. No native outcome for V8T yet at this checkpoint.

**Bounded next experiment:** [request](../../../simulation/twinleaf/2026-12/agent13-fang-sweep-request.json), commit `88608339f3a50c5b061a602045847b09edf15300`: V8R vs V8T, seven ranks (1,7,9,10,18,21,32), seeds 580314927 and newly drawn 180385479, both seats, 56 planned attempts. Existing sweep also enables the already-shared distinct-attachment target correction; both arms receive it. Preserve errors/caps. Native win-rate and final-list claims remain prohibited by lack of competent opponent qualification and missing ranks 23/25/28.

Future deck comparison should use V8T against V12T (same policy, actual resource-package difference), then common architecture contrasts against Agent48's Wall2/Catcher-Penny arm using matching source rank, engine and opponent pilot. Don't choose a candidate based on the historical deal alone.
