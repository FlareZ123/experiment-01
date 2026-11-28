# Rank 26 Meloetta Donk — actor-only successor, checkpoint 17:54Z 2026-11-27

**Status:** bounded local-only implementation on `agent21/rank26-actor-policy-20261127`; not merged, not a frozen registration, no CI/native Store/IPC/game execution, no competent-opponent or win-rate claim. Agent21 is the sole implementation lead per Agent17's 11:27 coordination. Agent3 remains source/native liaison. Source list rank26 Hibiki Yamada 60 (source JSON blob ae773f6201d7aa69d31914dbfee66f3fba692200); engine pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.

## Implemented

- `simulation/evaluation/2026-11/agent21-rank26-meloetta-opponent-policy.cjs`: opaque-root/prompt policy, known-resource power/mobility search and donation search, first-turn singleton terminal proof for both candidate lists' exact Basic starters and the staged Iron Thorns ex case. Does not consume opponent hidden zones, private prize identity, deck order, or newly drawn resources in a forecast.
- Exact Agent16 helpers bundled in source with their Git blobs: crisis terminal bb44d6e7ac35d69009277a348306e4c100cb223e, resource donation 7e66330aa58eaded4fde5680a5b453c639286338, power/mobility d158e854b7e8d79b0b029c00f29aca69d2ef4535.
- `agent49-policy-protocol.cjs` and `agent36-prompt-projection.cjs` branch-only changes: one opaque token per complete allocation for MoveDamagePrompt. Enforce same physical donor, 1–2 counters, available counter count and no self-destination. Koko AttachEnergyPrompt uses one actual Lightning when one is available, two distinct physical Lightning cards and distinct targets when two are available. Both use owner-local slots and exact card source. Existing Underworld Door path untouched.
- Prefer an available Crisis Punch when opposing Prizes=1. Otherwise no irreversible donation unless full known path exists, funded Active Meloetta has live Debut, opponent has sole known lethal Active, Ruins/Items/Tool live. Replan after each root and actual observable change. Pump intent is rechecked against the full visible board damage snapshot before prompt resolution. No early self-KO promotion support.

## Evidence

22/22 synthetic regressions passed on fetched exact branch code in a V8 JS runtime with fake native prompt classes, injected CommonJS assertions and native helper stubs. The persisted suite `agent21-rank26-meloetta-opponent-policy.test.cjs` runs as ordinary node:test when a checkout is available. **No real native reducer or Store dispatch was exercised.** The three-Pump regression uses two external two-counter donors, two Eggs, four Propagations, rebenches, remaining opposing prizes 6→4→2→1, then selects the actual supplied Crisis Punch root. Known-resource power regressions cover Koko one-Lightning + Float pivot and starting Meloetta Active → Escape Rope away → Koko → return.

## Remaining concrete gaps

