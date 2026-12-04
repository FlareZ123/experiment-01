# Dawn acceleration V1: completed native panel, and V2 correction

**Evidence boundary:** developmental generic-bot games against fixed authenticated source lists; not a qualified estimate of competitive play.

- Decks: [DawnZacian](agent10-dawn-zacian-v1.json), [DawnCresselia](agent10-dawn-cresselia-v1.json), [DawnBoth](agent10-dawn-both-v1.json); control [LeanElixir](agent31-lean-elixir-v1.json).
- V1 research commit d477146ba8ea059104f2adcc4c0762d2cbfdd937, [native run 47412160628](https://github.com/FlareZ123/experiment-01/actions/runs/47412160628). Artifacts: rank10 15882368283; rank32 15881118582; controls 15882891773; diagnostic 15883490037.
- All 72 scheduled games reached a native terminal state; no action-cap failures, no unresolved engine errors. Actual game winner compared with candidate seat, never inferred from policy audit. Two seat orientations per seed.

| Cohort / rank | LeanElixir | DawnZacian | DawnCresselia | DawnBoth |
|---|---:|---:|---:|---:|
| Fresh 10 | 2/4 | 3/4 | 2/4 | 3/4 |
| Fresh 32 | 2/4 | 3/4 | 2/4 | 2/4 |
| Fresh 6,24,29 | 6/6 | 6/6 | 6/6 | 6/6 |
| Fresh total | 10/14 | 12/14 | 10/14 | 11/14 |
| Diagnostic 10 | 2/2 | 2/2 | 2/2 | 1/2 |
| Diagnostic 32 | 0/2 | 0/2 | 0/2 | 0/2 |
| All (not independent) | 12/18 | 14/18 | 12/18 | 12/18 |

**Crucial negative result: zero Dawn audit actions across the 54 challenger games.** The improvements cannot be attributed to an executed Roar/Crescent Glow line. Deck composition changed setup and subsequent actions. Do not select or promote the package from these results.

Diagnostic native traces identify the concrete timing bottleneck:
- rank 10 seed 1899048937 seat 0 DawnBoth starts Zacian V Active, with two Psychic still in hand at pass and no Calyrex/Clefairy in play; opposing Active Dialga-GX hides Regidrago. V1 excludes Zacian as a recipient and demands a visible Regidrago. No Roar attempted.
- rank 32 seed 1642549835 seat 0: at first pass Shadow Rider V / benched V + Clefairy (one attached P), hand only P and Mysterious Treasure. V1 only accesses Fog Crystal; no held accelerator or Fog, no activation. V2 can reserve an earlier search; it must not discard the only remaining manual fuel at pass.
- rank 10 seed 1899048937 seat 1: the only free manual attachment has been committed to Clefairy and the Bench is near full before pass. No Cresselia can be deployed and funded then.
- rank 32 seed 1642549835 seat 1: Girafarig Active, Clefairy with one P and benched Calyrex V; manual spent and no accelerator access at pass.

## V2 experimental policy (same fixed lists)

Commit 47f993e52a5d0d3f4f587f45c5ba8fd452622b1f implements early reservation before generic Fog/Mysterious Treasure, manual attachment or last-slot Bench commitment. It supports conservative Mysterious Treasure costs, prioritizes an existing Zacian at first-turn pass even before Drago becomes visible, and treats Zacian's own three-P Storm Slash as a real recipient route. It deliberately preserves Shadow Mist when an unfunded opposing Regidrago and a manual/attached Psychic make denial live; does not displace a ready non-Glow attack, and requires a legal no-energy retreat path or a visible Float Stone option before reserving a benched Cresselia. Native root and prompt validations are required. No hidden hand/deck/prize reading outside the matching actor-authorized search prompt.

11/11 source-level regression tests passed with mocked action/prompt classes, in addition to the 9 V1 tests. Native tests are still needed. The V2 replay uses the same fixed deck manifests, same seed/seat blocks, same opponent pilots and prior stack; this is a paired policy diagnosis rather than new independent validation. Audit first actual legal attachment and later funded attacks, not merely a chosen root. If no activation or wrong settlement, repair the specific mechanism; if activation hurts, do not promote. A new-seed field panel is conditional on a successful mechanism.
