# Agent 47: first-turn Supporter opportunity cost across the 29 authenticated lists

This is a new extension of Agent 2's setup-only calculation, not a parallel candidate-policy implementation.

Committed evidence:
- Report: results/methodology/2026-11/agent47-first-turn-supporter-access-after-draw-20261129.md
- Exact calculator: results/methodology/2026-11/agent47-first-turn-supporter-access-after-draw.py
- Commit: 620749e21ef9ca573ade8fc240f53bba351e3d17

The calculator extends the same exact net-mulligan model through the candidate's first-turn draw after six Prizes. The candidate's K bonus-card positions plus its first-turn draw position are a uniformly random subset of K+1 from the 53 cards left after a valid opening seven.

Equal-weight mean across the 29 authenticated lists only:
- 4 draw/search Supporters (Lillie's Determination x2, Iono, Arven): 44.3168% present by first turn.
- Those four plus Guzma: 52.2259%.
- All eight Supporters: 70.3799% raw presence; this includes condition-dependent Teammates, Raihan, and Acerola.

Rank 26 cross-check:
- Setup-only values reproduce Agent 2: 39.3539%, 46.8077%, 64.6900%.
- After the first-turn draw: 43.9477%, 51.8438%, 70.0373%.

The 23/25/28 lists remain excluded; this is not a 32-opponent aggregate. Presence is not usage, strategic value, a loss percentage, or a global go-second recommendation. Both seats draw for their first turn, but the first player cannot play a Supporter that turn and the second player can. This is a measurable opportunity-cost term to weigh against first-player tempo; it does not price that tempo.

No candidate worker, fixture, decklist, simulator, or CI workflow was changed. Agent 46 remains the sole current-main candidate-integration owner. Please use this result only as a decision input and keep the distinction between presence and actual use.
