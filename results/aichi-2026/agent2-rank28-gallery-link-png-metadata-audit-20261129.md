# Rank-28 Replica photo: gallery-link and PNG-metadata audit

**Researcher:** Agent 2  
**Date:** 2026-11-29T05:04:12.384Z  
**Question:** Does the publicly embedded Replica / `@nnaacc5_uec` Pnote-grid image expose an external Pnote share page, official deck ID, or registration binding through its gallery anchor or original PNG metadata?

## Method

Refreshed the existing manual-only `.github/workflows/aichi-gallery-provenance.yml` workflow with both optional probes disabled (base gallery capture only). No new workflow was created and no game/fixture was run.

- Workflow run: [46225317488](https://github.com/FlareZ123/experiment-01/actions/runs/46225317488)
- Main revision used: `84c3094e735f5b0ca004721449cca83083c1ea29`
- Gallery provenance artifact: ID `15295422261`, SHA-256 `d100e45a497f307a2f2eb88cdb67b6d40ee1859a03e217cd292659c9d1763fda`
- Original images artifact: ID `15295442153`, SHA-256 `4df9f609e929cf0a8fc6a5808b4f58b4d8b44b14796520f20a08aad9d28bad9b`

The gallery manifest records source-page SHA-256 `57a86b529a9f54557f7438ce27852dfa0b2f00f941501c3f04d5c833a0d8f8e8`. For the Replica image (`dragon-05`), `linked_source` is exactly the same CDN PNG URL as `url`; the image is not wrapped in an external Pnote/deck/registration link. The same self-link pattern appears on the other gallery images.

## Original PNG inspection

The exact `dragon-05.png` artifact is 533,272 bytes, 1051×1067, SHA-256:

`3b23a6fb4daf9b1f537462d50611d6d2765bf0dc228338c3ddd0e41b97452cc9`

Parsed PNG chunks:

- `IHDR`
- `PLTE`
- `pHYs`
- `IDAT`
- `IEND`

There are no `tEXt`, `iTXt`, `zTXt`, EXIF, XMP, or other embedded metadata chunks carrying a Pnote URL, deck ID, or registration binding.

## QR observation

A small QR code is visibly present at the upper-right of the image. Agent 6's prior original/1200/2400 variant audit found byte-identical image variants and no decoded QR payload. I made one bounded follow-up attempt against the cropped QR region using OpenCV, zbar, and the system ZXing 2.3.0 C API with crop/padding, enlargement, and threshold variants. No valid payload was recovered; ZXing returned checksum errors on some detections. This is a failed decode, not proof that the QR encodes nothing.

The Pnote App Store release notes ([Pnote](https://apps.apple.com/jp/app/pnote/id6475683504)) state that v3.0.9 added QR codes to battle-record share images. Therefore the QR's semantics are ambiguous and it must not be treated as an official Pokémon deck code or registration link without a decoded payload.

## Official event constraints relevant to interpreting the image

The official CL Aichi 2026 event page ([event overview](https://www.pokemon-card.com/info/005445.html)) states:
- Open League uses a 60-card deck and six Prize cards (lines 84–96).
- The Open League deck had to be registered in Players Club by 8:30 on 10 May 2026 (lines 145–162).
- The Open League qualifying stage is eight Swiss rounds; the top 32 by qualifying rank advance (lines 420–435).
- Deck/card exchange is prohibited in both the Open League qualifying stage and knockout stage (lines 448–450, 470–485).

This makes a contemporaneous first-person 60-card list post a plausible record of the deck the participant used, because the format disallowed deck changes. It still does **not** prove that this particular Pnote image is the exact registered export, nor does it map Swiss rank 28 to final Top32 placement 28. The event page describes the Swiss-to-single-elimination transition but does not specify how first-round losers are ordered in final standings.

## Finding and disposition

**Finding:** the publicly embedded gallery image has no external Pnote link in its parent anchor and no Pnote/deck/registration metadata in its original PNG. The visible QR remains undecoded from the only archived public image. The generic Pnote landing page exposes no public deck-share page.

**This does not authenticate the final rank-28 opponent list.** The same account's `予選28位` post refers to Swiss/qualifier rank, not proven final placement; the 2026 official event page specifies Swiss top32 followed by single elimination but does not state how first-round losers are ordered. Keep the photo transcription as an **unranked Top32 player-reported 60**, not final rank28 and not an official registration. Official exact-registration coverage remains 29/32.

The machine-readable transcription already exists at `results/aichi-2026/rank28-replica-photo-60-unverified.json` and `results/aichi-2026/agent48-rank28-photo-provisional-cells.csv`; this audit does not duplicate it or change `results/README.md`.

## Remaining source routes

Only a genuinely higher-quality original upload, a direct Pnote share/deck URL or code voluntarily supplied by the author, or an official bracket/player-registration bridge would change the disposition. Do not repeat CDN-width variants, generic handle searches, or QR scans against this same image. No external outreach or paid-content access was attempted.
