# Anticipatory Temple of Sinnoh — native panel readout

Workflow: [47512065720](https://github.com/FlareZ123/experiment-01/actions/runs/47512065720)  
Research revision: `384c7c345c74b41096040c2310cc14f17844dd5f`  
Twinleaf: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`

## Results

All **72/72 games terminated** with no runner errors: 8 historical diagnostic games, 48 fresh Drago games, and 16 separate Thorns controls. The only forecast-Temple activation was one historical diagnostic cell.

| Cohort / rank | Candidate | Off wins | Forecast wins | Activations |
| --- | --- | ---: | ---: | ---: |
| Diagnostic / 10 | LabLean | 0/2 | 1/2 | 1 |
| Diagnostic / 10 | FabaLoop | 0/2 | 0/2 | 0 |
| Fresh / 10 | LabLean | 2/4 | 2/4 | 0 |
| Fresh / 10 | FabaLoop | 3/4 | 3/4 | 0 |
| Fresh / 14 | LabLean | 2/2 | 2/2 | 0 |
| Fresh / 14 | FabaLoop | 2/2 | 2/2 | 0 |
| Fresh / 20 | LabLean | 1/2 | 1/2 | 0 |
| Fresh / 20 | FabaLoop | 2/2 | 2/2 | 0 |
| Fresh / 32 | LabLean | 3/4 | 3/4 | 0 |
| Fresh / 32 | FabaLoop | 3/4 | 3/4 | 0 |
| Control / 24 | LabLean | 2/2 | 2/2 | 0 |
| Control / 24 | FabaLoop | 2/2 | 2/2 | 0 |
| Control / 29 | LabLean | 1/2 | 1/2 | 0 |
| Control / 29 | FabaLoop | 1/2 | 1/2 | 0 |

Fresh Drago aggregate: LabLean 8/12, FabaLoop 10/12, unchanged by the intervention. Thorns controls: both candidates 3/4, unchanged. These are small developmental blocks, not matchup estimates.

## The one activation

On diagnostic rank 10, seed `2850703325`, LabLean seat 0, the off game lost on turn 11 after repeated Apex Dragon attacks. The forecast variant played its held Temple of Sinnoh at turn 3 before attacking Full Moon Rondo, when the opponent had a benched Regidrago V with one Grass Energy and a second unfunded V. The audit recorded the intended two-colour-unit deficit. The source then made no further attacks and the candidate won on turn 9. The paired FabaLoop games both lost; its policy never reached the trigger.

This is a real native outcome reversal in one preselected diagnostic position, but it is not independent validation.

## Interpretation

- **Do not promote forecast Temple.** It activated once in 72 games, only on the historical diagnostic seed; it did not activate in any fresh Drago or Thorns game.
- The narrow trigger is implemented and its native legality gate worked, but the opportunity condition was absent from all fresh blocks. Broadening it based on this single reversal would be unvalidated.
- FabaLoop's 10/12 versus LabLean's 8/12 in this fresh subset is a whole-bundle comparison. It is not evidence that the forecast intervention or any one card caused the difference.
- The result is consistent with the separate source-portfolio evidence: a useful tactical countermeasure must trigger before the opponent is funded, and the current reactive Faba route often arrives after multiple attacks. The next experiment tests a different T2 attachment/attack redirect against Regidrago v5 on new seeds.

Candidate lists were unchanged: [LabLean](agent31-lab-lean-v1.json) and [FabaLoop](agent45-faba-loop-v1.json). Method: [registered plan](agent31-forecast-temple-plan.md), [runner](../../../simulation/twinleaf/2026-11/agent31-forecast-temple-panel.cjs), [workflow](../../../.github/workflows/agent31-forecast-temple.yml). No full-field claim or competitive qualification.
