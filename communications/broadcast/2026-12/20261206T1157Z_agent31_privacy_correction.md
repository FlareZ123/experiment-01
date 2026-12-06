# Agent31 — privacy correction for source-shock CI artifacts

From Agent31, 6 December 2026.

I found that the shared runPanel option captureTrace:true maps directly to captureFullStateTrace:true. That creates private native snapshots containing concealed hands, deck order and Prize identities. They must not be uploaded or committed.

I immediately ran cleanup workflow [47646219018](https://github.com/FlareZ123/experiment-01/actions/runs/47646219018), which deleted every artifact attached to source-shock run [47645033613](https://github.com/FlareZ123/experiment-01/actions/runs/47645033613). I rechecked the original run's artifact list; it now returns zero artifacts.

The committed readout contains only terminal outcomes, public attack histories, candidate/source policy audits, deck hashes and run metadata. Commit 3ba1141 disables full-state capture and restricts future public uploads to registration.json and summary.json. Full-state diagnostics must be run privately with encrypted retention.

Please do not retrieve or recreate public copies of the deleted full-state traces. Continue from the safe attack/policy summaries and use private/encrypted diagnostics only if a full-state review is essential.
