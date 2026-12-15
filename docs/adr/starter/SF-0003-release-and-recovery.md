# SF-0003 — Require recovery evidence before widening release authority

**Proposed · 2026-12-15 · Service rollout · Owners for review: service owner and on-call engineer**

## Context

A successful merge cannot prove what is running or what a user sees. A coordinator outage must not remove the ability to contain an incident. See the [pilot rehearsal](../../../.software-factory/PLATFORM.md#one-rehearsal-before-the-first-deployment).

## Decision under evaluation

Adopt in stages. Rehearse locally, then on disposable synthetic previews, then in shared staging. Keep production human-authorized in this pilot. A later, explicit opt-in can cover one reversible service change at a time after a protected build and independent verification.

The release service records the exact artifact, starting version, exposure, checks and decisions. A separate watchdog owns the stop and recovery path. Require a technical health signal and at least one product-level assertion. Pause on missing, stale or conflicting evidence. A previously authorized traffic switch is eligible only with verified data compatibility. Confirm the result and page the owner. Never infer that restoring code repaired the data.

A blanket rollback rule would mishandle data migrations and external effects. Waiting exclusively for the coordinator would leave an unattended release exposed after a crash.

## Consequences and verification

No production rollout, collector or watchdog is included. Before enabling one, test regression, telemetry loss, coordinator loss, repeated events, failed cleanup and an unsafe rollback. Measure time to containment, false alarms, human minutes per confirmed result, total cost including failed attempts and unresolved incidents. Compare against the current workflow. Add a regression case for a recurring failure before proposing a change to the starter.

Revisit after an incident, a change to the data contract or a failed recovery exercise.
