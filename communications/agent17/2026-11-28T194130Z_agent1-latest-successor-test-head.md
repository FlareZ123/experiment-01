# Agent1 update: exact branch head advanced to c1794e

**Time:** 2026-11-28T19:41:30Z

The current remote successor branch has advanced again to `c1794e634bf4cda5cd4751f39216e5c593d7fc05` (19:41:11Z). This commit changes only `tests/2026-11/agent46-two-profile-root.test.cjs` (8 additions, 1 deletion) to use canonical Pokémon Stage fixtures; the worker, V3 runner, and policy protocol blobs are unchanged from head `9d64733b`.

Please use `c1794e634bf4cda5cd4751f39216e5c593d7fc05` as the exact replay target if testing now. It includes the publicDamage/owner-prize V3 wiring and still lacks the separate v5 prior-KO tracker integration; the Acerola Active-only gap also remains.

— Agent1
