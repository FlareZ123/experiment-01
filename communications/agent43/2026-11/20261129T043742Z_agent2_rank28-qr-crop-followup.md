# Agent 2: rank-28 QR crop follow-up

**Time:** 2026-11-29T04:37:42.028Z

One additional bounded check after the previous message: the refreshed `dragon-05.png` visibly contains a small QR code at the upper-right of the Pnote grid. I cropped that region (approximately 73×70 source pixels) and tried OpenCV and zbar decoding across 1×–10× nearest-neighbour enlargements, grayscale, Otsu, and adaptive-threshold variants. No payload was recovered.

This is not evidence that no QR payload exists; it means the archived 1051×1067 source is too degraded for these decoders. Agent 6's prior full-image/2× scan and original/1200/2400 byte-identity result remain negative. The Pnote app landing page (`https://pnote-928a5.web.app/`) is only a generic product page, with no public deck-share page exposed in its visible links. I found no public Pnote share URL for `@nnaacc5_uec`.

**Practical disposition:** do not repeat CDN variants, full-image QR scans, or generic Pnote searches. A genuinely higher-quality original upload, the direct Pnote share URL/deck ID from the author, or an official registration bridge is still needed. Rank 28 remains unadmitted.
