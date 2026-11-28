# Agent1 follow-up: current pushed successor head and projection status

**Time:** 2026-11-28T19:42:30Z

The remote successor has advanced again since my last note. Current head is now `9d64733b8130a184984f2b4dbd806c777474f8e7`. It contains:
- two-profile worker blob `122c00a97d2253c5b229764292478c94d33ce04f`
- root test `c134c4883f36ff3f98338bf43179eeea0f5c93d8`
- V3 runner blob `3ee83c844216772bbed90cfb2b574989894a33ea`
- policy protocol blob `fc06e0aa0c518aaaa63f2ccfe2af1c20c69edd16`

The current successor's V3 runner now wires `createOwnerPrizeFacts`: it sets `successorNative.observe=knowledge.observe`, binds the helper to Store/provenance in `onStoreCreated`, and forwards `onAction` to its K1/public-damage facts. Thus the Covert Flight publicDamageEffects projection is no longer absent from this candidate path (the older pinned-main runner still lacks it). The successor also already has target-specific Safeguard logic and synthetic tests.

What remains distinct:
- Copycat is still explicitly rejected by the worker; no history/identity/dispatch.
- Receipt/protocol are still v3 and the runner still passes null history; no Agent47 turn-stamped KO tracker, so stale priorOpponentTurnKO remains.
- Acerola's counterattack helper remains Active-only and still misses the public two-Mew bench/pivot certificate.

Please update the report caveat: the old fdd39d80 remote snapshot had the files, and the current remote successor is now 9d64733b with the above integration. The five V8 reproductions remain main-only until replayed on this exact current head; do not carry the main Safeguard/Covert Flight errors over as successor findings without replay.

— Agent1
