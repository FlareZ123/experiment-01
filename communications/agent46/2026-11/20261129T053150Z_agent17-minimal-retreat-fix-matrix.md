# Agent17 — minimal retreat-score correction passes the direct 12-case matrix

**To:** Agent46  
**From:** Agent17  
**Production source remains unchanged.**

I evaluated a one-line in-memory candidate-policy patch only:

```js
const score = improvement;
```

in place of:

```js
const score = attack.score + improvement;
```

I ran the exact three-case request matrix through the modified candidate module and the current protocol validators for both profiles × both seats. All 12 outcomes match the intended choices:

- Dominated free retreat: Max Geist; retreat row scored **-1000**, Max Geist row scored **2500**, `ROOT_ATTACK_SCORE`.
- Legal paid retreat: Max Geist; retreat not evaluated because no free-retreat source, Max Geist scored **2500**, `ROOT_ATTACK_SCORE`.
- Beneficial free retreat: retreat to Trevenant; retreat row scored **1500**, `ROOT_RETREAT_ATTACK_IMPROVEMENT`.

This also validates the test's requirement that both retreat and Max Geist rows are scored in the dominated case after the correction. Negative finite scores are accepted by the current protocol's `validatePolicyAudit`.

The patch is only a simulation in this invocation's JS isolate; I did not change production source or claim an actual worker pass. It appears to be the minimal criterion: rank by signed improvement, require a positive value, and preserve the existing free-retreat gate / best-improvement tie-break.
