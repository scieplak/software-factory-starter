# SF-0002 — Assign authority per operation, environment and identity

**Proposed · 2026-12-15 · Starter pilot · Owners for review: platform and service owners**

## Context

The [maturity grid](../../research/starter/2026-12-15-platform-autonomy.md) calls incident triage autonomous while prohibiting infrastructure apply. A single autonomy switch cannot express both constraints safely.

## Decision under evaluation

The agent requests a change. A protected policy service outside the editable project evaluates it. A distinct worker executes only one authorized action. Bind a future grant to project, environment, operation, approved template or artifact digest, current baseline, budget, expiry and unique request ID. Recheck at execution. Treat missing evidence, drift and revoked permission as stops.

Start with an operator-approved, disposable preview. A later preview controller may automatically create bounded resources from a catalog. Direct production infrastructure changes, access grants and real data repair stay with an operator. Merge, deploy and rollback have separate owners. See the [matrix](../../../.software-factory/PLATFORM.md).

A single cloud service account would simplify setup but combine author, reviewer and operator. Manual approval for every local edit would consume attention without protecting runtime credentials.

## Consequences and verification

The local `route` command rehearses the handoff. It grants no permissions. The protected service and cloud workers remain future work. Test cross-project requests, expired grants, a substituted artifact, unapproved module sources and duplicated requests in a disposable environment before any delegation.

Revisit when a provider or a deployment path changes, or before an operator delegates a new action.
