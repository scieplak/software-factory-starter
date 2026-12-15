# Platform operations and access

The first platform deliverable is a safe place to fail a test. Give the platform owner responsibility for the boundary before issuing any cloud role. One person may own several responsibilities in a small project. Keep the identities that execute them separate.

## What runs today

- The coordinator asks about the outcome, data sensitivity, cost ceiling, affected environment, operator and recovery requirement. It can draft a design, request and rollback procedure using synthetic inputs.
- `check` runs a reviewed command on a small read-only set of files in an offline Docker container. [Operations](OPERATIONS.md) explains the requirements. This isolates only that command. The assistant, the helper, Git and the Docker client still run on the host. `observe` records an assertion by the coordinator. It provides no independent verification.
- `route` rehearses a responsibility decision. It does not execute, sign or approve anything. A project-supplied command, JSON field, chat message or research note cannot grant cloud access. There is no cloud executor in this pack.

## Assign the operation before choosing the tool

`node .software-factory/cli.mjs route OPERATION TARGET RISK`

Use `sandbox` for `check` and `repository` for `merge`. Other operations take `preview`, `staging` or `production`. A preview is isolated, synthetic, disposable and owned by one request. A shared developer environment belongs in the staging category. R2 requires specialist review. R3 stays with an authorized operator. An unknown target needs investigation.

| Operation | Coordinator and agent | Pilot owner | Candidate for later automation |
| --- | --- | --- | --- |
| `check` | Submit approved inputs and command | Coordinator runs the local sandbox | Independent repeat in protected CI |
| `merge` | Draft change and evidence | Code owner approves integration | Separate merge service binds approval to the tested revision |
| `plan` | Describe resources, cost, recovery and expected impact | Platform owner selects the trusted planning worker. Production plans are at least R2 | Redacted plan from a reviewed module and restricted state access |
| `provision` preview | Request one catalog item, size and expiry | Platform owner reviews | Controller creates and later deletes only the owned resources |
| `provision` staging or production | Prepare a proposed change, never apply it | Shared staging is at least R2. Production is R3 | Keep human authorization for shared infrastructure |
| `deploy` | Identify the artifact and expected behavior | Release owner approves the exact environment and revision | Start with preview, then staging. Consider low-risk production releases only after the pilot below |
| `rollback` | Identify the last good revision and compatibility constraints | On-call authorizes recovery | An independent watchdog may restore traffic under an approved policy |
| `diagnose` | Correlate redacted signals, reproduce on fixtures, propose a fix | On-call owns severity and containment | Aggregate alerts and propose a fix without granting write access |
| `access` or `repair` | Describe the need and impact only | Platform or data owner controls access changes and real data repair, R3 | No automatic grant, destructive repair or inverse migration |

The helper raises the floor for some operations and blocks common infrastructure paths during routine orders. It cannot infer an operation from an arbitrary script. The real controls must live in infrastructure the change author cannot edit. Never use `route` output as an allow token.

## Who gets which credentials?

1. **Agent workspace.** For untrusted code, run the entire coding session in an expendable VM with no production identity, user home mount, Docker socket, cloud metadata credentials or long-lived keys. Allow only the services required for the session. A branch, worktree or prompt cannot enforce this. Run the trusted sandbox launcher outside that workspace.
2. **Build worker.** Produces an artifact with a revision, digest and independent test evidence. It has no deploy permissions. Keep dependency acquisition on a reviewed build path outside the offline check.
3. **Planning worker.** Reads only its environment's resources and state. Isolate provider execution. Use pinned modules, reviewed providers and a fresh worker. Keep plans, state and raw logs in a restricted store. Return a sanitized change summary and a reference. A plan may contain secrets even when display output is masked.
4. **Preview controller.** Accepts a typed request for a pre-approved template. It owns short-lived credentials scoped to a disposable environment. It rejects arbitrary code, module URLs, credentials, public access, privilege changes and unbounded size or lifetime. It controls resource labels and verifies deletion independently.
5. **Release controller.** Has a separate identity per environment, outside the mutable application pipeline. It can promote a reviewed digest to a designated service. It cannot change the service identity, network policy or secret grants. Check what the deployed code can do with the runtime identity too.
6. **Application runtime.** Reads only the necessary secret versions through its own identity. Log access metadata, never raw values. The security owner handles revocation, rotation and emergency access.

For a GCP deployment, an operator first establishes separate non-production and production projects, IAM boundaries and billing controls. Bind Workload Identity Federation to the trusted issuer, audience, organization, repository and protected revision or environment. An arbitrary pull request must not be able to assume the release identity. Use Secret Manager grants per workload and secret. Combine cost limits with quotas, a maximum lifetime and verified cleanup. An alerts-only budget cannot enforce a spending limit.

## One rehearsal before the first deployment

**Request.** “Create a two-hour preview of this service with synthetic data.” The coordinator records scope, owner, expiration, template version, size ceiling, artifact digest and removal criteria. Today it stops at the proposal. A future external controller would perform the following steps.

1. Reconcile the request ID with actual state. A repeated event must not create another resource. Reject unknown inputs, expired decisions, drift, extra privileges and unavailable policy checks.
2. Create the preview using only the pinned template. Deploy the verified artifact. Confirm both service health and the requested behavior. Record cost and proof of deletion after expiry. Escalate failed cleanup.
3. In staging, rehearse a bad build, missing telemetry, an expired approval, controller outage, stop switch and a failed rollback. Confirm the emergency controller remains available without the coordinator.
4. For production, require explicit opt-in by the service owner for each service, change class and environment. Bind the release to the exact digest, current baseline and time window. Use service-specific traffic and error thresholds, a minimum sample and a named on-call owner. No evidence means no increase in exposure.
5. On regression, stop new releases. Switch traffic only when the old version remains compatible. Verify recovery. Uncertain state, changed data, payments, access changes or suspected disclosure go straight to the operator. Fixes re-enter the delivery loop with a reproducing test.

## Reference material

- [Docker Engine security](https://docs.docker.com/engine/security/) and [offline network mode](https://docs.docker.com/engine/network/drivers/none/)
- [Terraform plans and state](https://developer.hashicorp.com/terraform/language/manage-sensitive-data)
- [Separate deployment permissions](https://docs.gitlab.com/ci/environments/deployment_safety/#separate-project-for-deployments)
- [Google Cloud federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines), [secret access](https://docs.cloud.google.com/secret-manager/docs/best-practices) and [budget limits](https://docs.cloud.google.com/billing/docs/how-to/budgets)
