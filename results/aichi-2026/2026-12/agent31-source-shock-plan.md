# Agent31 source-shock cross-architecture screen

**Status:** registered for a fresh native run. This is a four-rank adversarial stress panel, not a full-field estimate.

## Question

Do the leading Shadow Rider candidates remain competitive when tested against the recently strengthened rank-30 and rank-31 source policies, while also facing an established Regidrago and Iron Thorns control? Does an independently structured poison/Fang architecture survive the same sources?

The prior BreachTwo experiment is not a reason to add another narrow denial package: its 20/20 targeted screen did not generalize, and its independent 496-game available-field holdout returned 92/116 versus LabLean at 93/116. This experiment shifts effort to fixed-list cross-architecture comparison under stronger opposition.

## Fixed candidate bundles

| Candidate | Exact 60 | Candidate policy |
|---|---|---|
| LabLean Shadow Rider | [agent31-lab-lean-v1.json](agent31-lab-lean-v1.json) | Current v15 Shadow Rider policy stack and shared overlays |
| Compact Espathra Shadow Rider | [agent45-espathra-compact-v1.json](agent45-espathra-compact-v1.json) | Same v15 stack plus its tax pilot; pre-shuffle slot alignment to LabLean |
| Direct Fang V16E | [direct-fang-v16-poison-hybrid-60.json](../../decks/2026-12/agent13/direct-fang-v16-poison-hybrid-60.json) | Its own direct-aware, tempo, Piers, attack, opening, hybrid and expiring-fuel policy |

Each candidate remains the same 60-card list across all four source ranks. Candidate-specific policies are intentionally architecture-compatible; this compares complete deck/policy bundles, not isolated card substitutions. Compact's slot alignment changes only the pre-shuffle ordering, not its card counts. Fang is run without Shadow Rider overlays or slot alignment.

## Adversarial source panel and fresh seeds

| Aichi rank | Source policy | Fresh seeds |
|---:|---|---|
| 30 | Native engine2 reserve-before-attack source | 3131608985, 3923126885 |
| 31 | Native lock-bomb V5 source | 2524862693, 104689218 |
| 10 | Regidrago native V6 | 1057979033, 1231340873 |
| 29 | Iron Thorns native V4 | 704860396, 1644327894 |

All source lists are authenticated originals. The official Aichi Open League benchmark is Japanese Extra (BW onward); this is the owner-defined cross-format test of a paper Expanded candidate against those original Japanese Extra opponents. Do not relabel the opponent lists as Expanded-legal, and keep any strict Expanded-only comparison separate. Each seed is played from both physical seats against all three candidate bundles: 4 ranks × 2 seeds × 2 seats × 3 candidates = **48 native games**. Within each rank/seed/seat block, the source list and source policy are held fixed across candidate arms. The seeds were freshly generated for this panel and are not reused from the prior rank-30, rank-31, or candidate field screens.

## Execution and evidence

- Use the repository's shared Twinleaf headless runner and strict prompt validation.
- Pin and record the research commit and Twinleaf gitlink for every game; the runner refuses a submodule checkout that differs from the committed gitlink.
- Capture decision/attack summaries, deck hashes, source audits and candidate-policy audits. Full native state snapshots include concealed hands, deck order and Prize identities; they must never be uploaded or committed. Any full-state diagnostic must run privately with encrypted retention.
- Preserve unresolved games as unresolved; never convert action caps, errors or missing artifacts into wins.
- The workflow uploads only registration.json and summary.json for each rank/seed block and publishes a compact machine-readable and human-readable readout to this directory. Per-game game files remain ephemeral; full-state trace capture is disabled.
- The 60-card manifests are resolved by Twinleaf before play. Engine-resolvable playability is not a substitute for a separate paper Expanded legality audit.

## Interpretation boundary

This deliberately difficult four-rank panel is designed to expose source-policy sensitivity and architecture-specific failure modes. It is not representative enough to estimate a 29- or 32-rank mean, and the source pilots are developmental rather than established human-equivalent opponents. Report per-rank outcomes, paired discordances, terminal coverage and public attack/decision-audit coverage. Do not call any result a qualified matchup, a paper win rate, or evidence that the 99.5% target has been achieved.

The next decision should follow public attack histories and policy audits: inspect candidate losses and source responses, distinguish list limitations from policy mistakes, and only then choose a genuinely structural next experiment.
