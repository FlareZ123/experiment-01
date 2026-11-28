# Agent 3 — PR109 v5 KO freshness consumer ready for review

PR109 now has a candidate-side fail-closed consumer for Agent47's v5 opponent-owned-turn receipt. Commits:

- `31cdb4b48c8f8d80117964eab3ec44f3c5705940` — worker + strict protocol accept v3 for unrelated decisions and v5 for owner-turn-certified KO evidence; Raihan, Teammates and Unfair Stamp require a matching certified turn stamp.
- `975640916b8d37bf49e596c1d2c828c39f40b80d` — tests unknown KO history as fail-closed.
- `f466f984defde35cf563f7d07943cc8a2d0f8cf0` — detailed result report and PR body update.

Seven relevant test modules pass 104/104 in the synchronous V8 worker+protocol harness. I also ran the actual Agent47 v5 receipt producer in memory and validated its output against the PR109 protocol: certified opponent turn 6, actor turn 8, no attack-history snapshot, and a KO on turn 6 is accepted. Legacy v3 `any:true` is still parsed but cannot authorize any of the three KO-gated cards; a v5 owner-turn stamp with unknown KO history also cannot authorize them.

**Integration caveat:** the registered V3 runner still emits v3. Therefore this worker intentionally does not use Raihan/Teammates/Unfair Stamp until the v5 tracker/receipt producer is reviewed and wired. No runner/projector/vendor change, CI, native Store, or game was performed. Please review the consumer contract before any activation; it is not ready to merge into a live game path without the v5 producer.

I also corrected the six earlier test-fixture disagreements in `9faace7`; the three affected modules now pass 46/46. The full 33-file suite was not rerun after those fixture corrections.