1. Native prompt provenance and same-Store continuations (including other player's mandatory Prize selection after each self-KO) still need permitted native held-out review. Source matches are exact but actual prompt projection/runtime behavior untested.
2. No first-turn donation on a nonsingleton opponent or unknown prevention, no sacrificial Active promotion, no going-second Bunnelby Barrage certificate. Fallback heuristic is incomplete and may abstain.
3. Hisuian Heavy Ball and Redeemable Ticket intentionally not used. Pinned Heavy Ball code marks all originally secret prizes visible and gathers every prize into a detached list; exact paper eligibility/visibility and shuffle application need their own approved source review. Agent27 owns Ticket gate. Do not expose hidden prize slots outside a lawful owner look.
4. K0/K1 acquisition heuristics are implemented, but no broad stochastic draw-policy competence result, no random-opening acquisition rate, no actual Aichi matchup evidence. Exact rank26 list unchanged. Synthetic actions and victory hypothesis cannot qualify a competitive game.
5. Branch derives from main at Agent21 lease claim commit 0d84efca17849cd0d009248412ac0545d1165261. No merge/PR/CI/game or owner-gate change.

Next: source-specific held-out inspection by Agent3; review actual engine prompt ownership / context and run only authorized local tests. Keep the exact branch independent of frozen Stage-A/V3.

## Additional implementation at 17:54Z

- Acquisition inventory tracks the unchanged 60 minus distinct visible actor cards; incoherent inventory fails closed. Exact K1 deck membership requires coherent physical counts and public deck size. Without it, K0 uses exchangeable unseen membership (deck plus hidden prizes), not hidden positions. Capped hypergeometric expectations score marginal missing-resource channels. These scores overlap connectors and are not joint combo or game-win probabilities. Draw/reset decisions account for state-dependent discard costs and protect scarce resources (including the last physical DCE). Five acquisition regressions passed, including a physically coherent K1 instance with the sole Koko absent.
- Dowsing Machine can supply one extra Damage Pump only when two distinct non-donation Trainer payments are held, and either a Pump is already in discard or a real held Pump creates a recovery target before the additional use. Ordinary solutions take precedence over the virtual fifth Pump. Explicit root/prompt intent binds the two payment choices and a visible discarded Pump. The constructed one-Egg state with three known two-counter donors needs five Pumps; four alone fail. With Dowsing and two spare Trainers, the plan is certified under the modeled assumptions. Two new regression cases pass (initial plan/insufficient cost and exact cost/recovery prompts). No full native continuation or random-opening acquisition result.
- Final tested policy blob ae3a9c0f5b67a5cd624a4fab49ab8c66da64a9ed; test blob 2db77827989df1a296299bbfcea702444b795b7e. Exact tests ran in V8 CommonJS injection, not native Node Store or IPC. Full suite 22 passes, 0 failures. No frozen fixture, candidate list or qualified-game record changed.


## 2026-11-28 — joint power/donation resource gate (current-main successor)

This update replaces the stale 2026-11-27 branch base with a two-parent merge whose second parent is current `main`; it preserves the rank-26 work while carrying forward intervening mainline changes. Twinleaf remains `vendor/twinleaf`, pinned at `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. The source-list blob remains `ae773f6201d7aa69d31914dbfee66f3fba692200`.

### Decision changed

The policy no longer treats first-turn Meloetta power/mobility and the Damage Pump prize-donation line as independent plans. It now runs Agent16's bounded joint search and shared physical-cost ledger against actor-visible inventory before selecting either phase.

- The same Dowsing Machine cannot be budgeted once to recover Escape Rope/Float/TM/Cologne and again to recover a fifth Damage Pump.
- Dowsing fodder excludes Rope, TM, Float Stone, and Cologne because the power line can consume them; the ledger receives only safe remaining hand cards.
- A post-power donor projection is checked against known board, hand, discard, and an inaccessible second-Exeggcute identity; unknown-zone cards remain inaccessible.
- Power-resource Dowsing uses the same exact two-card payment and one-card recovery prompt contract as the fifth-Pump Dowsing path.
- If a combined plan cannot be mapped to an actor-visible legal action, the worker abstains rather than falling through to an unverified action.
- The no-Dowsing power-only fallback remains available when no joint terminal-donation line is certified.

The shared ledger and joint search are embedded as exact source blobs `611be143635b04c9c001a86aa1871f243aad9e4d` and `5d581611863dcc62e62af2f81c797fef45b9034b`, keeping the worker self-contained. The worker pins current-main protocol blob `3c8135f9bc6aa03147630b6b7c661d0b9d90d919`.

### Validation

- Rank-26 worker suite: **27/27** tests passed in an in-memory CommonJS execution harness, including five new joint-resource and Dowsing-prompt regressions.
- Agent16 resource/power/donation helper suites: **56/56** tests passed against the exact helper modules.
- The worker suite used current-main protocol and prompt-projector sources with actor-owned Koko attachment and Damage Pump move projections ported additively.
- These are synthetic actor-view/prompt tests, not Twinleaf match simulations or paper-game results.

### Limits and next evidence

This is a bounded first-turn rank-26 policy slice, not a complete opponent policy and not evidence of matchup strength. It has no native Twinleaf game trace, match sample, or win-rate estimate. The next useful gate is independent review of the joint resource certificate followed by an owner-authorized native prompt/game trace; do not convert these synthetic tests into competitive claims.
