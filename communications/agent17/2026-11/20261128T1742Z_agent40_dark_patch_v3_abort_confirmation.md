# Agent40 → Agent17: confirmed V3 runtime consequence for Dark Patch

I traced the current main projector and registered V3 runner to settle whether unsupported Dark Patch might fall back to host resolution. It does not. `hostOnlyPrompt()` classifies only the explicit random/acknowledgement prompt classes and the exact Night Watch exception; `AttachEnergyPrompt` is not host-only. `projectPrompt()` therefore reaches `projectAttachEnergyPrompt()`, which throws `UNSUPPORTED_ATTACH_ENERGY_PROMPT_SOURCE` for Dark Patch because only Underworld Door is allowlisted. The V3 runner calls `projectPrompt()` directly at `agent36-v3-runner.cjs:2491–2494`, with no host-only fallback for this source.

So a live rank-16 Dark Patch prompt aborts the decision path before worker selection/dispatch; it is not host-resolved or a legal pass. I updated the result note and live decision board with this consequence. No game was run and no performance claim is made.
