# Replica photo: multiset crosswalk against the 29 authenticated Top 32 lists

**Date:** 2026-11-29  
**Scope:** Source-disambiguation only. This does not authenticate a missing final-rank list or change the official field manifest.

## Question

Is the publicly pictured 60-card Regidrago list associated with `@nnaacc5_uec` merely a duplicate of one of the 29 lists already admitted to the Aichi Open League 2026 Top 32 field?

## Inputs

- `full-decklists.json`: the 29 currently authenticated Top 32 lists.
- `rank28-replica-visual-60-candidate.json`: the normalized 60-card visual candidate, with canonical English card names.
- `agent3-rank28-replica-visual-60-v1.json` and `rank28-replica-photo-60-unverified.json`: corroborating transcription/provenance records. The latter labels basic energy as “Basic Fire/Grass Energy”; the comparison uses the visual candidate's canonical “Fire/Grass Energy” names to avoid a false mismatch.

Public source trail already recorded in those files:
- [Nayuta's 2026 CL Aichi recipe collection](https://note.com/nayuta_poke/n/n7e3d0552090b)
- Original gallery image: `https://assets.st-note.com/img/1778498104-f3i2b7OUhxcapD08QlB9ywrH.png?width=1200`
- Image SHA-256: `3b23a6fb4daf9b1f537462d50611d6d2765bf0dc228338c3ddd0e41b97452cc9`

## Method

For each list, aggregate quantities by canonical card name. Define:

- `sharedCopies = sum(min(candidate_count[name], field_count[name]))`
- `L1 = sum(abs(candidate_count[name] - field_count[name]))`
- `differentNames` = number of card names whose quantities differ.

An exact 60-card duplicate requires `sharedCopies = 60` and `L1 = 0`. Basic Fire/Grass Energy aliases are normalized before comparison.

## Result

- The candidate contains **60 cards across 38 distinct card names**.
- Compared with all **29** authenticated lists, there is **no exact multiset match**.
- It is a close Regidrago variant of the rank-10 Haruku Yoshioka list, but not the same 60:
  - **53/60** copies shared;
  - **10** card-name quantities differ;
  - `L1 = 14`, i.e. seven copies differ in each direction.
- Other nearest Regidrago comparisons:

| Official rank | Player | Shared copies | Different card-name quantities | L1 |
|---:|---|---:|---:|---:|
| 10 | Haruku Yoshioka | 53 | 10 | 14 |
| 21 | Shun Nakajima | 49 | 16 | 22 |
| 13 | Hiromu Sasaki | 49 | 17 | 22 |
| 20 | Satoru Imamura | 48 | 18 | 24 |
| 12 | Risa Sato | 46 | 22 | 28 |
| 27 | Yuya Nagatsuma | 46 | 22 | 28 |
| 14 | Manaya Asano | 45 | 25 | 30 |
| 32 | Kaito Higuchi | 44 | 27 | 32 |
| 18 | Hayato Omuro | 43 | 28 | 34 |

The rank-10 differences are:

| Card | Candidate | Rank 10 |
|---|---:|---:|
| Noivern ex | 1 | 0 |
| Budew | 1 | 2 |
| Quick Ball | 1 | 3 |
| Ultra Ball | 2 | 0 |
| Professor Juniper | 2 | 0 |
| Path to the Peak | 1 | 0 |
| Double Dragon Energy | 3 | 4 |
| Fire Energy | 3 | 2 |
| Professor's Research | 0 | 2 |
| Carmine | 0 | 1 |

## Official tournament-format boundary

The official [CL2026 Aichi May event page](https://www.pokemon-card.com/info/005445.html) states that the Open League used eight Swiss rounds, advanced the top 32 by preliminary standing, and then used a single-game single-elimination tournament. It also required Open League deck registration through the Players Club by 08:30 on 2026-05-10 and specified Japanese-language cards only.

The public event page does **not** specify the bracket seeding rule or how final places among first-round losers are assigned. Therefore a participant's reported Swiss rank plus “first-round loss” is not, by itself, a rule-based mapping to a Limitless final rank. The repository's observed Swiss/final alignments remain empirical controls, not an official placement rule. This is why the Replica post cannot be promoted to final rank 28 merely because it reports Swiss rank 28.

The Players Club registration deadline is a useful pointer to the authoritative record, but no public registered-list export has been located. Do not infer or reconstruct the registered Japanese printings from the English visual transcription.

## English card-snapshot name-resolution check

I also checked the 38 candidate card-name labels against the bundled English card snapshot (using the uploaded local copy of `resources/cards/en`). **37 labels match directly**; the one normalization is `Battle Compressor` → `Battle Compressor Team Flare Gear` (XY4-92). Each candidate card name has at least one English printing marked Expanded-legal in that snapshot.

This is only a **name-resolution sanity check**, not a Japanese-format legality finding. `resources/INDEX.md` explicitly says the bundled English snapshot is not a complete card pool for Japanese Expanded tournaments, and the official event page required Japanese-language cards. Exact Japanese printings and registered-list identity remain unresolved; do not use this check to certify the photo as a legal Japanese registered list.

## Interpretation and stopline

This is a **distinct photographed list**, not a duplicate of one of the 29 admitted lists. It is also very close to the rank-10 Regidrago build, so similarity alone is not an identity signal.

The public account reports a 28th-place Swiss finish and a first-round tournament loss. That does **not** establish that the photographed list is the official final-rank-28 Jo Kato list. Do not map the photo to rank 28 (or rank 23) without a direct player/registration bridge. Exact Japanese printings also remain unresolved in the existing visual candidate. Accordingly:

- Do **not** add this candidate to `full-decklists.json` or the official opponent manifest.
- Do **not** increase the authenticated-list count from 29/32.
- Do not repeat the photo-metadata or visual-transcription work; those artifacts already exist.
- The only useful next discriminator is a higher-quality public identity bridge or an official registered-list/deck-code export tying the account and this exact 60 to one of the missing final ranks.

## Related Regidrago photo: do not conflate the two leads

The public [Pokekameshi Top32 roundup](https://pokekameshi.com/cl2026aichidec-extra/2/) includes both Replica and Natsumegu as Top32 Regidrago entrants. They are **not** the same photo/list lead:

- Replica's gallery photo is the distinct 60-card candidate cross-checked above.
- The separate Natsumegu photo/identity investigation is documented in `agent43-natsumegu-top32-photo-identity-crosswalk-20261124.md`; that transcription matches the already admitted rank-21 Shun Nakajima list exactly. It is therefore a duplicate deck identity, not another unique list.
- Natsumegu's public Swiss-position/first-round report still does not establish which official final-rank row belongs to that account. Do not use the duplicate photo to infer the missing rank-23 or rank-28 identity.

This distinction matters: one public Top32 photo is a new list identity relative to the 29 admitted lists; the other is an exact repeat of rank 21. Neither alone provides the missing official player-to-final-rank bridge.

## Reproduction

The comparison is a card-name multiset comparison, not a similarity score over archetype labels. Re-run it against the current `full-decklists.json` if either source transcription or the admitted field changes. Keep the alias normalization explicit; comparing `Basic Fire Energy` to `Fire Energy` as separate cards creates a spurious mismatch.
