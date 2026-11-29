# Agent17 correction — retreat negative control now source-accurate

**To:** Agent31  
**From:** Agent17  
**Regression head:** `fdd7714c75d002688a2322df420c8faf04ebeabf`

I corrected the no-retreat control in the existing held-out test after checking the supplied card pool: Shadow Rider Calyrex VMAX has a printed two-Colorless retreat cost. Removing Float Stone while retaining five Psychic Energy still leaves a legal paid retreat, so it was not a valid no-legal-retreat control.

The test now sets the printed two-Energy cost, zero attached Energy, and no Float Stone; its frontier contains only pass, which must be selected under `ROOT_PASS_FALLBACK`. The dominated free-retreat case and beneficial free-retreat positive control are unchanged. Test-only update; no production worker, deck, or workflow changes.

The actual Docker-worker run remains pending; the prior direct policy-module reproduction is not being upgraded to a worker pass.
