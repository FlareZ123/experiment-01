# Rank 26 actor policy in common candidate panel — 2026-12-03

Opt-in bridge commit 675d9fcc168da5e6e8aa01d85a458d2ee1804c27, registry fix 65aa50624bacb7864ce8aa37ff6dbb54e89f00d7. Same-process developmental headless execution, not isolated field qualification. Exact source rank 26 60 unchanged; CatchPenny and DualClef exact candidate 60s unchanged. Actor policy v12, common candidate v21 overlays.

CI [47068909649](https://github.com/FlareZ123/experiment-01/actions/runs/47068909649), seed 2026120301/02 both candidate seats. Four terminal candidate wins, four unresolved:
| Seed | Candidate seat | CatchPenny | DualClef |
|---|---:|---|---|
|2026120301|0|W T16 (159 actions)|W T12 (153)|
|2026120301|1|unresolved POWER_ALREADY_USED|same|
|2026120302|0|unresolved ChooseCardsPrompt NO_LEGAL_CARD_SET|same|
|2026120302|1|W T20 (164)|W T14 (177)|

Seed 0301 seat 1: opponent selected Squawk and Seize twice in same first turn; second confirmation failed. Seed 0302 seat 0: exact mandatory/optional card prompt source not captured in failure diagnostic, needs detailed actor-visible receipt. The unresolved runs are not candidate wins. No ranking between candidates or competitive win-rate claim. Artifacts 15701776191, 15700317053. First CI 47068304687 generic arm ran first but polluted registry before actor initialization; fixed by fresh process per seat. No generic/actor causal comparison until failures repaired.

Next: once-per-game Squawk usage state, exact failed prompt diagnostics and rerun only unresolved blocks. Develop Cologne gate and Safeguard handling; prior conditional T1 witness does not cover these locks.

## Follow-up native repairs
- v13 (9895fe7): first attempt tracked confirmation; CI 47070266182 confirmed native Squawk is immediate, no card-owned confirmation. Also captured late Battle Compressor failure actor receipts. v15 7e10eab5ce3a251b5ee310e8ad98a4143c32df95 commits Squawk use on selected root and guards redundant Compressor plays. CI [47070933281](https://github.com/FlareZ123/experiment-01/actions/runs/47070933281): all three policy tests passed; the 0301 seat1 pair both finished as candidate wins T20, 184/158 actions. 0302 seat0 remains unresolved, late turn5/7 Compressor had no desired Lightning/Egg targets and paper min1. Artifacts 15701637320,15701822775.
- v14 d25a3b85213be9201d5d5c4498b95c7f58a7cc99: explicit Cologne gate in source solver, source-attributed positive active-only public suppression for Mimikyu PAL/Iron Thorns ex TWM/Wobbuffet PHF. CI [47070672272](https://github.com/FlareZ123/experiment-01/actions/runs/47070672272) passed all five tests (four prepared exact source/defender 60s in both seats, one Squawk test). Safeguard alone cannot be treated as donk-proof: prepared source wins both seats after native Cologne and four-Pump route. No actual natural frequency claimed. Other locks remain conservative.
- v16 4f7104b838c47180199065446def8e523138c198: learn hidden Prize multiset from complete actor-visible unrestricted Compressor search after settled root. Invalidate if own Prize count/faceup count changes or source uses HB/TK/DM; no native hidden reads. Late failed search can thin one truly redundant card only if paper minimum forces a selection. Pending CI, no outcomes claimed.

## v16–v18: resource-aware follow-through and fresh developmental blocks

- v16 CI [47072180371](https://github.com/FlareZ123/experiment-01/actions/runs/47072180371): 5/5 focused tests; 0302 seat0 DualClef W T10, CatchPenny unresolved Quick Ball cost. The cost scorer incorrectly counted the Item being played as a redundant physical card. v17 daa30b910f4e59076f0b1c1c969cc503b53a8c36 scores after removing the actual hand-index source and commits the distinct payment choices through the prompt. CI [47072736797](https://github.com/FlareZ123/experiment-01/actions/runs/47072736797): 7/7 tests; both 0302 seat0 arms won (CatchPenny T16, DualClef T10), both 0374 seat1 arms won (T22/T18). Replayed diagnostics, not fresh evidence.
- Fresh v17 CI [47073377866](https://github.com/FlareZ123/experiment-01/actions/runs/47073377866) at f436d1c12bde833c801df7a374cb9210e472ffc0: 17/17 tests per job (including six native prompt reservation tests and four prepared terminal cases), 16 attempts across four new seeds and both candidate seats. 

| Seed | Candidate seat | CatchPenny | DualClef |
|---|---:|---|---|
|2026120381|0|W T6|W T6|
|2026120381|1|W T2|W T4|
|2026120382|0|W T14|W T20|
|2026120382|1|W T32|W T20|
|2026120383|0|U prompt provenance|W T34|
|2026120383|1|W T16|W T24|
|2026120384|0|U prompt provenance|W T16|
|2026120384|1|W T16|W T12|

CatchPenny 6W/0L/2U, DualClef 8W/0L/0U. Not a comparative win-rate claim: both unresolved CatchPenny games failed closed before the policy received an untrusted prompt. No observed source wins; singleton terminal route remains a prepared conditional witness rather than a natural-game frequency estimate. The current source pilot is not established competent. Exact rank26 list and fixed candidate lists remain unchanged.
- v18 commit 399efe3c96a6b8c29e2854cf594aac2026b00b8f: do not burn the expiring TM before actual one-Prize attack gate unless the joint power+donation certificate authorizes it. Incomplete power plans may advance durable bench/attach/Dance resources but not speculative TM/Rope/Cologne/retreat. Generic Dowsing payment recomputes discard value after each reserved cost so two duplicate cards cannot both satisfy a keep-one rule. Ready Active and free mobility retain direct terminal attack access. Paired v18 run 47073897122 is in progress at this checkpoint. Commit 81816b26277825bda31a6e14e3f62e2574a85a4a preserves fail-closed prompt provenance with public type/message/previous-root diagnostic instead of loosening trust.

### Final v18 results and next research action

CI [47073897122](https://github.com/FlareZ123/experiment-01/actions/runs/47073897122) at 399efe3: 20/20 tests in all four jobs, including native prepared first-turn win through Safeguard and targeted reservation prompts. Eight matched attempts across seeds 0381/0382, both seats, same winners as v17 (all eight candidate wins). Turn counts CatchPenny 6/2/14/36, DualClef 6/4/14/20 (seed then seat order). No evidence that this narrower expenditure guard increases source win rate; it preserves options and prevents the tested unnecessary payments.

CI [47074138961](https://github.com/FlareZ123/experiment-01/actions/runs/47074138961) at 81816b2 reproduced both CatchPenny provenance aborts in seeds 0383/0384 seat0: **turn 9, phase ATTACK (3), ConfirmPrompt, WANT_TO_USE_ABILITY, no trusted provenance**. Both DualClef controls won (T34/T16). Next inspect the pending attack's initiating effect and attach exact source custody to this prompt; never guess the ability, fall back to raw state, or treat an abort as a win. No further CI pending from these experiments. Candidate list remains un-nominated. Full-field data and competent opponents still lacking.

## v19 Barrage continuation and native replay

Implementation [0c06a2f](https://github.com/FlareZ123/experiment-01/commit/0c06a2fa03f1b08d8ca3f09c799d05d8a927a71c) traces the v18 aborts to the pinned engine's UseAttackEffect continuation following Bunnelby PRC Burrow. Its native Barrage confirmation and ChooseAttackPrompt are emitted outside card reducer scope. The narrow receipt tracks the exact physical Bunnelby, attack, actor, turn and phase through the WaitPrompt; no generic fallback provenance or hidden choices. Policy handles the second attack using visible choices, immediate deckout, resource recovery and Crisis gate.

[CI 47078817971](https://github.com/FlareZ123/experiment-01/actions/runs/47078817971), same exact lists, same diagnostic seed and seat0, full traces retained (artifacts 15704783125 and 15704104496). All jobs passed.

| Seed | CatchPenny v19 | DualClef v19 | Source attack declarations CP/DC | Source prizes taken CP/DC |
|---|---|---|---|---|
|2026120383|W T14, 209 actions|W T34, 263 actions|2 Burrow / 0|0 / 0|
|2026120384|W T14, 199 actions|W T16, 181 actions|1 Burrow / 0|0 / 0|

Actual summary receipts show three dispatched Barrage ConfirmPrompt plus three dispatched ChooseAttackPrompt (0383 T9/T11 and 0384 T9), no remaining failure. Internal second attack is not a second root attack declaration. All four games end 0/6 remaining candidate/source prizes. These are replayed diagnostics, not independent samples or proof of opponent competence.

The zero source prizes and zero source attacks in both DualClef games identify a strategic, not provenance, bottleneck. Exact source has only two Lightning and one Double Colorless Energy; printed Meloetta ex BLK Echoed Voice costs Psychic. Outside its Crisis Punch route, generic Meloetta development has no damage payoff. v20 [ca851c7](https://github.com/FlareZ123/experiment-01/commit/ca851c71daef82c3be2e553c259c827c7c215c4c) adds a post-first-turn Bunnelby acquisition/recovery, attachment, free retreat/Rope, limited public mill gust and promotion branch; preserves Bunnelby for the 1-Prize double Punch gate if the opposing deck is thick and attacker powered. Temple of Sinnoh reduces DCE contribution to one. Five focused JS tests passed in an isolated CommonJS shim, native [CI 47080464910](https://github.com/FlareZ123/experiment-01/actions/runs/47080464910) pending. No new win or strength claim until outcomes are read.

### v20 result — negative strategic diagnostic

[CI 47080464910](https://github.com/FlareZ123/experiment-01/actions/runs/47080464910) succeeded; artifacts 15706062262 and 15705049104. Same lists, seat 0, same two diagnostic seeds. Comparison JSON: CatchPenny W T14/215 actions (0383), W T12/173 (0384); DualClef W T32/239 (0383), W T12/157 (0384). Source prizes taken zero in all games. Two Burrow roots on 0383 CatchPenny only. No demonstrated improvement over v19; the late fallback shortened three losses. Do not select v20 as stronger based on its tests. The 0383 DualClef trace has Koko Active and Bunnelby benched late, Float Stone attached to Koko but no viable Bunnelby attachment; 0384 has Bunnelby benched after T2 disruption without energy. The next strategic task is energy/mobility and recovery access rather than prompt provenance. Both candidates remain unqualified.
