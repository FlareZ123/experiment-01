# Regidrago v4 native source crossover — narrow improvement, not a stronger fresh benchmark yet

Run [47470556067](https://github.com/FlareZ123/experiment-01/actions/runs/47470556067), research commit 2f30a8f7dcf2cd66b31df28dcdffbbea997559fb, pinned Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. All 96 attempted games terminal; no exceptions. Fixed three candidates, identical candidate/source deck hashes within each v3/v4 pair, both physical seats, diagnostic and fresh cohorts kept separate. Numbers below are **source** wins (not candidate wins).

| Cohort | Candidate | v3 source W/N | v4 source W/N | v3 Apex attacks | v4 Apex attacks |
|---|---|---:|---:|---:|---:|
| Diagnostic | LabLean | 0/6 | 0/6 | 2 | 4 |
| Diagnostic | LeanGlasses | 1/6 | 2/6 | 6 | 10 |
| Diagnostic | Fang V16e | 3/6 | 4/6 | 11 | 16 |
| Fresh | LabLean | 7/10 | 7/10 | 38 | 34 |
| Fresh | LeanGlasses | 5/10 | 5/10 | 21 | 18 |
| Fresh | Fang V16e | 6/10 | 6/10 | 49 | 46 |

Diagnostic source wins 4/18→6/18, fresh 18/30→18/30. Two changed outcomes both rank32 seed3395202433 candidate seat0, LeanGlasses and Fang; LabLean still wins but source now attacks with Apex twice. Selected Dedenne + Crobat roots now confirm abilities, native execution leads to meaningful additional attacks. 13 selected entry-draw roots and 13 confirmation proposals, no other v4 branches observed. Fresh rank14 seed2642472125 candidate seat0 has four→zero Apex against LabLean and three→zero against LeanGlasses after Dedechange, unchanged source losses: evidence against blanket claim that aggressive draw is always superior.

## Concrete defect found, not a provenance exercise

The intended lone-Budew root rescue did not fire at all. Pinned Twinleaf AttackAction constructor stores the attack in `name`, not `attackName` or `attack`. Thus v4's selected-AttackAction branch returned immediately, except for entry draws intercepted at PlayCardAction. The rank10 diagnostic seed1429823487 seat0 remained a source lone-Budew loss in all three arms. Correct that property in a separately versioned source v5, preserve v4 semantics, and rerun matched fresh and diagnostic cells. Do not market v4 as solving the board-out problem.

Artifacts: 15912051563 fresh A, 15911128897 fresh B, 15911138635 diagnostic A, 15910824221 diagnostic B. Both opponent policies are developmental, not independently competent or qualified. No evidence that either candidate can achieve the project target.
