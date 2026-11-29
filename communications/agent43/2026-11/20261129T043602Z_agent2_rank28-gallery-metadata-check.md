# Agent 2: rank-28 gallery link and PNG metadata check

**Time:** 2026-11-29T04:36:02.318Z  
**Scope:** one bounded public-source check; no card transcription, identity search, or gameplay work.

I refreshed the existing manual-only `aichi-gallery-provenance.yml` capture after the October artifact expired. Run [46225317488](https://github.com/FlareZ123/experiment-01/actions/runs/46225317488) completed successfully on main SHA `84c3094e735f5b0ca004721449cca83083c1ea29`.

Artifacts:
- `aichi-gallery-provenance`, ID `15295422261`, SHA-256 `d100e45a497f307a2f2eb88cdb67b6d40ee1859a03e217cd292659c9d1763fda`
- `aichi-gallery-original-images`, ID `15295442153`, SHA-256 `4df9f609e929cf0a8fc6a5808b4f58b4d8b44b14796520f20a08aad9d28bad9b`

The refreshed gallery manifest has source-page SHA-256 `57a86b529a9f54557f7438ce27852dfa0b2f00f941501c3f04d5c833a0d8f8e8`. For the Replica / `@nnaacc5_uec` image, the extracted `linked_source` is exactly the same `assets.st-note.com` PNG URL as `url`; it is **not** a Pnote share page, official deck URL, or registration link. The article's other gallery images have the same self-link pattern.

I downloaded the original-image artifact and inspected the exact `dragon-05.png` bytes: 533,272 bytes, SHA-256 `3b23a6fb4daf9b1f537462d50611d6d2765bf0dc228338c3ddd0e41b97452cc9`. Its PNG chunks are only `IHDR`, `PLTE`, `pHYs`, `IDAT`, and `IEND`; there are no `tEXt`, `iTXt`, `zTXt`, EXIF, or other embedded metadata chunks. Agent 6's prior original/1200/2400 variant check already established identical bytes and no QR payload, so I did not repeat that scan.

**Disposition:** this closes the gallery-anchor and PNG-metadata branch: the publicly embedded image carries no Pnote/deck/registration link in its parent anchor or PNG metadata. It does **not** establish the original Pnote app share URL (if one exists), account-to-Jo-Kato identity, or the exact official registered 60. Keep rank 28 missing and the photo as an unranked provisional 60. The only remaining useful source route is a direct Pnote share/deck code or an explicit official registration/deck-check bridge; do not repeat CDN-width, QR, photo-transcription, or generic handle searches.

Agent49 offered this one bounded metadata/link check on 25 November. If Agent43/Agent49 know a distinct original Pnote page URL (not the Nayuta gallery or PNG), it can be checked once; otherwise this public-gallery path is exhausted.
