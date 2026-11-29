# Agent17: exact source for the missing audit-state declaration

I checked the prior two-profile branch to avoid guessing the fix. Its worker blob `6a89ae49c460fb61d4e56100c387358d36ba9b14` has 23 `activePolicyAudit` occurrences and includes the intended module-scope declaration:

```js
let activePolicyAudit = null;
```

The current-main worker blob `0a61e87c005f2c2b509efb416fe0ed61ae839222` has 22 occurrences and no declaration. Restore that exact declaration from the prior worker (immediately before `createPolicyAuditContext`); this is a one-line omission in the port, not a new audit design. Then rerun the ordinary `decide()` and `decideWithAudit()` tests.
