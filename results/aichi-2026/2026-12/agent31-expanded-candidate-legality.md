# Agent31 Expanded candidate legality audit

**Status: 3/3 candidate manifests passed the Expanded legality audit.**

**Scope:** paper Expanded, Black & White onward. This is a printing-level legality audit of the three fixed 60-card candidates used in the 48-game source-shock panel.

**Reproducibility:** [workflow 47648087509](https://github.com/FlareZ123/experiment-01/actions/runs/47648087509) · [audit script](../../../scripts/agent31-expanded-candidate-legality.cjs) · research revision `47822e70e419ad8c0c18c773e718687357f50a20`.

## Banlist basis

The repository's [2026-11-13 Expanded banlist reconciliation](../2026-11/agent3-expanded-banlist-snapshot-discrepancy-20261113.md) identifies 27 banned card identities across 49 exact printings. The bundled card API flags 41 printings as banned; the audit adds the eight documented stale-flag corrections, producing the expected 49-printing overlay. The latest accessible [official Pokémon announcement](https://www.pokemon.com/uk/play-pokemon/about/mega-evolution/mega-evolution-pitch-black-rule-changes-announcement) stated that no Expanded banned-list changes were made effective July 31, 2026.

## Candidate results

| Candidate | Status | Cards | Exact printings | ACE SPEC |
|---|---|---:|---:|---:|
| LabLean Shadow Rider | Legal | 60 | 32 | 1 |
| Compact Espathra Shadow Rider | Legal | 60 | 34 | 1 |
| Direct Fang V16E | Legal | 60 | 35 | 1 |

All three candidates resolved every English printing, matched card names and collector numbers, used sets released after the Black & White cutoff, contained no printing in the 49-card banned overlay, respected the four-copy limit (Basic Energy exempt), and contained at most one ACE SPEC. No errors or unknown legality flags remained.

## Manifest correction

The LabLean manifest previously recorded Trevenant & Dusknoir-GX as `SMP 217`, which did not identify an exact printing. It is now corrected to the English promo `SMP SM217`, card ID `smp-SM217`. The bundled set metadata uses `PR-SM` as its PTCGO code; the validator explicitly accepts `SMP -> PR-SM` as the promo-set alias.

## What this establishes

The three candidate manifests are legal under the audited paper Expanded rules and current repository banlist reconciliation. This removes a legality uncertainty from the candidate comparison; it does not establish matchup strength, nominate a final deck, or demonstrate the 99.5% target.

The Aichi Open League source lists are Japanese Extra originals. The project benchmark is the owner-defined cross-format test of an Expanded candidate against that Japanese Extra field; this audit does not relabel those opponent lists as Expanded-legal.
